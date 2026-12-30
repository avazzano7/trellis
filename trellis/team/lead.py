import asyncio
import json
from pathlib import Path

from trellis.claude_code.claude_models import list_models
from trellis.claude_code.claude_session import ClaudeSession
from trellis.team.kept_items import fill_in_items, find_items
from trellis.team.team_agent import TeamAgent
from trellis.team.team_builder import create_team_tools
from trellis.team.team_run import run_team, start_run

LEAD_PROMPT = Path(__file__).parent.parent / "prompts" / "lead.md"
CHANGED_NOTE = "(The person changed the team by hand. The team is now:)"
UNFINISHED_NOTE = "(The work before this message was stopped before it finished.)"


class Lead:
    def __init__(self, call_page):
        self.call_page = call_page
        self.models = []
        self.default_model = None
        self.agents = []
        self.known_team = []
        self.new_briefs = None
        self.briefs = {}
        self.finished_work = {}
        self.team_agents = {}
        self.items = {}
        self.open_questions = {}
        self.person_messages = []
        self.notes = []
        self.is_unfinished = False
        self.session = ClaudeSession(
            "", {"trellis": create_team_tools(self)}, self._show_tool_start
        )

    async def load_models(self):
        found = await list_models()
        self.models = found["models"]
        self.default_model = found["default"]
        self.session.model = self.session.model or self.default_model
        return found

    async def answer(self, message):
        if not self.models:
            await self.load_models()
        self.person_messages.append(message)
        self.new_briefs = None
        message = "\n\n".join([*self._collect_notes(), message])

        self.is_unfinished = True
        await self._speak(message)
        if self.new_briefs:
            start_run(self)
            await self.continue_work()
        self.is_unfinished = False

    async def continue_work(self):
        """Do whatever is left of the team's work, then report back."""
        self.is_unfinished = True
        self.call_page("showCanContinue", True)
        work = await run_team(self)
        await self._speak(f"The team has finished. Report back to the person.\n\n{work}")
        everyone_finished = all(agent["id"] in self.finished_work for agent in self.agents)
        self.call_page("showCanContinue", not everyone_finished)
        self.is_unfinished = False

    async def talk_to_agent(self, agent_id, message):
        """Let the person talk with one agent. The Lead hears about it afterwards."""
        agent = next(agent for agent in self.agents if agent["id"] == agent_id)
        self.person_messages.append(f"(To {agent['name']}) {message}")
        self.call_page("startMessage", {"speaker": agent["name"], "kind": agent["kind"]})
        reply = ""
        async for text in self.find_team_agent(agent).session.stream_reply(
            f"You are {agent['name']}. Your job: {agent['job']}\n\n"
            f"The person is talking to you directly. Reply to them:\n{message}"
        ):
            reply += text
            self.call_page("addToMessage", text)
        self.items.update(find_items(reply))
        self.notes.append(
            f"(The person talked with {agent['name']} directly.\n"
            f"Person: {message}\n{agent['name']}: {reply})"
        )

    def find_team_agent(self, agent):
        team_agent = self.team_agents.setdefault(agent["id"], TeamAgent())
        team_agent.session.model = agent.get("model") or self.default_model
        return team_agent

    async def ask_person(self, agent, question):
        self.open_questions[agent["id"]] = asyncio.get_running_loop().create_future()
        self.call_page("showQuestion", {**agent, "question": question})
        answer = await self.open_questions[agent["id"]]
        self.person_messages.append(f"(Asked by {agent['name']}: {question}) {answer}")
        return answer

    def receive_answer(self, agent_id, answer):
        question = self.open_questions[agent_id]
        if not question.done():
            question.set_result(answer or "Use your best judgment, and say what you assumed.")

    async def _speak(self, message):
        models = "\n".join(f"- {m['value']}: {m['name']}. {m['description']}" for m in self.models)
        self.session.instructions = LEAD_PROMPT.read_text(encoding="utf-8").replace(
            "{models}", models
        )
        self.call_page("startMessage", {"speaker": "Lead", "kind": "lead"})
        async for text in fill_in_items(self.session.stream_reply(message), self.items):
            self.call_page("addToMessage", text)

    def _show_tool_start(self, tool_name):
        if tool_name.endswith("build_team"):
            self.call_page("showDesigning", None)

    def _collect_notes(self):
        notes, self.notes = self.notes, []
        if self.is_unfinished:
            notes.append(UNFINISHED_NOTE)
        team = describe_team(self.agents)
        if team != self.known_team:
            self.known_team = team
            notes.append(f"{CHANGED_NOTE} {json.dumps(team)}")
        return notes


def describe_team(agents):
    return [
        {key: agent.get(key) for key in ("name", "kind", "model", "job", "needs")}
        for agent in agents
    ]
