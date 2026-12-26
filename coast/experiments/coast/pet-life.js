const names = ["cat", "dog"];

export function petArt(refresh) {
  const sheets = new Map();
  function load(name) {
    if (!sheets.has(name)) {
      const image = new Image();
      image.decoding = "async";
      image.onload = refresh;
      image.onerror = () => {};
      image.src = new URL("art/animals/" + name + (name === "poses" ? ".webp" : ".png"), import.meta.url);
      sheets.set(name, image);
    }
    return sheets.get(name);
  }
  const empty = { naturalWidth: 0 };
  function poses() {
    return load("poses");
  }
  function prepare(feline) {
    const key = names[Number(!feline)];
    return {
      walk: load(key + "walk"),
      get run() {
        return load(key + "run");
      },
      facing: 0,
      lastStep: -Infinity,
    };
  }
  return { poses, empty, prepare };
}

function direction(trip) {
  const { path, index } = trip;
  const from = path[Math.max(0, index - 3)];
  const to = path[Math.min(path.length - 1, index + 3)];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return (8 + Math.round(Math.atan2(dx, dy) * 4 / Math.PI)) % 8;
}

export function groundMotion(trip, sheets, playing, frame) {
  if (!sheets) return;
  const { path, index, stride } = trip;
  const step = path[index];
  const last = path[Math.max(0, index - 1)];
  const distance = Math.hypot(step.x - last.x, step.y - last.y);
  const running = !step.climb && (playing || trip.chasing || step.running);
  const sheet = running && sheets.run.naturalWidth ? sheets.run : sheets.walk;
  if (!sheet.naturalWidth) return;
  const row = step.climb ? (step.climb > 0 ? 4 : 0) : direction(trip);
  const elapsed = frame - sheets.lastStep;
  const delta = ((row - sheets.facing + 12) % 8) - 4;
  if (step.climb || elapsed > 4) sheets.facing = row;
  else if (elapsed > 0) sheets.facing = (sheets.facing + Math.sign(delta) + 8) % 8;
  sheets.lastStep = frame;
  const phase = step.beat ?? stride;
  return {
    sheet,
    row: sheets.facing,
    column: Math.floor(phase) % 8,
    activity: step.climb ? "台阶" : row !== sheets.facing ? "转身" :
      trip.chasing ? "追逐" : running ? "奔跑" : distance < 2.5 ? "慢行" : "步行",
  };
}

export function petGesture(trip, feline, response, attention, watching, evening) {
  const { mode, age, at } = trip;
  if (response) return feline ? 3 : 11;
  if (attention || watching) return feline ? 0 : 11;
  if (mode === "rise" && at !== trip.home && age < 7) {
    if (age < 3) return feline ? 3 : 11;
    return feline ? 1 : 9;
  }
  if (mode === "home") {
    if (evening || age < 23) return;
    if (feline && age >= 38 && age < 68) return 6;
    if (feline && age >= 73 && age < 96) return 4 + (Math.floor(age / 6) % 2);
    if (!feline && age >= 57 && age < 74) return 13;
    if (!feline && age >= 75 && age < 112) return 15;
    return;
  }
  if (mode === "wait" || trip.yielding || trip.path[trip.index].waiting) return feline ? 3 : 11;
  if (mode !== "pause" || age < 5) return;
  if (feline && (at === "shore" || at === "reading")) {
    if (age < 19) return 3;
    if (age < 95) return 7;
  }
  if (feline && at !== "perch") {
    const bath = age % 104;
    if (bath >= 38 && bath < 80) return 4 + (Math.floor((bath - 38) / 7) % 2);
    if (bath >= 80 && bath < 91) return 0;
  }
  if (!feline && at !== "shore") {
    const visit = age % 85;
    if (visit < 22) return 12;
    if (visit < 39) return 11;
    if (visit < 52) return 13;
    if (visit < 77) return 15;
  }
}

export const gestures = [
  "观察", "侧身", "转身", "回头", "舔爪", "洗脸", "踩奶", "观海",
  "端坐", "侧身", "转身", "歪头", "嗅闻", "抖耳", "叼球", "等待",
];

export function drawGesture(ctx, actors, image, index, t, mirror) {
  const x = (index % 4) * 80;
  const y = Math.floor(index / 4) * 80;
  const width = [0, 3, 4, 5, 7, 8, 11].includes(index) ? 56 : 65;
  const bottom = Math.round(width * .95);
  const breath = Math.round(Math.sin(t / 6));
  ctx.save();
  if (mirror) ctx.scale(-1, 1);
  ctx.translate(-Math.round(width / 2), -bottom);
  ctx.scale(width / 80, width / 80);
  function part(left, top, w, h, dx, dy) {
    ctx.drawImage(image, x + left, y + top, w, h, left + dx, top + dy, w, h);
  }
  const swipe = Math.round(1.5 * Math.sin(t * .87));
  const tilt = index === 12 ? Math.round(1.5 * Math.sin(t * .57)) : breath;
  if (index === 13) {
    const ear = Math.round(2.5 * Math.sin(t * 1.42));
    part(0, 0, 38, 25, 0, ear);
    part(38, 0, 42, 25, 0, -ear);
    part(0, 22, 80, 58, 0, 0);
  } else if (index === 6) {
    part(0, 0, 80, 60, 0, 0);
    part(0, 59, 25, 21, 0, -Math.max(0, swipe));
    part(25, 59, 55, 21, 0, Math.min(0, swipe));
    for (const [i, u] of [12, 35].entries()) {
      const press = (.5 + .5 * Math.cos(t * .87 + i * Math.PI));
      actors.oval(u, 75, 6, 1.5, "#7a4b2b55", null);
      actors.oval(u, 73 + 1.5 * press, 3 + press, 1.6, "#ffead5", null);
    }
  } else if (index === 4 || index === 5) {
    part(0, 0, 80, 32, 0, Math.min(0, swipe));
    part(0, 30, 42, 50, 0, 0);
    part(42, 28, 38, 24, 0, swipe);
    part(42, 50, 38, 30, 0, 0);
  } else {
    const cut = index === 12 ? 57 : 36;
    part(0, 0, 80, cut, 0, Math.max(0, tilt));
    part(0, cut, 80, 80 - cut, 0, 0);
  }
  ctx.restore();
}
