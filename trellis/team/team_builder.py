from uuid import uuid4

from claude_agent_sdk import create_sdk_mcp_server, tool

from trellis.claude_code.claude_tools import TOOL_SETS

AGENT_KINDS = ["manager", "researcher", "analyst", "builder", "checker", "writer", "other"]

TEAM_SCHEMA = {
    "type": "object",
    "properties": {
        "agents": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "kind": {"type": "string", "enum": AGENT_KINDS},
                    "model": {"type": "string"},
                    "job": {"type": "string"},
                    "tools": {
                        "type": "array",
                        "items": {"type": "string", "enum": list(TOOL_SETS)},
                    },
                    "needs": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["name", "kind", "model", "job", "tools", "needs"],
            },
        },
    },
    "required": ["agents"],
}

BRIEFS_SCHEMA = {
    "type": "object",
    "properties": {
        "briefs": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "agent": {"type": "string"},
                    "brief": {"type": "string"},
                },
                "required": ["agent", "brief"],
            },
        },
    },
    "required": ["briefs"],
}


def create_team_tools(lead):
    @tool(
        "build_team",
        "Build the team, or replace it. Give agents short names. "
        "Always send every agent, in working order. "
        "'needs' names the earlier agents whose work this agent uses.",
        TEAM_SCHEMA,
    )
    async def build_team(team):
        if lead.new_briefs:
            return problem("The team has already started on this message.")
        team_problem = find_team_problem(team["agents"], [model["value"] for model in lead.models])
        if team_problem:
            return problem(team_problem)
        lead.known_team = team["agents"]
        lead.agents = keep_ids_and_places(lead.agents, team["agents"])
        lead.save_photo()
        lead.call_page("showTeam", lead.agents)
        return success("The person can now see this team.")

    @tool(
        "start_team",
        "Start the team on its work, with one brief for every agent. "
        "Works once for each message from the person.",
        BRIEFS_SCHEMA,
    )
    async def start_team(request):
        if lead.new_briefs:
            return problem("The team has already started on this message.")
        briefs = {item["agent"]: item["brief"] for item in request["briefs"]}
        names = [agent["name"] for agent in lead.agents]
        if not names:
            return problem("There is no team yet. Build one first.")
        if set(briefs) != set(names):
            return problem(f"Give one brief to each of these agents: {', '.join(names)}.")
        lead.new_briefs = briefs
        return success("The team starts as soon as you finish this reply.")

    return create_sdk_mcp_server("trellis", tools=[build_team, start_team])


def find_team_problem(agents, models):
    earlier_names = []
    for agent in agents:
        if agent["model"] not in models:
            return f"{agent['model']} isn't a model here. Choose from: {', '.join(models)}."
        if agent["name"] in earlier_names:
            return f"Two agents are called {agent['name']}."
        for name in agent["needs"]:
            if name not in earlier_names:
                return f"{agent['name']} needs {name}, who isn't listed before them."
        earlier_names.append(agent["name"])


def keep_ids_and_places(old_agents, new_agents):
    old = {agent["name"]: agent for agent in old_agents}
    kept = []
    for agent in new_agents:
        previous = old.get(agent["name"], {})
        agent = {**agent, "id": previous.get("id", uuid4().hex)}
        if "place" in previous:
            agent["place"] = previous["place"]
        kept.append(agent)
    return kept


def success(text):
    return {"content": [{"type": "text", "text": text}]}


def problem(text):
    return {"content": [{"type": "text", "text": text}], "is_error": True}
