import { cut, gaze, joint, place, turnPoint } from "./articulation.js";
import {
  albumDuration,
  hold,
  mix,
  periods,
  ramp,
  travelTime,
} from "./gestures.js";

const eyes = [
  [51, 54, -0.24],
  [70, 49, -0.24, 0.85],
];

function adjustingArm(rest, ear) {
  const sleeve = joint(
    cut(
      rest,
      [36, 81, 46, 79, 51, 80, 56, 86, 56, 94, 47, 98, 42, 102, 34, 99],
    ),
    46,
    87,
    47,
    98,
  );
  const resting = joint(
    cut(
      rest,
      [
        42, 101, 49, 96, 61, 94, 70, 90, 76, 92, 78, 96, 73, 99, 56, 107, 48,
        107,
      ],
    ),
    50,
    102,
    73,
    94,
  );
  const cupped = joint(
    cut(
      ear,
      [
        21, 70, 24, 65, 30, 64, 35, 66, 36, 75, 40, 86, 39, 96, 29, 96, 25, 89,
        24, 78,
      ],
    ),
    33,
    90,
    29,
    70,
  );
  return (ctx, lift, contact, rising) => {
    const swing = Math.sin(lift * Math.PI);
    const elbow = [
      50 - 17 * lift - 3 * swing + 2 * rising,
      102 - 12 * lift + 3 * swing - 5 * rising,
    ];
    const angle = mix(-0.34, -1.77, lift) + 1.87 * rising;
    const hand = turnPoint([24 - 4 * lift, 0], angle, elbow);
    const grip = ramp(lift, 0.66, 1);
    const x = mix(hand[0], contact[0], grip);
    const y = mix(hand[1], contact[1], grip);
    sleeve(ctx, 46 + 4 * rising, 87 - 3 * rising, elbow[0], elbow[1] - 3);
    const forearm = lift > 0.46 ? cupped : resting;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    forearm(ctx, ...elbow, x, y);
    ctx.restore();
  };
}

export function listeningRoutine(ctx, { oval, path }, frames, changeRecord) {
  const [rest, ear] = frames;
  const head = cut(
    rest,
    [0, 0, 100, 0, 100, 69, 68, 75, 54, 76, 40, 77, 35, 82, 0, 82],
  );
  const body = cut(
    ear,
    [
      40, 81, 49, 76, 64, 74, 86, 93, 83, 98, 74, 99, 61, 104, 50, 112, 43, 109,
      40, 96,
    ],
  );
  const thighs = cut(
    ear,
    [
      48, 114, 51, 108, 64, 101, 78, 96, 85, 96, 88, 87, 95, 89, 98, 108, 89,
      120, 49, 126,
    ],
  );
  const calves = cut(
    ear,
    [
      73, 101, 85, 96, 88, 87, 126, 87, 130, 126, 111, 126, 109, 116, 109, 107,
      106, 104, 99, 112, 98, 122, 96, 126, 78, 117,
    ],
  );
  const shoe = cut(
    rest,
    [
      95, 118, 99, 107, 105, 101, 113, 101, 115, 109, 112, 119, 109, 125, 97,
      125,
    ],
  );
  const adjust = adjustingArm(rest, ear);
  let actor;
  return (time, speed, change, watch, vinyl) => {
    const travel = travelTime(change, albumDuration - 1);
    if (!actor?.isConnected) actor = document.querySelector('.actor[data-room="2"]');
    const label = "#" + vinyl.sleeveColor.toString(16).padStart(6, "0");
    const posture = changeRecord(travel, actor, vinyl.id, label);
    if (posture === "standing") return;
    const t = time % periods.listening;
    const rising = ramp(travel, 0, 7);
    const music = Math.sin(time * speed);
    const beat = music * (1 - rising);
    const tap = Math.max(0, -beat);
    const lift = hold(t, 96, 135, 12) * (1 - ramp(travel, 0, 5));
    const press = hold(t, 109, 122, 4);
    const look = hold(t, 47, 84, 10);
    const blink = hold(time % 62, 5, 9, 2);
    const attention = Math.abs(watch);
    const angle =
      (beat * 0.042 - look * 0.15 + 0.32 * attention) * (1 - rising) +
      rising * 0.56;
    const neck = [
      55 + Math.round(watch * 4 + rising * 13),
      76 + Math.round(1.6 * beat + 2 * attention + rising),
    ];
    const contact = turnPoint([-26 + 2 * press, -6], angle, neck);

    oval(1009, 339, 36, 6, "#241312aa", null);
    if (posture === "seated")
      oval(1071 - 15 * rising, 348 + 33 * rising, 17, 3, "#24131288", null);
    ctx.save();
    ctx.translate(965 + Math.round(rising * 14), 229 + Math.round(rising * 10));
    ctx.imageSmoothingEnabled = false;
    if (posture === "seated") {
      const knee = [87 - 8 * rising, 103 + 7 * rising];
      const bend = 1.09 * rising;
      const ankle = turnPoint([13, 13], bend, knee);
      place(ctx, thighs, 55, 110, 55, 110, 0.27 * rising);
      place(ctx, calves, 87, 103, ...knee, bend);
      place(
        ctx,
        shoe,
        100,
        116,
        ankle[0],
        ankle[1] - tap,
        0.45 * rising - 0.24 * tap,
      );
    }
    place(ctx, body, 54, 106, 54, 106, 0.46 * rising);
    const collar = Math.round(13 * rising);
    path("#db8752", [
      48 + collar,
      72,
      60 + collar,
      72,
      61 + collar,
      80,
      54 + collar,
      80,
      48 + collar,
      77,
    ]);

    ctx.save();
    ctx.translate(...neck);
    ctx.rotate(angle);
    const scale = 1 - 0.1 * rising;
    ctx.scale(scale, scale);
    ctx.translate(-55, -76);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(head, 0, 0);
    const open = Math.max(look, attention, rising);
    if (open)
      gaze(
        ctx,
        eyes,
        watch ? 2 * watch : 1,
        attention - look,
        open * (1 - blink),
      );
    ctx.restore();
    adjust(ctx, lift, contact, rising);
    ctx.restore();

    oval(1107, 248, 9, 3, label, "#291619");
    oval(1107, 248, 1.4, 1, "#f9e5ad", null);
    if (!speed) {
      path("#59432d", [1141, 245, 1125, 254], 3);
      path("#f9d691", [1141, 244, 1125, 253], 1);
      return;
    }
    const rotation = time * 0.349;
    oval(1107 + 5 * Math.cos(rotation), 248 + 1.6 * Math.sin(rotation), 1.4, .8, "#fff4ce", null);
    oval(
      1106 + 29 * Math.cos(rotation),
      248 + 7 * Math.sin(rotation),
      2.5,
      0.8,
      "#fff1af",
      null,
    );
    path("#ffdd89", [1073, 251, 1077 + Math.round(3 * music), 251], 1);
  };
}
