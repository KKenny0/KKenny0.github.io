import { journey, places, position } from "./pet-paths.js";
import { playPaths } from "./pet-play.js";

const cats = [
  ["perch", 132],
  ["desk", 96],
  ["basket", 198],
  ["music", 149],
  ["basket", 191],
  ["play", 158],
  ["reading", 157],
  ["shore", 198],
  ["basket", 333],
  ["gym", 128],
  ["perch", 178],
  ["basket", 272],
  ["reading", 184],
  ["basket", 156],
  ["shore", 143],
  ["desk", 105],
  ["basket", 224],
  ["play", 122],
  ["perch", 207],
  ["music", 115],
  ["basket", 310],
  ["desk", 119],
  ["basket", 244],
];
const dogs = [
  ["studyFoot", 70],
  ["shore", 146],
  ["gym", 93],
  ["cushion", 168],
  ["reading", 104],
  ["cushion", 223],
  ["play", 95],
  ["music", 124],
  ["desk", 123],
  ["cushion", 233],
  ["gym", 165],
  ["shore", 163],
  ["cushion", 201],
  ["desk", 115],
  ["music", 92],
  ["cushion", 242],
  ["play", 136],
  ["shore", 192],
  ["cushion", 181],
  ["gym", 127],
  ["reading", 89],
  ["cushion", 264],
  ["desk", 137],
  ["cushion", 176],
];

function stop(at) {
  const [x, y] = places[at];
  return { x, y, at, climb: 0 };
}

function easedTick(tick, length) {
  const settle = Math.min(5, length * 0.22);
  const rate = length / (length - settle);
  if (tick < settle) return rate * tick * tick / (2 * settle);
  if (tick > length - settle) return length - rate * (length - tick) ** 2 / (2 * settle);
  return rate * (tick - settle / 2);
}

function track(from, to, speed) {
  const frames = [];
  let beat = 0;
  for (const leg of journey(from, to, speed)) {
    let prior = position(leg, 0);
    for (let t = 1; t <= leg.duration; t++) {
      const tick = leg.stairs ? t : easedTick(t, leg.duration);
      const step = position(leg, tick);
      const travel = Math.hypot(step.x - prior.x, step.y - prior.y);
      step.running = !leg.stairs && leg.duration >= 35 && t > 6 && t <= leg.duration - 6;
      beat += travel / (step.running ? 4.1 : 3.6);
      step.beat = beat;
      prior = step;
      if (t === leg.duration) step.at = leg.to;
      frames.push(step);
    }
  }
  return frames;
}

function tooClose(a, b) {
  return ((a.x - b.x) / 63) ** 2 + ((a.y - b.y) / 38) ** 2 < 1;
}

function blocksPlay(path, pet) {
  const { steps } = playPaths[pet.home];
  return path.some((point) => steps.some((step) => tooClose(point, step)));
}

function remaining(pet) {
  const travel = pet.path.slice(pet.index);
  const delay = Math.max(pet.response, pet.yielding);
  if (delay) travel.unshift(...Array(delay).fill(travel[0]));
  return travel;
}

function crossing(path, other) {
  for (let i = 0; i < Math.max(path.length, other.length); i++) {
    const point = path[Math.min(i, path.length - 1)];
    const neighbor = other[Math.min(i, other.length - 1)];
    if (tooClose(point, neighbor)) return i;
  }
  return -1;
}

function planPassage(path, neighbor) {
  if (neighbor.mode === "play" && blocksPlay(path, neighbor)) return null;
  const other = remaining(neighbor);
  const conflict = crossing(path, other);
  if (conflict < 0) return path;
  for (let i = Math.min(conflict - 1, path.length - 2); i >= 0; i--) {
    const point = path[i];
    if (!point.at) continue;
    if (other.slice(i).some((p) => tooClose(point, p))) continue;
    const after = path.slice(i + 1);
    for (let wait = 8; wait <= other.length + 8; wait += 4) {
      const ahead = other.slice(Math.min(i + 1 + wait, other.length - 1));
      if (crossing(after, ahead) >= 0) continue;
      const hold = { ...stop(point.at), waiting: true };
      return [...path.slice(0, i + 1), ...Array(wait).fill(hold), ...after];
    }
    break;
  }
  return null;
}

function resident(home, stops, speed, delay) {
  return {
    home,
    stops,
    speed,
    at: home,
    goal: home,
    next: 0,
    mode: "home",
    age: 0,
    stay: delay,
    path: [stop(home)],
    index: 0,
    stride: 0,
    toy: false,
    replay: false,
    call: 0,
    response: 0,
    hover: 0,
    attention: 0,
    heading: -1,
    lastNotice: -Infinity,
    yielding: 0,
    chasing: 0,
    watching: 0,
    nextChase: 0,
  };
}

function transition(pet, mode) {
  pet.mode = mode;
  pet.age = 0;
  pet.chasing = 0;
}

function nextVisit(pet, evening) {
  if (evening && pet.stops[pet.next][0] === "studyFoot") pet.next++;
  let [goal, stay] = pet.stops[pet.next];
  if (evening && pet.at !== pet.home && goal !== pet.home && goal !== "play") {
    goal = pet.home;
    stay = 235;
  } else {
    pet.next = (pet.next + 1) % pet.stops.length;
  }
  if (goal === "play") {
    pet.toy = !evening;
    if (pet.at === pet.home) {
      pet.stay = stay;
      transition(pet, evening ? "home" : "play");
      return;
    }
    goal = pet.home;
  }
  if (goal === pet.at) {
    pet.stay = stay;
    pet.age = 0;
    return;
  }
  pet.goal = goal;
  const duskScale = goal === pet.home ? 1.55 : 0.65;
  pet.stay = Math.round(stay * (evening ? duskScale : 1));
  transition(pet, "rise");
}

function arrive(pet) {
  pet.path = [stop(pet.at)];
  pet.index = 0;
  if (pet.at !== pet.goal) {
    transition(pet, "wait");
  } else if (pet.at !== pet.home) {
    transition(pet, "pause");
  } else if (pet.toy) {
    transition(pet, "play");
  } else {
    transition(pet, "settle");
  }
}

function depart(pet, neighbor) {
  const route = (to) => [stop(pet.at), ...track(pet.at, to, pet.speed)];
  let path = planPassage(route(pet.goal), neighbor);
  if (!path && pet.mode === "wait" && pet.age >= 72 && pet.goal !== pet.home) {
    const nearby = pet.home === "basket" ? "reading" : "desk";
    const rest = pet.at === pet.home ? nearby : pet.home;
    if (rest !== pet.goal) path = planPassage(route(rest), neighbor);
    if (!path) {
      pet.goal = pet.at;
      pet.stay = 62;
      return arrive(pet);
    }
  }
  if (!path) {
    if (pet.mode === "walk") return;
    if (pet.mode !== "wait") transition(pet, "wait");
    return;
  }
  pet.response = pet.yielding = 0;
  if (path.length === 1) return arrive(pet);
  pet.path = path;
  pet.index = 0;
  transition(pet, "walk");
}

function goHome(pet, neighbor, play) {
  pet.stay = 158;
  pet.attention = pet.hover = 0;
  pet.call = 14;
  pet.replay = pet.mode === "play" && play && pet.age >= 42;
  if (pet.replay) return;
  pet.toy = play;
  if (pet.mode === "play") {
    if (!play && pet.age < 42) {
      const progress = Math.min(12, Math.max(0, pet.age - 10));
      pet.age = 54 - progress;
    }
    return;
  }
  if (pet.mode === "walk" && pet.goal === pet.home) return;
  pet.goal = pet.home;
  if (pet.mode === "walk") {
    const current = pet.path[pet.index];
    if (current.at) {
      pet.at = current.at;
      depart(pet, neighbor);
      return;
    }
    const back = pet.path.slice(0, pet.index + 1).reverse();
    const ahead = pet.path.slice(pet.index);
    const before = back.find((p) => p.at);
    const after = ahead.find((p) => p.at);
    const turn = journey(before.at, pet.home, pet.speed)[0]?.to !== after.at;
    const partial = turn ? back : ahead;
    const end = partial.findIndex((p) => p.at);
    const first = partial.slice(0, end + 1);
    if (turn) {
      for (const [i, point] of first.entries()) {
        if (!point.span) continue;
        const { x, y, u, v, start, end } = point.span;
        first[i] = {
          ...point,
          dx: -point.dx,
          dy: -point.dy,
          climb: -point.climb,
          phase: 1 - point.phase,
          span: { x: u, y: v, u: x, v: y, start, end },
        };
      }
    }
    const from = first.at(-1).at;
    const path = first.concat(track(from, pet.home, pet.speed));
    const safe = planPassage(path, neighbor);
    if (!safe) return;
    pet.response = pet.yielding = 0;
    pet.path = safe;
    pet.index = 0;
    pet.age = 0;
  } else {
    pet.response = pet.yielding = 0;
    if (pet.at === pet.home) arrive(pet);
    else transition(pet, "rise");
  }
}

function advance(pet, neighbor, evening) {
  if (pet.hover) pet.hover--;
  if (pet.call) pet.call--;
  if (pet.response || pet.yielding) {
    if (pet.response) pet.response--;
    if (pet.yielding) pet.yielding--;
    return;
  }
  if (pet.attention) pet.attention--;
  if (pet.mode === "play" && !pet.age && blocksPlay(remaining(neighbor), pet))
    return;
  pet.age++;
  switch (pet.mode) {
    case "home":
      if (!pet.attention && pet.age >= pet.stay) nextVisit(pet, evening);
      break;
    case "pause":
      if (
        pet.age >= pet.stay ||
        (pet.at === "perch" && neighbor.mode === "wait" && pet.age >= 28)
      ) {
        nextVisit(pet, evening);
      }
      break;
    case "rise":
      return pet.age >= (pet.at === pet.home ? 24 : 10);
    case "wait":
      return pet.age % 6 === 0;
    case "walk": {
      const point = pet.path[++pet.index];
      if (point.at) pet.at = point.at;
      if (!point.waiting) {
        pet.stride++;
        if (Math.abs(point.dx) >= 0.35 * Math.abs(point.dy))
          pet.heading = Math.sign(point.dx);
      }
      if (pet.index === pet.path.length - 1) arrive(pet);
      break;
    }
    case "play":
      if (pet.age >= 64) {
        if (pet.replay) {
          pet.replay = false;
          pet.toy = true;
          pet.age = 0;
          break;
        }
        pet.toy = false;
        transition(pet, "settle");
        pet.age = 10;
      }
      break;
    case "settle":
      if (pet.age >= 22) transition(pet, "home");
      break;
  }
}

function encounter(pet, neighbor, frame, evening) {
  const point = pet.path[pet.index];
  const other = neighbor.path[neighbor.index];
  const dx = other.x - point.x;
  const dy = other.y - point.y;
  const distance = Math.hypot(dx, dy);
  pet.watching = distance < 145 && neighbor.mode === "walk" ? Math.sign(dx) : 0;
  if (pet.chasing) pet.chasing--;
  if (evening || pet.mode !== "walk" || point.climb || point.waiting ||
      pet.response || pet.yielding || pet.toy || distance < 74 || distance > 192) {
    pet.chasing = 0;
    return;
  }
  const length = Math.hypot(point.dx, point.dy);
  if (!(length > 0)) return;
  const facing = (point.dx * dx + point.dy * dy) / (length * distance);
  if (facing < .4) pet.chasing = 0;
  if (frame >= pet.nextChase && neighbor.mode === "walk" && facing > .62 &&
      (other.dx * dx + other.dy * dy) > 0) {
    pet.chasing = 17;
    pet.nextChase = frame + 92;
  }
  if (!pet.chasing || frame % 3 || distance < 102) return;
  const next = pet.path[pet.index + 1];
  if (!next || next.climb || next.at || next.waiting || point.at) return;
  const before = pet.path[pet.index - 1];
  if (!before || Math.hypot(next.x - before.x, next.y - before.y) >= 9.5) return;
  if (crossing(pet.path.slice(pet.index + 1), remaining(neighbor)) < 0) {
    pet.index++;
    pet.stride++;
  }
}

export function createTravel() {
  const cat = resident("basket", cats, 3.8, 112);
  const dog = resident("cushion", dogs, 4.6, 58);
  const residents = [cat, dog];
  let previous = 0;
  function order(pet, play) {
    goHome(pet, pet === cat ? dog : cat, play);
  }
  function rest(pet) {
    const { home, stops, speed, next } = pet;
    Object.assign(pet, resident(home, stops, speed, 158), { next });
  }
  function touch(pet) {
    pet.hover = pet.attention = 0;
    const delay = Math.max(pet.response, pet.yielding);
    pet.response = 22;
    const other = pet === cat ? dog : cat;
    if (pet.mode !== "walk" || other.mode !== "walk") return;
    if (crossing(remaining(pet), remaining(other)) >= 0) {
      other.yielding =
        Math.max(other.response, other.yielding) + pet.response - delay;
    }
  }
  function update(frame, evening) {
    if (frame <= previous) return;
    previous = frame;
    const catReady = advance(cat, dog, evening);
    const dogReady = advance(dog, cat, evening);
    if (catReady) depart(cat, dog);
    if (dogReady) depart(dog, cat);
    encounter(cat, dog, frame, evening);
    encounter(dog, cat, frame, evening);
    if (cat.mode === "pause" && cat.at === "perch" &&
        dog.mode === "pause" && dog.at === "studyFoot") {
      const together = Math.min(cat.age, dog.age);
      if (together === 3 && !dog.response) dog.attention = 18;
      if (together === 10 && !cat.response) cat.hover = 15;
    }
  }
  return { residents, order, rest, touch, update };
}
