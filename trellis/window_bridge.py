import asyncio
import json

import webview

from trellis.claude_code.claude_session import stream_claude


class WindowBridge:
    def send_message(self, message):
        asyncio.run(self._stream_reply(message))

    async def _stream_reply(self, message):
        window = webview.windows[0]
        async for text in stream_claude(message):
            window.evaluate_js(f"addToReply({json.dumps(text)})")