from pathlib import Path

from claude_agent_sdk import create_sdk_mcp_server, tool

from trellis.claude_code.claude_session import ClaudeSession

AGENT_PROMPT = Path(__file__).parent.parent / "prompts" / "agent.md"
QUESTIONS_PER_RUN = 2


class TeamAgent:
    def __init__(self, get_history):
        self.question = None
        self.questions_left = 0
        self.session = ClaudeSession(
            AGENT_PROMPT.read_text(encoding="utf-8"),
            {"trellis": create_question_tool(self)},
            get_history,
        )


def create_question_tool(agent):
    @tool(
        "ask_person",
        "Ask the person one question that only they can answer.",
        {"question": str},
    )
    async def ask_person(request):
        if agent.question or agent.questions_left == 0:
            text = "You can't ask more now. Make a sensible assumption and say what you assumed."
            return {"content": [{"type": "text", "text": text}], "is_error": True}
        agent.question = request["question"]
        agent.questions_left -= 1
        text = "Sent. End your reply now. The answer comes in the next message."
        return {"content": [{"type": "text", "text": text}]}

    return create_sdk_mcp_server("trellis", tools=[ask_person])
