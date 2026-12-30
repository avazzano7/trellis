import asyncio
import shutil

from claude_agent_sdk import ClaudeAgentOptions, StreamEvent, query


async def stream_claude(prompt):
    options = ClaudeAgentOptions(
        cli_path=shutil.which("claude"),
        tools=[],
        include_partial_messages=True,
    )
    async for message in query(prompt=prompt, options=options):
        if isinstance(message, StreamEvent):
            delta = message.event.get("delta", {})
            if delta.get("type") == "text_delta":
                yield delta["text"]


async def print_reply():
    async for text in stream_claude("Tell me a four-sentence story about a garden trellis."):
        print(text, end="", flush=True)


if __name__ == "__main__":
    asyncio.run(print_reply())