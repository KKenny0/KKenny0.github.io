import { arm, cut, gaze, place, turnPoint } from "./articulation.js";
import { hold, mix, periods, ramp } from "./gestures.js";

const sideEye = [[111, 51, -0.1]];
const frontEyes = [
  [96, 53, -0.18],
  [112, 49, -0.2, 0.7],
];
const hip = [95, 120];
const shelf = [166, 97];

function turningProfile(back, side) {
  const hair = cut(
    back,
    [30, 0, 96, 0, 105, 23, 94, 36, 90, 55, 83, 64, 90, 83, 77, 82, 30, 69],
  );
  const face = cut(
    side,
    [64, 25, 78, 14, 110, 15, 139, 37, 139, 83, 98, 80, 90, 77, 76, 81, 64, 73],
  );
  const paint = hair.getContext("2d");
  paint.globalCompositeOperation = "destination-over";
  paint.drawImage(face, 64, 0, 75, 83, 75, 0, 60, 83);
  return hair;
}

function portrait(drinking) {
  const head = cut(
    drinking,
    [
      35, 0, 139, 0, 139, 47, 123, 47, 120, 55, 111, 58, 106, 64, 110, 72, 107,
      76, 95, 79, 60, 79, 35, 60,
    ],
  );
  const face = head.getContext("2d");
  face.fillStyle = "#321914";
  face.fill(new Path2D("M106 59L115 55L119 59V68L111 76L101 79H95Z"));
  face.fillStyle = "#ffca90";
  face.fill(new Path2D("M104 59L114 56L116 60V67L108 74L98 77H91L97 68Z"));
  face.fillStyle = "#3a201c";
  face.fill(new Path2D("M108 54L111 55L117 54L120 49L120 54L116 57L111 58Z"));
  face.fillStyle = "#dd8758";
  face.fillRect(104, 66, 4, 1);
  return head;
}

function jersey(drinking, stretch) {
  const shirt = cut(
    stretch,
    [79, 87, 85, 82, 102, 83, 112, 89, 117, 120, 108, 121, 72, 120, 75, 97],
  );
  const paint = shirt.getContext("2d");
  paint.globalCompositeOperation = "destination-over";
  paint.fillStyle = "#306a6a";
  paint.fill(
    new Path2D("M75 89L85 82L105 82L115 89L114 101L117 121L72 121L75 103Z"),
  );
  paint.fillStyle = "#2e1712";
  paint.fill(
    new Path2D("M73 88L84 80H106L117 88L117 102L119 123L72 123L70 120L73 101Z"),
  );
  paint.globalCompositeOperation = "source-over";
  paint.fillStyle = "#301912";
  paint.fill(new Path2D("M85 72L101 72L104 84L100 89L91 88L84 83Z"));
  paint.fillStyle = "#e39352";
  paint.fill(new Path2D("M87 72L99 72L101 84L99 86L92 85L87 82Z"));
  paint.drawImage(drinking, 86, 82, 15, 8, 87, 82, 15, 8);
  return shirt;
}

function facePose(t, watch, lift, lean, drink, swallow, wipe) {
  const back = hold(t, 5, 58, 8);
  const front = hold(t, 54, 129, 8);
  const peek = Math.abs(watch);
  const tilt =
    -0.08 * Math.sin((t - 87) * 0.16) * lift -
    0.14 * drink +
    1.5 * lean +
    (0.36 - 0.16 * front) * peek -
    0.05 * swallow -
    0.08 * back + .12 * wipe;
  const neck = [
    95 + Math.round(39 * lean + 3 * back + 5 * watch),
    79 - Math.round(3 * lift + drink) + Math.round(2 * peek),
  ];
  return { back, front, neck, tilt };
}

function legMotion(ctx, legs, stance) {
  const foot = Math.round(8 - 11 * stance);
  const lift = Math.round(4 * Math.sin(Math.PI * stance));
  ctx.drawImage(legs.right, 3, 0);
  place(ctx, legs.left, 79, 147, 79 + foot, 147 - lift, (0.1 * lift) / 4);
  ctx.drawImage(legs.shorts, Math.round(4 - 3 * stance), 0);
}

function markerMotion(ctx, parts, hand, sleeve, shoulder, t) {
  const raise = hold(t, 5, 58, 13);
  const press = hold(t, 17, 46, 6);
  const stroke = ramp(t, 24, 28);
  const finish = ramp(t, 28, 35);
  const x = 144 + 5 * stroke + 10 * finish;
  const y = 42 + 5 * stroke - 11 * finish;
  if (stroke) {
    const points = [144, 42, 144 + 5 * stroke, 42 + 5 * stroke];
    if (finish) points.push(x, y);
    ctx.save();
    ctx.globalAlpha = 1 - ramp(t, 45, 53);
    parts.path("#18675c", points, 2.5);
    ctx.restore();
  }
  const arc = Math.sin(Math.PI * raise);
  const angle = (1 - ramp(raise, 0, 0.8)) * 2;
  const wrist = [
    mix(115, x - 16 - 3 * (1 - press), raise) + 9 * arc,
    mix(120, y + 20 + 7 * (1 - press), raise) - 2 * arc,
  ];
  const elbow = [
    mix(116, wrist[0] - 7, raise) + 8 * arc,
    mix(109, 84 + 0.5 * (y - 42), raise) + 4 * arc,
  ];
  arm(ctx, sleeve, shoulder, elbow, wrist, 1);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(...wrist);
  ctx.rotate(angle);
  const grip = 0.66 + 0.34 * ramp(raise, 0, 0.6);
  ctx.scale(grip, grip);
  ctx.drawImage(hand, -133, -58);
  ctx.restore();
}

function bottlePose(t, mouth, sip, swallow) {
  const take = hold(t, 125, 196, 11);
  const raise = hold(t, 137, 184, 12);
  const angle = -1.19 * raise - 0.41 * sip - 0.07 * swallow;
  const [x, y] = turnPoint([0, 18], angle, mouth);
  const center = [
    mix(shelf[0], x, raise) + 3 * Math.sin(Math.PI * raise),
    mix(shelf[1], y, raise) - 5 * Math.sin(Math.PI * raise),
  ];
  return { center, angle, take, raise };
}

function bottleRack(ctx, { path, oval }, lift) {
  ctx.save();
  ctx.translate(...shelf);
  path("#b86d3b", [-17, 20, 14, 16, 22, 21, -10, 25]);
  path("#713f26", [-10, 25, 22, 21, 22, 24, -10, 29]);
  path("#e2a366", [-13, 20, 12, 17], 1);
  oval(0, 19, 9 - 4 * lift, 2, "#43201499", null);
  ctx.restore();
}

function drinkWater(ctx, flask, arms, shoulder, bottle) {
  const { center, angle, take, raise } = bottle;
  const [x, y] = turnPoint([-5, 4], angle, center);
  const reach = Math.sin(take * Math.PI);
  const wrist = [mix(119, x, take), mix(126, y, take) - 5 * reach];
  const elbow = [
    mix(117, 140 - 13 * raise, take) - 4 * reach,
    mix(110, 107 - 9 * raise, take) + 4 * reach,
  ];
  arm(ctx, arms.sleeve, shoulder, elbow, wrist, 0.95);
  const closed = take >= 0.93;
  if (!closed) place(ctx, arms.relaxed, 86, 125, ...wrist, -1.25 * take);
  else {
    ctx.save();
    ctx.translate(...center);
    ctx.rotate(angle);
    ctx.fillStyle = "#e99859";
    ctx.strokeStyle = "#321a14";
    ctx.lineWidth = 3;
    const palm = new Path2D(
      "M-10 6L-8 -3Q-6 -6 3 -5Q10 -6 11 2Q10 11 3 11L-6 11Z",
    );
    ctx.stroke(palm);
    ctx.fill(palm);
    ctx.restore();
  }
  if (flask.naturalWidth) place(ctx, flask, 9, 20, ...center, angle);
  if (!closed) return;
  ctx.save();
  ctx.translate(...center);
  ctx.rotate(angle);
  const fingers = new Path2D("M-11 0Q-9 -4 -3 -4L2 -3L4 0L3 7L-1 10H-7L-11 8Z");
  ctx.strokeStyle = "#351e16";
  ctx.lineWidth = 3;
  ctx.stroke(fingers);
  ctx.fillStyle = "#ef9e62";
  ctx.fill(fingers);
  ctx.fillStyle = "#ffd097";
  ctx.fill(new Path2D("M-11 2L-8 -2L0 -3L3 0L2 6L-4 8L-11 7Z"));
  ctx.fillStyle = "#dc8a53";
  ctx.fillRect(-3, 0, 6, 1);
  ctx.fillRect(-2, 4, 5, 1);
  ctx.fillStyle = "#ffe3b3";
  ctx.fillRect(-7, -2, 5, 1);
  ctx.fillStyle = "#47271e";
  ctx.fill(new Path2D("M6 -4L10 -3Q13 1 10 5L6 5L5 2Z"));
  ctx.fillStyle = "#ffc689";
  ctx.fillRect(7, -2, 3, 5);
  ctx.restore();
}

function relaxedHand(side) {
  const hand = cut(
    side,
    [
      80, 122, 91, 122, 92, 125, 93, 127, 94, 131, 92, 135, 89, 136, 82, 135,
      78, 133, 78, 127, 80, 124,
    ],
  );
  const paint = hand.getContext("2d");
  paint.globalCompositeOperation = "destination-over";
  paint.fillStyle = "#f3ab70";
  paint.fill(new Path2D("M81 122H91L94 128V133L90 136H82L78 133V127Z"));
  paint.fillStyle = "#331c16";
  paint.fill(new Path2D("M79 122H93L96 128V134L91 138H81L76 134V127Z"));
  return hand;
}

function stretchPose(side, amount, height) {
  const rise = ramp(amount, 0.22, 1);
  const shoulder = [95 + side * (14 + rise), 92 - 7 * rise - height];
  const upper = 2.52 * amount + 0.19 * Math.sin(Math.PI * amount);
  const lower =
    3.43 * Math.sin((amount * Math.PI) / 2) + 0.47 * Math.sin(amount * Math.PI);
  const elbow = turnPoint([0, 20 + 14 * amount], -side * upper, shoulder);
  const wrist = turnPoint([0, 14 + 23 * amount], -side * lower, elbow);
  const fold = Math.sin(Math.PI * ramp(amount, 0.03, 0.6));
  const sweep = Math.sin(Math.PI * ramp(amount, 0.43, 0.96));
  wrist[0] += side * (11 * sweep - 6 * fold);
  wrist[1] -= 5 * sweep + 6 * fold;
  return { side, shoulder, elbow, wrist, lower };
}

function stretchPalm(ctx, hands, pose, amount) {
  const { side, wrist, lower } = pose;
  if (amount < 0.36) {
    const open = ramp(amount, 0.08, 0.36);
    ctx.save();
    ctx.translate(...wrist);
    ctx.rotate(-side * (lower + 0.28 * open));
    ctx.scale(1 - open * 0.14, 1 + open * 0.14);
    ctx.drawImage(hands.relaxed, -86, -125);
    ctx.restore();
    return;
  }
  const left = side < 0;
  const angle = side * (1 - ramp(amount, 0.25, 1)) * (left ? 1.55 : 2.04);
  ctx.save();
  ctx.translate(...wrist);
  ctx.rotate(angle);
  const open = 0.55 + 0.45 * ramp(amount, 0.36, 0.78);
  ctx.scale(open + 0.18 * (1 - open), open + 0.5 * (1 - open));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    left ? hands.left : hands.right,
    left ? -55 : -110,
    left ? -31 : -24,
  );
  ctx.restore();
}

function wipeBrow(ctx, arms, shoulder, neck, tilt, t, raise) {
  const stroke = hold(t, 207, 224, 6);
  const brow = turnPoint([17 - 15 * stroke, -41], tilt, neck);
  const arc = Math.sin(raise * Math.PI);
  const wrist = [mix(81, brow[0], raise) + 29 * arc, mix(126, brow[1], raise)];
  const elbow = [
    mix(80, brow[0] - 22, raise) - 8 * arc,
    mix(113, brow[1] + 21, raise) + 18 * arc,
  ];
  arm(ctx, arms.sleeve, shoulder, elbow, wrist, 1);
  const angle = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) - Math.PI / 2;
  place(ctx, arms.relaxed, 86, 125, ...wrist, angle);
  ctx.save();
  ctx.translate(...wrist);
  ctx.rotate(angle);
  ctx.fillStyle = "#291b19";
  ctx.fillRect(-8, -10, 16, 12);
  ctx.fillStyle = "#b7c6c5";
  ctx.fillRect(-7, -9, 14, 10);
  ctx.fillStyle = "#f8ebd4";
  ctx.fillRect(-6, -8, 10, 8);
  ctx.fillStyle = "#43827c";
  ctx.fillRect(-7, -6, 14, 2);
  ctx.restore();
}

export function trainingRoutine(ctx, parts, frames, flask) {
  const [back, side, top, drink] = frames;
  const legs = {
    shorts: cut(top, [71, 118, 116, 118, 122, 145, 94, 146, 92, 143, 62, 146]),
    left: cut(top, [58, 144, 91, 144, 88, 182, 47, 182]),
    right: cut(top, [94, 143, 121, 143, 131, 182, 89, 182]),
  };
  const profiles = {
    side: cut(side, [34, 0, 140, 0, 140, 82, 98, 80, 90, 77, 76, 81, 34, 77]),
    turning: turningProfile(back, side),
    back: cut(
      back,
      [30, 0, 121, 0, 124, 42, 125, 63, 112, 76, 90, 84, 78, 83, 30, 69],
    ),
    front: portrait(drink),
  };
  const shirt = jersey(drink, top);
  const backShirt = cut(
    back,
    [72, 89, 81, 82, 91, 81, 106, 75, 114, 89, 118, 124, 72, 124],
  );
  const arms = {
    sleeve: cut(
      side,
      [73, 108, 74, 93, 83, 82, 90, 84, 98, 90, 98, 108, 92, 109],
    ),
    relaxed: relaxedHand(side),
    left: cut(
      top,
      [
        46, 33, 42, 31, 48, 22, 54, 16, 62, 12, 75, 7, 76, 14, 74, 22, 69, 23,
        67, 21, 61, 26, 60, 33, 53, 35,
      ],
    ),
    right: cut(
      top,
      [
        76, 10, 82, 4, 100, 3, 112, 9, 118, 21, 115, 27, 107, 29, 102, 22, 101,
        18, 95, 18, 92, 21, 88, 18, 84, 18, 80, 20, 76, 17,
      ],
    ),
    marker: cut(
      back,
      [125, 55, 126, 42, 147, 31, 154, 37, 153, 46, 146, 53, 136, 64, 129, 62],
    ),
  };

  return (time, watch) => {
    const t = time % periods.training;
    const step = Math.max(hold(t, 5, 59, 8), hold(t, 71, 125, 10));
    const stretch = hold(t, 71, 125, 17);
    const extend = hold(t, 88, 108, 7);
    const breath = Math.round(Math.sin(time * 0.13));
    const lean = 0.2 * hold(t, 125, 196, 12) - 0.2 * hold(t, 137, 184, 11);
    const sip = hold(t, 144, 178, 7);
    const swallow = sip * Math.sin((t - 150) * 0.55);
    const wipe = hold(t, 196, 235, 11);
    const gazePose = facePose(t, watch, stretch, lean, sip, swallow, wipe);
    const { back: pivot, front, neck, tilt } = gazePose;
    const height = breath - Math.round(extend * 3);
    const mouth = turnPoint([28, -16], tilt, [neck[0], neck[1] + height]);
    const bottle = bottlePose(t, mouth, sip, swallow);
    const farShoulder = [111 + 39 * lean, 92 + height];
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(1140, 492);
    parts.oval(95, 180, 36, 5, "#58291477", null);
    parts.oval(81 - 11 * step, 179, 14, 3, "#4927118a", null);
    parts.oval(112, 179, 15, 3, "#4927118a", null);
    legMotion(ctx, legs, step);
    bottleRack(ctx, parts, bottle.raise);

    const far = stretch && stretchPose(1, stretch, extend * 3);
    if (far) arm(ctx, arms.sleeve, far.shoulder, far.elbow, far.wrist, 1);
    if (!stretch && !pivot) drinkWater(ctx, flask, arms, farShoulder, bottle);
    if (pivot)
      markerMotion(ctx, parts, arms.marker, arms.sleeve, farShoulder, t);
    ctx.save();
    ctx.translate(0, height);
    ctx.translate(...hip);
    ctx.rotate(lean);
    ctx.translate(-hip[0], -hip[1]);
    if (pivot > 0.6) ctx.drawImage(backShirt, 3, -1);
    else ctx.drawImage(shirt, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(neck[0], neck[1] + height);
    ctx.rotate(tilt);
    ctx.imageSmoothingEnabled = true;
    if (pivot > 0.72) ctx.drawImage(profiles.back, -89, -82);
    else if (pivot > 0.24) ctx.drawImage(profiles.turning, -92, -80);
    else {
      const quarter = front > 0.5;
      const eyes = quarter ? frontEyes : sideEye;
      ctx.translate(quarter ? -92 : -95, -79);
      ctx.drawImage(quarter ? profiles.front : profiles.side, 0, 0);
      const blink =
        Math.max(hold(time % 69, 61, 65, 2), stretch, sip, wipe) *
        (1 - Math.abs(watch));
      if (quarter || blink || watch || lean)
        gaze(ctx, eyes, watch ? 2 * watch : 1, 1 + Math.abs(watch), 1 - blink);
      if (t >= 183 && t < 207) {
        const drop = Math.round(9 * ramp(t, 184, 204));
        ctx.globalAlpha = hold(t, 183, 207, 4);
        parts.oval(96, 38 + drop, 2, 3, "#d7ffff", "#887c5c");
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    if ((stretch || pivot) && flask.naturalWidth)
      place(ctx, flask, 9, 20, ...shelf, 0);

    if (far) {
      const near = stretchPose(-1, stretch, extend * 3);
      stretchPalm(ctx, arms, far, stretch);
      arm(ctx, arms.sleeve, near.shoulder, near.elbow, near.wrist, 1);
      stretchPalm(ctx, arms, near, stretch);
    } else if (wipe) {
      wipeBrow(ctx, arms, [82, 92 + height], [neck[0], neck[1] + height], tilt, t, wipe);
    } else {
      const rest = Math.max(pivot, bottle.take);
      const shoulder = [82 + 38 * lean - 4 * pivot, 92 + height];
      const elbow = [80 + 15 * lean - 18 * rest, 113 - 6 * rest + height];
      const wrist = [81 - 4 * rest, 126 - 6 * rest + height];
      arm(ctx, arms.sleeve, shoulder, elbow, wrist, 1);
      place(ctx, arms.relaxed, 86, 125, ...wrist, -1.2 * rest);
    }
    ctx.restore();
  };
}
