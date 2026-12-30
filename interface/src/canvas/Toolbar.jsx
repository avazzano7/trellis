import { useEffect, useState } from "react";
import { deleteSavedTeam, listSavedTeams, saveTeamForReuse } from "../python_bridge";
import AgentIcon from "../shared/AgentIcon";
import Logo from "../shared/Logo";
import { AGENT_KINDS } from "../team_editing";
import { TEMPLATE_NAMES } from "../team_templates";
import "./toolbar.css";

export default function Toolbar({
  working,
  canUndo,
  canTidy,
  team,
  onUseTemplate,
  onUseSavedTeam,
  onAdd,
  onUndo,
  onTidy,
}) {
  const [savedTeams, setSavedTeams] = useState([]);

  useEffect(() => {
    listSavedTeams().then(setSavedTeams);
  }, []);

  async function handleSave(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get("name").trim();
    if (!name) return;
    setSavedTeams(await saveTeamForReuse(name, team));
    form.reset();
  }

  return (
    <header className="toolbar">
      <h1>
        <Logo size={34} />
        Trellis
      </h1>
      <Menu label="Templates" disabled={working}>
        {TEMPLATE_NAMES.map((name) => (
          <button key={name} onClick={() => onUseTemplate(name)}>
            {name}
          </button>
        ))}
        {savedTeams.length > 0 && <strong>Your teams</strong>}
        {savedTeams.map((saved) => (
          <div key={saved.id} className="saved-team">
            <button onClick={() => onUseSavedTeam(saved)}>{saved.name}</button>
            <button
              aria-label={`Delete ${saved.name}`}
              title="Delete this saved team"
              onClick={async (event) => {
                event.stopPropagation();
                setSavedTeams(await deleteSavedTeam(saved.id));
              }}
            >
              ×
            </button>
          </div>
        ))}
        {team.length > 0 && (
          <form onSubmit={handleSave} onClick={(event) => event.stopPropagation()}>
            <input
              name="name"
              maxLength={40}
              placeholder="Save this team as…"
              aria-label="Save this team as"
            />
            <button>Save</button>
          </form>
        )}
      </Menu>
      <Menu label="Add agent" disabled={working}>
        {AGENT_KINDS.map((kind) => (
          <button key={kind} className="kind" onClick={() => onAdd(kind)}>
            <AgentIcon kind={kind} />
            {kind}
          </button>
        ))}
      </Menu>
      <button disabled={working || !canUndo} onClick={onUndo}>
        Undo
      </button>
      <button disabled={working || !canTidy} onClick={onTidy}>
        Tidy up
      </button>
    </header>
  );
}

function Menu({ label, disabled, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="menu">
      <button disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
      </button>
      {open && !disabled && (
        <>
          <div className="click-away" onClick={() => setOpen(false)} />
          <div className="choices" onClick={() => setOpen(false)}>
            {children}
          </div>
        </>
      )}
    </div>
  );
}
