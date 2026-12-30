const PADDING = 40;
const SMALLEST_ZOOM = 0.3;
const LARGEST_ZOOM = 2;

// A view says where the top middle of the team sits on the canvas, and how large it is.
export function fitTeam(team, canvas) {
  const largestFit = Math.min(
    1,
    (canvas.width - 2 * PADDING) / team.width,
    (canvas.height - 2 * PADDING) / team.height,
  );
  const zoom = Math.max(SMALLEST_ZOOM, largestFit);
  return { x: canvas.width / 2, y: PADDING - team.top * zoom, zoom };
}

export function moveView(view, x, y) {
  return { ...view, x: view.x + x, y: view.y + y };
}

// Keeps whatever is under the mouse in the same spot while zooming.
export function zoomView(view, scroll, mouse) {
  const step = Math.exp(-Math.max(-60, Math.min(60, scroll)) * 0.004);
  const zoom = Math.max(SMALLEST_ZOOM, Math.min(LARGEST_ZOOM, view.zoom * step));
  const change = zoom / view.zoom;
  return {
    x: mouse.x - (mouse.x - view.x) * change,
    y: mouse.y - (mouse.y - view.y) * change,
    zoom,
  };
}
