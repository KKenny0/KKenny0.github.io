import { furnishSurfaces } from "./surfaces.js";
import { defaults, weeks } from "./studio-content.js";
import { SPECIMEN_PAIRS } from "../../specimens.js";
import { BOOKS } from "../../books.js";
import { animateStudio } from "./motion.js";
import { ALBUMS } from "../../albums.js";
import { FITNESS_MODES, createInitialFitnessGrid } from "../../fitness.js";
import { careerBookmark, pixelIcon, readerInfo, readers } from "./readers.js";
import { clearTransfers, face, illustration, installScenery, itemIcon, selectMonitor, transfer } from "./stage.js";
import { expression, readingNotes, recordSleeve } from "./collection.js";
import { installClimate } from "./climate.js";
import {
  ALBUMS_EN,
  BOOKS_STATS_EN,
  FITNESS_EN,
  HOTSPOTS_EN,
  ROOMS_EN,
  SPECIMENS_EN,
  homeHref,
  initLang,
  isEn,
  onLangChange,
  setLang,
  ui,
} from "./i18n.js";

import { installVisit } from "./visit.js";
import { installHarbor } from "./harbor.js";
import { installKeepsakes, renderKeepsakes } from "./keepsakes.js";
import { installEchoes } from "./echoes.js";
import { installSeasons } from "./seasons.js";

let refreshEchoes;
let shotView;
const choices = new Map();
function read(key) {
  if (choices.has(key)) return choices.get(key);
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function save(key, value) {
  choices.set(key, value);
  if (refreshEchoes) queueMicrotask(refreshEchoes);
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    $("#caption").textContent = ui().storageNotice;
    return false;
  }
}
initLang(read);
const rooms = [
  {
    name: "工作室",
    view: [768, 512, 1536],
    portraitView: [784, 512, 1280],
    hint: "点击人物，走近他们所在的空间",
  },
  {
    name: "书房",
    view: [524, 238, 652],
    area: [232, 104, 554, 330],
    actor: [493, 242, 98, 138],
    hint: "点书封或书脊翻阅划线",
    portraitView: [510, 252, 585],
    stayCenter: 525,
    close: [639, 196, 264],
    action: "靠近书架",
  },
  {
    name: "影音室",
    view: [1114, 254, 600],
    area: [864, 118, 478, 296],
    actor: [968, 234, 84, 95],
    hint: "点墙上的唱片或柜中的专辑",
    portraitView: [1105, 270, 535],
    stayCenter: 1058,
    close: [1165, 245, 338],
    action: "靠近唱片柜",
  },
  {
    name: "工作间",
    view: [482, 654, 590],
    portraitView: [530, 654, 502],
    stayCenter: 484,
    area: [296, 499, 421, 287],
    actor: [499, 545, 82, 100],
    hint: "点文件架看履历，点电脑看项目，点手稿看写作",
    close: [473, 634, 405],
    action: "靠近书桌",
  },
  {
    name: "训练室",
    view: [1154, 577, 584],
    portraitView: [1150, 577, 520],
    area: [925, 426, 437, 310],
    actor: [1177, 501, 116, 150],
    hint: "点墙板查看四周训练安排",
    close: [1184, 560, 432],
    action: "靠近节律板",
  },
];
const $ = (selector) => document.querySelector(selector);
const world = $("#world"),
  frame = $("#frame"),
  dialog = $("dialog"),
  page = $("#page");
const tip = $("#tip"),
  actions = $("#actions");
let room = 0,
  closeUp = false;
let currentBook =
  BOOKS.find((b) => b.id === read("coast.book")) ||
  BOOKS.find((b) => b.id === defaults.book);
let paused = false;
let record =
  ALBUMS.find((a) => a.id === read("coast.album")) ||
  ALBUMS.find((a) => a.id === defaults.album);
const cover = (kind, item) =>
  new URL("../../assets/covers/" + kind + "_" + item.id + ".png", import.meta.url).href;
function button(parent, text, action) {
  const el = document.createElement("button");
  el.textContent = text;
  el.onclick = action;
  parent.append(el);
  return el;
}
const hashUrl = (hash) => location.pathname + location.search + hash;
function move(index, near = false) {
  cancelPendingOpen();
  clearTransfers();
  location.hash = index ? index + (near ? "/near" : "") : "";
}
$(".brand").onclick = (event) => {
  event.preventDefault();
  move(0);
};
const roomName = (index) => (isEn() ? ROOMS_EN[index].name : rooms[index].name);
const roomHint = (index) => (isEn() ? ROOMS_EN[index].hint : rooms[index].hint);
const roomAction = (index) => (isEn() ? ROOMS_EN[index].action : rooms[index].action);
const deskTabLabel = (key) => (isEn() ? { 履历: "Career", 项目: "Projects", 写作: "Writing" }[key] : key);
const modeLabel = (mode) => (isEn() ? FITNESS_EN[mode.id].label : mode.label);
const modeShort = (mode) => (isEn() ? FITNESS_EN[mode.id].short : mode.short);
const bookStats = (book) => (isEn() ? BOOKS_STATS_EN[book.id] || book.statsLabel : book.statsLabel);
const trainingSummaryText = () =>
  ui().trainingOverviewSummary(activities.map((mode) => modeLabel(mode)));

rooms.forEach((r, index) => button($("nav"), roomName(index), () => move(index)));
const viewport = { left: 0, right: 1536, top: 0, bottom: 1024, scale: 1 };
function position() {
  const { width, height } = frame.getBoundingClientRect();
  const portrait = width <= height || (!room && width / height < 1.4) ||
    (width <= 900 && matchMedia("(orientation: portrait)").matches);
  const view = rooms[room];
  const portraitView = portrait && view.portraitView;
  const visit = document.body.dataset.visit;
  const immersed = visit && visit !== "photo" && room;
  const [center, y, span] = shotView || (closeUp ? view.close : portraitView || view.view);
  const x = immersed && portrait && !shotView ? view.stayCenter ?? center : center;
  const screen =
    !!document.fullscreenElement ||
    document.body.classList.contains("expanded");
  const naturalFit =
    (width / span) * (portrait && room && !closeUp && !portraitView ? 1.34 : 1);
  let fit = screen ? Math.min(naturalFit, height / (span / 1.5)) : naturalFit;
  if (immersed) {
    const sceneHeight = shotView ? span * 1.03 : 525;
    fit = Math.max(width / 1536, Math.min(width / span, height / (span * .47)), height / sceneHeight);
  }
  const left =
    width > 1536 * fit
      ? (width - 1536 * fit) / 2
      : Math.min(0, Math.max(width - 1536 * fit, width / 2 - x * fit));
  const top =
    height > 1024 * fit
      ? (height - 1024 * fit) / 2
      : Math.min(0, Math.max(height - 1024 * fit, height / 2 - y * fit));
  world.style.transform =
    "translate(" + left + "px," + top + "px) scale(" + fit + ")";
  world.style.setProperty("--hit-size", Math.ceil(26 / fit) + "px");
  Object.assign(viewport, {
    left: -left / fit,
    right: (width - left) / fit,
    top: -top / fit,
    bottom: (height - top) / fit,
    scale: fit,
  });
}
let tipTimer, tipTarget;
function alignTip(el) {
  if (tip.hidden || tipTarget !== el) return;
  const rect = el.getBoundingClientRect(),
    box = frame.getBoundingClientRect();
  const pad = tip.offsetWidth / 2 + 6;
  tip.style.left =
    Math.max(
      pad,
      Math.min(box.width - pad, rect.left + rect.width / 2 - box.left),
    ) + "px";
  tip.style.top =
    (rect.top - box.top < 52
      ? rect.bottom - box.top + tip.offsetHeight + 8
      : rect.top - box.top - 8) + "px";
}
function showTip(el, text, duration) {
  clearTimeout(tipTimer);
  tipTimer = undefined;
  tipTarget = el;
  tip.textContent = text;
  tip.hidden = false;
  alignTip(el);
  if (duration)
    tipTimer = setTimeout(() => {
      tip.hidden = true;
      tipTimer = undefined;
    }, duration);
}
function hotspot(index, box, title, action, kind = "object") {
  const el = button(world, "", () => {
    focusOrigin = el;
    transferOrigin = el;
    action();
  });
  const [x, y, w, h] = box;
  el.className = kind;
  el.dataset.room = index;
  el.setAttribute("aria-label", title);
  Object.assign(el.style, {
    left: x + "px",
    top: y + "px",
    width: w + "px",
    height: h + "px",
  });
  el.onpointerenter = (e) => {
    if (e.pointerType === "mouse") showTip(el, el.getAttribute("aria-label"));
  };
  el.onfocus = () => {
    if (el.matches(":focus-visible")) showTip(el, el.getAttribute("aria-label"));
  };
  el.onpointerleave = el.onblur = () => {
    if (tipTarget === el && !tipTimer) tip.hidden = true;
  };
  return el;
}
function detailedCover(kind, item) {
  const canvas = document.createElement("canvas");
  canvas.width = 112;
  canvas.height = kind === "book" ? 160 : 112;
  canvas.setAttribute("aria-hidden", "true");
  const source = new Image();
  source.decoding = "async";
  source.onload = () => {
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    canvas.classList.add("loaded");
    canvas.dispatchEvent(new Event("load"));
  };
  source.onerror = () => {
    canvas.dataset.failed = "true";
    canvas.dispatchEvent(new Event("error"));
  };
  source.src = new URL("../../assets/covers/raw/" + kind + "_" + item.id + ".jpg", import.meta.url).href;
  return canvas;
}
function display(kind, item, box, slope) {
  const book = kind === "book";
  const el = hotspot(
    book ? 1 : 2,
    box,
    item.title,
    () => inspect(kind, item),
    "cover",
  );
  el.style.backgroundImage = "url(" + cover(kind, item) + ")";
  el.dataset.item = item.id;
  if (!book && box[2] > 50) el.classList.add("wall");
  if (book && box[2] < 30) {
    el.classList.add("spine");
    el.textContent = item.shortTitle;
    el.style.backgroundImage = "none";
    el.style.backgroundColor =
      "#" + item.spineColor.toString(16).padStart(6, "0");
    el.style.color = item.spineColor > 0xc00000 ? "#37200f" : "#fff6d9";
  } else {
    el.dataset.cover = kind;
  }
  el.style.transform = "skewY(" + slope + "deg)";
}
function loadCovers() {
  const kind = room === 1 ? "book" : "album";
  const titles = room === 1 ? BOOKS : ALBUMS;
  for (const el of world.querySelectorAll("[data-cover=" + kind + "]")) {
    if (el.querySelector("canvas")) continue;
    el.append(detailedCover(kind, titles.find((item) => item.id === el.dataset.item)));
  }
}
function markBooks() {
  for (const el of world.querySelectorAll('.cover[data-room="1"]')) {
    const bookmark = read("coast.bookmark." + el.dataset.item);
    el.classList.toggle("marked", !!bookmark);
    el.classList.toggle("current", el.dataset.item === currentBook.id);
  }
}
function furnish() {
  world
    .querySelectorAll("button:not(.pet, .pet-prop)")
    .forEach((el) => el.remove());
  const shelf = [
    [554, 133, 35, 51],
    [596, 137, 35, 51],
    [638, 141, 35, 51],
    [559, 211, 24, 49],
    [586, 213, 24, 50],
    [613, 216, 24, 50],
  ];
  BOOKS.forEach((book, i) => {
    display("book", book, shelf[i], 6);
  });
  markBooks();
  display("album", record, [1147, 158, 73, 76], 3);
  ALBUMS.filter((a) => a !== record).forEach((a, i) =>
    display("album", a, [1057 + i * 51, 277 + i * 5, 42, 40], 5),
  );
  const en = isEn();
  hotspot(
    1,
    [620, 290, 49, 41],
    en ? HOTSPOTS_EN.bookStack(currentBook.title) : "书堆 · " + currentBook.title,
    () => inspect("book", currentBook),
  );
  hotspot(
    2,
    [1225, 231, 36, 44],
    en ? HOTSPOTS_EN.headphones(record.title) : "耳机 · " + record.title,
    () => inspect("album", record),
  );
  hotspot(4, [981, 452, 61, 46], en ? HOTSPOTS_EN.trainingPlan : "训练安排", () => training());
  for (const [labelZh, labelEn, id, box] of [
    ["哑铃", HOTSPOTS_EN.dumbbells, "strength", [921, 548, 86, 109]],
    ["瑜伽垫", HOTSPOTS_EN.yogaMat, "yoga", [1042, 555, 36, 76]],
    ["壶铃", HOTSPOTS_EN.kettlebell, "hybrid", [1165, 652, 40, 43]],
  ])
    hotspot(
      4,
      box,
      (en ? labelEn : labelZh) + " · " + modeLabel(modes.get(id)),
      () => training(id),
    );
  const deskBook = hotspot(
    3,
    [584, 673, 43, 20],
    currentBook.title,
    () => inspect("book", currentBook),
    "cover deskBook",
  );
  deskBook.style.backgroundImage = "url(" + cover("book", currentBook) + ")";
  for (const [name, labelZh, labelEn, box] of [
    ["履历", "文件架 · 个人履历", HOTSPOTS_EN.deskFolder, [305, 611, 58, 70]],
    ["项目", "电脑 · 开源项目", HOTSPOTS_EN.deskComputer, [365, 581, 91, 85]],
    ["写作", "手稿 · 写作", HOTSPOTS_EN.deskManuscript, [458, 645, 109, 54]],
  ]) {
    const target = hotspot(3, box, en ? labelEn : labelZh, () => work(name), "object pin");
    target.dataset.desk = name;
  }
  const calendar = hotspot(
    4,
    [1084, 435, 220, 121],
    en ? HOTSPOTS_EN.board : "运动节律板",
    () => training(),
    "object pin",
  );
  calendar.dataset.board = "true";

  const lamp = hotspot(1, [468, 210, 67, 45], en ? HOTSPOTS_EN.readingLamp : "切换阅读灯", () => {
    const lit = document.body.classList.toggle("reading-light");
    save("coast.lamp", String(lit));
    lamp.setAttribute("aria-pressed", lit);
    animate("light");
  });
  lamp.setAttribute(
    "aria-pressed",
    document.body.classList.contains("reading-light"),
  );
  hotspot(1, [355, 146, 67, 84], en ? HOTSPOTS_EN.windowDusk : "切换窗外日景与日暮", () =>
    $("#dusk").click(),
  );
  const specimenBox = hotspot(
    1,
    [686, 141, 80, 100],
    en ? HOTSPOTS_EN.specimenBox : "书架上的标本匣",
    () => specimens(0),
    "object pin",
  );
  specimenBox.dataset.specimen = "true";
  hotspot(3, [619, 633, 40, 38], en ? HOTSPOTS_EN.coffeeNotes : "咖啡杯 · 随笔", () => specimens(4), "object desk-cup");
  hotspot(1, [445, 316, 38, 39], en ? HOTSPOTS_EN.coffeeNotes : "咖啡杯 · 随笔", () => specimens(0));
  hotspot(1, [704, 258, 52, 42], en ? HOTSPOTS_EN.shelfNotes : "书架一角 · 阅读摘录", () => specimens(3));
  const people = [
    null,
    () => inspect("book", currentBook),
    () => inspect("album", record),
    () => work("履历"),
    () => training(),
  ];
  const titles = [
    "",
    en ? HOTSPOTS_EN.actorReading(currentBook.title) : "在读 · " + currentBook.title,
    en ? HOTSPOTS_EN.actorListening(record.title) : "在听 · " + record.title,
    en ? HOTSPOTS_EN.actorDesk : "工作中的我 · 履历、项目与写作",
    en ? HOTSPOTS_EN.actorTraining : "四周运动安排",
  ];
  rooms.forEach((r, i) => {
    if (!i) return;
    hotspot(
      i,
      r.actor,
      titles[i],
      () => {
        fromActor = i;
        people[i]();
        if (i !== 3) introduce(i);
      },
      "actor",
    );
    hotspot(0, r.area, roomName(i), () => move(i), "entry");
  });
}
let fromActor = 0;
let focusOrigin;
let transferOrigin;
let pendingOpen;
function listeningStatus() {
  return ui().listeningSpeech(paused, record.artist, record.title);
}
function introduce(index) {
  const copy = ui();
  const speech = document.createElement("div");
  speech.className = "speech";
  const lines = [
    "",
    copy.readingSpeech(currentBook.title, bookStats(currentBook)),
    listeningStatus(),
    copy.deskSpeech,
    trainingSummaryText(),
  ];
  const line = document.createElement("strong");
  line.textContent = lines[index];
  const mood = [0, sky.night ? 13 : 10, paused ? 8 : 9, 14, 15][index];
  speech.append(face(mood), line);
  if (index === 3) {
    for (const key of ["履历", "项目", "写作"]) {
      const tab = button(speech, deskTabLabel(key), () => work(key));
      tab.setAttribute(
        "aria-pressed",
        dialog.classList.contains(readers[key].path),
      );
    }
  } else {
    button(speech, copy.hideSpeech, () => {
      speech.remove();
      $("#close").focus();
    });
  }
  page.prepend(speech);
  fromActor = 0;
}
function paint() {
  shotView = null;
  const [value, ...steps] = location.hash.slice(1).split("/");
  room = Number(value) || 0;
  if (room !== 3) fromActor = 0;
  if (!rooms[room]) room = 0;
  const r = rooms[room];
  closeUp = !!r.close && steps[0] === "near";
  if (closeUp) steps.shift();
  const [level, detail] = steps;
  const saved = history.state;
  cancelPendingOpen();
  clearTransfers();
  if (dialog.open) {
    transferOrigin = null;
    dialog.close();
  }
  tip.hidden = true;
  frame.classList.toggle("near", closeUp);
  frame.classList.toggle("shelf", closeUp && room <= 2);
  frame.classList.toggle("inside", !!room);
  document
    .querySelectorAll("nav button")
    .forEach((el, i) => el.setAttribute("aria-pressed", i === room));
  world.querySelectorAll("button:not(.pet)").forEach((el) => {
    el.classList.remove("located");
    el.disabled =
      Number(el.dataset.room) !== room ||
      (closeUp && !el.matches(".cover,[data-desk],[data-board]"));
  });
  world.dataset.room = room;
  scenery(room);
  if (closeUp && (room === 1 || room === 2)) loadCovers();
  if (room === 3 && !$("#monitor").dataset.art)
    selectMonitor("archive/comic", isEn() ? "AI Motion-Comic Storyboard Automation" : "AI 漫剧分镜自动化");
  if (room === 4) loadEquipmentIcons();
  position();
  if (room && !guideDismissed) {
    guideDismissed = true;
    save("coast.guide", "seen");
  }
  syncGuide();
  $("#back").hidden = !room;
  $("#caption").textContent =
    room === 3 && frame.clientWidth < 600 ? "" : roomHint(room);
  if (actions.contains(document.activeElement))
    focusOrigin = document.activeElement;
  actions.replaceChildren();
  if (closeUp && room <= 2) {
    const covers = world.querySelectorAll(".cover:enabled");
    for (const el of covers) {
      const name = el.getAttribute("aria-label");
      const label = button(actions, name, () => {
        el.click();
        focusOrigin = label;
      });
      label.onpointerenter = label.onfocus = () => el.classList.add("located");
      label.onpointerleave = label.onblur = () =>
        el.classList.remove("located");
    }
  }
  if (r.close && !closeUp)
    button(actions, roomAction(room) + " ＋", () => move(room, true));
  if (room === 1 && !closeUp) {
    const shortcut = button(actions, ui().specimensAction, () => {
      focusOrigin = shortcut;
      transferOrigin = world.querySelector("[data-specimen]");
      specimens(0);
    });
  }
  if (room === 3)
    for (const key of ["履历", "项目", "写作"]) {
      const target = world.querySelector('[data-desk="' + key + '"]');
      const shortcut = button(actions, deskTabLabel(key), () => {
        focusOrigin = shortcut;
        transferOrigin = target;
        work(key);
      });
      shortcut.onfocus = shortcut.onpointerenter = () =>
        target.classList.add("located");
      shortcut.onblur = shortcut.onpointerleave = () =>
        target.classList.remove("located");
    }
  if (room === 4) {
    const shortcut = button(actions, ui().fitnessBoard, () => {
      focusOrigin = shortcut;
      transferOrigin = world.querySelector("[data-board]");
      training();
    });
  }
  if (!focusOrigin?.isConnected && focusOrigin instanceof HTMLButtonElement) {
    focusOrigin =
      [...actions.children].find(
        (el) => el.textContent === focusOrigin.textContent,
      ) ?? focusOrigin;
  }
  if (room === 3) {
    const readerKey = Object.keys(readers).find(
      (key) =>
        readers[key].path ===
        (["story", "timeline"].includes(level) ? "career" : level),
    );
    const reader = readerKey && readerInfo(readerKey);
    if (reader) {
      openPage(
        "desk " + reader.path,
        ui().deskPrefix + reader.name + ui().slashSep + reader.title,
        "",
      );
      reader.render(page);
      if (fromActor === 3 || saved?.speech) {
        introduce(3);
        history.replaceState({ ...history.state, speech: true }, "");
      }
      restoreReader(saved);
    }
  }
  const selection = level;
  if (selection && (room === 1 || room === 2 || room === 3)) {
    const kind = room === 2 ? "album" : "book";
    const item = (kind === "album" ? ALBUMS : BOOKS).find(
      (entry) => selection === kind + "-" + entry.id,
    );
    if (item) inspect(kind, item);
  }
  if (room === 4 && level === "calendar") {
    if (Number.isInteger(saved?.day)) practice(saved.day);
    else training(saved?.category);
    if (saved?.speech) introduce(4);
    if (saved?.scroll !== undefined) {
      history.replaceState(saved, "");
      page.scrollTop = saved.scroll;
      $(".album-link")?.focus({ preventScroll: true });
    }
  }
  if (room === 1 && level === "specimens") renderSpecimens(Number(detail));
  if (!dialog.open) transferOrigin = null;
  refreshEchoes?.();
}
function back() {
  move(closeUp ? room : 0);
}
$("#back").onclick = back;
window.onhashchange = paint;
window.onkeydown = (e) => {
  if (e.key !== "Escape" || document.querySelector("dialog[open]") || document.body.dataset.visit || e.defaultPrevented) return;
  if (document.body.classList.contains("expanded")) {
    document.body.classList.remove("expanded");
    screenChanged();
  } else if (!document.fullscreenElement) back();
};
function cancelPendingOpen() {
  pendingOpen?.abort();
  pendingOpen = null;
}
function isTargetReady(el) {
  if (!el) return false;
  if (el instanceof HTMLImageElement) return el.complete && el.naturalWidth > 0;
  if (el instanceof HTMLCanvasElement)
    return el.classList.contains("loaded") && el.width > 0 && el.height > 0;
  return true;
}
function findTransferTarget(allowFallback = false) {
  const sleeve = page.querySelector(".sleeve");
  if (sleeve) {
    const detail = sleeve.querySelector(".detail-art");
    if (detail && !detail.dataset.failed && (!allowFallback || isTargetReady(detail)))
      return detail;
    return sleeve.querySelector(":scope > img");
  }
  return (
    page.querySelector(".specimen") ||
    page.querySelector(".features .illustration") ||
    page.querySelector("article > .illustration") ||
    page.querySelector(":scope > .illustration") ||
    page.querySelector(".illustration")
  );
}
function runTransfer(reverse, target = findTransferTarget(reverse)) {
  if (!isTargetReady(target)) return false;
  return transfer(transferOrigin, target, reverse, {
    source: world.contains(transferOrigin) ? frame : null,
    destination: page,
  });
}
function scheduleOpenTransfer() {
  cancelPendingOpen();
  if (
    !transferOrigin ||
    transferOrigin.disabled ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const controller = new AbortController();
  const { signal } = controller;
  pendingOpen = controller;
  const stop = () => {
    if (pendingOpen === controller) cancelPendingOpen();
  };
  const timer = setTimeout(stop, 1000);
  signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  dialog.addEventListener("pointerdown", stop, { once: true, signal, passive: true });
  dialog.addEventListener("keydown", stop, { once: true, signal });
  page.addEventListener("scroll", stop, { once: true, signal, passive: true });
  const finish = (target) => {
    if (signal.aborted || !dialog.open || !isTargetReady(target)) return false;
    cancelPendingOpen();
    return runTransfer(false, target);
  };
  requestAnimationFrame(() => {
    if (signal.aborted || !dialog.open) return;
    const target = findTransferTarget(false);
    if (!target) {
      cancelPendingOpen();
      return;
    }
    if (finish(target)) return;
    if (target instanceof HTMLImageElement) {
      if (target.complete) {
        cancelPendingOpen();
        return;
      }
      target.decode().then(() => {
        if (!signal.aborted) requestAnimationFrame(() => finish(target));
      }, stop);
      return;
    }
    target.addEventListener(
      "load",
      () => {
        if (!signal.aborted) requestAnimationFrame(() => finish(target));
      },
      { once: true, signal },
    );
    target.addEventListener(
      "error",
      () => {
        if (!signal.aborted)
          requestAnimationFrame(() => finish(findTransferTarget(true)));
      },
      { once: true, signal },
    );
  });
}
function dismiss() {
  cancelPendingOpen();
  runTransfer(true);
  if (
    (dialog.classList.contains("collection") && history.state?.source) ||
    (dialog.classList.contains("book") && history.state?.specimen) ||
    (dialog.classList.contains("album") && history.state?.training)
  ) {
    history.back();
  } else dialog.close();
}
$("#close").onclick = dismiss;
dialog.oncancel = (event) => {
  event.preventDefault();
  dismiss();
};
dialog.onclick = (e) => {
  if (e.target === dialog) dismiss();
};
dialog.onclose = () => {
  if (document.body.dataset.visit) return;
  tip.hidden = true;
  if (!dialog.open) {
    cancelPendingOpen();
    transferOrigin = null;
  }
  if (
    !dialog.open &&
    /\/(book-|album-|calendar|specimens)/.test(location.hash)
  ) {
    history.replaceState(null, "", hashUrl(detailPath()));
  }
  if (!dialog.open && focusOrigin?.isConnected && !focusOrigin.disabled) {
    focusOrigin.focus({ preventScroll: true });
    focusOrigin = null;
  }
  if (
    !dialog.open &&
    dialog.classList.contains("desk") &&
    location.hash.startsWith("#3/")
  ) {
    history.replaceState(null, "", hashUrl(detailPath()));
  }
};
function openPage(kind, label, content) {
  cancelPendingOpen();
  tip.hidden = true;
  dialog.className = kind;
  dialog.setAttribute("aria-labelledby", dialog.classList.contains("career") ? "label" : "title");
  $("#label").textContent = label;
  page.innerHTML = content;
  page.scrollTop = 0;
  if (!dialog.open) {
    if (
      document.activeElement instanceof HTMLButtonElement &&
      !dialog.contains(document.activeElement)
    )
      focusOrigin = document.activeElement;
    else if (!focusOrigin)
      focusOrigin = document.querySelector("nav [aria-pressed=true]");
    dialog.showModal();
    scheduleOpenTransfer();
  }
}
function link(url, label) {
  return (
    '<a target="_blank" rel="noopener noreferrer" href="' + url + '">' + label + " ↗</a>"
  );
}
function detailPath() {
  return "#" + room + (closeUp ? "/near" : "");
}
function showDetail(id) {
  const path = detailPath() + "/" + id;
  if (location.hash !== path) history.pushState(null, "", hashUrl(path));
}
function inspect(kind, item) {
  showDetail(kind + "-" + item.id);
  const copy = ui();
  const en = isEn();
  const book = kind === "book";
  const albumEn = !book && en ? ALBUMS_EN[item.id] : null;
  const meta = book
    ? [item.author, item.translator]
    : [item.artist, item.year, albumEn?.genre ?? item.genre];
  const selected = book ? currentBook === item : record === item;
  openPage(
    kind,
    book ? copy.bookStrip : copy.albumStrip,
    `
 <div class="single">
 <div class="sleeve"><img src="${cover(kind, item)}" width="112" height="${book ? 160 : 112}" alt="${item.title}"></div>
 <section><h1 id="title">${item.title}</h1>
 <small>${meta.filter(Boolean).join(copy.metaSep)}</small>
 <p class="stats">${book ? bookStats(item) : copy.tracksCount(item.tracks)}</p>
 <blockquote>${book ? item.highlights[0] : (albumEn?.note ?? item.note)}</blockquote>
 <div class="turn"></div></section></div>
 <div class="bottom">${link(book ? item.readerLink : item.appleMusicUrl, book ? copy.weread : copy.appleMusic)}<div id="place"></div></div>`,
  );
  const syncRecord = !book && recordSleeve(page, item, selected && paused);
  if (!book && selected) {
    const control = button(
      $(".turn"),
      paused ? copy.resumeTurntable : copy.pauseTurntable,
      () => {
        paused = !paused;
        control.textContent = paused ? copy.resumeTurntable : copy.pauseTurntable;
        const status = page.querySelector(".speech strong");
        if (status) status.textContent = listeningStatus();
        expression(paused ? 8 : 9);
        syncRecord(paused);
        animate("play");
      },
    );
  }
  const artwork = detailedCover(kind, item);
  const fallback = $(".sleeve img");
  artwork.className = "detail-art";
  artwork.setAttribute("role", "img");
  artwork.removeAttribute("aria-hidden");
  artwork.setAttribute("aria-label", item.title);
  fallback.after(artwork);
  if (book) readingNotes(page, item, read, save, markBooks);
  const place = $("#place");
  const origin = book ? history.state?.specimen : history.state?.training;
  if (origin) {
    const back = button(page, copy.backTo(origin), () =>
      history.back(),
    );
    back.className = "source-back";
    page.prepend(back);
    back.focus();
  }
  function placeItem(next) {
    save("coast." + kind, next.id);
    if (book) currentBook = next;
    else {
      record = next;
      paused = false;
    }
    history.replaceState(null, "", hashUrl("#" + room));
    furnish();
    paint();
    animate(kind);
    world
      .querySelector(
        room === 3 ? ".deskBook" : '[data-item="' + next.id + '"]:enabled',
      )
      ?.focus({ preventScroll: true });
  }
  if (!selected)
    button(place, book ? copy.putOnDesk : copy.hangOnWall, () => placeItem(item));
  else if (item.id !== defaults[kind]) {
    const original = (book ? BOOKS : ALBUMS).find(
      (entry) => entry.id === defaults[kind],
    );
    button(place, book ? copy.restoreBook : copy.restoreAlbum, () =>
      placeItem(original),
    );
  } else place.textContent = book ? copy.onDesk : copy.onWall;
}
function work(kind) {
  if (!dialog.open && !focusOrigin) focusOrigin = document.activeElement;
  if (dialog.open && page.querySelector(".speech")) {
    if (dialog.classList.contains(readers[kind].path)) return;
    const path = detailPath() + "/" + readers[kind].path;
    history.pushState({ speech: true }, "", hashUrl(path));
    paint();
    page
      .querySelector('.speech [aria-pressed="true"]')
      ?.focus({ preventScroll: true });
    return;
  }
  location.hash = detailPath() + "/" + readers[kind].path;
}
const modes = new Map(FITNESS_MODES.map((mode) => [mode.id, mode]));
const plans = weeks.map((ids) =>
  Array.from(new Set(ids), (id) => modes.get(id)),
);
const activities = [...new Set(plans.flat())];
const equipment = { strength: 12, run: 13, yoga: 14, hybrid: 15 };
const board = document.createElement("canvas");
board.width = 210;
board.height = 100;
board.className = "calendar-board";
board.setAttribute("aria-hidden", "true");
world.append(board);
const ctx = board.getContext("2d");
const equipmentSheet = new Image();
function drawBoard() {
  const copy = ui();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  plans.forEach((week, i) => {
    const y = i * 25;
    ctx.fillStyle = week.length ? "#fff3da" : "#e9dfca";
    ctx.fillRect(0, y, 210, 25);
    ctx.fillStyle = "#265b59";
    ctx.fillRect(0, y, 26, 25);
    ctx.font = "bold 13px sans-serif";
    ctx.fillStyle = "#fff4d9";
    ctx.fillText("0" + (i + 1), 13, y + 13);
    ctx.fillStyle = week.length ? "#155868" : "#786955";
    ctx.fillText(
      week.length
        ? week.map((m) => (week.length > 1 ? modeShort(m) : modeLabel(m))).join(" · ")
        : copy.trainingNoRecord,
      59,
      y + 13,
      60,
    );
    ctx.fillStyle = "#998968";
    ctx.fillRect(0, y, 210, 1);
    ctx.fillStyle = "#bda87a";
    for (let x = 110; x < 210; x += 14) ctx.fillRect(x, y + 13, 5, 1);
  });
  if (!equipmentSheet.naturalWidth) return;
  ctx.imageSmoothingEnabled = false;
  plans.forEach((week, i) => {
    for (const [index, mode] of week.entries()) {
      const source = (equipment[mode.id] % 4) * 80;
      ctx.drawImage(equipmentSheet, source, 240, 80, 80, 86 + 22 * index, i * 25 + 2, 21, 21);
    }
  });
}
equipmentSheet.onload = drawBoard;
let equipmentLoaded = false;
function loadEquipmentIcons() {
  if (equipmentLoaded) return;
  equipmentLoaded = true;
  equipmentSheet.decoding = "async";
  equipmentSheet.onerror = () => { equipmentLoaded = false; };
  equipmentSheet.src = new URL("art/objects/items.webp", import.meta.url).href;
}
drawBoard();
page.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (
    !link ||
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    event.button !== 0
  )
    return;
  const state = {
    filter: history.state?.filter,
    career: careerBookmark(page),
    scroll: page.scrollTop,
    list: page.querySelector(".papers aside")?.scrollTop,
    open: !!page.querySelector("details[open]"),
    speech: !!page.querySelector(".speech"),
    split: page.querySelector(".wipe input")?.value,
    target: link.hash,
  };
  history.replaceState(state, "");
  event.preventDefault();
  if (!link.classList.contains("specimen-link")) {
    location.hash = link.getAttribute("href");
    return;
  }
  const source = page.querySelector("article h2").textContent;
  history.pushState({ source }, "", hashUrl(link.hash));
  paint();
});

function restoreReader(saved) {
  if (!saved?.target) return;
  history.replaceState(saved, "");
  const range = page.querySelector(".wipe input");
  if (range && saved.split) {
    range.value = saved.split;
    range.dispatchEvent(new Event("input"));
  }
  const details = page.querySelector("details");
  if (details) details.open = saved.open;
  const list = page.querySelector(".papers aside");
  if (list) list.scrollTop = saved.list;
  const anchor = [...page.querySelectorAll("a")].find(
    (a) => a.hash === saved.target,
  );
  anchor?.focus({ preventScroll: true });
  page.scrollTop = saved.scroll;
}

function specimens(index) {
  const number = SPECIMEN_PAIRS[index].pairIndex;
  history.pushState(
    room === 3 ? { source: ui().deskSource } : null,
    "",
    hashUrl("#1/specimens/" + number),
  );
  paint();
}
function renderSpecimens(number) {
  const copy = ui();
  const en = isEn();
  const pairs = SPECIMEN_PAIRS;
  const collected = (pair) => read("coast.pair." + pair.pairIndex) === "yes";
  const total = pairs.filter(collected).length;
  const index = pairs.findIndex((pair) => pair.pairIndex === number);
  const pair = pairs[index] ?? pairs[0];
  const pairView = en
    ? {
        theme: SPECIMENS_EN[pair.pairIndex].theme,
        e: { ...pair.e, ...SPECIMENS_EN[pair.pairIndex].e },
        s: { ...pair.s, ...SPECIMENS_EN[pair.pairIndex].s },
      }
    : pair;
  const selected = pairs.indexOf(pair);
  const locked = pair.pairIndex === 6 && total < 3 && !collected(pair);
  openPage(
    "collection",
    copy.specimensStrip,
    `
      <h1 id="title">${locked ? copy.specimensLockedTitle : pairView.theme}</h1>
      <div class="filters"></div>
      <article>${locked ? copy.specimensLockedBody : [pairView.e, pairView.s].map((item) => "<section><h2>" + item.title + "</h2><small>" + item.source + "</small><p>" + item.excerpt + "</p></section>").join("")}</article>
      <div class="bottom"><small>${total < 3 ? copy.specimensUnlockHint(3 - total) : copy.specimensUnlocked} · ${total}/6</small></div>`,
  );
  page
    .querySelectorAll("article h2")
    .forEach((heading, i) =>
      heading.prepend(pixelIcon(i ? pair.s.id : pair.e.id)),
    );
  const tray = $(".filters");
  tray.classList.add("tray");
  tray.setAttribute("role", "group");
  tray.setAttribute("aria-label", copy.specimensTrayLabel);
  const objects = copy.specimenObjects;
  pairs.forEach((entry, n) => {
    const shortLabel = en ? SPECIMENS_EN[entry.pairIndex].e.short : entry.e.short;
    const tab = button(
      $(".filters"),
      (collected(entry) ? "✓ " : "") + shortLabel,
      () => {
        history.replaceState(
          history.state,
          "",
          hashUrl("#1/specimens/" + entry.pairIndex),
        );
        renderSpecimens(entry.pairIndex);
        $(".filters [aria-pressed=true]").focus({ preventScroll: true });
      },
    );
    tab.disabled = entry.pairIndex === 6 && total < 3 && !collected(entry);
    tab.prepend(itemIcon(n));
    tab.title = objects[n];
    tab.classList.toggle("collected", collected(entry));
    tab.setAttribute("aria-pressed", pair === entry);
  });
  if (!locked) {
    const icon = itemIcon(selected, objects[selected]);
    icon.classList.add("specimen");
    $("#title").prepend(icon);
    const book = BOOKS.find((entry) => pair.s.title.includes("《" + entry.title + "》"));
    if (book) {
      const open = button($("article section:last-child"), copy.specimensReadBook(book.title), () => {
        history.replaceState({ ...history.state, scroll: page.scrollTop, returnBook: true }, "");
        history.pushState({ specimen: copy.specimenSource }, "", hashUrl("#1/book-" + book.id));
        paint();
      });
      open.className = "read-source";
      if (history.state?.returnBook) {
        page.scrollTop = history.state.scroll;
        open.focus({ preventScroll: true });
      }
    }
  }
  if (history.state?.source) {
    const back = button(page, copy.backToSpaced(history.state.source), () =>
      history.back(),
    );
    back.className = "source-back";
    page.prepend(back);
  }
  renderKeepsakes(page);
  if (collected(pair)) button($(".bottom"), copy.specimensCollected, null).disabled = true;
  else if (!locked)
    button($(".bottom"), copy.specimensCollect, () => {
      save("coast.pair." + pair.pairIndex, "yes");
      renderSpecimens(pair.pairIndex);
      $(".filters [aria-pressed=true]").focus();
    }).className = "stamp";
}
function training(category, selectedWeek) {
  showDetail("calendar");
  const copy = ui();
  const mode = modes.get(category) || activities[0];
  history.replaceState({ category: mode?.id }, "");
  openPage(
    "training",
    copy.trainingStrip,
    `
  <h1 id="title">${copy.trainingTitle}</h1>
  <div class="filters"><button aria-pressed="true">${copy.trainingPlansTab}</button><button id="practice">${copy.trainingPracticeTab}</button></div>
  <div class="weeks"></div><div class="bottom music"></div>`,
  );
  $("#practice").onclick = () => practice(0);
  const planArt = illustration("objects/calendar", copy.trainingCalendarAlt);
  $(".training h1").before(planArt);
  for (const [i, week] of plans.entries()) {
    const row = document.createElement("div");
    row.innerHTML = "<strong>" + copy.trainingWeekNames[i] + "</strong>";
    if (!week.length) row.append(copy.trainingNoRecord);
    for (const activity of week) {
      const pick = button(row, modeLabel(activity), () => training(activity.id, i));
      pick.prepend(itemIcon(equipment[activity.id]));
      pick.setAttribute("aria-pressed", activity === mode);
    }
    $(".weeks").append(row);
  }
  if (mode) soundtrack(mode);
  if (selectedWeek !== undefined)
    $(".weeks")
      .children[selectedWeek].querySelector("[aria-pressed=true]")
      .focus({ preventScroll: true });
}
function soundtrack(mode) {
  const copy = ui();
  const album = ALBUMS.find((a) => a.id === mode.albumId);
  const music = $(".music");
  music.innerHTML = link(
    album.appleMusicUrl,
    copy.trainingSoundtrack(modeLabel(mode), album.title),
  );
  button(music, copy.trainingViewAlbum, () => {
    history.replaceState(
      {
        ...history.state,
        scroll: page.scrollTop,
        speech: !!page.querySelector(".speech"),
      },
      "",
    );
    history.pushState(
      { training: $("#title").textContent },
      "",
      hashUrl("#2/album-" + album.id),
    );
    paint();
  }).className = "album-link";
}
const schedule = createInitialFitnessGrid();
const rest = { id: "rest", label: "休息", short: "休" };
const exercises = [...FITNESS_MODES, rest];
function checked(day) {
  return (read("coast.practice." + day) ?? read("coast.demo." + day)) === "yes";
}
function practiceDay(initial, day) {
  const id = read("coast.practice.mode." + day);
  const mode =
    exercises.find((item) => item.id === id) || modes.get(initial) || rest;
  return { mode, done: mode !== rest && checked(day) };
}
function practice(day) {
  const copy = ui();
  const days = schedule.map(practiceDay);
  openPage(
    "training practice",
    copy.trainingStrip,
    `
 <div class="practice-head">
   <h1 id="title">${copy.trainingPracticeTab}</h1>
   <div class="filters"><button id="plans">${copy.trainingPlansTab}</button><button id="practice" aria-pressed="true">${copy.trainingPracticeTab}</button></div>
 </div>
 <small class="practice-summary" role="status"></small>
 <div class="grid" role="group" aria-label="${copy.trainingGridLabel}"></div>
 <h2 id="practice-day" aria-live="polite"></h2>
 <div class="filters exercises" role="group" aria-label="${copy.trainingExercisesLabel}"></div>
 <div class="bottom">
   <div class="turn"><button id="rhythm"></button><button class="stamp"></button></div>
   <div class="music"></div>
 </div>`,
  );
  $("#plans").onclick = () => {
    training();
    $(".filters button").focus();
  };
  $("#practice").focus();
  const grid = $(".grid");
  for (const name of copy.trainingDayHeaders) {
    const label = document.createElement("small");
    label.textContent = name;
    grid.append(label);
  }
  const cells = days.map((_, index) => button(grid, "", () => select(index)));
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  grid.onkeydown = (event) => {
    const step = offsets[event.key];
    if (!step) return;
    event.preventDefault();
    if (cells[day + step]) select(day + step);
    cells[day].focus();
  };
  const options = exercises.map((mode) => {
    const pick = button($(".exercises"), modeLabel(mode), () => {
      if (days[day].mode === mode) return;
      if (checked(day)) save("coast.practice." + day, "no");
      save("coast.practice.mode." + day, mode.id);
      days[day] = { mode, done: false };
      select(day);
    });
    if (mode !== rest) pick.prepend(itemIcon(equipment[mode.id]));
    return { mode, pick };
  });
  const controls = $(".turn");
  const toggle = $(".stamp");
  const rhythm = $("#rhythm");
  toggle.onclick = () => {
    const entry = days[day];
    entry.done = !entry.done;
    save("coast.practice." + day, entry.done ? "yes" : "no");
    select(day);
  };
  rhythm.onclick = () => {
    save(
      "coast.practice.rhythm",
      new Date().toDateString() + "/" + days[day].mode.id,
    );
    select(day);
  };

  function select(index) {
    day = index;
    history.replaceState({ day }, "");
    const { mode, done } = days[day];
    const count = days.filter((entry) => entry.done).length;
    const [date, id] = (read("coast.practice.rhythm") || "").split("/");
    const today = date === new Date().toDateString() && modes.get(id);
    $(".practice-summary").textContent = copy.trainingSummary(
      count,
      days.length,
      today ? modeLabel(today) : "",
    );
    cells.forEach((cell, n) => {
      const entry = days[n];
      cell.tabIndex = n === day ? 0 : -1;
      cell.dataset.done = entry.done ? "true" : "false";
      cell.textContent = (entry.done ? "✓ " : "") + modeShort(entry.mode);
      cell.setAttribute("aria-pressed", n === day);
      cell.setAttribute(
        "aria-label",
        copy.trainingCellLabel(Math.floor(n / 7) + 1, n % 7, modeLabel(entry.mode), entry.done),
      );
    });
    $("#practice-day").textContent = copy.trainingDayHeading(
      Math.floor(day / 7),
      day % 7,
      modeLabel(mode),
    );
    for (const option of options)
      option.pick.setAttribute("aria-pressed", option.mode === mode);
    if (mode === rest) {
      controls.remove();
      $(".music").textContent = copy.trainingRestHint;
      return;
    }
    if (!controls.isConnected) $(".bottom").prepend(controls);
    rhythm.textContent = today === mode ? copy.trainingRhythmSet : copy.trainingSetRhythm;
    rhythm.setAttribute("aria-pressed", today === mode);
    toggle.textContent = done ? copy.trainingUndoCheckIn : copy.trainingCheckIn;
    toggle.prepend(itemIcon(11));
    expression(done ? 15 : 14);
    toggle.setAttribute("aria-pressed", done);
    soundtrack(mode);
  }
  select(day);
}

let guideDismissed = read("coast.guide") === "seen";
function syncGuide() {
  const guide = $("#guide");
  if (!guide) return;
  const skyPanel = $("#sky-choice");
  guide.hidden =
    guideDismissed || room !== 0 || dialog.open || (skyPanel && !skyPanel.hidden);
}
$("#guide-dismiss").onclick = () => {
  guideDismissed = true;
  save("coast.guide", "seen");
  syncGuide();
  document.querySelector('nav [aria-pressed="true"]')?.focus({ preventScroll: true });
};

function syncChrome() {
  const copy = ui();
  document.title = copy.pageTitle;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", copy.pageDescription);
  $("nav").setAttribute("aria-label", copy.navLabel);
  document
    .querySelectorAll("nav button")
    .forEach((el, i) => (el.textContent = roomName(i)));
  frame.setAttribute("aria-label", copy.frameLabel);
  $("#interior").alt = copy.interiorAlt;
  $("#back").textContent = copy.back;
  $("#close").setAttribute("aria-label", copy.closeLabel);
  const langToggle = $("#lang-toggle");
  langToggle.textContent = copy.langToggle;
  langToggle.setAttribute("aria-label", copy.langToggleLabel);
  const classicHome = $("#classic-home");
  classicHome.textContent = copy.classicHome;
  classicHome.href = homeHref();
  classicHome.setAttribute("aria-label", copy.classicHomeLabel);
  $("#guide").setAttribute("aria-label", copy.guideLabel);
  $("#guide-text").textContent = copy.guideText;
  $("#guide-dismiss").setAttribute("aria-label", copy.guideDismiss);
  drawBoard();
  screenChanged();
}

$("#lang-toggle").onclick = () => {
  setLang(isEn() ? "zh" : "en", save);
};
onLangChange(() => {
  const keepLangFocus = document.activeElement === $("#lang-toggle");
  syncChrome();
  furnish();
  paint();
  if (keepLangFocus) $("#lang-toggle").focus({ preventScroll: true });
});

document.body.classList.toggle("reading-light", read("coast.lamp") === "true");
furnishSurfaces(world);
const scenery = installScenery(world, frame);
furnish();
const sky = installClimate(read, save, () => animate("light"));
const animate = animateStudio(
  world,
  hotspot,
  { viewport, showTip, alignTip },
  () => "#" + currentBook.spineColor.toString(16).padStart(6, "0"),
  () => (paused ? 0 : [0.46, 0.54, 0.36, 0.29, 0.24][ALBUMS.indexOf(record)]),
  () => record,
  sky,
);

const fullscreen = $("#fullscreen");
fullscreen.hidden = false;
function screenChanged() {
  const copy = ui();
  const active =
    !!document.fullscreenElement ||
    document.body.classList.contains("expanded");
  fullscreen.textContent = active ? copy.exitFullscreen : copy.fullscreen;
  fullscreen.setAttribute("aria-pressed", active);
  position();
}
document.addEventListener("fullscreenchange", screenChanged);
fullscreen.onclick = async () => {
  if (document.body.classList.contains("expanded")) {
    document.body.classList.remove("expanded");
  } else if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      document.body.classList.add("expanded");
    }
  }
  screenChanged();
};
installHarbor({ world, read, save });
installKeepsakes({ world, frame, read, save });
refreshEchoes = installEchoes({ world, read, save });
installSeasons({ world });

installVisit({
  world, frame, viewport, read, save, animate,
  setView(index, camera) {
    room = index;
    closeUp = false;
    shotView = camera;
    frame.classList.remove("near", "shelf");
    frame.classList.toggle("inside", room !== 0);
    world.dataset.room = room;
    scenery(room);
    position();
  },
  restore(route) {
    if (!route.modal) return paint();
    room = route.room;
    closeUp = route.near;
    shotView = null;
    frame.classList.toggle("near", closeUp);
    frame.classList.add("inside");
    world.dataset.room = room;
    scenery(room);
    position();
    route.modal.showModal();
    route.focus?.focus({ preventScroll: true });
  },
});
syncChrome();
paint();
new ResizeObserver(() => {
  position();
  animate("resize");
}).observe(frame);
