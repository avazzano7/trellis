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


def find_problem(agents):
    earlier_names = []
    for agent in agents:
        if agent["name"] in earlier_names:
            return f"Two agents are called {agent['name']}."
        for name in agent["needs"]:
            if name not in earlier_names:
                return f"{agent['name']} needs {name}, who isn't listed before them."
        earlier_names.append(agent["name"])


def create_team_tools(show_team):
    @tool(
        "build_team",
        "Build the team, or replace it. Always send every agent, in working order. "
        "'needs' names the earlier agents whose work this agent uses.",
        TEAM_SCHEMA,
    )
    async def build_team(team):
        problem = find_problem(team["agents"])
        if problem:
            return {"content": [{"type": "text", "text": problem}], "is_error": True}
        show_team(team["agents"])
        return {"content": [{"type": "text", "text": "The person can now see this team."}]}

    return create_sdk_mcp_server("trellis", tools=[build_team])