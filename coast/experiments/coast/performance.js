import { cut, joint, place, turnPoint } from "./articulation.js";
import { mix, ramp } from "./gestures.js";

function action(sheet, index) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  tile
    .getContext("2d")
    .drawImage(
      sheet,
      (index % 4) * 192,
      Math.floor(index / 4) * 192,
      192,
      192,
      0,
      0,
      192,
      192,
    );
  return tile;
}

function playerParts(sheet) {
  const rising = action(sheet, 1);
  const standing = action(sheet, 2);
  const facing = action(sheet, 3);
  const turning = action(sheet, 8);
  const holding = action(sheet, 10);
  const pointing = action(sheet, 11);
  const shirt = cut(
    holding,
    [
      75, 120, 93, 117, 101, 120, 101, 134, 106, 137, 107, 156, 71, 155, 71,
      123,
    ],
  );
  const fabric = shirt.getContext("2d");
  fabric.globalCompositeOperation = "destination-over";
  fabric.fillStyle = "#40251b";
  fabric.fill(new Path2D("M99 119L104 122L106 140L99 141Z"));
  return {
    rising: cut(
      rising,
      [50, 60, 145, 60, 145, 142, 101, 142, 88, 137, 69, 133, 50, 127],
    ),
    profile: cut(standing, [0, 0, 192, 0, 192, 118, 105, 121, 81, 120, 0, 120]),
    turning: cut(
      turning,
      [52, 59, 142, 59, 142, 131, 107, 131, 81, 123, 52, 113],
    ),
    torso: cut(
      standing,
      [88, 123, 96, 118, 106, 118, 112, 125, 112, 153, 93, 154, 93, 139],
    ),
    hanging: cut(
      standing,
      [
        79, 137, 87, 122, 94, 122, 101, 130, 97, 139, 94, 149, 96, 151, 96, 161,
        88, 164, 79, 159,
      ],
    ),
    shoe: cut(
      standing,
      [81, 179, 98, 179, 105, 183, 105, 192, 78, 192, 78, 184],
    ),
    legs: cut(holding, [64, 151, 112, 151, 112, 192, 64, 192]),
    shirt,
    head: cut(
      facing,
      [32, 22, 153, 22, 153, 119, 105, 119, 99, 122, 88, 121, 76, 119, 32, 119],
    ),
    sleeve: joint(
      cut(
        pointing,
        [
          96, 122, 103, 119, 111, 119, 114, 122, 113, 133, 111, 136, 100, 136,
          96, 132,
        ],
      ),
      101,
      127,
      111,
      127,
    ),
    fingers: joint(
      cut(
        holding,
        [111, 125, 123, 121, 134, 111, 145, 109, 145, 124, 118, 136, 111, 135],
      ),
      113,
      130,
      137,
      115,
    ),
    finger: joint(
      cut(
        pointing,
        [111, 122, 129, 117, 139, 111, 145, 111, 146, 126, 114, 136],
      ),
      113,
      126,
      141,
      115,
    ),
  };
}

function trouserLeg(ctx, shoe, hip, foot, bend, shadow, landing) {
  const [x, y] = hip;
  const [u, v] = foot;
  const knee = mix(x, u, 0.5) + bend;
  const height = mix(y, v - 11, 0.44) - bend / 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 6);
  ctx.quadraticCurveTo(x - 8, y - 5, x + 7, y - 3);
  ctx.lineTo(knee + 7, height - 3);
  ctx.quadraticCurveTo(knee + 9, height, knee + 7, height + 5);
  ctx.lineTo(u + 7, v - 8);
  ctx.lineTo(u - 7, v - 8);
  ctx.lineTo(knee - 7, height + 5);
  ctx.closePath();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#261915";
  ctx.stroke();
  ctx.fillStyle = shadow ? "#342527" : "#43383c";
  ctx.fill();
  place(ctx, shoe, 90, 192, u, v, -0.66 * landing);
}

function approach(ctx, parts, travel, x, y) {
  const landing = 1 - ramp(travel, 4, 7);
  const stand = ramp(travel, 7, 14);
  const first = ramp(travel, 12, 16);
  const second = ramp(travel, 15, 20);
  const last = ramp(travel, 18, 22);
  const lift = Math.sin(Math.PI * first) + 0.66 * Math.sin(Math.PI * last);
  const step = Math.sin(Math.PI * second);
  const far = [
    1057 + 13 * landing + 17 * first + last,
    379 - 14 * landing - 15 * first - 15 * last - 4 * lift,
  ];
  const near = [
    1042 + 18 * landing + 16 * second + 11 * step,
    381 - 12 * landing - 30 * second - 4 * step,
  ];
  const hip = [
    x - 13 * (1 - stand) - 3 * second,
    y - 33 - 7 * stand - 2 * (lift + step),
  ];
  const lean = 0.42 * (1 - stand) + 0.1 * lift;
  const neck = turnPoint([2 - 3 * last, -31 - 3 * last], lean, hip);
  const swing = 0.38 * (lift - step);
  const bend = 16 * (1 - stand);
  const shoulder = turnPoint([-7 + 18 * last, -22 - 4 * last], lean, hip);
  const farShoulder = turnPoint([6 - 15 * last, -19 - 5 * last], lean, hip);
  ctx.imageSmoothingEnabled = true;
  if (travel >= 7)
    place(
      ctx,
      parts.hanging,
      92,
      130,
      ...farShoulder,
      -0.33 - 0.76 * swing + 0.58 * last,
    );
  trouserLeg(
    ctx,
    parts.shoe,
    [hip[0] + 6, hip[1]],
    far,
    bend + 4 * lift,
    true,
    landing,
  );
  trouserLeg(
    ctx,
    parts.shoe,
    [hip[0] - 5, hip[1]],
    near,
    bend + 4 * step,
    false,
    landing,
  );
  if (travel < 7) return;
  if (last > 0.5) place(ctx, parts.shirt, 90, 153, ...hip, 0);
  else place(ctx, parts.torso, 99, 151, ...hip, lean);
  const swingArm = mix(
    swing + 0.15 * (1 - stand) - 0.26 * (1 - ramp(travel, 7, 10)),
    -0.53,
    last,
  );
  place(ctx, parts.hanging, 92, 130, ...shoulder, swingArm);
  if (travel < 9)
    place(ctx, parts.rising, 99, 139, ...neck, 0.24 - 0.1 * (travel - 7));
  else if (travel >= 20) {
    ctx.save();
    ctx.translate(...neck);
    ctx.rotate(-0.05 - 0.18 * last);
    ctx.scale(1.1, 1.06);
    ctx.drawImage(parts.turning, -97, -126);
    ctx.restore();
  } else place(ctx, parts.profile, 98, 120, ...neck, 0.29 * (1 - stand));
}

function reach(ctx, parts, shoulder, hand, point, far) {
  const [x, y] = shoulder;
  const [u, v] = hand;
  const direction = Math.atan2(v - y, u - x);
  const extension = ramp(Math.hypot(u - x, v - y), 24, 56);
  const bend = (far ? 0.25 : 0.52) * (1 - extension);
  const length = 11 + 6 * extension;
  const elbow = turnPoint([length, 0], direction + bend, shoulder);
  const forearm = point ? parts.finger : parts.fingers;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  forearm(ctx, ...elbow, u, v);
  parts.sleeve(ctx, x, y, ...elbow);
  ctx.restore();
}

function toneArm(ctx, shapes, pose, cue, lift) {
  const { oval, path } = shapes;
  const x = 1118 + 15 * cue;
  const y = 255 - 17 * cue - 2 * Math.sin(cue * Math.PI);
  if (cue > 0) {
    oval(1107, 249, 27, 9, "#352831", "#1b120f");
    oval(1107, 249, 21, 7, "#514041", null);
    oval(1107, 249, 2, 1, "#deb979", null);
    if (!lift) disc(ctx, shapes, pose);
  }
  path("#281a15", [1140, 245, x, y], 4);
  path("#f9d884", [1140, 245, x, y], 2);
  oval(1140, 245, 3, 2, "#a5713c");
  path("#292021", [x, y, x - 3, y + 1], 3);
  return [x - 1, y];
}

function disc(ctx, { oval, path }, pose) {
  const { x, y, rx, ry } = pose;
  ctx.save();
  ctx.beginPath();
  ctx.rect(1069, 205, 92, 116);
  ctx.clip();
  oval(x, y, rx, ry, "#211d24", "#110f12");
  for (const size of [0.92, 0.84, 0.74, 0.68, 0.54]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx * size, ry * size, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#c7bdcd42";
    ctx.lineWidth = 0.75;
    ctx.stroke();
  }
  oval(x, y, rx * 0.34, ry * 0.35, pose.label, null);
  oval(x, y, 1.2, 1, "#271919", null);
  path(
    "#f1cb9166",
    [x - 0.84 * rx, y - 0.35 * ry, x - 0.41 * rx, y - 0.2 * ry],
    1.6,
  );
  ctx.restore();
}

function sleeve(ctx, shapes, cover, pose, lower) {
  const left = 1106;
  const top = 282 - Math.round(9 * ramp(lower, 0, .65));
  ctx.save();
  ctx.translate(left, top);
  ctx.transform(1, .08, -.03, 1, 0, 0);
  ctx.fillStyle = "#2417126b";
  ctx.fillRect(-1, 3, 46, 40);
  ctx.fillStyle = "#e7cda3";
  ctx.fillRect(1, -4, 43, 41);
  ctx.fillStyle = pose.label;
  ctx.fillRect(0, 0, 45, 41);
  if (cover.naturalWidth) ctx.drawImage(cover, 0, 0, 45, 41);
  shapes.path("#fce2a3ad", [1, 0, 45, 0], 1);
  shapes.path("#24151299", [1, 1, 1, 41], 2);
  ctx.restore();
}

function recordPlayer(ctx, parts, shapes, travel, x, y, cover, label) {
  const raise = ramp(travel, 22, 27);
  const cue = ramp(travel, 27, 31);
  const grasp = ramp(travel, 31, 34);
  const lift = ramp(travel, 34, 37);
  const lower = ramp(travel, 37, 43);
  const bend = ramp(travel, 36, 43);
  const pose = {
    x: 1107 + 2 * lift + 19 * lower,
    y: 249 - 10 * lift + 58 * lower,
    rx: 26 - 6 * lower,
    ry: 8 + 4 * lift + 8 * lower,
    label,
  };
  const tone = toneArm(ctx, shapes, pose, cue, lift);
  const hip = [x - 4, y - 40 + 4 * bend];
  const angle = -0.08 * raise + 0.35 * bend;
  const neck = turnPoint([0, -34], angle, hip);
  const near = turnPoint([12 + 4 * raise, -26 - 7 * raise], angle, hip);
  const far = turnPoint([-9, -24], angle, hip);
  const rim = [
    pose.x + 0.65 * pose.rx - 8 * lower,
    pose.y + 0.72 * pose.ry - 34 * lower,
  ];
  const hand = [
    mix(x + 25, mix(tone[0], rim[0], grasp), raise),
    mix(y - 35, mix(tone[1], rim[1], grasp), raise),
  ];
  const other = [
    mix(x - 20, pose.x - pose.rx * 0.86, grasp),
    mix(y - 36, pose.y - 0.42 * pose.ry - 13 * lower, grasp),
  ];
  reach(ctx, parts, far, other, false, true);
  if (lift) disc(ctx, shapes, pose);
  if (lower) sleeve(ctx, shapes, cover, pose, lower);
  ctx.drawImage(parts.legs, x - 93, y - 192);
  place(ctx, parts.shirt, 90, 153, ...hip, angle);
  place(ctx, parts.head, 94, 120, ...neck, 0.04 * raise + 0.33 * bend);
  reach(ctx, parts, near, hand, grasp < 0.5, false);
}

const footrest = new Path2D(
  "M1066 358L1100 339Q1107 336 1127 338Q1157 340 1154 360L1113 385L1067 376Q1060 374 1066 358Z",
);
const seat = new Path2D(
  "M1028 332L1058 329Q1077 331 1073 350L1042 371L1020 365Z",
);
for (const layer of [seat, footrest]) layer.rect(930, 180, 245, 230);

function followListener(actor, travel, x, y) {
  if (!actor) return;
  if (!travel) {
    if (!actor.style.transform) return;
    actor.style.removeProperty("transform");
    actor.style.removeProperty("clip-path");
    actor.style.height = "95px";
    return;
  }
  const left = x - 42;
  const top = y - 130;
  const height = Math.min(88, 2 * (274 - top));
  const corner = Math.min(84, 1057 - left);
  const shelf = 277 - top;
  actor.style.transform =
    "translate(" + (left - 968) + "px," + (top - 234) + "px)";
  actor.style.height = height + "px";
  actor.style.clipPath = `polygon(0 0,100% 0,100% ${shelf}px,${corner}px ${shelf}px,${corner}px 100%,0 100%)`;
}

export function performanceSprites(ctx, shapes, refresh) {
  const interior = document.querySelector("#interior");
  let sheet;
  let parts;
  let sheetLoading = false;
  function ensureSheet() {
    if (parts || sheetLoading) return;
    sheetLoading = true;
    sheet = new Image();
    sheet.decoding = "async";
    sheet.onload = () => {
      sheetLoading = false;
      parts = playerParts(sheet);
      refresh();
    };
    sheet.onerror = () => {
      sheetLoading = false;
    };
    sheet.src = new URL("actions.webp", import.meta.url).href;
  }

  const cover = new Image();
  cover.decoding = "async";
  cover.onload = refresh;
  cover.onerror = () => {
    delete cover.dataset.album;
  };
  function changeRecord(travel, actor, id, label) {
    if (travel > 0) ensureSheet();
    if (travel >= 20 && cover.dataset.album !== id) {
      cover.dataset.album = id;
      cover.src = new URL("../../assets/covers/album_" + id + ".png", import.meta.url);
    }
    const compression = 1 - ramp(travel, 3, 10);
    if (interior.naturalWidth && compression) {
      const scale = interior.naturalWidth / 1536;
      ctx.drawImage(
        interior,
        974 * scale,
        318 * scale,
        66 * scale,
        14 * scale,
        974,
        318 + Math.round(2 * compression),
        66,
        14,
      );
      shapes.oval(1007, 325, 28, 3, "#2e130d66", null);
    }
    const rise = ramp(travel, 0, 7);
    const walk = ramp(travel, 13, 22);
    const x = Math.round(
      1010 +
        37 * rise +
        7 * ramp(travel, 7, 13) +
        15 * walk +
        8 * Math.sin(Math.PI * walk),
    );
    const y = Math.round(364 + 16 * rise - 31 * walk);
    followListener(actor, travel, x, y);
    if (travel < 5 || !parts) return "seated";
    ctx.save();
    ctx.clip(footrest, "evenodd");
    if (travel >= 18) ctx.clip(seat, "evenodd");
    shapes.oval(x, y - 2, 20, 4, "#381a128c", null);
    ctx.imageSmoothingEnabled = false;
    if (travel >= 22) recordPlayer(ctx, parts, shapes, travel, x, y, cover, label);
    else approach(ctx, parts, travel, x, y);
    ctx.restore();
    return travel < 7 ? "rising" : "standing";
  }
  changeRecord.preload = ensureSheet;
  return changeRecord;
}
