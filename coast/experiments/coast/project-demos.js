import { BOOKS } from "../../books.js";
import { CLIMATE_TEXT, getLang, isEn } from "./i18n.js";
import { projectDemosEn } from "./career-en.js";

export function switcher(container, labels, update) {
  const controls = document.createElement("div");
  controls.className = "demo-choices";
  const buttons = labels.map((label, index) => {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => select(index);
    controls.append(button);
    return button;
  });
  function select(index) {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
    update(index);
  }
  container.prepend(controls);
  select(0);
}

function deskBook() {
  const cover = document.querySelector("#world .cover.current");
  return BOOKS.find((book) => book.id === cover?.dataset.item);
}

function visitReview(en) {
  const book = deskBook()?.title;
  const album = document.querySelector("#world .cover.wall")?.getAttribute("aria-label");
  const { period, weather } = document.body.dataset;
  const climate = CLIMATE_TEXT[getLang()];
  const sky = [climate.daylight[period], climate.weather[weather]].filter(Boolean).join(" · ");
  const entries = [
    book && (en ? `On the desk · ${book}` : `桌上在读 · 《${book}》`),
    album && (en ? `On the wall · ${album}` : `唱片墙 · ${album}`),
    sky && (en ? `Outside · ${sky}` : `窗外 · ${sky}`),
  ];
  return [
    en ? "Your studio" : "你的工作室",
    entries.filter(Boolean).join("\n"),
    en ? "Current scene" : "当前场景",
    en ? "Change the book, record or sky, then reopen Tracework to see your choices."
      : "换一本书、一张唱片或调整窗外天气，再打开 Tracework 就能看到新的选择。",
  ];
}

function tracework(stage) {
  const en = isEn();
  const examples = en
    ? projectDemosEn.tracework.decisions
    : [
        ["镜头", "在房间原位推进，沿用物件的坐标。", "空间设计", "书房和影音室都从全景靠近，返回时回到原来的房间。"],
        ["阅读", "书桌上的书和阅读者手中的书保持一致。", "书架陈列", "书封和书脊各占一半。访客取出一本书，详情只展示这本书的划线。"],
        ["隐私", "履历按业务方向组织。", "工作间整理", "保留项目职责、方法和结果，公司与学校资料做脱敏处理。"],
      ];
  const decisions = [visitReview(en), ...examples];
  stage.innerHTML = `<output style="white-space: pre-line"></output><details><summary>${en ? projectDemosEn.tracework.summary : "追溯来源"}</summary><div></div></details>`;
  switcher(stage, decisions.map(([name]) => name), (index) => {
    const [, decision, source, evidence] = decisions[index];
    stage.querySelector("output").textContent = decision;
    stage.querySelector("details div").textContent = source + " · " + evidence;
  });
}

function scriptWeaver(stage) {
  const en = isEn();
  const shots = en
    ? projectDemosEn.scriptWeaver.shots
    : [
        ["全景", "午后，海面上有一艘白帆船。", "远景，固定镜头，暖光从左侧落在木窗边。白帆从海岬前缓慢驶过。"],
        ["中景", "窗前的人抬头看了一眼。", "缓慢推近窗边的阅读者，右手停在书页中间，视线从书本移向海面。"],
        ["特写", "他夹好书签，合上了书。", "切到手指和书角，红色织带落在内页，封面慢慢合拢。"],
      ];
  stage.innerHTML = `<div class="scene-line"></div><output></output>
    <button type="button">${en ? "Play all three shots in the studio" : "在工作室播放三个镜头"}</button>`;
  stage.querySelector("button").onclick = () => window.dispatchEvent(new CustomEvent("coast:film"));
  switcher(stage, shots.map(([name]) => name), (index) => {
    const [, line, prompt] = shots[index];
    stage.querySelector(".scene-line").textContent = line;
    stage.querySelector("output").textContent = (en ? projectDemosEn.scriptWeaver.promptPrefix : "镜头提示词　") + prompt;
  });
}

function kami(stage) {
  const en = isEn();
  const copy = projectDemosEn.kami;
  const book = deskBook();
  stage.innerHTML = `<div class="paper-preview"><b>${en ? copy.title : "海湾笔记"}</b><div>${en ? copy.body : "书页上落着细长的窗影。远处的白帆穿过水面，风从窗缝中吹进来。"}</div></div>`;
  if (book) {
    stage.querySelector(".paper-preview b").textContent = en ? `Reading · ${book.title}` : `在读 · 《${book.title}》`;
    stage.querySelector(".paper-preview div").textContent = book.highlights[0];
  }
  switcher(stage, en ? copy.modes : ["暖纸", "夜读"], (index) => {
    stage.querySelector(".paper-preview").classList.toggle("night-paper", !!index);
  });
}

function wrapCardLines(title) {
  if (/[\u4e00-\u9fff]/.test(title)) {
    const letters = Array.from(title);
    const lines = [];
    for (let i = 0; i < letters.length; i += 8) lines.push(letters.slice(i, i + 8).join(""));
    return lines;
  }
  const words = title.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + " " + word).length <= 13) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function cardSkill(stage) {
  const en = isEn();
  const copy = projectDemosEn.cardSkill;
  stage.innerHTML = `<label>${en ? copy.label : "卡片标题 "}<input type="text" maxlength="24" value="${en ? copy.defaultValue : "窗边的阅读时间"}"></label>
    <canvas width="640" height="320" role="img"></canvas>
    <button type="button">${en ? copy.saveButton : "保存卡片"}</button>`;
  const input = stage.querySelector("input");
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const art = new Image();
  function render() {
    const title = input.value.trim() || (en ? copy.fallbackTitle : "海湾笔记");
    canvas.setAttribute("aria-label", (en ? copy.ariaPrefix : "卡片预览 · ") + title);
    ctx.fillStyle = "#f7e8c7";
    ctx.fillRect(0, 0, 640, 320);
    ctx.strokeStyle = "#796139";
    ctx.lineWidth = 2;
    ctx.strokeRect(13, 13, 614, 294);
    ctx.save();
    ctx.beginPath();
    ctx.rect(330, 26, 280, 268);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    if (art.naturalWidth) ctx.drawImage(art, 169, 26, 536, 268);
    ctx.restore();
    ctx.fillStyle = "#844820";
    ctx.font = "bold 24px Georgia";
    ctx.fillText("Kenny.OS", 39, 72);
    ctx.fillRect(39, 87, 42, 4);
    ctx.fillStyle = "#143e40";
    ctx.font = 'bold 32px Georgia, "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    const lines = wrapCardLines(title);
    for (const [i, line] of lines.entries()) {
      ctx.fillText(line, 39, 153 + i * 48, 266);
    }
  }
  input.oninput = render;
  art.onload = render;
  art.src = new URL("art/projects/card-skill.webp", import.meta.url).href;
  render();
  stage.querySelector("button").onclick = () => {
    const download = document.createElement("a");
    download.download = "coast-card.png";
    download.href = canvas.toDataURL("image/png");
    download.click();
  };
}

function weave(stage) {
  const en = isEn();
  const copy = projectDemosEn.weave;
  const book = deskBook();
  const examples = en
    ? copy.evidence
    : [
        ["书架陈列", "书架上同时展示封面和书脊。"],
        ["桌面在读", "更换在读书目后，桌面和人物手中的书同步更新。"],
        ["读书笔记", "书签记录上一次选择的划线，批注跟随对应段落。"],
      ];
  const evidence = [...examples];
  if (book) {
    evidence[1] = en
      ? ["Current book", `The reader by the window is reading ${book.title}.`]
      : ["桌面在读", `窗边的人正在读《${book.title}》。`];
  }
  stage.innerHTML = `<fieldset><legend>${en ? copy.legend : "选择写作材料"}</legend></fieldset><output></output>`;
  const sources = evidence.map(([name], index) => {
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = index !== 2;
    check.onchange = compose;
    label.append(check, name);
    stage.querySelector("fieldset").append(label);
    return check;
  });
  function compose() {
    const text = evidence
      .filter((entry, index) => sources[index].checked)
      .map(([, sentence]) => sentence)
      .join(en ? " " : "");
    stage.querySelector("output").textContent = text
      ? (en ? copy.draftPrefix : "初稿　") + text
      : (en ? copy.emptyHint : "选择一份材料，查看初稿。");
  }
  compose();
}

const demos = new Map([
  ["tracework", tracework],
  ["script-weaver", scriptWeaver],
  ["obsidian-kami", kami],
  ["card-skill", cardSkill],
  ["weave", weave],
]);

export function projectDemo(article, id) {
  const stage = document.createElement("div");
  stage.className = "project-demo";
  stage.dataset.demo = id;
  demos.get(id)(stage);
  article.querySelector(".projectFlow").after(stage);
}
