import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(
  process.argv[3] || "playwright",
);
const url = process.argv[2] || "http://127.0.0.1:4780/experiments/coast/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const homes = [
  [618, 405],
  [710, 751],
];

async function open(width, height, reducedMotion) {
  const touch = width <= 900;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    reducedMotion,
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  page.setDefaultTimeout(6500);
  await page.clock.install({ time: new Date(2026, 11, 22, 12) });
  await page.clock.pauseAt(new Date(2026, 11, 22, 12, 1));
  await page.goto(url);
  await page.waitForSelector(".motion");
  await page.waitForSelector(".coast");
  await page.waitForTimeout(800);
  const targets = page.locator(".pet");
  const advance = (ticks) => page.clock.runFor(ticks * 100);
  const tap = (locator) => (touch ? locator.tap() : locator.click());
  async function room(index) {
    await tap(page.locator("nav button").nth(index));
    await page.locator('#world[data-room="' + index + '"]').waitFor();
    await page.waitForTimeout(800);
  }
  return { page, advance, tap, room, targets };
}

function positions(frames) {
  const world = document.querySelector("#world");
  const pets = document.querySelectorAll(".pet");
  function sample() {
    const room = world.getBoundingClientRect();
    const scale = room.width / 1536;
    return Array.from(pets, (el) => {
      const box = el.getBoundingClientRect();
      return [
        Math.round((box.x + box.width / 2 - room.x) / scale),
        Math.round((box.y + box.height / 2 - room.y) / scale) + 26,
      ];
    });
  }
  if (!frames) return sample();
  window.steps = [];
  const timer = setInterval(() => {
    window.steps.push(sample());
    if (window.steps.length === frames) clearInterval(timer);
  }, 100);
}

function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

async function walkThrough(evening, weather) {
  const { page, advance, tap } = await open(1360, 900, "no-preference");
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await tap(page.locator("#climate"));
  await tap(page.locator('.weather button[value="' + weather + '"]'));
  await page.keyboard.press("Escape");
  if (evening) await tap(page.locator("#dusk"));
  assert.equal(await page.locator("body").getAttribute("data-weather"), weather);
  assert.equal(await page.locator("body").getAttribute("data-period"), evening ? "dusk" : "day");
  const frames = 5400;
  await page.evaluate(positions, frames);
  for (let i = 0; i < frames; i += 300) await advance(300);
  const samples = await page.evaluate(() => window.steps);
  assert.equal(samples.length, frames);
  const atHome = [];
  const goals = [
    [670, 429],
    [967, 404],
    [655, 613],
    [1265, 689],
    [859, 857],
  ];
  for (const index of [0, 1]) {
    const trail = samples.map((pair) => pair[index]);
    for (const goal of goals)
      assert(
        trail.some((p) => distance(goal, p) < 5),
        "未到达 " + goal + "，宠物 " + index,
      );
    const stop = index ? [859, 857] : [735, 386];
    const pause = trail.findIndex((p) => distance(p, stop) < 3);
    assert(pause > 0);
    assert(
      trail.slice(pause + 4, pause + 72).every((p) => distance(p, stop) < 3),
    );
    assert(trail.slice(pause + 72).some((p) => distance(p, homes[index]) < 3));
    const jumps = trail.slice(1).map((p, i) => distance(p, trail[i]));
    assert(Math.max(...jumps) < 10, "相邻位置跳变 " + Math.max(...jumps));
    atHome.push(trail.filter((p) => distance(p, homes[index]) < 4).length);
  }
  if (!evening) checkPassage(samples);
  assert(
    samples.every(
      ([[x, y], [u, v]]) => Math.hypot((x - u) / 63, (y - v) / 38) > 0.97,
    ),
  );
  const saved = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  const expected = { "coast.weather": weather };
  if (evening) expected["coast.light"] = "dusk";
  assert.deepEqual(saved, expected);
  await page.close();
  console.log(
    weather === "rain" ? "小雨" : "晴天",
    evening ? "日暮" : "日景",
    "四区往返、台阶停留与避让通过",
    atHome,
  );
  return atHome;
}

function checkPassage(samples) {
  const landing = [735, 386];
  const reading = [670, 429];
  const pass = samples.findIndex(
    ([cat, dog]) => distance(cat, landing) < 3 && distance(dog, reading) < 3,
  );
  assert(pass > 0, "两只宠物未在书房楼梯口相遇");
  assert(
    samples
      .slice(pass - 8, pass + 9)
      .every(([, dog]) => distance(dog, reading) < 3),
  );
  assert(
    samples
      .slice(pass)
      .some(
        ([cat, dog]) =>
          distance(dog, landing) < 3 && distance(cat, homes[0]) < 4,
      ),
    "楼梯让行后未继续前进",
  );
}

async function interact(width, height) {
  const { page, targets, room, tap, advance } = await open(
    width,
    height,
    "no-preference",
  );
  const world = page.locator("#world");
  const positionsNow = () => page.evaluate(positions);
  const tip = page.locator("#tip");
  const paint = () => page.locator(".motion").evaluate((c) => c.toDataURL());
  const count = await world.locator("button").count();
  const cat = targets.nth(0);
  const dog = targets.nth(1);
  await advance(109);
  const moving = (await positionsNow())[1];
  assert(distance(moving, homes[1]) > 50);
  await tap(dog);
  assert.match(await tip.innerText(), /吉娃娃/);
  assert.equal(new URL(page.url()).hash, "");
  await advance(16);
  assert(distance((await positionsNow())[1], moving) < 3);
  await advance(15);
  assert(distance((await positionsNow())[1], moving) > 12);
  await advance(105);
  await tap(cat);
  assert.match(await tip.innerText(), /三花猫/);
  const label = await tip.boundingBox();
  const target = await cat.boundingBox();
  const frame = await page.locator("#frame").boundingBox();
  assert(label.x >= frame.x && label.x + label.width <= frame.x + frame.width);
  assert(
    label.y >= frame.y && label.y + label.height <= frame.y + frame.height,
  );
  assert(
    label.y + label.height < target.y || label.y > target.y + target.height,
  );
  assert.equal(new URL(page.url()).hash, "");
  await room(1);
  const feather = page.getByRole("button", { name: "摇动羽毛逗猫棒" });
  await tap(feather);
  await advance(16);
  assert((await positionsNow())[0][0] > 645);
  await tap(feather);
  await advance(42);
  assert.equal(await feather.getAttribute("aria-pressed"), "true");
  await advance(72);
  assert(distance((await positionsNow())[0], homes[0]) < 4);
  const book = page.locator(".cover:enabled").first();
  await tap(book);
  await page.locator("dialog[open]").waitFor();
  const frozen = await paint();
  await advance(42);
  assert.equal((await paint()) === frozen, true);
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await advance(12);
  assert.notEqual((await paint()) === frozen, true);
  await tap(page.getByRole("button", { name: /靠近书架/ }));
  await page.locator("#frame.near").waitFor();
  assert.equal(await page.locator(".pet:enabled").count(), 0);
  const hidden = await positionsNow();
  await advance(60);
  assert.deepEqual(await positionsNow(), hidden);
  await room(3);
  const ball = page.getByRole("button", { name: "给吉娃娃抛球" });
  const nest = page.getByRole("button", { name: "让吉娃娃回软垫休息" });
  const away = (await positionsNow())[1];
  await tap(ball);
  assert(distance((await positionsNow())[1], away) < 3);
  const actualBall = await world.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const scale = box.width / 1536;
    return { x: box.x + 674 * scale, y: box.y + 769 * scale };
  });
  if (width <= 900) await page.touchscreen.tap(actualBall.x, actualBall.y);
  else await page.mouse.click(actualBall.x, actualBall.y);
  assert.equal(await ball.getAttribute("aria-pressed"), "true");
  await advance(8);
  await tap(nest);
  assert.equal(await ball.getAttribute("aria-pressed"), "false");
  assert.equal(await nest.getAttribute("aria-pressed"), "true");
  await advance(8);
  await tap(ball);
  assert.equal(await ball.getAttribute("aria-pressed"), "true");
  await page.evaluate(positions, 306);
  await advance(306);
  const fetched = await page.evaluate(() => window.steps);
  assert(
    fetched.some(([, p]) => distance(p, [725, 700]) < 3),
    "吉娃娃未返回衔球点",
  );
  assert(distance((await positionsNow())[1], homes[1]) < 4);
  assert.equal(await ball.getAttribute("aria-pressed"), "false");
  await tap(world.locator(".actor:enabled"));
  for (const title of ["项目", "写作", "履历"]) {
    const button = page.locator(".speech").getByRole("button", { name: title });
    await tap(button);
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".speech button").count(), 3);
  }
  await tap(page.locator('.features [data-work="editing"]'));
  const entry = () =>
    page.evaluate(() => [
      location.hash,
      history.length,
      document.querySelector(".case h2").textContent,
    ]);
  const before = await entry();
  await tap(page.locator(".speech button").first());
  assert.deepEqual(await entry(), before);
  await tap(page.locator(".speech button").nth(1));
  await page.goBack();
  await page.locator('.case[data-work="editing"]').waitFor();
  assert.deepEqual(await entry(), [before[0], before[1] + 1, before[2]]);
  assert.equal(await page.locator(".speech button").count(), 3);
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  for (const index of [4, 1, 2, 3, 0]) await room(index);
  assert.equal(await world.locator("button").count(), count);
  assert.equal(await targets.count(), 2);
  assert.equal(await world.locator(".pet-prop").count(), 4);
  assert.equal(await world.locator(".motion").count(), 1);
  await page.close();
  console.log(width, height, "移动中点按、召回、暂停、返回与人物切换通过");
}

async function reduced() {
  const { page, room, targets, advance } = await open(390, 844, "reduce");
  const initial = await page.evaluate(positions);
  for (const [i, area] of [
    [0, 1],
    [1, 3],
  ]) {
    await room(area);
    const pet = targets.nth(i);
    const controls = page.locator(".pet-prop:enabled");
    for (const el of [pet, controls.first(), controls.last()]) {
      const canvas = page.locator(".motion");
      const before = await canvas.evaluate((c) => c.toDataURL());
      await el.focus();
      await page.keyboard.press("Enter");
      assert.equal(
        await el.evaluate((node) => node === document.activeElement),
        true,
      );
      assert.equal(await page.locator("#tip").isVisible(), true);
      const after = await canvas.evaluate((c) => c.toDataURL());
      assert(before !== after, await el.getAttribute("aria-label"));
      assert(
        (await page
          .locator('.pet-prop:enabled[aria-pressed="true"]')
          .count()) <= 1,
      );
      await advance(20);
      assert.equal(
        await canvas.evaluate((c, old) => c.toDataURL() === old, before),
        true,
      );
    }
  }
  await room(0);
  await advance(100);
  assert.deepEqual(await page.evaluate(positions), initial);
  await page.close();
  console.log("减少动态效果、静态反馈和键盘焦点通过");
}

async function changeMotion(page, reducedMotion) {
  await page.evaluate(() => {
    window.preferenceChanged = new Promise((resolve) => {
      matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
        "change",
        (event) => resolve(event.matches),
        { once: true },
      );
    });
  });
  await page.emulateMedia({ reducedMotion });
  const reduced = await page.evaluate(() => window.preferenceChanged);
  assert.equal(reduced, reducedMotion === "reduce");
}

async function keyboard() {
  const { page, room, targets, advance } = await open(
    1360,
    900,
    "no-preference",
  );
  await advance(109);
  const dog = targets.nth(1);
  await targets.first().focus();
  await page.keyboard.press("Tab");
  assert(await dog.evaluate((el) => el === document.activeElement));
  const tip = page.locator("#tip");
  await advance(7);
  const box = await dog.boundingBox();
  const label = await tip.boundingBox();
  assert(Math.abs(label.x + label.width / 2 - box.x - box.width / 2) < 3);
  const moving = await page.evaluate(positions);
  await page.keyboard.press("Space");
  await advance(13);
  assert.deepEqual((await page.evaluate(positions))[1], moving[1]);
  await advance(40);
  const away = await page.evaluate(positions);
  assert(away.every((position, i) => distance(position, homes[i]) > 30));
  await changeMotion(page, "reduce");
  await advance(25);
  assert.deepEqual(await page.evaluate(positions), away);
  for (const [index, area] of [
    [0, 1],
    [1, 3],
  ]) {
    await room(area);
    const controls = page.locator(".pet-prop:enabled");
    await controls.first().focus();
    await page.keyboard.press("Tab");
    assert(
      await controls.last().evaluate((el) => el === document.activeElement),
    );
    await page.keyboard.press("Enter");
    assert(distance((await page.evaluate(positions))[index], homes[index]) < 4);
    assert.equal(await controls.last().getAttribute("aria-pressed"), "true");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Space");
    assert.equal(await controls.first().getAttribute("aria-pressed"), "true");
    assert.equal(await controls.last().getAttribute("aria-pressed"), "false");
  }
  await changeMotion(page, "no-preference");
  await page.locator('.pet-prop.toy:enabled[aria-pressed="false"]').waitFor();
  await page.keyboard.press("Enter");
  await advance(32);
  assert(distance((await page.evaluate(positions))[1], [725, 700]) < 4);
  await page.close();
  console.log("行走中的键盘焦点、空格操作、途中切换减少动态效果与回窝通过");
}

try {
  await reduced();
  await keyboard();
  const day = await walkThrough(false, "clear");
  const dusk = await walkThrough(true, "clear");
  const rain = await walkThrough(false, "rain");
  for (const index of [0, 1]) {
    assert(dusk[index] > day[index]);
    assert(rain[index] > day[index]);
  }
  await interact(1360, 900);
  await interact(390, 844);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
