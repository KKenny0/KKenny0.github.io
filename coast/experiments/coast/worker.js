import { cut, gaze, joint, place } from "./articulation.js";
import { hold, mix, periods, ramp } from "./gestures.js";

const eyes = [
  [38, 53, 0],
  [59, 52, -0.06],
];

function jacket(typing, raised) {
  const body = cut(
    typing,
    [
      38, 97, 38, 84, 44, 78, 50, 74, 66, 71, 74, 75, 84, 80, 87, 92, 80, 107,
      38, 107,
    ],
  );
  const cloth = body.getContext("2d");
  cloth.drawImage(raised, 40, 85, 13, 23, 40, 85, 13, 23);
  cloth.drawImage(typing, 52, 90, 23, 4, 52, 93, 23, 15);
  cloth.drawImage(typing, 61, 87, 13, 8, 61, 87, 13, 8);
  cloth.fillStyle = "#2b1b1b";
  cloth.fillRect(39, 107, 40, 2);
  return body;
}

function sleeve(typing) {
  const arm = cut(
    typing,
    [44, 78, 40, 83, 40, 94, 33, 96, 29, 101, 27, 105, 21, 101, 21, 87, 34, 80],
  );
  const fill = arm.getContext("2d");
  fill.globalCompositeOperation = "destination-over";
  fill.fillStyle = "#454e6b";
  fill.fill(new Path2D("M22 98L36 85L40 87L32 102L28 104L23 102Z"));
  fill.fillStyle = "#303950";
  fill.fill(new Path2D("M21 98L36 82L42 86L40 95L30 105L25 105L21 101Z"));
  fill.fillStyle = "#301c1a";
  fill.fill(new Path2D("M19 98L36 81L43 85L42 95L31 107L24 107L19 102Z"));
  return joint(arm, 39, 86, 26, 101);
}

function rolledCuff(typing) {
  const fabric = cut(
    typing,
    [73, 96, 78, 95, 83, 95, 89, 99, 90, 105, 87, 109, 75, 109, 75, 102],
  );
  const fill = fabric.getContext("2d");
  fill.globalCompositeOperation = "destination-over";
  fill.fillStyle = "#323955";
  fill.fill(new Path2D("M73 97L81 96L87 97L89 101L88 106L86 108H74Z"));
  fill.fillStyle = "#291815";
  fill.fill(
    new Path2D("M72 96L79 94L86 95L90 99L91 104L88 109L84 110L73 109Z"),
  );
  return joint(fabric, 84, 102, 74, 102);
}

function drawPen(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle - 0.57);
  ctx.fillStyle = "#321e18";
  ctx.fillRect(-2, -19, 5, 29);
  ctx.fillRect(-1, 10, 3, 3);
  ctx.fillStyle = "#4a4249";
  ctx.fillRect(-1, -18, 3, 26);
  ctx.fillStyle = "#827270";
  ctx.fillRect(-1, -16, 1, 22);
  ctx.fillStyle = "#ecb760";
  ctx.fillRect(-1, -17, 2, 3);
  ctx.fillRect(-1, 8, 3, 2);
  ctx.restore();
}

function writing(t, watch) {
  const mark = t >= 174 ? 0 : Math.min(42, t);
  const line = mark % 16;
  const row = Math.floor(mark / 16);
  const stroke = Math.min(line / 11, 1);
  const lift = Math.sin(Math.PI * ramp(line, 11, 16));
  const pause = hold(t, 43, 63, 9);
  const setDown = hold(t, 53, periods.working, 9);
  const raised = Math.max(lift, Math.abs(watch));
  const x = mix(32 + stroke * 8 * (1 - ramp(line, 11, 16)), 27, pause);
  const y = mix(102 + row * 2 - raised * 4, 86, pause);
  return {
    x: Math.round(mix(x, 14, setDown)),
    y: Math.round(mix(y, 130, setDown)),
    angle: mix(0.08 * Math.sin(line * 1.4) - 0.18 * pause, 1.49, setDown),
    reach: hold(t, 62, 174, 10),
    row,
    stroke,
  };
}

function coffee(t) {
  const reach = hold(t, 164, 230, 12);
  const lift = hold(t, 178, 216, 13);
  const sip = hold(t, 191, 204, 5);
  const lean = Math.round(22 * reach * (1 - lift) + 5 * lift);
  const x = Math.round(mix(157, 57, lift) - 3 * sip);
  const y = Math.round(mix(111, 78, lift) - 7 * Math.sin(lift * Math.PI) - 3 * sip);
  const handle = -1 + 2 * ramp(lift, .12, .72);
  return { x, y, reach, lift, sip, lean, handle };
}

function mug(ctx, { oval, path }, cup, time) {
  const { x, y, lift, sip, handle } = cup;
  oval(157, 123, 16, 4, "#4d231643", null);
  if (lift < 1) oval(x, 124, 11 - 7 * lift, 2, "#54271951", null);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.33 * sip);
  const edge = 14 * handle;
  const arc = [6 * handle, -6, edge, -6, edge + 2 * handle, -3, edge, 5, 6 * handle, 5];
  path("#351e17", arc, 5);
  path("#e0c6a2", arc, 2);
  path("#ecd6b2", [-10, -10, 10, -10, 9, 9, 6, 12, -6, 12, -10, 9]);
  ctx.fillStyle = "#fff0d4";
  ctx.fillRect(-9, -9, 12, 17);
  ctx.fillStyle = "#c9a988";
  ctx.fillRect(6, -8, 3, 17);
  ctx.fillStyle = "#fff8df";
  ctx.fillRect(-7, -5, 2, 11);
  oval(0, -10, 10, 3.5, "#fff0d5");
  oval(0, -9, 7.5, 1.8, "#75401e", null);
  if (!lift) {
    for (const delay of [0, 17, 29]) {
      const age = (time + delay) % 46;
      const drift = Math.round(3 * Math.sin(age / 5));
      ctx.globalAlpha = .5 * (1 - age / 46);
      path("#fff8df", [drift, -13 - age, drift + 2, -17 - age, drift - 1, -20 - age], 1.6);
    }
  }
  ctx.restore();
}

function mouse(ctx, { oval, path }, tick) {
  const use = hold(tick, 115, 140, 7);
  const slide = hold(tick, 122, 133, 4);
  const click = hold(tick, 126, 129, 1);
  const x = Math.round(104 + 5 * slide);
  const y = Math.round(126 - 6 * slide);
  oval(x + 2, y + 4, 10, 3, "#57302375", null);
  oval(x, y, 8, 6, "#74675c", "#392822");
  oval(x - 1, y - 1, 7, 4, "#ddd5c4", null);
  path("#806b57", [x - 3, y - 4, x - 1, y], 1.5);
  return { x, y, use, click };
}

export function deskWorker(ctx, shapes, frames, keys) {
  const { oval, path } = shapes;
  const interior = document.querySelector("#interior");
  let cupTarget;
  const [writingPose, raised, typing, thinking] = frames;
  const body = jacket(typing, raised);
  const head = cut(
    typing,
    [0, 0, 114, 0, 114, 70, 76, 70, 66, 74, 58, 76, 48, 76, 38, 72, 0, 72],
  );
  const nearSleeve = sleeve(typing);
  const farSleeve = joint(
    cut(typing, [75, 78, 96, 82, 96, 109, 76, 109, 75, 96, 73, 93]),
    77,
    85,
    84,
    102,
  );
  const cuff = rolledCuff(typing);
  const penHand = cut(
    writingPose,
    [
      31, 106, 31, 101, 34, 96, 37, 94, 43, 94, 49, 97, 51, 101, 48, 106, 43,
      109, 35, 109,
    ],
  );
  const leftHand = cut(
    typing,
    [28, 108, 28, 102, 32, 97, 37, 95, 44, 95, 49, 100, 50, 106, 46, 109],
  );
  const rightHand = cut(
    typing,
    [
      51, 107, 52, 101, 58, 95, 63, 94, 71, 97, 75, 101, 75, 107, 71, 110, 54,
      110,
    ],
  );
  const palm = cut(
    thinking,
    [26, 70, 30, 65, 34, 66, 46, 74, 46, 80, 42, 91, 33, 89, 35, 79, 28, 75],
  );

  function keyboard(slide) {
    const x = Math.round(mix(77, 18, slide));
    const y = Math.round(mix(108, 102, slide));
    oval(x + 35, y + 15, 34, 3, "#45211466", null);
    if (keys.naturalWidth) ctx.drawImage(keys, x, y, 68, 16);
  }

  function hands(t, pen, shift, support, slide, pointer, cup, time) {
    const typing = hold(t, 79, 118, 5);
    const { reach } = pen;
    const beat = Math.sin(t * 1.7) * typing;
    const leftTap = Math.max(0, -beat);
    const rightTap = Math.max(0, beat);
    const baseX = Math.round(
      64 +
        26 * (1 - slide) * hold(t, 59, 181, 6) -
        5 * slide +
        typing * 2 * Math.cos(t * 0.34),
    );
    const baseY = Math.round(
      104 + 3 * rightTap + 4 * (1 - slide) * hold(t, 59, 181, 6),
    );
    const grip = 13 * cup.handle;
    const rightX = Math.round(mix(mix(baseX, pointer.x, pointer.use), cup.x + grip, cup.reach));
    const rightY = Math.round(mix(mix(baseY, pointer.y - 5 + 2 * pointer.click, pointer.use),
      cup.y, cup.reach) - 7 * Math.sin(cup.reach * Math.PI));
    const elbowX = 84 + shift + Math.round((rightX - shift - 64) * .36 + 5 * cup.lift);
    const elbowY = 102 + Math.round(8 * pointer.use - 4 * cup.lift);
    const wristX = mix(rightX + 9, rightX - 7, ramp(rightX - elbowX, -8, 8));
    farSleeve(ctx, 77 + shift, 85, elbowX, elbowY);
    cuff(ctx, elbowX, elbowY, wristX, rightY - 2);
    const holding = cup.reach > .88;
    if (holding) oval(rightX, rightY, 7, 7, "#faad73");
    mug(ctx, shapes, cup, time);
    if (holding) {
      const fingers = Math.abs(cup.handle);
      const thumb = rightX - 2 * cup.handle;
      if (fingers > .35) {
        oval(rightX, rightY + 2, 5 * fingers, 3, "#faad73", "#703c24");
        path("#ac5734", [rightX - 3 * fingers, rightY + 2, rightX + 3 * fingers, rightY + 2], 1);
        oval(thumb, rightY - 3, 5 * fingers, 3, "#ffca90", "#703c24");
      }
    } else {
      place(ctx, rightHand, 63, 102, rightX, rightY, .1 * rightTap + .18 * pointer.use);
    }

    const handX = mix(pen.x, 35 + typing * 3 * Math.cos(t * 0.52), reach);
    const handY =
      mix(pen.y, 104 + 3 * leftTap, reach) - 8 * Math.sin(reach * Math.PI);
    const x = Math.round(mix(handX, 42, support) + shift * reach);
    const release = reach ? 1 - ramp(reach, 0, 0.48) : 0;
    const y = Math.round(mix(handY, 74, support) - 3 * release);
    const extend = ramp(y, 100, 130);
    const elbow = Math.round(23 + 7 * support + shift - 6 * extend);
    const height = Math.round(102 + 7 * extend);
    const angle = reach ? 0.52 * release : pen.angle;
    const lift = ramp(102 - y, 0, 14);
    const penWristX = mix(x - 4 * Math.cos(angle), x + support, lift);
    const penWristY = mix(y - 5 * Math.sin(angle), y + 6 + 2 * support, lift);
    nearSleeve(ctx, 39 + shift, 86, elbow, height);
    cuff(ctx, elbow, height, penWristX, penWristY);
    if (!reach) {
      drawPen(ctx, pen.x, pen.y, pen.angle);
      place(ctx, penHand, 40, 101, x, y, angle);
    } else if (support > 0.42) {
      place(ctx, palm, 39, 75, x, y, 0.52 * (support - 1));
    } else {
      place(
        ctx,
        leftHand,
        38,
        102,
        x,
        y,
        -0.12 * leftTap - 1.1 * support + angle,
      );
    }
  }

  return (time, watch) => {
    const tick = time % periods.working;
    const t = tick - Math.min(66, Math.max(0, tick - 163));
    const cup = coffee(tick);
    const screen = hold(t, 44, 179, 10);
    const support = hold(tick, 134, 164, 10);
    const slide = hold(t, 65, 177, 12);
    const glance = hold(t, 54, 70, 7) + hold(t, 166, 182, 7);
    const shift = Math.round(-2 * screen - 2 * support - 2 * glance + cup.lean);
    const breath = Math.round(Math.sin(time * 0.16) * (1 - support));
    const pen = writing(t, watch);
    ctx.save();
    ctx.translate(480, 542);
    ctx.imageSmoothingEnabled = false;
    if (interior.naturalWidth) {
      const scale = interior.naturalWidth / 1536;
      ctx.drawImage(interior, 665 * scale, 640 * scale, 36 * scale, 16 * scale, 144, 94, 36, 16);
      ctx.drawImage(interior, 584 * scale, 653 * scale, 37 * scale, 16 * scale, 144, 111, 37, 16);
      path("#381709", [144, 109, 181, 112], 1.8);
      path("#fec078", [144, 110, 181, 113], 1);
    }
    if (!cupTarget?.isConnected) cupTarget = document.querySelector(".desk-cup");
    if (cupTarget && (cup.reach || cupTarget.style.translate)) {
      const next = cup.lift ? (cup.x - 157) + "px " + (cup.y - 111) + "px" : "";
      if (cupTarget.style.translate !== next) cupTarget.style.translate = next;
    }
    oval(56, 107, 42, 4, "#4729185c", null);
    for (let i = 0; i <= pen.row; i++) {
      ctx.fillStyle = "#995d36ad";
      const width = i < pen.row || t >= 43 ? 9 : Math.round(pen.stroke * 9);
      ctx.fillRect(39, 113 + 2 * i, width, 1);
    }
    if (pen.reach) drawPen(ctx, pen.x, pen.y, pen.angle);
    keyboard(slide);
    const pointer = mouse(ctx, shapes, tick);
    ctx.drawImage(body, shift, 0);
    ctx.save();
    ctx.translate(
      57 + shift + Math.round(6 * watch),
      75 + breath + Math.round(2 * (1 - screen)),
    );
    ctx.rotate(
      -0.13 * (1 - screen) + 0.1 * support + 0.17 * watch - 0.08 * glance +
        .14 * cup.sip - .08 * cup.reach,
    );
    ctx.translate(-57, -75);
    ctx.drawImage(head, 0, 0);
    const blink = hold(time % 57, 16, 20, 2);
    const attention = Math.abs(watch);
    const down = Math.max(1 - screen, glance, cup.reach - cup.lift, pointer.use * .5);
    if (down || blink || attention || cup.sip) {
      const open = (1 - blink) * (1 - 0.32 * down);
      gaze(
        ctx,
        eyes,
        watch ? 2 * watch : mix(mix(pen.stroke - 1, -1.5, screen), 2, cup.reach - cup.lift),
        1.6 * down,
        mix(open, 1, attention) * (1 - cup.sip),
      );
    }
    ctx.restore();
    hands(t, pen, shift, support, slide, pointer, cup, time);
    ctx.restore();
  };
}
