import re

from claude_agent_sdk import ClaudeAgentOptions, ClaudeSDKClient

from trellis.claude_code.claude_setup import find_claude

HIDDEN_MODELS = ("fable",)
FALLBACK_MODEL = "opus"


async def list_models():
    """The models this person's Claude Code offers, and which one Trellis starts with."""
    options = ClaudeAgentOptions(cli_path=find_claude(), tools=[], setting_sources=[])
    async with ClaudeSDKClient(options=options) as client:
        offered = (await client.get_server_info())["models"]

    models = [
        describe_model(model)
        for model in offered
        if model["value"] != "default" and not model["value"].startswith(HIDDEN_MODELS)
    ]
    usual_name = next((m.get("resolvedModel") for m in offered if m["value"] == "default"), None)
    default = next(
        (m["value"] for m in offered[1:] if m.get("resolvedModel") == usual_name),
        FALLBACK_MODEL,
    )
    if default not in [model["value"] for model in models]:
        default = models[0]["value"]
    return {"models": models, "default": default}


def describe_model(model):
    return {
        "value": model["value"],
        "name": name_model(model),
        "description": model.get("description", ""),
    }


def name_model(model):
    """Turn an id like "claude-opus-5-6" into "Opus 5.6"."""
    match = re.match(r"claude-([a-z]+)-(\d+)(?:-(\d{1,2})(?!\d))?", model.get("resolvedModel") or "")
    if not match:
        return model["displayName"]
    family, *version = [part for part in match.groups() if part]
    name = f"{family.capitalize()} {'.'.join(version)}"
    return f"{name} (1M)" if "[1m]" in model["value"] else name
