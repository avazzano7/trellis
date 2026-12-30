import asyncio
import json

import webview

from trellis.team.lead import start_lead_session


class WindowBridge:
    def __init__(self):
        self._lead_session = start_lead_session(self._show_team)

    def send_message(self, message):
        asyncio.run(self._stream_reply(message))

    async def _stream_reply(self, message):
        async for text in self._lead_session.stream_reply(message):
            self._call_page("addToReply", text)

    def _show_team(self, agents):
        self._call_page("showTeam", agents)

    def _call_page(self, function_name, value):
        webview.windows[0].evaluate_js(f"{function_name}({json.dumps(value)})")