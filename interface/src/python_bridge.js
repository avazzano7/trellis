// Resolves once Python's functions can be called from this page.
const pythonIsReady = new Promise((resolve) => {
  if (window.pywebview?.api) resolve();
  else window.addEventListener("pywebviewready", resolve, { once: true });
});

export async function getSignInStatus() {
  await pythonIsReady;
  return window.pywebview.api.get_sign_in_status();
}

export function signIn() {
  return window.pywebview.api.sign_in();
}

export async function getModels() {
  await pythonIsReady;
  return window.pywebview.api.get_models();
}

export function setLeadModel(model) {
  return window.pywebview.api.set_lead_model(model);
}

export function sendMessage(message) {
  return window.pywebview.api.send_message(message);
}

export function talkToAgent(agentId, message) {
  return window.pywebview.api.talk_to_agent(agentId, message);
}

export function continueWork() {
  return window.pywebview.api.continue_work();
}

export function saveTeam(team) {
  return window.pywebview.api.save_team(team);
}

export function answerQuestion(agentId, answer) {
  return window.pywebview.api.answer_question(agentId, answer);
}

export function stopWork() {
  return window.pywebview.api.stop_work();
}

// Python calls these functions by name, e.g. showTeam([...]).
export function listenToPython(functions) {
  Object.assign(window, functions);
}
