import asyncio
from pathlib import Path

from trellis.claude_code.claude_session import ClaudeSession

AGENT_PROMPT = Path(__file__).parent.parent / "prompts" / "agent.md"


async def run_team(lead):
    tasks = {}

    def show_status(agent, status):
        lead.call_page("showStatus", {"id": agent["id"], "status": status})

    async def do_work(agent):
        needed_work = {name: await tasks[name] for name in agent["needs"]}
        show_status(agent, "working")
        try:
            session = find_agent_session(lead, agent["id"])
            message = write_agent_message(lead, agent, needed_work)
            work = ""
            async for text in session.stream_reply(message):
                work += text
                lead.call_page("addToWork", {"id": agent["id"], "text": text})
        except Exception:
            show_status(agent, "failed")
            raise
        show_status(agent, "done")
        return work

    for agent in lead.agents:
        show_status(agent, "waiting")
        tasks[agent["name"]] = asyncio.create_task(do_work(agent))

    results = await asyncio.gather(*tasks.values(), return_exceptions=True)
    return "\n\n".join(describe_result(name, result) for name, result in zip(tasks, results))


def find_agent_session(lead, agent_id):
    if agent_id not in lead.agent_sessions:
        lead.agent_sessions[agent_id] = ClaudeSession(AGENT_PROMPT.read_text(encoding="utf-8"), {})
    return lead.agent_sessions[agent_id]


def write_agent_message(lead, agent, needed_work):
    parts = [
        f"You are {agent['name']}. Your job: {agent['job']}",
        "What the person has said, oldest first:\n" + "\n".join(lead.person_messages),
        f"Your brief from the Lead:\n{lead.briefs[agent['name']]}",
    ]
    parts += [f"Work from {name}:\n{work}" for name, work in needed_work.items()]
    return "\n\n".join(parts)


def describe_result(name, result):
    if isinstance(result, Exception):
        return f"{name} could not finish: {result}"
    return f"Work from {name}:\n{result}"
