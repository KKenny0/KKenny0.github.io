import { albumDuration, bookDuration, periods, ramp } from "./gestures.js";

const observers = {
  reading: {
    x: 540,
    y: 376,
    duration: 18,
    interval: 85,
    available(t) {
      const phase = t % periods.reading;
      return phase < 21 || (phase > 45 && phase < 68) || phase >= 124;
    },
  },
  working: {
    x: 536,
    y: 658,
    duration: 22,
    interval: 103,
    available: (t) => t % periods.working < 43 || t % periods.working >= periods.working - 2,
  },
  listening: {
    x: 1016,
    y: 346,
    duration: 19,
    interval: 94,
    continuous: true,
    available: (t) =>
      t % periods.listening <= 35 || t % periods.listening >= 135,
  },
  training: {
    x: 1235,
    y: 673,
    duration: 17,
    interval: 106,
    available(t) {
      const phase = t % periods.training;
      return phase < 5 || (phase >= 60 && phase < 71) || phase >= periods.training - 3;
    },
  },
};

function observe({ x, y, duration, interval, available, continuous }) {
  let time = 0;
  let next = 0;
  let focus;

  function distance(pet) {
    if (!pet || pet.y < y - 84) return Infinity;
    return Math.hypot(pet.x - x, (pet.y - y) * 1.5);
  }

  return (t, elapsed, pets, recent, busy) => {
    if (elapsed < 0 || !t) {
      time = t;
      next = 0;
      focus = null;
    } else if (busy) {
      focus = null;
      return { time, watch: 0 };
    } else if (!focus || continuous) time += elapsed;
    else time += Math.max(0, t - focus.end);
    if (elapsed > 0 && !focus && t >= next && available(time)) {
      let closest = 238;
      for (const [index, pet] of pets.entries()) {
        const range = distance(pet);
        if (recent[index] < t - 20 || range >= closest) continue;
        closest = range;
        const direction = pet.x < x ? -1 : 1;
        const strength = 0.8 + 0.2 * ramp(pet.y - y, -75, 0);
        focus = {
          index,
          gaze: direction * strength,
          start: t - 1,
          end: t - 1 + duration,
        };
      }
      if (focus) next = t + interval;
    }
    if (focus && elapsed > 0) {
      const pet = pets[focus.index];
      if (distance(pet) > 250 || (pet.x - x) * focus.gaze < -6) {
        const remaining = Math.min(3, t - focus.start - 2);
        focus.end = Math.min(focus.end, t + remaining);
      }
      if (t >= focus.end) focus = null;
    }
    if (!focus) return { time, watch: 0 };
    const turn = Math.min(t - focus.start, focus.end - t);
    return { time, watch: focus.gaze * ramp(turn, 0, 4) };
  };
}

export function createAttention() {
  const reading = observe(observers.reading);
  const working = observe(observers.working);
  const listening = observe(observers.listening);
  const training = observe(observers.training);
  let previous = 0;
  const recent = [-Infinity, -Infinity];
  return (t, pets, bookChange, albumChange) => {
    const elapsed = t - previous;
    previous = t;
    if (!t || elapsed < 0) recent.fill(-Infinity);
    for (const [index, pet] of pets.entries()) {
      if (elapsed > 0 && (pet?.moving || pet?.active)) recent[index] = t;
    }
    const changingBook = bookChange >= 0 && bookChange < bookDuration;
    const changingAlbum = albumChange >= 0 && albumChange < albumDuration;
    return {
      reading: reading(t, elapsed, pets, recent, changingBook),
      working: working(t, elapsed, pets, recent, false),
      listening: listening(t, elapsed, pets, recent, changingAlbum),
      training: training(t, elapsed, pets, recent, false),
    };
  };
}
