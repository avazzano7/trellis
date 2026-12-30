import { useEffect, useState } from "react";
import AgentPanel from "./agent_panel/AgentPanel";
import Canvas from "./canvas/Canvas";
import Conversation from "./conversation/Conversation";
import { listenToPython } from "./python_bridge";

export default function App() {
  const [team, setTeam] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [work, setWork] = useState({});
  const [selectedName, setSelectedName] = useState(null);

  useEffect(() => {
    listenToPython({
      showTeam: setTeam,
      showStatus({ name, status }) {
        setStatuses((current) => ({ ...current, [name]: status }));
        if (status === "working") setWork((current) => ({ ...current, [name]: "" }));
      },
      addToWork({ name, text }) {
        setWork((current) => ({ ...current, [name]: current[name] + text }));
      },
      showStopped() {
        setStatuses((current) => markUnfinishedAsStopped(current));
      },
    });
  }, []);

  const selectedAgent = team.find((agent) => agent.name === selectedName);

  return (
    <div style={{ display: "flex" }}>
      <Canvas
        team={team}
        statuses={statuses}
        selectedName={selectedName}
        onSelect={setSelectedName}
      />
      {selectedAgent && (
        <AgentPanel
          key={selectedName}
          agent={selectedAgent}
          status={statuses[selectedName]}
          work={work[selectedName]}
          onClose={() => setSelectedName(null)}
        />
      )}
      <Conversation />
    </div>
  );
}

function markUnfinishedAsStopped(statuses) {
  return Object.fromEntries(
    Object.entries(statuses).map(([name, status]) => [
      name,
      status === "waiting" || status === "working" ? "stopped" : status,
    ]),
  );
}
