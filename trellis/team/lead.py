from pathlib import Path

from trellis.claude_code.claude_session import ClaudeSession
from trellis.team.team_builder import create_team_tools

LEAD_PROMPT = Path(__file__).parent.parent / "prompts" / "lead.md"


def start_lead_session(show_team):
    instructions = LEAD_PROMPT.read_text(encoding="utf-8")
    return ClaudeSession(instructions, create_team_tools(show_team))