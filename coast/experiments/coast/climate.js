import { approximatePosition, coastalWeather, localPeriod, localWeather, locationPermission } from "./sky-source.js";
import { CLIMATE_TEXT, getLang, onLangChange } from "./i18n.js";

const daylightKeys = ["auto", "dawn", "day", "dusk", "night"];
const weatherKeys = ["auto", "clear", "clouds", "mist", "rain", "after"];
const minute = 60_000;

function pick(keys, key) {
  return keys.includes(key) ? key : "auto";
}

function clock(date) {
  return [date.getHours(), date.getMinutes()].map(value => String(value).padStart(2, "0")).join(":");
}

function drawIcon(canvas, sky) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 22, 20);
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const moon = sky.period === "night";
  const overcast = sky.weather === "mist" || sky.weather === "rain";
  if (!overcast) {
    const fill = moon ? "#d6edff" : sky.period === "dusk" ? "#ffa66d" : "#ffcf70";
    for (let i = -5; i <= 5; i++) {
      const radius = Math.round(Math.sqrt(29 - i * i));
      rect(fill, 9 - radius, 8 + i, radius * 2 + 1, 1);
      if (moon) ctx.clearRect(12 - radius, 6 + i, radius * 2 + 1, 1);
    }
    for (const [x, y] of [[1, 7], [5, 0], [14, 1], [17, 7]]) rect("#fff2c5", x, y, 2, 2);
  }
  if (sky.weather !== "clear" && sky.weather !== "mist") {
    const color = overcast ? "#9eb4bf" : "#f2f6ed";
    rect("#7296a4", 4, 10, 16, 4);
    rect(color, 3, 9, 17, 4);
    rect(color, 6, 7, 10, 3);
    rect(color, 10, 5, 5, 2);
    rect(color, 17, 8, 2, 2);
  }
  if (sky.weather === "mist") {
    for (const [x, y] of [[4, 4], [1, 8], [6, 12]]) rect("#d1e2e1", x, y, 15, 2);
  } else if (sky.weather === "rain") {
    for (let i = 0; i < 3; i++) rect("#8ad5f0", 6 + i * 5, 15 + i % 2, 2, 3);
  } else {
    rect("#7bc7d2", 2, 16, 9, 1);
    rect("#a5dde3", 12, 16, 7, 1);
    rect("#7bc7d2", 6, 18, 9, 1);
  }
}

export function installClimate(read, save, render) {
  const panel = document.querySelector("#sky-choice");
  const trigger = document.querySelector("#climate");
  const tools = document.querySelector(".sky-tools");
  const dusk = document.querySelector("#dusk");
  const local = document.querySelector("#local-weather");
  const credit = document.querySelector("#weather-credit span");
  const status = document.querySelector("#weather-status");
  const periodLegend = panel.querySelector(".period legend");
  const weatherLegend = panel.querySelector(".weather legend");
  const periodLabel = periodLegend.querySelector("span");
  const weatherLabel = weatherLegend.querySelector("span");
  const selected = {
    period: pick(daylightKeys, read("coast.light")),
    weather: pick([...weatherKeys, "local"], read("coast.weather")),
  };
  const sky = {};
  let timer;
  let request;
  let permission;
  let reading;
  let lastAttemptMinute;
  let noticeKey = "";

  function text() {
    return CLIMATE_TEXT[getLang()];
  }

  function readingLabel() {
    if (!reading) return "";
    const copy = text();
    return (reading.labelKey && copy.sceneLabels[reading.labelKey]) || reading.label || copy.weather[sky.weather];
  }

  function syncDuskButton() {
    const copy = text();
    dusk.setAttribute("aria-label", copy.duskLabel);
    dusk.setAttribute("aria-pressed", sky.evening);
    dusk.textContent = sky.evening ? copy.duskDay : copy.duskEvening;
  }

  function syncStaticLabels() {
    const copy = text();
    periodLegend.firstChild.nodeValue = copy.periodLegend;
    weatherLegend.firstChild.nodeValue = copy.weatherLegend;
    for (const option of panel.querySelectorAll("[data-setting]")) {
      const table = option.dataset.setting === "period" ? copy.daylight : copy.weather;
      option.textContent = table[option.value];
    }
    syncDuskButton();
  }

  function updateSky(date) {
    const current = selected.period === "auto" ? localPeriod(date) : selected.period;
    const period = document.body.dataset.visit === "sunset" ? "dusk" : current;
    const automatic = selected.weather === "auto" || selected.weather === "local";
    const condition = automatic ? reading?.scene ?? coastalWeather(date) : selected.weather;
    if (period === sky.period && condition === sky.weather) return;
    const initialized = Boolean(sky.period);
    sky.period = period;
    sky.weather = condition;
    sky.evening = sky.period === "dusk" || sky.period === "night";
    sky.night = sky.period === "night";
    sky.rain = sky.weather === "rain";
    sky.mist = sky.weather === "mist";
    sky.wet = sky.rain || sky.weather === "after";
    sky.wind = { clear: .7, clouds: 1.35, mist: .35, rain: 1.15, after: .9 }[sky.weather];
    document.body.dataset.period = sky.period;
    document.body.dataset.weather = sky.weather;
    document.body.classList.toggle("evening", sky.evening);
    drawIcon(trigger.querySelector("canvas"), sky);
    syncDuskButton();
    if (initialized) render();
  }

  function show() {
    const date = new Date();
    updateSky(date);
    const copy = text();
    const syncing = selected.weather === "local";
    const automatic = syncing || selected.weather === "auto";
    const activeWeather = reading ? readingLabel() : copy.weather[sky.weather];
    const label = copy.daylight[sky.period] + " · " + activeWeather;
    trigger.querySelector("span").textContent = label;
    trigger.setAttribute("aria-label", copy.triggerPrefix + label);
    periodLabel.textContent = selected.period === "auto"
      ? copy.periodAuto(clock(date), copy.daylight[sky.period])
      : copy.manual;
    weatherLabel.textContent = automatic ? copy.weatherAuto(copy.weather[sky.weather]) : copy.manual;
    if (reading) weatherLabel.textContent = copy.weatherLocal(readingLabel(), clock(reading.time));
    credit.textContent = reading ? copy.creditMatched(copy.weather[sky.weather]) : copy.creditDefault;
    for (const option of panel.querySelectorAll("[data-setting]")) {
      option.setAttribute("aria-pressed", selected[option.dataset.setting] === option.value);
    }
    local.setAttribute("aria-pressed", syncing);
    local.textContent = syncing ? copy.syncStop : copy.syncStart;
    const message = request && !reading ? copy.notices.fetching : (noticeKey ? copy.notices[noticeKey] : "");
    if (status.textContent !== message) status.textContent = message;
  }

  function resetWeather() {
    request?.abort();
    request = null;
    if (permission) permission.onchange = null;
    permission = null;
    reading = null;
    lastAttemptMinute = null;
    noticeKey = "";
  }

  function useCoast(key) {
    resetWeather();
    selected.weather = "auto";
    save("coast.weather", "auto");
    noticeKey = key;
    show();
  }

  async function syncWeather(userAction) {
    if (!navigator.geolocation) return useCoast("noGeo");
    const controller = new AbortController();
    request = controller;
    let timeout;
    try {
      let grant = permission;
      if (!userAction) {
        grant ??= await locationPermission();
        if (request !== controller) return;
        if (grant?.state !== "granted") return useCoast("needPerm");
      }
      const position = await approximatePosition();
      if (request !== controller) return;
      grant ??= await locationPermission();
      if (request !== controller) return;
      if (grant?.state === "denied") return useCoast("permOff");
      if (grant && !permission) {
        permission = grant;
        permission.onchange = () => {
          if (permission === grant && grant.state !== "granted") useCoast("permOff");
        };
      }
      if (read("coast.weather") !== "local") save("coast.weather", "local");
      timeout = setTimeout(() => controller.abort(), 10_000);
      const result = await localWeather(position, controller.signal);
      if (request !== controller) return;
      reading = { ...result, time: new Date() };
      noticeKey = "";
    } catch (error) {
      if (request !== controller) return;
      if (error.code === 1) return useCoast("permDenied");
      reading = null;
      noticeKey = "syncFailed";
    } finally {
      clearTimeout(timeout);
      if (request === controller) {
        request = null;
        lastAttemptMinute = Math.floor(Date.now() / minute);
        show();
      }
    }
  }

  function refresh() {
    clearTimeout(timer);
    if (document.hidden) {
      if (!sky.period) show();
      return;
    }
    if (selected.weather === "local") {
      const elapsed = Math.floor(Date.now() / minute) - lastAttemptMinute;
      const interval = reading ? 30 : 5;
      if (!navigator.onLine) {
        resetWeather();
        noticeKey = "offlineResume";
      } else if (!request && (lastAttemptMinute == null || elapsed < 0 || elapsed >= interval)) {
        syncWeather(false);
      }
    }
    show();
    if (document.body.dataset.visit === "sunset" || selected.period === "auto" || selected.weather === "auto" || selected.weather === "local") {
      timer = setTimeout(refresh, minute - Date.now() % minute);
    }
  }

  function choose(setting, key) {
    if (selected[setting] === key && !noticeKey) return;
    if (key === "local" && !navigator.onLine) {
      noticeKey = "offlineNow";
      show();
      return;
    }
    if (setting === "weather") resetWeather();
    selected[setting] = key;
    if (key === "local") syncWeather(true);
    else save(setting === "period" ? "coast.light" : "coast.weather", key);
    refresh();
  }

  function fill(setting, keys) {
    const group = panel.querySelector("." + setting);
    const table = setting === "period" ? text().daylight : text().weather;
    for (const value of keys) {
      const option = document.createElement("button");
      option.textContent = table[value];
      option.value = value;
      option.dataset.setting = setting;
      option.onclick = () => choose(setting, value);
      group.append(option);
    }
    group.onkeydown = (event) => {
      const delta = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1}[event.key];
      const buttons = [...group.querySelectorAll("button")];
      if (!delta || !buttons.includes(event.target)) return;
      event.preventDefault();
      const next = buttons[(buttons.indexOf(event.target) + buttons.length + delta) % buttons.length];
      next.focus();
      next.click();
    };
  }

  function toggle(open) {
    panel.hidden = !open;
    document.body.classList.toggle("sky-open", open);
    trigger.setAttribute("aria-expanded", open);
    if (open) refresh();
  }
  fill("period", daylightKeys);
  fill("weather", weatherKeys);
  local.onclick = () => choose("weather", selected.weather === "local" ? "auto" : "local");
  trigger.onclick = () => toggle(panel.hidden);
  dusk.onclick = () => choose("period", sky.evening ? "day" : "dusk");
  document.addEventListener("pointerdown", (event) => {
    if (!panel.hidden && !tools.contains(event.target)) toggle(false);
  });
  tools.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !tools.contains(event.relatedTarget)) toggle(false);
  });
  document.addEventListener("keydown", (event) => {
    if (panel.hidden || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    toggle(false);
    trigger.focus();
  }, true);
  for (const event of ["focus", "pageshow", "offline", "coast:clock"]) {
    window.addEventListener(event, refresh);
  }
  window.addEventListener("online", () => {
    noticeKey = "";
    refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  onLangChange(() => {
    syncStaticLabels();
    show();
  });
  syncStaticLabels();
  refresh();
  return sky;
}
