import { isEn, ui } from "./i18n.js";

const rooms = [
  null,
  ["library", 144, 0],
  ["listening", 768, 0],
  ["desk", 100, 400],
  ["training", 768, 320],
];

export function installScenery(world, frame) {
  const interior = world.querySelector("#interior");
  const surface = world.querySelector(".surfaces");
  const status = frame.querySelector(".load-state");
  const cache = new Map();
  const removeTimers = new WeakMap();
  let current = 0;
  let pending;
  let active;
  let loading = true;
  let fellBack = false;
  let statusTimer;

  function indicate() {
    const busy = loading || !!pending;
    frame.setAttribute("aria-busy", busy);
    clearTimeout(statusTimer);
    statusTimer = undefined;
    if (!busy) {
      status.hidden = true;
      return;
    }
    const label = isEn()
      ? (loading ? "Loading studio" : "Loading room")
      : (loading ? "载入工作室" : "载入近景");
    if (!status.hidden) {
      status.textContent = label;
      return;
    }
    statusTimer = setTimeout(() => {
      statusTimer = undefined;
      if (loading || pending) {
        status.textContent = label;
        status.hidden = false;
      }
    }, 250);
  }
  function ready() {
    loading = false;
    indicate();
  }
  function fallback() {
    if (fellBack) {
      ready();
      return;
    }
    fellBack = true;
    interior.onerror = ready;
    interior.parentElement.querySelector("source")?.remove();
    interior.src = new URL("interior.png", import.meta.url).href;
    const finish = new Image(1536, 1024);
    finish.alt = "";
    finish.className = "finish";
    finish.decoding = "async";
    finish.onerror = () => finish.remove();
    finish.src = new URL("finish.webp", import.meta.url).href;
    interior.parentElement.after(finish);
  }
  interior.onload = ready;
  interior.onerror = fallback;
  if (interior.complete) {
    if (interior.naturalWidth) ready();
    else fallback();
  }
  indicate();

  function cancelPending() {
    if (!pending) return;
    const stale = pending;
    pending = null;
    if (!stale.complete) stale.removeAttribute("src");
  }
  function removeDetail() {
    if (!active) return;
    const previous = active;
    active = null;
    previous.classList.remove("visible");
    const timer = setTimeout(() => {
      removeTimers.delete(previous);
      if (active !== previous) previous.remove();
    }, 330);
    removeTimers.set(previous, timer);
  }
  function showDetail(image) {
    const timer = removeTimers.get(image);
    if (timer) {
      clearTimeout(timer);
      removeTimers.delete(image);
    }
    active = image;
    if (!image.isConnected) surface.before(image);
    indicate();
    requestAnimationFrame(() => {
      if (active === image) image.classList.add("visible");
    });
  }
  return function select(room) {
    if (current === room && (pending || active || room === 0)) return;
    current = room;
    cancelPending();
    removeDetail();
    if (!room) {
      indicate();
      return;
    }
    const cached = cache.get(room);
    if (cached && cached.complete && cached.naturalWidth) {
      showDetail(cached);
      return;
    }
    const [name, x, y] = rooms[room];
    const image = new Image(768, 576);
    pending = image;
    indicate();
    image.className = "room-detail";
    image.alt = "";
    image.decoding = "async";
    image.style.left = x + "px";
    image.style.top = y + "px";
    image.src = new URL("art/rooms/" + name + ".webp", import.meta.url).href;
    image.decode().then(() => {
      if (image !== pending) return;
      pending = null;
      cache.set(room, image);
      showDetail(image);
    }).catch(() => {
      if (pending !== image) return;
      pending = null;
      indicate();
    });
  };
}

export function itemIcon(index, label = "") {
  const tile = document.createElement("i");
  tile.className = "item-sprite";
  tile.style.backgroundPosition = (index % 4) * 100 / 3 + "% " + Math.floor(index / 4) * 100 / 3 + "%";
  if (label) {
    tile.setAttribute("role", "img");
    tile.setAttribute("aria-label", label);
  } else tile.setAttribute("aria-hidden", "true");
  return tile;
}

export function face(index) {
  const image = itemIcon(index);
  image.className = "portrait";
  return image;
}

export function illustration(key, alt) {
  const image = new Image(352, 176);
  image.className = "illustration";
  image.decoding = "async";
  image.alt = alt;
  image.src = new URL("art/" + key + ".webp", import.meta.url).href;
  image.onerror = () => image.remove();
  return image;
}

export function selectMonitor(key, title) {
  const screen = document.querySelector("#monitor");
  screen.setAttribute("aria-label", ui().monitorPrefix + title);
  if (screen.dataset.art === key) return;
  screen.dataset.art = key;
  const image = illustration(key, "");
  image.onload = () => {
    if (screen.dataset.art === key) screen.replaceChildren(image);
  };
}

let activeTransfer;

export function clearTransfers() {
  if (!activeTransfer) return;
  const current = activeTransfer;
  activeTransfer = null;
  current.motion.cancel();
  current.node?.remove();
}

function visibleRect(element, container) {
  if (!element?.isConnected) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;
  const bounds = container?.getBoundingClientRect();
  const left = Math.max(rect.left, bounds?.left ?? 0, 0);
  const top = Math.max(rect.top, bounds?.top ?? 0, 0);
  const right = Math.min(rect.right, bounds?.right ?? innerWidth, innerWidth);
  const bottom = Math.min(rect.bottom, bounds?.bottom ?? innerHeight, innerHeight);
  if (right - left < rect.width * 0.25 || bottom - top < rect.height * 0.25) return null;
  return rect;
}

function cloneVisual(element) {
  if (element instanceof HTMLCanvasElement) {
    const copy = document.createElement("canvas");
    copy.width = element.width;
    copy.height = element.height;
    copy.className = element.className;
    copy.getContext("2d").drawImage(element, 0, 0);
    return copy;
  }
  const copy = element.cloneNode(false);
  copy.removeAttribute("id");
  return copy;
}

function captureVisual(element) {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const matrix = new DOMMatrix(style.transform === "none" ? undefined : style.transform);
  // 外框已定位到屏幕上的实际中心，子元素只保留旋转和缩放。
  matrix.e = 0;
  matrix.f = 0;
  const appearance = {
    width: style.width,
    height: style.height,
    border: style.border,
    boxShadow: style.boxShadow,
    objectFit: style.objectFit,
    transform: matrix.toString(),
  };
  return { rect, appearance, opacity: style.opacity };
}

export function transfer(source, destination, reverse, bounds = {}) {
  const snapshot = reverse && destination?.isConnected ? captureVisual(destination) : null;
  clearTransfers();
  if (
    !source ||
    !destination ||
    source.disabled ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return false;
  if (destination instanceof HTMLImageElement && (!destination.complete || !destination.naturalWidth))
    return false;
  if (destination instanceof HTMLCanvasElement && (!destination.width || !destination.height))
    return false;
  const from = visibleRect(source, bounds.source);
  const settled = visibleRect(destination, bounds.destination);
  if (!from || !settled) return false;
  const to = snapshot?.rect ?? settled;
  const x = from.left - to.left + (from.width - to.width) / 2;
  const y = from.top - to.top + (from.height - to.height) / 2;
  const ratio = Math.min(1, from.width / to.width, from.height / to.height);
  if (!reverse) {
    const resting = getComputedStyle(destination).transform;
    const base = resting === "none" ? "" : " " + resting;
    const motion = destination.animate(
      [
        {
          transform: "translate(" + x + "px," + y + "px) scale(" + ratio + ") rotate(-5deg)" + base,
          opacity: 0.5,
        },
        { transform: resting === "none" ? "none" : resting, opacity: 1 },
      ],
      { duration: 320, easing: "cubic-bezier(.16,.8,.25,1)" },
    );
    const entry = { motion };
    activeTransfer = entry;
    motion.onfinish = motion.oncancel = () => {
      if (activeTransfer === entry) activeTransfer = null;
    };
    return true;
  }
  const copy = document.createElement("div");
  copy.className = "put-away";
  copy.style.cssText =
    "left:" + to.left + "px;top:" + to.top + "px;width:" + to.width + "px;height:" + to.height + "px";
  const visual = cloneVisual(destination);
  Object.assign(visual.style, snapshot.appearance);
  copy.append(visual);
  copy.ariaHidden = "true";
  document.body.append(copy);
  const motion = copy.animate(
    [
      { transform: "translate(0, 0) scale(1) rotate(0)", opacity: snapshot.opacity },
      { transform: "translate(" + x + "px," + y + "px) scale(" + ratio + ") rotate(-5deg)", opacity: 0.5 },
    ],
    { duration: 250, easing: "cubic-bezier(.48,0,.8,.55)" },
  );
  const entry = { motion, node: copy };
  activeTransfer = entry;
  motion.onfinish = motion.oncancel = () => {
    if (activeTransfer === entry) activeTransfer = null;
    copy.remove();
  };
  return true;
}
