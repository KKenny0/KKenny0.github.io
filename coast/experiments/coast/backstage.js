import { isEn } from "./i18n.js";
import { switcher } from "./project-demos.js";

const stages = [
  {
    image: "layout",
    zh: ["空间布局", "书房和影音室在楼上，工作间和训练区在楼下。中央的楼梯把四个房间连在一起。"],
    en: ["Layout", "A central staircase connects the library and listening room upstairs to the desk and workout area below."],
  },
  {
    image: "people",
    zh: ["人物调整", "窗边的读者摘下帽子，戴上眼镜。楼下桌边的人也从低头看书改成了面对屏幕。"],
    en: ["Characters", "The reader wears glasses in place of a cap. Downstairs, the person at the desk looks up from a book toward the screen."],
  },
  {
    image: "rooms",
    zh: ["房间近景", "镜头移近后，书架上的封面、唱片墙上的专辑和训练板上的日程都能看清了。"],
    en: ["Close-ups", "Closer views reveal the book covers, albums on the wall and the schedule on the workout board."],
  },
  {
    image: "night",
    zh: ["夜间照明", "海面和石阶暗了下来。阅读灯照着书页，桌上的屏幕和音箱旁的落地灯也亮了起来。"],
    en: ["Night lighting", "The bay and stone steps fade into shadow. Light pools around the book, the monitor and the lamp beside the speakers."],
  },
];

export function openBackstage() {
  if (document.querySelector("dialog.backstage[open]")) return;
  const en = isEn();
  const lang = en ? "en" : "zh";
  const dialog = document.createElement("dialog");
  dialog.className = "backstage";
  dialog.setAttribute("aria-labelledby", "backstage-title");
  dialog.innerHTML = `
    <div class="strip">
      <span id="backstage-title">${en ? "Making the studio" : "工作室幕后"}</span>
      <button type="button">${en ? "Close" : "关闭"}</button>
    </div>
    <figure>
      <img width="880" height="588" alt="">
      <figcaption aria-live="polite"></figcaption>
    </figure>`;
  const figure = dialog.querySelector("figure");
  const image = figure.querySelector("img");
  const caption = figure.querySelector("figcaption");
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.onkeydown = (event) => event.stopPropagation();
  dialog.onclose = () => dialog.remove();
  switcher(figure, stages.map((stage) => stage[lang][0]), (index) => {
    const stage = stages[index];
    const [title, description] = stage[lang];
    image.alt = title;
    image.src = new URL(`art/history/${stage.image}.webp`, import.meta.url).href;
    caption.textContent = description;
  });
  document.body.append(dialog);
  dialog.showModal();
}
