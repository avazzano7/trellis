import asyncio
import json
from pathlib import Path

from trellis.claude_code.claude_session import ClaudeSession
from trellis.database import queries
from trellis.database.conversation_story import read_story
from trellis.team.kept_items import fill_in_items, find_items
from trellis.team.team_agent import TeamAgent
from trellis.team.team_builder import create_team_tools
from trellis.team.team_run import run_team, start_run

LEAD_PROMPT = Path(__file__).parent.parent / "prompts" / "lead.md"
CHANGED_NOTE = "(The person changed the team by hand. The team is now:)"
UNFINISHED_NOTE = "(The work before this message was stopped before it finished.)"


class Lead:
    """Runs one conversation, and saves it along the way: a photo of now, and events in order."""

    def __init__(self, call_page, conversation_id, models, default_model):
        self.call_page = call_page
        self.models = models
        self.default_model = default_model
        self.new_briefs = None
        self.items = {}
        self.open_questions = {}
        self.team_agents = {}
        self.session = ClaudeSession(
            "", {"trellis": create_team_tools(self)}, self._describe_history, self._show_tool_start
        )
        self.session.tool_sets = ["web"]
        self._watch_usage(self.session, "Lead", "lead")

        conversation = queries.read_conversation(conversation_id)
        self.conversation_id = conversation_id
        self.title = conversation["title"]
        photo = conversation["photo"]
        self.agents = photo["agents"]
        self.known_team = photo["known_team"]
        self.notes = photo["notes"]
        self.is_unfinished = photo["is_unfinished"]
        self.can_continue = photo["can_continue"]
        self.session.model = photo["lead_model"]
        self.session.session_id = photo["lead_session_id"]
        self.agent_session_ids = photo["agent_session_ids"]

        events = queries.read_events(conversation_id)
        story = read_story(events)
        self.finished_work = story["finished_work"]
        self.person_messages = story["person_messages"]
        self.briefs = {
            agent_id: agent["brief"]
            for agent_id, agent in story["progress"].items()
            if "brief" in agent
        }
        for event in events:
            if event["event_type"] in ("message", "work"):
                self.items.update(find_items(event["data"]["text"]))

    def record(self, event_type, data):
        queries.add_event(self.conversation_id, event_type, data)

    def save_photo(self):
        for agent_id, team_agent in self.team_agents.items():
            self.agent_session_ids[agent_id] = team_agent.session.session_id
        queries.save_photo(
            self.conversation_id,
            {
                "agents": self.agents,
                "known_team": self.known_team,
                "notes": self.notes,
                "is_unfinished": self.is_unfinished,
                "can_continue": self.can_continue,
                "lead_model": self.session.model,
                "lead_session_id": self.session.session_id,
                "agent_session_ids": self.agent_session_ids,
            },
        )

    def say(self, text):
        """Show and save a message from Trellis itself."""
        self.record("message", {"speaker": "Trellis", "text": text})
        self.call_page("startMessage", {"speaker": "Trellis", "text": text})

    async def answer(self, message):
        self.record("message", {"speaker": "You", "text": message})
        if self.title == queries.NEW_TITLE:
            self.title = " ".join(message.split())[:60]
            queries.rename_conversation(self.conversation_id, self.title)
            self.call_page("showTitle", self.title)
        self.person_messages.append(message)
        self.new_briefs = None
        message = "\n\n".join([*self._collect_notes(), message])

        self.is_unfinished = True
        await self._speak(message)
        if self.new_briefs:
            start_run(self)
            await self.continue_work()
        self.is_unfinished = False
        self.save_photo()

    async def continue_work(self):
        """Do whatever is left of the team's work, then report back."""
        self.is_unfinished = True
        self._set_can_continue(True)
        work = await run_team(self)
        await self._speak(f"The team has finished. Report back to the person.\n\n{work}")
        everyone_finished = all(agent["id"] in self.finished_work for agent in self.agents)
        self.is_unfinished = False
        self._set_can_continue(not everyone_finished)

    async def talk_to_agent(self, agent_id, message):
        """Let the person talk with one agent. The Lead hears about it afterwards."""
        agent = next(agent for agent in self.agents if agent["id"] == agent_id)
        self.record("message", {"speaker": "You", "to": agent["name"], "text": message})
        self.person_messages.append(f"(To {agent['name']}) {message}")
        session = self.find_team_agent(agent).session
        reply = await self._show_reply(
            {"speaker": agent["name"], "kind": agent["kind"]},
            session,
            session.stream_reply(
                f"You are {agent['name']}. Your job: {agent['job']}\n\n"
                f"The person is talking to you directly. Reply to them:\n{message}"
            ),
        )
        self.items.update(find_items(reply))
        self.notes.append(
            f"(The person talked with {agent['name']} directly.\n"
            f"Person: {message}\n{agent['name']}: {reply})"
        )
        self.save_photo()

    def find_team_agent(self, agent):
        agent_id = agent["id"]
        if agent_id not in self.team_agents:
            team_agent = TeamAgent(lambda: f"Your earlier work:\n{self.finished_work.get(agent_id)}")
            team_agent.session.session_id = self.agent_session_ids.get(agent_id)
            self.team_agents[agent_id] = team_agent
        team_agent = self.team_agents[agent_id]
        team_agent.session.model = agent.get("model") or self.default_model
        team_agent.session.tool_sets = agent.get("tools") or []
        self._watch_usage(team_agent.session, agent["name"], agent["kind"])
        return team_agent

    async def ask_person(self, agent, question):
        self.open_questions[agent["id"]] = asyncio.get_running_loop().create_future()
        asked = {
            "speaker": agent["name"],
            "kind": agent["kind"],
            "agentId": agent["id"],
            "text": question,
        }
        self.record("question", asked)
        self.call_page("showQuestion", asked)
        answer = await self.open_questions[agent["id"]]
        told_agents = answer or "Use your best judgment, and say what you assumed."
        told_agents = f"(Asked by {agent['name']}: {question}) {told_agents}"
        self.record(
            "answer", {"agentId": agent["id"], "answer": answer, "told_agents": told_agents}
        )
        self.person_messages.append(told_agents)
        return told_agents

    def receive_answer(self, agent_id, answer):
        question = self.open_questions[agent_id]
        if not question.done():
            question.set_result(answer)

    async def _speak(self, message):
        models = "\n".join(f"- {m['value']}: {m['name']}. {m['description']}" for m in self.models)
        self.session.instructions = LEAD_PROMPT.read_text(encoding="utf-8").replace(
            "{models}", models
        )
        await self._show_reply(
            {"speaker": "Lead", "kind": "lead"},
            self.session,
            fill_in_items(self.session.stream_reply(message), self.items),
        )

    async def _show_reply(self, speaker, session, reply):
        """Show a reply as it is written, and save it, even if it is stopped halfway."""
        written = ""
        lookups = []

        def show_lookup(lookup):
            lookups.append(lookup)
            self.call_page("addLookup", lookup)

        session.on_lookup = show_lookup
        self.call_page("startMessage", speaker)
        try:
            async for text in reply:
                written += text
                self.call_page("addToMessage", text)
        finally:
            if written:
                self.record("message", {**speaker, "text": written, "lookups": lookups})
            self.save_photo()
        return written

    def _watch_usage(self, session, name, kind):
        def save_usage(tokens):
            model = session.model or self.default_model
            model_name = next((m["name"] for m in self.models if m["value"] == model), "")
            usage = {"name": name, "kind": kind, "model": model_name, **tokens}
            self.record("usage", usage)
            self.call_page("addUsage", usage)

        def show_plan_limit(limit):
            self.call_page(
                "showPlanLimit",
                {
                    "type": limit.rate_limit_type,
                    "status": limit.status,
                    "used": limit.utilization,
                    "resetsAt": limit.resets_at,
                },
            )

        session.on_usage = save_usage
        session.on_plan_limit = show_plan_limit

    def _set_can_continue(self, can_continue):
        self.can_continue = can_continue
        self.save_photo()
        self.call_page("showCanContinue", can_continue)

    def _describe_history(self):
        messages = read_story(queries.read_events(self.conversation_id))["messages"]
        lines = [f"{message['speaker']}: {message['text']}" for message in messages[:-1]]
        return "The conversation so far:\n" + "\n\n".join(lines)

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


def take_first_photo():
    return {
        "agents": [],
        "known_team": [],
        "notes": [],
        "is_unfinished": False,
        "can_continue": False,
        "lead_model": None,
        "lead_session_id": None,
        "agent_session_ids": {},
    }


def describe_team(agents):
    return [
        {key: agent.get(key) for key in ("name", "kind", "model", "job", "tools", "needs")}
        for agent in agents
    ]
