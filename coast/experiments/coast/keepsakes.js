import { isEn, onLangChange } from "./i18n.js";

const storageKey = "coast.keepsakes";
const finds = [
  {
    id: "ribbon",
    pet: "cat",
    stop: "basket",
    zh: ["三花猫 · 蓝书签", "《沉思录》", "猫从篮边勾出一截蓝丝带。夹着它的那一页，写的是给自己留一处安静的地方。"],
    en: ["Calico · Blue bookmark", "Meditations", "The cat hooked a blue ribbon out of the basket. It marked a passage about finding a quiet place within yourself."],
  },
  {
    id: "shot",
    pet: "dog",
    stop: "cushion",
    zh: ["吉娃娃 · 分镜卡", "Script-Weaver", "软垫下压着一张分镜卡。第一格只画了球，第二格才露出一只追上来的小狗。"],
    en: ["Chihuahua · Storyboard card", "Script-Weaver", "A card peeked out from under the cushion. The first frame shows a ball. In the next, a little dog races into view."],
  },
  {
    id: "margin",
    pet: "cat",
    stop: "perch",
    zh: ["三花猫 · 折角便笺", "《Claude Code: Session, Context 和 Memory 管理机制深度解析》", "猫在台阶上按住一张便笺。正面记着上次写到哪一行，背面只留了一句「下次从这里读起」。"],
    en: ["Calico · Folded note", "Claude Code: Session, Context and Memory", "The cat pinned a note to the step. On the front was the last line I wrote. On the back, a reminder to start there next time."],
  },
  {
    id: "pebble",
    pet: "dog",
    stop: "shore",
    zh: ["吉娃娃 · 白石子", "《刀锋》", "狗在水边嗅到一颗白石子。读到书末那圈涟漪时，我才想起，石子沉下去以后，水面还会动很久。"],
    en: ["Chihuahua · White pebble", "The Razor’s Edge", "The dog sniffed out a white pebble by the water. The last pages made me think of how long the ripples last after a stone sinks."],
  },
];

const found = new Set();

function note(item) {
  const [title, source, text] = isEn() ? item.en : item.zh;
  const entry = document.createElement("details");
  entry.className = "keepsake";
  const summary = document.createElement("summary");
  summary.textContent = title;
  const body = document.createElement("p");
  body.textContent = text;
  const credit = document.createElement("small");
  credit.textContent = source;
  entry.append(summary, body, credit);
  return entry;
}

export function renderKeepsakes(parent) {
  const section = document.createElement("div");
  section.className = "keepsakes";
  const heading = document.createElement("h2");
  heading.textContent = isEn() ? "Pet finds" : "猫狗拾物";
  for (const item of found) section.prepend(note(item));
  section.prepend(heading);
  if (!found.size) {
    const hint = document.createElement("p");
    hint.textContent = isEn() ? "Visit the cat and dog in the studio." : "回工作室看看猫狗找到了什么。";
    section.append(hint);
  }
  parent.append(section);
}

export function installKeepsakes({ world, frame, read, save }) {
  found.clear();
  for (const id of (read(storageKey) || "").split(",")) {
    const item = finds.find((entry) => entry.id === id);
    if (item) found.add(item);
  }

  const tray = document.createElement("div");
  tray.className = "pet-finds";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.setAttribute("aria-controls", "pet-notes");
  const panel = document.createElement("div");
  panel.id = "pet-notes";
  const link = document.createElement("a");
  link.href = "#1/specimens/1";
  tray.append(toggle, panel);
  frame.append(tray);

  function display(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    const label = isEn() ? "View pet finds" : "查看猫狗拾物";
    toggle.textContent = open ? (isEn() ? "Close" : "收起") : label + " · " + found.size;
  }

  function fill() {
    panel.replaceChildren();
    for (const item of found) panel.prepend(note(item));
    link.textContent = isEn() ? "Open specimen case →" : "打开标本匣 →";
    panel.append(link);
    if (found.size) panel.firstElementChild.open = true;
    display(!panel.hidden);
  }

  function remember() {
    save(storageKey, Array.from(found, (entry) => entry.id).join(","));
  }

  function discover({ pet, petStop }) {
    const item = finds.find((entry) => entry.pet === pet && entry.stop === petStop);
    if (!item || found.has(item)) return;
    found.add(item);
    if (panel.hidden) fill();
    else {
      panel.prepend(note(item));
      remember();
    }
  }

  toggle.onclick = () => {
    if (panel.hidden) remember();
    display(panel.hidden);
  };
  tray.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || panel.hidden) return;
    event.stopPropagation();
    display(false);
    toggle.focus();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!panel.hidden && !tray.contains(event.target)) display(false);
  });
  window.addEventListener("hashchange", () => display(false));
  panel.hidden = true;
  fill();
  onLangChange(fill);
  world.addEventListener("petstop", (event) => discover(event.detail));
  for (const pet of world.querySelectorAll("[data-pet-stop]")) discover(pet.dataset);
}
