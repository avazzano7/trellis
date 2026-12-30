import { useEffect, useState } from "react";
import { CARD_HEIGHT, CARD_WIDTH, LEAD, layOutTeam } from "./team_layout";
import "./canvas.css";

export default function Canvas({ team, statuses, selectedName, onSelect }) {
  const [hovered, setHovered] = useState(null);
  const { places, links, width, height } = layOutTeam(team);

  useEffect(() => {
    document
      .querySelector(".agent.selected")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selectedName]);

  const cards = [
    { id: LEAD, name: "Lead", job: "Talks with you and runs the team." },
    ...team.map((agent) => ({ id: agent.name, ...agent })),
  ];

  function cardClass(card) {
    if (card.id === LEAD) return "agent lead";
    const selected = card.id === selectedName ? "selected" : "";
    return `agent ${statuses[card.id] ?? ""} ${selected}`;
  }

  function lineClass(link) {
    const line = statuses[link.to] === "working" ? "line moving" : "line";
    if (hovered === null) return line;
    return link.from === hovered || link.to === hovered ? `${line} lit` : `${line} faded`;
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
            className={cardClass(card)}
            style={{
              left: places[card.id].left,
              top: places[card.id].top,
              width: CARD_WIDTH,
              height: CARD_HEIGHT,
            }}
            title={card.job}
            onClick={() => card.id !== LEAD && onSelect(card.id)}
            onMouseEnter={() => setHovered(card.id)}
            onMouseLeave={() => setHovered(null)}
          >
            <strong>{card.name}</strong>
            {statuses[card.id] && <small>{statuses[card.id]}</small>}
            <p>{card.job}</p>
          </article>
        ))}
      </div>
      {team.length === 0 && <p className="hint">No team yet. Ask the Lead to build one.</p>}
    </section>
  );
}
