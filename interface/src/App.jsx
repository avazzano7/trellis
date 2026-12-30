import { useEffect, useState } from "react";
import AgentPanel from "./agent_panel/AgentPanel";
import Canvas from "./canvas/Canvas";
import Toolbar from "./canvas/Toolbar";
import Conversation from "./conversation/Conversation";
import { listenToPython, saveTeam } from "./python_bridge";
import { addAgent, deleteAgent, tidyUp } from "./team_editing";
import { createTeam } from "./team_templates";
import "./theme.css";

export default function App() {
  const [{ team, past }, setTeams] = useState({ team: [], past: [] });
  const [statuses, setStatuses] = useState({});
  const [work, setWork] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState(null); // null keeps the whole team in view
  const [working, setWorking] = useState(false);
  const [designing, setDesigning] = useState(false);

  function showTeam(newTeam) {
    setTeams((current) => ({ team: newTeam, past: [...current.past, current.team] }));
  }

  function editTeam(newTeam) {
    showTeam(newTeam);
    saveTeam(newTeam);
  }

  function undo() {
    const previous = past.at(-1);
    setTeams({ team: previous, past: past.slice(0, -1) });
    saveTeam(previous);
  }

  function handleAdd(kind) {
    const newTeam = addAgent(team, kind);
    editTeam(newTeam);
    setSelectedId(newTeam.at(-1).id);
  }

  useEffect(() => {
    listenToPython({
      showTeam(newTeam) {
        showTeam(newTeam);
        setView(null);
        setDesigning(false);
      },
      showDesigning: () => setDesigning(true),
      showStatus({ id, status }) {
        setStatuses((current) => ({ ...current, [id]: status }));
        if (status === "working") setWork((current) => ({ ...current, [id]: "" }));
      },
      addToWork({ id, text }) {
        setWork((current) => ({ ...current, [id]: current[id] + text }));
      },
      showStopped() {
        setStatuses((current) => markUnfinishedAsStopped(current));
      },
    });
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (working || event.target.closest("input, textarea, select")) return;
      if (event.key === "z" && (event.ctrlKey || event.metaKey) && past.length > 0) undo();
      if (event.key === "Delete" && selectedAgent) editTeam(deleteAgent(team, selectedId));
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const selectedAgent = team.find((agent) => agent.id === selectedId);

  return (
    <div className="app">
      <main>
        <Toolbar
          working={working}
          canUndo={past.length > 0}
          canTidy={team.some((agent) => agent.place)}
          onUseTemplate={(name) => {
            editTeam(createTeam(name));
            setView(null);
          }}
          onAdd={handleAdd}
          onUndo={undo}
          onTidy={() => editTeam(tidyUp(team))}
        />
        <Canvas
          team={team}
          statuses={statuses}
          working={working}
          designing={designing && working}
          selectedId={selectedId}
          view={view}
          onViewChange={setView}
          onSelect={setSelectedId}
          onEdit={editTeam}
        />
      </main>
      {selectedAgent && (
        <AgentPanel
          team={team}
          agent={selectedAgent}
          status={statuses[selectedId]}
          work={work[selectedId]}
          working={working}
          onEdit={editTeam}
          onClose={() => setSelectedId(null)}
        />
      )}
      <Conversation
        working={working}
        workingAgents={team.filter((agent) => statuses[agent.id] === "working")}
        setWorking={(isWorking) => {
          setWorking(isWorking);
          setDesigning(false);
        }}
      />
    </div>
  );
}

function markUnfinishedAsStopped(statuses) {
  return Object.fromEntries(
    Object.entries(statuses).map(([id, status]) => [
      id,
      ["waiting", "working", "asking"].includes(status) ? "stopped" : status,
    ]),
  );
}
