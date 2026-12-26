import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(
  process.argv[3] || "playwright",
);
const url = process.argv[2] || "http://127.0.0.1:4780/experiments/coast/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];

function trackCharacters(frames) {
  const ctx = document.querySelector(".motion").getContext("2d");
  const regions = {
    reader: [509, 291, 52, 51],
    listener: [996, 275, 55, 52],
    worker: [514, 593, 53, 47],
    athlete: [1209, 547, 55, 57],
  };
  function connected([x, y, width, height]) {
    const { data } = ctx.getImageData(x, y, width, height);
    const stack = [Math.floor(width / 2)];
    while (stack.length) {
      const i = stack.pop();
      const alpha = 4 * i + 3;
      if (data[alpha] < 170) continue;
      if (i >= width * (height - 1)) return true;
      data[alpha] = 0;
      if (i % width) stack.push(i - 1);
      if (i % width < width - 1) stack.push(i + 1);
      if (i >= width) stack.push(i - width);
      stack.push(i + width);
    }
    return false;
  }
  function hasPixels(x, y, width, height, matches) {
    const { data } = ctx.getImageData(x, y, width, height);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] >= 170 && matches(data[i], data[i + 1], data[i + 2]))
        return true;
    }
    return false;
  }
  const hand = (r, g, b) => r > 215 && g > 135 && b < 180;
  const shirt = (r, g, b) => Math.min(r, g, b) > 200;
  const cream = (r, g, b) => r === 255 && g === 240 && b === 212;
  const band = (r, g, b) => r === 67 && g === 130 && b === 124;
  const marker = (r, g, b) => r === 24 && g === 103 && b === 92;
  window.poses = {};
  window.disconnected = [];
  window.samples = 0;
  const timer = setInterval(() => {
    window.samples++;
    for (const [name, region] of Object.entries(regions)) {
      if (!connected(region)) window.disconnected.push([name, window.samples]);
    }
    if (window.samples >= 24 && window.samples <= 58) {
      window.poses.check ||= hasPixels(1283, 527, 18, 14, marker);
    }
    if (window.samples === 77) {
      window.poses.stretch =
        hasPixels(1170, 575, 32, 32, hand) &&
        hasPixels(1267, 575, 29, 32, hand);
    }
    if ([84, 113].includes(window.samples)) {
      const action = window.samples === 84 ? "pen" : "keyboard";
      window.poses[action] = true;
      for (let y = 628; y < 640; y++) {
        if (!hasPixels(526, y, 16, 1, shirt)) window.poses[action] = false;
      }
    }
    if (window.samples >= 120 && window.samples <= 160) {
      window.poses.mouse ||= hasPixels(582, 653, 16, 13, hand);
    }
    if (window.samples >= 190 && window.samples <= 230) {
      window.poses.sip ||= hasPixels(524, 604, 20, 18, cream)
        && hasPixels(542, 607, 14, 18, hand)
        && !hasPixels(627, 643, 18, 21, cream);
    }
    if (window.samples >= 207 && window.samples <= 232) {
      window.poses.wipe ||= hasPixels(1226, 514, 31, 28, band);
    }
    if (window.poses.sip && window.samples >= 216) {
      window.poses.setDown ||= hasPixels(627, 643, 18, 21, cream);
    }
    if (window.samples === frames) clearInterval(timer);
  }, 100);
}

async function exercise(width, height) {
  const touch = width < 900;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push([response.status(), response.url()]);
  });
  await page.clock.install({ time: new Date(2026, 11, 23, 12) });
  await page.clock.pauseAt(new Date(2026, 11, 23, 12, 1));
  await page.goto(url);
  await page.waitForSelector(".motion");
  await page.waitForLoadState("networkidle");
  const advance = (frames) => page.clock.runFor(100 * frames);
  const click = (locator) => (touch ? locator.tap() : locator.click());
  const actor = page.locator(".actor:enabled");
  const dialog = page.locator("dialog");
  const pixels = () =>
    page.locator(".motion").evaluate((canvas) => canvas.toDataURL());
  async function visit(room) {
    await click(page.locator("nav button").nth(room));
    await page.locator('#world[data-room="' + room + '"]').waitFor();
    await page.waitForTimeout(800);
  }
  async function inspectActor() {
    const before = await pixels();
    await click(actor);
    await dialog.waitFor();
    await dialog.locator(".speech").waitFor();
    await advance(10);
    assert.equal(before === (await pixels()), true, "详情打开时动画应暂停");
    await click(page.locator("#close"));
    await dialog.waitFor({ state: "hidden" });
    assert.equal(before === (await pixels()), true, "关闭详情后应从同一帧继续");
  }
  async function select(kind, id) {
    await click(page.locator('.cover[data-item="' + id + '"]:enabled'));
    await click(page.locator("#place button"));
    await dialog.waitFor({ state: "hidden" });
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), "coast." + kind),
      id,
    );
  }
  const frames = 275;
  await page.evaluate(trackCharacters, frames);
  await advance(frames);
  assert.equal(await page.evaluate(() => window.samples), frames);
  assert.deepEqual(await page.evaluate(() => window.disconnected), []);
  assert.deepEqual(await page.evaluate(() => window.poses), {
    check: true,
    stretch: true,
    pen: true,
    keyboard: true,
    mouse: true,
    sip: true,
    wipe: true,
    setDown: true,
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  await visit(1);
  await advance(31);
  await inspectActor();
  const turning = await pixels();
  await select("book", "razors_edge");
  assert.equal(turning === (await pixels()), true, "翻页中切换书籍应保留手势");
  await advance(29);
  const opening = await pixels();
  await select("book", "thousand_brains");
  assert.equal(
    opening === (await pixels()),
    true,
    "再次选书应从当前开合角度继续",
  );
  await advance(25);
  assert.match(await actor.getAttribute("aria-label"), /千脑智能/);
  await visit(2);
  await select("album", "fall_off");
  const seated = await actor.boundingBox();
  await advance(34);
  const standing = await actor.boundingBox();
  assert(standing.x > seated.x);
  await inspectActor();
  await advance(25);
  const returning = await actor.boundingBox();
  await select("album", "dawn_fm");
  assert.deepEqual(
    await actor.boundingBox(),
    returning,
    "换盘途中再次选唱片时应原地转向",
  );
  await advance(60);
  assert.deepEqual(await actor.boundingBox(), seated, "归座后应恢复入口");
  await inspectActor();
  for (const room of [3, 4]) {
    await visit(room);
    await inspectActor();
  }
  await visit(2);
  await select("album", "fall_off");
  await advance(33);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () => !document.querySelector(".actor:enabled").style.transform,
  );
  assert.deepEqual(await actor.boundingBox(), seated);
  const frozen = await pixels();
  await advance(20);
  assert.equal(frozen === (await pixels()), true);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForTimeout(150);
  await advance(5);
  assert.notEqual(frozen === (await pixels()), true);
  await page.close();
  console.log(width, height, frames, "帧人物动作、收藏与暂停恢复通过");
}

try {
  await exercise(1360, 900);
  await exercise(390, 844);
  await exercise(844, 390);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
