export const periods = {
  reading: 172,
  working: 249,
  listening: 163,
  training: 238,
};
export const bookDuration = 21;
export const albumDuration = 88;

export function pageTurn(t) {
  return hold(t, 21, 45, 6);
}

export function travelTime(elapsed, end) {
  return Math.max(0, Math.min(elapsed, end - elapsed));
}

export function ramp(time, start, end) {
  const u = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return u * u * (3 - 2 * u);
}
export function hold(time, start, end, duration) {
  return ramp(time, start, start + duration) - ramp(time, end - duration, end);
}
export function mix(from, to, amount) {
  return from + (to - from) * amount;
}
