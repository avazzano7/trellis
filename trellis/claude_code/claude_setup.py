import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import claude_agent_sdk

NO_CONSOLE_WINDOW = 0x08000000 if sys.platform == "win32" else 0
SIGN_IN_PROBLEM = re.compile(r"authenticat|oauth|not logged in|/login|signed in", re.IGNORECASE)


def find_claude():
    """The person's own Claude Code, or else the copy that comes with the Agent SDK."""
    installed = shutil.which("claude")
    if installed and not installed.lower().endswith((".cmd", ".bat")):
        return installed
    program = "claude.exe" if sys.platform == "win32" else "claude"
    included = Path(claude_agent_sdk.__file__).parent / "_bundled" / program
    return str(included) if included.exists() else None


def is_sign_in_problem(error):
    return bool(SIGN_IN_PROBLEM.search(str(error)))


class ClaudeSignIn:
    """Signing in happens in Claude Code and the browser. Trellis only starts it and waits."""

    def __init__(self):
        self.process = None

    def get_status(self):
        claude = find_claude()
        if not claude:
            return "missing"
        answer = subprocess.run(
            [claude, "auth", "status"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            creationflags=NO_CONSOLE_WINDOW,
        )
        try:
            return "ready" if json.loads(answer.stdout)["loggedIn"] else "signed_out"
        except ValueError:
            return "signed_out"

    def sign_in(self):
        self.stop()
        process = subprocess.Popen(
            [find_claude(), "auth", "login"],
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=NO_CONSOLE_WINDOW,
        )
        self.process = process
        process.wait()
        return self.get_status()

    def stop(self):
        if self.process and self.process.poll() is None:
            self.process.terminate()
