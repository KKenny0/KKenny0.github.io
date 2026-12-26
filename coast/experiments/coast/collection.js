import { face } from "./stage.js";
import { ALBUMS_EN, isEn, ui } from "./i18n.js";

export function expression(index) {
  document.querySelector(".speech .portrait")?.replaceWith(face(index));
}

export function readingNotes(page, item, read, save, refresh) {
  const copy = ui();
  const turn = page.querySelector(".turn");
  const quote = page.querySelector("blockquote");
  quote.setAttribute("aria-live", "polite");
  turn.innerHTML = `<button>${copy.prevHighlight}</button><span></span><button>${copy.nextHighlight}</button>
    <button class="mark" aria-pressed="false">${copy.addBookmark}</button>`;
  const notes = document.createElement("details");
  notes.className = "margins";
  notes.innerHTML = `<summary>${copy.myNotes}</summary>
    <textarea maxlength="500" aria-label="${copy.noteAria}" rows="3"></textarea>
    <output></output>`;
  turn.after(notes);
  const field = notes.querySelector("textarea");
  const summary = notes.querySelector("summary");
  const status = notes.querySelector("output");
  const [previous, next, mark] = turn.querySelectorAll("button");
  const ribbon = document.createElement("i");
  ribbon.className = "ribbon";
  page.querySelector(".sleeve").append(ribbon);
  const key = "coast.bookmark." + item.id;
  const count = item.highlights.length;
  let index = Number(read(key));
  if (!Number.isInteger(index) || index < 0 || index >= count) index = 0;
  const annotation = () => "coast.note." + item.id + "." + index;
  function showBookmark() {
    const marked = read(key) === String(index);
    mark.setAttribute("aria-pressed", marked);
    mark.textContent = marked ? copy.removeBookmark : copy.addBookmark;
    ribbon.hidden = !marked;
  }
  function change(step) {
    index = (index + step + count) % count;
    quote.textContent = item.highlights[index];
    turn.querySelector("span").textContent = (index + 1) + " / " + count;
    field.value = read(annotation()) || "";
    summary.textContent = field.value ? copy.myNotesCount : copy.myNotes;
    status.textContent = copy.noteSavedPerQuote;
    showBookmark();
    if (step) {
      expression([10, 11, 8][index % 3]);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        quote.animate([
          { opacity: .3, transform: "translateX(" + step * 10 + "px)" },
          { opacity: 1, transform: "translateX(0)" },
        ], { duration: 210, easing: "ease-out" });
      }
    }
  }
  previous.onclick = () => change(-1);
  next.onclick = () => change(1);
  mark.onclick = () => {
    save(key, read(key) === String(index) ? "" : String(index));
    showBookmark();
    refresh();
    expression(ribbon.hidden ? 10 : 9);
  };
  field.oninput = () => {
    const saved = save(annotation(), field.value);
    status.textContent = saved ? copy.noteSavedLocal : copy.noteSavedTabOnly;
    summary.textContent = field.value ? copy.myNotesCount : copy.myNotes;
  };
  change(0);
}

export function recordSleeve(page, item, paused) {
  const copy = ui();
  const albumEn = isEn() ? ALBUMS_EN[item.id] : null;
  const genre = albumEn?.genre ?? item.genre;
  const fitnessTag = albumEn?.fitnessTag ?? item.fitnessTag;
  const sleeve = page.querySelector(".sleeve");
  const deck = document.createElement("div");
  deck.className = "vinyl";
  deck.classList.toggle("stopped", paused);
  deck.style.setProperty("--vinyl-label", "#" + item.sleeveColor.toString(16).padStart(6, "0"));
  deck.innerHTML = `<div class="plinth"></div><div class="paper-bag"></div>
    <div class="vinyl-disc"><i></i></div><div class="tonearm"></div>`;
  deck.setAttribute("aria-hidden", "true");
  sleeve.prepend(deck);
  const turn = page.querySelector(".turn");
  const handle = document.createElement("button");
  handle.className = "handle";
  turn.prepend(handle);
  const notes = document.createElement("details");
  notes.className = "liner";
  const sep = copy.metaSep;
  notes.innerHTML = `<summary>${copy.linerNotes}</summary>
    <div><b>${item.artist}</b>${isEn() ? " · " : "　"}${item.title}<br>${item.year}${sep}${genre}${sep}${copy.tracksCount(item.tracks)}<br>${fitnessTag}</div>`;
  turn.after(notes);
  const states = copy.vinylStates;
  const names = copy.vinylActions;
  const status = document.createElement("output");
  status.className = "deck-status";
  status.setAttribute("role", "status");
  sleeve.after(status);
  let phase = 0;
  function showPhase() {
    deck.dataset.phase = phase;
    handle.textContent = names[phase];
    status.textContent = phase === 3 && deck.classList.contains("stopped") ? copy.vinylPaused : states[phase];
    sleeve.classList.toggle("unpacked", phase !== 0);
  }
  handle.onclick = () => {
    phase = (phase + 1) % names.length;
    expression([8, 12, 14, 9][phase]);
    showPhase();
  };
  showPhase();
  return (stopped) => {
    deck.classList.toggle("stopped", stopped);
    showPhase();
  };
}
