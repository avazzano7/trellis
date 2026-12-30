import asyncio
import json

import webview

from trellis.claude_code.claude_session import ClaudeSession


class WindowBridge:
    def __init__(self):
        self._lead_session = ClaudeSession()

    def send_message(self, message):
        asyncio.run(self._stream_reply(message))

    async def _stream_reply(self, message):
        window = webview.windows[0]
        async for text in self._lead_session.stream_reply(message):
            window.evaluate_js(f"addToReply({json.dumps(text)})")