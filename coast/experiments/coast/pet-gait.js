import { mix, ramp } from "./gestures.js";

function cutout(points) {
  const mask = new Path2D();
  mask.rect(0, 0, 1536, 1024);
  mask.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) mask.lineTo(points[i], points[i + 1]);
  mask.closePath();
  return mask;
}

const study = cutout([762, 355, 766, 350, 798, 329, 804, 335, 772, 358, 772, 430, 763, 430]);
const gallery = cutout([932, 408, 940, 406, 1057, 427, 1057, 436, 942, 416, 941, 485, 932, 485]);
const stairs = cutout([747, 709, 797, 614, 806, 613, 807, 621, 757, 715, 757, 768, 747, 768]);
const partition = cutout([736, 770, 759, 763, 805, 647, 814, 646, 814, 712, 763, 821, 736, 815]);
const desk = cutout([510, 644, 668, 653, 676, 657, 673, 730, 617, 798, 510, 788]);
const corridor = cutout([868, 488, 919, 484, 919, 663, 894, 675, 868, 636]);
const railPosts = [[766, 692, 725], [779, 668, 699], [791, 644, 675], [801, 620, 650]]
  .map(([x, y, bottom]) => cutout([x - 2, y, x + 3, y, x + 3, bottom, x - 2, bottom]));

export function behindRails(ctx, x, y) {
  if (x > 718 && x < 840 && y < 500) ctx.clip(study, "evenodd");
  if (x > 890 && y > 401 && y < 524) ctx.clip(gallery, "evenodd");
  if (x > 708 && x < 860 && y > 610) {
    ctx.clip(stairs, "evenodd");
    ctx.clip(partition, "evenodd");
    for (const post of railPosts) ctx.clip(post, "evenodd");
  }
  if (x < 717 && y > 620) ctx.clip(desk, "evenodd");
  if (x > 826 && x < 890 && y > 482 && y < 678) ctx.clip(corridor, "evenodd");
}

function stepFoot(point, front, right, feline) {
  const { span, phase, climb } = point;
  const offset = right ? 0.1 : 0;
  const start = (front ? 0 : feline ? 0.44 : 0.35) + offset;
  const end = (front ? 0.49 : 0.9) + offset;
  const swing = ramp(phase, start, end);
  const probe = front && climb < 0 ? Math.sin(Math.PI * Math.min(1, swing * 2)) : 0;
  const push = !front && climb > 0 ? Math.sin(Math.PI * swing) : 0;
  const lift = Math.sin(swing * Math.PI) * (feline ? 5 : 6) + 2 * push;
  const depth = (front ? -climb : climb) * 2;
  return {
    x: mix(span.x, span.u, swing) - point.x,
    y: mix(span.y, span.v, swing) - point.y + depth + 2 * probe,
    lift,
  };
}

function floorFoot(pet, trip, front, right) {
  const { path, index, stride } = trip;
  const { cycle } = pet;
  const offset = (front ? 0 : cycle / 4) + (right ? 0 : cycle / 2);
  const beat = (stride + offset) % cycle;
  const push = index - beat + cycle / 4;
  const swing = ramp(beat, cycle / 2, cycle);
  const at = (t) => path[Math.min(path.length - 1, Math.max(0, Math.round(t)))];
  const a = at(push);
  const b = at(push + cycle);
  return {
    x: mix(a.x, b.x, swing) - path[index].x,
    y: mix(a.y, b.y, swing) - path[index].y,
    lift: 5 * Math.sin(Math.PI * swing),
  };
}

function paw(ctx, actors, x, y, foot, near, feline, bend) {
  const toeX = Math.round(x + foot.x);
  const toeY = Math.round(foot.y - foot.lift);
  if (foot.lift < 0.2) actors.oval(toeX, toeY, 5, 1.5, "#481f147c", null);
  const hock = Math.round(mix(x, toeX, 0.5)) + bend;
  const middle = Math.round(mix(y, toeY - 3, 0.52) - foot.lift / 3);
  const points = [x, y, hock, middle, toeX - 1, toeY - 3, toeX + 1, toeY - 3];
  const width = feline ? 6 : 5;
  actors.path("#5a362a", points, width + 1.8);
  actors.path(near ? "#deb69a" : "#aa7c67", points, width);
  actors.path(near ? "#ffead3" : "#d6af91", points, width - 2);
  actors.path(near ? "#e6b796" : "#b7886d", [x, y, hock, middle], width - 1);
  ctx.fillStyle = near ? "#fff0da" : "#e9c9aa";
  ctx.fillRect(toeX - 2, toeY - 4, 5, 2);
}

function tail(ctx, actors, x, y, length, drift) {
  const points = [
    x,
    y,
    x + 5,
    y + length * 0.3,
    x + 6 + drift,
    y + length * 0.72,
    x + drift,
    y + length,
  ];
  actors.path("#4a302c", points, 10);
  actors.path("#85665c", points, 8);
  for (let i = 0; i < 6; i += 2) {
    const sx = points[i];
    const sy = points[i + 1];
    const ex = points[i + 2];
    const ey = points[i + 3];
    actors.path(
      i === 2 ? "#d39970" : "#604a48",
      [mix(sx, ex, 0.4), mix(sy, ey, 0.4), ex, ey],
      8,
    );
    actors.path(
      i === 2 ? "#edb588" : "#927670",
      [sx - 2, sy + 1, ex - 2, ey - 1],
      2,
    );
  }
}

function back(ctx, actors, sheets, feline, lean, bob, stride) {
  const { oval, path } = actors;
  const sway = Math.round(2 * Math.sin(stride * 0.8));
  ctx.save();
  ctx.translate(lean, bob);
  if (feline) {
    path("#76564f", [-14, -42, -15, -53, -6, -47, 6, -47, 13, -54, 14, -39]);
    path("#d89975", [-13, -50, -9, -47, -12, -45], 2);
    oval(0, -39, 15, 11, "#886b60", "#533730");
    path("#d69a73", [-5, -47, -3, -43, 2, -41, 4, -45], 4);
    path("#b38b77", [9, -45, 11, -39, 8, -36], 2);
  } else {
    ctx.drawImage(sheets[1], 190, 17, 59, 32, -26, -52, 52, 28);
    oval(0, -36, 14, 12, "#633a2a", null);
    for (let i = -9; i <= 9; i += 3)
      path(
        i % 2 ? "#8f5a3f" : "#a8714f",
        [i, -45, i - 2, -41, i + 1, -38],
        1.5,
      );
  }
  ctx.restore();
  ctx.save();
  ctx.translate(Math.round(lean / 2), bob);
  oval(0, -24, 15, 17, feline ? "#ffe1c5" : "#75432f", "#512e27");
  ctx.beginPath();
  ctx.ellipse(0, -24, 14.5, 16.5, 0, 0, 2 * Math.PI);
  ctx.clip();
  if (feline) ctx.drawImage(sheets[0], 295, 207, 36, 29, -16, -42, 32, 34);
  else ctx.drawImage(sheets[0], 302, 43, 29, 19, -15, -42, 31, 36);
  ctx.restore();
  if (feline) tail(ctx, actors, 2, -19, 22, sway);
  else {
    ctx.save();
    ctx.translate(0, -17);
    ctx.rotate(0.1 * sway);
    ctx.drawImage(sheets[0], 314, 29, 30, 27, -12, -23, 28, 27);
    ctx.restore();
  }
}

export function walk(ctx, actors, sheets, pet, trip, tile) {
  const feline = trip.home === "basket";
  const point = trip.path[trip.index];
  const { climb, phase, dx, dy } = point;
  const diagonal = sheets[2];
  if (
    !feline &&
    !climb &&
    dy > Math.abs(dx) * 0.55 &&
    dy < Math.abs(dx) * 1.8 &&
    diagonal.naturalWidth
  ) {
    ctx.save();
    ctx.scale(Math.sign(dx), 1);
    ctx.drawImage(diagonal, (trip.stride % 8) * 42, 0, 42, 42, -30, -58, 60, 60);
    ctx.restore();
    return;
  }
  const depth = climb || Math.abs(dy) > Math.abs(dx) * 1.15;
  const facing = trip.heading;
  const stride = (trip.stride * 2 * Math.PI) / pet.cycle;
  const lift = climb ? Math.sin(Math.PI * phase) : 0;
  const bounce = Math.sin(stride * 2) * 1.3 - lift * (feline ? 1 : 3) - climb * lift * 1.4;
  const lean = Math.round((10 * dx) / Math.hypot(dx, dy));
  function contact(front, right) {
    const foot = climb
      ? stepFoot(point, front, right, feline)
      : floorFoot(pet, trip, front, right);
    const near = depth ? front === dy > 0 : right;
    const side = right ? 1 : -1;
    const joint = front ? 1 : -1;
    const x = depth
      ? (tile.step ? 6 : 8) * side + Math.round(joint * lean * 0.6)
      : joint * facing * 12 + side * 2;
    if (!climb)
      foot.y += depth
        ? near
          ? 3
          : -6
        : side - 2 + Math.round((5 * joint * dy) / Math.hypot(dx, dy));
    return {
      near,
      x,
      foot,
      bend: depth ? side * 2 : (front ? -2 : 3) * facing,
    };
  }
  const feet = [
    contact(true, false),
    contact(false, false),
    contact(true, true),
    contact(false, true),
  ];
  const low = Math.max(...feet.map(({ foot }) => foot.y - foot.lift));
  const bob = Math.round(bounce + (depth ? Math.max(0, low - 3) * 0.58 : 0));
  for (const near of [false, true]) {
    for (const leg of feet) {
      if (leg.near !== near) continue;
      const y = (near ? -15 : -20) + bob;
      paw(ctx, actors, leg.x, y, leg.foot, near, feline, leg.bend);
    }
  }
  if (depth) {
    const center = Math.round(lean * 0.55);
    if (tile.step) {
      const { sheet, row, column } = tile.step;
      ctx.drawImage(sheet, column * 64, row * 64, 64, 49, center - 38, bob - 71, 76, 58);
      return;
    }
    if (dy < 0) back(ctx, actors, sheets, feline, center, bob, trip.stride);
    else {
      const drop = bob + Math.round(lift * 2);
      ctx.save();
      ctx.translate(center, drop);
      ctx.rotate(lean * 0.018);
      actors.oval(-2, -21, feline ? 14 : 12, 12, "#e5b697", "#6d4434");
      ctx.beginPath();
      ctx.rect(-29, -54, 58, 32);
      ctx.ellipse(-1, -23, 15, 13, 0, 0, 2 * Math.PI);
      ctx.clip();
      ctx.drawImage(
        sheets[1],
        176,
        feline ? 264 : 0,
        88,
        88,
        -Math.round(pet.size / 2),
        -Math.round(pet.size * 0.86),
        pet.size,
        pet.size,
      );
      ctx.restore();
    }
    return;
  }
  const tilt =
    facing * ((0.15 * dy) / Math.hypot(dx, dy) + Math.sin(stride) * 0.044);
  ctx.save();
  ctx.translate(0, bob);
  ctx.transform(1, tilt, 0, 1, 0, 0);
  const { sheet, origin, row, left, top, scale } = tile;
  const height = Math.round(61 * scale);
  ctx.drawImage(sheet, origin, row * 88, 88, 61, left, top, pet.size, height);
  if (feline) {
    const start = facing < 0 ? 72 : 0;
    ctx.drawImage(
      sheet,
      origin + start,
      row * 88 + 61,
      16,
      11,
      left + Math.round(start * scale),
      top + height,
      Math.round(16 * scale),
      Math.round(11 * scale),
    );
  }
  ctx.restore();
}

export function sitOnStep(ctx, actors, sheets, t, responding) {
  const drift = Math.round(2 * Math.sin(t * 0.11) + Math.sin(t * 0.23));
  const breath = Math.round(Math.sin(t * 0.14));
  const ear = t % 61 < 3 || responding > 18 ? 2 : 0;
  tail(ctx, actors, 14, -9, 31, drift);
  actors.path("#b08063", [-9, -37, -1, -36, 8, -31, 10, -18, -8, -15]);
  actors.oval(6, -11, 13, 10, "#f1c5a1", "#654339");
  actors.oval(5, -4, 10, 3, "#ffe5ca", "#96654e");
  ctx.drawImage(sheets[1], 221, 469, 27, 33, -4, -37, 24, 29);
  ctx.drawImage(sheets[0], 298, 211, 18, 17, -2, -30, 14, 15);
  ctx.drawImage(sheets[1], 201, 308, 29, 32, -19, -28, 25, 28);
  if (responding && responding < 19 && responding > 2) {
    ctx.drawImage(sheets[1], 197, 282, 44, 43, -25, -53 - breath, 38, 37);
  } else {
    ctx.drawImage(sheets[0], 181, 202, 38, 36, -29, -49 - breath, 34, 32);
    if (ear)
      ctx.drawImage(sheets[0], 192, 202, 19, 9, -19, -49 - breath - ear, 17, 9);
  }
}

export function watchFromStep(ctx, sheet, scale, frame, age, still) {
  const blink = !still && (age === 29 || age === 30 || age === 88);
  const breath = still ? 0 : Math.round(Math.sin(frame * 0.19));
  const lower =
    6 * (ramp(age, 37, 45) - ramp(age, 71, 78) + ramp(age, 109, 117));
  const head = 1 + Math.round(lower) - breath;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-44, -76);
  ctx.drawImage(sheet, 264, 235, 88, 29, 0, 59, 88, 29);
  ctx.drawImage(sheet, 318, 211, 34, 24, 54, 35, 34, 24);
  ctx.translate(0, head);
  ctx.drawImage(sheet, 264, 176, 54, 59, 0, 0, 54, 59);
  for (const x of [29, 41]) {
    ctx.fillStyle = "#2c1819";
    ctx.fillRect(x - 2, 49, 5, 2);
    if (blink || lower > 4) continue;
    ctx.fillStyle = "#150f16";
    ctx.fillRect(x - 1, 48, 3, 5);
    ctx.fillRect(x - 2, 49, 5, 3);
    ctx.fillStyle = "#fff1d8";
    ctx.fillRect(x - 1, 49, 1.6, 1.5);
    ctx.fillStyle = "#b98062";
    ctx.fillRect(x + 1, 51, 1, 1);
  }
  ctx.restore();
}
