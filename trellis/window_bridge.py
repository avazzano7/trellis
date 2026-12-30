import asyncio
import json

import webview

from trellis.team.lead import Lead


class WindowBridge:
    def __init__(self):
        self._lead = Lead(call_page)
        self._loop = None
        self._answer = None

    def send_message(self, message):
        asyncio.run(self._answer_message(message))

    def save_team(self, agents):
        self._lead.agents = agents

    def answer_question(self, agent_id, answer):
        self._loop.call_soon_threadsafe(self._lead.receive_answer, agent_id, answer)

    def stop_work(self):
        if self._answer and not self._answer.done():
            self._loop.call_soon_threadsafe(self._answer.cancel)

    async def _answer_message(self, message):
        self._loop = asyncio.get_running_loop()
        self._answer = asyncio.create_task(self._lead.answer(message))
        try:
            await self._answer
        except asyncio.CancelledError:
            call_page("showStopped", None)
            call_page("startMessage", "Trellis")
            call_page("addToMessage", "Stopped.")


def call_page(function_name, value):
    if webview.windows:
        webview.windows[0].evaluate_js(f"{function_name}({json.dumps(value)})")
