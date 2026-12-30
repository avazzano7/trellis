import { useEffect, useState } from "react";
import Canvas from "./canvas/Canvas";
import Conversation from "./conversation/Conversation";
import { onTeamChange } from "./python_bridge";

export default function App() {
  const [team, setTeam] = useState([]);

  useEffect(() => onTeamChange(setTeam), []);

  return (
    <div style={{ display: "flex" }}>
      <Canvas team={team} />
      <Conversation />
    </div>
  );
}