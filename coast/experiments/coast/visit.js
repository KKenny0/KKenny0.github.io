import { isEn, onLangChange } from "./i18n.js";
import { installAmbience } from "./ambience.js";
import { openBackstage } from "./backstage.js";
import { startPhoto } from "./photo.js";

const modes = [
  ["read", 1, "陪我阅读", "Read"],
  ["work", 3, "陪我工作", "Work"],
  ["listen", 2, "听唱片", "Vinyl"],
  ["sea", 0, "看海", "Sea"],
  ["sunset", 0, "看日落", "Sunset"],
];

const shots = [
  ["白帆驶过海岬", "A sail crosses the bay", null],
  ["他抬头望向海面", "He looks out to sea", [515, 275, 438]],
  ["夹好书签，合上书", "He marks the page and closes the book", [535, 310, 210]],
];

export function installVisit({ world, frame, viewport, read, save, setView, restore, animate }) {
  const trigger = document.querySelector("#visit-trigger");
  const menu = document.querySelector("#visit-options");
  const timer = menu.querySelector("select");
  const close = document.querySelector("#leave-view");
  const status = document.querySelector("#visit-status");
  const bar = close.parentElement;
  const sound = menu.querySelector("#ambience");
  const main = document.querySelector("main");
  let session = null;

  function translate() {
    for (const node of main.querySelectorAll("[data-visit-en]"))
      node.textContent = isEn() ? node.dataset.visitEn : node.dataset.visitZh;
    for (const [id, , zh, en] of modes)
      menu.querySelector('[data-stay="' + id + '"]').textContent = isEn() ? en : zh;
  }

  function toggle(show) {
    menu.hidden = !show;
    trigger.setAttribute("aria-expanded", String(show));
    if (show) menu.querySelector("button").focus({ preventScroll: true });
  }

  function leave(restoreRoute = true) {
    if (!session) return;
    const previous = session;
    session = null;
    clearInterval(previous.interval);
    previous.cleanup?.();
    delete world.dataset.shot;
    delete document.body.dataset.visit;
    document.body.classList.remove("photographing", "ocean-view");
    if (previous.kind === "sunset") window.dispatchEvent(new Event("coast:clock"));
    bar.hidden = true;
    frame.inert = false;
    status.textContent = "";
    if (restoreRoute) {
      restore(previous.route);
      if (!document.querySelector("dialog[open]")) trigger.focus({ preventScroll: true });
    }
  }

  function begin(kind) {
    toggle(false);
    const route = {
      modal: document.querySelector("dialog[open]"),
      focus: document.activeElement,
      room: Number(world.dataset.room),
      near: frame.classList.contains("near"),
    };
    session = { kind, route, started: performance.now() };
    if (kind === "photo") {
      session.cleanup = startPhoto({ world, frame, viewport, onExit: () => leave() });
      return;
    }
    document.body.dataset.visit = kind;
    frame.inert = true;
    document.querySelector("#tip").hidden = true;
    route.modal?.close();
    bar.hidden = false;
    close.focus({ preventScroll: true });
  }

  function stay([id, index, zh, en]) {
    begin(id);
    document.body.classList.toggle("ocean-view", id === "sea" || id === "sunset");
    if (id === "sunset") window.dispatchEvent(new Event("coast:clock"));
    setView(index, null);
    const minutes = Number(timer.value);
    const end = Date.now() + minutes * 60000;
    const name = isEn() ? en : zh;
    function update() {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (minutes && left <= 0) return leave();
      const time = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      status.textContent = minutes ? name + " · " + time : name;
    }

    update();
    session.interval = setInterval(update, 1000);
  }

  function play() {
    if (session) return;
    begin("film");
    let current = -1;
    function advance() {
      const seconds = (performance.now() - session.started) / 1000;
      const index = Math.floor(seconds / 3);
      if (index >= shots.length) return leave();
      if (current === index) return;
      current = index;
      world.dataset.shot = String(index);
      const [zh, en, camera] = shots[index];
      status.textContent = isEn() ? en : zh;
      document.body.classList.toggle("ocean-view", index === 0);
      setView(1, camera);
      animate("film");
    }
    advance();
    session.interval = setInterval(advance, 80);
  }

  for (const mode of modes) {
    const button = document.createElement("button");
    button.dataset.stay = mode[0];
    button.onclick = () => stay(mode);
    menu.querySelector(".stay-options").append(button);
  }
  installAmbience({ button: sound, read, save, world });
  translate();
  onLangChange(translate);
  trigger.onclick = () => toggle(menu.hidden);
  menu.querySelector("#take-photo").onclick = () => begin("photo");
  menu.querySelector("#backstage").onclick = () => {
    toggle(false);
    trigger.focus();
    openBackstage();
  };
  document.addEventListener("pointerdown", event => {
    if (!menu.hidden && !event.target.closest(".visit-tools")) toggle(false);
  });
  document.addEventListener("focusin", event => {
    if (!menu.hidden && !event.target.closest(".visit-tools")) toggle(false);
  });
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (!menu.hidden) {
      toggle(false);
      trigger.focus();
    } else if (session && session.kind !== "photo") {
      leave();
    } else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  close.onclick = () => leave();
  window.addEventListener("coast:film", play);
  window.addEventListener("coast:bay", () => {
    if (!session) stay(modes.find(([id]) => id === "sea"));
  });
  window.addEventListener("hashchange", () => leave(false), true);
}
