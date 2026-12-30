const TEMPLATES = {
  "App development": [
    agent(
      "Architect",
      "manager",
      "Designs the solution: its parts, inputs, outputs and tricky cases. Keeps it simple and doesn't write the full code.",
    ),
    agent("Developer", "builder", "Writes the complete working code from the design.", [
      "Architect",
    ]),
    agent(
      "Test writer",
      "checker",
      "Writes focused tests from the design, using the names it defines.",
      ["Architect"],
    ),
    agent(
      "Reviewer",
      "checker",
      "Reviews the code and tests together. Lists real bugs, mismatches and missing requirements, each with a fix.",
      ["Developer", "Test writer"],
    ),
    agent(
      "Integrator",
      "builder",
      "Applies the review and returns the final code and tests, complete, with brief usage notes.",
      ["Developer", "Test writer", "Reviewer"],
    ),
  ],
  Analytics: [
    agent(
      "Data checker",
      "checker",
      "Inspects the data only. Looks for duplicates, missing rows and values that don't fit, and says how each could change the conclusion.",
    ),
    agent(
      "Analyst",
      "analyst",
      "Works out what the numbers say, showing the steps and separating facts from guesses.",
    ),
    agent(
      "Verifier",
      "checker",
      "Checks the analysis against the data and the data checker's notes. Corrects mistakes and gives the final findings.",
      ["Data checker", "Analyst"],
    ),
  ],
  Decision: [
    agent(
      "Case for",
      "analyst",
      "Makes the strongest honest case for the first option.",
      [],
      ["web"],
    ),
    agent(
      "Case against",
      "analyst",
      "Makes the strongest honest case for the alternative.",
      [],
      ["web"],
    ),
    agent(
      "Decider",
      "manager",
      "Weighs both cases. Gives one recommendation, the main reason, and what would change it.",
      ["Case for", "Case against"],
    ),
  ],
  Research: [
    agent(
      "Background",
      "researcher",
      "Explains what is known about the topic and how sure each point is.",
      [],
      ["web"],
    ),
    agent(
      "Other views",
      "researcher",
      "Looks for disagreements, exceptions and what is often missed.",
      [],
      ["web"],
    ),
    agent(
      "Fact checker",
      "checker",
      "Compares both sets of findings. Flags claims that are weak, outdated or in conflict.",
      ["Background", "Other views"],
      ["web"],
    ),
    agent(
      "Report writer",
      "writer",
      "Writes a clear report from the checked findings and keeps the doubts visible.",
      ["Background", "Other views", "Fact checker"],
    ),
  ],
  Writing: [
    agent("Planner", "manager", "Works out the audience, the main point and an outline."),
    agent("Writer", "writer", "Writes the full piece from the outline.", ["Planner"]),
    agent(
      "Editor",
      "checker",
      "Marks what is unclear, repeated or missing, with a better version of each.",
      ["Planner", "Writer"],
    ),
    agent("Final writer", "writer", "Applies the edits and returns the finished piece.", [
      "Writer",
      "Editor",
    ]),
  ],
  "Just the Lead": [],
};

export const TEMPLATE_NAMES = Object.keys(TEMPLATES);

export function createTeam(templateName, model) {
  return copyTeam(TEMPLATES[templateName].map((agent) => ({ ...agent, model })));
}

// New ids keep a copy separate from the team it came from.
export function copyTeam(team) {
  return team.map((agent, index) => ({ ...agent, id: `agent-${Date.now()}-${index}` }));
}

function agent(name, kind, job, needs = [], tools = []) {
  return { name, kind, job, needs, tools };
}
