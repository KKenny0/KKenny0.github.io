import { readingRoutine } from "./reader.js";
import { listeningRoutine } from "./listener.js";
import { trainingRoutine } from "./athlete.js";
import { deskWorker } from "./worker.js";
import { performanceSprites } from "./performance.js";

const poses = {
  reading: {
    left: [0, 313, 626, 939],
    top: 0,
    width: 313,
    height: 318,
    scale: 0.44,
  },
  listening: { left: [0, 627], top: 320, width: 313, height: 300, scale: 0.42 },
  working: {
    left: [0, 317, 635, 947],
    top: 623,
    width: 307,
    height: 307,
    scale: 0.37,
  },
  training: {
    left: [0, 313, 627, 941],
    top: 938,
    width: 313,
    height: 316,
    scale: 0.59,
  },
};

const cell = 192;
const padding = 3;

function frames(atlas, row, start) {
  return row.left.map((left, index) => {
    const tile = document.createElement("canvas");
    tile.width = Math.round(row.width * row.scale);
    tile.height = Math.round(row.height * row.scale);
    if (start !== undefined) {
      const layer = tile.getContext("2d");
      const slot = start + index;
      const x = (slot % 2) * cell + padding;
      const y = Math.floor(slot / 2) * cell + padding;
      layer.drawImage(atlas, -x, -y);
      return tile;
    }
    const layer = tile.getContext("2d", { willReadFrequently: true });
    layer.imageSmoothingQuality = "high";
    layer.drawImage(
      atlas,
      left,
      row.top,
      row.width,
      row.height,
      0,
      0,
      tile.width,
      tile.height,
    );
    const pixels = layer.getImageData(0, 0, tile.width, tile.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i + 3] = pixels.data[i + 3] > 120 ? 255 : 0;
      for (let channel = i; channel < i + 3; channel++)
        pixels.data[channel] = Math.round(pixels.data[channel] / 8) * 8;
    }
    layer.putImageData(pixels, 0, 0);
    return tile;
  });
}

export function packFigures(source) {
  const sheet = document.createElement("canvas");
  const rows = Object.values(poses);
  const count = rows.reduce((total, row) => total + row.left.length, 0);
  sheet.width = 2 * cell;
  sheet.height = Math.ceil(count / 2) * cell;
  const ctx = sheet.getContext("2d");
  let index = 0;
  for (const row of rows) {
    for (const tile of frames(source, row)) {
      ctx.drawImage(tile, (index % 2) * cell + padding, Math.floor(index / 2) * cell + padding);
      index++;
    }
  }
  return sheet;
}

export function routines(ctx, parts, refresh) {
  function prop(name) {
    const image = new Image();
    image.decoding = "async";
    image.onload = refresh;
    image.onerror = () => {};
    image.src = new URL(name + ".png", import.meta.url);
    return image;
  }
  const keys = prop("keys");
  const flask = prop("flask");
  const changeRecord = performanceSprites(ctx, parts, refresh);
  let read, listen, work, train;
  const atlas = new Image();
  atlas.decoding = "async";
  function load(sheet) {
    const tiles = {};
    let start = 0;
    for (const [name, row] of Object.entries(poses)) {
      tiles[name] = frames(sheet, row, start);
      start += row.left.length;
    }
    read = readingRoutine(ctx, parts, tiles.reading);
    listen = listeningRoutine(
      ctx,
      parts,
      tiles.listening,
      changeRecord,
    );
    work = deskWorker(ctx, parts, tiles.working, keys);
    train = trainingRoutine(ctx, parts, tiles.training, flask);
    refresh();
  }
  atlas.onload = () => load(atlas);
  atlas.onerror = () => {
    atlas.onerror = () => {};
    atlas.onload = () => load(packFigures(atlas));
    atlas.src = new URL("people.png", import.meta.url);
  };
  atlas.src = new URL("art/characters/figures.webp", import.meta.url);
  return {
    reader: (t, color, change, watch) => read?.(t, color, change, watch),
    listener: (t, speed, change, watch, vinyl) => listen?.(t, speed, change, watch, vinyl),
    worker: (t, watch) => work?.(t, watch),
    athlete: (t, watch) => train?.(t, watch),
    preloadRecord: changeRecord.preload,
  };
}
