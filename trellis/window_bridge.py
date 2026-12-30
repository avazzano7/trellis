import asyncio
import json
from threading import Lock

import webview

from trellis.claude_code.claude_models import list_models
from trellis.claude_code.claude_setup import ClaudeSignIn, is_sign_in_problem
from trellis.database import queries
from trellis.database.conversation_story import read_story
from trellis.database.tables import create_tables
from trellis.team.lead import Lead, take_first_photo


class WindowBridge:
    """The functions that the interface can call."""

    def __init__(self):
        create_tables()
        self._sign_in = ClaudeSignIn()
        self._models = []
        self._default_model = None
        self._lead = None
        self._opening = Lock()
        self._loop = None
        self._work = None

    def get_sign_in_status(self):
        return self._sign_in.get_status()

    def sign_in(self):
        return self._sign_in.sign_in()

    def get_models(self):
        found = asyncio.run(list_models())
        self._models = found["models"]
        self._default_model = found["default"]
        if self._lead:
            self._lead.models = self._models
            self._lead.default_model = self._default_model
        return found

    # Conversations

    def list_conversations(self):
        return queries.list_conversations()

    def open_latest_conversation(self):
        with self._opening:
            return self._open(queries.find_latest_conversation() or self._start_conversation())

    def open_conversation(self, conversation_id):
        return self._open(conversation_id)

    def new_conversation(self):
        return self._open(queries.find_empty_conversation() or self._start_conversation())

    def rename_conversation(self, conversation_id, title):
        queries.rename_conversation(conversation_id, title)
        if conversation_id == self._lead.conversation_id:
            self._lead.title = title

    def delete_conversation(self, conversation_id):
        queries.delete_conversation(conversation_id)

    def _start_conversation(self):
        return queries.create_conversation(take_first_photo())

    def _open(self, conversation_id):
        self._lead = Lead(call_page, conversation_id, self._models, self._default_model)
        story = read_story(queries.read_events(conversation_id))
        return {
            "id": conversation_id,
            "title": self._lead.title,
            "team": self._lead.agents,
            "leadModel": self._lead.session.model,
            "canContinue": self._lead.can_continue,
            "messages": story["messages"],
            "progress": story["progress"],
            "usage": story["usage"],
        }

    def get_recent_usage(self):
        return queries.add_up_recent_usage(days=7)

    # The team

    def save_team(self, agents):
        self._lead.agents = agents
        self._lead.save_photo()

    def set_lead_model(self, model):
        self._lead.session.model = model
        self._lead.save_photo()

    def list_saved_teams(self):
        return queries.list_saved_teams()

    def save_team_for_reuse(self, name, agents):
        queries.save_team(name, agents)
        return queries.list_saved_teams()

    def delete_saved_team(self, saved_team_id):
        queries.delete_saved_team(saved_team_id)
        return queries.list_saved_teams()

    # Work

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
            self._lead.say("Stopped.")
        except Exception as error:
            call_page("showStopped", None)
            if is_sign_in_problem(error):
                call_page("showSignedOut", None)
            else:
                self._lead.say(f"Something went wrong: {error}")


def call_page(function_name, value):
    if webview.windows:
        webview.windows[0].evaluate_js(f"{function_name}({json.dumps(value)})")
