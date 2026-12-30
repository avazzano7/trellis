import asyncio
import json
from pathlib import Path

from trellis.claude_code.claude_session import ClaudeSession
from trellis.team.kept_items import fill_in_items
from trellis.team.team_builder import create_team_tools
from trellis.team.team_run import run_team

LEAD_PROMPT = Path(__file__).parent.parent / "prompts" / "lead.md"
CHANGED_NOTE = "(The person changed the team by hand. The team is now:)"
UNFINISHED_NOTE = "(The work before this message was stopped before it finished.)"


class Lead:
    def __init__(self, call_page):
        self.call_page = call_page
        self.agents = []
        self.known_team = []
        self.briefs = None
        self.team_agents = {}
        self.items = {}
        self.open_questions = {}
        self.person_messages = []
        self.is_unfinished = False
        self.session = ClaudeSession(
            LEAD_PROMPT.read_text(encoding="utf-8"),
            {"trellis": create_team_tools(self)},
            self._show_tool_start,
        )

    async def answer(self, message):
        self.person_messages.append(message)
        self.briefs = None
        if self.is_unfinished:
            message = f"{UNFINISHED_NOTE}\n\n{message}"

        if describe_team(self.agents) != self.known_team:
            self.known_team = describe_team(self.agents)
            message = f"{CHANGED_NOTE} {json.dumps(self.known_team)}\n\n{message}"

        self.is_unfinished = True
        await self._speak(message)
        if self.briefs:
            work = await run_team(self)
            await self._speak(f"The team has finished. Report back to the person.\n\n{work}")
        self.is_unfinished = False

    async def _speak(self, message):
        self.call_page("startMessage", "Lead")
        async for text in fill_in_items(self.session.stream_reply(message), self.items):
            self.call_page("addToMessage", text)

    def _show_tool_start(self, tool_name):
        if tool_name.endswith("build_team"):
            self.call_page("showDesigning", None)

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


def describe_team(agents):
    return [{key: agent[key] for key in ("name", "kind", "job", "needs")} for agent in agents]
