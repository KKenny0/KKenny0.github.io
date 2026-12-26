import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const { chromium } = createRequire(import.meta.url)(process.argv[3] || "playwright");
const url = process.argv[2] || "http://127.0.0.1:4780/experiments/coast/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];

async function checkTimeZones() {
  for (const [timezoneId, time, period] of [
    ["America/New_York", "04:30", "night"],
    ["America/Sao_Paulo", "06:30", "dawn"],
    ["Asia/Kathmandu", "15:15", "day"],
    ["Asia/Shanghai", "17:30", "dusk"],
  ]) {
    const page = await browser.newPage({ timezoneId, reducedMotion: "reduce" });
    page.on("pageerror", error => errors.push(error.message));
    await page.clock.setFixedTime(new Date("2026-12-26T09:30:00Z"));
    await page.goto(url);
    await page.locator("#climate").click();
    assert.equal(await page.locator("body").getAttribute("data-period"), period, timezoneId);
    assert((await page.locator(".period legend").innerText()).includes(time), timezoneId);
    assert.equal(await page.locator('[value="auto"][aria-pressed="true"]').count(), 2);
    await page.close();
  }
  console.log("同一时刻在四个时区呈现当地时间与对应光照");
}

async function checkAutomaticSky() {
  const page = await browser.newPage({ timezoneId: "UTC", permissions: [], reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (new URL(request.url()).hostname === "api.open-meteo.com") errors.push("未获定位授权时发起了天气请求");
  });
  await page.clock.install({ time: new Date("2026-12-26T04:59:00Z") });
  await page.clock.pauseAt(new Date("2026-12-26T04:59:59Z"));
  await page.goto(url);
  await page.waitForSelector(".coast");
  const period = () => page.locator("body").getAttribute("data-period");
  const weather = () => page.locator("body").getAttribute("data-weather");
  const choose = (group, key) => page.locator('.' + group + ' [value="' + key + '"]').click();
  const hour = 3_600_000;
  assert.equal(await period(), "night");
  assert.equal(await weather(), "rain");
  await page.clock.fastForward(1000);
  assert.equal(await period(), "dawn");
  await page.clock.fastForward(hour);
  assert.equal(await weather(), "after");
  await page.clock.fastForward(3 * hour);
  assert.equal(await period(), "day");
  assert.equal(await weather(), "clear");
  await page.locator("#climate").click();
  await choose("weather", "clear");
  await page.clock.fastForward(8 * hour);
  assert.equal(await period(), "dusk");
  assert.equal(await weather(), "clear");
  await choose("period", "dusk");
  await choose("weather", "auto");
  assert.equal(await weather(), "clouds");
  await page.clock.fastForward(2 * hour);
  assert.equal(await period(), "dusk");
  await choose("period", "auto");
  assert.equal(await period(), "night");
  await page.clock.fastForward(5 * hour);
  assert.equal(await period(), "night");
  assert.match(await page.locator(".period legend").innerText(), /00:00/);
  await page.reload();
  await page.locator("#climate").click();
  assert.equal(await page.locator('[value="auto"][aria-pressed="true"]').count(), 2);
  await page.context().setOffline(true);
  await page.waitForFunction(() => !navigator.onLine);
  await page.locator("#local-weather").click();
  assert.match(await page.locator("#weather-status").innerText(), /离线/);
  await page.context().setOffline(false);
  await page.waitForFunction(() => navigator.onLine);
  await page.locator("#local-weather").click();
  await page.waitForFunction(() => document.querySelector("#weather-status").textContent.includes("授权"));
  assert.equal(await page.locator('.weather [value="auto"]').getAttribute("aria-pressed"), "true");
  await page.clock.fastForward(5 * hour);
  assert.equal(await period(), "dawn");
  await page.close();
  console.log("跨时段、跨夜、雨后、分别固定与恢复、断网及拒绝定位通过");
}

async function visit(width, height) {
  const touch = width < 1024;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: "reduce",
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  page.setDefaultTimeout(8000);
  const find = (selector) => page.locator(selector);
  const use = (selector) => touch ? find(selector).tap() : find(selector).click();
  const canvas = (selector) => find(selector).evaluate((node) => node.toDataURL());
  await page.goto(url);
  await find(".coast").waitFor();
  await page.waitForLoadState("networkidle");
  assert.equal(await find(".room-detail").count(), 0);
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await use("#climate");
  const choice = find("#sky-choice");
  const bounds = await choice.boundingBox();
  assert(bounds && bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= width);
  assert(bounds.y + bounds.height <= height);
  const values = new Set();
  for (const light of ["dawn", "day", "dusk", "night"]) {
    await use('.period button[value="' + light + '"]');
    for (const weather of ["clear", "clouds", "mist", "rain", "after"]) {
      await use('.weather button[value="' + weather + '"]');
      assert.equal(await find("body").getAttribute("data-period"), light);
      assert.equal(await find("body").getAttribute("data-weather"), weather);
      assert.equal(await find('#sky-choice button[aria-pressed="true"]').count(), 2);
      values.add(createHash("sha256").update(await canvas(".coast")).digest("hex"));
    }
  }
  assert.equal(values.size, 20);
  await page.keyboard.press("Escape");
  assert.equal(await choice.isVisible(), false);
  await page.reload();
  await page.waitForLoadState("networkidle");
  assert.equal(await find("body").getAttribute("data-period"), "night");
  assert.equal(await find("body").getAttribute("data-weather"), "after");
  await use("nav button:nth-child(2)");
  await find(".room-detail.visible").waitFor();
  await use(".actor:enabled");
  await find("dialog[open]").waitFor();
  assert.equal(await find(".speech .portrait").evaluate((el) => el.style.backgroundPositionY), "100%");
  await page.keyboard.press("Escape");
  await use("#climate");
  await find('.period button[value="night"]').focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await find('.period button[value="auto"]').getAttribute("aria-pressed"), "true");
  await page.keyboard.press("ArrowRight");
  assert.equal(await find("body").getAttribute("data-period"), "dawn");
  await page.keyboard.press("Escape");
  assert.equal(await find("#climate").getAttribute("aria-expanded"), "false");
  assert.equal(await page.evaluate(() => location.hash), "#1");
  await use("#dusk");
  assert.equal(await page.evaluate(() => localStorage.getItem("coast.light")), "dusk");
  await use("#dusk");
  assert.equal(await page.evaluate(() => localStorage.getItem("coast.light")), "day");
  await use("nav button:first-child");
  const frozen = await canvas(".motion");
  await page.waitForTimeout(330);
  assert.equal((await canvas(".motion")) === frozen, true);
  await page.emulateMedia({reducedMotion: "no-preference"});
  await page.waitForFunction((data) => document.querySelector(".motion").toDataURL() !== data, frozen);
  await use("nav button:nth-child(3)");
  await find(".room-detail.visible").waitFor();
  await use(".wall");
  await find("dialog[open]").waitFor();
  for (let n = 0; n < 3; n++) await use(".handle");
  await use(".turn button:last-child");
  assert.match(await find(".deck-status").innerText(), /暂停/);
  await use(".turn button:last-child");
  assert.match(await find(".deck-status").innerText(), /转动/);
  await page.keyboard.press("Escape");
  await page.close();
  console.log(width, height, "20 种环境、偏好恢复、夜间表情、键盘、减少动态及唱机同步通过");
}

try {
  await checkTimeZones();
  await checkAutomaticSky();
  await visit(1440, 932);
  await visit(390, 844);
  await visit(844, 390);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
