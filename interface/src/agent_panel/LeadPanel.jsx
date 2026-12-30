import AgentIcon from "../shared/AgentIcon";
import ModelChoice from "../shared/ModelChoice";
import "./agent_panel.css";

export default function LeadPanel({ team, progress, models, model, working, onModel, onClose }) {
  const briefed = team.filter((agent) => progress[agent.id]?.brief);

  return (
    <aside className="agent-panel">
      <header>
        <AgentIcon kind="lead" />
        <h2>Lead</h2>
        <button onClick={onClose}>Close</button>
      </header>
      <div className="agent-details">
        <div>
          <fieldset disabled={working}>
            <ModelChoice models={models} value={model} onChange={onModel} />
          </fieldset>
          <h3>What the Lead told each agent</h3>
          {briefed.length === 0 && <p className="nothing-yet">No briefs yet.</p>}
          {briefed.map((agent) => (
            <section key={agent.id} className="brief">
              <strong>
                <AgentIcon kind={agent.kind} />
                {agent.name}
              </strong>
              <p>{progress[agent.id].brief}</p>
            </section>
          ))}
        </div>
      </div>
    </aside>
  );
}
