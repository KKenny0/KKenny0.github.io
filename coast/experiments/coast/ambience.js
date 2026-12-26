import { getLang, onLangChange } from "./i18n.js";

const preference = "coast.ambience";
const installations = new WeakMap();
const rooms = [
  { level: 1, cutoff: 1600, pan: -.3 },
  { level: 1.15, cutoff: 2400, pan: -.5 },
  { level: .55, cutoff: 750, pan: -.65 },
  { level: .8, cutoff: 1200, pan: -.35 },
  { level: .65, cutoff: 950, pan: -.6 },
];
const wind = { clear: .7, clouds: 1.35, mist: .35, rain: 1.15, after: .9 };
const daylight = { dawn: .86, day: 1, dusk: .8, night: .58 };

function createSoundscape(context, world) {
  const noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function voice(type, frequency, pan) {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = .65;
    const volume = context.createGain();
    volume.gain.value = 0;
    const position = context.createStereoPanner();
    position.pan.value = pan;
    source.connect(filter).connect(volume).connect(position).connect(context.destination);
    return { source, frequency: filter.frequency, gain: volume.gain, pan: position.pan };
  }

  function layer(type, frequency, pan) {
    const sound = voice(type, frequency, pan);
    sound.source.loop = true;
    sound.source.start(0, Math.random() * noise.duration);
    return sound;
  }

  const surf = layer("lowpass", 1000, 0);
  const breeze = layer("bandpass", 420, .55);
  const rain = layer("bandpass", 4300, -.45);
  const glass = layer("highpass", 6600, .65);

  function mix() {
    const { weather, period } = document.body.dataset;
    const room = rooms[world.dataset.room] ?? rooms[0];
    const level = room.level * (daylight[period] ?? 1);
    const wet = weather === "rain" ? 1 : weather === "after" ? .13 : 0;
    const now = context.currentTime;
    const swell = 1 + .22 * Math.sin(now * .91) + .13 * Math.sin(now * 1.37);
    surf.pan.setTargetAtTime(room.pan, now, .45);
    surf.frequency.setTargetAtTime(room.cutoff * swell, now, .65);
    surf.gain.setTargetAtTime(.095 * level * swell, now, .55);
    breeze.gain.setTargetAtTime(.11 * level * (wind[weather] ?? 1) / swell, now, .8);
    rain.gain.setTargetAtTime(.05 * level * wet, now, .45);
    glass.gain.setTargetAtTime(.012 * level * wet * swell, now, .55);
  }

  const active = new Set();
  function burst(pan, frequency, peak, attack, duration, delay = 0) {
    const { source, gain } = voice("bandpass", frequency, pan);
    const start = context.currentTime + delay;
    gain.setValueAtTime(0, start);
    gain.linearRampToValueAtTime(peak, start + attack);
    gain.exponentialRampToValueAtTime(.0001, start + duration);
    source.start(start, Math.random() * 2, duration);
    active.add(source);
    source.onended = () => active.delete(source);
  }

  function effect(target) {
    if (active.size) return;
    if (target.matches(".pet, .pet-prop")) {
      const box = target.getBoundingClientRect();
      const pan = Math.max(-1, Math.min(1, (box.left + box.width / 2) / innerWidth * 1.6 - .8));
      const cat = target.dataset.pet === "cat" || target.matches('.pet-prop[data-room="1"]');
      if (target.matches(".toy") && !cat) {
        burst(pan, 330, .52, .004, .15);
        burst(pan * .6, 410, .32, .003, .12, .19);
      } else if (cat && target.matches(".pet")) {
        for (let i = 0; i < 14; i++) burst(pan, 145, .32, .012, .055, i * .042);
      } else {
        burst(pan, cat ? 3800 : 1600, .085, .045, .29);
        burst(pan, 950, .09, .035, .23, .13);
      }
    } else if (target.matches(
      "dialog.book .turn button:not(.mark), dialog.book #place button, " +
      ".deskBook, .cover[data-room='1'], .actor[data-room='1']"
    )) {
      const direction = target.matches(".turn button:first-child") ? -1 : 1;
      burst(-.24 * direction, 2600, .09, .045, .24);
      burst(.24 * direction, 1550, .13, .055, .25, .068);
    } else if (target.matches("dialog.album .handle")) {
      const phase = target.closest("dialog").querySelector(".vinyl").dataset.phase;
      if (phase === "0" || phase === "3") burst(.18, 2300, .09, .06, .32);
      if (phase === "1") burst(.18, 470, .28, .004, .14);
      if (phase === "2") {
        burst(.22, 1300, .2, .002, .07);
        burst(.18, 3900, .042, .009, .38, .018);
        burst(.19, 5700, .065, .001, .027, .115);
      }
    } else if (target.matches("dialog.album .turn button, dialog.album #place button, #world .object[aria-pressed]")) {
      burst(.12, 940, .19, .003, .085);
    }
  }

  let timer;
  function pause() {
    clearInterval(timer);
    timer = undefined;
    for (const source of active) source.stop();
    active.clear();
    context.suspend().catch(() => {});
  }
  function play() {
    if (timer === undefined) {
      mix();
      timer = setInterval(mix, 600);
    }
    return context.resume();
  }
  return { effect, play, pause };
}

export function installAmbience({ button, read, save, world }) {
  installations.get(world)?.();
  const Audio = window.AudioContext || window.webkitAudioContext;
  const events = new AbortController();
  const { signal } = events;
  let enabled = !!Audio && read(preference) === "on";
  let context, audio;

  function render() {
    const en = getLang() === "en";
    const label = en ? "Ambient sound" : "环境音";
    const state = en ? (enabled ? "On" : "Off") : (enabled ? "开" : "关");
    button.disabled = !Audio;
    const unavailable = en ? "Unavailable" : "不可用";
    button.textContent = label + (en ? " " : " · ") + (Audio ? state : unavailable);
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(enabled));
  }

  function toggle(value) {
    enabled = value;
    save(preference, enabled ? "on" : "off");
    render();
    if (!enabled) audio?.pause();
  }

  async function start() {
    if (!enabled || document.hidden) return;
    try {
      context ??= new Audio();
      audio ??= createSoundscape(context, world);
      await audio.play();
    } catch {
      if (!signal.aborted && enabled && !document.hidden) toggle(false);
    }
  }

  button.addEventListener("click", () => {
    toggle(!enabled);
    if (enabled) start();
  }, { signal });
  document.addEventListener("click", (event) => {
    if (!enabled || document.hidden || button.contains(event.target) || !event.isTrusted) return;
    if (context?.state !== "running") start();
    const target = event.target.closest("button:enabled");
    if (target) audio?.effect(target);
  }, { capture: true, signal });

  function sync() {
    if (document.hidden) audio?.pause();
    else if (audio) start();
  }
  document.addEventListener("visibilitychange", sync, { signal });
  window.addEventListener("pagehide", () => audio?.pause(), { signal });
  window.addEventListener("pageshow", sync, { signal });
  const unsubscribe = onLangChange(render);
  render();

  function dispose() {
    if (signal.aborted) return;
    events.abort();
    unsubscribe();
    audio?.pause();
    context?.close();
    installations.delete(world);
  }
  installations.set(world, dispose);
  return dispose;
}
