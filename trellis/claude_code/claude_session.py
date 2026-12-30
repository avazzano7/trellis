import shutil

from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, StreamEvent, query


class ClaudeSession:
    def __init__(self, instructions):
        self.instructions = instructions
        self.session_id = None

    async def stream_reply(self, message):
        options = ClaudeAgentOptions(
            cli_path=shutil.which("claude"),
            system_prompt=self.instructions,
            tools=[],
            setting_sources=[],
            strict_mcp_config=True,
            include_partial_messages=True,
            resume=self.session_id,
        )
        async for event in query(prompt=message, options=options):
            if isinstance(event, StreamEvent):
                delta = event.event.get("delta", {})
                if delta.get("type") == "text_delta":
                    yield delta["text"]
            elif isinstance(event, ResultMessage):
                self.session_id = event.session_id