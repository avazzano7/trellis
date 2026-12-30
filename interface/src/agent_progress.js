import { useEffect, useState } from "react";
import { listenToPython } from "./python_bridge";

const UNFINISHED = ["waiting", "working", "asking"];

// What each agent is doing: { [id]: { status, work, startedAt, seconds, brief, received, lookups } }
export function useAgentProgress() {
  const [progress, setProgress] = useState({});

  function change(id, getChanges) {
    setProgress((current) => {
      const agent = current[id] ?? {};
      return { ...current, [id]: { ...agent, ...getChanges(agent) } };
    });
  }

  useEffect(() => {
    listenToPython({
      showStatus: ({ id, status }) => change(id, (agent) => changeStatus(agent, status)),
      showBrief: ({ id, brief, received }) => change(id, () => ({ brief, received, lookups: [] })),
      addAgentLookup: ({ id, lookup }) =>
        change(id, (agent) => ({ lookups: [...(agent.lookups ?? []), lookup], isLookingUp: true })),
      addToWork: ({ id, text }) =>
        change(id, (agent) => ({ work: agent.work + text, isLookingUp: false })),
      showStopped() {
        setProgress((current) =>
          Object.fromEntries(
            Object.entries(current).map(([id, agent]) => [
              id,
              UNFINISHED.includes(agent.status)
                ? { ...agent, ...changeStatus(agent, "stopped") }
                : agent,
            ]),
          ),
        );
      },
    });
  }, []);

  return [progress, setProgress];
}

function changeStatus(agent, status) {
  if (status === "working") {
    const secondsBefore = agent.status === "asking" ? agent.seconds : 0;
    return { status, work: "", startedAt: Date.now() - secondsBefore * 1000 };
  }
  if (agent.status === "working") {
    return { status, seconds: (Date.now() - agent.startedAt) / 1000 };
  }
  return { status };
}
