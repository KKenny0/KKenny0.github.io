import { CLIMATE_TEXT, getLang, isEn } from "./i18n.js";

const formats = {
  landscape: [3072, 2048],
  portrait: [2048, 3072],
  square: [2560, 2560],
};

const layerSelector = [
  "picture > #interior", "img.finish", "img.room-detail", "canvas.surfaces",
  "#monitor", ".daylight", ".twilight", ".atmosphere", ".shelf-lights",
  ".lamps", "button.cover", "canvas.calendar-board", "canvas.coast", "canvas.motion",
].map(selector => ":scope > " + selector).join(",");

const properties = [
  "width", "height", "box-sizing", "top", "left", "z-index", "overflow",
  "transform", "transform-origin", "clip-path", "mask-image", "mix-blend-mode",
  "opacity", "filter", "background-color", "background-size", "background-image",
  "border-top", "border-left", "border-right", "border-bottom", "box-shadow",
  "object-fit", "image-rendering", "color", "font-size", "font-family", "font-weight",
  "line-height", "letter-spacing", "writing-mode", "text-orientation", "white-space",
];

function pixels(source) {
  if (source instanceof HTMLCanvasElement) return source.toDataURL();
  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  canvas.getContext("2d").drawImage(source, 0, 0);
  return canvas.toDataURL();
}

async function loadPixels(url) {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return pixels(image);
  } catch {
    return null;
  }
}

// Freeze moving layers before waiting for any cover images.
async function snapshot(world, crop) {
  const scene = document.createElement("div");
  scene.style.cssText = "position:relative;width:100%;height:100%;isolation:isolate";
  const pending = [];

  function copy(parent, source, pseudo = null) {
    const style = getComputedStyle(source, pseudo);
    if (pseudo && style.content !== '""') return;
    if (style.display === "none" || style.visibility === "hidden" || !Number(style.opacity)) return;
    if (source instanceof HTMLImageElement && !source.naturalWidth) return;
    const bitmap = source.matches("img,canvas");
    const target = document.createElement(bitmap ? "img" : "div");
    for (const name of properties) target.style.setProperty(name, style.getPropertyValue(name));
    target.style.position = "absolute";
    if (style.left === "auto") target.style.left = "0";
    if (style.top === "auto") target.style.top = "0";
    parent.append(target);
    if (source.id === "interior" && source.naturalWidth < world.offsetWidth) {
      pending.push(loadPixels(source.src).then(data => {
        target.src = data || pixels(source);
      }));
    } else if (bitmap) {
      target.src = pixels(source);
    }
    if (pseudo || bitmap) return;

    const cover = style.backgroundImage.match(/^url\("(.+)"\)$/);
    if (cover) {
      target.style.backgroundImage = "none";
      pending.push(loadPixels(cover[1]).then(data => {
        if (data) target.style.backgroundImage = 'url("' + data + '")';
      }));
    }
    if (source.matches(".spine")) {
      target.style.display = "grid";
      target.style.placeItems = "center";
      target.textContent = source.firstChild?.nodeValue || "";
    }
    if (!source.matches(".cover")) copy(target, source, "::before");
    for (const child of source.querySelectorAll(":scope > img.illustration, :scope > canvas.loaded")) {
      copy(target, child);
    }
    copy(target, source, "::after");
  }

  copy(scene, world, "::before");
  for (const layer of world.querySelectorAll(layerSelector)) copy(scene, layer);
  copy(scene, world, "::after");
  await Promise.all(pending);
  const html = new XMLSerializer().serializeToString(scene);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${crop.width}" height="${crop.height}"
    viewBox="${crop.x} ${crop.y} ${crop.width / crop.scale} ${crop.height / crop.scale}">
    <foreignObject width="${world.offsetWidth}" height="${world.offsetHeight}">${html}</foreignObject></svg>`;
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await image.decode();
  return image;
}

function printPhoto(image, caption) {
  const canvas = document.createElement("canvas");
  const margin = caption ? 72 : 0;
  canvas.width = image.width + margin * 2;
  canvas.height = image.height + margin * 4;
  const context = canvas.getContext("2d");
  if (caption) {
    context.fillStyle = "#fff5dd";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#19454b";
    context.textBaseline = "middle";
    const baseline = canvas.height - margin * 1.5;
    context.font = "bold 66px Georgia, serif";
    context.fillText(caption.title, margin, baseline);
    context.textAlign = "right";
    context.font = "48px system-ui";
    context.fillText(caption.stamp, canvas.width - margin, baseline);
  }
  context.drawImage(image, margin, margin);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG")), "image/png");
  });
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function startPhoto({ world, frame, viewport, onExit }) {
  const en = isEn();
  const controller = new AbortController();
  const { signal } = controller;
  const main = frame.closest("main");
  const room = world.dataset.room;
  const shelf = frame.classList.contains("shelf");
  const inert = world.inert;
  const camera = {
    x: (viewport.left + viewport.right) / 2,
    y: (viewport.top + viewport.bottom) / 2,
    zoom: clamp(world.offsetWidth / (viewport.right - viewport.left), 1, 4),
    format: "landscape",
  };
  if (!Number.isFinite(camera.x + camera.y + camera.zoom) || !Number(room)) {
    Object.assign(camera, { x: world.offsetWidth / 2, y: world.offsetHeight / 2, zoom: 1 });
  }
  document.body.dataset.visit = "photo";
  document.body.classList.add("photographing");
  world.inert = true;
  world.classList.add("coast-photo-scene");
  frame.classList.remove("shelf");
  world.dataset.room = "0";

  const finder = document.createElement("div");
  finder.className = "coast-photo-finder";
  finder.tabIndex = 0;
  finder.setAttribute("aria-label", en ? "Viewfinder" : "取景框");
  finder.setAttribute("aria-describedby", "coast-photo-help");
  frame.append(finder);
  const bar = document.createElement("div");
  bar.className = "coast-photo-bar";
  bar.innerHTML = `
    <button type="button" data-exit>${en ? "Exit" : "退出"}</button>
    <div role="group" aria-label="${en ? "Format" : "画幅"}">
      <button type="button" data-format="landscape">${en ? "Landscape" : "横幅"}</button>
      <button type="button" data-format="portrait">${en ? "Portrait" : "竖幅"}</button>
      <button type="button" data-format="square">${en ? "Square" : "方形"}</button>
    </div>
    <label>${en ? "Zoom" : "缩放"} <input type="range" min="1" max="4" step="0.01"></label>
    <label><input type="checkbox"> ${en ? "Postcard" : "海岸明信片"}</label>
    <button type="button" data-shutter>${en ? "Save PNG" : "拍摄并下载 PNG"}</button>
    <span id="coast-photo-help" role="status"></span>`;
  main.append(bar);
  const zoom = bar.querySelector("input[type=range]");
  const postcard = bar.querySelector("input[type=checkbox]");
  const shutter = bar.querySelector("[data-shutter]");
  const status = bar.querySelector("[role=status]");
  const help = en ? "Drag or use arrow keys to pan · + / − zoom · Esc exits" : "拖动或方向键平移 · + / − 缩放 · Esc 退出";
  status.textContent = help;
  let scale, crop;

  function render() {
    const [width, height] = formats[camera.format];
    const fit = Math.max(width / world.offsetWidth, height / world.offsetHeight) * camera.zoom;
    const halfWidth = width / fit / 2;
    const halfHeight = height / fit / 2;
    camera.x = clamp(camera.x, halfWidth, world.offsetWidth - halfWidth);
    camera.y = clamp(camera.y, halfHeight, world.offsetHeight - halfHeight);
    crop = { width, height, scale: fit, x: camera.x - halfWidth, y: camera.y - halfHeight };
    const ratio = Math.min(frame.clientWidth / width, frame.clientHeight / height);
    scale = fit * ratio;
    finder.style.width = width * ratio + "px";
    finder.style.height = height * ratio + "px";
    const left = frame.clientWidth / 2 - camera.x * scale;
    const top = frame.clientHeight / 2 - camera.y * scale;
    world.style.setProperty("--coast-photo-transform", `translate(${left}px,${top}px) scale(${scale})`);
    zoom.value = camera.zoom;
    for (const button of bar.querySelectorAll("[data-format]")) {
      button.setAttribute("aria-pressed", button.dataset.format === camera.format);
    }
  }

  async function capture() {
    if (shutter.disabled) return;
    if (!world.querySelector("#interior").naturalWidth) {
      status.textContent = en ? "Waiting for the studio to load" : "工作室载入中，请稍后再拍";
      return;
    }
    shutter.disabled = true;
    status.textContent = en ? "Preparing PNG…" : "正在生成 PNG…";
    const date = new Date();
    const period = CLIMATE_TEXT[getLang()].daylight[document.body.dataset.period];
    const caption = postcard.checked && {
      title: en ? "Coastal Studio" : "海岸工作室",
      stamp: date.toLocaleDateString(en ? "en-US" : "zh-CN", { dateStyle: "long" }) + " · " + period,
    };
    try {
      const image = await snapshot(world, crop);
      if (signal.aborted) return;
      const blob = await printPhoto(image, caption);
      if (signal.aborted) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `coast-${caption ? "postcard" : "photo"}-${date.getTime()}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      status.textContent = help;
    } catch {
      status.textContent = en ? "Could not save PNG. Try again." : "PNG 导出失败，请重试";
    } finally {
      shutter.disabled = false;
    }
  }

  const pointers = new Map();
  function gesture() {
    const [a, b = a] = pointers.values();
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
  }
  function move(from, to, factor) {
    const box = frame.getBoundingClientRect();
    const next = clamp(camera.zoom * factor, 1, 4);
    const nextScale = scale * next / camera.zoom;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    camera.x += (from.x - cx) / scale - (to.x - cx) / nextScale;
    camera.y += (from.y - cy) / scale - (to.y - cy) / nextScale;
    camera.zoom = next;
    render();
  }
  finder.onpointerdown = event => {
    if (event.button || pointers.size >= 2) return;
    finder.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
  };
  finder.onpointermove = event => {
    if (!pointers.has(event.pointerId)) return;
    const from = gesture();
    pointers.set(event.pointerId, event);
    const to = gesture();
    move(from, to, from.distance ? to.distance / from.distance : 1);
  };
  finder.onlostpointercapture = event => pointers.delete(event.pointerId);
  finder.onwheel = event => {
    event.preventDefault();
    move(event, event, Math.exp(-event.deltaY / 500));
  };
  zoom.oninput = () => {
    camera.zoom = zoom.valueAsNumber;
    render();
  };
  for (const button of bar.querySelectorAll("[data-format]")) {
    button.onclick = () => {
      camera.format = button.dataset.format;
      render();
    };
  }

  const observer = new ResizeObserver(render);
  observer.observe(frame);
  function cleanup() {
    if (signal.aborted) return;
    controller.abort();
    observer.disconnect();
    finder.remove();
    bar.remove();
    world.classList.remove("coast-photo-scene");
    world.style.removeProperty("--coast-photo-transform");
    world.inert = inert;
    frame.classList.toggle("shelf", shelf);
    if (room === undefined) delete world.dataset.room;
    else world.dataset.room = room;
  }
  function exit() {
    cleanup();
    onExit();
  }
  bar.querySelector("[data-exit]").onclick = exit;
  shutter.onclick = capture;
  window.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Escape") {
      event.stopImmediatePropagation();
      event.preventDefault();
      exit();
      return;
    }
    if (event.target === zoom) return;
    const step = (event.shiftKey ? 80 : 24) / scale;
    switch (event.key) {
      case "ArrowLeft": camera.x -= step; break;
      case "ArrowRight": camera.x += step; break;
      case "ArrowUp": camera.y -= step; break;
      case "ArrowDown": camera.y += step; break;
      case "+":
      case "=": camera.zoom = Math.min(4, camera.zoom + 0.1); break;
      case "-": camera.zoom = Math.max(1, camera.zoom - 0.1); break;
      case "Enter":
      case " ":
        if (event.target !== finder) return;
        capture();
        break;
      default: return;
    }
    event.preventDefault();
    render();
  }, { capture: true, signal });
  render();
  finder.focus({ preventScroll: true });
  return cleanup;
}
