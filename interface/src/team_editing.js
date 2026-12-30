const NEW_AGENTS = {
  manager: {
    name: "Manager",
    job: "Splits the work into clear parts and brings the results together.",
  },
  researcher: {
    name: "Researcher",
    job: "Gathers the facts the team needs and says how sure each one is.",
  },
  analyst: {
    name: "Analyst",
    job: "Works through the facts or numbers and explains what they mean.",
  },
  builder: { name: "Builder", job: "Makes the thing itself, such as code, a plan or a design." },
  checker: { name: "Checker", job: "Looks for mistakes and gaps, and says exactly what to fix." },
  writer: {
    name: "Writer",
    job: "Turns the team's work into something clear and pleasant to read.",
  },
  other: { name: "Agent", job: "Describe what this agent should do." },
};

export const AGENT_KINDS = Object.keys(NEW_AGENTS);

export function addAgent(team, kind, model) {
  const { name, job } = NEW_AGENTS[kind];
  let freeName = name;
  for (let number = 2; hasName(team, freeName); number++) freeName = `${name} ${number}`;
  return [
    ...team,
    {
      id: `agent-${Date.now()}`,
      name: freeName,
      kind,
      model,
      job,
      tools: kind === "researcher" ? ["web"] : [],
      needs: [],
    },
  ];
}

export function hasName(team, name) {
  return team.some((agent) => agent.name === name);
}

export function changeAgent(team, id, changes) {
  const oldName = team.find((agent) => agent.id === id).name;
  const newName = changes.name ?? oldName;
  return team.map((agent) => ({
    ...agent,
    ...(agent.id === id ? changes : {}),
    needs: agent.needs.map((name) => (name === oldName ? newName : name)),
  }));
}

export function deleteAgent(team, id) {
  const { name } = team.find((agent) => agent.id === id);
  return team
    .filter((agent) => agent.id !== id)
    .map((agent) => ({ ...agent, needs: agent.needs.filter((need) => need !== name) }));
}

// A line can't lead back to where it started, or the work would never finish.
export function canConnect(team, from, to) {
  const agent = team.find((agent) => agent.name === to);
  return Boolean(agent) && !agent.needs.includes(from) && !dependsOn(team, from, to);
}

export function connect(team, from, to) {
  const connected = team.map((agent) =>
    agent.name === to ? { ...agent, needs: [...agent.needs, from] } : agent,
  );
  return sortIntoWorkingOrder(connected);
}

export function disconnect(team, from, to) {
  return team.map((agent) =>
    agent.name === to ? { ...agent, needs: agent.needs.filter((name) => name !== from) } : agent,
  );
}

export function tidyUp(team) {
  return team.map((agent) => ({ ...agent, place: undefined }));
}

function dependsOn(team, name, possibleSource) {
  if (name === possibleSource) return true;
  const agent = team.find((agent) => agent.name === name);
  return agent.needs.some((need) => dependsOn(team, need, possibleSource));
}

function sortIntoWorkingOrder(team) {
  const sorted = [];
  while (sorted.length < team.length) {
    sorted.push(
      team.find(
        (agent) => !sorted.includes(agent) && agent.needs.every((name) => hasName(sorted, name)),
      ),
    );
  }
  return sorted;
}
