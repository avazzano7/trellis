from claude_agent_sdk import create_sdk_mcp_server, tool

TEAM_SCHEMA = {
    "type": "object",
    "properties": {
        "agents": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "job": {"type": "string"},
                    "needs": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["name", "job", "needs"],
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
        "Build the team, or replace it. Always send every agent, in working order. "
        "'needs' names the earlier agents whose work this agent uses.",
        TEAM_SCHEMA,
    )
    async def build_team(team):
        if lead.briefs:
            return problem("The team has already started on this message.")
        team_problem = find_team_problem(team["agents"])
        if team_problem:
            return problem(team_problem)
        lead.agents = team["agents"]
        lead.call_page("showTeam", lead.agents)
        return success("The person can now see this team.")

    @tool(
        "start_team",
        "Start the team on its work, with one brief for every agent. "
        "Works once for each message from the person.",
        BRIEFS_SCHEMA,
    )
    async def start_team(request):
        if lead.briefs:
            return problem("The team has already started on this message.")
        briefs = {item["agent"]: item["brief"] for item in request["briefs"]}
        names = [agent["name"] for agent in lead.agents]
        if not names:
            return problem("There is no team yet. Build one first.")
        if set(briefs) != set(names):
            return problem(f"Give one brief to each of these agents: {', '.join(names)}.")
        lead.briefs = briefs
        return success("The team starts as soon as you finish this reply.")

    return create_sdk_mcp_server("trellis", tools=[build_team, start_team])


def find_team_problem(agents):
    earlier_names = []
    for agent in agents:
        if agent["name"] in earlier_names:
            return f"Two agents are called {agent['name']}."
        for name in agent["needs"]:
            if name not in earlier_names:
                return f"{agent['name']} needs {name}, who isn't listed before them."
        earlier_names.append(agent["name"])


def success(text):
    return {"content": [{"type": "text", "text": text}]}


def problem(text):
    return {"content": [{"type": "text", "text": text}], "is_error": True}
