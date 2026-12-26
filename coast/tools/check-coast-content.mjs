import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(process.argv[3] || "playwright");
const base = process.argv[2] || "http://127.0.0.1:4780/experiments/coast/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];

async function visit(width, height) {
  const mobile = width < 900;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  const find = (selector) => page.locator(selector);
  const click = (target) => {
    const element = typeof target === "string" ? find(target) : target;
    return mobile ? element.tap() : element.click();
  };
  const choose = (selector, name) => click(find(selector).getByRole("button", { name, exact: true }));
  const at = async (path) => {
    await page.waitForURL(base + "#" + path);
    await find("#frame[aria-busy=false]").waitFor();
  };
  async function checkImage(selector, name) {
    const img = find(`${selector}[src$="${name}.webp"]`);
    await img.evaluate((node) => node.decode());
    assert((await img.getAttribute("src")).endsWith(name + ".webp"));
    assert.equal(await img.evaluate((node) => node.naturalWidth), 352);
  }
  await page.goto(base);
  await find(".motion").waitFor();
  await page.waitForLoadState("networkidle");
  assert.equal(await find(".room-detail").count(), 0);
  assert.equal(await find(".cover canvas").count(), 0);
  for (const [index, name] of ["书房", "影音室", "工作间", "训练室"].entries()) {
    await choose("nav", name);
    await at(String(index + 1));
    await find(".room-detail.visible").waitFor();
    await click(find("#actions").getByRole("button", {name: /^靠近/}));
    await at((index + 1) + "/near");
    await click("#back");
    await at(String(index + 1));
  }
  await choose("nav", "书房");
  await click('[data-item="meditations"]');
  await choose(".turn", "下一条");
  const quote = await find("blockquote").innerText();
  await click(".mark");
  await click(".margins summary");
  await find(".margins textarea").fill("在窗口重读");
  await choose(".turn", "上一条");
  assert.equal(await find(".margins textarea").inputValue(), "");
  await page.reload();
  await find("dialog[open]").waitFor();
  assert.equal(await find("blockquote").innerText(), quote);
  assert.equal(await find(".margins textarea").inputValue(), "在窗口重读");
  await click(".mark");
  await click("#close");
  await click('[data-item="razors_edge"]');
  assert.equal(await find(".margins textarea").inputValue(), "");
  await click("#close");
  await choose("nav", "影音室");
  await click(".wall");
  for (const [index, name] of ["抽出唱片","放到转盘","落针","收回唱片"].entries()) {
    await choose(".turn", name);
    assert.equal(await find(".vinyl").getAttribute("data-phase"), String((index + 1) % 4));
  }
  await click(".liner summary");
  assert.match(await find(".liner div").innerText(), /The Weeknd/);
  await click("#close");
  await choose("nav", "工作间");
  await click(find("#actions").getByRole("button", { name: /靠近书桌/ }));
  await at("3/near");
  await choose("#actions", "履历");
  await at("3/near/career");
  await find("dialog[open] .career-overview").waitFor();
  const order = ["script", "editing", "comic", "atlas", "copy", "qa", "search"];
  const entries = (selector) => find(selector + " [data-work]").evaluateAll(
    (buttons) => buttons.map((button) => button.dataset.work),
  );
  assert.deepEqual(await entries(".contents"), order);
  assert.deepEqual(await entries(".features"), order.slice(0, 3));
  assert.match(await find('.features [data-work="editing"]').innerText(), /第一发明人/);
  assert(await find(".features").evaluate((list) =>
    list.getBoundingClientRect().bottom <= list.closest("#page").getBoundingClientRect().bottom));
  await checkImage("#monitor img", "archive/index");
  await click('.features [data-work="script"]');
  const output = () => find(".sample output").innerText();
  const ends = new Set();
  for (const place of ["去灯塔", "去码头"]) {
    await choose(".paths", place);
    assert.equal(await find(".leaves button[aria-pressed=true]").count(), 0);
    assert.match(await output(), place === "去灯塔" ? /钥匙/ : /海图/);
    for (const option of await find(".leaves button").all()) {
      await click(option);
      const state = await output();
      assert.match(state, /写入下一幕/);
      assert.doesNotMatch(state, place === "去灯塔" ? /海图/ : /钥匙/);
      assert.equal(await find(".scene .routes").count(), 1);
      const context = await find(".script-context").textContent();
      assert.match(context, place === "去灯塔" ? /黄铜钥匙/ : /半张海图/);
      assert.doesNotMatch(context, /选择下一步后确定/);
      assert(state.includes(await find(".script-context dd:last-child").textContent()));
      ends.add(state);
    }
  }
  assert.equal(ends.size, 4);
  await click(".next");
  for (const [i, shot] of (await find(".film button").all()).entries()) {
    await click(shot);
    assert.equal(await shot.getAttribute("aria-pressed"), "true");
    assert.equal(await find(".film .match").count(), 3);
    assert.match(await output(), [0, 3, 4].includes(i) ? /林遥/ : /守塔人/);
  }
  await click(".next");
  const states = () => find(".reel > div").evaluateAll((items) => items.map((el) => el.dataset.state));
  await choose(".playback", "开始生成");
  assert.deepEqual(await states(), ["done", "done", "failed", "done"]);
  const completed = await find(".reel .frames").elementHandles();
  await choose(".playback", "从断点恢复");
  assert.deepEqual(await states(), Array(4).fill("done"));
  for (const frame of completed) assert(await frame.evaluate((node) => node.isConnected));
  await choose(".playback", "重置演示");
  assert.deepEqual(await states(), Array(4).fill("waiting"));
  await click(".next");
  const references = new Set();
  for (const option of await find(".locations button").all()) {
    await click(option);
    const source = await find(".original + figcaption").innerText();
    assert.match(source, /原片 00:\d\d:\d\d/);
    assert.match(await output(), /第 \d+ 行/);
    const crop = (type) => find(".proof ." + type).evaluate((node) => node.style.backgroundPosition);
    assert.equal(await crop("drafts"), await crop("frames"));
    references.add(source);
  }
  assert.equal(references.size, 6);
  await click(".next");
  const narrations = new Set();
  for (const style of await find(".styles button").all()) {
    await click(style);
    const response = await output();
    assert.match(response, /三档/);
    narrations.add(response);
  }
  assert.equal(narrations.size, 5);
  await click(".next");
  await choose(".questions", "周三呢？");
  assert.match(await find(".citation").innerText(), /17:00/);
  await choose(".questions", "周日也能去吗？");
  assert.match(await output(), /需要向阅览室确认/);
  await click(".next");
  const sql = () => find(".sample code").innerText();
  const initial = await sql();
  await choose(".queries", "本日借阅量");
  assert.equal(await sql(), initial);
  await choose(".queries", "今天还了多少本？");
  assert.match(await sql(), /returned_on/);
  await click(".next");
  await at("3/near/career/script");
  await click(".previous");
  await at("3/near/career/search");
  await click(".to-index");
  await choose(".formats", "职业足迹");
  await at("3/near/timeline");
  assert.equal(await find(".timeline section").count(), 3);
  assert.deepEqual(await entries(".timeline"), order);
  assert.match(await find(".timeline").innerText(), /自然语言处理、信息检索与多模态内容生成/);
  for (const id of order) {
    await click(`.timeline [data-work="${id}"]`);
    await at("3/near/career/" + id);
    await checkImage(".case-title img", "archive/" + id);
    await checkImage("#monitor img", "archive/" + id);
    assert.equal(await find(".technical[open]").count(), 0);
    assert.match(await find(".sample h3").innerText(), /虚构示例/);
    if (id === "script") {
      await choose(".paths", "去码头");
      await choose(".leaves", "把海图交给船长");
    }
    if (id === "comic") await choose(".playback", "开始生成");
    if (id === "editing") await click(find(".film button").last());
    if (id === "qa") await choose(".questions", "周日也能去吗？");
    const response = await output();
    await click(".technical summary");
    const notes = new Set();
    for (const step of await find(".flow button").all()) {
      await click(step);
      notes.add(await find(".stage-note").innerText());
    }
    assert.equal(notes.size, 4);
    if (["script", "comic", "editing", "qa"].includes(id)) {
      await click(".drawing-toggle");
      await find(".large .plate").evaluate((img) => img.decode());
      assert(await find(".large").evaluate((el) => el.scrollWidth > el.clientWidth));
      const drawing = find(".drawing");
      await drawing.focus();
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.querySelector(".drawing").scrollLeft > 0);
      await page.waitForTimeout(200);
      const offset = await drawing.evaluate((node) => node.scrollLeft);
      const link = find(".case .specimen-link");
      const target = await link.getAttribute("href");
      await click(link);
      assert(await page.evaluate(() => history.state.source));
      await at(target.slice(1));
      await click(".source-back");
      await at("3/near/career/" + id);
      await find(".technical[open] .specimen-link:focus").waitFor();
      assert.equal(await output(), response);
      assert.equal(await find(".stage-note").innerText(), [...notes].at(-1));
      assert.equal(await drawing.evaluate((node) => node.scrollLeft), offset);
      await click(".drawing-toggle");
      assert.equal(await drawing.evaluate((node) => node.scrollLeft), 0);
    }
    await click(".to-index");
    await at("3/near/timeline");
    await find(`.timeline [data-work="${id}"]:focus`).waitFor();
  }
  await page.goto(base + "#3/near/story");
  await at("3/near/career/script");
  await find(".example-script").waitFor();
  await click("#close");
  await at("3/near");
  await choose("#actions", "项目");
  const projects = ["tracework", "script-weaver", "obsidian-kami", "card-skill", "videowipe", "weave"];
  for (const [i, name] of projects.entries()) {
    await click(find(".computer aside button").nth(i));
    await at("3/near/projects/" + name);
    await checkImage(".computer article > img", "projects/" + name);
    await checkImage("#monitor img", "projects/" + name);
    if (i === 0) {
      await choose(".demo-choices", "隐私");
      await click(".project-demo summary");
      assert.match(await find(".project-demo details div").innerText(), /脱敏/);
    }
    if (i === 1) {
      await choose(".demo-choices", "特写");
      assert.match(await find(".project-demo output").innerText(), /红色织带/);
    }
    if (i === 2) {
      await choose(".demo-choices", "夜读");
      assert(await find(".paper-preview.night-paper").isVisible());
    }
    if (i === 3) {
      const preview = () => find(".project-demo canvas").evaluate((el) => el.toDataURL());
      const before = await preview();
      await find(".project-demo input").fill("海边的窗");
      assert.notEqual(before, await preview());
      const download = page.waitForEvent("download");
      await click(".project-demo button");
      assert.equal(await (await download).failure(), null);
    }
    if (i === 4) {
      await find(".wipe input").focus();
      await page.keyboard.press("End");
      assert(await find(".wipe .specimen-link").isVisible());
    }
    if (i === 5) {
      await click(find("fieldset input").last());
      assert.match(await find(".project-demo output").innerText(), /批注/);
    }
  }
  await click("#close");
  await at("3/near");
  await choose("#actions", "写作");
  await find(".papers").waitFor();
  assert.equal(await find(".papers aside button").count(), 16);
  for (const [i, button] of (await find(".papers aside button").all()).entries()) {
    await click(button);
    assert.equal(await find(".paper-heading small").innerText(), `${i + 1} / 16 篇`);
    await checkImage(".papers article > img", "writing/" + (i + 1));
  }
  await choose(".writing .filters", "随笔摘录");
  await click(find(".papers aside button").nth(3));
  assert.equal(await find(".paper-heading small").innerText(), "4 / 6 条");
  await click(".specimen-link");
  await at("1/specimens/4");
  assert.equal(await find(".tray button").count(), 6);
  await click(".read-source");
  await at("1/book-meditations");
  await click(".source-back");
  await at("1/specimens/4");
  await click(".source-back");
  await at("3/near/writing/S4");
  assert.equal(await find(".paper-heading small").innerText(), "4 / 6 条");
  await click("#close");
  await at("3/near");
  await choose("nav", "训练室");
  await choose("#actions", "靠近节律板 ＋");
  await at("4/near");
  await click("[data-board]");
  await at("4/near/calendar");
  await click(".album-link");
  await click(".source-back");
  await at("4/near/calendar");
  await click("#close");
  await at("4/near");
  await page.close();
  console.log(width, height, "四区机位、书签批注、唱机、7 项履历互动、6 个项目演示、16 张题图与跨区返回通过");
}

try {
  await visit(1360, 900);
  await visit(390, 844);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
