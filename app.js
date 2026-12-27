// DOM Elements
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebar-overlay");
const menuToggle = document.getElementById("menu-toggle");
const navItems = document.querySelectorAll(".nav-item");
const pageViews = document.querySelectorAll(".page-view");
const sidebarMemberStatus = document.getElementById("sidebar-member-status");

// Calendar Elements
const calendarGrid = document.getElementById("calendar-grid");
const monthLabel = document.getElementById("month-label");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");
const todayBtn = document.getElementById("today-btn");
const memberSelect = document.getElementById("member-select");
const filterCheckboxes = document.querySelectorAll(".filter-checkbox");
const panelDateTitle = document.getElementById("panel-date-title");
const panelEventsList = document.getElementById("panel-events-list");
const dayDialog = document.getElementById("day-dialog");
const dialogDateTitle = document.getElementById("dialog-date-title");
const dialogEventsList = document.getElementById("dialog-events-list");
const calendarMemberFilterBanner = document.getElementById("calendar-member-filter-banner");
const calendarMemberFilterDesc = document.getElementById("calendar-member-filter-desc");
const calendarClearMemberBtn = document.getElementById("calendar-clear-member-btn");

// Home Elements
const heroDateBox = document.getElementById("hero-date-box");
const todaySummaryLabel = document.getElementById("today-summary-label");
const todayEventsContainer = document.getElementById("today-events-container");
const upcomingEventsContainer = document.getElementById("upcoming-events-container");
const upcomingFilterChips = document.querySelectorAll(".upcoming-filter-bar .filter-chip");
const homePenlightBtn = document.getElementById("home-penlight-btn");
const shareTodayBtn = document.getElementById("share-today-btn");
let liveArenaBg = null;
let livePenlightCrowd = null;

// Members Elements
const membersSearchInput = document.getElementById("members-search-input");
const membersGrid = document.getElementById("members-grid");
const membersListSubview = document.getElementById("members-list-subview");
const memberProfileSubview = document.getElementById("member-profile-subview");
const memberBackBtn = document.getElementById("member-back-btn");
const memberShareBtn = document.getElementById("member-share-btn");
const memberViewCalendarBtn = document.getElementById("member-view-calendar-btn");
const memberSpotlightCard = document.getElementById("member-spotlight-card");
const memberTimelineBlock = document.getElementById("member-timeline-block");
const memberTimelineTitle = document.getElementById("member-timeline-title");
const memberTimelineCount = document.getElementById("member-timeline-count");
const memberEventsTimeline = document.getElementById("member-events-timeline");

// App State
let fixedEvents = {}; // 正式成員（fixed-events.json 中沒有 type: "group" 也沒有 parent 的項目）
let fixedSubCharacters = {}; // 關聯／衍生角色（有 parent 欄位，如黒様、だんちょむ、ぺこーらマミー）
let fixedGroups = {}; // 團體（type: "group"），只用來產生結成記念日
let anniversaryList = []; // 每年固定的紀念日（生日、出道、爆誕、結成）
let specialEventsByDate = {};
let allSpecialEventsList = [];
// 測試模式：網址加 ?test=yyyy-mm-dd，整站把那天當成今天（格式不對或日期不存在就忽略）
const testDate = parseTestDate(new URLSearchParams(location.search).get("test"));
let currentDate = getToday();
let selectedDate = getToday();
let activeView = "home";
let upcomingFilter = "all";
let activeMemberFilter = null; // 当選されたメンバーのslug
let lastMembersListScrollY = 0; // メンバー一覧の直前スクロール位置

const i18nT = (key, params) => (window.HoloI18n ? window.HoloI18n.t(key, params) : key);
const i18nTag = label => (window.HoloI18n ? window.HoloI18n.tTagLabel(label) : label);
const i18nSlot = label => (window.HoloI18n ? window.HoloI18n.tSlotLabel(label) : label);
const getWeekdayNames = () => (window.HoloI18n ? window.HoloI18n.getWeekdays() : ["日", "月", "火", "水", "木", "金", "土"]);

function parseTestDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

// 今天（測試模式為測試日期，時刻沿用現在）
function getToday() {
  const now = new Date();
  if (!testDate) return now;
  return new Date(testDate.getFullYear(), testDate.getMonth(), testDate.getDate(), now.getHours(), now.getMinutes(), now.getSeconds());
}

// UI 圖示：Lucide placeholder，由 icons.js 換成 <svg>
const typeIcons = { birthday: "cake", debut: "megaphone", special: "sparkles" };

function iconHtml(name, extraClass = "") {
  return `<i class="icon ${extraClass}" data-lucide="${name}"></i>`;
}

// Member Avatars (static files in images/avatars/; youtube → tools/fetch-avatars.mjs, avatar: "manual" → hand-made)
function getMemberAvatarUrl(character) {
  const slug = Array.isArray(character) ? character[0] : character;
  const member = getEntry(slug);
  if (!member || !(member.youtube || member.avatar)) return null;
  return `images/avatars/${slug}.webp`;
}

function renderMemberAvatarHtml(character, emoji, extraClass = "") {
  const slug = Array.isArray(character) ? character[0] : character;
  const emojiStr = emoji || getEntry(slug)?.emoji || "✨";
  const name = getEntry(slug)?.name || slug || "";
  const avatarUrl = getMemberAvatarUrl(slug);

  if (avatarUrl) {
    return `
      <div class="member-avatar ${extraClass}">
        <img class="avatar-img" src="${avatarUrl}" alt="${name}"${extraClass.includes("stage-avatar") ? "" : ' loading="lazy"'} width="240" height="240" onerror="handleAvatarError(this)" />
        <span class="avatar-emoji-fallback u-hidden">${emojiStr}</span>
      </div>
    `;
  }

  return `
    <div class="member-avatar ${extraClass}">
      <span class="avatar-emoji-fallback">${emojiStr}</span>
    </div>
  `;
}

// 多人活動（團體有自己的頭像，不算）：回傳成員清單，否則 null
function getCollageMembers(item) {
  return item.members && !fixedGroups[item.character] ? item.members : null;
}

// 多人活動頭像：切 pizza。從 12 點鐘方向順時針切成 n 片扇形，每片一位成員；超過 8 人時隨機挑 8 人
const PIZZA_MAX_SLICES = 8;

// 隨機挑 count 人，維持原本的順序
function pickRandomMembers(members, count) {
  if (members.length <= count) return members;
  const picked = new Set();
  while (picked.size < count) {
    picked.add(Math.floor(Math.random() * members.length));
  }
  return members.filter((_, i) => picked.has(i));
}

function renderCollageAvatarHtml(members, extraClass = "") {
  const shown = pickRandomMembers(members, PIZZA_MAX_SLICES);
  const sliceCount = shown.length;
  const isStage = extraClass.includes("stage-avatar");
  const sliceAngle = 360 / sliceCount;
  // 以容器百分比計算：角度 deg、距中心 r（50 = 半寬）的座標
  const point = (deg, r) => {
    const rad = deg * Math.PI / 180;
    return [50 + r * Math.sin(rad), 50 - r * Math.cos(rad)].map(v => `${+v.toFixed(2)}%`);
  };

  const slicesHtml = Array.from({ length: sliceCount }, (_, i) => {
    const startDeg = i * sliceAngle;
    // 外緣每 30° 補一個點，半徑 75 才蓋得到長方形的四個角
    const steps = Math.ceil(sliceAngle / 30);
    const edge = Array.from({ length: steps + 1 }, (_, s) => point(startDeg + sliceAngle * s / steps, 75).join(" "));
    const clipPath = `polygon(50% 50%, ${edge.join(", ")})`;
    // 臉放在這一片的中線上：2 片時距中心 1/4 寬（整片蓋滿）；3 片以上往外推到 0.3 寬，蓋不到的角落露出成員色
    const [x, y] = point(startDeg + sliceAngle / 2, sliceCount === 2 ? 25 : 30);
    const slug = shown[i];
    const member = fixedEvents[slug];
    const emojiStr = member?.emoji || "✨";
    const avatarUrl = getMemberAvatarUrl(slug);
    const innerHtml = avatarUrl
      ? `<img class="avatar-img" src="${avatarUrl}" alt="${member?.name || slug}"${isStage ? "" : ' loading="lazy"'} width="240" height="240" onerror="handleAvatarError(this)" /><span class="avatar-emoji-fallback u-hidden">${emojiStr}</span>`
      : `<span class="avatar-emoji-fallback">${emojiStr}</span>`;
    return `<span class="pizza-slice" style="clip-path: ${clipPath}; --x: ${x}; --y: ${y}; --size: ${sliceCount === 2 ? 150 : 100}%; --cell-color: ${getMemberColorVar(slug)};">${innerHtml}</span>`;
  }).join("");

  return `
    <div class="member-avatar is-pizza ${extraClass}">
      ${slicesHtml}
    </div>
  `;
}

window.handleAvatarError = function(img) {
  img.classList.add("u-hidden");
  img.parentElement?.querySelector(".avatar-emoji-fallback")?.classList.remove("u-hidden");
};

// Heart Button (推しマーク): the only card action（關聯角色連動其本體成員的愛心）
function renderHeartButtonHtml(character) {
  const slug = getPrimaryMemberSlug(character);
  if (!slug) return "";
  const member = fixedEvents[slug];
  const isFav = isFavorite(slug);
  return `
    <button type="button" class="heart-btn ${isFav ? "is-active" : ""}" data-member="${slug}"
            aria-pressed="${isFav}" title="${escapeHtml(i18nT("heartTitle", { name: member.name }))}"
            onclick="burstMemberOshiMark(event, '${slug}', '${escapeHtml(member.emoji || "💖")}')">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>
    </button>
  `;
}

function getTypeLabel(type) {
  if (type === "birthday") return i18nT("typeBirthday");
  if (type === "debut") return i18nT("typeDebut");
  return i18nT("typeSpecial");
}

// Event Share Registry (delegated click -> share-card.js)
const shareEventRegistry = new Map();
let shareEventSeq = 0;

function registerShareEvent(payload) {
  if (shareEventRegistry.size > 600) {
    shareEventRegistry.clear();
  }
  const id = `ev_${++shareEventSeq}`;
  shareEventRegistry.set(id, payload);
  return id;
}

function renderEventShareBtnHtml(payload, extraClass = "") {
  const id = registerShareEvent(payload);
  return `
    <button type="button" class="icon-share-btn ${extraClass}" data-share-event="${id}"
            title="${escapeHtml(i18nT("shareEventTitle"))}" aria-label="${escapeHtml(i18nT("shareEventAria"))}">
      ${iconHtml("share-2", "is-solo")}
    </button>
  `;
}

function renderEventOfficialLinkHtml(url, extraClass = "") {
  if (!url || !/^https?:\/\//i.test(url)) return "";
  return `
    <a class="btn-event-official ${extraClass}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"
       onclick="event.stopPropagation()">
      <span>${escapeHtml(i18nT("officialSite"))}</span>${iconHtml("external-link", "is-solo")}
    </a>
  `;
}

// Polaroid Photo Card (Today / Upcoming)
function renderPhotoCardHtml({ character, members, name, emoji, event, type, label, dateObj, tagLabel, tagClass = "", isGroup = false }) {
  const slug = Array.isArray(character) ? character[0] : character;
  const collageMembers = getCollageMembers({ character: slug, members });
  // 多人活動：不套單一成員的顏色
  const charColor = collageMembers ? "var(--color-main)" : getMemberColorVar(slug);
  // 多人活動：標題放活動名，下方列出成員
  const titleText = collageMembers ? event : (name || "hololive");
  const eventText = collageMembers ? collageMembers.map(c => fixedEvents[c]?.name || c).join("・") : event;
  const dateStr = formatDateString(dateObj);
  const shareBtnHtml = renderEventShareBtnHtml({
    type,
    label: label || getTypeLabel(type),
    character: collageMembers || slug || "",
    members: collageMembers || members || (slug ? [slug] : []),
    name: name || "hololive",
    emoji,
    event,
    dateStr
  }, "is-mini");
  return `
    <article class="photo-card${isGroup ? " is-group" : ""}" data-member="${collageMembers ? "" : slug || ""}" style="--photo-color: ${charColor};"${isGroup ? "" : ` onclick="goToMemberOrCalendar('${slug || ""}')"`}>
      <span class="photo-card-kira _rt" aria-hidden="true">✦</span>
      <span class="photo-card-kira _lb" aria-hidden="true">✦</span>
      <div class="photo-card-img">
        ${collageMembers ? renderCollageAvatarHtml(collageMembers) : renderMemberAvatarHtml(slug, emoji)}
        <div class="photo-deco-hanko ${tagClass}">
          <span class="hanko-text">${formatHankoLabel(tagLabel)}</span>
        </div>
      </div>
      <div class="photo-card-body">
        <span class="type-label is-${type}">${label || getTypeLabel(type)}</span>
        <div class="photo-card-name">
          <span class="name-jp">${titleText}</span>
          ${slug && !isGroup ? `<span class="name-en">${slug}</span>` : ""}
        </div>
        <p class="photo-card-event">${eventText}</p>
        <div class="photo-card-bottom">
          <time class="photo-card-date" datetime="${dateStr}">${formatDisplayDate(dateObj)}${dateObj.getDay() === 1 ? `<img class="monday-face" src="images/deco/monday-face.webp" alt="月曜日" title="月曜日…" width="24" height="24" loading="lazy" />` : ""}</time>
          <div class="card-actions-group">
            ${shareBtnHtml}
            ${isGroup ? "" : renderHeartButtonHtml(slug)}
          </div>
        </div>
      </div>
    </article>
  `;
}

// View Transitions API Helper:
// - mode: "cover"  -> 主頁切換（純 CSS COVER 商標 border-shape / shape() 遮罩進場）
// - mode: "member" -> 進出各成員個人頁（維持頭像平滑飛移放大 oshi-hero-avatar）
let activeViewTransition = null;

function findVisibleMemberAvatar(slug, view) {
  if (!slug) return null;
  if (view === "members") {
    if (!memberProfileSubview.classList.contains("u-hidden") && memberSpotlightCard?.dataset.member === slug) {
      return memberSpotlightCard.querySelector(".member-hero-photo .member-avatar");
    }
    return membersGrid?.querySelector(`.member-card[data-member="${slug}"] .member-avatar`);
  }
  if (view === "home") {
    return (
      todayEventsContainer?.querySelector(`.today-stage[data-member="${slug}"] .stage-avatar`) ||
      upcomingEventsContainer?.querySelector(`.photo-card[data-member="${slug}"] .member-avatar`)
    );
  }
  return null;
}

function executeTransition(updateDomFn, { mode = "cover", heroFromSlug = null, heroFromView = null, heroToSlug = null, heroToProfile = false } = {}) {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof document.startViewTransition !== "function" || prefersReduced) {
    updateDomFn();
    return;
  }

  if (activeViewTransition) {
    try {
      activeViewTransition.skipTransition();
    } catch {}
    activeViewTransition = null;
  }

  document.querySelectorAll("[style*='view-transition-name']").forEach(el => {
    el.style.viewTransitionName = "";
  });

  if (mode === "member") {
    document.documentElement.dataset.vt = "member";
  } else {
    delete document.documentElement.dataset.vt;
  }

  const sourceAvatar = mode === "member" && heroFromSlug ? findVisibleMemberAvatar(heroFromSlug, heroFromView) : null;
  if (sourceAvatar) {
    sourceAvatar.style.viewTransitionName = "oshi-hero-avatar";
  }

  let targetAvatar = null;
  try {
    const vt = document.startViewTransition(() => {
      if (sourceAvatar) sourceAvatar.style.viewTransitionName = "";
      updateDomFn();
      if (mode === "member" && heroToSlug) {
        targetAvatar = heroToProfile
          ? memberSpotlightCard?.querySelector(".member-hero-photo .member-avatar")
          : membersGrid?.querySelector(`.member-card[data-member="${heroToSlug}"] .member-avatar`);
        if (targetAvatar) {
          targetAvatar.style.viewTransitionName = "oshi-hero-avatar";
        }
      }
    });
    activeViewTransition = vt;
    vt.finished.catch(() => {}).finally(() => {
      if (sourceAvatar) sourceAvatar.style.viewTransitionName = "";
      if (targetAvatar) targetAvatar.style.viewTransitionName = "";
      if (activeViewTransition === vt) {
        delete document.documentElement.dataset.vt;
        activeViewTransition = null;
      }
    });
  } catch {
    delete document.documentElement.dataset.vt;
    if (sourceAvatar) sourceAvatar.style.viewTransitionName = "";
    updateDomFn();
  }
}

// ----------------------------------------------------
// Oshi Theme (推色主題) & Whole-Page Live Penlight Mode (應援燈＋全頁雷射光)
// ----------------------------------------------------
const PENLIGHT_STORAGE_KEY = "holokoyomi_penlight";
const FULLSCREEN_FUN_DAYS = new Set(["tanabata", "oshi"]);
const LIVE_PENLIGHT_COUNT = 16;
const LIVE_LASER_COUNT = 12;
let livePenlightsBuilt = false;

function ensureLivePenlightsBuilt() {
  if (livePenlightsBuilt) return;
  livePenlightsBuilt = true;

  // 啟用應援燈時才由 JS 動態掛載純結構節點；隨機座標、掃射角度、節奏與捲動退場皆由 Chrome 158 CSS (random / view-timeline) 負責
  liveArenaBg = document.createElement("div");
  liveArenaBg.id = "live-arena-bg";
  liveArenaBg.className = "live-arena-bg";
  liveArenaBg.setAttribute("aria-hidden", "true");
  liveArenaBg.innerHTML = `${'<span class="live-laser"></span>'.repeat(LIVE_LASER_COUNT)}<span class="live-floor-wash"></span>`;

  livePenlightCrowd = document.createElement("div");
  livePenlightCrowd.id = "live-penlight-crowd";
  livePenlightCrowd.className = "live-penlight-crowd";
  livePenlightCrowd.setAttribute("aria-hidden", "true");
  livePenlightCrowd.innerHTML = Array.from(
    { length: LIVE_PENLIGHT_COUNT },
    (_, i) => `<span class="live-stick" style="--x:${(3 + (i / (LIVE_PENLIGHT_COUNT - 1)) * 94).toFixed(2)}%"><i></i></span>`
  ).join("");

  document.body.prepend(liveArenaBg, livePenlightCrowd);
}

// 取得目前應援燈與雷射應顯示的成員代表色清單（不混入無關預設青色，確保 100% 對應成員顏色）
function getActiveLiveColorVars() {
  // 1) 若正在瀏覽特定成員個人頁或月曆篩選該成員 -> 100% 該成員代表色
  if (activeMemberFilter && fixedEvents[activeMemberFilter]) {
    return [getMemberColorVar(activeMemberFilter)];
  }

  // 2) 首頁 Today Stage 有登場活動 -> 取目前顯示中（含 Swiper 當前頁）的登場成員代表色
  const featured = getFeaturedEvents();
  if (featured.length > 0) {
    const stages = groupStageItems(featured);
    const slideIdx = todaySwiper ? (todaySwiper.realIndex ?? todaySwiper.activeIndex ?? 0) : 0;
    const activeStageItems = stages[slideIdx] || stages[0] || featured;
    const slugs = [];
    for (const ev of activeStageItems) {
      const list = Array.isArray(ev.members) && ev.members.length > 0
        ? ev.members
        : (Array.isArray(ev.character) ? ev.character : [ev.character]);
      for (const s of list) {
        if (s && !slugs.includes(s)) slugs.push(s);
      }
    }
    if (slugs.length > 0) {
      return slugs.map(s => getMemberColorVar(s));
    }
  }

  // 3) 若今天沒有舞台活動但使用者有按愛心（推し） -> 使用推し成員的代表色
  const favSlugs = getFavorites().filter(s => fixedEvents[s]);
  if (favSlugs.length > 0) {
    return favSlugs.map(s => getMemberColorVar(s));
  }

  // 4) 最後才退回即將到來的第一位成員色或 hololive 主題色
  const nextUpcoming = buildUpcomingList()[0];
  if (nextUpcoming?.character) {
    const nextList = Array.isArray(nextUpcoming.members) && nextUpcoming.members.length > 0
      ? nextUpcoming.members
      : [nextUpcoming.character];
    return nextList.filter(Boolean).map(s => getMemberColorVar(s));
  }

  return ["var(--color-sub)", "var(--color-main)"];
}

function syncLiveArenaColors() {
  ensureLivePenlightsBuilt();
  const palette = getActiveLiveColorVars();
  const c1 = palette[0] || "var(--color-main)";
  const c2 = palette[1] || c1;

  if (liveArenaBg) {
    liveArenaBg.style.setProperty("--live-c1", c1);
    liveArenaBg.style.setProperty("--live-c2", c2);
    liveArenaBg.querySelectorAll(".live-laser").forEach((laser, idx) => {
      laser.style.setProperty("--c", palette[idx % palette.length]);
    });
  }
  if (livePenlightCrowd) {
    livePenlightCrowd.querySelectorAll(".live-stick").forEach((stick, idx) => {
      stick.style.setProperty("--c", palette[idx % palette.length]);
    });
  }
}

function getPenlightPreference() {
  try {
    const val = localStorage.getItem(PENLIGHT_STORAGE_KEY);
    return val === "on" || val === "off" ? val : null;
  } catch {
    return null;
  }
}

function isFullscreenFunDayRunning() {
  const activeFunDay = document.documentElement.dataset.funDay;
  return Boolean(activeFunDay && FULLSCREEN_FUN_DAYS.has(activeFunDay));
}

function shouldEnablePenlight() {
  // 應援燈模式僅限「首頁且有登場活動（.today-featured）」時才能啟用；像 2026-12-23 這類無活動日一律關閉
  if (activeView !== "home") return false;
  const featured = getFeaturedEvents();
  if (featured.length === 0) return false;

  const pref = getPenlightPreference();
  if (pref === "on") return true;
  if (pref === "off") return false;
  // Auto mode: 今天（diffDays === 0）有活動時自動點亮；若撞到全螢幕 fun-days 則先禮讓特效，等關閉後再點亮
  if (isFullscreenFunDayRunning()) return false;
  return featured.some(ev => ev.diffDays === 0);
}

function isPenlightActive() {
  return document.documentElement.dataset.theme === "penlight";
}

function syncOshiTheme() {
  const oshiSlug = (activeView === "members" || activeView === "calendar") && activeMemberFilter && fixedEvents[activeMemberFilter]
    ? activeMemberFilter
    : null;
  if (oshiSlug) {
    document.documentElement.dataset.oshi = oshiSlug;
    document.documentElement.style.setProperty("--oshi-raw", `var(--${oshiSlug}-color)`);
  } else {
    delete document.documentElement.dataset.oshi;
    document.documentElement.style.removeProperty("--oshi-raw");
  }
}

function syncPenlightTheme() {
  const enabled = shouldEnablePenlight();
  if (enabled) {
    document.documentElement.dataset.theme = "penlight";
    syncLiveArenaColors();
  } else {
    delete document.documentElement.dataset.theme;
  }

  const hasFeatured = activeView === "home" && getFeaturedEvents().length > 0;
  if (homePenlightBtn) {
    homePenlightBtn.classList.toggle("u-hidden", !hasFeatured);
    homePenlightBtn.setAttribute("aria-pressed", String(enabled));
    const label = homePenlightBtn.querySelector(".penlight-btn-label");
    if (label) label.textContent = enabled ? i18nT("penlightOn") : i18nT("penlightBtn");
  }
}

function togglePenlightMode() {
  const next = !isPenlightActive();
  try {
    localStorage.setItem(PENLIGHT_STORAGE_KEY, next ? "on" : "off");
  } catch {}
  syncPenlightTheme();
  showToast(next ? i18nT("penlightToastOn") : i18nT("penlightToastOff"));
}

// 監聽全螢幕 fun-days 結束（data-fun-day 移除）後，若符合自動應援燈條件就柔和點亮
new MutationObserver(() => {
  if (getPenlightPreference() === null) {
    const next = shouldEnablePenlight();
    if (next !== isPenlightActive()) {
      syncPenlightTheme();
    }
  }
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-fun-day"] });

// Initialize & Fetch Data
Promise.all([
  fetch("fixed-events.json").then(res => res.json()),
  fetch("special-events.json").then(res => res.json())
]).then(([fixedData, specialData]) => {
  processFixedEvents(fixedData);
  processSpecialEvents(specialData);
  populateMemberSelect();
  setupEventListeners();
  setupDayDialog();
  restoreSavedState();
  window.HoloI18n?.onChange(() => {
    rebuildAnniversaryList();
    renderApp();
  });
}).catch(err => {
  console.error("データ読み込み失敗:", err);
});

// Process Fixed Events：正式成員、關聯衍生角色、團體分開存，紀念日先整理成一份清單
function processFixedEvents(data) {
  fixedEvents = {};
  fixedSubCharacters = {};
  fixedGroups = {};
  for (const [slug, info] of Object.entries(data)) {
    if (info.type === "group") {
      fixedGroups[slug] = info;
    } else if (info.parent) {
      fixedSubCharacters[slug] = info;
    } else {
      fixedEvents[slug] = info;
    }
  }
  rebuildAnniversaryList();
}

function rebuildAnniversaryList() {
  anniversaryList = [];
  for (const [slug, info] of [...Object.entries(fixedEvents), ...Object.entries(fixedSubCharacters), ...Object.entries(fixedGroups)]) {
    for (const slot of getAnniversarySlots(info)) {
      if (!slot.date) continue;
      const localizedLabel = i18nSlot(slot.label);
      anniversaryList.push({
        ...slot,
        rawLabel: slot.label,
        label: localizedLabel,
        character: slug,
        parent: info.parent || null,
        name: info.name,
        emoji: info.emoji || (info.parent ? fixedEvents[info.parent]?.emoji : ""),
        // 團體：多人事件，不放愛心、不和成員個人事件合併
        isGroup: info.type === "group",
        members: info.members || null,
        event: slot.type === "birthday" && slot.label === "誕生日"
          ? i18nT("birthdayEventTitle", { name: info.name })
          : i18nT("annivEventTitle", { name: info.name, label: localizedLabel })
      });
    }
  }
}

// 每年固定的紀念日欄位（date 可能是空的＝未登録）
// - 一般成員：誕生日（MM-DD）＋ デビュー記念日（YYYY-MM-DD）
// - manual 角色沒有生日、或生日和出道同一天：出道日當作「爆誕」，只算一個
// - 團體：結成記念日
function getAnniversarySlots(info) {
  if (info.type === "group") {
    return [{ type: "debut", label: "結成記念日", icon: "megaphone", date: info.formed || "" }];
  }
  const isSeitan = info.avatar === "manual" && info.debut && (!info.birthday || info.birthday === info.debut.slice(5));
  if (isSeitan) {
    return [{ type: "birthday", label: "爆誕", icon: "cake", date: info.debut }];
  }
  return [
    { type: "birthday", label: "誕生日", icon: "cake", date: info.birthday || "" },
    { type: "debut", label: "デビュー記念日", icon: "megaphone", date: info.debut || "" }
  ];
}

// 成員、關聯角色或團體的資料
function getEntry(slug) {
  return fixedEvents[slug] || fixedSubCharacters[slug] || fixedGroups[slug];
}

// 取得對應的正式成員 slug（關聯衍生角色會回傳其 parent 成員）
function getPrimaryMemberSlug(character) {
  const slug = Array.isArray(character) ? character[0] : character;
  if (!slug) return null;
  if (fixedEvents[slug]) return slug;
  const parent = fixedSubCharacters[slug]?.parent;
  return parent && fixedEvents[parent] ? parent : null;
}

// 取得該正式成員底下的所有關聯衍生角色
function getSubCharactersForMember(slug) {
  return Object.entries(fixedSubCharacters)
    .filter(([, info]) => info.parent === slug)
    .map(([subSlug, info]) => ({ slug: subSlug, ...info }));
}

// 事件是否和該成員有關（含團體 members 與關聯衍生角色 parent）
function eventHasMember(ev, slug) {
  if (ev.parent === slug) return true;
  if (ev.members?.includes(slug)) return true;
  if (Array.isArray(ev.character)) return ev.character.includes(slug);
  return ev.character === slug || getPrimaryMemberSlug(ev.character) === slug;
}

// Process Special Events
function processSpecialEvents(data) {
  specialEventsByDate = {};
  allSpecialEventsList = [];

  for (const [eventTitle, eventArray] of Object.entries(data)) {
    for (const ev of eventArray) {
      const dates = Array.isArray(ev.date) ? ev.date : [ev.date];
      dates.forEach(dateStr => {
        if (!specialEventsByDate[dateStr]) {
          specialEventsByDate[dateStr] = [];
        }
        const item = {
          ...ev,
          event: eventTitle,
          date: dateStr
        };
        specialEventsByDate[dateStr].push(item);
        allSpecialEventsList.push(item);
      });
    }
  }
}

// Calendar Member Select（第一個選項「全員」＝解除篩選）
function populateMemberSelect() {
  if (!memberSelect || !fixedEvents) return;
  const optionsHtml = Object.entries(fixedEvents).map(([slug, member]) => {
    const avatarUrl = getMemberAvatarUrl(slug);
    const avatarHtml = avatarUrl
      ? `<img class="option-avatar" src="${avatarUrl}" alt="" loading="lazy" width="28" height="28" />`
      : `<span class="option-avatar is-icon" aria-hidden="true">${iconHtml("user-round", "is-solo")}</span>`;
    return `
      <option class="member-option" value="${slug}" style="--option-color: ${getMemberColorVar(slug)};">
        ${avatarHtml}
        <span class="option-name">${escapeHtml(member.name)}</span>
        ${member.emoji ? `<span class="option-oshi">${member.emoji}</span>` : ""}
      </option>
    `;
  }).join("");
  memberSelect.insertAdjacentHTML("beforeend", optionsHtml);
  syncMemberSelect();
}

function syncMemberSelect() {
  if (!memberSelect) return;
  memberSelect.value = activeMemberFilter && fixedEvents[activeMemberFilter] ? activeMemberFilter : "";
}

// 該成員下一個即將到來的事件（生日、出道紀念日、特別活動）
function getNextMemberEvent(slug) {
  const member = fixedEvents[slug];
  if (!member) return null;
  const today = getToday();
  today.setHours(0, 0, 0, 0);

  const candidates = anniversaryList
    .filter(item => eventHasMember(item, slug))
    .map(item => getNextOccurrence(item.date, today));

  for (const ev of allSpecialEventsList) {
    if (!eventHasMember(ev, slug)) continue;
    const [y, m, d] = ev.date.split("-").map(Number);
    const targetDate = new Date(y, m - 1, d);
    const diffDays = Math.round((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0) candidates.push({ targetDate, diffDays });
  }

  return candidates.sort((a, b) => a.diffDays - b.diffDays)[0] || null;
}

function jumpToMemberNextEvent(slug) {
  const nextEvent = getNextMemberEvent(slug);
  if (nextEvent) {
    currentDate = new Date(nextEvent.targetDate.getFullYear(), nextEvent.targetDate.getMonth(), 1);
    selectedDate = new Date(nextEvent.targetDate);
  }
}

function applyCalendarMemberFilter(slug) {
  if (!fixedEvents[slug]) return;
  navigateTo("calendar", slug, { jumpCalendarToMember: true });
}

// Setup Event Listeners
function setupEventListeners() {
  // Navigation View Switching
  navItems.forEach(item => {
    item.addEventListener("click", () => {
      const targetView = item.dataset.view;
      switchView(targetView);
      closeMobileSidebar();
    });
  });

  window.addEventListener("popstate", event => {
    const state = event.state;
    const { view, member } = state && state.view ? {
      view: state.view === "calendar" || state.view === "members" ? state.view : "home",
      member: state.member && fixedEvents[state.member] ? state.member : null
    } : parseRouteFromUrl();

    if (state && state.calendarYear !== undefined && state.calendarMonth !== undefined) {
      currentDate = new Date(state.calendarYear, state.calendarMonth, 1);
      const parsedSelected = parseTestDate(state.selectedDate);
      if (parsedSelected) selectedDate = parsedSelected;
    } else if (view === "calendar" && member) {
      jumpToMemberNextEvent(member);
    }

    applyRouteState(view, member, { scrollY: state?.scrollY ?? 0 });
  });

  // Mobile Menu Toggle
  if (menuToggle) {
    menuToggle.addEventListener("click", () => {
      sidebar.classList.toggle("open");
      sidebarOverlay.classList.toggle("open");
    });
  }

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeMobileSidebar);
  }

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && sidebar.classList.contains("open")) closeMobileSidebar();
  });


  // Calendar Controls
  if (prevMonthBtn) {
    prevMonthBtn.onclick = () => {
      currentDate.setMonth(currentDate.getMonth() - 1);
      animateCalendarMonth("prev");
    };
  }

  if (nextMonthBtn) {
    nextMonthBtn.onclick = () => {
      currentDate.setMonth(currentDate.getMonth() + 1);
      animateCalendarMonth("next");
    };
  }

  if (todayBtn) {
    todayBtn.onclick = () => {
      currentDate = getToday();
      selectedDate = getToday();
      renderCalendarView();
    };
  }

  if (memberSelect) {
    memberSelect.onchange = () => {
      if (memberSelect.value) {
        applyCalendarMemberFilter(memberSelect.value);
      } else {
        clearMemberFocus();
      }
    };
  }

  filterCheckboxes.forEach(cb => {
    cb.onchange = () => renderCalendarView();
  });

  if (calendarClearMemberBtn) {
    calendarClearMemberBtn.onclick = () => {
      clearMemberFocus();
    };
  }

  // Upcoming Filter Chips
  upcomingFilterChips.forEach(chip => {
    chip.addEventListener("click", () => {
      upcomingFilterChips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      upcomingFilter = chip.dataset.filter;
      renderUpcomingSection();
    });
  });

  // Members View
  if (membersSearchInput) {
    membersSearchInput.oninput = () => renderMembersList();
  }

  if (memberBackBtn) {
    memberBackBtn.onclick = () => {
      navigateTo("members", null);
    };
  }

  if (memberViewCalendarBtn) {
    memberViewCalendarBtn.onclick = () => {
      if (activeMemberFilter) {
        applyCalendarMemberFilter(activeMemberFilter);
      } else {
        switchView("calendar");
      }
    };
  }

  // Penlight Dark Mode toggle (Home featured stage)
  if (homePenlightBtn) {
    homePenlightBtn.addEventListener("click", togglePenlightMode);
  }

  // Share Card triggers
  if (shareTodayBtn) {
    shareTodayBtn.addEventListener("click", () => {
      window.openShareModal?.({ kind: "today" });
    });
  }
  if (memberShareBtn) {
    memberShareBtn.addEventListener("click", () => {
      if (activeMemberFilter && fixedEvents[activeMemberFilter]) {
        window.openShareModal?.({ kind: "member", slug: activeMemberFilter });
      }
    });
  }

  // Delegated click for individual event share buttons (capture phase so card navigation onclick won't fire)
  document.addEventListener("click", event => {
    const shareBtn = event.target.closest("[data-share-event]");
    if (!shareBtn) return;
    event.preventDefault();
    event.stopPropagation();
    const payload = shareEventRegistry.get(shareBtn.dataset.shareEvent);
    if (payload) {
      window.openShareModal?.({ kind: "event", event: payload });
    }
  }, true);
}

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("open");
}

// 網址 query 路由：
// - 首頁：不帶 view / member（保持乾淨網址，並保留 ?test= 等其它參數）
// - 月曆：?view=calendar（篩選成員時加 &member=slug；指定日期時加 &date=yyyy-mm-dd）
// - 成員一覧：?view=members
// - 成員個人頁：?view=members&member=slug（若網址只有 ?member=slug 也視為成員個人頁）
function parseRouteFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get("view");
  const rawMember = params.get("member");
  const targetDate = parseTestDate(params.get("date"));
  const member = getPrimaryMemberSlug(rawMember);

  if (rawView === "calendar" || (targetDate && rawView !== "members" && !member)) {
    return { view: "calendar", member, targetDate };
  }
  if (rawView === "members" || member) {
    return { view: "members", member, targetDate: null };
  }
  return { view: "home", member: null, targetDate: null };
}

function buildRouteUrl(view, member) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.searchParams.delete("view");
  url.searchParams.delete("member");
  url.searchParams.delete("date");

  if (view === "calendar") {
    url.searchParams.set("view", "calendar");
    if (member && fixedEvents[member]) {
      url.searchParams.set("member", member);
    }
  } else if (view === "members") {
    url.searchParams.set("view", "members");
    if (member && fixedEvents[member]) {
      url.searchParams.set("member", member);
    }
  }

  return url.pathname + url.search;
}

function createHistoryState(scrollY = window.scrollY) {
  return {
    view: activeView,
    member: activeMemberFilter,
    scrollY,
    calendarYear: currentDate.getFullYear(),
    calendarMonth: currentDate.getMonth(),
    selectedDate: formatDateString(selectedDate)
  };
}

function syncViewDom(scrollY = 0) {
  navItems.forEach(item => {
    item.classList.toggle("active", item.dataset.view === activeView);
  });
  pageViews.forEach(view => {
    view.classList.toggle("active", view.id === `view-${activeView}`);
  });
  if (activeView === "members") {
    const showProfile = Boolean(activeMemberFilter && fixedEvents[activeMemberFilter]);
    membersListSubview.classList.toggle("u-hidden", showProfile);
    memberProfileSubview.classList.toggle("u-hidden", !showProfile);
  }
  window.scrollTo({ top: scrollY, behavior: "instant" });
}

function applyRouteState(view, member, { scrollY = 0 } = {}) {
  closeMobileSidebar();
  closeDayDialog();

  const prevView = activeView;
  const prevMember = activeMemberFilter;
  const nextMember = member && fixedEvents[member] ? member : null;

  // 1) 進入各成員個人頁、或從成員個人頁返回メンバー一覧 -> 維持頭像飛移放大過場 (mode: "member")
  // 2) 首頁 / 月曆 / メンバー一覧 主頁切換 -> 純 CSS COVER 商標 border-shape 遮罩進場 (mode: "cover")
  let vtOpts = { mode: "cover" };
  if (view === "members" && nextMember && (prevView !== "members" || prevMember !== nextMember)) {
    vtOpts = {
      mode: "member",
      heroFromSlug: nextMember,
      heroFromView: prevView,
      heroToSlug: nextMember,
      heroToProfile: true
    };
  } else if (prevView === "members" && prevMember && view === "members" && !nextMember) {
    vtOpts = {
      mode: "member",
      heroFromSlug: prevMember,
      heroFromView: "members",
      heroToSlug: prevMember,
      heroToProfile: false
    };
  }

  activeView = view;
  activeMemberFilter = nextMember;
  updateSidebarMemberStatus();

  executeTransition(() => {
    syncOshiTheme();
    syncPenlightTheme();
    if (activeView === "calendar") {
      renderCalendarView();
    } else if (activeView === "members") {
      if (activeMemberFilter) {
        renderMemberSpotlightContent(activeMemberFilter);
      } else {
        renderMembersList();
      }
    } else {
      renderHomeView();
    }
    syncViewDom(scrollY);
  }, vtOpts);
}

function navigateTo(view, member = null, { replace = false, jumpCalendarToMember = false } = {}) {
  const nextView = view === "calendar" || view === "members" ? view : "home";
  const nextMember = nextView !== "home" && member && fixedEvents[member] ? member : null;

  if (!replace && activeView === nextView && activeMemberFilter === nextMember) {
    return;
  }

  // 離開目前畫面前，把捲動位置與月曆年月存進當前 history state，按上一頁時才能還原
  if (activeView === "members" && !activeMemberFilter) {
    lastMembersListScrollY = window.scrollY;
  }
  const returningToMembersList = activeView === "members" && Boolean(activeMemberFilter) && nextView === "members" && !nextMember;
  const targetScrollY = returningToMembersList ? lastMembersListScrollY : 0;

  try {
    history.replaceState(createHistoryState(window.scrollY), "", window.location.pathname + window.location.search);
  } catch (e) {}

  if (nextView === "calendar" && nextMember && jumpCalendarToMember) {
    jumpToMemberNextEvent(nextMember);
  }

  applyRouteState(nextView, nextMember, { scrollY: targetScrollY });

  try {
    const nextUrl = buildRouteUrl(nextView, nextMember);
    if (replace) {
      history.replaceState(createHistoryState(targetScrollY), "", nextUrl);
    } else {
      history.pushState(createHistoryState(targetScrollY), "", nextUrl);
    }
  } catch (e) {}
}

function switchView(viewName) {
  if (viewName === "home") {
    navigateTo("home", null);
  } else if (viewName === "calendar") {
    navigateTo("calendar", activeMemberFilter, {
      jumpCalendarToMember: Boolean(activeMemberFilter && activeView !== "calendar")
    });
  } else if (viewName === "members") {
    const nextMember = activeView === "members" ? null : activeMemberFilter;
    navigateTo("members", nextMember);
  }
}

function restoreSavedState() {
  // 舊版把頁面狀態存在 localStorage / sessionStorage，清掉避免殘留
  localStorage.removeItem("holokoyomi_active_view");
  localStorage.removeItem("holokoyomi_active_member");
  sessionStorage.removeItem("holokoyomi_active_view");
  sessionStorage.removeItem("holokoyomi_active_member");

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  const { view, member, targetDate } = parseRouteFromUrl();
  const state = history.state;
  const hasMatchingState = !targetDate && state && state.view === view && (state.member || null) === member;

  activeView = view;
  activeMemberFilter = member;

  if (targetDate) {
    currentDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    selectedDate = new Date(targetDate);
  } else if (hasMatchingState && state.calendarYear !== undefined && state.calendarMonth !== undefined) {
    currentDate = new Date(state.calendarYear, state.calendarMonth, 1);
    const parsedSelected = parseTestDate(state.selectedDate);
    if (parsedSelected) selectedDate = parsedSelected;
  } else if (view === "calendar" && member) {
    jumpToMemberNextEvent(member);
  }

  const initialScrollY = hasMatchingState ? (state.scrollY ?? 0) : 0;
  renderApp();
  syncOshiTheme();
  syncPenlightTheme();
  syncViewDom(initialScrollY);

  try {
    const cleanUrl = targetDate
      ? `${buildRouteUrl(view, member)}${buildRouteUrl(view, member).includes("?") ? "&" : "?"}date=${formatDateString(targetDate)}`
      : buildRouteUrl(view, member);
    history.replaceState(createHistoryState(initialScrollY), "", cleanUrl);
  } catch (e) {}
}

function clearMemberFocus() {
  const targetView = activeView === "members" || activeView === "calendar" ? activeView : "home";
  navigateTo(targetView, null);
}

function animateCalendarMonth(direction) {
  renderCalendarView();
  if (calendarGrid) {
    calendarGrid.classList.remove("slide-from-left", "slide-from-right");
    void calendarGrid.offsetWidth;
    calendarGrid.classList.add(direction === "prev" ? "slide-from-left" : "slide-from-right");
  }
}

function updateSidebarMemberStatus() {
  if (!sidebarMemberStatus) return;
  if (!activeMemberFilter || !fixedEvents[activeMemberFilter]) {
    sidebarMemberStatus.innerHTML = "";
    return;
  }

  const member = fixedEvents[activeMemberFilter];
  sidebarMemberStatus.innerHTML = `
    <div class="status-title">${escapeHtml(i18nT("focusTitle"))}</div>
    <div>${member.emoji ? `${member.emoji} ` : ""}<strong>${member.name}</strong></div>
    <button type="button" class="btn-clear-member" onclick="clearMemberFocus()">${escapeHtml(i18nT("focusClear"))}</button>
  `;
}

// Master Render
function renderApp() {
  renderHomeView();
  renderCalendarView();
  renderMembersList();
  if (activeView === "members" && activeMemberFilter) {
    renderMemberSpotlightContent(activeMemberFilter);
  }
  updateSidebarMemberStatus();
  syncOshiTheme();
  syncPenlightTheme();
  renderedDateKey = formatDateString(new Date());
  scheduleMidnightRollover();
  scheduleFunDayCheck();
}

// ----------------------------------------------------
// Day Rollover（換日）
// 停留在頁面上：午夜直接 renderApp() 無縫切換
// 從背景回來（分頁切換、鎖屏、bfcache）才發現換日：重新整理
// ----------------------------------------------------
let renderedDateKey = null;
let midnightTimerId = null;

function scheduleMidnightRollover() {
  clearTimeout(midnightTimerId);
  // 測試模式固定在測試日期，不換日
  if (testDate) return;
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  // 多等 50ms，避免計時器提早觸發時還停在舊的一天
  midnightTimerId = setTimeout(handleDayRollover, nextMidnight.getTime() - now.getTime() + 50);
}

function handleDayRollover() {
  if (formatDateString(new Date()) === renderedDateKey) {
    // 提早觸發，重新排程到真正的午夜
    scheduleMidnightRollover();
    return;
  }
  // 背景分頁不重繪，等回到頁面時由 reloadIfDayChanged() 重新整理
  if (document.hidden) return;

  // 月曆原本選在「今天」的話，跟著移到新的今天
  if (formatDateString(selectedDate) === renderedDateKey) {
    selectedDate = new Date();
    currentDate = new Date();
  }
  renderApp();
}

function reloadIfDayChanged() {
  if (testDate) return;
  if (renderedDateKey && formatDateString(new Date()) !== renderedDateKey) {
    location.reload();
  }
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) reloadIfDayChanged();
});
window.addEventListener("pageshow", event => {
  if (event.persisted) reloadIfDayChanged();
});

// ----------------------------------------------------
// Fun Days（每年固定的特別節日，整頁特效）
// 不管今天有沒有其它事件都會檢查；有對應節日才載入 fun-days.min.js
// 預覽：網址加 ?test=yyyy-mm-dd（測試模式下關過的特效也會顯示）
// ----------------------------------------------------
let funDaysLoader = null;
let funDaysScriptLoader = null;

function scheduleFunDayCheck() {
  if ("requestIdleCallback" in window) {
    requestIdleCallback(checkFunDay, { timeout: 3000 });
  } else {
    setTimeout(checkFunDay, 1000);
  }
}

function checkFunDay() {
  const today = getToday();
  const dateKey = formatDateString(today).slice(5);
  const key = dateKey === getSetsubunDateKey(today.getFullYear()) ? "setsubun" : dateKey;
  loadFunDays().then(days => {
    const day = days[key];
    if (!day) {
      window.stopFunDay?.();
      return;
    }
    return loadFunDaysScript().then(() => window.startFunDay(key, day, { preview: !!testDate }));
  }).catch(err => {
    console.error("Fun Day 読み込み失敗:", err);
  });
}

// 節分＝立春前一天，每年在 2/2 或 2/3（立春簡易公式，適用 2001–2099 年）
function getSetsubunDateKey(year) {
  const risshun = Math.floor(3.87 + 0.242194 * (year - 2000) - Math.trunc((year - 2001) / 4));
  return `02-${String(risshun - 1).padStart(2, "0")}`;
}

function loadFunDays() {
  funDaysLoader ??= fetch("fun-days.json")
    .then(res => res.json())
    .catch(err => {
      funDaysLoader = null; // 失敗允許下次重試
      throw err;
    });
  return funDaysLoader;
}

function loadFunDaysScript() {
  funDaysScriptLoader ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "fun-days.min.js";
    script.onload = resolve;
    script.onerror = err => {
      funDaysScriptLoader = null; // 失敗允許下次重試
      script.remove();
      reject(err);
    };
    document.head.append(script);
  });
  return funDaysScriptLoader;
}

// ----------------------------------------------------
// View 1: Home View (Today & Upcoming)
// ----------------------------------------------------
function renderHomeView() {
  const today = getToday();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const day = today.getDate();
  const weekdayLong = window.HoloI18n ? window.HoloI18n.getWeekdayLong(today.getDay()) : `${getWeekdayNames()[today.getDay()]}曜日`;

  // Render Hero Date Box
  if (heroDateBox) {
    heroDateBox.innerHTML = `
      <span class="hero-date-today">TODAY</span>
      <div class="hero-date-year">${year}</div>
      <div class="hero-date-number">${month}.${String(day).padStart(2, "0")}</div>
      <div class="hero-date-day">${weekdayLong}</div>
    `;
  }

  // Today: nearest events within 72 hours (today / tomorrow / day after)
  const featuredEvents = getFeaturedEvents();
  const featuredDiff = featuredEvents[0]?.diffDays;

  if (todaySummaryLabel) {
    if (featuredEvents.length === 0) {
      todaySummaryLabel.textContent = i18nT("todayNoneSummary");
    } else if (featuredDiff === 0) {
      todaySummaryLabel.textContent = i18nT("todayCountSummary", { count: featuredEvents.length });
    } else {
      const dayWord = featuredDiff === 1 ? i18nT("tomorrowWord") : i18nT("dayAfterWord");
      todaySummaryLabel.textContent = i18nT("upcomingFeaturedSummary", {
        day: dayWord,
        date: formatDisplayDate(featuredEvents[0].dateObj),
        count: featuredEvents.length
      });
    }
  }

  if (todayEventsContainer) {
    if (featuredEvents.length === 0) {
      todayEventsContainer.innerHTML = `
        <div class="today-empty-card">
          <div class="empty-icon">${iconHtml("coffee", "is-solo")}</div>
          <div class="empty-title">${escapeHtml(i18nT("todayEmptyTitle"))}</div>
          <p class="empty-desc">${escapeHtml(i18nT("todayEmptyDesc"))}</p>
          <button type="button" class="btn-go-calendar" onclick="switchView('calendar')">
            ${iconHtml("calendar-days")}${escapeHtml(i18nT("btnGoCalendar"))}
          </button>
        </div>
      `;
    } else {
      renderTodayStage(featuredEvents);
    }
  }

  renderUpcomingSection();
}

// UPCOMING 顯示的天數範圍（推し成員不受限制）
const UPCOMING_DAYS = 32;

function buildUpcomingList() {
  const today = getToday();
  today.setHours(0, 0, 0, 0);

  const upcomingList = [];
  // 推し（愛心）成員不受天數與件數限制，一定會出現在 UPCOMING
  const favorites = getFavorites();

  // 1. Process Fixed Events (Birthday & Debut & 爆誕 & 結成)
  for (const item of anniversaryList) {
    const isFav = favorites.some(slug => eventHasMember(item, slug));
    const occurrence = getNextOccurrence(item.date, today);
    if (occurrence.diffDays <= UPCOMING_DAYS || isFav) {
      upcomingList.push({
        type: item.type,
        label: item.label,
        character: item.character,
        members: item.members,
        name: item.name,
        emoji: item.emoji,
        event: item.event,
        dateObj: occurrence.targetDate,
        dateStr: formatDateString(occurrence.targetDate),
        diffDays: occurrence.diffDays,
        isFavorite: isFav,
        isGroup: item.isGroup
      });
    }
  }

  // 2. Process Special Events
  for (const ev of allSpecialEventsList) {
    const parts = ev.date.split("-").map(Number);
    const evDate = new Date(parts[0], parts[1] - 1, parts[2]);
    evDate.setHours(0, 0, 0, 0);

    const diffTime = evDate.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    const characters = Array.isArray(ev.character) ? ev.character : [ev.character];
    const isFav = characters.some(c => favorites.includes(c));
    if (diffDays >= 0 && (diffDays <= UPCOMING_DAYS || isFav)) {
      const firstChar = Array.isArray(ev.character) ? ev.character[0] : ev.character;
      const charName = Array.isArray(ev.character)
        ? ev.character.map(c => fixedEvents[c]?.name || c).join(" / ")
        : (fixedEvents[firstChar]?.name || "hololive");
      const charEmoji = Array.isArray(ev.character)
        ? (fixedEvents[firstChar]?.emoji || "✨")
        : (fixedEvents[firstChar]?.emoji || "✨");

      upcomingList.push({
        type: "special",
        character: firstChar,
        members: characters.length > 1 ? characters : null,
        name: charName,
        emoji: charEmoji,
        event: ev.event,
        url: ev.url || null,
        dateObj: evDate,
        dateStr: ev.date,
        diffDays: diffDays,
        isFavorite: isFav,
        // 多成員活動不放愛心（愛心只對應單一成員）
        isGroup: characters.length > 1
      });
    }
  }

  // Sort by date ascending
  upcomingList.sort((a, b) => a.diffDays - b.diffDays);
  return upcomingList;
}

// Events within 72 hours; only the nearest day is featured in TODAY
function getFeaturedEvents() {
  const list = buildUpcomingList().filter(item => item.diffDays <= 2);
  if (list.length === 0) return [];
  return list.filter(item => item.diffDays === list[0].diffDays);
}

// ----------------------------------------------------
// TODAY Stage (featured events with party effects)
// ----------------------------------------------------
let todaySwiper = null;
let tomorrowTimerId = null;

const stageKickers = {
  birthday: ["HAPPY BIRTHDAY!", "BIRTHDAY EVE", "BIRTHDAY SOON"],
  debut: ["HAPPY ANNIVERSARY!", "ANNIVERSARY EVE", "ANNIVERSARY SOON"],
  special: ["IT'S SHOWTIME!", "SHOWTIME EVE", "SHOWTIME SOON"]
};

function renderWaveTextHtml(text) {
  return [...text].map((ch, i) => `<span style="--i: ${i};">${ch === " " ? "&nbsp;" : ch}</span>`).join("");
}

// 同一個裝飾位置只放一個：生日的蛋糕貼紙在右下，同時有 special 時麥克風移到左下
function renderStageDecoHtml(types) {
  const hasBirthday = types.includes("birthday");
  return [
    hasBirthday ? `<span class="stage-party-hat" aria-hidden="true"><i class="hat-pom"></i></span>` : "",
    hasBirthday ? `<span class="stage-sticker" aria-hidden="true">${iconHtml("cake", "is-solo")}</span>` : "",
    types.includes("debut") ? `<span class="stage-rosette" aria-hidden="true"><b>${escapeHtml(i18nT("stageRosette"))}</b></span>` : "",
    types.includes("special") ? `<span class="stage-sticker is-sub${hasBirthday ? " _alt" : ""}" aria-hidden="true">${iconHtml("mic-vocal", "is-solo")}</span>` : ""
  ].join("");
}

const stageTypeOrder = ["birthday", "debut", "special"];

// 同一成員同一天的個人事件合併成一張 stage；多人活動、團體各自獨立
function groupStageItems(events) {
  const stages = [];
  const byMember = new Map();
  for (const item of events) {
    const slug = item.character;
    if (item.isGroup || !slug || Array.isArray(slug)) {
      stages.push([item]);
      continue;
    }
    if (byMember.has(slug)) {
      byMember.get(slug).push(item);
    } else {
      const items = [item];
      byMember.set(slug, items);
      stages.push(items);
    }
  }
  return stages.map(items => items.sort((a, b) => stageTypeOrder.indexOf(a.type) - stageTypeOrder.indexOf(b.type)));
}

function renderStageHtml(items) {
  // 排序後第一個為主（生日 > 出道 > special），決定 kicker 與彩帶
  const item = items[0];
  const types = items.map(i => i.type);
  const slug = item.character;
  const kicker = (stageKickers[item.type] || stageKickers.special)[Math.min(item.diffDays, 2)];
  const countdown = item.diffDays === 0 ? i18nT("stageToday") : getCountdownBadge(item.diffDays).label;
  const collageMembers = getCollageMembers(item);
  // 多人活動：泡泡輪流用不同成員的推しマーク
  const bubbleEmojis = collageMembers
    ? [...new Set(collageMembers.map(c => fixedEvents[c]?.emoji).filter(Boolean))]
    : [item.emoji].filter(Boolean);
  const oshiBubblesHtml = bubbleEmojis.length
    ? ["_a", "_b", "_c"].map((pos, i) => `<span class="stage-bubble ${pos}" aria-hidden="true">${bubbleEmojis[i % bubbleEmojis.length]}</span>`).join("")
    : "";
  const eventText = items.length === 1
    ? item.event
    : items.map(i => i.type === "special" ? i.event : (i.label || getTypeLabel(i.type))).join("・");

  return `
    <article class="today-stage is-${item.type} is-day-${item.diffDays}${collageMembers ? " is-multi" : ""}" data-member="${collageMembers ? "" : slug || ""}" style="--stage-color: ${collageMembers ? "var(--color-main)" : getMemberColorVar(slug)};">
      <div class="stage-bg" aria-hidden="true"><span class="stage-rays"></span></div>
      ${types.includes("special") ? `<span class="stage-spot _l" aria-hidden="true"></span><span class="stage-spot _r" aria-hidden="true"></span>` : ""}
      <div class="stage-confetti">
        ${types.includes("birthday") ? ["_l", "_r"].map(pos => `<button type="button" class="stage-popper ${pos}" aria-label="${escapeHtml(i18nT("stagePopperAria"))}" title="${escapeHtml(i18nT("stageCelebrateTitle"))}" onclick="fireStageConfetti(this.closest('.today-stage'), true)">${iconHtml("party-popper", "is-solo")}</button>`).join("") : ""}
      </div>

      <div class="stage-avatar-wrap" role="button" tabindex="0" title="${escapeHtml(i18nT("stageCelebrateTitle"))}"
           onclick="fireStageConfetti(this.closest('.today-stage'), true)"
           onkeydown="if (event.key === 'Enter') fireStageConfetti(this.closest('.today-stage'), true)">
        <span class="stage-ring" aria-hidden="true"></span>
        ${collageMembers ? renderCollageAvatarHtml(collageMembers, "stage-avatar") : renderMemberAvatarHtml(slug, item.emoji, "stage-avatar")}
        ${renderStageDecoHtml(types)}
        ${oshiBubblesHtml}
      </div>

      <div class="stage-info">
        <p class="stage-kicker">${renderWaveTextHtml(kicker)}</p>
        <div class="stage-labels">
          ${items.map(i => `<span class="type-label is-${i.type}">${i.label || getTypeLabel(i.type)}</span>`).join("")}
        </div>
        ${collageMembers ? `
          <h4 class="stage-name">
            <span class="name-jp">${item.event}</span>
          </h4>
          <div class="stage-members">
            ${collageMembers.map(c => `<span class="stage-member-pill" style="--pill-color: ${getMemberColorVar(c)};">${fixedEvents[c]?.name || c}</span>`).join("")}
          </div>
        ` : `
          <h4 class="stage-name">
            <span class="name-jp">${item.name || "hololive"}</span>
            ${slug && !item.isGroup ? `<span class="name-en">${slug}</span>` : ""}
          </h4>
          <p class="stage-event">${eventText}</p>
        `}
        <div class="stage-meta">
          <time class="stage-date">${formatDisplayDate(item.dateObj)}</time>
          <span class="stage-countdown">${countdown}</span>
          ${renderEventOfficialLinkHtml(items.find(i => i.url)?.url)}
          <div class="card-actions-group">
            ${renderEventShareBtnHtml({
              type: item.type,
              label: items.map(i => i.label || getTypeLabel(i.type)).join("・"),
              character: collageMembers || slug || "",
              members: collageMembers || item.members || (slug ? [slug] : []),
              name: item.name || "hololive",
              emoji: item.emoji,
              event: collageMembers ? item.event : eventText,
              dateStr: item.dateStr || formatDateString(item.dateObj)
            })}
            ${item.isGroup ? "" : renderHeartButtonHtml(slug)}
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderTomorrowTeaserHtml() {
  return `
    <aside class="tomorrow-teaser">
      <figure class="teaser-polaroid">
        <span class="teaser-tape" aria-hidden="true"></span>
        <img class="teaser-gif" src="images/deco/tomorrow-last.webp" alt="${escapeHtml(i18nT("teaserAlt"))}" width="360" height="360" data-anim-src="images/deco/tomorrow.webp" />
        <figcaption class="teaser-caption">${escapeHtml(i18nT("teaserCaption"))}</figcaption>
      </figure>
      <div class="teaser-timer-box">
        <span class="teaser-timer-label">COUNTDOWN</span>
        <span class="teaser-timer" id="tomorrow-timer">--:--:--</span>
      </div>
    </aside>
  `;
}

function preloadTomorrowAnimation() {
  const teaserImg = document.querySelector(".teaser-gif[data-anim-src]");
  if (!teaserImg) return;
  const animSrc = teaserImg.getAttribute("data-anim-src");
  const anim = new Image();
  anim.onload = () => {
    if (teaserImg.isConnected) {
      teaserImg.src = animSrc;
      teaserImg.removeAttribute("data-anim-src");
    }
  };
  anim.onerror = () => {
    teaserImg.removeAttribute("data-anim-src");
  };
  anim.src = animSrc;

  if (anim.complete && anim.naturalWidth > 0) {
    teaserImg.src = animSrc;
    teaserImg.removeAttribute("data-anim-src");
  }
}

function renderTodayStage(featuredEvents) {
  const stagesHtml = groupStageItems(featuredEvents).map(renderStageHtml);
  const isTomorrow = featuredEvents[0].diffDays === 1;

  const stageArea = stagesHtml.length > 1
    ? `
      <div class="today-stage-slider">
        <div class="today-swiper swiper">
          <div class="swiper-wrapper">
            ${stagesHtml.map(html => `<div class="swiper-slide">${html}</div>`).join("")}
          </div>
          <div class="swiper-pagination"></div>
        </div>
        <button type="button" class="today-swiper-prev" aria-label="${escapeHtml(i18nT("prevSlide"))}">←</button>
        <button type="button" class="today-swiper-next" aria-label="${escapeHtml(i18nT("nextSlide"))}">→</button>
      </div>
    `
    : stagesHtml[0];

  todayEventsContainer.innerHTML = `
    <div class="today-featured${isTomorrow ? " is-tomorrow" : ""}">
      ${isTomorrow ? renderTomorrowTeaserHtml() : ""}
      ${stageArea}
    </div>
  `;

  initTodaySwiper();
  startTomorrowTimer(isTomorrow);
  if (isTomorrow) {
    preloadTomorrowAnimation();
  }
  const firstStage = todayEventsContainer.querySelector(".today-stage.is-birthday.is-day-0");
  fireStageConfetti(firstStage);
}

// Confetti cannon from both bottom corners (birthday today, or on avatar click)
function fireStageConfetti(stage, isManual = false) {
  if (!stage) return;
  if (!isManual && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = stage.querySelector(".stage-confetti");
  if (!layer) return;

  const colors = ["var(--stage-color)", "var(--color-main)", "var(--color-sub)", "#FFD43B", "#42B9EF", "#B388FF"];
  const pieces = [];
  for (let i = 0; i < 70; i++) {
    const fromLeft = i % 2 === 0;
    const piece = document.createElement("i");
    piece.className = i % 3 === 0 ? "confetti-piece _streamer" : "confetti-piece";
    piece.style.setProperty("--c", colors[i % colors.length]);
    piece.style.setProperty("--x0", fromLeft ? "3%" : "97%");
    piece.style.setProperty("--dx", `${(fromLeft ? 1 : -1) * (60 + Math.random() * 380)}px`);
    piece.style.setProperty("--dy", `${-(160 + Math.random() * 240)}px`);
    piece.style.setProperty("--rot", `${Math.round(Math.random() * 1080 - 540)}deg`);
    piece.style.setProperty("--dur", `${1.8 + Math.random() * 1.2}s`);
    piece.style.setProperty("--delay", `${Math.random() * .25}s`);
    pieces.push(piece);
  }
  layer.append(...pieces);
  stage.classList.remove("is-popping");
  void stage.offsetWidth;
  stage.classList.add("is-popping");
  setTimeout(() => pieces.forEach(p => p.remove()), 3500);
}

function startTomorrowTimer(isActive) {
  clearInterval(tomorrowTimerId);
  tomorrowTimerId = null;
  if (!isActive) return;

  // 目標午夜在渲染時鎖定，不在每次 tick 重算（換日後重算會跳回 24 小時）
  const now = new Date();
  const targetMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();

  const tick = () => {
    const timerEl = document.getElementById("tomorrow-timer");
    if (!timerEl) return;
    const remainMs = targetMs - Date.now();
    if (remainMs <= 0) {
      // 用 >= 判斷而非剛好等於 0，tick 延遲或錯過也一定會切換
      clearInterval(tomorrowTimerId);
      timerEl.textContent = "00:00:00";
      handleDayRollover();
      return;
    }
    const remain = Math.ceil(remainMs / 1000);
    const h = String(Math.floor(remain / 3600)).padStart(2, "0");
    const m = String(Math.floor(remain % 3600 / 60)).padStart(2, "0");
    const sec = String(remain % 60).padStart(2, "0");
    timerEl.textContent = `${h}:${m}:${sec}`;
  };
  tick();
  // 250ms 更新一次，秒數跳動才不會因計時器誤差而跳格
  tomorrowTimerId = setInterval(tick, 250);
}

// Swiper 只有 TODAY 區塊有 2 個以上事件時才需要，用到時才載入
let swiperLoader = null;
function loadSwiper() {
  if (typeof Swiper !== "undefined") return Promise.resolve();
  swiperLoader ??= new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "lib/swiper-bundle.min.css";
    const cssLoaded = new Promise(res => {
      link.onload = res;
      link.onerror = res; // CSS 失敗不擋 JS，至少能滑
    });
    document.head.append(link);

    const script = document.createElement("script");
    script.src = "lib/swiper-bundle.min.js";
    const jsLoaded = new Promise((res, rej) => {
      script.onload = res;
      script.onerror = rej;
    });
    document.head.append(script);

    Promise.all([cssLoaded, jsLoaded]).then(resolve, err => {
      swiperLoader = null; // 失敗允許下次重試
      reject(err);
    });
  });
  return swiperLoader;
}

function initTodaySwiper() {
  todaySwiper?.destroy(true, true);
  todaySwiper = null;
  if (!document.querySelector(".today-swiper")) return;

  loadSwiper().then(createTodaySwiper, () => {});
}

function createTodaySwiper() {
  // 載入期間可能已重新渲染（換日等），以當下 DOM 為準
  const el = document.querySelector(".today-swiper");
  if (!el || el.swiper) return;
  todaySwiper?.destroy(true, true);

  todaySwiper = new Swiper(el, {
    slidesPerView: 1,
    spaceBetween: 24,
    grabCursor: true,
    watchOverflow: true,
    autoplay: {
      delay: 6000,
      disableOnInteraction: true,
      pauseOnMouseEnter: true
    },
    pagination: {
      el: ".today-swiper .swiper-pagination",
      clickable: true
    },
    navigation: {
      prevEl: ".today-swiper-prev",
      nextEl: ".today-swiper-next"
    },
    on: {
      slideChange() {
        if (isPenlightActive()) syncLiveArenaColors();
      },
      slideChangeTransitionEnd(swiper) {
        const stage = swiper.slides[swiper.activeIndex]?.querySelector(".today-stage.is-birthday.is-day-0");
        fireStageConfetti(stage);
      }
    }
  });
}

function renderUpcomingSection() {
  if (!upcomingEventsContainer) return;

  const featuredEvents = getFeaturedEvents();
  const upcomingList = buildUpcomingList().filter(item => !featuredEvents.some(f => f.type === item.type && f.character === item.character && f.dateStr === item.dateStr && f.event === item.event));

  // Filter
  const filteredList = upcomingList.filter(item => {
    if (upcomingFilter === "all") return true;
    return item.type === upcomingFilter;
  });

  if (filteredList.length === 0) {
    upcomingEventsContainer.innerHTML = `
      <div class="today-empty-card" style="grid-column: 1/-1;">
        <div class="empty-icon">${iconHtml("star", "is-solo")}</div>
        <div class="empty-title">${escapeHtml(i18nT("upcomingEmptyTitle"))}</div>
        <p class="empty-desc">${escapeHtml(i18nT("upcomingEmptyDesc"))}</p>
      </div>
    `;
    return;
  }

  upcomingEventsContainer.innerHTML = filteredList.filter((item, i) => i < 24 || item.isFavorite).map(item => {
    const countdownInfo = getCountdownBadge(item.diffDays);
    return renderPhotoCardHtml({
      ...item,
      tagLabel: countdownInfo.label,
      tagClass: countdownInfo.className
    });
  }).join("");
}

function formatHankoLabel(label) {
  if (label === "Tomorrow!") return "Tmrw!";
  if (label.startsWith("あと")) return label.replace(/^あと\s*/, "あと<br>");
  if (label.startsWith("還有")) return label.replace(/^還有\s*/, "還有<br>");
  if (label.startsWith("In ")) return label.replace(/^In\s*/, "In<br>");
  return label;
}

function getCountdownBadge(diffDays) {
  if (diffDays === 0) {
    return { label: i18nT("countdownToday"), className: "is-today" };
  } else if (diffDays === 1) {
    return { label: i18nT("countdownTomorrow"), className: "is-tomorrow" };
  } else if (diffDays === 2) {
    return { label: i18nT("countdownDayAfter"), className: "is-soon" };
  } else if (diffDays <= 7) {
    return { label: i18nT("countdownDays", { days: diffDays }), className: "is-soon" };
  } else {
    return { label: i18nT("countdownDays", { days: diffDays }), className: "" };
  }
}

// Accepts "MM-DD" (birthday) or "YYYY-MM-DD" (debut)
function getNextOccurrence(dateStr, fromDate) {
  const [m, d] = dateStr.slice(-5).split("-").map(Number);
  const year = fromDate.getFullYear();
  // 2/29 生まれは平年だと 2/28 扱い（月曆顯示一致）
  const makeDate = y => {
    const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return new Date(y, m - 1, m === 2 && d === 29 && !isLeap ? 28 : d);
  };
  let target = makeDate(year);

  const from = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  if (target.getTime() < from.getTime()) {
    target = makeDate(year + 1);
  }

  const diffDays = Math.round((target.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
  return { targetDate: target, diffDays };
}

function formatDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = getWeekdayNames()[date.getDay()];
  return `${m}.${String(d).padStart(2, "0")} (${w})`;
}

// ----------------------------------------------------
// View 2: Full Calendar View
// ----------------------------------------------------
function renderCalendarView() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = getToday();
  const enabledTypes = Array.from(filterCheckboxes)
    .filter(cb => cb.checked)
    .map(cb => cb.value);

  if (monthLabel) {
    monthLabel.textContent = window.HoloI18n ? window.HoloI18n.formatYearMonth(year, month) : `${year}年 ${month + 1}月`;
  }

  syncMemberSelect();

  // Update member filter banner
  if (calendarMemberFilterBanner) {
    if (activeMemberFilter && fixedEvents[activeMemberFilter]) {
      calendarMemberFilterBanner.classList.remove("u-hidden");
      const filterMember = fixedEvents[activeMemberFilter];
      calendarMemberFilterDesc.innerHTML = `${filterMember.emoji ? `${filterMember.emoji} ` : iconHtml("search")}${escapeHtml(i18nT("calendarFilteringMember", { name: filterMember.name }))}`;
    } else {
      calendarMemberFilterBanner.classList.add("u-hidden");
    }
  }

  if (!calendarGrid) return;
  calendarGrid.innerHTML = "";

  const firstDay = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();

  // Empty slots for previous month
  for (let i = 0; i < firstDay; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "day-cell empty-cell";
    calendarGrid.appendChild(emptyCell);
  }

  // Days of current month
  for (let d = 1; d <= lastDate; d++) {
    const thisDate = new Date(year, month, d);
    const cell = document.createElement("div");
    cell.className = "day-cell";

    const isToday = (today.getFullYear() === year && today.getMonth() === month && today.getDate() === d);
    if (isToday) {
      cell.classList.add("is-today");
    }

    const isSelected = (selectedDate.getFullYear() === year && selectedDate.getMonth() === month && selectedDate.getDate() === d);
    if (isSelected) {
      cell.classList.add("is-active");
    }

    // Get events for this specific day
    let dayEvents = getEventsForDate(thisDate);

    // Apply active member filter if set
    if (activeMemberFilter) {
      dayEvents = dayEvents.filter(ev => eventHasMember(ev, activeMemberFilter));
    }

    const filteredEvents = dayEvents.filter(ev => enabledTypes.includes(ev.type));

    // Day Header
    const numberRow = document.createElement("div");
    numberRow.className = "day-number-row";
    numberRow.innerHTML = `<span class="day-number">${d}</span>`;

    // Mobile Dots
    if (filteredEvents.length > 0) {
      const mobileDots = document.createElement("div");
      mobileDots.className = "mobile-dots";
      filteredEvents.slice(0, 3).forEach(ev => {
        const dot = document.createElement("span");
        dot.className = "mobile-dot";
        dot.style.setProperty("--dot-color", getEventColorVar(ev));
        mobileDots.appendChild(dot);
      });
      numberRow.appendChild(mobileDots);
    }
    cell.appendChild(numberRow);

    // Desktop Badges
    const badgesWrapper = document.createElement("div");
    badgesWrapper.className = "cell-badges-wrapper";

    filteredEvents.slice(0, 2).forEach(ev => {
      const chip = document.createElement("div");
      chip.className = "mini-event-chip";
      chip.style.setProperty("--chip-color", getEventColorVar(ev));
      // 多人活動：「第一人 他N人」
      const multi = getMultiCharacters(ev);
      const name = multi
        ? i18nT("othersCount", { name: fixedEvents[multi[0]]?.name ?? multi[0], count: multi.length - 1 })
        : (ev.name || ev.event || "");
      chip.innerHTML = `<span class="chip-emoji">${iconHtml(typeIcons[ev.type] || "sparkles", "is-solo")}</span><span class="chip-text">${name}</span>`;
      badgesWrapper.appendChild(chip);
    });

    if (filteredEvents.length > 2) {
      const moreChip = document.createElement("div");
      moreChip.className = "more-events-chip";
      moreChip.textContent = i18nT("moreItems", { count: filteredEvents.length - 2 });
      badgesWrapper.appendChild(moreChip);
    }

    cell.appendChild(badgesWrapper);

    // Click handler to select day
    cell.onclick = () => {
      selectedDate = new Date(year, month, d);
      document.querySelectorAll(".calendar-cards-grid .day-cell").forEach(c => c.classList.remove("is-active"));
      cell.classList.add("is-active");
      const eventCount = renderSelectedDayPanel(true);
      // 手機/平板的面板在月曆下方看不到，有活動才開啟滿版視窗
      if (dayDialogMediaQuery.matches && eventCount > 0) {
        openDayDialog();
      }
    };

    calendarGrid.appendChild(cell);
  }

  renderSelectedDayPanel();
}

// Right/Bottom Day Detail Panel（手機/平板的滿版視窗共用同一份內容）
// 回傳當天的活動數量
function renderSelectedDayPanel(shouldAnimate = false) {
  if (!panelDateTitle || !panelEventsList) return 0;

  if (shouldAnimate) {
    panelEventsList.classList.remove("detail-inner");
    void panelEventsList.offsetWidth;
    panelEventsList.classList.add("detail-inner");
  }

  const y = selectedDate.getFullYear();
  const m = selectedDate.getMonth() + 1;
  const d = selectedDate.getDate();
  const title = window.HoloI18n
    ? window.HoloI18n.formatFullDate(y, m, d, selectedDate.getDay())
    : `${y}年${m}月${d}日 (${getWeekdayNames()[selectedDate.getDay()]})`;

  let events = getEventsForDate(selectedDate);
  if (activeMemberFilter) {
    events = events.filter(ev => eventHasMember(ev, activeMemberFilter));
  }

  const listHtml = events.length === 0
    ? `
      <div class="panel-empty-state">
        <div class="empty-tea-icon">${iconHtml("coffee", "is-solo")}</div>
        <p>${escapeHtml(i18nT("dayEmpty"))}</p>
      </div>
    `
    : events.map(renderPanelEventItemHtml).join("");

  panelDateTitle.textContent = title;
  panelEventsList.innerHTML = listHtml;
  if (dialogDateTitle && dialogEventsList) {
    dialogDateTitle.textContent = title;
    dialogEventsList.innerHTML = listHtml;
  }
  return events.length;
}

function renderPanelEventItemHtml(ev) {
  const firstChar = Array.isArray(ev.character) ? ev.character[0] : ev.character;
  const charColor = getEventColorVar(ev);
  const multi = getMultiCharacters(ev);
  const memberName = Array.isArray(ev.name) ? ev.name.join("、") : (ev.name || "");

  // 多人活動、團體：列出成員
  const pillMembers = ev.members || multi;
  let membersContent = "";
  if (pillMembers) {
    const pills = pillMembers.map(ch => {
      return `<span class="mini-member-pill" style="--pill-color: ${getMemberColorVar(ch)};" onclick="event.stopPropagation(); openMemberSpotlight('${ch}')">${fixedEvents[ch]?.name ?? ch}</span>`;
    }).join("");
    membersContent = `<div class="item-members-list">${pills}</div>`;
  }

  const shareBtnHtml = renderEventShareBtnHtml({
    type: ev.type,
    label: ev.label || getTypeLabel(ev.type),
    character: multi || firstChar || "",
    members: pillMembers || (firstChar ? [firstChar] : []),
    name: memberName || "hololive",
    emoji: ev.emoji,
    event: ev.event || `${memberName} ${ev.label || getTypeLabel(ev.type)}`,
    dateStr: formatDateString(selectedDate)
  }, "is-mini panel-share-btn");

  return `
    <div class="panel-event-item" style="--item-color: ${charColor};" onclick="goToMemberOrCalendar('${firstChar || ""}')">
      ${multi ? renderCollageAvatarHtml(multi, "is-thumb") : renderMemberAvatarHtml(firstChar, ev.emoji, "is-thumb")}
      <div class="item-body">
        <span class="type-label is-${ev.type}">${ev.label || getTypeLabel(ev.type)}</span>
        ${multi ? `<div class="item-member-name">${ev.event}</div>` : `
        <div class="item-member-name">${memberName}</div>
        ${ev.type === "special" ? `<div class="item-event-title">${ev.event}</div>` : ""}`}
        ${membersContent}
        ${ev.url ? `<div class="item-event-links">${renderEventOfficialLinkHtml(ev.url, "is-mini")}</div>` : ""}
      </div>
      ${shareBtnHtml}
    </div>
  `;
}

// ----------------------------------------------------
// Day Dialog（手機/平板：蓋滿畫面的當日詳細，點 ✕ 關閉）
// ----------------------------------------------------
const dayDialogMediaQuery = window.matchMedia("(max-width: 1100px)");

function openDayDialog() {
  if (!dayDialog || dayDialog.open) return;
  dayDialog.showModal();
  dialogEventsList.scrollTop = 0;
}

function closeDayDialog() {
  if (dayDialog?.open) dayDialog.close();
}

function setupDayDialog() {
  if (!dayDialog) return;

  dayDialog.querySelector(".dialog-close-btn").addEventListener("click", closeDayDialog);

  // 點活動或成員會切換頁面，視窗一起關閉（點シェア按鈕或官網外連則不關閉）
  dialogEventsList.addEventListener("click", event => {
    if (event.target.closest("[data-share-event], a.btn-event-official")) return;
    if (event.target.closest(".panel-event-item, .mini-member-pill")) closeDayDialog();
  });

  // 切回桌機寬度時改由右側面板顯示
  dayDialogMediaQuery.addEventListener("change", event => {
    if (!event.matches) closeDayDialog();
  });
}

// Event Query Helper for Specific Date
function getEventsForDate(date) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const y = date.getFullYear();
  const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const matches = [];

  // 1. Fixed Events (Birthday & Debut & 爆誕 & 結成)
  const isLeap = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  for (const item of anniversaryList) {
    const [am, ad] = item.date.slice(-5).split("-").map(Number);
    if (am === m && ad === d) {
      matches.push(item);
    }
    // Leap year 2/29 handling on non-leap years
    if (am === 2 && ad === 29 && m === 2 && d === 28 && !isLeap) {
      matches.push({ ...item, event: i18nT("nonLeapSuffix", { event: item.event }) });
    }
  }

  // 2. Special Events
  const specials = (specialEventsByDate[dateStr] || []).map(ev => {
    if (!ev.character || (Array.isArray(ev.character) && ev.character.length === 0)) {
      return {
        ...ev,
        name: "",
        emoji: "✨"
      };
    }
    if (Array.isArray(ev.character)) {
      return {
        ...ev,
        name: ev.character.map(ch => fixedEvents[ch]?.name ?? ch),
        emoji: fixedEvents[ev.character[0]]?.emoji ?? "✨"
      };
    } else {
      return {
        ...ev,
        name: fixedEvents[ev.character]?.name ?? "",
        emoji: fixedEvents[ev.character]?.emoji ?? "✨"
      };
    }
  });

  return [...matches, ...specials];
}

// 多人 special 活動：回傳成員清單，否則 null
function getMultiCharacters(ev) {
  return Array.isArray(ev.character) && ev.character.length > 1 ? ev.character : null;
}

// 多人活動用主色，不用第一個人的成員色
function getEventColorVar(ev) {
  return getMultiCharacters(ev) ? "var(--color-main)" : getMemberColorVar(ev.character);
}

function getMemberColorVar(character) {
  if (!character) return "var(--color-main)";
  const ch = Array.isArray(character) ? character[0] : character;
  return `var(--${ch}-color, var(--color-main))`;
}

// ----------------------------------------------------
// View 3: Members View
// ----------------------------------------------------
function renderMembersList() {
  if (!membersGrid) return;

  const keyword = membersSearchInput ? membersSearchInput.value.trim().toLowerCase() : "";

  const membersArray = Object.entries(fixedEvents).map(([slug, data]) => ({
    slug,
    ...data
  }));

  const filtered = membersArray.filter(m => {
    if (!keyword) return true;
    const subs = getSubCharactersForMember(m.slug);
    return (
      (m.name && m.name.toLowerCase().includes(keyword)) ||
      (m.slug && m.slug.toLowerCase().includes(keyword)) ||
      (m.emoji && m.emoji.includes(keyword)) ||
      subs.some(sub =>
        (sub.name && sub.name.toLowerCase().includes(keyword)) ||
        (sub.slug && sub.slug.toLowerCase().includes(keyword))
      )
    );
  });

  const today = getToday();
  today.setHours(0, 0, 0, 0);

  membersGrid.innerHTML = filtered.map(member => {
    const colorVar = getMemberColorVar(member.slug);
    const countdownInfo = getMemberNextCountdown(member, today);

    return `
      <article class="member-card" data-member="${member.slug}" style="--photo-color: ${colorVar};" onclick="openMemberSpotlight('${member.slug}')">
        <div class="member-card-img">
          ${renderMemberAvatarHtml(member.slug, member.emoji)}
          <div class="photo-deco-hanko ${countdownInfo.className}">
            <span class="hanko-text">${formatHankoLabel(countdownInfo.label)}</span>
          </div>
        </div>
        <div class="member-card-body">
          <div class="photo-card-name">
            <span class="name-jp">${member.name}</span>
            <span class="name-en">${member.slug}</span>
          </div>
          ${renderHeartButtonHtml(member.slug)}
        </div>
        <div class="member-card-dates">
          ${getAnniversarySlots(member).map(slot => `<time datetime="${slot.date}" title="${escapeHtml(i18nSlot(slot.label))}">${iconHtml(slot.icon)}${slot.date || "—"}</time>`).join("")}
        </div>
      </article>
    `;
  }).join("");
}

function getMemberNextCountdown(member, today) {
  let closestDays = 999;
  let closestType = "";
  for (const slot of getAnniversarySlots(member)) {
    if (!slot.date) continue;
    const occ = getNextOccurrence(slot.date, today);
    if (occ.diffDays < closestDays) {
      closestDays = occ.diffDays;
      closestType = slot.type;
    }
  }
  if (closestDays === 0) {
    return { label: closestType === "birthday" ? i18nT("memberCardTodayBirthday") : i18nT("memberCardTodayAnniv"), className: "is-today" };
  } else if (closestDays === 1) {
    return { label: i18nT("countdownTomorrow"), className: "is-tomorrow" };
  } else if (closestDays <= 7) {
    return { label: i18nT("countdownDays", { days: closestDays }), className: "is-soon" };
  } else {
    return { label: i18nT("countdownDays", { days: closestDays }), className: "" };
  }
}

// 點選成員後，畫面「以該成員為主」（若點選關聯衍生角色，導向本體成員）
function openMemberSpotlight(slug) {
  const targetSlug = getPrimaryMemberSlug(slug);
  if (!targetSlug) return;
  navigateTo("members", targetSlug);
}

function renderDateCardItemHtml(slot, today, prefixName = "") {
  let countdownText = i18nT("unregistered");
  const localizedSlot = i18nSlot(slot.label);
  if (slot.date) {
    const occ = getNextOccurrence(slot.date, today);
    if (slot.label === "誕生日") {
      countdownText = occ.diffDays === 0
        ? `${iconHtml("party-popper")}${escapeHtml(i18nT("birthdayTodayMsg"))}`
        : escapeHtml(i18nT("birthdayCountdownMsg", { days: occ.diffDays }));
    } else {
      const yearsNum = occ.targetDate.getFullYear() - Number(slot.date.slice(0, 4));
      const years = window.HoloI18n ? window.HoloI18n.formatOrdinal(yearsNum) : yearsNum;
      const prefix = localizedSlot.replace(/記念日|紀念日/, "");
      countdownText = occ.diffDays === 0
        ? `${iconHtml(slot.type === "birthday" ? "party-popper" : "megaphone")}${escapeHtml(i18nT("annivTodayMsg", { prefix, years }))}`
        : escapeHtml(i18nT("annivCountdownMsg", { years, days: occ.diffDays }));
    }
  }
  const labelText = prefixName ? `${prefixName} ${localizedSlot}` : localizedSlot;
  return `
      <div class="member-date-card">
        <span class="date-card-label">${iconHtml(slot.icon)}${labelText}</span>
        <time class="date-card-date" datetime="${slot.date}">${slot.date || "—"}</time>
        <div class="date-card-countdown">${countdownText}</div>
      </div>
  `;
}

// Lazy-load 成員簡介與社群連結（只在開啟成員個人頁時載入一次，不拖慢首頁）
let memberProfilesCache = null;
let memberProfilesLoader = null;

function loadMemberProfiles() {
  if (memberProfilesCache) return Promise.resolve(memberProfilesCache);
  memberProfilesLoader ??= fetch("member-profiles.json")
    .then(res => (res.ok ? res.json() : {}))
    .then(data => {
      memberProfilesCache = data || {};
      return memberProfilesCache;
    })
    .catch(() => {
      memberProfilesLoader = null;
      return {};
    });
  return memberProfilesLoader;
}

const SOCIAL_PLATFORM_META = {
  youtube:     { label: "YouTube",        icon: "youtube",       cls: "is-youtube" },
  twitter:     { label: "Twitter",        icon: "twitter",       cls: "is-twitter" },
  twitch:      { label: "Twitch",         icon: "twitch",        cls: "is-twitch" },
  tiktok:      { label: "TikTok",         icon: "music",         cls: "is-tiktok" },
  instagram:   { label: "Instagram",      icon: "instagram",     cls: "is-instagram" },
  facebook:    { label: "Facebook",       icon: "globe",         cls: "is-facebook" },
  bilibili:    { label: "Bilibili",       icon: "globe",         cls: "is-bilibili" },
  pixiv:       { label: "pixiv",          icon: "external-link", cls: "is-pixiv" },
  official:    { label: "Official",       icon: "globe",         cls: "is-official" },
  fc:          { label: "Fan Club",       icon: "star",          cls: "is-fc" },
  marshmallow: { label: "マシュマロ",      icon: "external-link", cls: "is-other" }
};

function normalizeLinkEntries(raw, platform) {
  if (!raw) return [];
  const meta = SOCIAL_PLATFORM_META[platform] || { label: platform, icon: "external-link", cls: "is-other" };
  const list = Array.isArray(raw) ? raw : [raw];
  return list
    .map((entry, idx) => {
      const url = typeof entry === "string" ? entry : entry?.url;
      if (!url || !/^https?:\/\//i.test(url)) return null;
      let label = typeof entry === "object" && entry?.label ? entry.label : (platform === "marshmallow" ? i18nT("socialMarshmallow") : meta.label);
      if (typeof entry === "string" && list.length > 1) {
        label = idx === 0 ? label : (idx === 1 ? i18nT("socialSub", { label }) : `${label} (${idx + 1})`);
      }
      return { url, label, icon: meta.icon, cls: meta.cls };
    })
    .filter(Boolean);
}

function renderSocialLinksHtml(slug, member, profile) {
  const items = [];
  if (member?.youtube) {
    items.push({
      url: `https://www.youtube.com/@${member.youtube}`,
      label: "YouTube",
      icon: "youtube",
      cls: "is-youtube"
    });
  }
  const links = profile?.links || {};
  for (const key of ["twitter", "twitch", "tiktok", "instagram", "facebook", "bilibili", "pixiv", "official", "fc", "marshmallow"]) {
    items.push(...normalizeLinkEntries(links[key], key));
  }
  if (items.length === 0) return "";
  return `
    <div class="member-social-links" aria-label="${escapeHtml(i18nT("socialAria"))}">
      ${items.map(item => `
        <a class="social-link-pill ${item.cls}" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
          ${iconHtml(item.icon)}<span>${escapeHtml(item.label)}</span>
        </a>
      `).join("")}
    </div>
  `;
}

function renderMemberTagsHtml(profile) {
  const metaPills = [
    [i18nT("metaFanName"), profile?.fanName],
    [i18nT("metaMama"), profile?.mama],
    [i18nT("metaPapa"), profile?.papa]
  ];
  const tags = Array.isArray(profile?.tags) ? profile.tags : [];
  const items = [];
  for (const [label, rawVal] of metaPills) {
    const val = typeof rawVal === "string" ? rawVal.trim() : "";
    if (!val) continue;
    items.push(`
      <span class="member-fanname-pill">
        <span class="member-hashtag-label">${escapeHtml(label)}</span><span class="member-hashtag-value">${escapeHtml(val)}</span>
      </span>
    `);
  }
  for (const item of tags) {
    if (!item?.tag) continue;
    const rawTag = String(item.tag).trim();
    const hashtag = rawTag.startsWith("#") ? rawTag : `#${rawTag}`;
    const query = encodeURIComponent(hashtag.slice(1));
    const labelText = item.label ? i18nTag(item.label) : "";
    const label = labelText ? `<span class="member-hashtag-label">${escapeHtml(labelText)}</span>` : "";
    items.push(`
      <a class="member-hashtag-pill" href="https://x.com/hashtag/${query}" target="_blank" rel="noopener noreferrer">
        ${label}<span class="member-hashtag-value">${escapeHtml(hashtag)}</span>
      </a>
    `);
  }
  if (items.length === 0) return "";
  return `<div class="member-hashtag-list" aria-label="${escapeHtml(i18nT("metaAria"))}">${items.join("")}</div>`;
}

function applyMemberProfileDetails(slug, member, profile) {
  if (!memberSpotlightCard || memberSpotlightCard.dataset.member !== slug) return;
  const linksSlot = memberSpotlightCard.querySelector(".member-profile-links-slot");
  const tagsSlot = memberSpotlightCard.querySelector(".member-profile-tags-slot");
  if (linksSlot) linksSlot.innerHTML = renderSocialLinksHtml(slug, member, profile);
  if (tagsSlot) tagsSlot.innerHTML = renderMemberTagsHtml(profile);
}

function formatMemberEventDates(dates) {
  if (!dates || dates.length === 0) return "";
  if (dates.length === 1) return dates[0].replaceAll("-", ".");

  const toDayNum = str => {
    const [y, m, d] = str.split("-").map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 86400000);
  };
  const isConsecutive = dates.every((d, i) => i === 0 || toDayNum(d) - toDayNum(dates[i - 1]) === 1);
  const first = dates[0];
  const last = dates[dates.length - 1];
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);

  if (isConsecutive) {
    if (sameMonth) return `${first.replaceAll("-", ".")} – ${last.slice(8)}`;
    if (sameYear) return `${first.replaceAll("-", ".")} – ${last.slice(5).replaceAll("-", ".")}`;
    return `${first.replaceAll("-", ".")} – ${last.replaceAll("-", ".")}`;
  }
  if (dates.length === 2 && sameYear) {
    return `${first.replaceAll("-", ".")}・${last.slice(5).replaceAll("-", ".")}`;
  }
  const endPart = sameYear ? last.slice(5).replaceAll("-", ".") : last.replaceAll("-", ".");
  return `${first.replaceAll("-", ".")} – ${endPart}${i18nT("multiDaySuffix", { count: dates.length })}`;
}

function groupMemberEvents(events, todayStr) {
  const byTitle = new Map();
  for (const ev of events) {
    const chars = Array.isArray(ev.character) ? ev.character : (ev.character ? [ev.character] : []);
    let entry = byTitle.get(ev.event);
    if (!entry) {
      entry = {
        event: ev.event,
        url: ev.url || null,
        datesSet: new Set(),
        charsSet: new Set()
      };
      byTitle.set(ev.event, entry);
    }
    if (!entry.url && ev.url) entry.url = ev.url;
    entry.datesSet.add(ev.date);
    for (const c of chars) entry.charsSet.add(c);
  }

  return Array.from(byTitle.values()).map(entry => {
    const dates = Array.from(entry.datesSet).sort();
    const nextDate = dates.find(d => d >= todayStr) || null;
    const lastDate = dates[dates.length - 1];
    const chars = Array.from(entry.charsSet);
    return {
      event: entry.event,
      url: entry.url,
      character: chars.length > 1 ? chars : (chars[0] || ""),
      dates,
      date: nextDate || lastDate,
      nextDate,
      lastDate,
      dateLabel: formatMemberEventDates(dates),
      dateTooltip: dates.length > 1 ? dates.map(d => d.replaceAll("-", ".")).join(" / ") : ""
    };
  });
}

function renderMemberSpotlightContent(slug) {
  const member = fixedEvents[slug];
  if (!member) return;

  const today = getToday();
  today.setHours(0, 0, 0, 0);

  const colorVar = getMemberColorVar(slug);

  // 本體成員與旗下關聯衍生角色的紀念日倒數卡片
  const mainCards = getAnniversarySlots(member).map(slot => renderDateCardItemHtml(slot, today));
  const subCards = getSubCharactersForMember(slug).flatMap(sub =>
    getAnniversarySlots(sub)
      .filter(slot => slot.date)
      .map(slot => renderDateCardItemHtml(slot, today, sub.name))
  );
  const dateCardsHtml = [...mainCards, ...subCards].join("");

  // Find all special events for this member and merge multi-day entries of the same event into one card
  const memberEvents = allSpecialEventsList.filter(ev => {
    if (Array.isArray(ev.character)) {
      return ev.character.includes(slug);
    }
    return ev.character === slug;
  });

  const todayStr = formatDateString(today);
  const groupedEvents = groupMemberEvents(memberEvents, todayStr);
  // 未到期活動放頭像與名字正下方（由近到遠、一行一個）；已結束活動放下方（由新到舊）
  const upcomingEvents = groupedEvents
    .filter(ev => ev.nextDate !== null)
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate));
  const pastEvents = groupedEvents
    .filter(ev => ev.nextDate === null)
    .sort((a, b) => b.lastDate.localeCompare(a.lastDate));

  const buildEventShareBtn = ev => {
    const evChars = Array.isArray(ev.character) ? ev.character : (ev.character ? [ev.character] : [slug]);
    return renderEventShareBtnHtml({
      type: "special",
      label: i18nT("typeSpecial"),
      character: evChars.length > 1 ? evChars : slug,
      members: evChars,
      name: evChars.map(c => fixedEvents[c]?.name || c).join(" / "),
      emoji: member.emoji,
      event: ev.event,
      dateStr: ev.date
    }, "is-mini");
  };

  const upcomingStripHtml = upcomingEvents.length > 0
    ? `
      <div class="member-upcoming-strip">
        <div class="upcoming-strip-heading">
          <span class="upcoming-strip-badge">${iconHtml("sparkles")}UPCOMING LIVE / EVENT</span>
          <span class="upcoming-strip-count">${escapeHtml(i18nT("memberUpcomingCount", { count: upcomingEvents.length }))}</span>
        </div>
        <div class="member-upcoming-list">
          ${upcomingEvents.map(ev => {
            const [y, m, d] = ev.nextDate.split("-").map(Number);
            const diffDays = Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            const badge = getCountdownBadge(diffDays);
            const titleAttr = ev.dateTooltip ? ` title="${ev.dateTooltip}"` : "";
            return `
              <article class="member-upcoming-card" data-member="${slug}">
                <div class="upcoming-card-top">
                  <time class="event-date-tag" datetime="${ev.nextDate}"${titleAttr}>${ev.dateLabel}</time>
                  <span class="upcoming-countdown-pill ${badge.className}">${badge.label}</span>
                </div>
                <h5 class="upcoming-card-title">${ev.event}</h5>
                <div class="upcoming-card-actions">
                  ${renderEventOfficialLinkHtml(ev.url)}
                  ${buildEventShareBtn(ev)}
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </div>
    `
    : "";

  const cachedProfile = memberProfilesCache?.[slug] || null;

  if (memberSpotlightCard) {
    memberSpotlightCard.style.setProperty("--member-color", colorVar);
    memberSpotlightCard.dataset.member = slug;
    const bannerHtml = member.youtube
      ? `<div class="member-hero-banner"><img src="images/banners/${slug}.webp" alt="" loading="lazy" width="1280" height="720" onerror="this.parentElement.remove()" /></div>`
      : "";
    memberSpotlightCard.innerHTML = `
      ${bannerHtml}
      <div class="member-hero-header">
        <div class="member-hero-photo">
          ${renderMemberAvatarHtml(slug, member.emoji)}
        </div>
        <div class="member-hero-title-box">
          <div class="member-hero-heading-row">
            <div>
              ${member.emoji ? `<span class="member-hero-oshi">${member.emoji}</span>` : ""}
              <h2 class="member-hero-name">${member.name}</h2>
              <div class="member-hero-sub">${slug}</div>
            </div>
            ${renderHeartButtonHtml(slug)}
          </div>
          <div class="member-profile-links-slot">${renderSocialLinksHtml(slug, member, cachedProfile)}</div>
          <div class="member-profile-tags-slot">${renderMemberTagsHtml(cachedProfile)}</div>
        </div>
      </div>
      ${upcomingStripHtml}
      <div class="member-countdown-grid">
        ${dateCardsHtml}
      </div>
    `;
  }

  if (!memberProfilesCache) {
    loadMemberProfiles().then(profiles => {
      applyMemberProfileDetails(slug, member, profiles[slug] || null);
    });
  }

  // 下方歷史活動區塊（若有未到期活動且無過去活動則隱藏空區塊）
  if (memberTimelineBlock) {
    memberTimelineBlock.classList.toggle("u-hidden", upcomingEvents.length > 0 && pastEvents.length === 0);
  }
  if (memberTimelineTitle) {
    memberTimelineTitle.textContent = upcomingEvents.length > 0 ? i18nT("memberTimelinePastTitle") : i18nT("memberTimelineTitle");
  }
  if (memberTimelineCount) {
    memberTimelineCount.textContent = i18nT("memberTimelineCount", { count: pastEvents.length });
  }

  if (memberEventsTimeline) {
    if (pastEvents.length === 0) {
      memberEventsTimeline.innerHTML = `
        <div class="timeline-empty">${escapeHtml(i18nT("memberTimelineEmpty"))}</div>
      `;
    } else {
      memberEventsTimeline.innerHTML = pastEvents.map(ev => {
        const titleAttr = ev.dateTooltip ? ` title="${ev.dateTooltip}"` : "";
        return `
        <div class="timeline-event-item is-past" data-member="${slug}">
          <time class="event-date-tag" datetime="${ev.dates[0]}"${titleAttr}>${ev.dateLabel}</time>
          <div class="event-title-text">${ev.event}</div>
          <div class="timeline-event-footer">
            <span class="event-status is-past">${escapeHtml(i18nT("memberEventPast"))}</span>
            <div class="card-actions-group">
              ${renderEventOfficialLinkHtml(ev.url, "is-mini")}
              ${buildEventShareBtn(ev)}
            </div>
          </div>
        </div>
      `;
      }).join("");
    }
  }
}

function goToMemberOrCalendar(character) {
  const targetSlug = getPrimaryMemberSlug(character);
  if (targetSlug) {
    openMemberSpotlight(targetSlug);
  } else {
    switchView("calendar");
  }
}

function showToast(msg) {
  let toast = document.getElementById("koyomi-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "koyomi-toast";
    toast.className = "koyomi-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

// Favorites in localStorage
function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem("holokoyomi_favorites")) || [];
  } catch (e) {
    return [];
  }
}

function isFavorite(slug) {
  return getFavorites().includes(slug);
}

function toggleFavorite(slug) {
  let favs = getFavorites();
  let nowActive = false;
  if (favs.includes(slug)) {
    favs = favs.filter(s => s !== slug);
    nowActive = false;
  } else {
    favs.push(slug);
    nowActive = true;
  }
  localStorage.setItem("holokoyomi_favorites", JSON.stringify(favs));
  return nowActive;
}

// Split emojis using Intl.Segmenter (handles up to 3 emojis and ZWJ sequences)
function splitEmojis(emojiStr) {
  if (!emojiStr) return ["💖"];
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });
    const segments = Array.from(segmenter.segment(emojiStr)).map(s => s.segment.trim()).filter(Boolean);
    return segments.length > 0 ? segments : ["💖"];
  }
  return [...emojiStr].filter(c => c.trim().length > 0);
}

// Disperse/Burst Member's Oshi Mark Emojis on Click
function burstMemberOshiMark(event, slug, emojiStr) {
  event.stopPropagation();
  const btn = event.currentTarget || event.target;
  const isNowFav = toggleFavorite(slug);

  document.querySelectorAll(`.heart-btn[data-member="${slug}"]`).forEach(heart => {
    heart.classList.toggle("is-active", isNowFav);
    heart.setAttribute("aria-pressed", String(isNowFav));
  });

  if (btn) {
    btn.style.transform = "scale(1.4) rotate(-8deg)";
    setTimeout(() => {
      if (btn) btn.style.transform = "";
    }, 250);
  }

  const emojis = splitEmojis(emojiStr);
  const rect = btn ? btn.getBoundingClientRect() : { left: event.clientX - 15, top: event.clientY - 15, width: 30, height: 30 };
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height / 2;

  const count = 22;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "oshi-burst-particle";
    p.textContent = emojis[i % emojis.length];

    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
    const distance = 70 + Math.random() * 150;
    const tx = Math.cos(angle) * distance;
    const ty = Math.sin(angle) * distance;
    const rot = -180 + Math.random() * 360;
    const scale = 0.85 + Math.random() * 0.7;
    const delay = Math.random() * 90;

    p.style.setProperty("--tx", `${tx.toFixed(1)}px`);
    p.style.setProperty("--ty", `${ty.toFixed(1)}px`);
    p.style.setProperty("--rot", `${rot.toFixed(0)}deg`);
    p.style.setProperty("--scale", scale.toFixed(2));
    p.style.left = `${originX}px`;
    p.style.top = `${originY}px`;
    p.style.animationDelay = `${delay.toFixed(0)}ms`;

    document.body.appendChild(p);
    setTimeout(() => {
      if (p.parentNode) p.parentNode.removeChild(p);
    }, 1100);
  }

  // 推し的事件一定出現在 UPCOMING：等彈跳動畫播完再重新整理，避免按鈕被提早換掉
  if (isPenlightActive()) syncLiveArenaColors();
  setTimeout(renderUpcomingSection, 300);
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/'/g, "\\'").replace(/"/g, "&quot;");
}

// Global exposure for inline onclick handlers & share-card.js bridge
window.switchView = switchView;
window.openMemberSpotlight = openMemberSpotlight;
window.goToMemberOrCalendar = goToMemberOrCalendar;
window.clearMemberFocus = clearMemberFocus;
window.showToast = showToast;
window.burstMemberOshiMark = burstMemberOshiMark;
window.fireStageConfetti = fireStageConfetti;

window.HoloKoyomi = {
  getToday,
  getFixedEvents: () => fixedEvents,
  getEntry,
  getPrimaryMemberSlug,
  getSubCharactersForMember,
  getAnniversarySlots,
  getNextOccurrence,
  getEventsForDate,
  getFeaturedEvents,
  buildUpcomingList,
  getAllSpecialEvents: () => allSpecialEventsList,
  getMemberAvatarUrl,
  formatDateString,
  formatDisplayDate,
  get weekdayNames() { return getWeekdayNames(); },
  getTypeLabel,
  showToast,
  isPenlightActive
};
