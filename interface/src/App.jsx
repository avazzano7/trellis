import { useEffect, useState } from "react";
import AgentPanel from "./agent_panel/AgentPanel";
import LeadPanel from "./agent_panel/LeadPanel";
import { useAgentProgress } from "./agent_progress";
import Canvas from "./canvas/Canvas";
import { LEAD } from "./canvas/team_layout";
import Toolbar from "./canvas/Toolbar";
import Conversation from "./conversation/Conversation";
import { useConversation } from "./conversation/use_conversation";
import {
  getModels,
  listenToPython,
  newConversation,
  openConversation,
  openLatestConversation,
  saveTeam,
  setLeadModel,
} from "./python_bridge";
import { addAgent, deleteAgent, tidyUp } from "./team_editing";
import { copyTeam, createTeam } from "./team_templates";
import "./theme.css";
import UsagePanel from "./usage/UsagePanel";
import { useSignIn } from "./welcome/use_sign_in";
import WelcomeScreen from "./welcome/WelcomeScreen";

export default function App() {
  const [{ team, past }, setTeams] = useState({ team: [], past: [] });
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState(null); // null keeps the whole team in view
  const [designing, setDesigning] = useState(false);
  const [models, setModels] = useState([]);
  const [leadModel, setLeadModelShown] = useState(null);
  const [defaultModel, setDefaultModel] = useState(null);
  const [progress, setProgress] = useAgentProgress();
  const [usage, setUsage] = useState([]);
  const [planLimits, setPlanLimits] = useState({});
  const { status: signInStatus, startSignIn } = useSignIn();
  const [hasEntered, setHasEntered] = useState(false);
  const conversation = useConversation(startSignIn);
  const { working } = conversation;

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
    const newTeam = addAgent(team, kind, defaultModel);
    editTeam(newTeam);
    setSelectedId(newTeam.at(-1).id);
  }

  function replaceTeam(newTeam) {
    editTeam(newTeam);
    setView(null);
  }

  // Puts a saved conversation back on the screen.
  async function show(opening) {
    const saved = await opening;
    setTeams({ team: saved.team, past: [] });
    setProgress(saved.progress);
    setUsage(saved.usage);
    setLeadModelShown(saved.leadModel);
    setSelectedId(null);
    setView(null);
    conversation.load(saved);
  }

  function handleLeadModel(model) {
    setLeadModelShown(model);
    setLeadModel(model);
  }

  useEffect(() => {
    listenToPython({
      showTeam(newTeam) {
        showTeam(newTeam);
        setView(null);
        setDesigning(false);
      },
      showDesigning: () => setDesigning(true),
      addUsage: (used) => setUsage((current) => [...current, used]),
      showPlanLimit: (limit) => setPlanLimits((current) => ({ ...current, [limit.type]: limit })),
    });
    show(openLatestConversation());
  }, []);

  // The models on offer can depend on who is signed in.
  useEffect(() => {
    if (signInStatus !== "ready") return;
    setHasEntered(true);
    getModels().then((found) => {
      setModels(found.models);
      setDefaultModel(found.default);
    });
  }, [signInStatus]);

  useEffect(() => {
    if (!working) setDesigning(false);
  }, [working]);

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
      <WelcomeScreen status={hasEntered ? "ready" : signInStatus} onSignIn={startSignIn} />
      <main>
        <Toolbar
          working={working}
          canUndo={past.length > 0}
          canTidy={team.some((agent) => agent.place)}
          team={team}
          onUseTemplate={(name) => replaceTeam(createTeam(name, defaultModel))}
          onUseSavedTeam={(saved) => replaceTeam(copyTeam(saved.team))}
          onAdd={handleAdd}
          onUndo={undo}
          onTidy={() => editTeam(tidyUp(team))}
        />
        <Canvas
          team={team}
          progress={progress}
          models={models}
          leadModel={leadModel ?? defaultModel}
          working={working}
          talkingAgentId={conversation.talkingAgentId}
          designing={designing}
          selectedId={selectedId}
          view={view}
          onViewChange={setView}
          onSelect={setSelectedId}
          onEdit={editTeam}
        />
        <UsagePanel usage={usage} planLimits={planLimits} />
      </main>
      {selectedId === LEAD && (
        <LeadPanel
          team={team}
          progress={progress}
          models={models}
          model={leadModel ?? defaultModel}
          working={working}
          onModel={handleLeadModel}
          onClose={() => setSelectedId(null)}
        />
      )}
      {selectedAgent && (
        <AgentPanel
          team={team}
          agent={selectedAgent}
          progress={progress[selectedId]}
          models={models}
          working={working}
          onEdit={editTeam}
          onSend={conversation.sendToAgent}
          onClose={() => setSelectedId(null)}
        />
      )}
      <Conversation
        conversation={conversation}
        team={team}
        progress={progress}
        onNew={() => show(newConversation())}
        onOpen={(id) => show(openConversation(id))}
      />
    </div>
  );
}
