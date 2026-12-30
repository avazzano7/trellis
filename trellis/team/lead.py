from pathlib import Path

from trellis.claude_code.claude_session import ClaudeSession

LEAD_PROMPT = Path(__file__).parent.parent / "prompts" / "lead.md"


def start_lead_session():
    return ClaudeSession(LEAD_PROMPT.read_text(encoding="utf-8"))