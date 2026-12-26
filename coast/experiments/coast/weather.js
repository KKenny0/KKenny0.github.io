const outside = new Path2D(
  "M0 0H1536V1024H0V810L116 690L203 707L543 822L750 815L918 791L1220 757L1417 666L1407 151L996 78L811 85L739 115L443 71L167 204V448L150 463V620L116 678L0 685Z",
);
const windows = new Path2D(
  "M190 214L441 89V279L191 417ZM455 91L538 108V292L455 281Z" +
  "M864 211L941 163V262L864 306ZM188 469L242 440V635L188 678ZM317 524L351 502V564L317 590Z",
);
outside.addPath(windows);

const landing = new Path2D("M752 815L918 795L927 852L1026 980L1172 1024H801L758 905Z");
const hall = new Path2D("M716 497L857 507L870 629L810 651L667 622L665 521Z");
const mat = new Path2D("M404 419L478 358L689 363L608 443Z");

const curtainX = new Int16Array(106);
const curtainW = new Int16Array(106);
const mistCache = new WeakMap();

function drops(ctx, t) {
  ctx.save();
  ctx.clip(outside, "evenodd");
  ctx.fillStyle = "#dff5ff74";
  for (let i = 0; i < 550; i++) {
    if (i % 3 === 0) continue;
    const speed = 14 + i % 19;
    const size = 4 + i % 10;
    const top = Math.round(size * .6);
    const x = (i * 431 + 1536 - (t * (2 + i % 3)) % 1536) % 1536;
    const y = (37 * i * i + i * 653 + speed * t) % 1024;
    ctx.fillRect(x, y, 1, top);
    ctx.fillRect(x - 1, y + top, 1, Math.round(size * .4));
  }
  ctx.fillStyle = "#dae9f9aa";
  for (let i = 0; i < 550; i += 3) {
    const speed = 14 + i % 19;
    const size = 4 + i % 10;
    const top = Math.round(size * .6);
    const x = (i * 431 + 1536 - (t * (2 + i % 3)) % 1536) % 1536;
    const y = (37 * i * i + i * 653 + speed * t) % 1024;
    ctx.fillRect(x, y, 1, top);
    ctx.fillRect(x - 1, y + top, 1, Math.round(size * .4));
  }
  ctx.restore();
  ctx.save();
  ctx.clip(windows);
  for (let i = 0; i < 87; i++) {
    const fraction = ((i * 63 + t) % 115) / 115;
    const x = 186 + (i * 97) % 752;
    const y = 111 + (i * 31) % 403 + Math.round(56 * fraction ** 3);
    ctx.globalAlpha = Math.sin(Math.PI * fraction);
    ctx.fillStyle = "#3b596e78";
    ctx.fillRect(x, y, 3, 4);
    ctx.fillStyle = "#ecfbffce";
    ctx.fillRect(x, y, 2, 2);
    ctx.fillStyle = "#e5f1f663";
    ctx.fillRect(x + 1, y - 8 * fraction, 1, 9 * fraction);
  }
  ctx.restore();
}

function wetStone(ctx, t, sky) {
  ctx.save();
  ctx.clip(landing);
  ctx.fillStyle = sky.evening ? "#15283c53" : "#5289a745";
  ctx.fillRect(740, 778, 399, 252);
  for (let i = 0; i < 9; i++) {
    const x = 739 + i * 14;
    const y = 816 + i * 22;
    const shimmer = Math.round(3 * Math.sin(t / 9 + i));
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1, -.064, 0, 1, 0, 0);
    ctx.fillStyle = sky.evening ? "#ffda8e70" : "#fff9de88";
    ctx.fillRect(62 + shimmer, 1, 45 + i, 2);
    ctx.fillRect(111, 4, 8 - shimmer, 2);
    ctx.fillStyle = "#e7f3ff5c";
    ctx.fillRect(19, 0, 28 + shimmer, 2);
    ctx.fillRect(30, 4, 43, 1);
    if (sky.rain) {
      const phase = (t + 3 * i) % 13;
      ctx.globalAlpha = Math.max(0, 1 - phase / 10);
      ctx.strokeStyle = "#fffdf2";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse((i * 57 + 2 * (t - phase)) % 167, 3, phase * 1.5, phase * .35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function dapple(ctx, t, breeze) {
  ctx.save();
  const light = Math.round(3 * breeze);
  ctx.clip(hall);
  ctx.translate(light, 0);
  ctx.transform(1, 0, .75, 1, -375, 0);
  ctx.fillStyle = "#ffef9922";
  for (let x = 598; x < 880; x += 63) ctx.fillRect(x, 460, 55, 183);
  ctx.fillStyle = "#73433020";
  for (let x = 598; x < 880; x += 63) ctx.fillRect(x + 55, 476, 6, 177);
  ctx.restore();
  ctx.save();
  ctx.clip(mat);
  ctx.fillStyle = "#533c2926";
  for (let i = 0; i < 35; i++) {
    const x = 427 + (i * 67) % 218 + Math.round(3 * Math.sin(i + t * .08) * breeze);
    const y = 361 + Math.round(Math.cos(i * 1.45) * 13) + Math.round((x - 427) / 4);
    ctx.fillRect(x + 3, y - 1, 8, 2);
    ctx.fillRect(x, y, 9, 2);
  }
  ctx.restore();
}

function curtain(ctx, t, breeze) {
  ctx.save();
  ctx.translate(192, 211);
  const air = .5 + .5 * Math.cos(t / 14);
  for (let j = 0; j < 106; j++) {
    const f = j / 105;
    const bend = Math.round(5 * Math.sin(f * 7 - t / 15) * breeze * f);
    curtainW[j] = Math.round(8 + 14 * (1 - f) ** 2 + Math.max(0, f - .61) * (30 + 11 * air));
    curtainX[j] = bend + Math.round(4 * Math.sin(f * Math.PI));
  }
  ctx.fillStyle = "#543e3042";
  for (let j = 0; j < 106; j++) ctx.fillRect(curtainX[j] + 1, j * 2, curtainW[j] + 2, 2);
  ctx.fillStyle = "#fff5dcc7";
  for (let j = 0; j < 106; j++) ctx.fillRect(curtainX[j], j * 2, curtainW[j], 2);
  ctx.fillStyle = "#9c968a96";
  for (let j = 0; j < 106; j++) {
    const x = curtainX[j], w = curtainW[j], y = j * 2;
    ctx.fillRect(x + Math.round(.28 * w / 3), y, 2, 2);
    ctx.fillRect(x + Math.round(1.28 * w / 3), y, 2, 2);
    ctx.fillRect(x + Math.round(2.28 * w / 3), y, 2, 2);
  }
  ctx.fillStyle = "#fff6dbef";
  for (let j = 0; j < 106; j++) {
    const x = curtainX[j], w = curtainW[j], y = j * 2;
    ctx.fillRect(x + Math.round(.28 * w / 3) + 2, y, 1, 2);
    ctx.fillRect(x + Math.round(1.28 * w / 3) + 2, y, 1, 2);
    ctx.fillRect(x + Math.round(2.28 * w / 3) + 2, y, 1, 2);
  }
  ctx.fillStyle = "#804f26";
  ctx.fillRect(curtainX[60] - 2, 120, curtainW[60] + 5, 2);
  ctx.fillRect(curtainX[62] - 2, 124, curtainW[62] + 5, 2);
  ctx.fillStyle = "#f6c46c";
  ctx.fillRect(curtainX[61] - 2, 122, curtainW[61] + 5, 2);
  ctx.restore();
}

function village(ctx, t, night) {
  ctx.save();
  ctx.fillStyle = "#ffdf8c";
  for (const [x,y] of [[1136,45],[1255,40],[1271,38],[1381,88],[1400,85],[1422,84],
    [1456,43],[1465,42],[1500,80],[1018,52],[111,417],[79,472],[101,546],[122,537]]) {
    ctx.globalAlpha = (night ? .94 : .58) + .05 * Math.sin(t / 8 + x);
    ctx.fillRect(x, y, 3, 5);
    ctx.globalAlpha *= .25;
    ctx.fillRect(x - 1, y - 1, 5, 7);
  }
  ctx.restore();
}

export function exterior(ctx, t, sky, breeze) {
  if (sky.evening) village(ctx, t, sky.night);
  if (sky.mist) {
    ctx.save();
    ctx.clip(outside);
    let fog = mistCache.get(ctx);
    if (!fog) {
      fog = ctx.createLinearGradient(0, 0, 0, 1024);
      fog.addColorStop(0, "#e6f0f045");
      fog.addColorStop(.42, "#d5e6ef83");
      fog.addColorStop(1, "#c0d4d708");
      mistCache.set(ctx, fog);
    }
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, 1536, 1024);
    ctx.restore();
  }
  if (sky.wet) wetStone(ctx, t, sky);
  if (sky.rain) drops(ctx, t);
  if (!sky.evening && !sky.rain && !sky.mist) dapple(ctx, t, breeze);
  curtain(ctx, t, breeze);
}

export function interiorAir(ctx, t, sky, breeze) {
  for (const [x, y] of [[484, 292], [350, 579], [946, 232]]) {
    for (let i = 0; i < 16; i++) {
      const age = (t + i * 29) % 94;
      const dx = Math.round(i * 37 % 95 + 7 * Math.cos(age / 25 + x) * breeze);
      const dy = Math.round(i * 17 % 72 - .54 * age);
      ctx.globalAlpha = (sky.rain || sky.mist ? .22 : .58) * Math.sin(age * Math.PI / 94);
      ctx.fillStyle = sky.evening ? "#ffe298" : "#fff4ce";
      ctx.fillRect(x + dx, y + dy, 2, i % 3 ? 1 : 2);
    }
  }
  ctx.globalAlpha = 1;
  const lift = Math.max(0, Math.round((1 + breeze) * Math.sin(t / 17)));
  ctx.fillStyle = "#663c2494";
  ctx.fillRect(454, 685, 18, 2);
  ctx.fillStyle = "#fff0be";
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(454 + i * 4, 682 - Math.max(0, lift - i), 4, 2);
  }
  ctx.fillStyle = "#ffe59432";
  ctx.fillRect(300, 687, 183, 1);
  ctx.fillRect(1058, 270, 139, 1);
}
