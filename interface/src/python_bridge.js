export function sendMessage(message) {
  return window.pywebview.api.send_message(message);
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
