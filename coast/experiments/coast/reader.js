import { cut, gaze, place } from "./articulation.js";
import { ending } from "./harbor.js";
import {
  bookDuration,
  hold,
  mix,
  pageTurn,
  periods,
  ramp,
} from "./gestures.js";

const eyes = [
  [60, 67, 0],
  [81, 66, -0.08],
];

function binding(tile, color) {
  const copy = tile.cloneNode();
  const layer = copy.getContext("2d");
  layer.drawImage(tile, 0, 0);
  const rgb = [1, 3, 5].map((start) =>
    parseInt(color.slice(start, start + 2), 16),
  );
  const region = layer.getImageData(26, 80, 58, 37);
  const data = region.data;
  for (let px = 0; px < data.length; px += 4) {
    if (data[px + 2] <= data[px] + 7) continue;
    const light = Math.min(1, data[px + 2] / 112);
    for (let i = 0; i < rgb.length; i++)
      data[px + i] = Math.round(light * rgb[i]);
  }
  layer.putImageData(region, 26, 80);
  return copy;
}

function bookLayers([open, , , shut], color) {
  return {
    open: binding(
      cut(
        open,
        [
          30, 80, 50, 80, 55, 89, 69, 85, 79, 87, 86, 102, 77, 109, 68, 113, 65,
          118, 58, 117, 52, 112, 47, 110, 40, 97, 30, 93,
        ],
      ),
      color,
    ),
    shut: binding(
      cut(
        shut,
        [
          35, 101, 46, 92, 54, 93, 59, 100, 78, 100, 77, 113, 61, 116, 37, 115,
          35, 109,
        ],
      ),
      color,
    ),
  };
}

function pageCurl(ctx, turn, cornerX, cornerY) {
  const lift = Math.sin(Math.PI * turn);
  const fold = 55 + 4 * lift;
  const y = 94 - 3 * lift;
  ctx.beginPath();
  ctx.moveTo(55, 97);
  ctx.quadraticCurveTo(fold, y - 6 * lift, cornerX, cornerY);
  ctx.lineTo(cornerX + 4, cornerY + 8);
  ctx.quadraticCurveTo(fold + 3, y + 6, 57, 108);
  ctx.closePath();
  ctx.fillStyle = turn > 0.5 ? "#ffedc7" : "#fff9e6";
  ctx.strokeStyle = "#976035";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(56, 99);
  ctx.quadraticCurveTo(fold + 2, y - 3 * lift, cornerX + 1, cornerY + 3);
  ctx.strokeStyle = "#e4c899";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function ribbon(ctx, close, insertion) {
  if (!insertion) return;
  const fold = 56 + 7 * close;
  const top = 90 + 14 * close - 10 * (1 - insertion);
  const end = top + 11 + 20 * insertion - 10 * close;
  ctx.save();
  ctx.translate(Math.round(fold), Math.round(top));
  const length = Math.round(end - top);
  ctx.rotate(-.23 + .18 * close);
  ctx.fillStyle = "#63271b";
  ctx.fillRect(-1, 0, 5, length);
  ctx.fillStyle = "#cd5536";
  ctx.fillRect(0, 0, 3, length - 1);
  ctx.fillStyle = "#ffb95b";
  ctx.fillRect(0, length - 5, 3, 2);
  ctx.fillRect(1, 1, 1, length - 8);
  ctx.restore();
}

function readPage(ctx, parts, book, t, close, marking) {
  const turn = ramp(t, 26, 39);
  const pinch = pageTurn(t) * (1 - close);
  const lift = Math.sin(Math.PI * turn);
  const insertion = hold(t, 72, 120, 8);
  const clip = hold(t, 68, 86, 6) + hold(t, 106, 124, 6);
  const x = Math.round(mix(mix(40, 42 + 25 * turn, pinch), 54 + 4 * insertion, clip));
  const y = Math.round(mix(mix(103, 90 - 5 * lift, pinch), 83 + 8 * insertion, clip));
  const tab = Math.max(marking ? 1 : 0, insertion, close);
  if (close > 0.78) {
    ctx.drawImage(book.shut, 3, 0);
    ribbon(ctx, close, tab);
    ctx.drawImage(parts.hold, 3, 0);
    return;
  }
  if (pinch || clip) {
    ctx.strokeStyle = "#351d13";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(56, 103);
    ctx.lineTo(x, y + 2);
    ctx.stroke();
    ctx.strokeStyle = "#f2ae75";
    ctx.lineWidth = 7;
    ctx.stroke();
    if (pinch && t > 39) place(ctx, parts.fingers, 45, 86, x, y, 0);
  }
  ctx.save();
  ctx.translate(59, 113);
  ctx.scale(1 - 0.2 * close, 1 - 0.7 * close - 0.13 * pinch);
  ctx.drawImage(book.open, -59, -113);
  ctx.restore();
  ribbon(ctx, close, tab);
  if (turn > 0 && turn < 1 && pinch > 0.5) pageCurl(ctx, turn, x, y);
  if (clip > .24) {
    place(ctx, parts.pinch, 45, 86, x, y, .16 * insertion);
  } else if (pinch > 0.3 && t <= 39) {
    const finger = turn > 0 && turn < 0.6 ? parts.pinch : parts.fingers;
    place(ctx, finger, 45, 86, x, y, 0.25 * turn);
  } else if (pinch <= 0.3) {
    place(ctx, parts.thumb, 40, 104, x + 5 * close, y, 0);
  }
  place(ctx, parts.forearm, 100, 106, 100, 106, -0.16 * close);
}

export function readingRoutine(ctx, { oval, path }, frames) {
  const seat = new Path2D("M548 361L550 347L553 344L576 337L592 336V376H551Z");
  seat.rect(455, 225, 160, 170);
  const [open, lift, turn, shut] = frames;
  const head = cut(
    open,
    [0, 0, 138, 0, 138, 75, 99, 75, 87, 82, 74, 85, 61, 82, 38, 78, 0, 78],
  );
  const body = cut(
    shut,
    [
      50, 97, 64, 84, 71, 81, 88, 80, 105, 85, 110, 114, 103, 140, 30, 140, 30,
      115, 65, 114, 77, 111, 82, 100, 53, 100,
    ],
  );
  const lap = body.getContext("2d");
  lap.globalCompositeOperation = "destination-over";
  lap.fillStyle = "#382629";
  lap.fill(new Path2D("M46 117L49 108L82 103L91 118Z"));
  const parts = {
    thumb: cut(open, [34, 97, 41, 99, 47, 109, 44, 111, 35, 108]),
    fingers: cut(
      lift,
      [35, 89, 36, 81, 43, 76, 52, 77, 56, 83, 54, 91, 42, 90],
    ),
    pinch: cut(
      turn,
      [34, 87, 36, 80, 45, 76, 53, 81, 56, 88, 46, 84, 44, 94, 36, 94],
    ),
    forearm: cut(
      open,
      [75, 106, 76, 101, 82, 99, 92, 102, 107, 103, 106, 113, 95, 115, 78, 111],
    ),
    hold: cut(shut, [68, 106, 74, 100, 84, 100, 102, 104, 100, 118, 77, 114]),
  };
  let color;
  let book;
  let seenEnding;
  let glanceStart;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  return (time, nextColor, change, watch) => {
    if (seenEnding !== ending) {
      seenEnding = ending;
      glanceStart = time;
    }
    const t = time % periods.reading;
    if (!book || (color !== nextColor && change >= 10)) {
      color = nextColor;
      book = bookLayers(frames, color);
    }
    const close = Math.max(hold(change, 0, bookDuration, 8), hold(t, 80, 112, 8));
    const bay = ending === null ? 0 : reduced.matches ? 1 : hold(time - glanceStart, -1, 40, 6);
    const look = Math.max(hold(t, 83, 111, 9), close * 0.5, bay);
    const blink = hold(time % 51, 0, 4, 2);
    const focus = pageTurn(t) * (1 - bay);
    const attention = mix(watch, -1, bay);
    const glance = Math.abs(attention);
    const breath = Math.round(Math.sin(time * 0.14));
    oval(520, 376, 28, 5, "#411d0e77", null);
    oval(546, 346, 32, 7, "#43231388", null);
    ctx.save();
    ctx.clip(seat, "evenodd");
    ctx.translate(464, 240);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(body, 3, 0);
    path("#df8e56", [69, 76, 82, 76, 84, 84, 77, 87, 71, 85]);
    ctx.save();
    ctx.translate(
      78 + Math.round(6 * attention - 5 * look),
      83 + breath - Math.round(3 * look + 3 * focus),
    );
    ctx.rotate(0.19 * look + 0.13 * attention);
    ctx.translate(-78, -83);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(head, 0, 0);
    const direction = attention
      ? 2 * attention
      : mix(1.4 * Math.sin(time * 0.22), -1.5, look);
    const openness =
      mix(0.65, 1, Math.max(look, glance)) * (1 - blink * (1 - glance));
    gaze(ctx, eyes, direction, 1.5 - 2.5 * look, openness);
    if (document.body.classList.contains("reading-light"))
      for (const [x, y] of eyes)
        path("#fff1b985", [x - 6, y - 2, x - 3, y - 5], 1.5);
    ctx.restore();
    readPage(ctx, parts, book, t, close, document.querySelector(".cover.current.marked"));
    ctx.restore();
  };
}
