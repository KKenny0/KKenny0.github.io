import { endings } from "./harbor.js";

const haze = {
  clear: [0, 0, 0, 0],
  clouds: [174, 204, 220, .14],
  mist: [216, 229, 229, .56],
  rain: [113, 143, 163, .49],
  after: [127, 199, 208, .07],
};

export function palette(day, sunset, sky, width) {
  const fallbackDusk = sky.period === "dusk" && !sunset;
  const source = sky.period === "dusk" && sunset ? sunset : day;
  const [red, green, blue, density] = haze[sky.weather];
  const result = new Uint8ClampedArray(source.length);
  const brightness = sky.night ? .37 : sky.evening ? .83 : 1;
  for (let p = 0; p < source.length; p += 4) {
    const x = (p >> 2) % width;
    const y = Math.floor((p >> 2) / width);
    const distance = Math.max(.14, 1 - Math.abs(y - 60) / 118);
    const fog = density * (sky.mist ? distance : .75 + .25 * distance);
    let r = source[p], g = source[p + 1], b = source[p + 2];
    if (fallbackDusk) {
      const glow = distance * distance;
      r = Math.min(255, r * .94 + glow * 58);
      g = g * .74 + glow * 16;
      b = b * .62 + 18;
    } else if (sky.period === "dawn") {
      const warm = distance * distance;
      r = r * .84 + warm * 54;
      g = g * .84 + warm * 18;
      b = b * .89 + 17;
    } else if (sky.night) {
      const moon = (x - 49) ** 2 + (y - 43) ** 2 < 25;
      const reflection = y >= 60 && Math.abs(x - 49) < 17 && r > 182;
      if (moon || reflection) {
        r = moon ? 255 : r * .64;
        g = moon ? 255 : g * .78;
        b = 255;
      } else {
        r = r * .16 + 7;
        g = g * .27 + 13;
        b = b * .42 + 29;
      }
    }
    result[p] = r * (1 - fog) + red * fog * brightness;
    result[p + 1] = g * (1 - fog) + green * fog * brightness;
    result[p + 2] = b * (1 - fog) + blue * fog * brightness;
    result[p + 3] = 255;
  }
  return result;
}

function ridge(ctx, from, to, offset, height, color) {
  ctx.fillStyle = color;
  for (let x = from; x < to; x++) {
    const distance = (x - from) / (to - from);
    const profile = .75 + .21 * Math.sin(x * .23) + .07 * Math.cos(x * 1.12);
    const h = Math.floor(height * profile * Math.sin(Math.PI * distance));
    ctx.fillRect(x + offset, 60 - h, 1, h);
  }
}

function cloud(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < size; i++) {
    const puff = Math.sin(i * .26) + Math.sin(i * .51) * .46 + Math.sin(i * .09) * 1.7;
    const h = Math.round((4 + puff) * Math.sin(Math.PI * i / size));
    ctx.fillRect(x + i, y - h, 1, h);
  }
  ctx.fillRect(x - 4, y, Math.floor(size / 4), 1);
  ctx.fillRect(x + size - 2, y - 2, 6, 1);
}

function beacon(ctx, tick, lit) {
  const phase = (tick % 88) / 88;
  const beam = Math.pow(Math.max(0, Math.cos(phase * Math.PI * 2)), 9);
  ctx.fillStyle = "#ffdaa4";
  for (const [x, y] of [[194, 58], [224, 69], [230, 69], [243, 74], [247, 74], [253, 73], [261, 83]]) {
    ctx.fillRect(x, y, 2, 1);
  }
  const reach = lit ? 112 : 68;
  const slope = lit ? .14 + .19 * Math.sin(phase * Math.PI * 2)
    : -.15 - .07 * Math.sin(phase * Math.PI * 2);
  if (lit) {
    ctx.fillStyle = "#ffb13688";
    ctx.fillRect(190, 55, 10, 8);
    ctx.fillStyle = "#fff8ad";
  }
  for (let i = 0; i < reach; i++) {
    const width = Math.ceil(i / 13);
    ctx.globalAlpha = lit ? (.58 + beam * .3) * (1 - i / reach)
      : (.12 + beam * .52) * (1 - i / reach) ** 2;
    const y = Math.round(58 + i * slope);
    ctx.fillRect(194 - i, y - width, 1, 2 * width + 1);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#fff9c0";
  ctx.fillRect(194, 58, 2, 2);
}

export function passingBirds(t, sky) {
  const phase = t % 330;
  return !sky.evening && !sky.rain && !sky.mist && phase >= 68 && phase <= 148;
}

export function skyline(ctx, t, tick, offset, sky, ending) {
  ctx.save();
  const drift = Math.round(-offset / 3);
  ridge(ctx, 91, 169, drift, 8, sky.night ? "#444775" : "#929bba6b");
  ridge(ctx, 131, 190, drift, 11, sky.night ? "#363b64" : "#6d89a460");
  const count = {clear: 2, clouds: 7, mist: 5, rain: 9, after: 4}[sky.weather];
  const color = sky.night ? "#87a4db33" : sky.rain ? "#68849845" : "#fff9ec78";
  for (let i = 0; i < count; i++) {
    const x = (i * 77 + 157 + Math.round(tick * sky.wind / 4)) % 406 - 75;
    cloud(ctx, x + drift, 9 + (i * 11) % 34, 26 + (i * 23) % 43, color);
  }
  const flash = ending === endings.reply && tick % 54 < 24 && tick % 8 < 4;
  if (sky.evening || ending === endings.beacon || flash) beacon(ctx, tick, ending === endings.beacon);
  if (flash) {
    ctx.fillStyle = "#fff8ad";
    ctx.fillRect(190, 58, 10, 2);
    ctx.fillRect(194, 54, 2, 10);
  }
  if (sky.night && !sky.rain && !sky.mist) {
    ctx.fillStyle = "#e6f2ff";
    for (let i = 0; i < 64; i++) {
      const x = (i * 31 + i * i * 7) % 310;
      const y = 1 + (i * 19 + 6) % 42;
      ctx.globalAlpha = .55 + .37 * Math.sin(i + tick / 8);
      ctx.fillRect(x + drift, y, 1, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillRect(110 + drift, 16, 3, 1);
    ctx.fillRect(111 + drift, 15, 1, 3);
  }
  if (passingBirds(t, sky)) {
    ctx.fillStyle = "#4d687d";
    for (let j = 0; j < 3; j++) {
      const x = Math.round((t % 330 - 70) * 4 - 15 - j * 11);
      const y = 32 + 4 * j + Math.round(4 * Math.sin((tick - 7 * j) / 7));
      const wing = Math.round(1.8 * Math.sin((tick + j) * .75));
      ctx.fillRect(x - 1, y, 3, 1);
      for (const side of [-1, 1]) {
        ctx.fillRect(x + side * 2, y + Math.round(wing / 2), 1, 1);
        ctx.fillRect(x + side * 3, y + wing, 1, 1);
      }
    }
  }
  if (sky.mist || sky.period === "dawn") {
    ctx.globalAlpha = sky.mist ? .48 : .17;
    const haze = ctx.createLinearGradient(0, 29, 0, 108);
    haze.addColorStop(0, "transparent");
    haze.addColorStop(.39, sky.night ? "#6b86ac" : "#e7eeee");
    haze.addColorStop(1, "transparent");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 29, 320, 79);
    ctx.fillStyle = sky.night ? "#afc8eb39" : "#ebf6fe77";
    for (let i = 0; i < 11; i++) {
      const x = (71 * i + Math.floor(tick / 5)) % 470 - 140;
      ctx.fillRect(x, 53 + (i * 17) % 35, 56 + i * 8, 1 + i % 3);
    }
  }
  ctx.restore();
}
