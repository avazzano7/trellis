import { useState } from "react";
import AgentIcon from "../shared/AgentIcon";
import Logo from "../shared/Logo";
import { AGENT_KINDS } from "../team_editing";
import { TEMPLATE_NAMES } from "../team_templates";
import "./toolbar.css";

export default function Toolbar({
  working,
  canUndo,
  canTidy,
  onUseTemplate,
  onAdd,
  onUndo,
  onTidy,
}) {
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
