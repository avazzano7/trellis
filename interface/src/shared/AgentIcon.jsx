import "./agent_icon.css";

const SHAPES = {
  lead: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z",
  manager: "M12 4v5M5 20v-5h14v5M12 9v6M9 4h6",
  researcher: "M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l4 4",
  analyst: "M5 20v-7M12 20V4M19 20v-11",
  builder: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  checker: "M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4",
  writer: "M4 20l1-5L16 4l4 4L9 19z",
  other: "M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M5 20c0-4 3-6 7-6s7 2 7 6",
};

export default function AgentIcon({ kind }) {
  return (
    <span className="agent-icon" data-kind={kind}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={SHAPES[kind] ?? SHAPES.other} />
      </svg>
    </span>
  );
}
