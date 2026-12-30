export function sendMessage(message, onText) {
  window.addToReply = onText;
  return window.pywebview.api.send_message(message);
}

export function onTeamChange(showTeam) {
  window.showTeam = showTeam;
}