import asyncio

from trellis.team.kept_items import find_items
from trellis.team.team_agent import QUESTIONS_PER_RUN, TeamAgent


async def run_team(lead):
    tasks = {}
    messages_before = len(lead.person_messages)

    def show_status(agent, status):
        lead.call_page("showStatus", {"id": agent["id"], "status": status})

    async def work_once(agent, message):
        show_status(agent, "working")
        work = ""
        async for text in lead.team_agents[agent["id"]].session.stream_reply(message):
            work += text
            lead.call_page("addToWork", {"id": agent["id"], "text": text})
        return work

    async def do_work(agent):
        needed_work = {name: await tasks[name] for name in agent["needs"]}
        team_agent = lead.team_agents.setdefault(agent["id"], TeamAgent())
        team_agent.question = None
        team_agent.questions_left = QUESTIONS_PER_RUN
        try:
            work = await work_once(agent, write_agent_message(lead, agent, needed_work))
            while team_agent.question:
                show_status(agent, "asking")
                answer = await lead.ask_person(agent, team_agent.question)
                team_agent.question = None
                work = await work_once(agent, f"The person's answer: {answer}")
        except Exception:
            show_status(agent, "failed")
            raise
        show_status(agent, "done")
        lead.items.update(find_items(work))
        return work

    for agent in lead.agents:
        show_status(agent, "waiting")
        tasks[agent["name"]] = asyncio.create_task(do_work(agent))

    results = await asyncio.gather(*tasks.values(), return_exceptions=True)
    answers = lead.person_messages[messages_before:]
    parts = [describe_result(name, result) for name, result in zip(tasks, results)]
    if answers:
        parts.insert(0, "What the person answered along the way:\n" + "\n".join(answers))
    return "\n\n".join(parts)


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
