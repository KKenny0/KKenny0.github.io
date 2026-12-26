const listeners = new Set();
let currentLang = "zh";

function normalizeLang(value) {
  if (!value || typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  if (lower === "en" || lower.startsWith("en-") || lower.startsWith("en_")) return "en";
  if (lower === "zh" || lower.startsWith("zh-") || lower.startsWith("zh_")) return "zh";
  return null;
}

export function resolveInitialLang(read) {
  const query = new URLSearchParams(location.search).get("lang");
  const fromQuery = normalizeLang(query);
  if (fromQuery) return fromQuery;

  const stored = normalizeLang(read?.("coast.lang"));
  if (stored) return stored;

  const primary =
    (Array.isArray(navigator.languages) && navigator.languages[0]) ||
    navigator.language ||
    "";
  if (normalizeLang(primary) === "en") return "en";
  return "zh";
}

function syncDocumentLang(lang) {
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
}

export function initLang(read) {
  currentLang = resolveInitialLang(read);
  syncDocumentLang(currentLang);
  return currentLang;
}

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === "en";
}

export function pickLang(zh, en) {
  return currentLang === "en" ? en : zh;
}

export function homeHref(lang = currentLang) {
  return lang === "en" ? "/" : "/zh/";
}

export function setLang(next, save) {
  const normalized = normalizeLang(next) || "zh";
  const changed = normalized !== currentLang;
  currentLang = normalized;
  syncDocumentLang(currentLang);
  save?.("coast.lang", currentLang);

  const params = new URLSearchParams(location.search);
  if (params.has("lang")) {
    params.set("lang", currentLang);
    const search = "?" + params.toString();
    history.replaceState(history.state, "", location.pathname + search + location.hash);
  }

  if (changed) {
    for (const listener of listeners) listener(currentLang);
  }
  return currentLang;
}

export function onLangChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const UI = {
  zh: {
    pageTitle: "Kenny.OS · 错层滨海工作室",
    pageDescription:
      "在 Kenny 的滨海工作室里翻书、换唱片、查看项目与手稿，或陪三花猫和吉娃娃玩一会儿。",
    navLabel: "空间",
    frameLabel: "错层滨海工作室",
    interiorAlt:
      "错层滨海工作室，窗边有人看书，唱机旁有人听歌，楼下有人写作和打卡。",
    back: "← 返回",
    closeLabel: "关闭",
    fullscreen: "全屏",
    exitFullscreen: "退出全屏",
    langToggle: "EN",
    langToggleLabel: "Switch to English",
    classicHome: "传统主页",
    classicHomeLabel: "返回传统主页",
    guideLabel: "使用引导",
    guideText: "点空间或人物走近探索，可翻书、换唱片与看项目",
    guideDismiss: "关闭引导",
    storageNotice: "浏览器限制了存储，选择仅在本页保留",
    monitorPrefix: "显示器 · ",
    deskPrefix: "工作间　/　",
    slashSep: "　/　",
    metaSep: "　·　",
    specimensAction: "标本匣",
    fitnessBoard: "运动节律板",
    specimensStrip: "书房　/　标本匣",
    specimensTrayLabel: "六组标本",
    specimensLockedTitle: "第六组尚未解锁",
    specimensLockedBody: "选择前五组中的任意三组收录，即可阅读第六组。",
    specimensUnlockHint: (n) => `再收录 ${n} 组，解锁第六组`,
    specimensUnlocked: "已解锁第六组",
    specimensCollect: "收录这组",
    specimensCollected: "已收录",
    specimensReadBook: (title) => `翻阅《${title}》`,
    specimensLinkPrefix: "标本匣 · ",
    backTo: (source) => "← 返回" + source,
    backToSpaced: (source) => "← 返回 " + source,
    bookStrip: "书房　/　阅读划线",
    albumStrip: "影音室　/　唱片",
    weread: "微信读书",
    appleMusic: "Apple Music",
    tracksCount: (n) => `${n} 首曲目`,
    pauseTurntable: "暂停唱机",
    resumeTurntable: "继续转动",
    putOnDesk: "放到书桌",
    hangOnWall: "挂到墙上",
    restoreBook: "恢复默认在读",
    restoreAlbum: "恢复默认唱片",
    onDesk: "已放在书桌",
    onWall: "已挂在墙上",
    prevHighlight: "上一条",
    nextHighlight: "下一条",
    addBookmark: "夹书签",
    removeBookmark: "移除书签",
    myNotes: "我的批注",
    myNotesCount: "我的批注 · 1",
    noteAria: "当前划线的本机批注",
    noteSavedPerQuote: "按划线保存在本机",
    noteSavedLocal: "已保存在本机",
    noteSavedTabOnly: "批注仅在本页保留",
    linerNotes: "唱片内页",
    vinylStates: ["收在封套中", "已抽出", "已放上转盘", "唱针已落下，唱片转动中"],
    vinylActions: ["抽出唱片", "放到转盘", "落针", "收回唱片"],
    vinylPaused: "唱机已暂停",
    trainingStrip: "训练室　/　运动节律板",
    trainingTitle: "四周运动安排",
    trainingPlansTab: "运动安排",
    trainingPracticeTab: "我的体验",
    trainingCalendarAlt: "窗边的周历和训练鞋",
    trainingNoRecord: "暂无记录",
    trainingWeekNames: ["第一周", "第二周", "第三周", "第四周"],
    trainingWeekShort: ["一", "二", "三", "四"],
    trainingDayHeaders: ["一", "二", "三", "四", "五", "六", "日"],
    trainingGridLabel: "四周练习日，方向键切换日期",
    trainingExercisesLabel: "训练项目",
    trainingSoundtrack: (label, title) => `${label}配乐 · ${title}`,
    trainingViewAlbum: "查看专辑",
    trainingSummary: (count, total, todayLabel) =>
      `本机已打卡 ${count}/${total} 天` + (todayLabel ? " · 今日节律 " + todayLabel : ""),
    trainingDayHeading: (weekIdx, dayIdx, modeLabel) =>
      `第${"一二三四"[weekIdx]}周 · 周${"一二三四五六日"[dayIdx]} · ${modeLabel}`,
    trainingCellLabel: (weekNum, dayIdx, modeLabel, done) =>
      `第${weekNum}周 周${"一二三四五六日"[dayIdx]} ${modeLabel}${done ? " 已打卡" : ""}`,
    trainingRestHint: "选择训练项目后即可打卡",
    trainingSetRhythm: "设为今日节律",
    trainingRhythmSet: "已设为今日节律",
    trainingCheckIn: "打卡",
    trainingUndoCheckIn: "撤销打卡",
    trainingOverviewSummary: (labels) =>
      labels.length ? "四周安排 · " + labels.join("、") : "四周暂无记录",
    hideSpeech: "收起",
    readingSpeech: (title, stats) => `正在读《${title}》 · ${stats}`,
    listeningSpeech: (paused, artist, title) =>
      (paused ? "暂停 · " : "在听 · ") + artist + "《" + title + "》",
    deskSpeech: "我的工作经历、开源项目和写作",
    deskSource: "工作间",
    specimenSource: "标本匣",
    specimenObjects: ["黄铜罗盘", "齿轮盒", "胶片放大镜", "沙漏", "天平", "索引柜"],
  },
  en: {
    pageTitle: "Kenny.OS · Coastal Split-Level Studio",
    pageDescription:
      "Flip through books, spin records, inspect projects and notes, or play with the calico cat and chihuahua in Kenny's coastal studio.",
    navLabel: "Rooms",
    frameLabel: "Coastal Split-Level Studio",
    interiorAlt:
      "Split-level coastal studio: someone reads by the window, listens to records upstairs, and works and logs workouts downstairs.",
    back: "← Back",
    closeLabel: "Close",
    fullscreen: "Full",
    exitFullscreen: "Exit",
    langToggle: "中文",
    langToggleLabel: "切换为中文",
    classicHome: "Classic Home",
    classicHomeLabel: "Return to Classic Home",
    guideLabel: "Studio guide",
    guideText: "Click a room or character to explore books, records, and projects.",
    guideDismiss: "Dismiss guide",
    storageNotice: "Browser storage is restricted; choices stay for this tab only.",
    monitorPrefix: "Monitor · ",
    deskPrefix: "Workshop / ",
    slashSep: " / ",
    metaSep: " · ",
    specimensAction: "Specimens",
    fitnessBoard: "Fitness Board",
    specimensStrip: "Library / Specimen Case",
    specimensTrayLabel: "Six specimen pairs",
    specimensLockedTitle: "Pair 6 Locked",
    specimensLockedBody: "Collect any three of the first five pairs to unlock the sixth.",
    specimensUnlockHint: (n) => `Collect ${n} more to unlock Pair 6`,
    specimensUnlocked: "Pair 6 unlocked",
    specimensCollect: "Collect pair",
    specimensCollected: "Collected",
    specimensReadBook: (title) => `Read ${title}`,
    specimensLinkPrefix: "Specimens · ",
    backTo: (source) => "← Back to " + source,
    backToSpaced: (source) => "← Back to " + source,
    bookStrip: "Library / Highlights",
    albumStrip: "Listening / Vinyl",
    weread: "WeRead",
    appleMusic: "Apple Music",
    tracksCount: (n) => `${n} tracks`,
    pauseTurntable: "Pause",
    resumeTurntable: "Resume",
    putOnDesk: "Put on desk",
    hangOnWall: "Hang on wall",
    restoreBook: "Restore default",
    restoreAlbum: "Restore default",
    onDesk: "On the desk",
    onWall: "On the wall",
    prevHighlight: "Prev",
    nextHighlight: "Next",
    addBookmark: "Bookmark",
    removeBookmark: "Remove",
    myNotes: "My notes",
    myNotesCount: "My notes · 1",
    noteAria: "Local note for this highlight",
    noteSavedPerQuote: "Saved locally per highlight",
    noteSavedLocal: "Saved locally",
    noteSavedTabOnly: "Saved for this tab only",
    linerNotes: "Liner notes",
    vinylStates: ["In sleeve", "Pulled out", "On the platter", "Needle down, spinning"],
    vinylActions: ["Pull record", "Place on platter", "Drop needle", "Put away"],
    vinylPaused: "Turntable paused",
    trainingStrip: "Training / Fitness Board",
    trainingTitle: "4-Week Training",
    trainingPlansTab: "Schedule",
    trainingPracticeTab: "Try It",
    trainingCalendarAlt: "Weekly board and running shoes by the window",
    trainingNoRecord: "No log",
    trainingWeekNames: ["Week 1", "Week 2", "Week 3", "Week 4"],
    trainingWeekShort: ["1", "2", "3", "4"],
    trainingDayHeaders: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    trainingGridLabel: "Four-week practice grid; use arrow keys to move",
    trainingExercisesLabel: "Training modes",
    trainingSoundtrack: (label, title) => `${label} soundtrack · ${title}`,
    trainingViewAlbum: "View album",
    trainingSummary: (count, total, todayLabel) =>
      `Checked in ${count}/${total} days locally` +
      (todayLabel ? " · Today's rhythm: " + todayLabel : ""),
    trainingDayHeading: (weekIdx, dayIdx, modeLabel) =>
      `Week ${weekIdx + 1} · ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][dayIdx]} · ${modeLabel}`,
    trainingCellLabel: (weekNum, dayIdx, modeLabel, done) =>
      `Week ${weekNum} ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][dayIdx]} ${modeLabel}${done ? " checked in" : ""}`,
    trainingRestHint: "Pick a workout mode to check in",
    trainingSetRhythm: "Set today's rhythm",
    trainingRhythmSet: "Today's rhythm",
    trainingCheckIn: "Check in",
    trainingUndoCheckIn: "Undo",
    trainingOverviewSummary: (labels) =>
      labels.length ? "4-week plan · " + labels.join(", ") : "No workouts logged",
    hideSpeech: "Hide",
    readingSpeech: (title, stats) => `Reading ${title} · ${stats}`,
    listeningSpeech: (paused, artist, title) =>
      (paused ? "Paused · " : "Listening · ") + artist + " — " + title,
    deskSpeech: "My career, open-source projects, and writing",
    deskSource: "Workshop",
    specimenSource: "Specimens",
    specimenObjects: [
      "Brass Compass",
      "Gear Box",
      "Film Loupe",
      "Hourglass",
      "Balance Scale",
      "Index Drawer",
    ],
  },
};

export function ui() {
  return UI[currentLang];
}

export const ROOMS_EN = [
  {
    name: "Studio",
    hint: "Click a room or character to step closer",
  },
  {
    name: "Library",
    hint: "Click a book cover or spine to read highlights",
    action: "Closer",
  },
  {
    name: "Listening",
    hint: "Click the framed record or an album on the shelf",
    action: "Closer",
  },
  {
    name: "Workshop",
    hint: "Click the folder for career, computer for projects, or manuscript for writing",
    action: "Closer",
  },
  {
    name: "Training",
    hint: "Click the wall board for the 4-week training plan",
    action: "Closer",
  },
];

export const HOTSPOTS_EN = {
  bookStack: (title) => `Book stack · ${title}`,
  headphones: (title) => `Headphones · ${title}`,
  trainingPlan: "Training plan",
  dumbbells: "Dumbbells",
  yogaMat: "Yoga mat",
  kettlebell: "Kettlebell",
  deskFolder: "Folder · Career",
  deskComputer: "Computer · Open Source",
  deskManuscript: "Manuscript · Writing",
  board: "Fitness Board",
  readingLamp: "Toggle reading lamp",
  windowDusk: "Toggle day and dusk outside",
  specimenBox: "Specimen case on shelf",
  coffeeNotes: "Coffee cup · Notes",
  shelfNotes: "Bookshelf corner · Reading notes",
  actorReading: (title) => `Reading · ${title}`,
  actorListening: (title) => `Listening · ${title}`,
  actorDesk: "At the desk · Career, projects & writing",
  actorTraining: "4-Week Training",
};

export const CLIMATE_TEXT = {
  zh: {
    periodLegend: "时段 ",
    weatherLegend: "天气 ",
    duskLabel: "切换日景和日暮",
    duskDay: "☀ 日景",
    duskEvening: "☾ 日暮",
    triggerPrefix: "时段与天气，",
    periodAuto: (time, label) => `本机 ${time} · ${label}`,
    manual: "手动选择",
    weatherAuto: (label) => `海岸模拟 · ${label}`,
    weatherLocal: (label, time) => `当地 · ${label} · ${time} 更新`,
    creditMatched: (label) => `已适配为「${label}」场景`,
    creditDefault: "授权后将发送大致位置",
    syncStart: "同步当地天气",
    syncStop: "停止同步",
    daylight: {
      auto: "自动",
      dawn: "清晨",
      day: "白天",
      dusk: "日落",
      night: "夜晚",
    },
    weather: {
      auto: "自动",
      clear: "晴天",
      clouds: "薄云",
      mist: "海雾",
      rain: "小雨",
      after: "雨后",
    },
    sceneLabels: {
      thunder: "雷雨",
      rain: "降雨",
      fog: "雾天",
      snow: "降雪",
      after: "雨后",
      clear: "晴天",
      partlyCloudy: "多云",
      overcast: "阴天",
    },
    notices: {
      fetching: "正在获取当地天气…",
      noGeo: "浏览器无法定位，已使用海岸模拟。",
      needPerm: "需要授权定位才能同步当地天气。",
      permOff: "定位权限已关闭，已使用海岸模拟。",
      permDenied: "定位未获授权，已使用海岸模拟。",
      syncFailed: "暂时无法同步，先使用海岸模拟，稍后自动重试。",
      offlineResume: "当前离线，联网后自动恢复。",
      offlineNow: "当前离线，请联网后再同步。",
    },
  },
  en: {
    periodLegend: "Time ",
    weatherLegend: "Weather ",
    duskLabel: "Toggle day and dusk",
    duskDay: "☀ Day",
    duskEvening: "☾ Dusk",
    triggerPrefix: "Time & weather, ",
    periodAuto: (time, label) => `Local ${time} · ${label}`,
    manual: "Manual",
    weatherAuto: (label) => `Coastal · ${label}`,
    weatherLocal: (label, time) => `Local · ${label} · ${time}`,
    creditMatched: (label) => `Matched to "${label}" scene`,
    creditDefault: "Sends rough location if allowed",
    syncStart: "Local weather",
    syncStop: "Stop sync",
    daylight: {
      auto: "Auto",
      dawn: "Dawn",
      day: "Day",
      dusk: "Dusk",
      night: "Night",
    },
    weather: {
      auto: "Auto",
      clear: "Clear",
      clouds: "Clouds",
      mist: "Mist",
      rain: "Rain",
      after: "After",
    },
    sceneLabels: {
      thunder: "Thunderstorm",
      rain: "Rain",
      fog: "Fog",
      snow: "Snow",
      after: "After Rain",
      clear: "Clear",
      partlyCloudy: "Partly Cloudy",
      overcast: "Overcast",
    },
    notices: {
      fetching: "Fetching local weather...",
      noGeo: "Location unavailable; using coastal simulation.",
      needPerm: "Location permission is needed to sync local weather.",
      permOff: "Location permission off; using coastal simulation.",
      permDenied: "Location not granted; using coastal simulation.",
      syncFailed: "Unable to sync right now; using coastal simulation and retrying later.",
      offlineResume: "Offline. Will resume when back online.",
      offlineNow: "Offline. Connect to sync local weather.",
    },
  },
};

export const BOOKS_STATS_EN = {
  meditations: "227 highlights · 4 notes",
  razors_edge: "12 highlights",
  thousand_brains: "155 highlights · 2 notes",
  reveries: "Finished · 144 highlights",
  stoner: "Finished · 26 highlights · 20 notes",
  baron: "Finished · 31 highlights · 17 notes",
};

export const ALBUMS_EN = {
  fall_off: {
    genre: "Hip-Hop",
    fitnessTag: "Strength / Hybrid Conditioning",
    note: "Restrained drums and dense storytelling—easy to loop during strength sessions and hybrid conditioning to stay locked in.",
  },
  dawn_fm: {
    genre: "R&B / Synth",
    fitnessTag: "Running Cadence",
    note: "A seamless radio-concept album with steady synth propulsion that helps hold cadence on longer runs.",
  },
  dream_river: {
    genre: "Mandopop Rock",
    fitnessTag: "Sunset / Hybrid Conditioning",
    note: "Direct guitar tone and wide-open melodies—great to play front to back after wrapping up work at dusk.",
  },
  happy_era: {
    genre: "Cantopop",
    fitnessTag: "Afternoon Routine",
    note: "Clean arrangements and measured emotion; a frequent companion for afternoon notes and quiet desk chores.",
  },
  never_enough: {
    genre: "R&B / Soul",
    fitnessTag: "Yoga & Stretching",
    note: "Spacious vocals and acoustic textures with a relaxed pulse—well suited to yoga, mobility work, and late-night reading.",
  },
};

export const FITNESS_EN = {
  run: { label: "Run", short: "Run" },
  yoga: { label: "Yoga", short: "Yoga" },
  strength: { label: "Strength", short: "Str" },
  hybrid: { label: "Hybrid", short: "Hyb" },
  rest: { label: "Rest", short: "Rest" },
};

export const TOPICS_EN = {
  剧本与分镜: "Scripts & Storyboards",
  上下文管理: "Context Management",
  视频处理: "Video Processing",
  信息检索: "Information Retrieval",
  会话与记忆: "Sessions & Memory",
  智能体技能: "Agent Skills",
};

export const SPECIMENS_EN = {
  1: {
    theme: "Global Control & Local Sight",
    e: {
      short: "Loop",
      title: "Bounded Loops & Objective Evidence Matrix",
      source: "2026-11-15 · Agent Loops & Workflow Boundaries",
      excerpt:
        "Keep a model's self-report separate from system verification. Lock macro phase transitions and budgets in deterministic code, and let dynamic agent loops explore only inside bounded local nodes.",
    },
    s: {
      short: "Wide Sight",
      title: "Perceiving Sight & Leaving the Boat Behind (The Book of Five Rings)",
      source: "2026-10-07 · Notes on Mistaking the Tool for the Way",
      excerpt:
        "Fixating on local technique narrows sight to the blade and hides the slope underfoot. Tools are rafts for crossing a stream—once across, put the raft down and keep walking.",
    },
  },
  2: {
    theme: "External Constraints & Resisting Mean Collapse",
    e: {
      short: "State Lock",
      title: "Build the Harness: Turn Failure Modes into Environment Rules",
      source: "2026-04-05 · AI Coding Harness + Interactive Drama Card 01",
      excerpt:
        "Changing only the working harness lifted the same model's benchmark pass rate from 42% to 78%. In interactive scripts, state locks catch contradictions before prose is written, pushing multi-branch delivery to 99.6%.",
    },
    s: {
      short: "Anti-Mean",
      title: "Resisting Regression to the Mean and Toolification",
      source: "2026-10-21 · How to Avoid Mean Collapse",
      excerpt:
        "Default automation raises the floor while pulling outputs toward an average middle. Tools cannot carry real-world accountability; keeping necessary difficulty and full authorship is what keeps judgment yours.",
    },
  },
  3: {
    theme: "Physical Calibration & Firsthand Experience",
    e: {
      short: "Pixels",
      title: "From Discrete Tokens to Physical Pixel Alignment",
      source: "2026-11-06 · Computer-Use Implementation + VideoWipe",
      excerpt:
        "Models reason in discrete semantic tokens while real interfaces live on continuous 2D pixel grids. Actions only land cleanly when scaling mismatches and burned-in visual noise are removed.",
    },
    s: {
      short: "Firsthand",
      title: "Dismantling Old Models to Leave Secondhand Living",
      source: "2026-09-15 · Notes on Making Life Your Own Again",
      excerpt:
        "Borrowed phrasing saves the effort of forming judgment from direct experience. Familiar mental models smooth away anomalies automatically; judgment only updates when you face where facts break the old explanation.",
    },
  },
  4: {
    theme: "Self-Healing Resume & Standing on Your Own",
    e: {
      short: "Resume",
      title: "Checkpointed Persistence & Idempotent Recovery",
      source: "2026-09-28 · Resume Idempotency + Motion-Comic Card 02",
      excerpt:
        "Long-running jobs write stage progress to disk, pause cleanly under external faults, and resume from the latest checkpoint—completing 1,621 requests across 20 episodes while cutting defect rate to 9.53%.",
    },
    s: {
      short: "Stand Firm",
      title: "Withdrawing External Dependence (Meditations)",
      source: "2026-10-29 · Reading Notes on Meditations, Books I–III",
      excerpt:
        "Learning from teachers sharpens your measure, yet under friction and limited time nobody can decide for you. Stop staking composure on outside applause and attend to the work directly in front of you.",
    },
  },
  5: {
    theme: "Recording Boundaries & Knowing One's Limits",
    e: {
      short: "Bounds",
      title: "A Report Earns Trust by Marking Where It Stops",
      source: "Tracework & weave Engineering Case Studies",
      excerpt:
        "Keep discarded paths and risk boundaries beside the chosen decision. When public sources conflict, preserve both figures, define the verification scope, and report evidence gaps plainly.",
    },
    s: {
      short: "Limits",
      title: "Personal Limits on the Razor's Edge (The Razor's Edge)",
      source: "2026-11-03 · Reading Notes on The Razor's Edge",
      excerpt:
        "Larry lets go of trying to save everyone, gives away his wealth, and returns to ordinary work. Seeing your own limits and dropping the urge to remake others keeps inner clarity intact.",
    },
  },
  6: {
    theme: "Cross-Session Memory & Sense of Presence",
    e: {
      short: "FS Memory",
      title: "The Filesystem as a Cross-Session Memory Substrate",
      source: "2026-07-09 · Filesystems & Agent Memory Systems",
      excerpt:
        "Mapping memory into four control planes lets local files preserve voice, rules, and context across sessions—echoing cross-episode clue aggregation (1,285s -> 24s) that resists single-turn amnesia.",
    },
    s: {
      short: "Presence",
      title: "A Mind Stepping Outside Algorithmic Feeds (Late Rousseau)",
      source: "2026-10-18 · Reading Notes on Reveries of the Solitary Walker",
      excerpt:
        "Cutting ties with outside praise, blame, and attention capture turns unhurried walks and botanical observation into a self-sufficient sense of being present.",
    },
  },
};

export const PETS_TEXT = {
  zh: {
    catLabel: "摸摸三花猫",
    dogLabel: "摸摸吉娃娃",
    catToy: "摇动羽毛逗猫棒",
    dogToy: "给吉娃娃抛球",
    catNest: "让三花猫回藤篮休息",
    dogNest: "让吉娃娃回软垫休息",
    catTouch: "三花猫转过了耳朵",
    dogTouch: "吉娃娃抬起了头",
    catAway: "三花猫正在回来",
    dogAway: "吉娃娃正在回来",
    catPlay: "摇动逗猫棒",
    dogPlay: "抛出小球",
    catReturning: "三花猫正在回窝",
    dogReturning: "吉娃娃正在回窝",
    catRest: "三花猫在藤篮里休息",
    dogRest: "吉娃娃在软垫里休息",
    catReducedToy: "三花猫的逗猫棒",
    dogReducedToy: "吉娃娃的小球",
  },
  en: {
    catLabel: "Pet the calico cat",
    dogLabel: "Pet the chihuahua",
    catToy: "Wave the feather wand",
    dogToy: "Toss the ball for the chihuahua",
    catNest: "Send the calico cat back to its basket",
    dogNest: "Send the chihuahua back to its cushion",
    catTouch: "The calico cat twitched an ear",
    dogTouch: "The chihuahua looked up",
    catAway: "The calico cat is on its way back",
    dogAway: "The chihuahua is on its way back",
    catPlay: "Waving the feather wand",
    dogPlay: "Tossed the ball",
    catReturning: "The calico cat is heading to its basket",
    dogReturning: "The chihuahua is heading to its cushion",
    catRest: "The calico cat is resting in the basket",
    dogRest: "The chihuahua is resting on the cushion",
    catReducedToy: "The calico cat's feather wand",
    dogReducedToy: "The chihuahua's ball",
  },
};
