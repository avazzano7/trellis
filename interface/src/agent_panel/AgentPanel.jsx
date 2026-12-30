import "./agent_panel.css";

export default function AgentPanel({ agent, status, work, onClose }) {
  return (
    <aside className="agent-panel">
      <header>
        <h2>{agent.name}</h2>
        <button onClick={onClose}>Close</button>
      </header>
      <div className={status === "working" ? "agent-details following" : "agent-details"}>
        <div>
          <p className="agent-job">{agent.job}</p>
          {agent.needs.length > 0 && (
            <p className="agent-job">Uses work from {agent.needs.join(", ")}.</p>
          )}
          <h3>Work{status && ` · ${status}`}</h3>
          <p className="agent-work">{work || "Nothing yet."}</p>
        </div>
      </div>
    </aside>
  );
}
