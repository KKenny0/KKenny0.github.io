import { exterior, interiorAir } from "./weather.js";

const shelfLight = new Path2D();
const shelfShadow = new Path2D();
for (const [x, y, w] of [
  [557, 188, 114],
  [557, 261, 110],
  [350, 702, 245],
  [718, 434, 44],
  [712, 453, 43],
  [698, 473, 48],
  [681, 493, 60],
]) {
  shelfLight.moveTo(x, y);
  shelfLight.lineTo(x + w, y + w * 0.1);
  shelfShadow.moveTo(x, y + 3);
  shelfShadow.lineTo(x + w, y + 3 + w * 0.1);
}

const sparkles = new Path2D();
for (const [x, y] of [
  [493, 380],
  [632, 404],
  [707, 736],
  [1204, 667],
]) {
  for (let i = 0; i < 32; i++) {
    sparkles.rect(x + (i % 8) * 5, y + Math.floor(i / 8) * 4 + (i % 3), 2, 1);
  }
}

export function habitat(ctx, { path }) {
  function makeBeam(stop0) {
    const beam = ctx.createRadialGradient(514, 258, 5, 514, 263, 112);
    beam.addColorStop(0, stop0);
    beam.addColorStop(1, "#ffca6100");
    return beam;
  }
  const dayBeam = makeBeam("#ffe79b25");
  const duskBeam = makeBeam("#ffd8905c");

  function air(t, sky) {
    const dusk = sky.evening;
    const breeze = Math.sin(t / 21) * sky.wind;
    exterior(ctx, t, sky, breeze);
    for (const [x, y, radius] of [
      [320, 472, 18],
      [894, 521, 10],
      [1347, 487, 17],
      [825, 146, 9],
    ]) {
      for (let i = 0; i < 4; i++) {
        const angle = i * 1.65 + breeze * 0.16;
        const tipX = x + Math.round(Math.cos(angle) * radius);
        const tipY = y + Math.round(Math.sin(angle) * radius);
        path("#62441c", [x, y, tipX, tipY], 1.5);
        path(
          i % 2 ? "#b6b839" : "#6c902b",
          [
            tipX - 4,
            tipY,
            tipX,
            tipY - 4,
            tipX + 6,
            tipY - 3,
            tipX + 2,
            tipY + 2,
          ],
          0,
          "#56621f",
        );
      }
    }
    ctx.strokeStyle = "#fff4bb77";
    ctx.lineWidth = 1;
    ctx.stroke(shelfLight);
    ctx.strokeStyle = "#67331057";
    ctx.lineWidth = 2;
    ctx.stroke(shelfShadow);
    if (dusk || sky.rain) {
      ctx.fillStyle = "#844224";
      for (const [x, y] of [
        [733, 454],
        [852, 713],
        [859, 885],
      ]) ctx.fillRect(x - 7, y - 2, 14, 5);
      ctx.fillStyle = "#fff3b0";
      for (const [x, y] of [
        [733, 454],
        [852, 713],
        [859, 885],
      ]) ctx.fillRect(x - 5, y, 10, 2);
    }
    const shine = Math.round(3 * breeze);
    for (const [x, y] of [
      [231, 208],
      [300, 167],
      [403, 116],
      [443, 98],
    ]) {
      path("#fff6db59", [x + shine, y, x + shine + 19, y - 18], 2);
      path("#fff6db40", [x + shine + 7, y, x + shine + 17, y - 10], 1);
    }
    ctx.fillStyle = dusk ? duskBeam : dayBeam;
    ctx.fillRect(399, 157, 227, 214);
    ctx.fillStyle = "#fff2c640";
    ctx.fill(sparkles);
    for (let i = 0; i < 3; i++) {
      const phase = (t + 13 * i) % 42;
      ctx.globalAlpha = (1 - phase / 42) * .48;
      const x = 462 + Math.sin(phase / 5) * 4 + phase / 15 * breeze;
      const y = 327 - phase;
      path("#fff8df", [x, y, x + 2, y - 4, x - 1, y - 7], 1.7);
    }
    ctx.globalAlpha = 1;
    interiorAir(ctx, t, sky, breeze);
  }
  return { air };
}
