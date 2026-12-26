import { BOOKS } from "../../books.js";
import { ALBUMS } from "../../albums.js";
import { createInitialFitnessGrid, FITNESS_MODES } from "../../fitness.js";
import { articles } from "./desk.js";
import { isEn } from "./i18n.js";
import { setWritingMemory } from "./readers.js";
import { defaults } from "./studio-content.js";

const schedule = createInitialFitnessGrid();
const modes = new Map(FITNESS_MODES.map((mode) => [mode.id, mode]));
const topicColors = { agents: "#ba5734", context: "#247573", memory: "#615184" };

function piece(parent, name) {
  const element = document.createElement("span");
  element.className = name;
  parent.append(element);
  return element;
}

function readingMarks(cover, book, read, en) {
  const bookmark = read("coast.bookmark." + book.id);
  const tabs = [];
  book.highlights.forEach((_, index) => {
    if (read(`coast.note.${book.id}.${index}`)?.trim()) tabs.push(index);
  });
  const marked = book.highlights.some((_, index) => bookmark === String(index));
  const description = [];
  if (marked) {
    const number = Number(bookmark) + 1;
    description.push(en ? `Bookmark at passage ${number}` : `书签在第 ${number} 段`);
  }
  if (tabs.length) description.push(en ? `Annotated passages: ${tabs.length}` : `已批注 ${tabs.length} 段`);
  if (description.length) cover.setAttribute("aria-description", description.join(" · "));
  else cover.removeAttribute("aria-description");

  const signature = [marked ? bookmark : "", ...tabs].join("/");
  if ((cover.dataset.marks || "") === signature) return;
  cover.dataset.marks = signature;
  cover.querySelector(".echo-marks")?.remove();
  if (!signature) return;
  const marks = piece(cover, "echo-marks");
  marks.setAttribute("aria-hidden", "true");
  if (marked) {
    const ribbon = piece(marks, "echo-ribbon");
    ribbon.style.height = 7 + Number(bookmark) * 2 + "px";
  }
  for (const index of tabs) {
    const tab = piece(marks, "echo-tab");
    tab.style.top = 28 + index * 16 + "%";
    tab.style.backgroundColor = ["#ffcd68", "#74d7bf", "#f08a61"][index % 3];
  }
}

export function installEchoes({ world, read, save }) {
  const current = () => read("coast.article");
  setWritingMemory({
    current,
    remember(id) {
      if (id !== current()) save("coast.article", id);
    },
  });

  const sleeve = piece(world, "echo-sleeve");
  const slip = piece(world, "echo-slip");
  const card = piece(world, "echo-practice");
  for (const object of [sleeve, slip, card]) object.setAttribute("role", "img");
  const heading = piece(card, "echo-heading");
  const cells = schedule.map(() => piece(card, "echo-day"));

  function refresh() {
    const en = isEn();
    const deskId = read("coast.book") || defaults.book;
    for (const cover of world.querySelectorAll('.cover[data-room="1"], .deskBook')) {
      const book = BOOKS.find((item) => item.id === (cover.dataset.item || deskId));
      if (book) readingMarks(cover, book, read, en);
    }

    const albumId = read("coast.album");
    const album = ALBUMS.find((item) => item.id === albumId);
    sleeve.hidden = !album || album.id === defaults.album;
    if (!sleeve.hidden) {
      const art = new URL("../../assets/covers/album_" + album.id + ".png", import.meta.url);
      sleeve.style.backgroundImage = `url("${art.href}")`;
      sleeve.style.setProperty("--label", "#" + album.sleeveColor.toString(16).padStart(6, "0"));
      sleeve.setAttribute("aria-label", (en ? "Your record · " : "你选的唱片 · ") + album.title);
    }

    const articleId = current();
    const index = articles.findIndex((item) => item.id === articleId);
    slip.hidden = index < 0;
    if (index >= 0) {
      const article = articles[index];
      slip.textContent = String(index + 1).padStart(2, "0");
      slip.style.backgroundColor = topicColors[article.topic];
      slip.setAttribute("aria-label", (en ? "Last article opened · " : "上次打开的文章 · ") + article.title);
    }

    let completed = 0;
    schedule.forEach((initial, day) => {
      const status = read("coast.practice." + day) ?? read("coast.demo." + day);
      const choice = read("coast.practice.mode." + day);
      const mode = choice === "rest" ? null : modes.get(choice) || modes.get(initial);
      const done = status === "yes" && !!mode;
      cells[day].style.backgroundColor = done ? "#" + mode.color.toString(16).padStart(6, "0") : "";
      if (done) completed++;
    });
    card.hidden = !completed;
    if (completed) {
      heading.textContent = en ? "YOU" : "我的";
      card.setAttribute("aria-label", en ? `Your training · ${completed} of ${schedule.length} days` : `你的训练 · 已打卡 ${completed} / ${schedule.length} 天`);
    }
  }

  refresh();
  return refresh;
}
