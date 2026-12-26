import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)(
  process.argv[3] || "playwright",
);
const url = process.argv[2] || "http://127.0.0.1:4780/experiments/coast/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];

function trackPage(page) {
  page.setDefaultTimeout(8000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push([response.status(), response.url()]);
  });
}

async function enter(page, target) {
  const locator = typeof target === "string" ? page.locator(target) : target;
  await locator.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
}

async function assertFocusedVisible(page, caption) {
  const state = await page.evaluate(() => {
    const active = document.activeElement;
    const dialog = document.querySelector("dialog[open]");
    const rect = active.getBoundingClientRect();
    const hit = document.elementFromPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
    return {
      title: active.ariaLabel || active.id || active.innerText.slice(0, 20),
      inside: dialog ? dialog.contains(active) : active !== document.body,
      visible:
        active.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
        active.contains(hit),
    };
  });
  assert(state.inside, `${caption}: 焦点离开目标区域 (${state.title})`);
  assert(state.visible, `${caption}: 焦点不可见或被遮挡 (${state.title})`);
}

async function assertControlsClear(page, caption) {
  const report = await page.evaluate(() => {
    const dialog = document.querySelector("dialog[open]");
    const duplicates = [...document.querySelectorAll("[id]")]
      .filter((el) => document.querySelectorAll("#" + CSS.escape(el.id)).length > 1)
      .map((el) => el.id);
    const invalidAria = [...document.querySelectorAll("[aria-labelledby]")]
      .filter(
        (el) =>
          el.getClientRects().length &&
          !document.getElementById(el.getAttribute("aria-labelledby")),
      )
      .map((el) => el.getAttribute("aria-labelledby"));
    const docScroll =
      document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const pageScroll = dialog
      ? dialog.querySelector("#page").scrollWidth -
        dialog.querySelector("#page").clientWidth
      : 0;
    const skyOpen = !document.querySelector("#sky-choice").hidden;
    const targets = dialog
      ? [...dialog.querySelectorAll("button:enabled, a[href], input, summary, textarea")]
          .filter((el) => !(el.closest("details:not([open])") && !el.closest("summary")))
      : [
          ...document.querySelectorAll(
            "header button, header a, footer button, #sky-choice:not([hidden]) button",
          ),
        ];
    const blocked = [];
    const small = [];
    const out = [];
    const visibleInScroll = (el, r) => {
      let cur = el.parentElement;
      while (cur && cur !== document.body) {
        const st = getComputedStyle(cur);
        if (/(auto|scroll|hidden|clip)/.test(st.overflowX + st.overflowY)) {
          const cr = cur.getBoundingClientRect();
          if (r.top < cr.top - 1 || r.bottom > cr.bottom + 1) return false;
          if (r.left < cr.left - 1 || r.right > cr.right + 1) return false;
        }
        cur = cur.parentElement;
      }
      return true;
    };
    for (const el of targets) {
      if (el.hidden || !el.getClientRects().length) continue;
      const boxEl = el.type === "checkbox" && el.closest("label") ? el.closest("label") : el;
      const r = boxEl.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const name = (el.ariaLabel || boxEl.innerText || el.id || el.className)
        .trim()
        .slice(0, 20);
      if (!dialog) {
        if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) {
          out.push(name);
        }
        if (Math.min(r.width, r.height) < 23.99) small.push([name, Math.round(Math.min(r.width, r.height))]);
        if (skyOpen && !el.closest("#sky-choice") && el.id !== "climate") continue;
      } else {
        if (!visibleInScroll(boxEl, r)) continue;
        if (Math.min(r.width, r.height) < 23.99) small.push([name, Math.round(Math.min(r.width, r.height))]);
      }
      const hit = document.elementFromPoint(
        Math.min(innerWidth - 1, Math.max(1, r.left + r.width / 2)),
        Math.min(innerHeight - 1, Math.max(1, r.top + r.height / 2)),
      );
      if (hit && !boxEl.contains(hit) && !hit.contains(boxEl)) {
        blocked.push([name, hit.id || hit.className || hit.tagName]);
      }
    }
    return { duplicates, invalidAria, docScroll, pageScroll, out, small, blocked };
  });
  assert.deepEqual(report.duplicates, [], `${caption}: 存在重复 ID`);
  assert.deepEqual(report.invalidAria, [], `${caption}: 存在无效 aria-labelledby`);
  assert(report.docScroll <= 1, `${caption}: 页面存在水平滚动 ${report.docScroll}`);
  assert(report.pageScroll <= 2, `${caption}: 弹窗存在水平滚动 ${report.pageScroll}`);
  assert.deepEqual(report.out, [], `${caption}: 存在越界控件`);
  assert.deepEqual(report.small, [], `${caption}: 存在小于 24px 的触屏目标`);
  assert.deepEqual(report.blocked, [], `${caption}: 存在被遮挡控件`);
}

async function closeAndVerifyReturn(page, origin, caption) {
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { state: "hidden" });
  await page.waitForTimeout(80);
  const returned = await origin.evaluate((el) => el === document.activeElement);
  assert(returned, `${caption}: 关闭弹窗后未回到触发控件`);
  await assertFocusedVisible(page, `${caption} 回焦`);
}

async function checkViewport(width, height) {
  const mobile = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  trackPage(page);
  await page.goto(url);
  await page.waitForSelector(".motion");
  await page.waitForLoadState("networkidle");
  const tag = `${width}x${height}`;

  await assertControlsClear(page, `${tag} 全景`);
  await enter(page, "#climate");
  assert.equal(await page.locator("#climate").getAttribute("aria-expanded"), "true");
  await assertControlsClear(page, `${tag} 天气面板`);
  await page.keyboard.press("Tab");
  assert(
    await page
      .locator(".period button:first-of-type")
      .evaluate((el) => el === document.activeElement),
    `${tag}: Tab 未进入时段首个按钮`,
  );
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#climate").getAttribute("aria-expanded"), "false");
  assert(
    await page.locator("#climate").evaluate((el) => el === document.activeElement),
    `${tag}: 关闭天气面板后未回焦 #climate`,
  );

  const gotoRoom = async (index) => {
    await enter(page, page.locator("nav button").nth(index));
    await page.waitForSelector(`#world[data-room="${index}"]`);
    await page.waitForSelector("#frame[aria-busy=false]");
  };

  await gotoRoom(1);
  const spine = page.locator(".spine:enabled").first();
  await enter(page, spine);
  await page.waitForSelector("dialog[open]");
  await assertFocusedVisible(page, `${tag} 打开书脊`);
  await enter(page, ".margins summary");
  await page.keyboard.press("Tab");
  await assertFocusedVisible(page, `${tag} 批注焦点`);
  await page.locator(".margins textarea").fill("接口回归批注");
  await closeAndVerifyReturn(page, spine, `${tag} 书脊`);

  const specimenBtn = page.locator("#actions button").last();
  await enter(page, specimenBtn);
  await page.waitForSelector("dialog[open]");
  await enter(page, page.locator(".tray button").nth(1));
  await assertFocusedVisible(page, `${tag} 标本匣切页`);
  await enter(page, ".bottom .stamp");
  await assertFocusedVisible(page, `${tag} 标本匣收录`);
  await closeAndVerifyReturn(page, specimenBtn, `${tag} 标本匣`);

  await gotoRoom(3);
  const careerBtn = page.locator('[data-desk="履历"]:enabled');
  await enter(page, careerBtn);
  await page.waitForSelector("dialog[open] .career-overview");
  assert(
    await page.locator("#close").evaluate((el) => el === document.activeElement),
    `${tag}: 首次打开履历应保持关闭按钮焦点`,
  );
  assert.equal(await page.locator("#page").evaluate((el) => el.scrollTop), 0);
  await assertFocusedVisible(page, `${tag} 打开履历`);
  await assertControlsClear(page, `${tag} 代表作品`);
  await enter(page, '.features [data-work="script"]');
  await page.waitForSelector(".case h2:focus");
  await assertFocusedVisible(page, `${tag} 履历进入剧情`);
  await enter(page, ".paths button:last-child");
  await enter(page, ".leaves button:last-child");
  await assertFocusedVisible(page, `${tag} 选择结局`);
  assert.match(await page.locator(".sample output").innerText(), /船长拼合了海图/);
  await enter(page, ".to-index");
  await page.waitForSelector('.features [data-work="script"]:focus');
  await assertFocusedVisible(page, `${tag} 返回代表作品`);
  await enter(page, ".formats button:last-child");
  await enter(page, '.timeline [data-work="search"]');
  await assertFocusedVisible(page, `${tag} 从职业足迹进入项目`);
  await enter(page, ".to-index");
  await page.waitForSelector('.timeline [data-work="search"]:focus');
  await assertFocusedVisible(page, `${tag} 回到职业足迹`);
  await closeAndVerifyReturn(page, careerBtn, `${tag} 履历`);

  const projectBtn = page.locator('[data-desk="项目"]:enabled');
  await enter(page, projectBtn);
  await page.waitForSelector("dialog[open] .computer");
  await enter(page, page.locator(".computer aside button").nth(5));
  await assertControlsClear(page, `${tag} 开源项目 weave`);
  await closeAndVerifyReturn(page, projectBtn, `${tag} 项目`);

  await gotoRoom(4);
  const boardBtn = page.locator("[data-board]:enabled");
  await enter(page, boardBtn);
  await page.waitForSelector("dialog[open]");
  await enter(page, "#practice");
  await page.waitForSelector(".grid button");
  await assertFocusedVisible(page, `${tag} 我的体验`);
  await enter(page, page.locator(".exercises button").last());
  await assertFocusedVisible(page, `${tag} 切休息`);
  await enter(page, "#plans");
  await assertFocusedVisible(page, `${tag} 回运动安排`);
  await closeAndVerifyReturn(page, boardBtn, `${tag} 运动节律板`);

  await page.close();
  console.log(width, height, "键盘焦点、重绘回焦、触屏目标与遮挡通过");
}

async function checkStorageDisabled() {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "coast-nostore-"));
  const defaultDir = path.join(profileDir, "Default");
  fs.mkdirSync(defaultDir, { recursive: true });
  fs.writeFileSync(
    path.join(defaultDir, "Preferences"),
    JSON.stringify({ profile: { default_content_setting_values: { cookies: 2 } } }),
  );
  const context = await chromium.launchPersistentContext(profileDir, {
    channel: "chrome",
    viewport: { width: 1280, height: 860 },
    reducedMotion: "reduce",
  });
  try {
    const page = context.pages()[0] || (await context.newPage());
    trackPage(page);
    await page.goto(url);
    await page.waitForSelector(".motion");
    await page.waitForLoadState("networkidle");
    const storageError = await page.evaluate(() => {
      try {
        localStorage.setItem("probe", "1");
        return null;
      } catch (error) {
        return error.name;
      }
    });
    assert.equal(storageError, "SecurityError");

    await page.click("#climate");
    await page.click('.period button[value="night"]');
    await page.click('.weather button[value="rain"]');
    assert.equal(await page.locator("body").getAttribute("data-period"), "night");
    assert.equal(await page.locator("body").getAttribute("data-weather"), "rain");
    assert.match(await page.locator("#caption").innerText(), /限制了存储/);
    await page.keyboard.press("Escape");

    await page.click("nav button:nth-child(2)");
    await page.waitForSelector('#world[data-room="1"]');
    await page.click('[data-item="razors_edge"]');
    await page.waitForSelector("dialog[open]");
    await page.click(".mark");
    await page.click(".margins summary");
    await page.fill(".margins textarea", "存储禁用临时批注");
    assert.match(await page.locator(".margins output").innerText(), /本页保留/);
    await page.keyboard.press("Escape");
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.waitForTimeout(80);
    await page.click('[data-item="razors_edge"]');
    await page.waitForSelector("dialog[open]");
    assert.equal(await page.locator(".mark").getAttribute("aria-pressed"), "true");
    assert.equal(
      await page.locator(".margins textarea").inputValue(),
      "存储禁用临时批注",
    );
    await page.keyboard.press("Escape");
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.waitForTimeout(80);

    await page.click("nav button:nth-child(5)");
    await page.waitForSelector('#world[data-room="4"]');
    await page.click("[data-board]:enabled");
    await page.waitForSelector("dialog[open]");
    await page.click("#practice");
    await page.waitForSelector(".grid button");
    await page.click(".bottom .stamp");
    const summary = await page.locator(".practice-summary").innerText();
    assert.match(summary, /1\/28/);
    await page.keyboard.press("Escape");
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.waitForTimeout(80);
    await page.click("[data-board]:enabled");
    await page.waitForSelector("dialog[open]");
    await page.click("#practice");
    assert.equal(await page.locator(".practice-summary").innerText(), summary);
    console.log("存储禁用上下文临时选择通过");
  } finally {
    await context.close();
    fs.rmSync(profileDir, { recursive: true, force: true });
  }
}

try {
  for (const [width, height] of [
    [1440, 932],
    [390, 844],
    [844, 390],
    [320, 480],
    [568, 320],
  ]) {
    await checkViewport(width, height);
  }
  await checkStorageDisabled();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
