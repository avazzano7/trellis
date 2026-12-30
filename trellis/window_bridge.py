import asyncio
import json

import webview

from trellis.claude_code.claude_setup import ClaudeSignIn, is_sign_in_problem
from trellis.team.lead import Lead


class WindowBridge:
    def __init__(self):
        self._sign_in = ClaudeSignIn()
        self._lead = Lead(call_page)
        self._loop = None
        self._work = None

    def get_sign_in_status(self):
        return self._sign_in.get_status()

    def sign_in(self):
        return self._sign_in.sign_in()

    def get_models(self):
        return asyncio.run(self._lead.load_models())

    def set_lead_model(self, model):
        self._lead.session.model = model

    def save_team(self, agents):
        self._lead.agents = agents

    def send_message(self, message):
        asyncio.run(self._do_work(self._lead.answer(message)))

    def talk_to_agent(self, agent_id, message):
        asyncio.run(self._do_work(self._lead.talk_to_agent(agent_id, message)))

    def continue_work(self):
        asyncio.run(self._do_work(self._lead.continue_work()))

    def answer_question(self, agent_id, answer):
        self._loop.call_soon_threadsafe(self._lead.receive_answer, agent_id, answer)

    def stop_work(self):
        if self._work and not self._work.done():
            self._loop.call_soon_threadsafe(self._work.cancel)

    def close(self):
        self._sign_in.stop()
        self.stop_work()

    async def _do_work(self, work):
        self._loop = asyncio.get_running_loop()
        self._work = asyncio.create_task(work)
        try:
            await self._work
        except asyncio.CancelledError:
            call_page("showStopped", None)
            call_page("startMessage", {"speaker": "Trellis"})
            call_page("addToMessage", "Stopped.")
        except Exception as error:
            if not is_sign_in_problem(error):
                raise
            call_page("showStopped", None)
            call_page("showSignedOut", None)


def call_page(function_name, value):
    if webview.windows:
        webview.windows[0].evaluate_js(f"{function_name}({json.dumps(value)})")
