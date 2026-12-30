# What a person or the Lead can turn on for an agent, and the Claude Code tools behind it.
TOOL_SETS = {
    "web": ["WebSearch", "WebFetch"],
}


def find_claude_tools(tool_sets):
    return [tool for tool_set in tool_sets for tool in TOOL_SETS[tool_set]]


def describe_lookup(tool_name, tool_input):
    """What to show when an agent goes online, or None for any other tool."""
    if tool_name == "WebSearch":
        return {"type": "search", "text": tool_input.get("query", "")}
    if tool_name == "WebFetch":
        return {"type": "page", "text": tool_input.get("url", "")}
    return None
