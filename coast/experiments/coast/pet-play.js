import { ramp, mix, hold } from "./gestures.js";
import { places } from "./pet-paths.js";

function approach([homeX, homeY], x, y, ticks) {
  const dx = x - homeX;
  const dy = y - homeY;
  const ground = (distance) => {
    const foot = Math.round(mix(homeY, y, distance));
    const pressure = 1 - ramp(Math.abs(homeY - foot), 0, 16);
    return {
      x: Math.round(mix(homeX, x, distance)),
      y: foot + Math.round(2 * pressure),
      dx,
      dy,
      pressure,
    };
  };
  const steps = Array.from({ length: ticks + 1 }, (_, i) => ground(i / ticks));
  const back = steps.map((point) => ({ ...point, dx: -dx, dy: -dy })).reverse();
  return { steps, back, ticks };
}

export const playPaths = {
  basket: approach(places.basket, 649, 384, 11),
  cushion: approach(places.cushion, 725, 700, 10),
};

export function featherMotion(tick) {
  if (tick >= 72) {
    const elapsed = tick - 72;
    return -0.18 * Math.sin(elapsed * 1.4) * Math.exp(-elapsed / 4);
  }
  const approach = ramp(tick, -10, 15);
  const reach = pawStrike(tick);
  const swing = approach * (0.71 + 0.11 * Math.sin(tick * 0.9));
  return mix(swing * (1 - ramp(tick, 29, 32)), 0.94, reach);
}
export function pawStrike(tick) {
  return hold(tick, 15, 23, 3) + hold(tick, 24, 32, 3);
}

export function fetchBall(tick, start, x, y, pose) {
  const home = [674, 776, 0, 0];
  if (tick < 13) {
    const t = Math.max(0, (tick - start) / (13 - start));
    const bounce =
      t < 0.65
        ? (48 * 4 * t * (0.65 - t)) / 0.65 ** 2
        : (13 * 4 * (t - 0.65) * (1 - t)) / 0.35 ** 2;
    return [674 + 12 * t, 776 - 80 * t, bounce, 9 * t];
  }
  if (tick < 21) {
    const t = ramp(tick, 13, 21);
    return [686 + 15 * t, 696 + 4 * t, 0, 9 + 2 * t];
  }
  if (tick >= 90) return home;
  const lift = ramp(tick, 21, 25);
  const release = ramp(tick, 82, 89);
  const turn = ramp(tick, 27, 30);
  const jaw = pose === 16 ? [-26, 7] : [mix(-22, -2, turn), mix(21, 17, turn)];
  return [
    mix(x + jaw[0], home[0], release),
    mix(y, home[1], release),
    Math.round(lift * jaw[1] * (1 - release) + 6 * Math.sin(release * Math.PI)),
    mix(11, 4 * Math.PI, release),
  ];
}

export function farSide(sheet, cat) {
  const side = document.createElement("canvas");
  side.width = 352;
  side.height = 176;
  const ctx = side.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  if (!cat) {
    ctx.drawImage(sheet, 264, 88, 88, 62, 264, 0, 88, 62);
    ctx.drawImage(sheet, 264 + 18, 62, 47, 14, 264 + 21, 62, 47, 14);
    return side;
  }
  // 右侧花斑与左侧不同。
  for (let i = 0; i < 5; i++) {
    const standing = i === 0;
    const x = standing ? 264 : (i - 1) * 88;
    const y = standing ? 0 : 88;
    const sourceX = x;
    const sourceY = standing ? 264 : 352;
    ctx.save();
    ctx.translate(x + 88, y);
    ctx.scale(-1, 1);
    const tail = [0, -1, -3, -2, 1][i];
    ctx.drawImage(sheet, sourceX + 66, sourceY, 22, 88, 66, tail, 22, 88);
    ctx.drawImage(sheet, sourceX + 30, sourceY, 37, 88, 30, 0, 37, 88);
    const tilt = [0, 1, 0, -1, 0][i];
    ctx.drawImage(sheet, sourceX, sourceY, 30, 88, 0, tilt, 30, 88);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, 88, 88);
    ctx.clip();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = "source-atop";
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(38, standing ? 42 : 45, 13, 10, -0.4, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(sheet, 33, 294, 26, 26, 24, standing ? 29 : 32, 29, 26);
    ctx.restore();
    ctx.drawImage(sheet, 107, 294, 9, 8, 64, standing ? 26 : 30, 8, 8);
    ctx.fillStyle = "#fff1dc";
    ctx.fillRect(71, standing ? 39 : 42, 3, 1);
    ctx.restore();
  }
  return side;
}
