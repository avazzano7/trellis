import { useState } from "react";
import { CARD_HEIGHT, CARD_WIDTH, LEAD, layOutTeam } from "./team_layout";
import "./canvas.css";

export default function Canvas({ team }) {
  const [hovered, setHovered] = useState(null);
  const { places, links, width, height } = layOutTeam(team);

  const cards = [
    { id: LEAD, name: "Lead", job: "Talks with you and runs the team." },
    ...team.map((agent) => ({ id: agent.name, ...agent })),
  ];

  function lineClass(link) {
    if (hovered === null) return "line";
    return link.from === hovered || link.to === hovered ? "line lit" : "line faded";
  }

  return (
    <section className="canvas">
      <div className="team" style={{ width, height }}>
        <svg width={width} height={height}>
          {links.map((link) => (
            <path key={`${link.from} to ${link.to}`} className={lineClass(link)} d={link.path} />
          ))}
        </svg>
        {cards.map((card) => (
          <article
            key={card.id}
            className={card.id === LEAD ? "agent lead" : "agent"}
            style={{
              left: places[card.id].left,
              top: places[card.id].top,
              width: CARD_WIDTH,
              height: CARD_HEIGHT,
            }}
            title={card.job}
            onMouseEnter={() => setHovered(card.id)}
            onMouseLeave={() => setHovered(null)}
          >
            <strong>{card.name}</strong>
            <p>{card.job}</p>
          </article>
        ))}
      </div>
      {team.length === 0 && <p className="hint">No team yet. Ask the Lead to build one.</p>}
    </section>
  );
}