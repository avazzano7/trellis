export const LEAD = "the-lead";
export const CARD_WIDTH = 212;
export const CARD_HEIGHT = 104;

const ROW_GAP = 72;
const COLUMN_GAP = 28;
const LANE_WIDTH = 24;

export function layOutTeam(team) {
  const rowOf = { [LEAD]: 0 };
  const rows = [[{ id: LEAD, width: CARD_WIDTH, from: [] }]];
  const links = [];

  for (const agent of team) {
    const from = agent.needs.length > 0 ? agent.needs : [LEAD];
    rowOf[agent.name] = 1 + Math.max(...from.map((name) => rowOf[name]));
    rows[rowOf[agent.name]] ??= [];
  }

  for (const agent of team) {
    const from = agent.needs.length > 0 ? agent.needs : [LEAD];
    const card = { id: agent.name, width: CARD_WIDTH, from: [] };
    rows[rowOf[agent.name]].push(card);

    for (const name of from) {
      const stops = [name];
      for (let row = rowOf[name] + 1; row < rowOf[agent.name]; row++) {
        const lane = `${name} passing row ${row}`;
        if (!rows[row].some((item) => item.id === lane)) {
          rows[row].push({ id: lane, width: LANE_WIDTH, from: [stops.at(-1)] });
        }
        stops.push(lane);
      }
      card.from.push(stops.at(-1));
      links.push({ from: name, to: agent.name, stops: [...stops, agent.name] });
    }
  }

  const places = placeRows(rows);
  const moved = team.filter((agent) => agent.place);
  for (const { name, place } of moved) {
    places[name] = { ...place, center: place.left + CARD_WIDTH / 2 };
  }

  const tops = cardPlaces(team, places).map((place) => place.top);
  const top = Math.min(...tops);
  const bottom = Math.max(...tops) + CARD_HEIGHT;

  return {
    places,
    links: links.map((link) => {
      const isMoved = moved.some((agent) => agent.name === link.from || agent.name === link.to);
      return { ...link, ...drawLine(isMoved ? [link.from, link.to] : link.stops, places) };
    }),
    width:
      2 *
      Math.max(...cardPlaces(team, places).map((place) => Math.abs(place.center) + CARD_WIDTH / 2)),
    top,
    height: bottom - top,
  };
}

function cardPlaces(team, places) {
  return [places[LEAD], ...team.map((agent) => places[agent.name])];
}

function rowWidth(row) {
  return row.reduce((total, item) => total + item.width, (row.length - 1) * COLUMN_GAP);
}

function placeRows(rows) {
  const places = {};

  rows.forEach((row, index) => {
    const pull = (item) =>
      item.from.reduce((total, id) => total + places[id].center, 0) / item.from.length;
    if (index > 0) row.sort((a, b) => pull(a) - pull(b));

    let left = -rowWidth(row) / 2;
    const top = index * (CARD_HEIGHT + ROW_GAP);
    for (const item of row) {
      places[item.id] = { left, top, center: left + item.width / 2 };
      left += item.width + COLUMN_GAP;
    }
  });
  return places;
}

function drawLine(stops, places) {
  const [first, ...rest] = stops.map((id) => places[id]);
  let path = `M ${first.center} ${first.top + CARD_HEIGHT}`;
  let previous = first;
  let middle;

  for (const next of rest) {
    const start = { x: previous.center, y: previous.top + CARD_HEIGHT };
    const end = { x: next.center, y: next.top };
    path += ` L ${start.x} ${start.y} ${drawCurve(start, end)}`;
    middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
    previous = next;
  }
  return { path, middle };
}

export function drawCurve(start, end) {
  const bend = Math.max(36, Math.abs(end.y - start.y) / 2);
  return `C ${start.x} ${start.y + bend} ${end.x} ${end.y - bend} ${end.x} ${end.y}`;
}
