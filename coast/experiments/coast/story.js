import { illustration } from "./stage.js";
import { switcher } from "./project-demos.js";
import { isEn } from "./i18n.js";
import { careerUiEn, storyEn } from "./career-en.js";
import { chooseEnding, ending as savedEnding, endings } from "./harbor.js";

const aftermath = [
  ["灯塔的光束扫过海湾。", "The lighthouse beam sweeps across the bay."],
  ["海上的船也闪了三次灯。", "A boat flashes back three times."],
  ["林遥把白色小船系在码头边。", "Lin Yao ties the white skiff to the pier."],
  ["海图上，航线绕过礁石，通向旧港。", "The chart shows a course past the reef into the old harbor."],
];

const routes = [
  {
    name: "去灯塔",
    place: "灯塔",
    prop: "黄铜钥匙",
    fact: "守塔人把一把黄铜钥匙交给林遥。",
    state: "林遥持有钥匙，灯室还锁着。",
    endings: [
      {
        label: "打开灯室",
        ending: "钥匙转过半圈，灯光扫过防波堤。远处，一艘船亮灯回应。",
        state: "林遥开了门，船收到了信号。",
        material: "灯室门锁、探照灯、防波堤外的船",
      },
      {
        label: "把钥匙交给同伴",
        ending: "同伴拿着钥匙上塔。林遥留在海边，看见一束手电光从窗口闪了三次。",
        state: "钥匙在同伴手中，林遥留在塔下。",
        material: "同行者、手电、塔顶窗口",
      },
    ],
  },
  {
    name: "去码头",
    place: "码头",
    prop: "半张海图",
    fact: "林遥在码头找到了父亲留下的半张海图。",
    state: "林遥有半张海图，航线还缺一段。",
    endings: [
      {
        label: "沿海图找船",
        ending: "沿着图上最后一道墨线，林遥绕过礁石。白色小船正随浪起伏。",
        state: "林遥找到了船，手里仍是半张海图。",
        material: "海图标记、礁石和小船",
      },
      {
        label: "把海图交给船长",
        ending: "船长展开另一半海图，两条墨线在旧港入口接到了一起。",
        state: "船长拼合了海图，航线已经完整。",
        material: "船长、另一半海图和旧港航线",
      },
    ],
  },
];

function frame(sheet, index, description) {
  const still = document.createElement("span");
  still.className = "still " + sheet;
  still.style.backgroundPosition = `${(index % 2) * 100}% ${Math.floor(index / 2) * 50}%`;
  still.setAttribute("role", "img");
  still.setAttribute("aria-label", description);
  return still;
}

function story(stage) {
  const en = isEn();
  const data = en ? storyEn.story : null;
  const list = en ? data.routes : routes;
  stage.innerHTML = `<div class="scene"></div>
    <div class="script-lines">
      <p>${en ? data.opening : "林遥收到一封信。「日落前，回到旧港。」"}</p>
      <div class="paths" role="group" aria-label="${en ? data.pathsLabel : "选择去处"}"></div>
      <p class="fact"></p>
      <div class="leaves" role="group" aria-label="${en ? data.leavesLabel : "选择下一步"}"></div>
      <output></output>
      <button type="button" hidden>${en ? "View the bay" : "看海湾"}</button>
    </div>`;
  const context = document.createElement("dl");
  context.className = "script-context";
  stage.closest(".case").querySelector(".technical .flow").before(context);

  function describe(route, choice) {
    if (en) {
      context.innerHTML = `<dt>${data.priorLabel}</dt><dd>${data.priorPrefix}${route.place} · ${route.prop}</dd>
        <dt>${data.materialLabel}</dt><dd>${choice?.material || data.materialPending}</dd>
        <dt>${data.nextActLabel}</dt><dd>${choice?.state || route.state}</dd>`;
      return;
    }
    context.innerHTML = `<dt>前情</dt><dd>日落前 · 旧港 · ${route.place} · ${route.prop}</dd>
      <dt>取材</dt><dd>${choice?.material || "选择下一步后确定"}</dd>
      <dt>下一幕</dt><dd>${choice?.state || route.state}</dd>`;
  }

  const scene = stage.querySelector(".scene");
  const leaves = stage.querySelector(".leaves");
  const output = stage.querySelector("output");
  const bay = stage.querySelector(".script-lines > button");
  bay.onclick = (event) => {
    event.stopPropagation();
    window.dispatchEvent(new CustomEvent("coast:bay"));
  };
  function visit(index) {
    bay.hidden = true;
    const route = list[index];
    const object = frame("routes", index + 4, route.prop);
    scene.replaceChildren(frame("frames", index + 2, route.fact), object);
    stage.querySelector(".fact").textContent = route.fact;
    leaves.replaceChildren();
    output.textContent = (en ? data.branchPrefix : "本条分支　") + route.state;
    describe(route);
    for (const [i, choice] of route.endings.entries()) {
      const { label, ending, state } = choice;
      const button = document.createElement("button");
      button.textContent = label;
      button.setAttribute("aria-pressed", false);
      const id = index * 2 + i;
      function showEnding() {
        for (const option of leaves.children) option.setAttribute("aria-pressed", option === button);
        scene.replaceChildren(frame("routes", id, ending));
        describe(route, choice);
        const next = aftermath[id][en ? 1 : 0];
        output.innerHTML = `<p>${ending}${en ? " " : ""}${next}</p><span>${en ? data.writeNextPrefix : "写入下一幕　"}${state}</span>`;
        bay.hidden = false;
      }
      button.onclick = () => {
        chooseEnding(id);
        showEnding();
      };
      leaves.append(button);
      if (savedEnding === id) showEnding();
    }
  }
  const paths = stage.querySelector(".paths");
  switcher(paths, list.map((r) => r.name), visit);
  if (savedEnding >= endings.dock) paths.querySelectorAll("button")[1].click();
}

const shots = [
  { actor: "林遥", place: "石阶", time: "00:01:16", line: "日落前，回到旧港。", image: "林遥坐在石阶上读信", scene: "第一幕 · 第 3 行" },
  { actor: "守塔人", place: "船坞", time: "00:02:41", line: "天快黑了，把灯带上。", image: "守塔人在船坞举起船灯", scene: "第一幕 · 第 16 行" },
  { actor: "守塔人", place: "塔门", time: "00:05:28", line: "这把钥匙只开得了最上面那扇门。", image: "守塔人在门口递出钥匙", scene: "第二幕 · 第 7 行" },
  { actor: "林遥", place: "码头", time: "00:06:13", line: "图上的线，怎么到这儿就断了？", image: "林遥迎风展开海图", scene: "第二幕 · 第 15 行" },
  { actor: "林遥", place: "塔顶", time: "00:08:24", line: "我终于知道这把钥匙能开什么了。", image: "林遥站在塔顶举起钥匙", scene: "第三幕 · 第 12 行" },
  { actor: "守塔人", place: "灯室", time: "00:09:31", line: "看，海面上有人回应了。", image: "守塔人转动灯室的透镜", scene: "第三幕 · 第 26 行" },
];

function editing(stage) {
  const en = isEn();
  const list = en ? storyEn.shots : shots;
  const copy = storyEn.editing;
  stage.innerHTML = `<p>${en ? copy.prompt : "点一个镜头，找出同一个人在另外两集里的画面。"}</p>
    <div class="film" role="group" aria-label="${en ? copy.groupLabel : "三集短剧的六个镜头"}"></div>
    <output></output>`;
  const film = stage.querySelector(".film");
  function select(index) {
    const selected = list[index];
    const matches = [];
    for (const [i, button] of [...film.children].entries()) {
      const match = selected.actor === list[i].actor;
      button.classList.toggle("match", match);
      button.setAttribute("aria-pressed", index === i);
      if (match) matches.push(list[i].place);
    }
    const isLin = index === 0 || index === 3 || index === 4;
    if (en) {
      const clue = isLin ? copy.clueLin : copy.clueKeeper;
      stage.querySelector("output").innerHTML =
        `<strong>${selected.actor} · ${selected.place}</strong> · ${matches.join(" → ")}<br>${copy.basisLabel}: ${clue}<br>${copy.lineLabel}: "${selected.line}"`;
      return;
    }
    const clue = isLin
      ? "红围巾、短发和她在信中读到的约定"
      : "白胡子、针织帽和他看守灯塔的职责";
    stage.querySelector("output").innerHTML = `<strong>${selected.actor} · ${selected.place}</strong>　${matches.join(" → ")}<br>判断依据　${clue}<br>本镜台词　「${selected.line}」`;
  }
  for (const [index, shot] of list.entries()) {
    const button = document.createElement("button");
    const ep = Math.floor(index / 2) + 1;
    const episode = en ? copy.episodeLabel(ep, shot.place) : `第${ep}集 · ${shot.place}`;
    button.append(frame("frames", index, shot.image), episode);
    button.setAttribute("aria-label", episode + (en ? ", " : "，") + shot.image);
    button.onclick = () => select(index);
    film.append(button);
  }
  select(0);
}

function recovery(stage, progress) {
  const en = isEn();
  const list = en ? storyEn.shots : shots;
  const copy = storyEn.recovery;
  const sequence = [0, 2, 4, 5];
  stage.innerHTML = `<div class="reel"></div>
    <div class="playback"><button>${en ? copy.startBtn : "开始生成"}</button><output></output></div>`;
  const reel = stage.querySelector(".reel");
  const play = stage.querySelector("button");
  const status = stage.querySelector("output");
  function show(index, state, label) {
    const node = reel.children[index];
    const still = sequence[index];
    node.dataset.state = state;
    node.replaceChildren(frame(state === "done" ? "frames" : "drafts", still, list[still].image), label);
  }
  function reset() {
    for (let i = 0; i < sequence.length; i++) show(i, "waiting", en ? copy.waiting : "待生成");
    status.textContent = en ? copy.idleStatus : "四个镜头已拆分。试试中途发生故障时会怎样。";
    play.textContent = en ? copy.startBtn : "开始生成";
    delete stage.dataset.progress;
  }

  function summarize(complete) {
    stage.dataset.progress = complete ? "complete" : "interrupted";
    status.textContent = complete
      ? (en ? copy.completeStatus : "4 / 4 已通过。只重跑了第三镜，其余三个镜头沿用此前的结果。")
      : (en ? copy.interruptedStatus : "3 / 4 已通过。第三镜中断，第四镜独立完成。可以从断点继续。");
    play.textContent = complete
      ? (en ? copy.resetBtn : "重置演示")
      : (en ? copy.retryBtn : "从断点恢复");
    play.removeAttribute("aria-disabled");
  }

  reel.replaceChildren(...sequence.map(() => document.createElement("div")));
  if (progress) {
    const complete = progress === "complete";
    for (let i = 0; i < sequence.length; i++) {
      if (!complete && i === 2) show(i, "failed", en ? copy.failed : "已中断");
      else show(i, "done", en ? copy.done : "已通过");
    }
    summarize(complete);
  } else reset();

  async function process(index, fail) {
    show(index, "active", fail ? (en ? copy.activeFail : "生成中") : (en ? copy.activePass : "生成并检查"));
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const still = reel.children[index].firstElementChild;
      await still.animate([{ opacity: 0.45 }, { opacity: 1 }], {
        duration: 480, easing: "steps(6)",
      }).finished;
    }
    if (fail) show(index, "failed", en ? copy.failed : "已中断");
    else show(index, "done", en ? copy.done : "已通过");
  }
  play.onclick = async () => {
    if (play.getAttribute("aria-disabled") === "true") return;
    if (stage.dataset.progress === "complete") {
      reset();
      return;
    }
    const retry = stage.dataset.progress === "interrupted";
    play.setAttribute("aria-disabled", true);
    play.textContent = retry ? (en ? copy.resumingBtn : "恢复中") : (en ? copy.runningBtn : "生成中");
    status.textContent = retry
      ? (en ? copy.resumingStatus : "保留已完成的三个镜头，重新生成第三镜。")
      : (en ? copy.runningStatus : "逐镜生成并记录检查结果。");
    for (let i = 0; i < sequence.length; i++) {
      if (reel.children[i].dataset.state === "done") continue;
      await process(i, !retry && i === 2);
      if (!stage.closest("dialog[open]")) return;
    }
    summarize(retry);
  };
}

function atlas(stage) {
  const en = isEn();
  const list = en ? storyEn.shots : shots;
  const copy = storyEn.atlas;
  stage.innerHTML = `<div class="proof">
      <figure><div class="sketch"></div><figcaption>${en ? copy.sketchCaption : "分镜稿"}</figcaption></figure>
      <figure><div class="original"></div><figcaption></figcaption></figure>
    </div><div class="source-lines"><div class="locations" role="group" aria-label="${en ? copy.locationsLabel : "选择分镜"}"></div><output></output></div>`;
  switcher(stage.querySelector(".locations"), list.map((shot) => shot.place), (index) => {
    const shot = list[index];
    stage.querySelector(".sketch").replaceChildren(frame("drafts", index, shot.image + (en ? copy.sketchAltSuffix : "手稿")));
    stage.querySelector(".original").replaceChildren(frame("frames", index, shot.image));
    stage.querySelector(".original + figcaption").textContent = (en ? copy.originalPrefix : "原片 ") + shot.time;
    stage.querySelector("output").innerHTML = en
      ? `<small>${copy.scriptPrefix}${shot.scene}</small><p>${shot.actor}: "${shot.line}"</p>`
      : `<small>剧本　${shot.scene}</small><p>${shot.actor}　「${shot.line}」</p>`;
  });
}

function narration(stage) {
  const en = isEn();
  const styles = en
    ? storyEn.copy.styles
    : [
        ["简明", "这盏台灯有三档亮度，轻触即可切换。"],
        ["对话", "光太亮了？碰一下灯座试试，三档亮度随你挑。"],
        ["故事", "故事翻到最后一页，她轻碰灯座，把三档灯光调到最暗的一档。"],
        ["使用指南", "轻触灯座，每触一次换一档。试过三档后，选一档适合阅读的亮度。"],
        ["韵律", "指尖轻点，光线一转。三档明暗，随手可换。"],
      ];
  stage.innerHTML = `<p>${en ? storyEn.copy.sourceLine : "原稿　台灯有三档亮度，轻触灯座调节。"}</p><div class="styles"></div><output></output>`;
  switcher(stage.querySelector(".styles"), styles.map(([name]) => name), (index) => {
    stage.querySelector("output").textContent = styles[index][1];
  });
}

function questions(stage) {
  const en = isEn();
  const answers = en
    ? storyEn.qa.answers
    : [
        ["周六几点关门？", "周六晚上八点闭馆。", "周六　09:00 – 20:00"],
        ["周三呢？", "周三下午五点闭馆。", "周一至周五　09:00 – 17:00"],
        ["周日也能去吗？", "手册没有写周日的安排，需要向阅览室确认。", null],
      ];
  stage.innerHTML = `<p>${en ? storyEn.qa.prompt : "向海湾阅览室提问"}</p><div class="questions"></div>
    <output></output><div class="citation"></div>`;
  switcher(stage.querySelector(".questions"), answers.map(([question]) => question), (index) => {
    const [, answer, evidence] = answers[index];
    stage.querySelector("output").textContent = answer;
    stage.querySelector(".citation").textContent = evidence
      ? (en ? storyEn.qa.citationPrefix : "《阅览室手册》　开放时间 / ") + evidence
      : (en ? storyEn.qa.noSunday : "《阅览室手册》　开放时间只列出了工作日和周六。");
  });
}

function search(stage) {
  const en = isEn();
  const list = en
    ? storyEn.search.questions
    : [
        ["今天借出去多少本书？", "「借出去」对应借出日期，统计今天借出的册数。", "borrowed_on"],
        ["本日借阅量", "「本日借阅量」也是今天借出的册数，两种问法对应同一条查询。", "borrowed_on"],
        ["今天还了多少本？", "「还了」把统计条件换成了归还日期，统计今天归还的册数。", "returned_on"],
      ];
  stage.innerHTML = `<p>${en ? storyEn.search.prompt : "在海湾书房换个问法"}</p><div class="queries"></div>
    <output></output><code></code>`;
  switcher(stage.querySelector(".queries"), list.map(([name]) => name), (index) => {
    const [, explanation, field] = list[index];
    stage.querySelector("output").textContent = explanation;
    stage.querySelector("code").textContent = `SELECT COUNT(*) FROM loans WHERE ${field} = CURRENT_DATE`;
  });
}

const examples = {
  script: ["海湾来信", story],
  editing: ["跨集人物", editing],
  comic: ["断点续跑", recovery],
  atlas: ["分镜校对", atlas],
  copy: ["五种口播", narration],
  qa: ["文档问答", questions],
  search: ["问法匹配", search],
};

export function careerExample(stage, id, progress) {
  const en = isEn();
  const [titleZh, render] = examples[id];
  const title = en ? storyEn.titles[id] : titleZh;
  const body = document.createElement("div");
  body.className = "example-" + id;
  stage.innerHTML = `<h3>${title}<small>${en ? careerUiEn.fictionalTag : "虚构示例"}</small></h3>`;
  stage.append(body);
  render(body, progress);
  body.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const page = stage.closest("#page");
    const viewport = page.getBoundingClientRect();
    const nav = page.querySelector(".leaf-nav").getBoundingClientRect();
    const hidden = stage.getBoundingClientRect().bottom - viewport.bottom + 8;
    const space = button.getBoundingClientRect().top - Math.max(viewport.top, nav.bottom) - 6;
    if (hidden > 0 && space > 0) page.scrollTop += Math.min(hidden, space);
  });
  const art = { copy: "desk-lamp", qa: "library-card" };
  if (art[id]) {
    const illustrationArea = document.createElement("div");
    illustrationArea.className = "reading-example";
    body.before(illustrationArea);
    illustrationArea.append(illustration("archive/" + art[id], ""), body);
  }
}
