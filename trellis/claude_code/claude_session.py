from claude_agent_sdk import (
    AssistantMessage,
    ClaudeAgentOptions,
    RateLimitEvent,
    ResultMessage,
    StreamEvent,
    ToolUseBlock,
    get_session_info,
    query,
)

from trellis.claude_code.claude_setup import find_claude
from trellis.claude_code.claude_tools import describe_lookup, find_claude_tools
from trellis.database.connection import DATA_FOLDER


class ClaudeSession:
    """One ongoing conversation with Claude. Claude Code keeps its memory under session_id."""

    def __init__(self, instructions, tool_servers, get_history, on_tool_start=None):
        self.instructions = instructions
        self.tool_servers = tool_servers
        self.get_history = get_history
        self.on_tool_start = on_tool_start
        self.on_lookup = None
        self.on_usage = None
        self.on_plan_limit = None
        self.tool_sets = []
        self.model = None
        self.session_id = None

    async def stream_reply(self, message):
        # Claude Code clears old conversations after a while, so remind Claude of ours.
        if self.session_id and not get_session_info(self.session_id):
            self.session_id = None
            message = f"{self.get_history()}\n\n{message}"

        claude_tools = find_claude_tools(self.tool_sets)
        options = ClaudeAgentOptions(
            cli_path=find_claude(),
            cwd=DATA_FOLDER,
            model=self.model,
            system_prompt=self.instructions,
            tools=claude_tools,
            mcp_servers=self.tool_servers,
            allowed_tools=["mcp__trellis", *claude_tools],
            setting_sources=[],
            strict_mcp_config=True,
            include_partial_messages=True,
            resume=self.session_id,
        )
        has_text = False
        tokens = {"read": 0, "written": 0}
        try:
            async for event in query(prompt=message, options=options):
                if isinstance(event, StreamEvent):
                    self.session_id = event.session_id
                    block = event.event.get("content_block", {})
                    delta = event.event.get("delta", {})
                    count_tokens(event.event, tokens)
                    if block.get("type") == "text" and has_text:
                        yield "\n\n"
                    elif block.get("type") == "tool_use" and self.on_tool_start:
                        self.on_tool_start(block["name"])
                    elif delta.get("type") == "text_delta":
                        has_text = True
                        yield delta["text"]
                elif isinstance(event, AssistantMessage):
                    for block in event.content:
                        lookup = isinstance(block, ToolUseBlock) and describe_lookup(
                            block.name, block.input
                        )
                        if lookup:
                            self.on_lookup(lookup)
                elif isinstance(event, RateLimitEvent):
                    self.on_plan_limit(event.rate_limit_info)
                elif isinstance(event, ResultMessage):
                    self.session_id = event.session_id
        finally:
            if tokens["read"]:
                self.on_usage(tokens)


def count_tokens(event, tokens):
    # Claude Code's own totals can include earlier turns, so count each reply as it arrives.
    if event["type"] == "message_start":
        usage = event["message"]["usage"]
        tokens["read"] += (
            usage["input_tokens"]
            + (usage.get("cache_read_input_tokens") or 0)
            + (usage.get("cache_creation_input_tokens") or 0)
        )
    elif event["type"] == "message_delta":
        tokens["written"] += event["usage"]["output_tokens"]
