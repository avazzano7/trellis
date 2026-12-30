from datetime import datetime

UNFINISHED = ("waiting", "working", "asking")


def read_story(events):
    """Go through a conversation's events in order, and work out where everything stands."""
    messages = []
    progress = {}
    finished_work = {}
    person_messages = []
    usage = []

    for event in events:
        data = event["data"]
        match event["event_type"]:
            case "message":
                messages.append(data)
                if data["speaker"] == "You":
                    to = f"(To {data['to']}) " if data.get("to") else ""
                    person_messages.append(to + data["text"])
            case "question":
                messages.append({**data, "isQuestion": True})
            case "answer":
                questions = [m for m in messages if m.get("agentId") == data["agentId"]]
                questions[-1]["answer"] = data["answer"]
                person_messages.append(data["told_agents"])
            case "run_started":
                finished_work = {}
            case "brief":
                agent = progress.setdefault(data["id"], {})
                agent.update(brief=data["brief"], received=data["received"], lookups=[])
            case "lookup":
                progress[data["id"]]["lookups"].append(data["lookup"])
            case "usage":
                usage.append(data)
            case "work":
                progress.setdefault(data["id"], {})["work"] = data["text"]
            case "status":
                agent = progress.setdefault(data["id"], {})
                change_status(agent, data["status"], event["created_at"])
                if data["status"] == "done":
                    finished_work[data["id"]] = agent.get("work", "")

    for agent in progress.values():
        if agent.get("status") in UNFINISHED:
            agent["status"] = "stopped"
        agent.pop("working_since", None)
    for message in messages:
        if message.get("isQuestion") and "answer" not in message:
            message["isClosed"] = True

    return {
        "messages": messages,
        "progress": progress,
        "finished_work": finished_work,
        "person_messages": person_messages,
        "usage": usage,
    }


def change_status(agent, status, time):
    now = datetime.fromisoformat(time)
    if status == "working":
        if agent.get("status") != "asking":
            agent["seconds"] = 0
        agent["working_since"] = now
    elif agent.get("working_since"):
        agent["seconds"] += (now - agent.pop("working_since")).total_seconds()
    agent["status"] = status
