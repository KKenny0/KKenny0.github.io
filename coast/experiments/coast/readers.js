import { topics } from "./studio-content.js";
import { careerExample } from "./story.js";
import { getEducation, getPositions, getWorks } from "./career.js";
import { articles, projects } from "./desk.js";
import { face, illustration, itemIcon, selectMonitor } from "./stage.js";
import { drawing } from "./engineering.js";
import { projectDemo } from "./project-demos.js";
import {
  getLang,
  isEn,
  SPECIMENS_EN,
  TOPICS_EN,
  ui,
} from "./i18n.js";
import { careerUiEn } from "./career-en.js";
import {
  ENGINEERING_SYSTEMS,
  SPECIMEN_ICONS,
  SPECIMEN_PAIRS,
} from "../../specimens.js";

export const readers = {
  履历: { path: "career", name: "文件架", title: "个人履历", render: career },
  项目: {
    path: "projects",
    name: "电脑",
    title: "开源项目",
    render: portfolio,
  },
  写作: { path: "writing", name: "手稿", title: "写作与手稿", render: writing },
};

export function readerInfo(key) {
  const base = readers[key];
  if (!isEn()) return base;
  return { ...base, ...careerUiEn.readers[key] };
}

function choices(container, items, select, initial = 0) {
  container.replaceChildren();
  const buttons = items.map((item) => {
    const el = document.createElement("button");
    el.textContent = item;
    container.append(el);
    return el;
  });
  function choose(index) {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === index));
    select(index);
  }
  buttons.forEach((b, i) => (b.onclick = () => choose(i)));
  choose(initial);
}

const slug = (project) => project.url.split("/").pop().toLowerCase();

function localizedTitles() {
  const lang = getLang();
  return new Map([
    ...getWorks(lang).map((work) => ["career/" + work.id, work.title]),
    ...projects.map((project) => ["projects/" + slug(project), project.name]),
    ...articles.map((article) => ["writing/" + article.id, article.title]),
  ]);
}

function specimenLink(pair) {
  const en = isEn();
  const short = en ? SPECIMENS_EN[pair.pairIndex].e.short : pair.e.short;
  const link = document.createElement("a");
  link.className = "specimen-link";
  link.href = "#1/specimens/" + pair.pairIndex;
  link.append(pixelIcon(pair.e.id), ui().specimensLinkPrefix + short + " →");
  return link;
}

function videoWipe(article) {
  const en = isEn();
  const stage = document.createElement("figure");
  stage.className = "wipe";
  stage.innerHTML = `<div class="wipe-view">
 <img src="${new URL("../../assets/media/videowipe-before.jpg", import.meta.url).href}" alt="${en ? careerUiEn.wipeBeforeAlt : "原图，带字幕"}">
 <img src="${new URL("../../assets/media/videowipe-after.jpg", import.meta.url).href}" alt="${en ? careerUiEn.wipeAfterAlt : "同一帧移除字幕后的效果"}">
 <span>${en ? careerUiEn.wipeAfterLabel : "处理后"}</span><span>${en ? careerUiEn.wipeBeforeLabel : "原图"}</span><i aria-hidden="true">↔</i>
 <input type="range" min="0" max="100" value="46" aria-label="${en ? careerUiEn.wipeSliderLabel : "处理后画面占比"}" aria-describedby="wipe-hint">
 </div><figcaption><output></output><span id="wipe-hint">${en ? careerUiEn.wipeHint : "拖至 65% 查看工程摘录"}</span></figcaption>`;
  const range = stage.querySelector("input");
  const link = specimenLink(SPECIMEN_PAIRS.find((pair) => pair.e.id === "E3"));
  stage.querySelector("figcaption").append(link);
  const [after, before] = stage.querySelectorAll(".wipe-view span");
  function update() {
    const value = range.valueAsNumber;
    after.hidden = value < 25;
    before.hidden = value > 75;
    stage.style.setProperty("--split", value + "%");
    stage.querySelector("output").textContent = en ? careerUiEn.wipeOutput(value) : "处理后 " + value + "%";
    range.setAttribute("aria-valuetext", value + "%");
    stage.querySelector("#wipe-hint").hidden = value >= 65;
    link.hidden = value < 65;
  }
  range.oninput = update;
  update();
  article.querySelector(".language").after(stage);
}

function deskBase() {
  return location.hash.startsWith("#3/near/") ? "#3/near/" : "#3/";
}
function deskSelection() {
  return location.hash.slice(deskBase().length).split("/");
}
function selectPage(path, filter) {
  history.replaceState(
    { speech: history.state?.speech, filter },
    "",
    deskBase() + path,
  );
}
function related(article, path, filter) {
  selectPage(path, filter);
  article.scrollTop = 0;
  const en = isEn();
  const titleMap = localizedTitles();
  const links = document.createElement("div");
  links.className = "related";
  for (const [topic, ...paths] of topics) {
    if (!paths.includes(path)) continue;
    const row = document.createElement("div");
    row.append(en ? (TOPICS_EN[topic] || topic) : topic);
    for (const target of paths) {
      if (target === path) continue;
      const anchor = document.createElement("a");
      anchor.href = deskBase() + target;
      anchor.textContent = titleMap.get(target) + " →";
      row.append(anchor);
    }
    links.append(row);
  }
  if (links.childElementCount) article.append(links);
}
export function careerBookmark(page) {
  const article = page.querySelector(".case");
  if (!article) return;
  const drawing = article.querySelector(".drawing.large");
  return {
    choices: [...article.querySelectorAll('button[aria-pressed="true"]')].map(
      (button) => button.textContent,
    ),
    progress: article.querySelector(".example-comic")?.dataset.progress,
    drawingLeft: drawing?.scrollLeft,
    drawingTop: drawing?.scrollTop,
  };
}

function restoreCase(article, bookmark) {
  for (const choice of bookmark.choices) {
    const buttons = article.querySelectorAll('button[aria-pressed="false"]');
    [...buttons].find((button) => button.textContent === choice)?.click();
  }
  if (bookmark.drawingLeft === undefined) return;
  article.querySelector(".drawing-toggle")?.click();
  article.querySelector(".drawing")?.scrollTo(bookmark.drawingLeft, bookmark.drawingTop);
}

function career(page) {
  const en = isEn();
  const lang = getLang();
  const worksList = getWorks(lang);
  const [mode, id] = deskSelection();
  const entry = worksList.find((work) => work.id === (mode === "story" ? "script" : id));
  const fromTimeline = mode === "timeline" || (entry && history.state?.filter === "timeline");
  const sheet = document.createElement("div");
  sheet.className = "career-sheet";
  page.replaceChildren(sheet);

  function index(timeline, focusId) {
    selectMonitor("archive/index", en ? careerUiEn.monitorIndex : "个人履历");
    sheet.innerHTML = `<div class="career-overview">
      <div class="profile">
        <div class="signature"><div><h1>Kenny Wu</h1><span>${en ? careerUiEn.role : "算法工程师"}</span></div></div>
        <div class="introduction">
          <p>${en ? careerUiEn.intro1 : "我做过搜索和企业问答，现在为编剧和剪辑师开发 AI 工具。"}</p>
          <p>${en ? careerUiEn.intro2 : "写到最后一幕，AI 还记得第一幕的约定吗？"}</p>
        </div>
      </div>
      <div class="directory">
        <div class="formats" role="group" aria-label="${en ? careerUiEn.formatsLabel : "履历目录"}"></div>
        <div class="contents"></div>
      </div>
    </div>`;
    const profile = sheet.querySelector(".profile");
    profile.querySelector(".signature").prepend(face(7));
    profile.append(illustration("archive/postcard", en ? careerUiEn.postcardAlt : "手记、灯塔明信片、黄铜钥匙与来信"));
    const formats = sheet.querySelector(".formats");
    const contents = sheet.querySelector(".contents");
    choices(formats, en ? careerUiEn.tabs : ["代表作品", "职业足迹"], (tab) => {
      const historyView = tab === 1;
      selectPage(historyView ? "timeline" : "career");
      const open = (work) => read(work, historyView, true);
      if (historyView) milestones(contents, open);
      else highlights(contents, open);
    }, timeline ? 1 : 0);
    page.scrollTop = 0;
    if (focusId) {
      const target = contents.querySelector(`[data-work="${focusId}"]`) || formats.querySelector('[aria-pressed="true"]');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "nearest" });
    }
  }

  function read(work, timeline, focus) {
    const position = worksList.indexOf(work);
    const next = worksList[(position + 1) % worksList.length];
    const previous = worksList.at(position - 1);
    const backTab = en
      ? (timeline ? careerUiEn.tabs[1] : careerUiEn.tabs[0])
      : (timeline ? "职业足迹" : "代表作品");
    sheet.innerHTML = `<div class="leaf-nav" role="group" aria-label="${en ? careerUiEn.leafNavLabel : "作品翻页"}">
        <button class="to-index">← ${backTab}</button>
        <button class="previous" title="${previous.title}">${en ? careerUiEn.prev : "上一篇"}</button>
        <button class="next" title="${next.title}">${en ? careerUiEn.next : "下一篇 →"}</button>
      </div>
      <article class="case" data-work="${work.id}">
        <div class="case-title">
          <div><small>${work.title}</small>
            <h2 tabindex="-1">${work.headline}</h2>
            <strong>${work.impact}</strong><span>${work.scope}</span>
          </div>
        </div>
        <p class="lead">${work.lead}</p>
        <section class="sample" aria-label="${work.title}${en ? careerUiEn.sampleSuffix : "互动示例"}"></section>
        <div class="account"><p>${work.duty}</p><p>${work.result}</p></div>
        <details class="technical"><summary>${work.plate ? (en ? careerUiEn.techWithPlate : "实现方法与工程图纸") : (en ? careerUiEn.techNoPlate : "实现方法与流程")}</summary>
          <div class="flow"></div>
          <p>${work.method}</p>
          ${work.evidence ? `<p>${work.evidence}</p>` : ""}
        </details>
      </article>`;
    sheet.querySelector(".to-index").onclick = () => index(timeline, work.id);
    sheet.querySelector(".previous").onclick = () => read(previous, timeline, true);
    sheet.querySelector(".next").onclick = () => read(next, timeline, true);
    const article = sheet.querySelector("article");
    const key = "archive/" + work.id;
    article.querySelector(".case-title").prepend(illustration(key, work.title + (en ? careerUiEn.illustrationSuffix : "插画")));
    selectMonitor(key, work.title);
    const saved = history.state;
    const bookmark = !focus && saved?.career;
    careerExample(article.querySelector(".sample"), work.id, bookmark?.progress);
    const notes = article.querySelector(".technical");
    if (work.plate) {
      const system = ENGINEERING_SYSTEMS.find((s) => s.img.endsWith("/" + work.plate + ".webp"));
      const pair = SPECIMEN_PAIRS.find((item) => item.e.id === system?.specimenId);
      const plate = new Image();
      plate.className = "plate";
      plate.loading = "lazy";
      plate.alt = work.title + (en ? careerUiEn.diagramSuffix : "流程图");
      plate.src = new URL("../../assets/media/" + work.plate + ".webp", import.meta.url).href;
      notes.append(plate);
      if (pair) notes.append(specimenLink(pair));
    }
    drawing(article, work);
    if (bookmark) {
      notes.open = saved.open;
      restoreCase(article, bookmark);
    }
    related(article, "career/" + work.id, timeline ? "timeline" : undefined);
    page.scrollTop = 0;
    if (focus) article.querySelector("h2").focus({ preventScroll: true });
  }

  if (entry) read(entry, fromTimeline, false);
  else index(fromTimeline);
}

function workButton(work, open) {
  const button = document.createElement("button");
  button.dataset.work = work.id;
  button.textContent = work.short || work.title;
  button.title = work.title;
  button.onclick = () => open(work);
  return button;
}

function highlights(container, open) {
  const en = isEn();
  const worksList = getWorks(getLang());
  container.innerHTML = '<div class="features"></div><div class="more-work"></div>';
  const list = container.querySelector(".features");
  for (const work of worksList.filter((work) => work.cover)) {
    const button = workButton(work, open);
    button.innerHTML = `<span><small>${work.title}${work.id === "script" ? `<span class="try">${en ? careerUiEn.tryBranch : "选剧情"}</span>` : ""}</small>
      <strong>${work.headline}</strong>
      <span class="impact">${work.impact}</span>
      <span class="sample-size">${work.scope}</span></span>`;
    button.prepend(illustration("archive/" + work.cover, ""));
    list.append(button);
  }
  const more = container.querySelector(".more-work");
  for (const work of worksList.filter((work) => !work.cover)) more.append(workButton(work, open));
}

function milestones(container, open) {
  const en = isEn();
  const lang = getLang();
  const listData = getPositions(lang);
  const edu = getEducation(lang);
  container.innerHTML = '<div class="timeline"></div>';
  const list = container.firstElementChild;
  for (const position of listData) {
    const stop = document.createElement("section");
    stop.innerHTML = `<small>${position.period}${ui().metaSep}${position.role}</small>
      <h2>${position.heading}</h2><p>${position.account}</p>
      <div class="more-work"></div>`;
    for (const work of position.work) {
      stop.querySelector(".more-work").append(workButton(work, open));
    }
    list.append(stop);
  }
  const background = document.createElement("small");
  background.textContent = (en ? careerUiEn.backgroundPrefix : "专业背景　") + edu.join(" · ");
  const direction = document.createElement("small");
  direction.textContent = en
    ? careerUiEn.directionLine
    : "技术方向　自然语言处理、信息检索与多模态内容生成";
  list.append(background, direction);
}

export function pixelIcon(key) {
  const icon = SPECIMEN_ICONS[key];
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "pixelIcon";
  canvas.width = icon.w;
  canvas.height = icon.h;
  const ctx = canvas.getContext("2d");
  for (const layer of icon.layers) {
    ctx.fillStyle = "#" + layer.color.toString(16).padStart(6, "0");
    layer.bits.forEach((set, i) => {
      if (set) ctx.fillRect(i % icon.w, Math.floor(i / icon.w), 1, 1);
    });
  }
  return canvas;
}
function portfolio(page) {
  const en = isEn();
  page.innerHTML = `<div class="computer"><aside><h1 id="title">${en ? careerUiEn.projectsTitle : "开源项目"}</h1><div></div></aside><article aria-live="polite"></article></div>`;
  const article = page.querySelector("article");
  choices(
    page.querySelector("aside div"),
    projects.map((p) => p.name),
    (i) => {
      const project = projects[i];
      const steps = en && project.stepsEn ? project.stepsEn : project.steps;
      const description = en && project.descriptionEn ? project.descriptionEn : project.descriptionZh;

      article.scrollTop = 0;
      article.innerHTML = `<small>KKenny0 / ${project.url.split("/").pop()}</small><h2>${project.name}</h2><div class="language">${project.language}</div><div class="projectFlow">${steps.map((step) => "<span>" + step + "</span>").join(" → ")}</div><p>${description}</p><a href="${project.url}" target="_blank" rel="noopener noreferrer">${en ? careerUiEn.viewOnGithub : "在 GitHub 查看项目 ↗"}</a>`;
      article.querySelector("h2").prepend(pixelIcon(project.icon));
      const id = slug(project);
      const key = "projects/" + id;
      article.prepend(illustration(key, project.name + (en ? careerUiEn.projectCoverSuffix : "项目封面")));
      selectMonitor(key, project.name);
      if (id === "videowipe") videoWipe(article);
      else projectDemo(article, id);
      related(article, key);
    },
    Math.max(
      0,
      projects.findIndex((p) => slug(p) === deskSelection()[1]),
    ),
  );
}

let writingMemory;

export function setWritingMemory(memory) {
  writingMemory = memory;
}

function writing(page) {
  const en = isEn();
  const topicKeys = ["", "agents", "context", "memory", "notes"];
  const notes = SPECIMEN_PAIRS.map((pair) => {
    if (!en) return pair.s;
    const translated = SPECIMENS_EN[pair.pairIndex].s;
    return { ...pair.s, ...translated };
  });
  const selected = deskSelection()[1] || writingMemory?.current();
  let initial = [...articles, ...notes].find((item) => item.id === selected);
  const initialTopic = notes.includes(initial)
    ? "notes"
    : (history.state?.filter ?? initial?.topic);
  page.innerHTML = `<div class="paper-heading"><h1 id="title">${en ? careerUiEn.writingTitle : "写作与手稿"}</h1><small></small></div>
 <div class="filters"></div>
 <div class="papers"><aside aria-label="${en ? careerUiEn.writingListLabel : "篇目"}"></aside><article aria-live="polite"></article></div>`;
  const article = page.querySelector("article");
  const index = page.querySelector("aside");
  const progress = page.querySelector(".paper-heading small");
  choices(
    page.querySelector(".filters"),
    en ? careerUiEn.writingFilters : ["全部文章", "智能体", "上下文", "记忆", "随笔摘录"],
    (i) => {
      const topic = topicKeys[i];
      const entries =
        topic === "notes"
          ? notes
          : articles.filter((a) => !topic || a.topic === topic);
      choices(
        index,
        entries.map((a) => a.title),
        (n) => {
          const item = entries[n];
          const unit = topic === "notes"
            ? (en ? careerUiEn.writingUnitNote : "条")
            : (en ? careerUiEn.writingUnitArticle : "篇");
          progress.textContent = `${n + 1} / ${entries.length} ${unit}`;
          const sourceText = en && item.url ? careerUiEn.writingSourceZhihu : item.source;
          const bodyText = en && item.teaserEn ? item.teaserEn : (item.teaser || item.excerpt);
          article.innerHTML = `<small>${item.date ? item.date + ui().metaSep : ""}${sourceText}</small><h2>${item.title}</h2><p>${bodyText}</p>${item.url ? '<a target="_blank" rel="noopener noreferrer" href="' + item.url + '">' + (en ? careerUiEn.writingReadZhihu : "前往知乎阅读全文 ↗") + "</a>" : ""}`;
          const cover = topic === "notes" ? "writing/index" : "writing/" + (articles.indexOf(item) + 1);
          article.prepend(illustration(cover, item.title + (en ? careerUiEn.writingCoverSuffix : "题图")));
          selectMonitor(cover, item.title);
          if (topic === "notes") {
            selectPage("writing/" + item.id, topic);
            article.append(specimenLink(SPECIMEN_PAIRS[n]));
          } else {
            related(article, "writing/" + item.id, topic);
            writingMemory?.remember(item.id);
          }
          article.scrollTop = 0;
        },
        Math.max(0, entries.indexOf(initial)),
      );
      initial = null;
      const active = index.querySelector("[aria-pressed=true]");
      index.scrollTop = active
        ? active.getBoundingClientRect().top - index.getBoundingClientRect().top
        : 0;
    },
    Math.max(0, topicKeys.indexOf(initialTopic)),
  );
  Array.from(page.querySelector(".filters").children).slice(1).forEach((button, index) => {
    button.prepend(itemIcon(6 + index));
  });
}
