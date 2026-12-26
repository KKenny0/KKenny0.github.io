import { createAttention } from "./pet-attention.js";
import {
  albumDuration,
  bookDuration,
  pageTurn,
  periods,
  travelTime,
} from "./gestures.js";
import { coast } from "./sea.js";
import { passingBirds } from "./horizon.js";
import { pets } from "./pets.js";
import { habitat } from "./environment.js";
import { routines } from "./routines.js";
import { sprites } from "./actors.js";
export function animateStudio(world, hotspot, controls, bookColor, tempo, album, sky) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 1024;
  canvas.className = "motion";
  canvas.setAttribute("aria-hidden", "true");
  world.append(canvas);
  const ctx = canvas.getContext("2d");
  const actors = sprites(ctx);
  const { reader, worker, listener, athlete, preloadRecord } = routines(ctx, actors, refresh);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = document.querySelector("dialog");
  const { air } = habitat(ctx, actors);
  let bookStart = -Infinity,
    albumStart = -Infinity;
  let bookRequested = false;
  let albumRequested = false;
  let vinyl = album();
  let timer,
    frame = 0;
  let redrawPending = true;
  let filmShot;
  const drawSea = coast(world, reduced, refresh);
  const drawPets = pets(
    world,
    hotspot,
    controls,
    ctx,
    actors,
    reduced,
    refresh,
  );
  const attention = createAttention();
  let companions = [];
  function refresh() {
    redrawPending = document.hidden || dialog.open;
    if (!redrawPending) draw(frame);
  }
  function draw(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawSea(t, sky);
    air(t, sky);
    const { reading, working, listening, training } = attention(
      t,
      companions,
      t - bookStart,
      t - albumStart,
    );
    const turning = pageTurn(reading.time % periods.reading);
    if (bookRequested && !reading.watch && !turning) {
      bookStart = t - travelTime(t - bookStart, bookDuration);
      bookRequested = false;
    }
    if (albumRequested && !listening.watch) {
      albumStart = t - travelTime(t - albumStart, albumDuration - 1);
      albumRequested = false;
    }
    const swap = bookRequested ? -1 : t - bookStart;
    const change = t - albumStart;
    const phase = reading.time % periods.reading;
    const outdoors = passingBirds(t, sky) || (sky.rain && t % 310 > 68 && t % 310 < 130);
    const glance = outdoors && phase >= 87 && phase < 107 && !turning
      ? -.9 * Math.sin(Math.PI * (phase - 87) / 20) : 0;
    if (document.body.dataset.visit === "film" && filmShot) {
      const elapsed = reduced.matches ? 22 : Math.min(24, t - filmShot.frame);
      const time = filmShot.close ? 69 + elapsed : 50 + Math.min(elapsed, 17);
      reader(time, bookColor(), Infinity, filmShot.close ? 0 : -Math.min(1, elapsed / 8));
    } else {
      reader(reading.time, bookColor(), swap, reading.watch || glance);
    }
    worker(working.time, working.watch);
    if (change >= albumDuration / 2) vinyl = album();
    listener(listening.time, tempo(), change, listening.watch, vinyl);
    athlete(training.time, training.watch);
    companions = drawPets(
      t,
      (reading.time % (2 * periods.reading) === 31 && !reading.watch) ||
        swap === 11,
      working.time % (2 * periods.working) === 62 && !working.watch,
      sky,
      outdoors && t % 330 >= 86 && t % 330 < 111,
    );
  }
  let pageHidden = false;
  function pause() {
    clearInterval(timer);
    timer = undefined;
  }
  function sync() {
    const running =
      !reduced.matches &&
      !document.hidden &&
      !pageHidden &&
      !dialog.open &&
      !world.parentElement.classList.contains("shelf");
    if (!running) pause();
    if (redrawPending) refresh();
    if (running && timer === undefined)
      timer = setInterval(() => draw(++frame), 100);
  }
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => {
    pageHidden = true;
    pause();
  });
  window.addEventListener("pageshow", () => {
    pageHidden = false;
    sync();
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      bookStart = albumStart = -Infinity;
      bookRequested = albumRequested = false;
    }
    refresh();
    sync();
  });
  new MutationObserver(sync).observe(dialog, {
    attributes: true,
    attributeFilter: ["open"],
  });
  new MutationObserver(sync).observe(world.parentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  new MutationObserver(() => {
    refresh();
    sync();
  }).observe(world, {
    attributes: true,
    attributeFilter: ["data-room"],
  });
  sync();
  return (kind) => {
    if (kind === "film") filmShot = { frame, close: world.dataset.shot === "2" };
    if (!reduced.matches) {
      if (kind === "book") bookRequested = true;
      if (kind === "album") {
        albumRequested = true;
        preloadRecord();
      }
    }
    refresh();
  };
}
