// ----------------------------------------------------
// ホロこよみ 動態分享圖卡產生器 (Pure Client-Side Canvas)
// 支援三種卡片：
//   1. today  : 今日日報卡 (1200×630)
//   2. member : 推し倒數卡 (1200×630 横長 / 1080×1350 縦長)
//   3. event  : 活動 / 演唱會預告卡 (1200×630)
// ----------------------------------------------------
(() => {
  const CANONICAL_BASE = "https://cjzopen.github.io/hololive-calendar/";

  let dialog = null;
  let canvas = null;
  let ctx = null;
  let titleEl = null;
  let kickerEl = null;
  let ratioGroup = null;
  let themeBtns = [];
  let ratioBtns = [];

  const FONT_JP = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
  const FONT_EN = '"Fredoka", "Zen Maru Gothic", sans-serif';
  const WEEKDAYS_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  const imageCache = new Map();
  let currentRequest = null; // { kind, slug?, event? }
  let currentTheme = "light"; // "light" | "penlight"
  let currentRatio = "landscape"; // "landscape" | "portrait"
  let renderToken = 0;
  let latestMeta = { filename: "holokoyomi-card.png", text: "", url: CANONICAL_BASE };

  const i18nT = (key, params) => (window.HoloI18n ? window.HoloI18n.t(key, params) : key);
  const i18nSlot = label => (window.HoloI18n ? window.HoloI18n.tSlotLabel(label) : label);
  const i18nWeekdayLong = idx => (window.HoloI18n ? window.HoloI18n.getWeekdayLong(idx) : "");

  function ensureShareDialog() {
    if (dialog) return;

    dialog = document.createElement("dialog");
    dialog.id = "share-dialog";
    dialog.className = "share-dialog";
    dialog.setAttribute("aria-labelledby", "share-dialog-title");
    dialog.innerHTML = `
      <div class="share-dialog-card">
        <div class="share-dialog-header">
          <div>
            <span class="detail-badge" id="share-dialog-kicker">SHARE CARD</span>
            <h3 id="share-dialog-title" class="share-dialog-title" data-i18n="shareDialogDefault">${i18nT("shareDialogDefault")}</h3>
          </div>
          <button type="button" id="share-dialog-close" class="dialog-close-btn" data-i18n-aria="dialogClose" aria-label="${i18nT("dialogClose")}">✕</button>
        </div>

        <div class="share-dialog-toolbar">
          <div class="share-segmented" role="group" data-i18n-aria="shareThemeAria" aria-label="${i18nT("shareThemeAria")}">
            <button type="button" class="share-seg-btn active" data-share-theme="light">
              <i class="icon" data-lucide="sun"></i><span data-i18n="shareThemeLight">${i18nT("shareThemeLight")}</span>
            </button>
            <button type="button" class="share-seg-btn" data-share-theme="penlight">
              <i class="icon" data-lucide="wand-sparkles"></i><span data-i18n="shareThemePenlight">${i18nT("shareThemePenlight")}</span>
            </button>
          </div>

          <div class="share-segmented u-hidden" id="share-ratio-group" role="group" data-i18n-aria="shareRatioAria" aria-label="${i18nT("shareRatioAria")}">
            <button type="button" class="share-seg-btn active" data-share-ratio="landscape" data-i18n="shareRatioLandscape">${i18nT("shareRatioLandscape")}</button>
            <button type="button" class="share-seg-btn" data-share-ratio="portrait" data-i18n="shareRatioPortrait">${i18nT("shareRatioPortrait")}</button>
          </div>
        </div>

        <div class="share-preview-stage" id="share-preview-stage">
          <canvas id="share-canvas" width="1200" height="630"></canvas>
        </div>

        <div class="share-dialog-actions">
          <button type="button" id="share-download-btn" class="share-action-btn is-primary">
            <i class="icon" data-lucide="download"></i><span data-i18n="shareDownload">${i18nT("shareDownload")}</span>
          </button>
          <button type="button" id="share-copy-btn" class="share-action-btn">
            <i class="icon" data-lucide="copy"></i><span data-i18n="shareCopy">${i18nT("shareCopy")}</span>
          </button>
          <button type="button" id="share-twitter-btn" class="share-action-btn is-twitter">
            <i class="icon is-solo" data-lucide="twitter"></i>
            <span data-i18n="shareTweet">${i18nT("shareTweet")}</span>
          </button>
          <button type="button" id="share-native-btn" class="share-action-btn u-hidden">
            <i class="icon" data-lucide="share-2"></i><span data-i18n="shareNative">${i18nT("shareNative")}</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(dialog);
    window.renderIcons?.(dialog);

    canvas = dialog.querySelector("#share-canvas");
    ctx = canvas.getContext("2d");
    titleEl = dialog.querySelector("#share-dialog-title");
    kickerEl = dialog.querySelector("#share-dialog-kicker");
    ratioGroup = dialog.querySelector("#share-ratio-group");
    themeBtns = Array.from(dialog.querySelectorAll("[data-share-theme]"));
    ratioBtns = Array.from(dialog.querySelectorAll("[data-share-ratio]"));

    const closeBtn = dialog.querySelector("#share-dialog-close");
    const downloadBtn = dialog.querySelector("#share-download-btn");
    const copyBtn = dialog.querySelector("#share-copy-btn");
    const twitterBtn = dialog.querySelector("#share-twitter-btn");
    const nativeBtn = dialog.querySelector("#share-native-btn");

    try {
      const testFile = new File([new Uint8Array([0])], "test.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [testFile] })) {
        nativeBtn?.classList.remove("u-hidden");
      }
    } catch {}

    closeBtn?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });

    themeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        currentTheme = btn.dataset.shareTheme === "penlight" ? "penlight" : "light";
        syncToolbarUi();
        renderActiveCard();
      });
    });

    ratioBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        currentRatio = btn.dataset.shareRatio === "portrait" ? "portrait" : "landscape";
        syncToolbarUi();
        renderActiveCard();
      });
    });

    downloadBtn?.addEventListener("click", async () => {
      const blob = await canvasToBlob();
      if (!blob) return;
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = latestMeta.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
      window.HoloKoyomi?.showToast(i18nT("toastSaved"));
    });

    copyBtn?.addEventListener("click", async () => {
      try {
        if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
          throw new Error("Clipboard image unsupported");
        }
        const blob = await canvasToBlob();
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        window.HoloKoyomi?.showToast(i18nT("toastCopied"));
      } catch {
        window.HoloKoyomi?.showToast(i18nT("toastCopyUnsupported"));
      }
    });

    twitterBtn?.addEventListener("click", () => {
      const intent = new URL("https://twitter.com/intent/tweet");
      intent.searchParams.set("text", latestMeta.text);
      intent.searchParams.set("url", latestMeta.url);
      window.open(intent.toString(), "_blank", "noopener,noreferrer");

      if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
        canvasToBlob().then(blob => {
          if (!blob) return;
          return navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        }).then(() => {
          window.HoloKoyomi?.showToast(i18nT("toastTweetCopied"));
        }).catch(() => {});
      }
    });

    nativeBtn?.addEventListener("click", async () => {
      try {
        const blob = await canvasToBlob();
        if (!blob) return;
        const file = new File([blob], latestMeta.filename, { type: "image/png" });
        await navigator.share({
          files: [file],
          title: i18nT("docTitle"),
          text: `${latestMeta.text}\n${latestMeta.url}`
        });
      } catch (err) {
        if (err?.name !== "AbortError") {
          window.HoloKoyomi?.showToast(i18nT("toastShareFailed"));
        }
      }
    });
  }

  // ----------------------------------------------------
  // Color Utilities
  // ----------------------------------------------------
  function parseHex(hex) {
    const clean = String(hex || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      return {
        r: parseInt(clean[0] + clean[0], 16),
        g: parseInt(clean[1] + clean[1], 16),
        b: parseInt(clean[2] + clean[2], 16)
      };
    }
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16)
      };
    }
    return { r: 255, g: 110, b: 157 };
  }

  function rgbToHex({ r, g, b }) {
    const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    return "#" + [r, g, b].map(v => clamp(v).toString(16).padStart(2, "0")).join("");
  }

  function mixHex(hexA, hexB, weightA = 0.5) {
    const a = parseHex(hexA);
    const b = parseHex(hexB);
    const w = Math.max(0, Math.min(1, weightA));
    return rgbToHex({
      r: a.r * w + b.r * (1 - w),
      g: a.g * w + b.g * (1 - w),
      b: a.b * w + b.b * (1 - w)
    });
  }

  function rgba(hex, alpha) {
    const { r, g, b } = parseHex(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function luminance(hex) {
    const { r, g, b } = parseHex(hex);
    const lin = v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  // Ensures readable pill fill for white text (darkens overly pale colors like #E0FFFF / #F5F5DC)
  function ensurePillColor(hex, isDarkTheme = false) {
    const lum = luminance(hex);
    if (lum > 0.55) {
      return mixHex(hex, isDarkTheme ? "#2B3566" : "#2D3142", 0.58);
    }
    if (lum < 0.06 && isDarkTheme) {
      return mixHex(hex, "#8A96D6", 0.65);
    }
    return hex;
  }

  function getMemberHex(slug) {
    if (!slug) return "#FF6E9D";
    const val = getComputedStyle(document.documentElement).getPropertyValue(`--${slug}-color`).trim();
    if (val && val.startsWith("#")) return val;
    return "#FF6E9D";
  }

  function getPalette(theme, accentHex = "#FF6E9D") {
    const isDark = theme === "penlight";
    const pillAccent = ensurePillColor(accentHex, isDark);
    if (isDark) {
      return {
        isDark: true,
        bg: "#0D1020",
        bgAlt: "#141933",
        card: "#1A203C",
        cardSoft: "#222A4D",
        ink: "#F5F7FF",
        text: "#D6DEF6",
        muted: "#919CC4",
        line: "#2E3862",
        main: "#FF6E9D",
        sub: "#31D8D4",
        cyan: "#42B9EF",
        yellow: "#FFD65B",
        accentRaw: accentHex,
        accentPill: pillAccent,
        accentText: luminance(accentHex) < 0.14 ? mixHex(accentHex, "#FFFFFF", 0.55) : mixHex(accentHex, "#FFFFFF", 0.78)
      };
    }
    return {
      isDark: false,
      bg: "#F5F1EA",
      bgAlt: "#FBF9F5",
      card: "#FFFFFF",
      cardSoft: "#F7F4EE",
      ink: "#2D3142",
      text: "#434656",
      muted: "#878683",
      line: "#E5DFD5",
      main: "#FF6E9D",
      sub: "#2AC7C3",
      cyan: "#42B9EF",
      yellow: "#FFC93C",
      accentRaw: accentHex,
      accentPill: pillAccent,
      accentText: luminance(accentHex) > 0.45 ? mixHex(accentHex, "#232738", 0.56) : mixHex(accentHex, "#232738", 0.78)
    };
  }

  // ----------------------------------------------------
  // Image & Font Loading
  // ----------------------------------------------------
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imageCache.has(src)) return imageCache.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, p);
    return p;
  }

  async function ensureFonts() {
    try {
      if (document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise(r => setTimeout(r, 1200))
        ]);
      }
    } catch {}
  }

  // ----------------------------------------------------
  // Canvas Drawing Primitives
  // ----------------------------------------------------
  function roundRectPath(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  }

  function fillRoundRect(x, y, w, h, r, fill, stroke = null, lineWidth = 2) {
    roundRectPath(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function drawCoverImage(img, x, y, w, h) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (imgRatio > boxRatio) {
      sw = img.naturalHeight * boxRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / boxRatio;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawCircleAvatar(img, fallbackEmoji, cx, cy, radius, ringColor, bgCardColor) {
    ctx.save();
    // Outer ring glow / border
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
    ctx.fillStyle = ringColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
    ctx.fillStyle = bgCardColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    grad.addColorStop(0, mixHex(ringColor, bgCardColor, 0.45));
    grad.addColorStop(1, bgCardColor);
    ctx.fillStyle = grad;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    if (img) {
      drawCoverImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
      ctx.font = `700 ${Math.round(radius * 0.9)}px ${FONT_JP}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(fallbackEmoji || "✨", cx, cy + 2);
    }
    ctx.restore();
  }

  function drawPill(text, x, y, bg, fg, fontSize = 20, padX = 18, padY = 8, fontFamily = FONT_JP) {
    ctx.save();
    ctx.font = `800 ${fontSize}px ${fontFamily}`;
    const metrics = ctx.measureText(text);
    const w = Math.ceil(metrics.width + padX * 2);
    const h = Math.ceil(fontSize + padY * 2);
    fillRoundRect(x, y, w, h, h / 2, bg);
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + padX, y + h / 2 + 1);
    ctx.restore();
    return { w, h };
  }

  // Smart CJK + English word/character line wrapper with ellipsis truncation
  function wrapLines(text, maxWidth, maxLines = 2) {
    const raw = String(text || "").trim();
    if (!raw) return [""];
    // Tokenize into English words (with trailing space) or individual CJK chars
    const tokens = raw.match(/[A-Za-z0-9_.'’"“”\-:/!?&]+\s*|./g) || [raw];
    const lines = [];
    let current = "";

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const candidate = current + tok;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current.trimEnd());
        current = tok.trimStart();
        if (lines.length === maxLines - 1) {
          const rest = current + tokens.slice(i + 1).join("");
          lines.push(ellipsize(rest.trim(), maxWidth));
          return lines;
        }
      }
    }
    if (current) lines.push(current.trimEnd());
    return lines.slice(0, maxLines);
  }

  function ellipsize(text, maxWidth) {
    const str = String(text || "");
    if (ctx.measureText(str).width <= maxWidth) return str;
    let out = str;
    while (out.length > 1 && ctx.measureText(out + "…").width > maxWidth) {
      out = out.slice(0, -1);
    }
    return out + "…";
  }

  // Common Backdrop: Dot grid + concert penlight beams (in dark mode) + odeholo corner triangles + brand watermark
  function drawStageBackdrop(W, H, pal, bannerImg = null, extraColors = []) {
    ctx.save();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    if (bannerImg) {
      ctx.save();
      ctx.globalAlpha = pal.isDark ? 0.34 : 0.22;
      drawCoverImage(bannerImg, 0, 0, W, H);
      ctx.restore();

      const scrim = ctx.createLinearGradient(0, 0, 0, H);
      if (pal.isDark) {
        scrim.addColorStop(0, rgba("#0D1020", 0.45));
        scrim.addColorStop(0.55, rgba("#0D1020", 0.78));
        scrim.addColorStop(1, rgba("#0D1020", 0.94));
      } else {
        scrim.addColorStop(0, rgba("#F5F1EA", 0.55));
        scrim.addColorStop(0.6, rgba("#F5F1EA", 0.84));
        scrim.addColorStop(1, rgba("#F5F1EA", 0.95));
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle polka dot texture
    ctx.fillStyle = pal.isDark ? "rgba(255,255,255,0.045)" : "rgba(45,49,66,0.045)";
    const step = 22;
    for (let y = 14; y < H; y += step) {
      for (let x = 14; x < W; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ambient glow & penlight beams
    const beamColors = extraColors.length > 0 ? extraColors : [pal.accentRaw, pal.sub, pal.main];
    if (pal.isDark) {
      beamColors.slice(0, 3).forEach((col, idx) => {
        const bx = W * (idx === 0 ? 0.18 : idx === 1 ? 0.82 : 0.5);
        const grad = ctx.createRadialGradient(bx, H * 1.05, 10, bx, H * 0.75, W * 0.52);
        grad.addColorStop(0, rgba(col, 0.34));
        grad.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      });

      // Top spotlight cones
      [0.18, 0.82].forEach((rx, idx) => {
        const col = beamColors[idx % beamColors.length];
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(W * rx - 28, 0);
        ctx.lineTo(W * rx + 28, 0);
        ctx.lineTo(W * (rx + (idx === 0 ? 0.18 : -0.18)) + 150, H);
        ctx.lineTo(W * (rx + (idx === 0 ? 0.18 : -0.18)) - 150, H);
        ctx.closePath();
        const cone = ctx.createLinearGradient(0, 0, 0, H);
        cone.addColorStop(0, rgba(col, 0.2));
        cone.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = cone;
        ctx.fill();
        ctx.restore();
      });
    } else {
      const topGlow = ctx.createRadialGradient(W * 0.82, 40, 20, W * 0.82, 40, W * 0.55);
      topGlow.addColorStop(0, rgba(pal.accentRaw, 0.2));
      topGlow.addColorStop(1, rgba(pal.accentRaw, 0));
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, H);
    }

    // Outer frame border + odeholo color stripe bar at bottom
    const stripeH = 10;
    const stripeColors = [pal.main, pal.sub, pal.accentRaw, pal.yellow, pal.cyan];
    const segW = 48;
    for (let x = 0, i = 0; x < W; x += segW, i++) {
      ctx.fillStyle = stripeColors[i % stripeColors.length];
      ctx.fillRect(x, H - stripeH, segW - 6, stripeH);
    }

    ctx.strokeStyle = pal.isDark ? rgba(pal.accentRaw, 0.55) : rgba(pal.accentPill, 0.35);
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.restore();
  }

  function drawBrandFooter(W, y, pal, rightText = "cjzopen.github.io/hololive-calendar") {
    ctx.save();
    ctx.font = `900 24px ${FONT_JP}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = pal.sub;
    ctx.fillText("ホロ", 54, y);
    const w1 = ctx.measureText("ホロ").width;
    ctx.fillStyle = pal.main;
    ctx.fillText("こよみ", 54 + w1, y);
    const w2 = ctx.measureText("こよみ").width;

    ctx.font = `600 17px ${FONT_EN}`;
    ctx.fillStyle = pal.muted;
    ctx.fillText("  hololive calendar (unofficial)", 54 + w1 + w2 + 4, y + 1);

    ctx.textAlign = "right";
    ctx.font = `600 17px ${FONT_EN}`;
    ctx.fillStyle = pal.muted;
    ctx.fillText(rightText, W - 54, y + 1);
    ctx.restore();
  }

  function getTypeMeta(type, customLabel, pal) {
    if (type === "birthday") {
      return { label: customLabel || i18nT("typeBirthday"), color: pal.main, icon: "🎂" };
    }
    if (type === "debut") {
      return { label: customLabel || i18nT("typeDebut"), color: pal.cyan, icon: "📣" };
    }
    return { label: customLabel || i18nT("typeSpecial"), color: pal.sub, icon: "✨" };
  }

  // ----------------------------------------------------
  // Card 1: 今日日報卡 (Today Digest Card, 1200×630)
  // ----------------------------------------------------
  async function drawTodayCard(theme) {
    const HK = window.HoloKoyomi;
    const W = 1200, H = 630;
    canvas.width = W;
    canvas.height = H;

    const today = HK.getToday();
    const y = today.getFullYear();
    const m = today.getMonth() + 1;
    const d = today.getDate();
    const wJp = HK.weekdayNames[today.getDay()];
    const wEn = WEEKDAYS_EN[today.getDay()];

    const todayEvents = HK.getEventsForDate(today);
    const isQuietToday = todayEvents.length === 0;
    const displayEvents = isQuietToday
      ? HK.buildUpcomingList().slice(0, 4)
      : todayEvents.slice(0, 4);

    const leadSlug = (() => {
      const first = displayEvents[0];
      if (!first) return null;
      return Array.isArray(first.character) ? first.character[0] : first.character;
    })();
    const pal = getPalette(theme, leadSlug ? getMemberHex(leadSlug) : "#FF6E9D");

    // Preload avatars
    const avatarSlugs = new Set();
    displayEvents.forEach(ev => {
      const chars = Array.isArray(ev.character) ? ev.character : (ev.members || [ev.character]);
      chars.filter(Boolean).slice(0, 3).forEach(s => avatarSlugs.add(s));
    });
    const avatarMap = new Map();
    await Promise.all([...avatarSlugs].map(async slug => {
      const url = HK.getMemberAvatarUrl(slug);
      avatarMap.set(slug, await loadImage(url));
    }));

    drawStageBackdrop(W, H, pal);

    // Header Left: Kicker + Title
    drawPill(isQuietToday ? "UPCOMING DIGEST" : "TODAY'S HOLOLIVE", 54, 44, pal.main, "#FFFFFF", 17, 16, 7, FONT_EN);

    const boxW = 248, boxH = 128, boxX = W - 54 - boxW, boxY = 42;
    const headerMaxW = boxX - 78;

    ctx.save();
    ctx.font = `900 44px ${FONT_JP}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = pal.ink;
    ctx.fillText(ellipsize(isQuietToday ? i18nT("cardUpcomingTitle") : i18nT("cardTodayTitle"), headerMaxW), 54, 92);

    ctx.font = `700 20px ${FONT_JP}`;
    ctx.fillStyle = pal.muted;
    const subSummary = isQuietToday
      ? i18nT("cardQuietSub", { m, d })
      : i18nT("cardTodaySub", { count: todayEvents.length });
    ctx.fillText(ellipsize(subSummary, headerMaxW), 54, 152);
    ctx.restore();

    // Header Right: Stamp Date Box
    fillRoundRect(boxX + 6, boxY + 6, boxW, boxH, 20, pal.sub);
    fillRoundRect(boxX, boxY, boxW, boxH, 20, pal.card, pal.sub, 3);
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = `600 18px ${FONT_EN}`;
    ctx.fillStyle = pal.muted;
    ctx.fillText(`${y} · ${wEn}`, boxX + boxW / 2, boxY + 30);
    ctx.font = `700 50px ${FONT_EN}`;
    ctx.fillStyle = pal.ink;
    ctx.fillText(`${m}.${String(d).padStart(2, "0")}`, boxX + boxW / 2, boxY + 76);
    ctx.font = `900 18px ${FONT_JP}`;
    ctx.fillStyle = pal.main;
    ctx.fillText(i18nWeekdayLong(today.getDay()) || `${wJp}曜日`, boxX + boxW / 2, boxY + 108);
    ctx.restore();

    // Event Grid Area (y: 198 .. 548)
    const gridX = 54, gridY = 198, gridW = W - 108, gridH = 346;
    if (displayEvents.length === 0) {
      fillRoundRect(gridX, gridY, gridW, gridH, 24, pal.card, pal.line, 2);
      ctx.font = `900 28px ${FONT_JP}`;
      ctx.fillStyle = pal.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(i18nT("cardEmptyMsg"), W / 2, gridY + gridH / 2);
    } else {
      const cols = displayEvents.length === 1 ? 1 : 2;
      const rows = displayEvents.length <= 2 ? 1 : 2;
      const gapX = 22, gapY = 20;
      const cardW = (gridW - gapX * (cols - 1)) / cols;
      const cardH = (gridH - gapY * (rows - 1)) / rows;

      displayEvents.forEach((ev, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = gridX + col * (cardW + gapX);
        const cy = gridY + row * (cardH + gapY);

        const chars = Array.isArray(ev.character)
          ? ev.character.filter(Boolean)
          : (ev.members?.filter(Boolean) || (ev.character ? [ev.character] : []));
        const primarySlug = chars[0] || "";
        const evColor = chars.length > 1 ? pal.main : (primarySlug ? getMemberHex(primarySlug) : pal.sub);
        const pillColor = ensurePillColor(evColor, pal.isDark);

        // Card shadow + body
        fillRoundRect(cx + 5, cy + 5, cardW, cardH, 22, rgba(evColor, pal.isDark ? 0.35 : 0.4));
        fillRoundRect(cx, cy, cardW, cardH, 22, pal.card, pal.isDark ? rgba(evColor, 0.72) : mixHex(evColor, "#FFFFFF", 0.7), 2.5);

        // Left color accent bar
        const avatarR = rows === 1 ? 56 : 44;
        const avatarCenterX = cx + 26 + avatarR;
        const avatarCenterY = cy + cardH / 2;

        if (chars.length > 1) {
          const stack = chars.slice(0, 2);
          const subR = Math.round(avatarR * 0.72);
          drawCircleAvatar(avatarMap.get(stack[1]), "✨", avatarCenterX + 16, avatarCenterY + 14, subR, getMemberHex(stack[1]), pal.card);
          drawCircleAvatar(avatarMap.get(stack[0]), "✨", avatarCenterX - 12, avatarCenterY - 10, subR, getMemberHex(stack[0]), pal.card);
        } else {
          const entry = HK.getEntry(primarySlug);
          drawCircleAvatar(avatarMap.get(primarySlug), ev.emoji || entry?.emoji || "✨", avatarCenterX, avatarCenterY, avatarR, evColor, pal.card);
        }

        const textX = avatarCenterX + avatarR + 22;
        const maxTextW = cx + cardW - textX - 20;
        const meta = getTypeMeta(ev.type, ev.label, pal);

        const pillY = rows === 1 ? cy + 32 : cy + 20;
        const typePill = drawPill(`${meta.icon} ${meta.label}`, textX, pillY, ensurePillColor(meta.color, pal.isDark), "#FFFFFF", rows === 1 ? 17 : 15, 13, 5);

        if (isQuietToday && ev.diffDays !== undefined) {
          const cdText = ev.diffDays === 0 ? "TODAY!" : ev.diffDays === 1 ? i18nT("countdownTomorrow") : i18nT("countdownDays", { days: ev.diffDays });
          drawPill(cdText, textX + typePill.w + 8, pillY, pillColor, "#FFFFFF", rows === 1 ? 17 : 15, 12, 5);
        }

        const isMulti = chars.length > 1;
        const titleStr = isMulti
          ? (ev.event || i18nT("typeSpecial"))
          : (Array.isArray(ev.name) ? ev.name.join("・") : (ev.name || HK.getEntry(primarySlug)?.name || ev.event || "hololive"));
        const subStr = isMulti
          ? chars.slice(0, 4).map(c => HK.getEntry(c)?.name || c).join("・") + (chars.length > 4 ? i18nT("cardEventOthers", { count: chars.length - 4 }) : "")
          : (ev.event || meta.label);

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = `900 ${rows === 1 ? 30 : 23}px ${FONT_JP}`;
        ctx.fillStyle = pal.ink;
        ctx.fillText(ellipsize(titleStr, maxTextW), textX, pillY + typePill.h + (rows === 1 ? 14 : 9));

        ctx.font = `700 ${rows === 1 ? 20 : 16}px ${FONT_JP}`;
        ctx.fillStyle = pal.text;
        const subLines = wrapLines(subStr, maxTextW, rows === 1 ? 2 : 1);
        subLines.forEach((line, li) => {
          ctx.fillText(line, textX, pillY + typePill.h + (rows === 1 ? 56 : 40) + li * 25);
        });
        ctx.restore();
      });
    }

    if (!isQuietToday && todayEvents.length > 4) {
      drawPill(i18nT("cardMoreEvents", { count: todayEvents.length - 4 }), W - 54 - 220, 558, pal.accentPill, "#FFFFFF", 16, 16, 6);
    }

    drawBrandFooter(W, 592, pal);

    // Build Twitter share text
    const lines = isQuietToday
      ? [i18nT("postUpcomingHeader", { y, m, d, w: wJp }), ...displayEvents.slice(0, 3).map(ev => i18nT("postItemDays", { event: ev.event, days: ev.diffDays }))]
      : [i18nT("postTodayHeader", { y, m, d, w: wJp }), ...todayEvents.slice(0, 3).map(ev => {
          const meta = getTypeMeta(ev.type, ev.label, pal);
          return `${meta.icon} ${ev.event || ev.name}`;
        })];
    if (!isQuietToday && todayEvents.length > 3) {
      lines.push(i18nT("postMoreCount", { count: todayEvents.length }));
    }
    lines.push("#ホロこよみ");

    latestMeta = {
      filename: `holokoyomi-today-${HK.formatDateString(today)}.png`,
      text: lines.join("\n"),
      url: CANONICAL_BASE
    };
  }

  // ----------------------------------------------------
  // Card 2: 推し倒數卡 (Oshi Countdown Card, 1200×630 or 1080×1350)
  // ----------------------------------------------------
  async function drawMemberCard(slug, theme, ratio) {
    const HK = window.HoloKoyomi;
    const fixedMap = HK.getFixedEvents();
    const member = fixedMap[slug];
    if (!member) return;

    const isPortrait = ratio === "portrait";
    const W = isPortrait ? 1080 : 1200;
    const H = isPortrait ? 1350 : 630;
    canvas.width = W;
    canvas.height = H;

    const rawColor = getMemberHex(slug);
    const pal = getPalette(theme, rawColor);
    const today = HK.getToday();
    today.setHours(0, 0, 0, 0);
    const todayStr = HK.formatDateString(today);

    const [avatarImg, bannerImg] = await Promise.all([
      loadImage(HK.getMemberAvatarUrl(slug)),
      member.youtube ? loadImage(`images/banners/${slug}.webp`) : Promise.resolve(null)
    ]);

    drawStageBackdrop(W, H, pal, bannerImg, [rawColor, pal.sub, pal.main]);

    // Compute milestone slots
    const slots = HK.getAnniversarySlots(member).filter(s => s.date).map(slot => {
      const occ = HK.getNextOccurrence(slot.date, today);
      let badge = occ.diffDays === 0 ? "TODAY! 🎉" : i18nT("countdownDays", { days: occ.diffDays });
      let subNote = i18nT("cardOshiNextAnniv");
      if (slot.label !== "誕生日" && slot.date.length >= 10) {
        const yearsNum = occ.targetDate.getFullYear() - Number(slot.date.slice(0, 4));
        const years = window.HoloI18n ? window.HoloI18n.formatOrdinal(yearsNum) : yearsNum;
        subNote = occ.diffDays === 0 ? i18nT("cardOshiYearsToday", { years }) : i18nT("cardOshiYearsUntil", { years });
      } else if (occ.diffDays === 0) {
        subNote = i18nT("cardOshiBirthdayToday");
      }
      return { ...slot, label: i18nSlot(slot.label), diffDays: occ.diffDays, badge, subNote };
    });

    // Find next upcoming special live (or most recent live)
    const memberLives = HK.getAllSpecialEvents()
      .filter(ev => Array.isArray(ev.character) ? ev.character.includes(slug) : ev.character === slug)
      .sort((a, b) => a.date.localeCompare(b.date));
    const upcomingLive = memberLives.find(ev => ev.date >= todayStr);
    const featuredLive = upcomingLive || memberLives[memberLives.length - 1] || null;

    if (!isPortrait) {
      // ---------- Landscape 1200×630 ----------
      // Left Hero Polaroid / Spotlight Column
      const avatarR = 112;
      const avatarCX = 195;
      const avatarCY = 278;

      drawPill("OSHI SCHEDULE CARD", 54, 44, pal.accentPill, "#FFFFFF", 17, 16, 7, FONT_EN);

      // Decorative halo ring behind avatar
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarCX, avatarCY, avatarR + 18, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(rawColor, pal.isDark ? 0.7 : 0.55);
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.restore();

      drawCircleAvatar(avatarImg, member.emoji || "✨", avatarCX, avatarCY, avatarR, rawColor, pal.card);

      if (member.emoji) {
        fillRoundRect(avatarCX + 56, avatarCY + 64, 64, 52, 26, pal.card, rawColor, 3);
        ctx.font = `700 28px ${FONT_JP}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(member.emoji, avatarCX + 88, avatarCY + 91);
      }

      // Member Name & countdown cards on the right
      const rightX = 358;
      const rightW = W - rightX - 54;

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = `900 52px ${FONT_JP}`;
      ctx.fillStyle = pal.ink;
      ctx.fillText(ellipsize(member.name, rightW), rightX, 92);

      ctx.font = `700 22px ${FONT_EN}`;
      ctx.fillStyle = pal.accentText;
      ctx.fillText(`@${slug.toUpperCase()}`, rightX, 156);
      ctx.restore();

      // Milestone Countdown Cards (2 columns)
      const cardY = 202;
      const gap = 20;
      const colW = slots.length > 1 ? (rightW - gap) / 2 : rightW;
      const cardH = 196;

      slots.slice(0, 2).forEach((slot, idx) => {
        const cx = rightX + idx * (colW + gap);
        fillRoundRect(cx + 5, cardY + 5, colW, cardH, 22, rgba(rawColor, pal.isDark ? 0.35 : 0.38));
        fillRoundRect(cx, cardY, colW, cardH, 22, pal.card, pal.isDark ? rgba(rawColor, 0.78) : mixHex(rawColor, "#FFFFFF", 0.65), 2.5);

        const icon = slot.type === "birthday" ? "🎂" : "📣";
        drawPill(`${icon} ${slot.label}`, cx + 22, cardY + 20, pal.accentPill, "#FFFFFF", 16, 14, 5);

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = `700 32px ${FONT_EN}`;
        ctx.fillStyle = pal.muted;
        ctx.fillText(slot.date.replaceAll("-", "."), cx + 24, cardY + 66);

        ctx.font = `900 17px ${FONT_JP}`;
        ctx.fillStyle = pal.text;
        ctx.fillText(slot.subNote, cx + 24, cardY + 112);

        ctx.font = `900 34px ${FONT_JP}`;
        ctx.fillStyle = pal.accentText;
        ctx.fillText(slot.badge, cx + 24, cardY + 138);
        ctx.restore();
      });

      // Live / Event Strip at bottom
      const stripY = 422, stripH = 118;
      fillRoundRect(rightX, stripY, rightW, stripH, 20, pal.card, pal.line, 2);
      if (featuredLive) {
        const isUpcoming = Boolean(upcomingLive);
        let liveBadge = isUpcoming ? "UPCOMING LIVE" : "LIVE ARCHIVE";
        if (isUpcoming) {
          const [ly, lm, ld] = featuredLive.date.split("-").map(Number);
          const diff = Math.round((new Date(ly, lm - 1, ld).getTime() - today.getTime()) / 86400000);
          liveBadge = diff === 0 ? i18nT("cardOshiLiveToday") : i18nT("cardOshiNextLive", { days: diff });
        }
        const lp = drawPill(`✨ ${liveBadge}`, rightX + 22, stripY + 18, isUpcoming ? pal.main : pal.sub, "#FFFFFF", 15, 13, 5, FONT_EN);
        ctx.save();
        ctx.font = `700 19px ${FONT_EN}`;
        ctx.fillStyle = pal.muted;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(featuredLive.date.replaceAll("-", "."), rightX + 32 + lp.w, stripY + 18 + lp.h / 2 + 1);

        ctx.font = `900 23px ${FONT_JP}`;
        ctx.fillStyle = pal.ink;
        ctx.textBaseline = "top";
        ctx.fillText(ellipsize(featuredLive.event, rightW - 44), rightX + 22, stripY + 62);
        ctx.restore();
      } else {
        drawPill("✨ OSHI PROFILE", rightX + 22, stripY + 20, pal.sub, "#FFFFFF", 15, 13, 5, FONT_EN);
        ctx.save();
        ctx.font = `800 22px ${FONT_JP}`;
        ctx.fillStyle = pal.text;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(i18nT("cardOshiFooter", { name: member.name }), rightX + 22, stripY + 64);
        ctx.restore();
      }

      drawBrandFooter(W, 592, pal, `cjzopen.github.io/hololive-calendar/?member=${slug}`);
    } else {
      // ---------- Portrait 1080×1350 (Story Card) ----------
      // Top Banner Window Card
      if (bannerImg) {
        ctx.save();
        roundRectPath(54, 54, W - 108, 300, 28);
        ctx.clip();
        drawCoverImage(bannerImg, 54, 54, W - 108, 300);
        const g = ctx.createLinearGradient(0, 54, 0, 354);
        g.addColorStop(0, "rgba(0,0,0,0.12)");
        g.addColorStop(1, rgba(pal.bg, 0.88));
        ctx.fillStyle = g;
        ctx.fillRect(54, 54, W - 108, 300);
        ctx.restore();
      } else {
        fillRoundRect(54, 54, W - 108, 260, 28, rgba(rawColor, 0.25), rawColor, 2.5);
      }

      drawPill("OSHI SCHEDULE CARD", 82, 80, pal.accentPill, "#FFFFFF", 20, 20, 8, FONT_EN);

      const avatarCY = bannerImg ? 345 : 305;
      const avatarR = 128;
      drawCircleAvatar(avatarImg, member.emoji || "✨", W / 2, avatarCY, avatarR, rawColor, pal.card);

      if (member.emoji) {
        fillRoundRect(W / 2 + 64, avatarCY + 72, 76, 58, 29, pal.card, rawColor, 3);
        ctx.font = `700 32px ${FONT_JP}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(member.emoji, W / 2 + 102, avatarCY + 102);
      }

      // Centered Name
      const nameY = avatarCY + avatarR + 30;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = `900 58px ${FONT_JP}`;
      ctx.fillStyle = pal.ink;
      ctx.fillText(ellipsize(member.name, W - 120), W / 2, nameY);

      ctx.font = `700 26px ${FONT_EN}`;
      ctx.fillStyle = pal.accentText;
      ctx.fillText(`@${slug.toUpperCase()}`, W / 2, nameY + 72);
      ctx.restore();

      // Stacked Countdown Cards
      let curY = nameY + 132;
      const cardW = W - 120;
      const cardH = 190;
      slots.slice(0, 2).forEach(slot => {
        fillRoundRect(60 + 6, curY + 6, cardW, cardH, 26, rgba(rawColor, pal.isDark ? 0.36 : 0.4));
        fillRoundRect(60, curY, cardW, cardH, 26, pal.card, pal.isDark ? rgba(rawColor, 0.8) : mixHex(rawColor, "#FFFFFF", 0.65), 3);

        const icon = slot.type === "birthday" ? "🎂" : "📣";
        drawPill(`${icon} ${slot.label}`, 92, curY + 26, pal.accentPill, "#FFFFFF", 20, 18, 7);

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = `700 42px ${FONT_EN}`;
        ctx.fillStyle = pal.ink;
        ctx.fillText(slot.date.replaceAll("-", "."), 94, curY + 96);

        ctx.textAlign = "right";
        ctx.font = `800 22px ${FONT_JP}`;
        ctx.fillStyle = pal.muted;
        ctx.fillText(slot.subNote, W - 94, curY + 42);

        ctx.font = `900 48px ${FONT_JP}`;
        ctx.fillStyle = pal.accentText;
        ctx.fillText(slot.badge, W - 94, curY + 88);
        ctx.restore();

        curY += cardH + 26;
      });

      // Featured Live Box
      if (featuredLive && curY + 150 < H - 90) {
        const boxH = 156;
        fillRoundRect(60, curY, cardW, boxH, 24, pal.card, pal.line, 2.5);
        const isUpcoming = Boolean(upcomingLive);
        let liveBadge = isUpcoming ? "NEXT LIVE" : "LIVE ARCHIVE";
        if (isUpcoming) {
          const [ly, lm, ld] = featuredLive.date.split("-").map(Number);
          const diff = Math.round((new Date(ly, lm - 1, ld).getTime() - today.getTime()) / 86400000);
          liveBadge = diff === 0 ? i18nT("cardOshiLiveToday") : i18nT("cardOshiNextLive", { days: diff });
        }
        const lp = drawPill(`✨ ${liveBadge}`, 92, curY + 22, isUpcoming ? pal.main : pal.sub, "#FFFFFF", 18, 16, 6, FONT_EN);
        ctx.save();
        ctx.font = `700 22px ${FONT_EN}`;
        ctx.fillStyle = pal.muted;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(featuredLive.date.replaceAll("-", "."), 104 + lp.w, curY + 22 + lp.h / 2 + 1);

        ctx.font = `900 26px ${FONT_JP}`;
        ctx.fillStyle = pal.ink;
        ctx.textBaseline = "top";
        const lines = wrapLines(featuredLive.event, cardW - 64, 2);
        lines.forEach((l, li) => ctx.fillText(l, 92, curY + 76 + li * 34));
        ctx.restore();
      }

      drawBrandFooter(W, H - 46, pal, `?member=${slug}`);
    }

    const shareUrl = `${CANONICAL_BASE}?member=${encodeURIComponent(slug)}`;
    const textLines = [
      i18nT("postOshiHeader", { emoji: member.emoji || "✨", name: member.name }),
      ...slots.map(s => `${s.type === "birthday" ? "🎂" : "📣"} ${s.label}（${s.date}）：${s.badge}`)
    ];
    if (upcomingLive) {
      textLines.push(`✨ ${upcomingLive.event}（${upcomingLive.date.replaceAll("-", "/")}）`);
    }
    textLines.push(`#ホロこよみ #${member.name.replace(/\s+/g, "")}`);

    latestMeta = {
      filename: `holokoyomi-${slug}-${ratio}.png`,
      text: textLines.join("\n"),
      url: shareUrl
    };
  }

  // ----------------------------------------------------
  // Card 3: 活動 / 演唱會預告卡 (Event / Live Card, 1200×630)
  // ----------------------------------------------------
  async function drawEventCard(ev, theme) {
    const HK = window.HoloKoyomi;
    const fixedMap = HK.getFixedEvents();
    const W = 1200, H = 630;
    canvas.width = W;
    canvas.height = H;

    const chars = (() => {
      if (Array.isArray(ev.members) && ev.members.length > 0) return ev.members.filter(Boolean);
      if (Array.isArray(ev.character)) return ev.character.filter(Boolean);
      if (ev.character) return [ev.character];
      return [];
    })();

    const isSingle = chars.length === 1;
    const primarySlug = chars[0] || "";
    const primaryEntry = HK.getEntry(primarySlug);
    const accentHex = isSingle ? getMemberHex(primarySlug) : "#FF6E9D";
    const pal = getPalette(theme, accentHex);

    const today = HK.getToday();
    today.setHours(0, 0, 0, 0);
    const [ey, em, ed] = (ev.dateStr || HK.formatDateString(today)).split("-").map(Number);
    const evDate = new Date(ey, em - 1, ed);
    const diffDays = Math.round((evDate.getTime() - today.getTime()) / 86400000);
    const wJp = HK.weekdayNames[evDate.getDay()];
    const wEn = WEEKDAYS_EN[evDate.getDay()];

    let countdownLabel = i18nT("countdownDays", { days: diffDays });
    let countdownBg = pal.accentPill;
    if (diffDays === 0) {
      countdownLabel = "TODAY! 🎉";
      countdownBg = "#FF4757";
    } else if (diffDays === 1) {
      countdownLabel = i18nT("cardEventTomorrow");
      countdownBg = "#FF8C00";
    } else if (diffDays < 0) {
      countdownLabel = "ARCHIVE";
      countdownBg = pal.muted;
    }

    const shownSlugs = chars.slice(0, 7);
    const [bannerImg, ...avatarImgs] = await Promise.all([
      isSingle && primaryEntry?.youtube ? loadImage(`images/banners/${primarySlug}.webp`) : Promise.resolve(null),
      ...shownSlugs.map(s => loadImage(HK.getMemberAvatarUrl(s)))
    ]);

    const beamColors = chars.length > 1
      ? chars.slice(0, 3).map(getMemberHex)
      : [accentHex, pal.sub, pal.main];
    drawStageBackdrop(W, H, pal, bannerImg, beamColors);

    // Ticket Card Container
    const cardX = 54, cardY = 48, cardW = W - 108, cardH = 504;
    fillRoundRect(cardX + 7, cardY + 7, cardW, cardH, 28, rgba(accentHex, pal.isDark ? 0.36 : 0.35));
    fillRoundRect(cardX, cardY, cardW, cardH, 28, rgba(pal.card, bannerImg ? (pal.isDark ? 0.88 : 0.92) : 0.97), pal.isDark ? rgba(accentHex, 0.8) : mixHex(accentHex, "#FFFFFF", 0.6), 3);

    const meta = getTypeMeta(ev.type, ev.label, pal);
    const typePill = drawPill(`${meta.icon} ${meta.label}`, cardX + 42, cardY + 36, ensurePillColor(meta.color, pal.isDark), "#FFFFFF", 19, 18, 8);
    drawPill(countdownLabel, cardX + 42 + typePill.w + 12, cardY + 36, countdownBg, "#FFFFFF", 19, 18, 8);

    // Top-right Date Ribbon inside ticket
    ctx.save();
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.font = `700 34px ${FONT_EN}`;
    ctx.fillStyle = pal.ink;
    ctx.fillText(`${ey}.${String(em).padStart(2, "0")}.${String(ed).padStart(2, "0")}`, cardX + cardW - 42, cardY + 34);
    ctx.font = `800 17px ${FONT_JP}`;
    ctx.fillStyle = pal.main;
    const wdStr = i18nWeekdayLong(evDate.getDay());
    ctx.fillText(window.HoloI18n?.getLang() === "en" ? wdStr : `${wdStr} (${wEn})`, cardX + cardW - 42, cardY + 74);
    ctx.restore();

    if (isSingle) {
      // Single-member Hero Layout: Left large avatar + Right huge event title
      const avatarR = 104;
      const ax = cardX + 162;
      const ay = cardY + 290;
      drawCircleAvatar(avatarImgs[0], ev.emoji || primaryEntry?.emoji || "✨", ax, ay, avatarR, accentHex, pal.card);

      const tx = cardX + 308;
      const maxW = cardW - 350;
      const memberName = primaryEntry?.name || ev.name || primarySlug;
      const emoji = primaryEntry?.emoji || ev.emoji || "";

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = `800 24px ${FONT_JP}`;
      ctx.fillStyle = pal.accentText;
      ctx.fillText(`${emoji ? emoji + " " : ""}${memberName}`, tx, cardY + 154);

      const titleText = ev.event || `${memberName} ${meta.label}`;
      const titleFontSize = titleText.length > 30 ? 36 : titleText.length > 18 ? 42 : 48;
      ctx.font = `900 ${titleFontSize}px ${FONT_JP}`;
      ctx.fillStyle = pal.ink;
      const lines = wrapLines(titleText, maxW, 3);
      lines.forEach((line, idx) => {
        ctx.fillText(line, tx, cardY + 198 + idx * (titleFontSize + 14));
      });
      ctx.restore();
    } else {
      // Multi-member OR Hololive-wide Stage Layout
      const contentX = cardX + 44;
      const maxW = cardW - 88;
      const titleText = ev.event || "hololive SPECIAL EVENT";
      const titleFontSize = titleText.length > 34 ? 36 : titleText.length > 22 ? 42 : 48;

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = `900 ${titleFontSize}px ${FONT_JP}`;
      ctx.fillStyle = pal.ink;
      const titleLines = wrapLines(titleText, maxW, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, contentX, cardY + 124 + idx * (titleFontSize + 14));
      });
      ctx.restore();

      const lineupY = cardY + 332;
      if (shownSlugs.length > 0) {
        const avatarR = shownSlugs.length <= 4 ? 54 : 46;
        const stepX = shownSlugs.length <= 4 ? 132 : 108;
        shownSlugs.forEach((s, idx) => {
          const cx = contentX + avatarR + idx * stepX;
          drawCircleAvatar(avatarImgs[idx], HK.getEntry(s)?.emoji || "✨", cx, lineupY, avatarR, getMemberHex(s), pal.card);
        });

        if (chars.length > shownSlugs.length) {
          const moreX = contentX + avatarR + shownSlugs.length * stepX;
          fillRoundRect(moreX - 38, lineupY - 26, 86, 52, 26, pal.accentPill);
          ctx.save();
          ctx.font = `700 22px ${FONT_EN}`;
          ctx.fillStyle = "#FFFFFF";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`+${chars.length - shownSlugs.length}`, moreX + 5, lineupY + 1);
          ctx.restore();
        }

        const namesText = chars.slice(0, 6).map(s => HK.getEntry(s)?.name || s).join(" / ")
          + (chars.length > 6 ? i18nT("cardEventOthers", { count: chars.length - 6 }) : "");
        ctx.save();
        ctx.font = `700 20px ${FONT_JP}`;
        ctx.fillStyle = pal.text;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(ellipsize(namesText, maxW), contentX, lineupY + avatarR + 22);
        ctx.restore();
      } else {
        // Hololive-wide event (e.g. hololive fes.)
        drawPill("✨ hololive production SPECIAL EVENT", contentX, lineupY + 18, pal.sub, "#FFFFFF", 22, 24, 12);
      }
    }

    const primaryForLink = HK.getPrimaryMemberSlug(primarySlug);
    const shareQuery = isSingle && ev.type !== "special" && primaryForLink
      ? `?member=${encodeURIComponent(primaryForLink)}`
      : `?view=calendar&date=${encodeURIComponent(ev.dateStr)}`;
    drawBrandFooter(W, 592, pal, `cjzopen.github.io/hololive-calendar/${shareQuery}`);

    const shareUrl = `${CANONICAL_BASE}${shareQuery}`;
    const cdShare = diffDays === 0 ? i18nT("stageToday") : diffDays === 1 ? i18nT("countdownTomorrow") : diffDays > 1 ? i18nT("countdownDays", { days: diffDays }) : i18nT("cardEventArchive");
    const titleForPost = ev.event || `${ev.name} ${meta.label}`;
    latestMeta = {
      filename: `holokoyomi-event-${ev.dateStr}.png`,
      text: `${meta.icon} ${titleForPost}\n📅 ${ey}/${em}/${ed}（${wJp}）· ${cdShare}\n#ホロこよみ`,
      url: shareUrl
    };
  }

  // ----------------------------------------------------
  // Render Dispatcher & Modal Lifecycle
  // ----------------------------------------------------
  async function renderActiveCard() {
    if (!currentRequest) return;
    const myToken = ++renderToken;
    await ensureFonts();
    if (myToken !== renderToken) return;

    if (currentRequest.kind === "today") {
      await drawTodayCard(currentTheme);
    } else if (currentRequest.kind === "member") {
      await drawMemberCard(currentRequest.slug, currentTheme, currentRatio);
    } else if (currentRequest.kind === "event") {
      await drawEventCard(currentRequest.event, currentTheme);
    }
  }

  function syncToolbarUi() {
    themeBtns.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.shareTheme === currentTheme);
    });
    ratioBtns.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.shareRatio === currentRatio);
    });
    if (ratioGroup) {
      ratioGroup.classList.toggle("u-hidden", currentRequest?.kind !== "member");
    }
  }

  function openShareModal(request) {
    if (!request || !window.HoloKoyomi) return;
    ensureShareDialog();
    currentRequest = request;
    currentTheme = window.HoloKoyomi.isPenlightActive() ? "penlight" : "light";
    if (request.kind !== "member") {
      currentRatio = "landscape";
    }

    if (kickerEl && titleEl) {
      if (request.kind === "today") {
        kickerEl.textContent = "TODAY DIGEST";
        titleEl.textContent = i18nT("shareDialogToday");
      } else if (request.kind === "member") {
        const name = window.HoloKoyomi.getFixedEvents()[request.slug]?.name || request.slug;
        kickerEl.textContent = "OSHI CARD";
        titleEl.textContent = i18nT("shareDialogOshi", { name });
      } else {
        kickerEl.textContent = "EVENT CARD";
        titleEl.textContent = i18nT("shareDialogEvent");
      }
    }

    syncToolbarUi();
    if (!dialog.open) {
      dialog.showModal();
    }
    renderActiveCard();
  }

  function canvasToBlob() {
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  }

  window.openShareModal = openShareModal;
})();
