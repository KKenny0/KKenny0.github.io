import { palette, skyline } from "./horizon.js";
import { ending as storyEnding, endings } from "./harbor.js";

const bayer = [0, 2, 3, 1];
const width = 320;
const height = 180;
const sinX17 = Float32Array.from({ length: width }, (_, x) => Math.sin(x * 0.17) * 1.4);
const threshX = new Float32Array(width);

function drawPier(ctx) {
  ctx.fillStyle = "#583c37";
  for (let x = 142; x <= 169; x += 9) ctx.fillRect(x, 89, 2, 10);
  ctx.fillRect(140, 93, 33, 2);
  ctx.fillStyle = "#efbb7d";
  ctx.fillRect(140, 92, 33, 1);
  for (let x = 142; x <= 169; x += 9) ctx.fillRect(x, 89, 2, 1);
}

function drawRoute(ctx) {
  const ports = [[64, 115], [93, 91], [127, 100], [158, 82], [184, 78]];
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of ports) ctx.lineTo(x, y);
  ctx.strokeStyle = "#174468";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = "#ffe5a3";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const [x, y] of ports) {
    ctx.fillStyle = "#fff3c7";
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillStyle = "#bb4729";
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }
  ctx.restore();
}

function loadLayer(name) {
  const image = new Image();
  image.decoding = "async";
  image.src = new URL(name + ".png", import.meta.url);
  return image.decode().then(() => image);
}

export function coast(world, reduced, refresh) {
  const layer = document.createElement("canvas");
  layer.width = 550;
  layer.height = 430;
  layer.className = "coast";
  layer.setAttribute("aria-hidden", "true");
  const view = layer.getContext("2d");
  view.imageSmoothingEnabled = false;
  const tile = document.createElement("canvas");
  tile.width = width;
  tile.height = height;
  tile.id = "bay-view";
  document.querySelector("main").append(tile);
  const sea = tile.getContext("2d", { willReadFrequently: true });
  const output = sea.createImageData(width, height);
  const colors = new Uint32Array(output.data.buffer);
  let base, water, aperture, day, evening;
  let sunsetLoading = false;
  let sunsetFailed = false;
  let nextColors;
  let blendFrames = 0;
  let appearance;
  const mixed = new Uint8ClampedArray(width * height * 4);

  function ensureSunset() {
    if (evening || sunsetLoading || sunsetFailed) return;
    sunsetLoading = true;
    loadLayer("sunset")
      .then((sunset) => {
        sunsetLoading = false;
        const scratch = document.createElement("canvas");
        scratch.width = width;
        scratch.height = height;
        const sctx = scratch.getContext("2d", { willReadFrequently: true });
        sctx.drawImage(sunset, 0, 0);
        evening = sctx.getImageData(0, 0, width, height).data;
        appearance = "";
        refresh();
      })
      .catch(() => {
        sunsetLoading = false;
        sunsetFailed = true;
      });
  }

  Promise.all(["bay", "water", "aperture"].map(loadLayer))
    .then(([bay, field, mask]) => {
      sea.drawImage(field, 0, 0);
      water = sea.getImageData(0, 0, width, height).data;
      sea.drawImage(bay, 0, 0);
      day = sea.getImageData(0, 0, width, height).data;
      base = new Uint32Array(mixed.buffer);
      aperture = mask;
      world.append(layer);
      refresh();
    })
    .catch((error) => console.warn("海景载入失败", error));

  let lastTick = -1;
  let lastEnding;
  new MutationObserver(refresh).observe(world, {
    attributes: true,
    attributeFilter: ["data-ending"],
  });
  let offset = 0;
  let offscreenTicks = 0;
  function render(t, tick, sky, ending) {
    colors.set(base);
    const foamColor = base[55 * width + 82];
    for (let x = 153; x < width - 3; x++) {
      threshX[x] = 2 + Math.sin(x * 0.4 + tick * 0.19);
    }
    for (let y = 60; y < height; y++) {
      const shift = Math.round(
        1.5 * Math.sin(y * 1.7 + tick * 0.32) +
          Math.sin(y * 0.25 - tick * 0.21),
      );
      const rowOffset = y * width;
      const bayerRow = 2 * (y & 1);
      for (let x = 3; x < width - 3; x++) {
        const i = rowOffset + x;
        const wIdx = i << 2;
        if (!water[wIdx]) continue;
        const distance = (water[wIdx + 1] - 64) * 0.5;
        const sample = i + shift;
        if (distance > 2 && water[sample << 2]) colors[i] = base[sample];
        if (x < 153 || distance > 10) continue;
        const phase = (distance + sinX17[x] + tick * 0.29) % 9;
        if (phase > 0 && phase < 1.3 && bayer[(x & 1) + bayerRow] < threshX[x]) {
          colors[i] = foamColor;
        }
      }
    }
    sea.putImageData(output, 0, 0);
    skyline(sea, t, tick, offset, sky, ending);
    const twilight = sky.evening ? 1 : 0;
    const reflections = [
      `rgb(255 ${246 - 49 * twilight} ${207 - 48 * twilight})`,
      `rgb(${103 + 30 * twilight} ${185 - 38 * twilight} 213)`,
      `rgb(${90 + 12 * twilight} ${172 - 49 * twilight} 205)`,
    ];
    if (sky.night) {
      reflections[0] = "#d6e5fc";
      reflections[1] = "#538ac4";
      reflections[2] = "#306698";
    }
    sea.globalAlpha = sky.mist || sky.rain ? .36 : 1;
    for (let j = 0; j < 250; j++) {
      const y = 64 + ((j * 47) % 112);
      const x = j % 3 === 0 ? 36 + ((j * 23) % 28) : (j * 73) % 288;
      const phase = (tick + j * 19) % 27;
      const radius = Math.min(phase, 12 - phase);
      if (radius <= 0 || !water[(y * width + x) << 2] || (x >= 149 && y < 110))
        continue;
      const sun = Math.abs(x - 49) < 5 + (y - 60) * 0.12;
      sea.fillStyle = reflections[sun ? 0 : 1 + (j % 2)];
      const start = x + Math.floor(phase / 4);
      const length = Math.ceil(radius * (0.35 + (y - 60) / 230));
      let run = 0;
      const rowOffset = y * width;
      while (run < length && water[(rowOffset + start + run) << 2]) run++;
      if (run) sea.fillRect(start, y, run, 1);
    }
    if (sky.rain) {
      sea.fillStyle = "#e2f4ff";
      for (let i = 0; i < 74; i++) {
        const age = (tick + i * 11) % 9;
        const x = (i * 43 + (tick - age) * 7) % 304;
        const y = 63 + (i * 59 + tick - age) % 110;
        if (water[(y * width + x) * 4]) {
          const spread = Math.round(age / 3);
          sea.fillRect(x - spread, y, 1, 1);
          sea.fillRect(x + spread, y, 1, 1);
        }
      }
    }
    const docked = ending === endings.dock;
    const charted = ending === endings.chart;
    if (docked) drawPier(sea);
    if (charted) drawRoute(sea);
    const anchored = docked || charted;
    const x = docked ? 139 : charted ? 64 : 64 + Math.round(29 * Math.sin(tick / 151));
    const y = (docked ? 96 : 115) + Math.round(Math.sin(tick * .22) * sky.wind);
    const direction = Math.sign(Math.cos(tick / 151));
    sea.fillStyle = `rgb(162 ${219 - twilight * 61} 223)`;
    for (let i = 0; !anchored && i < 5; i++) {
      const age = (tick + i * 5) % 25;
      const trail = 64 + Math.round(29 * Math.sin((tick - age) / 151)) - direction * (4 + i * 3);
      sea.globalAlpha = (1 - age / 25) * (sky.mist ? .32 : .7);
      sea.fillRect(trail - 3, 116 - Math.floor(i / 2), 3 + i, 1);
      sea.fillRect(trail, 118 + Math.floor(i / 2), 4 + i, 1);
    }
    sea.globalAlpha = sky.mist ? .5 : 1;
    sea.fillRect(x - 9, y + 2, 15, 1);
    sea.fillStyle = docked ? "#fff3d7" : "#663d33";
    sea.fillRect(x - 6, y, 12, 2);
    sea.fillStyle = sky.night ? "#b2c3e0" : "#fff6df";
    for (let row = 0; row < 13; row++) {
      const size = Math.floor(row * 0.4);
      sea.fillRect(x - size, y - 14 + row, size + 1, 1);
      if (row >= 4)
        sea.fillRect(x + 2, y - 14 + row, Math.floor((row - 3) * 0.43), 1);
    }
    sea.fillStyle = "#abd5dd";
    sea.fillRect(x - 4, y + 4, 6, 1);
    sea.fillRect(x - 1 + Math.round(Math.sin(tick * 0.5)), y + 6, 3, 1);
    if (ending === endings.reply) {
      const pulse = tick % 54;
      const bright = reduced.matches || (pulse < 24 && pulse % 8 < 4);
      sea.globalAlpha = bright ? .78 : .35;
      sea.fillStyle = "#ffac32";
      sea.fillRect(x - 4, y - 19, 9, 9);
      sea.fillRect(x - 3, y + 4, 7, 1);
      sea.fillRect(x - 2, y + 7, 4, 1);
      sea.globalAlpha = 1;
      sea.fillStyle = "#fffbc2";
      sea.fillRect(x - 1, y - 16, 3, 3);
      if (bright) {
        sea.fillRect(x - 6, y - 15, 13, 1);
        sea.fillRect(x, y - 21, 1, 13);
      }
    } else if (ending === endings.beacon) {
      sea.fillStyle = "#fc9e3c";
      sea.fillRect(x - 2, y - 17, 5, 5);
      sea.fillStyle = "#fffac1";
      sea.fillRect(x - 1, y - 16, 3, 3);
      sea.fillRect(x - 2, y + 5, 4, 1);
    } else if (sky.evening) {
      sea.fillStyle = "#ffcd66";
      sea.fillRect(x, y - 15, 1, 2);
      sea.fillRect(x + 2, y + 4, 2, 1);
    }
    sea.globalAlpha = 1;
  }

  return function draw(t, sky) {
    if (!aperture) return;
    const mode = document.body.dataset.visit;
    const ending = mode === "film" || mode === "sunset" ? null : storyEnding;
    if (sky.period === "dusk") ensureSunset();
    const room = Number(world.dataset.room) || 0;
    const tick = Math.floor((t * 7) / 10);
    const advance = tick !== lastTick;
    if (room >= 2) {
      if (advance) offscreenTicks++;
      if (offscreenTicks > 9) return;
    } else {
      offscreenTicks = 0;
    }
    const target = [0, 12, -12, 8, -8][room] || 0;
    const next = reduced.matches
      ? 0
      : offset +
        Math.sign(target - offset) *
          Math.min(advance ? 3 : 0, Math.abs(target - offset));
    const key = sky.period + "-" + sky.weather + (evening ? "-s" : "");
    if (key !== appearance) {
      nextColors = palette(day, evening, sky, width);
      blendFrames = !appearance || reduced.matches || world.parentElement.classList.contains("shelf") ? 1 : 10;
      appearance = key;
    }
    if (!advance && next === offset && !blendFrames && lastEnding === ending) return;
    if (blendFrames) {
      if (blendFrames === 1 || reduced.matches) {
        mixed.set(nextColors);
        blendFrames = 0;
      } else {
        for (let i = 0; i < mixed.length; i++) mixed[i] += (nextColors[i] - mixed[i]) / blendFrames;
        blendFrames--;
      }
    }
    offset = next;
    render(t, tick, sky, ending);
    lastEnding = ending;
    lastTick = tick;
    view.clearRect(0, 0, 550, 430);
    const left = -28 + offset;
    view.drawImage(tile, 0, 0, width, 1, left, 0, 640, 19);
    view.drawImage(tile, 0, 0, width, 130, left, 19, 640, 260);
    view.drawImage(tile, 0, 130, width, 50, left, 279, 640, 151);
    view.globalCompositeOperation = "destination-in";
    view.drawImage(aperture, 0, 0);
    view.globalCompositeOperation = "source-over";
  };
}
