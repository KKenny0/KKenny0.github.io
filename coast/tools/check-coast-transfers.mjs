import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(
  process.argv[3] || "playwright",
);
const url = process.argv[2] || "http://127.0.0.1:4780/experiments/coast/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];

const ITEMS = [
  ["单篇写作", 3, "#actions button:last-child", ".papers article > .illustration"],
  ["履历", 3, '[data-desk="履历"]', '.features [data-work="script"] > .illustration'],
  ["书封", 1, '[data-item="meditations"]', ".sleeve canvas.loaded"],
  ["书脊", 1, ".spine", ".sleeve canvas.loaded"],
  ["墙上唱片", 2, ".wall", ".sleeve canvas.loaded"],
  ["唱片柜", 2, '[data-item="fall_off"]', ".sleeve canvas.loaded"],
  ["个人项目", 3, '[data-desk="项目"]', ".computer article > .illustration"],
  ["节律板", 4, "[data-board]", "#page .illustration"],
];

function attachMonitors(page) {
  page.setDefaultTimeout(7000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) {
      errors.push([response.status(), new URL(response.url()).pathname]);
    }
  });
}

async function applyLatency(page, latency) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency,
    downloadThroughput: 1500000,
    uploadThroughput: 500000,
  });
}

async function waitWorldSettled(page, room) {
  await page.locator(`#world[data-room="${room}"]`).waitFor();
  await page.waitForSelector("#frame[aria-busy=false]");
  await page.waitForFunction(() =>
    document
      .querySelector("#world")
      .getAnimations()
      .every((motion) => motion.playState !== "running"),
  );
}

async function checkCoverStability(width, height) {
  const touch = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
  });
  attachMonitors(page);
  await page.goto(url + "#1");
  await page.waitForSelector(".motion");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await applyLatency(page, 250);

  const spineIds = await page
    .locator(".spine:enabled")
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.item));
  assert(spineIds.length >= 3, `${width}×${height} 书脊数量不足`);

  let maxShift = 0;
  for (const id of spineIds) {
    await page.evaluate(() => {
      window.coverTrace = { samples: [], loadedFrames: 0, running: true };
      function tick() {
        const dialog = document.querySelector("dialog[open]");
        if (dialog) {
          const rect = dialog.querySelector("#close").getBoundingClientRect();
          const loaded = !!dialog.querySelector(".sleeve .loaded");
          window.coverTrace.samples.push({ top: rect.top, left: rect.left, loaded });
          if (loaded) window.coverTrace.loadedFrames++;
        }
        if (window.coverTrace.running) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });

    const book = page.locator(`[data-item="${id}"]`);
    if (touch) await book.tap();
    else await book.click();
    await page.waitForSelector("dialog[open] .sleeve .loaded");
    await page.waitForFunction(
      () =>
        window.coverTrace.loadedFrames >= 3 &&
        document
          .querySelector("dialog[open] .sleeve .loaded")
          .getAnimations()
          .every((motion) => motion.playState !== "running"),
    );

    const samples = await page.evaluate(() => {
      window.coverTrace.running = false;
      return window.coverTrace.samples;
    });
    assert(samples.length > 0 && samples.at(-1).loaded, `${width}×${height} ${id} 封面未加载完成`);
    const tops = samples.map((s) => s.top);
    const lefts = samples.map((s) => s.left);
    const shiftY = Math.max(...tops) - Math.min(...tops);
    const shiftX = Math.max(...lefts) - Math.min(...lefts);
    maxShift = Math.max(maxShift, shiftX, shiftY);
    assert(shiftY < 1 && shiftX < 1, `${width}×${height} ${id} 封面加载期间关闭按钮位移 (${shiftX}, ${shiftY})`);

    const closeBtn = page.locator("#close");
    if (touch) await closeBtn.tap();
    else await closeBtn.click();
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.waitForFunction(() => document.querySelectorAll(".put-away").length === 0);
  }

  await page.close();
  console.log(`${width}×${height} 250ms 延迟书脊冷加载关闭按钮最大位移 ${maxShift.toFixed(2)}px (${spineIds.length} 项)`);
}

async function checkInterrupted(page, trigger, selector, touch, tag) {
  if (touch) await trigger.tap();
  else await trigger.press("Enter");
  await page.waitForFunction((selector) => {
    const target = document.querySelector(`dialog[open] ${selector}`);
    return target?.getAnimations().some((motion) =>
      motion.constructor.name === "Animation" && motion.playState === "running"
    );
  }, selector);
  await page.evaluate(({ selector, touch }) => {
    const dialog = document.querySelector("dialog");
    const event = touch ? "click" : "cancel";
    function measure(visual, container) {
      const rect = visual.getBoundingClientRect();
      return {
        box: [rect.left, rect.top, rect.width, rect.height],
        opacity: Number(getComputedStyle(container).opacity),
      };
    }
    const sample = window.interruption = {};
    dialog.addEventListener(event, () => {
      const target = dialog.querySelector(selector);
      sample.before = measure(target, target);
    }, { capture: true, once: true });
    dialog.addEventListener(event, () => {
      const copy = document.querySelector(".put-away");
      if (copy) sample.after = measure(copy.firstElementChild, copy);
    }, { once: true });
  }, { selector, touch });
  if (touch) await page.locator("#close").tap();
  else await page.keyboard.press("Escape");
  const { before, after } = await page.evaluate(() => window.interruption);
  assert(before?.opacity < 1 && after, `${tag} 未在入场中途放回`);
  assert(Math.abs(after.opacity - before.opacity) < 0.01, `${tag} 透明度跳变`);
  assert(
    before.box.every((value, index) => Math.abs(value - after.box[index]) < 1),
    `${tag} 中断时物件跳动 ${before.box} → ${after.box}`,
  );
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.locator(".put-away").waitFor({ state: "detached" });
}

async function checkRoundtrips(width, height, latency) {
  const touch = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
  });
  attachMonitors(page);
  await page.goto(url);
  await page.waitForSelector(".motion");
  await page.waitForLoadState("networkidle");
  if (latency) await applyLatency(page, latency);

  let activeRoom = 0;
  let passed = 0;
  let maxSizeDelta = 0;
  let maxPosDelta = 0;

  for (const [label, room, triggerSelector, visualSelector] of ITEMS) {
    if (activeRoom !== room) {
      const nav = page.locator("nav button").nth(room);
      if (touch) await nav.tap();
      else await nav.click();
      await waitWorldSettled(page, room);
      activeRoom = room;
    }

    const trigger = page.locator(triggerSelector).first();
    await page.evaluate((selector) => {
      const openMotions = new Set();
      const targetMotions = new Set();
      const closeMotions = new Set();
      const trace = (window.transferTrace = {
        openMotions,
        targetMotions,
        closeMotions,
        openFinished: 0,
        closeFinished: 0,
        containers: [],
        closeRect: null,
        hasVisual: false,
        canvasChecked: false,
        canvasPainted: false,
        running: true,
      });
      function hasInk(canvas) {
        const ctx = canvas.getContext("2d");
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] > 16) return true;
        }
        return false;
      }
      function tick() {
        for (const motion of document.getAnimations()) {
          const el = motion.effect?.target;
          if (!el || motion.constructor.name !== "Animation") continue;
          if (el.closest("#page")) {
            if (!openMotions.has(motion)) {
              openMotions.add(motion);
              if (el.innerText?.trim()) trace.containers.push(el.className);
              if (el.matches(selector)) {
                targetMotions.add(motion);
                motion.finished.then(() => trace.openFinished++, () => {});
              }
            }
          }
          if (el.matches(".put-away")) {
            if (!closeMotions.has(motion)) {
              closeMotions.add(motion);
              motion.finished.then(() => trace.closeFinished++, () => {});
              trace.closeRect = {
                left: parseFloat(el.style.left) || 0,
                top: parseFloat(el.style.top) || 0,
                width: parseFloat(el.style.width) || 0,
                height: parseFloat(el.style.height) || 0,
              };
            }
            const visual = el.querySelector("canvas, img, .specimen");
            if (visual) {
              trace.hasVisual = true;
              if (visual instanceof HTMLCanvasElement && !trace.canvasChecked) {
                trace.canvasChecked = true;
                trace.canvasPainted = hasInk(visual);
              }
            }
          }
        }
        if (trace.running) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }, visualSelector);

    if (touch) await trigger.tap();
    else {
      await trigger.focus();
      await page.keyboard.press("Enter");
    }

    await page.waitForSelector(`dialog[open] ${visualSelector}`);
    await page.waitForFunction((selector) => {
      const target = document.querySelector(`dialog[open] ${selector}`);
      const trace = window.transferTrace;
      if (!target || trace.targetMotions.size < 1 || trace.openFinished < trace.targetMotions.size) {
        return false;
      }
      return target
        .getAnimations()
        .every((motion) => motion.constructor.name !== "Animation" || motion.playState !== "running");
    }, visualSelector);

    const targetMeta = await page.evaluate(async (selector) => {
      const target = document.querySelector(`dialog[open] ${selector}`);
      if (target instanceof HTMLImageElement) await target.decode();
      const rect = target.getBoundingClientRect();
      const pageRect = document.querySelector("#page").getBoundingClientRect();
      return {
        isCanvas: target instanceof HTMLCanvasElement,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        pageWidth: pageRect.width,
        pageHeight: pageRect.height,
      };
    }, visualSelector);

    await page.keyboard.press("Escape");
    await page.locator("dialog").waitFor({ state: "hidden" });
    await page.waitForFunction(
      () =>
        window.transferTrace.closeMotions.size >= 1 &&
        window.transferTrace.closeFinished >= window.transferTrace.closeMotions.size &&
        document.querySelectorAll(".put-away").length === 0,
    );

    const trace = await page.evaluate(() => {
      window.transferTrace.running = false;
      return {
        openCount: window.transferTrace.openMotions.size,
        targetCount: window.transferTrace.targetMotions.size,
        closeCount: window.transferTrace.closeMotions.size,
        containers: window.transferTrace.containers,
        closeRect: window.transferTrace.closeRect,
        hasVisual: window.transferTrace.hasVisual,
        canvasChecked: window.transferTrace.canvasChecked,
        canvasPainted: window.transferTrace.canvasPainted,
        remains: document.querySelectorAll(".put-away").length,
      };
    });

    const tag = `${width}×${height}${latency ? `(${latency}ms)` : ""} ${label}`;
    assert.equal(trace.openCount, 1, `${tag} 入场动画应仅运行 1 次，实际 ${trace.openCount} 次`);
    assert.equal(trace.targetCount, 1, `${tag} 目标元素入场动画应仅运行 1 次，实际 ${trace.targetCount} 次`);
    assert.deepEqual(trace.containers, [], `${tag} 入场动画误作用于文字容器`);
    assert.equal(trace.closeCount, 1, `${tag} 退场动画应仅运行 1 次，实际 ${trace.closeCount} 次`);
    assert(trace.hasVisual && trace.closeRect, `${tag} 缺少放回退场视觉节点或尺寸`);
    const dw = Math.abs(trace.closeRect.width - targetMeta.width);
    const dh = Math.abs(trace.closeRect.height - targetMeta.height);
    const dx = Math.abs(trace.closeRect.left - targetMeta.left);
    const dy = Math.abs(trace.closeRect.top - targetMeta.top);
    maxSizeDelta = Math.max(maxSizeDelta, dw, dh);
    maxPosDelta = Math.max(maxPosDelta, dx, dy);
    assert(
      dw <= 1 && dh <= 1,
      `${tag} 退场尺寸与静止物件不一致 (${trace.closeRect.width.toFixed(2)},${trace.closeRect.height.toFixed(2)} vs ${targetMeta.width.toFixed(2)},${targetMeta.height.toFixed(2)})`,
    );
    assert(
      dx <= 1 && dy <= 1,
      `${tag} 退场位置与静止物件不一致 (${trace.closeRect.left.toFixed(2)},${trace.closeRect.top.toFixed(2)} vs ${targetMeta.left.toFixed(2)},${targetMeta.top.toFixed(2)})`,
    );
    assert(
      trace.closeRect.width < targetMeta.pageWidth - 12 ||
        trace.closeRect.height < targetMeta.pageHeight - 12,
      `${tag} 退场误用整块文字区尺寸`,
    );
    if (targetMeta.isCanvas) {
      assert(trace.canvasChecked && trace.canvasPainted, `${tag} 退场画布为空白`);
    }
    assert.equal(trace.remains, 0, `${tag} 退场后残留 .put-away`);
    if (!touch) {
      const returned = await trigger.evaluate((el) => el === document.activeElement);
      assert(returned, `${tag} 退场后未回焦触发控件`);
    }
    if (label === "单篇写作" || label === "书脊") {
      await checkInterrupted(page, trigger, visualSelector, touch, tag);
    }
    passed++;
  }

  await page.close();
  console.log(
    `${width}×${height} (${latency}ms) ${passed}/${ITEMS.length} 项通过，最大尺寸差 ${maxSizeDelta.toFixed(2)}px，最大位置差 ${maxPosDelta.toFixed(2)}px`,
  );
  return { passed, maxSizeDelta, maxPosDelta };
}

try {
  await checkCoverStability(390, 844);
  await checkCoverStability(1360, 900);
  let total = 0;
  let peakSizeDelta = 0;
  let peakPosDelta = 0;
  for (const [width, height, latency] of [
    [1360, 900, 0],
    [390, 844, 0],
    [1360, 900, 180],
  ]) {
    const res = await checkRoundtrips(width, height, latency);
    total += res.passed;
    peakSizeDelta = Math.max(peakSizeDelta, res.maxSizeDelta);
    peakPosDelta = Math.max(peakPosDelta, res.maxPosDelta);
  }
  assert.equal(total, 24);
  assert.deepEqual(errors, []);
  console.log(
    `全部 ${total}/24 项及写作、书脊中途关闭通过，最大尺寸差 ${peakSizeDelta.toFixed(2)}px，最大位置差 ${peakPosDelta.toFixed(2)}px`,
  );
} finally {
  await browser.close();
}
