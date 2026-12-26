import { mix, ramp } from "./gestures.js";

export const places = {
  basket: [618, 403],
  rug: [675, 374],
  reading: [670, 429],
  perch: [735, 386],
  studyFoot: [726, 509],
  hall: [768, 557],
  musicFoot: [809, 514],
  gallery: [882, 424],
  music: [967, 404],
  carpet: [726, 607],
  desk: [655, 613],
  chair: [726, 646],
  cushion: [710, 749],
  landing: [840, 644],
  foyer: [857, 736],
  sill: [844, 803],
  shore: [859, 857],
  gym: [1265, 689],
};

const paths = new Map();
function link(start, end, points, stairs = false) {
  const floor = [places[start], ...points, places[end]];
  for (const [from, to, line] of [
    [start, end, floor],
    [end, start, floor.slice().reverse()],
  ]) {
    if (!paths.has(from)) paths.set(from, []);
    paths.get(from).push({ from, to, line, stairs });
  }
}

link("basket", "rug", []);
link("reading", "rug", [[690, 401]]);
link("rug", "perch", [[689, 370]]);
link(
  "perch",
  "studyFoot",
  [
    [740, 409],
    [738, 431],
    [733, 454],
    [728, 476],
  ],
  true,
);
link("studyFoot", "hall", []);
link("hall", "musicFoot", []);
link(
  "musicFoot",
  "gallery",
  [
    [811, 494],
    [830, 476],
    [848, 456],
    [864, 437],
  ],
  true,
);
link("gallery", "music", [[920, 409]]);
link("hall", "carpet", []);
link("carpet", "desk", []);
link("carpet", "chair", []);
link("chair", "cushion", [[724, 693]]);
link("hall", "landing", [[813, 597]]);
link(
  "landing",
  "foyer",
  [
    [847, 674],
    [853, 703],
  ],
  true,
);
link("foyer", "sill", []);
link("sill", "shore", [[849, 832]], true);
link("foyer", "gym", [
  [927, 722],
  [1025, 724],
  [1158, 744],
  [1231, 743],
  [1267, 722],
]);

function route(start, destination) {
  const queue = [{ at: start, trail: [] }];
  const visited = new Set([start]);
  for (const { at, trail } of queue) {
    if (at === destination) return trail;
    for (const edge of paths.get(at)) {
      if (visited.has(edge.to)) continue;
      visited.add(edge.to);
      queue.push({ at: edge.to, trail: [...trail, edge] });
    }
  }
  throw new Error("Unreachable floor point: " + destination);
}

function traverse(edge, speed) {
  const spans = [];
  let duration = 0;
  for (let i = 1; i < edge.line.length; i++) {
    const [x, y] = edge.line[i - 1];
    const [u, v] = edge.line[i];
    const length = Math.hypot(u - x, v - y);
    const ticks = Math.round(length / (speed * (edge.stairs ? 0.78 : 1)));
    spans.push({ x, y, u, v, start: duration, end: duration + ticks });
    duration += ticks;
  }
  return { ...edge, spans, duration };
}

export function journey(start, destination, speed) {
  return route(start, destination).map((edge) => traverse(edge, speed));
}

export function position(leg, tick) {
  const time = Math.max(0, Math.min(leg.duration, tick));
  const span = leg.spans.find((s) => s.end >= time);
  const { x, y, u, v, start, end } = span;
  const phase = (time - start) / (end - start);
  const climb = leg.stairs ? Math.sign(y - v) : 0;
  const vertical = climb ? mix(phase, ramp(phase, 0.14, 0.87), 0.58) : phase;
  return {
    x: Math.round(mix(x, u, phase)),
    y: Math.round(mix(y, v, vertical)),
    dx: u - x,
    dy: v - y,
    climb,
    phase,
    span,
  };
}
