import { useEffect, useRef, useState } from "react";
import AgentIcon from "../shared/AgentIcon";
import { describeLookup } from "../shared/Lookups";
import ThinkingDots from "../shared/ThinkingDots";
import Timer from "../shared/Timer";
import WebIcon from "../shared/WebIcon";
import { canConnect, changeAgent, connect, disconnect } from "../team_editing";
import { fitTeam, moveView, zoomView } from "./canvas_view";
import { CARD_HEIGHT, CARD_WIDTH, drawCurve, LEAD, layOutTeam } from "./team_layout";
import "./canvas.css";

const ACTIVE_STATUSES = ["working", "Thinking", "Designing the team"];
const STATUS_NAMES = { asking: "Needs your answer" };

// Drawn on the canvas while the Lead designs its first team.
const SKETCH = layOutTeam([
  { name: "first", needs: [] },
  { name: "second", needs: [] },
  { name: "last", needs: ["first", "second"] },
]);

const LEAD_CARD = {
  id: LEAD,
  name: "Lead",
  kind: "lead",
  job: "Talks with you and runs the team.",
  tools: ["web"],
};

export default function Canvas({
  team,
  progress,
  models,
  leadModel,
  working,
  talkingAgentId,
  designing,
  selectedId,
  view,
  onViewChange,
  onSelect,
  onEdit,
}) {
  const [hovered, setHovered] = useState(null);
  const [hoveredLine, setHoveredLine] = useState(null);
  const [drag, setDrag] = useState(null);
  const [newLine, setNewLine] = useState(null);
  const [pan, setPan] = useState(null);
  const [size, setSize] = useState({ width: 800, height: 700 });
  const canvas = useRef(null);

  const sketching = designing && team.length === 0;
  const currentView = view ?? fitTeam(sketching ? SKETCH : layOutTeam(team), size);
  const { places, links } = layOutTeam(
    drag?.place
      ? team.map((agent) => (agent.id === drag.id ? { ...agent, place: drag.place } : agent))
      : team,
  );
  const modelName = (value) => models.find((model) => model.value === value)?.name;
  const lineToDelete = !working && links.find((link) => lineName(link) === hoveredLine);
  const kindOf = { [LEAD]: "lead", ...Object.fromEntries(team.map((a) => [a.name, a.kind])) };
  const teamIsBusy = team.some(({ id }) => ["working", "asking"].includes(progress[id]?.status));
  const leadIsThinking = working && !teamIsBusy && !talkingAgentId;
  const statusOf = Object.fromEntries(
    team.map((agent) => [agent.name, progress[agent.id]?.status]),
  );

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);

  // Scrolling moves the canvas, and Ctrl + scrolling zooms it.
  useEffect(() => {
    const element = canvas.current;
    function handleWheel(event) {
      event.preventDefault();
      onViewChange((view) => {
        const start = view ?? currentView;
        return event.ctrlKey
          ? zoomView(start, event.deltaY, mouseOnCanvas(event))
          : moveView(start, -event.deltaX, -event.deltaY);
      });
    }
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  });

  // Brings a selected agent back into view, for example when its panel covers it.
  useEffect(() => {
    const card = document.querySelector(".agent.selected")?.getBoundingClientRect();
    if (!view || !card) return;
    const edge = canvas.current.getBoundingClientRect();
    const x = Math.max(0, edge.left + 20 - card.left) - Math.max(0, card.right + 20 - edge.right);
    const y = Math.max(0, edge.top + 20 - card.top) - Math.max(0, card.bottom + 20 - edge.bottom);
    if (x || y) onViewChange(moveView(view, x, y));
  }, [selectedId, size.width]);

  function mouseOnCanvas(event) {
    const { left, top } = canvas.current.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  }

  function startPan(event) {
    if (event.button !== 0 || event.target.closest(".agent, .line-hover-area, button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setPan({ x: event.clientX, y: event.clientY, view: currentView });
  }

  function movePan(event) {
    if (!pan) return;
    onViewChange(moveView(pan.view, event.clientX - pan.x, event.clientY - pan.y));
  }

  function startDrag(event, agent) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { left, top } = places[agent.name];
    setDrag({ id: agent.id, startX: event.clientX, startY: event.clientY, left, top });
  }

  function moveDrag(event) {
    if (!drag) return;
    const x = event.clientX - drag.startX;
    const y = event.clientY - drag.startY;
    if (!drag.place && Math.hypot(x, y) < 5) return;
    const { zoom } = currentView;
    setDrag({ ...drag, place: { left: drag.left + x / zoom, top: drag.top + y / zoom } });
    onViewChange(currentView);
  }

  function endDrag() {
    if (!drag) return;
    if (drag.place) onEdit(changeAgent(team, drag.id, { place: drag.place }));
    else onSelect(drag.id);
    setDrag(null);
  }

  function startLine(event, agent) {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const { center, top } = places[agent.name];
    const start = { x: center, y: top + CARD_HEIGHT };
    setNewLine({ from: agent.name, start, end: start });
  }

  function moveLine(event) {
    if (!newLine) return;
    const mouse = mouseOnCanvas(event);
    const end = {
      x: (mouse.x - currentView.x) / currentView.zoom,
      y: (mouse.y - currentView.y) / currentView.zoom,
    };
    setNewLine({ ...newLine, end });
  }

  function endLine(event) {
    if (!newLine) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".agent");
    const to = target?.dataset.name;
    if (canConnect(team, newLine.from, to)) onEdit(connect(team, newLine.from, to));
    setNewLine(null);
  }

  function cardClass(agent) {
    const classes = ["agent", progress[agent.id]?.status];
    if (agent.id === talkingAgentId) classes.push("working");
    if (agent.id === selectedId) classes.push("selected");
    if (agent.id === drag?.id && drag.place) classes.push("dragging");
    if (newLine && agent.name !== newLine.from) {
      classes.push(canConnect(team, newLine.from, agent.name) ? "can-connect" : "cannot-connect");
    }
    return classes.filter(Boolean).join(" ");
  }

  function lineClass(link) {
    if (!working && lineName(link) === hoveredLine) return "line deleting";
    let line = link.from === LEAD ? "line from-lead" : "line";
    if (statusOf[link.to] === "working") line = "line moving";
    else if (statusOf[link.from] === "done") line = "line finished";
    if (hovered === null) return line;
    return link.from === hovered || link.to === hovered ? `${line} lit` : `${line} faded`;
  }

  function cardPlace(name) {
    const { left, top } = places[name];
    return { left, top, width: CARD_WIDTH, height: CARD_HEIGHT };
  }

  return (
    <section
      ref={canvas}
      className={pan ? "canvas panning" : "canvas"}
      style={{
        backgroundPosition: `${currentView.x}px ${currentView.y}px`,
        backgroundSize: `${22 * currentView.zoom}px ${22 * currentView.zoom}px`,
      }}
      onPointerDown={startPan}
      onPointerMove={movePan}
      onPointerUp={() => setPan(null)}
      onPointerCancel={() => setPan(null)}
    >
      <div
        className="team"
        style={{
          transform: `translate(${currentView.x}px, ${currentView.y}px) scale(${currentView.zoom})`,
        }}
      >
        <svg>
          {links.map((link) => (
            <g key={lineName(link)} data-kind={kindOf[link.from]}>
              <path className={lineClass(link)} d={link.path} />
              {statusOf[link.to] === "working" && <TravelingDots path={link.path} />}
            </g>
          ))}
          {!working &&
            links
              .filter((link) => link.from !== LEAD)
              .map((link) => (
                <path
                  key={lineName(link)}
                  className="line-hover-area"
                  d={link.path}
                  onMouseEnter={() => setHoveredLine(lineName(link))}
                  onMouseLeave={() => setHoveredLine(null)}
                  onClick={() => {
                    setHoveredLine(null);
                    onEdit(disconnect(team, link.from, link.to));
                  }}
                >
                  <title>{`Click to delete the line from ${lineName(link)}`}</title>
                </path>
              ))}
          {newLine && (
            <path
              className="line new"
              d={`M ${newLine.start.x} ${newLine.start.y} ${drawCurve(newLine.start, newLine.end)}`}
            />
          )}
        </svg>

        <article
          className={`agent lead ${leadIsThinking ? "thinking" : ""} ${selectedId === LEAD ? "selected" : ""}`}
          data-kind="lead"
          style={cardPlace(LEAD)}
          tabIndex={0}
          onClick={() => onSelect(LEAD)}
          onKeyDown={(event) => event.key === "Enter" && onSelect(LEAD)}
          onMouseEnter={() => setHovered(LEAD)}
          onMouseLeave={() => setHovered(null)}
        >
          <CardContent
            agent={LEAD_CARD}
            progress={{
              status: designing ? "Designing the team" : leadIsThinking ? "Thinking" : undefined,
            }}
            model={modelName(leadModel)}
          />
        </article>

        {team.map((agent) => (
          <article
            key={agent.id}
            className={cardClass(agent)}
            data-kind={agent.kind}
            data-name={agent.name}
            style={cardPlace(agent.name)}
            title={agent.job}
            tabIndex={0}
            onKeyDown={(event) => event.key === "Enter" && onSelect(agent.id)}
            onPointerDown={(event) => startDrag(event, agent)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={() => setDrag(null)}
            onMouseEnter={() => setHovered(agent.name)}
            onMouseLeave={() => setHovered(null)}
          >
            <CardContent
              agent={agent}
              progress={progress[agent.id]}
              model={modelName(agent.model)}
            />
            {!working && (
              <span
                className="line-handle"
                title="Drag to another agent to pass on this agent's work"
                onPointerDown={(event) => startLine(event, agent)}
                onPointerMove={moveLine}
                onPointerUp={endLine}
                onPointerCancel={() => setNewLine(null)}
              />
            )}
          </article>
        ))}

        {sketching && <Sketch />}
        {team.length === 0 && !designing && (
          <p className="hint">No team yet. Ask the Lead to build one, or add an agent yourself.</p>
        )}
        {lineToDelete && (
          <svg className="delete-mark">
            <g transform={`translate(${lineToDelete.middle.x} ${lineToDelete.middle.y})`}>
              <circle r="12" />
              <path d="M-4 -4 4 4 M4 -4 -4 4" />
            </g>
          </svg>
        )}
      </div>
      <button className="fit" disabled={!view} onClick={() => onViewChange(null)}>
        Fit
      </button>
    </section>
  );
}

// Shows work flowing along a line to the agent that is using it.
function TravelingDots({ path }) {
  return ["0s", "-0.8s"].map((begin) => (
    <circle key={begin} className="traveling-dot" r="5">
      <animateMotion path={path} begin={begin} dur="1.6s" repeatCount="indefinite" />
    </circle>
  ));
}

function Sketch() {
  return (
    <svg className="sketch">
      {SKETCH.links.map((link) => (
        <path key={lineName(link)} pathLength="1" d={link.path} />
      ))}
      {["first", "second", "last"].map((name) => (
        <rect
          key={name}
          pathLength="1"
          x={SKETCH.places[name].left}
          y={SKETCH.places[name].top}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          rx="13"
        />
      ))}
    </svg>
  );
}

function lineName(link) {
  return `${link.from} to ${link.to}`;
}

function CardContent({ agent, progress, model }) {
  const status = progress?.status;
  const newestWork =
    status === "working" &&
    (progress.isLookingUp
      ? describeLookup(progress.lookups.at(-1))
      : plainText(progress.work).slice(-110));

  return (
    <>
      <header>
        <AgentIcon kind={agent.kind} />
        <div>
          <strong>{agent.name}</strong>
          {status && (
            <small>
              {STATUS_NAMES[status] ?? status}
              {ACTIVE_STATUSES.includes(status) && <ThinkingDots />}
            </small>
          )}
        </div>
      </header>
      <p>{newestWork || agent.job}</p>
      <footer>
        <span>{model}</span>
        {agent.tools?.includes("web") && <WebIcon />}
        <span className="timer">
          <Timer progress={progress} />
        </span>
      </footer>
    </>
  );
}

function plainText(work) {
  return work
    .replace(/<\/?item[^>]*>?/g, " ")
    .replace(/[*#`|]+/g, "")
    .replace(/\s+/g, " ");
}
