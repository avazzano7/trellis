import AgentIcon from "../shared/AgentIcon";
import FormattedText from "../shared/FormattedText";
import {
  AGENT_KINDS,
  canConnect,
  changeAgent,
  connect,
  deleteAgent,
  disconnect,
  hasName,
} from "../team_editing";
import "./agent_panel.css";

export default function AgentPanel({ team, agent, status, work, working, onEdit, onClose }) {
  const others = team.filter((other) => other.id !== agent.id);

  function saveText(event, field) {
    const text = event.target.value.trim();
    if (text === agent[field]) return;
    if (!text || (field === "name" && hasName(team, text))) event.target.value = agent[field];
    else onEdit(changeAgent(team, agent.id, { [field]: text }));
  }

  function toggleNeed(name) {
    const edit = agent.needs.includes(name) ? disconnect : connect;
    onEdit(edit(team, name, agent.name));
  }

  return (
    <aside className="agent-panel">
      <header>
        <AgentIcon kind={agent.kind} />
        <h2>{agent.name}</h2>
        <button onClick={onClose}>Close</button>
      </header>
      <div className={status === "working" ? "agent-details following" : "agent-details"}>
        <div>
          <details key={agent.id} open={!work}>
            <summary>Set up</summary>
            <fieldset disabled={working}>
              <label>
                Name
                <input
                  key={agent.id + agent.name}
                  defaultValue={agent.name}
                  maxLength={40}
                  onBlur={(event) => saveText(event, "name")}
                  onKeyDown={(event) => event.key === "Enter" && event.target.blur()}
                />
              </label>
              <label>
                Kind
                <select
                  value={agent.kind}
                  onChange={(event) =>
                    onEdit(changeAgent(team, agent.id, { kind: event.target.value }))
                  }
                >
                  {AGENT_KINDS.map((kind) => (
                    <option key={kind}>{kind}</option>
                  ))}
                </select>
              </label>
              <label>
                Job
                <textarea
                  key={agent.id + agent.job}
                  rows={3}
                  defaultValue={agent.job}
                  onBlur={(event) => saveText(event, "job")}
                />
              </label>
              {others.length > 0 && <strong>Uses work from</strong>}
              {others.map((other) => (
                <label key={other.id} className="need">
                  <input
                    type="checkbox"
                    checked={agent.needs.includes(other.name)}
                    disabled={
                      !agent.needs.includes(other.name) && !canConnect(team, other.name, agent.name)
                    }
                    onChange={() => toggleNeed(other.name)}
                  />
                  {other.name}
                </label>
              ))}
              <button className="delete" onClick={() => onEdit(deleteAgent(team, agent.id))}>
                Delete agent
              </button>
            </fieldset>
          </details>
          <h3>Work{status && ` · ${status}`}</h3>
          {work ? <FormattedText text={work} /> : <p className="nothing-yet">Nothing yet.</p>}
        </div>
      </div>
    </aside>
  );
}
