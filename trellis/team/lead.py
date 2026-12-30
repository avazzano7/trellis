from pathlib import Path

from trellis.claude_code.claude_session import ClaudeSession
from trellis.team.team_builder import create_team_tools
from trellis.team.team_run import run_team

LEAD_PROMPT = Path(__file__).parent.parent / "prompts" / "lead.md"
UNFINISHED_NOTE = "(The work before this message was stopped before it finished.)"


class Lead:
    def __init__(self, call_page):
        self.call_page = call_page
        self.agents = []
        self.briefs = None
        self.agent_sessions = {}
        self.person_messages = []
        self.is_unfinished = False
        self.session = ClaudeSession(
            LEAD_PROMPT.read_text(encoding="utf-8"),
            {"trellis": create_team_tools(self)},
        )

    async def answer(self, message):
        self.person_messages.append(message)
        self.briefs = None
        if self.is_unfinished:
            message = f"{UNFINISHED_NOTE}\n\n{message}"

        self.is_unfinished = True
        await self._speak(message)
        if self.briefs:
            work = await run_team(self)
            await self._speak(f"The team has finished. Report back to the person.\n\n{work}")
        self.is_unfinished = False

    async def _speak(self, message):
        self.call_page("startMessage", "Lead")
        async for text in self.session.stream_reply(message):
            self.call_page("addToMessage", text)
