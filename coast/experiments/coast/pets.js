import {
  featherMotion,
  pawStrike,
  fetchBall,
  farSide,
  playPaths,
} from "./pet-play.js";
import { ramp, hold } from "./gestures.js";
import { petFurniture } from "./pet-furniture.js";
import { behindRails, sitOnStep, walk, watchFromStep } from "./pet-gait.js";
import { createTravel } from "./pet-travel.js";
import { places } from "./pet-paths.js";
import { drawGesture, gestures, groundMotion, petArt, petGesture } from "./pet-life.js";
import { PETS_TEXT, getLang, onLangChange } from "./i18n.js";

const cat = {
  label: "摸摸三花猫",
  room: 1,
  row: 2,
  size: 77,
  bed: places.basket,
  play: playPaths.basket,
  cycle: 8,
};
const dog = {
  label: "摸摸吉娃娃",
  room: 3,
  row: 0,
  size: 74,
  bed: places.cushion,
  play: playPaths.cushion,
  cycle: 6,
};

const rise = [
  [-24, 0],
  [-19, 1],
  [-14, 2],
  [-11, 8],
  [-8, 16],
  [-6, 3],
  [-4, 9],
  [-2, 10],
  [0, 11],
];
const settle = [
  [2, 3],
  [5, 8],
  [10, 2],
  [15, 19],
  [22, 1],
  [Infinity, 0],
];
function poseAt(poses, tick) {
  return poses.find(([end]) => tick < end)[1];
}

function playFrame(pet, { age, home }) {
  const tick = age < 42 ? age - 10 : age + 30;
  const returning = tick >= 72;
  const step = returning ? tick - 72 : tick;
  const walking = step >= 0 && step < 12;
  const progress = Math.min(
    pet.play.ticks,
    Math.max(0, returning ? 12 - step : step),
  );
  const beat = Math.floor((step * 4) / pet.cycle);
  const pose = walking
    ? (returning ? 4 : 12) + (beat % 4)
    : tick < 0
      ? poseAt(rise, tick)
      : returning
        ? poseAt(settle, step - 12)
        : 9;
  const path = returning ? pet.play.back : pet.play.steps;
  const index = returning ? pet.play.ticks - progress : progress;
  const point = path[index];
  const gait = {
    home,
    path,
    index,
    stride: index,
    heading: returning ? -1 : 1,
  };
  return { ...point, point, pose, tick, walking, returning, gait };
}

function posture(pet, trip) {
  const { mode, age, at, home, stride, heading, index, path } = trip;
  if (mode === "play") return playFrame(pet, trip);
  const point = path[index];
  const walking =
    mode === "walk" && index > 0 && !point.waiting && !trip.yielding;
  const returning = heading < 0;
  const pressure =
    1 - ramp(Math.hypot(point.x - pet.bed[0], point.y - pet.bed[1]), 0, 25);
  let pose = 0;
  if (mode === "home") {
    if (pet === dog && age < 28) pose = 1;
    if (pet === cat && age >= 51 && age < 82) pose = 19;
  } else if (mode === "rise") {
    pose = poseAt(rise, age - (at === home ? 24 : 10));
  } else if (mode === "settle") {
    pose = poseAt(settle, age);
  } else if (walking) {
    const beat = Math.floor((stride * 4) / pet.cycle);
    pose = (returning ? 4 : 12) + (beat % 4);
  } else if (mode === "wait" || point.waiting || trip.yielding) {
    pose = age % 62 < 16 ? 10 : pet === dog ? 18 : 2;
  } else if (mode === "pause") {
    if (pet === dog && at === "shore") {
      pose = poseAt(
        [
          [5, 2],
          [9, 1],
          [45, 19],
          [71, 0],
          [91, 19],
          [102, 1],
          [117, 19],
          [Infinity, 0],
        ],
        age,
      );
    } else if (pet === cat) {
      pose = poseAt(
        [
          [5, 9],
          [15, 3],
          [21, 8],
          [47, 2],
          [52, 17],
          [57, 18],
          [62, 17],
          [67, 18],
          [72, 17],
          [90, 2],
          [104, 1],
        ],
        age % 104,
      );
    } else pose = age % 79 < 57 ? 2 : 18;
  } else if (mode === "walk" && index === 0 && path[1]?.dx) {
    pose = path[1].dx < 0 ? 9 : 11;
  } else pose = 10;
  return {
    x: point.x,
    y: point.y + Math.round(pressure * 2),
    pressure,
    pose,
    walking,
    returning,
    resting: mode === "home" || mode === "pause",
    tick: -Infinity,
    point,
    gait: trip,
  };
}

export function pets(
  world,
  hotspot,
  { viewport, showTip, alignTip },
  ctx,
  actors,
  reduced,
  refresh,
) {
  const { oval } = actors;
  const { basket, cushion, feather, ball } = petFurniture(ctx, actors);
  const sheetNames = ["pets.webp", "pet-actions.webp", "diagonal.webp"];
  const sheets = [null, null, null];
  function loadSheet(index) {
    if (!sheets[index]) {
      const sheet = new Image();
      sheet.decoding = "async";
      sheet.onload = refresh;
      sheet.onerror = () => {};
      sheet.src = new URL(sheetNames[index], import.meta.url).href;
      sheets[index] = sheet;
    }
    return sheets[index];
  }
  loadSheet(0);
  const travel = createTravel();
  const art = petArt(refresh);
  function create(pet, trip) {
    const feline = pet === cat;
    const labels = () => PETS_TEXT[getLang()];
    const target = hotspot(
      0,
      [0, 0, pet.size, 60],
      feline ? labels().catLabel : labels().dogLabel,
      () => command("touch"),
      "pet",
    );
    target.dataset.pet = feline ? "cat" : "dog";
    target.onpointerdown = (event) => {
      if (event.isPrimary && event.button === 0)
        target.setPointerCapture(event.pointerId);
    };
    let steps;
    let opposite;
    const bed = feline ? basket : cushion;
    const [homeX, homeY] = pet.bed;
    const toy = hotspot(
      pet.room,
      feline ? [520, 379, 59, 64] : [645, 752, 54, 53],
      feline ? labels().catToy : labels().dogToy,
      () => command("toy"),
      "pet-prop toy",
    );
    const nest = hotspot(
      pet.room,
      [homeX - 44, homeY - 14, 91, 45],
      feline ? labels().catNest : labels().dogNest,
      () => command("nest"),
      "pet-prop",
    );
    onLangChange(() => {
      const copy = labels();
      target.setAttribute("aria-label", feline ? copy.catLabel : copy.dogLabel);
      toy.setAttribute("aria-label", feline ? copy.catToy : copy.dogToy);
      nest.setAttribute("aria-label", feline ? copy.catNest : copy.dogNest);
    });
    let lastBall;
    let returningBall;
    let restFrame = -Infinity;
    let previous = 0;
    let lastStop;
    let reducedAction, timeout;
    let lastWidth, lastHeight, lastTransform, lastHidden, lastToy, lastNest;
    function clearFeedback() {
      clearTimeout(timeout);
      reducedAction = null;
    }
    reduced.addEventListener("change", clearFeedback);

    function command(action) {
      clearFeedback();
      const copy = labels();
      const away = trip.mode === "walk" || trip.at !== trip.home;
      let message;
      if (action === "touch")
        message = feline ? copy.catTouch : copy.dogTouch;
      else if (action === "toy")
        message = away
          ? (feline ? copy.catAway : copy.dogAway)
          : (feline ? copy.catPlay : copy.dogPlay);
      else
        message = away
          ? (feline ? copy.catReturning : copy.dogReturning)
          : (feline ? copy.catRest : copy.dogRest);
      if (reduced.matches) {
        reducedAction = action;
        if (action !== "touch") {
          travel.rest(trip);
          returningBall = null;
        }
        if (action === "toy") message = feline ? copy.catReducedToy : copy.dogReducedToy;
        if (action === "nest") message = feline ? copy.catRest : copy.dogRest;
        timeout = setTimeout(() => {
          reducedAction = null;
          refresh();
        }, 1400);
      } else if (action === "touch") travel.touch(trip);
      else {
        if (action === "nest" && trip.mode === "play" && trip.toy) {
          returningBall = lastBall;
          restFrame = previous;
        }
        travel.order(trip, action === "toy");
      }
      refresh();
      showTip(
        action === "touch" ? target : action === "toy" ? toy : nest,
        message,
        1450,
      );
    }
    function notice() {
      if (
        previous - trip.lastNotice < 40 ||
        trip.toy ||
        trip.response ||
        reduced.matches
      )
        return;
      trip.lastNotice = previous;
      trip.hover = 13;
    }
    for (const item of [toy, nest, target]) {
      item.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse") notice();
      });
      item.addEventListener("focus", () => {
        if (item.matches(":focus-visible")) notice();
      });
    }
    const listeningTime = feline ? 17 : 23;
    return (frame, signal, sky, outdoors) => {
      const evening = sky.evening;
      if (!steps && (trip.mode === "rise" || trip.mode === "walk" || trip.toy)) {
        steps = art.prepare(feline);
      }
      if (
        frame > previous &&
        signal &&
        !trip.attention &&
        !trip.toy &&
        !trip.response &&
        frame - restFrame > 55 &&
        trip.mode === "home"
      )
        trip.attention = listeningTime;
      previous = frame;
      const state = posture(pet, trip);
      const { walking, resting, tick } = state;
      const stop = resting ? trip.at : null;
      if (stop !== lastStop) {
        lastStop = stop;
        if (stop) {
          target.dataset.petStop = stop;
          world.dispatchEvent(new CustomEvent("petstop", { detail: target.dataset }));
        } else delete target.dataset.petStop;
      }
      const { hover, attention } = trip;
      const response = reduced.matches
        ? reducedAction === "touch"
          ? 14
          : 0
        : trip.response;
      const braking = response && walking;
      const playing = reduced.matches
        ? reducedAction === "toy"
        : trip.mode === "play" && trip.toy;
      const calling = reduced.matches ? playing : trip.toy || trip.replay;
      const beckon = trip.call ? trip.call * 0.8 : frame * 0.42;
      const throwStart = -10;
      let { x, y } = state;
      const nudge =
        !feline &&
        !evening &&
        !reduced.matches &&
        !response &&
        trip.mode === "home" &&
        trip.age >= 31 &&
        trip.age < 55;
      const nose = nudge ? hold(trip.age, 31, 55, 7) : 0;
      const reaching = !reduced.matches && playing && tick >= 12 && tick < 32;
      const strike = feline && reaching ? pawStrike(tick) : 0;
      const pressure = state.pressure * (walking ? 0.68 : 1);
      const settling = hold(tick, 84, 104, 6);
      const sink = hold(tick, 85, 99, 4) + hold(tick, -16, -7, 3);
      x += Math.round(3 * settling - 4 * strike);
      y -= Math.round(3 * Math.sin(Math.PI * strike));
      let pose = state.pose;
      if (nudge) {
        pose = nose > 0.4 ? 16 : 9;
        x -= Math.round(9 * nose);
        y += Math.round(10 * nose);
      }
      if (reduced.matches && playing && trip.at === trip.home)
        pose = feline ? 16 : 2;
      if (reducedAction === "nest" && trip.at === trip.home) {
        pose = 0;
        y += 2;
      }
      if (reaching) {
        if (feline)
          pose = poseAt(
            [
              [15, 10],
              [18, 9],
              [22, 16],
              [25, 9],
              [29, 16],
              [32, 9],
            ],
            tick,
          );
        else
          pose = poseAt(
            [
              [15, 10],
              [20, 9],
              [25, 16],
              [29, 9],
              [32, 10],
            ],
            tick,
          );
      }
      ctx.save();
      ctx.translate(homeX, homeY);
      bed(false, pressure, evening);
      ctx.restore();
      if (feline) {
        const swing = playing
          ? featherMotion(tick)
          : calling
            ? (trip.call ? 0.32 : 0.12) * Math.sin(beckon)
            : 0;
        feather(
          reduced.matches && playing
            ? 0.6
            : swing + 0.07 * Math.sin(hover * 0.6),
        );
      }
      if (response) {
        const duration = Math.min(22 - response, response);
        if (playing && tick >= 12 && tick < 84) {
          if (duration > 3 && (feline || tick >= 26)) pose = 10;
        } else if (reduced.matches) pose = feline ? 2 : 18;
        else if (braking && duration >= 3) {
          pose = duration < 6 ? (state.returning ? 9 : 11) : 10;
        } else if (walking || [3, 9, 10, 11].includes(pose)) {
          if (!braking && duration >= 2)
            pose = duration < 4 ? (pose >= 11 ? 11 : 9) : 10;
        } else if (duration >= 2) {
          pose = duration < 4 ? 1 : feline ? 2 : 18;
        }
      } else if (resting && hover && !attention) {
        if (hover <= 10) pose = hover > 7 || hover <= 2 ? 1 : 2;
      } else if (attention) {
        const delay = listeningTime - attention;
        if (delay >= (feline ? 3 : 4))
          pose = delay < 7 || attention <= 3 ? 1 : feline ? 2 : 19;
      }
      const { size } = pet;
      const minimum = 2 * Math.ceil(15 / viewport.scale);
      const hitWidth = Math.max(minimum, 2 * Math.ceil(size / 2));
      const hitHeight = Math.max(minimum, 58);
      if (hitWidth !== lastWidth) {
        target.style.width = hitWidth + "px";
        lastWidth = hitWidth;
      }
      if (hitHeight !== lastHeight) {
        target.style.height = hitHeight + "px";
        lastHeight = hitHeight;
      }
      const nextTransform =
        "translate(" +
        Math.round(x - hitWidth / 2) +
        "px," +
        Math.round(y - 26 - hitHeight / 2) +
        "px)";
      if (nextTransform !== lastTransform) {
        target.style.transform = nextTransform;
        lastTransform = nextTransform;
      }
      const centerY = y - 26;
      const hidden =
        world.parentElement.classList.contains("near") ||
        x < viewport.left || x >= viewport.right ||
        centerY < viewport.top || centerY >= viewport.bottom;
      if (hidden && document.activeElement === target)
        document
          .querySelector('nav [aria-pressed="true"]')
          ?.focus({ preventScroll: true });
      if (hidden !== lastHidden) {
        target.disabled = hidden;
        lastHidden = hidden;
      }
      if (!hidden && document.activeElement === target) alignTip(target);
      const visible = {
        x,
        y,
        moving: walking && !response,
        active: !!(response || playing || nudge),
      };
      if (!sheets[0].naturalWidth) return visible;
      const needsExtra =
        pose >= 8 ||
        walking ||
        trip.mode !== "home" ||
        trip.age >= 23 ||
        response ||
        playing;
      const actionSheet = needsExtra ? loadSheet(1) : art.empty;
      const extra = pose >= 8 && actionSheet.naturalWidth;
      if (!extra && pose >= 8) pose = 3;
      let sheet = extra ? actionSheet : sheets[0];
      let row = extra
        ? (feline ? 3 : 0) + Math.floor((pose - 8) / 4)
        : pet.row + Math.floor(pose / 4);
      if (pose === 11 || (feline && pose >= 12 && pose <= 15)) {
        opposite ??= farSide(sheet, feline);
        sheet = opposite;
        row = pose === 11 ? 0 : 1;
      }
      const airborne = !feline && playing && !reduced.matches && tick < 13;
      if (airborne) {
        lastBall = fetchBall(tick, throwStart, x, y, pose);
        ball(...lastBall);
      }
      const moving =
        walking && (!response || (braking && (response > 19 || response < 3)));
      const perched = feline && trip.mode === "pause" && trip.at === "perch";
      const climbing = moving && state.point.climb;
      const step = moving && groundMotion(state.gait, steps, playing, frame);
      const byWindow = outdoors && (trip.at === trip.home || trip.at === "reading");
      const listeningOutside = byWindow && resting && !response && !hover && !attention && !nudge;
      const candidateGesture = !moving && !playing && !perched && !reduced.matches
        ? (listeningOutside ? (feline ? 7 : 11) : petGesture(trip, feline, response, hover || attention, trip.watching, evening))
        : undefined;
      const posesSheet = Number.isInteger(candidateGesture) ? art.poses() : art.empty;
      const gesture = posesSheet.naturalWidth ? candidateGesture : undefined;
      const posing = Number.isInteger(gesture) && posesSheet.naturalWidth > 0;
      const activity = step?.activity ?? (climbing ? "台阶" : posing ? gestures[gesture] :
        playing ? (feline ? "扑羽毛" : "叼球") : perched ? "看海" : trip.mode);
      if (target.dataset.activity !== activity) target.dataset.activity = activity;
      const width =
        pose === 10 || climbing ? 0.19 : [17, 18].includes(pose) ? 0.26 : 0.36;
      ctx.save();
      behindRails(ctx, x, y);
      ctx.translate(x, y);

      const shade = evening ? "#20162b9a" : "#481e1154";
      if (climbing) {
        const { span, phase } = state.point;
        ctx.save();
        for (const [px, py, weight] of [
          [span.x, span.y, 1 - phase],
          [span.u, span.v, phase],
        ]) {
          ctx.globalAlpha = weight;
          oval(px - x, py - y, 16, 3, shade, null);
        }
        ctx.restore();
      } else {
        oval(1, -1, size * width, moving ? 2 : 4, shade, null);
        oval(0, -1, size * width * 0.74, 2, "#3b160e48", null);
      }
      if (reaching && !response) {
        const crouch = feline ? hold(tick, 13, 19, 2) : hold(tick, 17, 25, 3);
        ctx.translate(0, Math.round(3 * crouch));
      }
      ctx.imageSmoothingEnabled = false;
      const origin = (pose % 4) * 88;
      const restingBody = [0, 1, 2, 19].includes(pose) && !reduced.matches;
      const breath = frame * (feline ? 0.14 : 0.19);
      const listening = attention ? listeningTime - attention : 13 - hover;
      const flick =
        restingBody && (listening < 3 || (frame + (feline ? 4 : 21)) % 87 < 3);
      const scale = size / 88;
      const left = -Math.round(size / 2);
      const top = -Math.round(76 * scale);
      function drawPart(a, b, offset) {
        const start = Math.round(a * scale);
        const end = Math.round(b * scale);
        const fixed = Math.round(66 * scale);
        ctx.drawImage(
          sheet,
          origin + a,
          row * 88,
          b - a,
          66,
          left + start,
          top - offset,
          end - start,
          fixed + offset,
        );
        ctx.drawImage(
          sheet,
          origin + a,
          row * 88 + 66,
          b - a,
          22,
          left + start,
          top + fixed,
          end - start,
          size - fixed,
        );
      }
      if (step && !climbing) {
        const width = step.row % 4 === 0 ? 76 : 72;
        const baseline = Math.round(60 * width / 64);
        ctx.drawImage(step.sheet, step.column * 64, step.row * 64, 64, 64, -width / 2, -baseline, width, width);
      } else if (posing) {
        drawGesture(ctx, actors, posesSheet, gesture, frame,
          trip.watching ? trip.watching > 0 : [1, 9].includes(gesture) && trip.heading < 0);
      } else if (perched && actionSheet.naturalWidth) {
        sitOnStep(ctx, actors, [sheets[0], actionSheet], frame, response || hover);
      } else if (
        !feline &&
        trip.at === "shore" &&
        trip.mode === "pause" &&
        pose === 19 &&
        actionSheet.naturalWidth
      ) {
        watchFromStep(ctx, actionSheet, scale, frame, trip.age, reduced.matches);
      } else if (moving && (step || actionSheet.naturalWidth)) {
        const diag = !feline ? loadSheet(2) : art.empty;
        walk(ctx, actors, [sheets[0], actionSheet, diag], pet, state.gait, {
          sheet,
          origin,
          row,
          left,
          top,
          scale,
          step,
        });
      } else if (!feline && pose === 9 && playing && !reduced.matches) {
        const split = Math.round(65 * scale);
        const wag = Math.round(3 * Math.sin(frame * 1.3));
        ctx.drawImage(sheet, origin, row * 88, 65, 88, left, top, split, size);
        ctx.drawImage(
          sheet,
          origin + 65,
          row * 88,
          23,
          88,
          left + split,
          top + wag,
          size - split,
          size,
        );
      } else if (restingBody) {
        drawPart(0, 12, 0);
        drawPart(12, 29, flick ? 2 : 0);
        drawPart(29, 36, 0);
        drawPart(36, 51, Math.round(1 + Math.sin(breath)));
        drawPart(51, 65, Math.round(0.7 + 0.7 * Math.sin(breath - 0.65)));
        drawPart(65, 88, 0);
      } else if (sink && !reduced.matches) {
        drawPart(0, 36, -Math.round(3 * sink));
        drawPart(36, 88, -Math.round(2 * sink));
      } else
        ctx.drawImage(sheet, origin, row * 88, 88, 88, left, top, size, size);
      if (feline && strike > 0 && !response) {
        const pawX = -23 - Math.round(11 * strike);
        const pawY = -6 - Math.round(7 * Math.sin(Math.PI * strike));
        const arm = [-12, -15, -17, -8, pawX, pawY];
        actors.path("#98694e", arm, 6);
        actors.path("#ffecd4", arm, 4);
        oval(pawX, pawY, 4, 2.5, "#fff2db", "#915f47");
      }
      if (!feline && reaching && tick >= 20 && tick < 25)
        oval(-23, -11, 3, 2, "#562f29", null);
      if (resting && !posing && !response && !reduced.matches && !hover && !attention) {
        const yawn = (frame + (feline ? 25 : 89)) % 237;
        if (yawn < 10 && pose === 0)
          oval(
            -20,
            -9,
            2,
            Math.sin((yawn * Math.PI) / 10) * 3,
            "#6d3e32",
            null,
          );
      }
      ctx.restore();
      ctx.save();
      ctx.translate(homeX, homeY);
      bed(true, pressure, evening);
      ctx.restore();
      if (!feline && !airborne) {
        let point = [674, 776, 0, 0];
        if (reduced.matches && playing) point = [homeX - 17, homeY, 26, 0];
        else if (playing) {
          point = fetchBall(tick, throwStart, x, y, pose);
        } else if (returningBall) {
          const progress = ramp(frame - restFrame, 0, 10);
          point = returningBall.map((v, i) => v + (point[i] - v) * progress);
          if (progress === 1) returningBall = null;
        } else if (nudge) {
          point = [674 + 5 * nose, 776 - 14 * nose, 0, nose * 2];
        } else if (calling) {
          point[2] = Math.round(
            (trip.call ? 7 : 2) * Math.abs(Math.sin(beckon)),
          );
        } else if (hover) point[3] = Math.sin(hover * 0.8) * 0.3;
        lastBall = point;
        ball(...point);
      }
      const toyPressed = Boolean(calling);
      const nestPressed = !calling && trip.goal === trip.home;
      if (toyPressed !== lastToy) {
        toy.setAttribute("aria-pressed", toyPressed);
        lastToy = toyPressed;
      }
      if (nestPressed !== lastNest) {
        nest.setAttribute("aria-pressed", nestPressed);
        lastNest = nestPressed;
      }
      return visible;
    };
  }
  const drawCat = create(cat, travel.residents[0]);
  const drawDog = create(dog, travel.residents[1]);
  return (frame, pageTurn, penDown, sky, outdoors) => {
    travel.update(frame, sky.evening || sky.rain);
    return [
      drawCat(frame, pageTurn, sky, outdoors),
      drawDog(frame, penDown, sky, outdoors),
    ];
  };
}
