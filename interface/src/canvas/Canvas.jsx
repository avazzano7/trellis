import "./canvas.css";

export default function Canvas({ team }) {
  if (team.length === 0) {
    return <section className="canvas">No team yet. Ask the Lead to build one.</section>;
  }

  return (
    <section className="canvas">
      {team.map((agent) => (
        <article key={agent.name} className="agent">
          <strong>{agent.name}</strong>
          <p>{agent.job}</p>
          {agent.needs.length > 0 && <small>Uses work from {agent.needs.join(", ")}</small>}
        </article>
      ))}
    </section>
  );
}