from claude_agent_sdk import (
    ClaudeAgentOptions,
    ResultMessage,
    StreamEvent,
    get_session_info,
    query,
)

from trellis.claude_code.claude_setup import find_claude
from trellis.database.connection import DATA_FOLDER


class ClaudeSession:
    """One ongoing conversation with Claude. Claude Code keeps its memory under session_id."""

    def __init__(self, instructions, tool_servers, get_history, on_tool_start=None):
        self.instructions = instructions
        self.tool_servers = tool_servers
        self.get_history = get_history
        self.on_tool_start = on_tool_start
        self.model = None
        self.session_id = None

    async def stream_reply(self, message):
        # Claude Code clears old conversations after a while, so remind Claude of ours.
        if self.session_id and not get_session_info(self.session_id):
            self.session_id = None
            message = f"{self.get_history()}\n\n{message}"

        options = ClaudeAgentOptions(
            cli_path=find_claude(),
            cwd=DATA_FOLDER,
            model=self.model,
            system_prompt=self.instructions,
            tools=[],
            mcp_servers=self.tool_servers,
            allowed_tools=["mcp__trellis"],
            setting_sources=[],
            strict_mcp_config=True,
            include_partial_messages=True,
            resume=self.session_id,
        )
        has_text = False
        async for event in query(prompt=message, options=options):
            if isinstance(event, StreamEvent):
                self.session_id = event.session_id
                block = event.event.get("content_block", {})
                delta = event.event.get("delta", {})
                if block.get("type") == "text" and has_text:
                    yield "\n\n"
                elif block.get("type") == "tool_use" and self.on_tool_start:
                    self.on_tool_start(block["name"])
                elif delta.get("type") == "text_delta":
                    has_text = True
                    yield delta["text"]
            elif isinstance(event, ResultMessage):
                self.session_id = event.session_id
