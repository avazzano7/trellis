import AgentIcon from "../shared/AgentIcon";
import FormattedText from "../shared/FormattedText";
import Lookups from "../shared/Lookups";
import MessageBox from "../shared/MessageBox";
import ModelChoice from "../shared/ModelChoice";
import Timer from "../shared/Timer";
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

export default function AgentPanel({
  team,
  agent,
  progress,
  models,
  working,
  onEdit,
  onSend,
  onClose,
}) {
  const { status, work, brief, received, lookups } = progress ?? {};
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
              <ModelChoice
                models={models}
                value={agent.model}
                onChange={(model) => onEdit(changeAgent(team, agent.id, { model }))}
              />
              <label>
                Job
                <textarea
                  key={agent.id + agent.job}
                  rows={3}
                  defaultValue={agent.job}
                  onBlur={(event) => saveText(event, "job")}
                />
              </label>
              <strong>Can use</strong>
              <label className="need">
                <input
                  type="checkbox"
                  checked={agent.tools?.includes("web") ?? false}
                  onChange={(event) =>
                    onEdit(
                      changeAgent(team, agent.id, { tools: event.target.checked ? ["web"] : [] }),
                    )
                  }
                />
                Web search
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
          {brief && (
            <details>
              <summary>Brief from the Lead</summary>
              <p className="received">{brief}</p>
              <details>
                <summary>Everything this agent received</summary>
                <p className="received">{received}</p>
              </details>
            </details>
          )}
          <h3>
            Work{status && ` · ${status} `} <Timer progress={progress} />
          </h3>
          <Lookups lookups={lookups} />
          {work ? <FormattedText text={work} /> : <p className="nothing-yet">Nothing yet.</p>}
        </div>
      </div>
      <MessageBox
        key={agent.id}
        label={`Message ${agent.name}`}
        disabled={working}
        onSend={(text) => onSend(agent, text)}
      />
    </aside>
  );
}
