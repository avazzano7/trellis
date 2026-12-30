import asyncio

from trellis.team.kept_items import find_items
from trellis.team.team_agent import QUESTIONS_PER_RUN

AGENTS_AT_ONCE = 3
NO_BRIEF = "There is no brief for you. Do your job for this piece of work."


def start_run(lead):
    lead.briefs = {agent["id"]: lead.new_briefs[agent["name"]] for agent in lead.agents}
    lead.finished_work = {}
    lead.record("run_started", {"team": lead.agents})


async def run_team(lead):
    """Run every agent that hasn't finished yet, each as soon as the work it needs is ready."""
    tasks = {}
    messages_before = len(lead.person_messages)
    free_places = asyncio.Semaphore(AGENTS_AT_ONCE)

    def show_status(agent, status):
        lead.record("status", {"id": agent["id"], "status": status})
        lead.call_page("showStatus", {"id": agent["id"], "status": status})

    async def work_once(agent, message):
        async with free_places:
            show_status(agent, "working")
            work = ""

            def show_lookup(lookup):
                found = {"id": agent["id"], "lookup": lookup}
                lead.record("lookup", found)
                lead.call_page("addAgentLookup", found)

            session = lead.find_team_agent(agent).session
            session.on_lookup = show_lookup
            try:
                async for text in session.stream_reply(message):
                    work += text
                    lead.call_page("addToWork", {"id": agent["id"], "text": text})
            finally:
                lead.record("work", {"id": agent["id"], "text": work})
                lead.save_photo()
            return work

    async def do_work(agent):
        if agent["id"] in lead.finished_work:
            return lead.finished_work[agent["id"]]
        needed_work = {name: await tasks[name] for name in agent["needs"]}
        team_agent = lead.find_team_agent(agent)
        team_agent.question = None
        team_agent.questions_left = QUESTIONS_PER_RUN
        brief = lead.briefs.get(agent["id"], NO_BRIEF)
        message = write_agent_message(lead, agent, brief, needed_work)
        briefing = {"id": agent["id"], "brief": brief, "received": message}
        lead.record("brief", briefing)
        lead.call_page("showBrief", briefing)
        try:
            work = await work_once(agent, message)
            while team_agent.question:
                show_status(agent, "asking")
                answer = await lead.ask_person(agent, team_agent.question)
                team_agent.question = None
                work = await work_once(agent, f"The person's answer: {answer}")
        except asyncio.CancelledError:
            show_status(agent, "stopped")
            raise
        except Exception:
            show_status(agent, "failed")
            raise
        show_status(agent, "done")
        lead.items.update(find_items(work))
        lead.finished_work[agent["id"]] = work
        return work

    for agent in lead.agents:
        if agent["id"] not in lead.finished_work:
            show_status(agent, "waiting")
        tasks[agent["name"]] = asyncio.create_task(do_work(agent))

    results = await asyncio.gather(*tasks.values(), return_exceptions=True)
    answers = lead.person_messages[messages_before:]
    parts = [describe_result(name, result) for name, result in zip(tasks, results)]
    if answers:
        parts.insert(0, "What the person answered along the way:\n" + "\n".join(answers))
    return "\n\n".join(parts)


def write_agent_message(lead, agent, brief, needed_work):
    parts = [
        f"You are {agent['name']}. Your job: {agent['job']}",
        "What the person has said, oldest first:\n" + "\n".join(lead.person_messages),
        f"Your brief from the Lead:\n{brief}",
    ]
    parts += [f"Work from {name}:\n{work}" for name, work in needed_work.items()]
    return "\n\n".join(parts)


def describe_result(name, result):
    if isinstance(result, Exception):
        return f"{name} could not finish: {result}"
    return f"Work from {name}:\n{result}"
