(() => {
  // ===== 農場設定：之後只要改這裡 =====
  // LINE 官方帳號 ID（含 @），例如 "@liangyou"。留空時按鈕會改成複製訂購訊息。
  const LINE_ID = "@606scepg";

  // 主打蔬果商品。months 是可出貨的月份；除水蜜桃外，產期與規格皆為暫定，請農場確認。
  // unit 是計量單位（顆或斤）；image 留空會顯示佔位框，拿到實拍照後填入 assets/ 裡的檔名。
  const PRODUCTS = [
    {
      id: "plum", name: "李子", months: [6, 7], seasonText: "6–7 月",
      desc: "高山李子果皮深紅、果肉多汁，酸甜分明。初夏最早上市的一批。",
      sizes: [3, 5], unit: "斤", image: "", imageAlt: "", placeholder: "李子特寫照片（待提供）",
      color: "#8a3456", soft: "#efdbe3",
    },
    {
      id: "peach", name: "水蜜桃", months: [7, 8], seasonText: "7–8 月",
      desc: "陳宏福專精的梨山水蜜桃，香甜多汁、品質穩定。全程套袋，7–8 月採收。",
      sizes: [6, 8], unit: "顆", image: "assets/peach-detail.jpg", imageAlt: "白桃果皮帶著紅暈，切開後露出淡色果肉", placeholder: "",
      color: "#e08f86", soft: "#f6e0d8",
    },
    {
      id: "cabbage", name: "高麗菜", months: [6, 7, 8, 9, 10, 11, 12], seasonText: "6–12 月",
      desc: "夏天平地種不好的高麗菜，在梨山涼爽的氣候裡長得緊實，葉片脆甜。一年採收兩到三批。",
      sizes: [2, 4], unit: "顆", image: "", imageAlt: "", placeholder: "高麗菜照片（待提供）",
      color: "#6b8a4a", soft: "#e2ebd5",
    },
    {
      id: "pear", name: "甘露梨・雪梨", months: [10, 11, 12], seasonText: "10–12 月",
      desc: "甘露梨和雪梨兩個品種，果肉細緻、水分多，咬下去清脆。",
      sizes: [8, 12], unit: "顆", image: "", imageAlt: "", placeholder: "甘露梨、雪梨特寫照片（待提供）",
      color: "#b39a3e", soft: "#efe8cc",
    },
    {
      id: "apple", name: "蜜蘋果", months: [10, 11, 12], seasonText: "10–12 月",
      desc: "高山日照足、夜裡冷，蜜蘋果脆口、香氣濃，熟透的果心會出現蜜。",
      sizes: [9, 12], unit: "顆", image: "", imageAlt: "", placeholder: "蜜蘋果特寫照片（待提供）",
      color: "#b5362f", soft: "#f3d8d2",
    },
    {
      id: "persimmon", name: "甜柿", months: [10, 11, 12], seasonText: "10–12 月",
      desc: "脆甜的甜柿，削了皮就能吃。入秋後山上溫差大，甜度慢慢堆起來。",
      sizes: [8, 12], unit: "顆", image: "", imageAlt: "", placeholder: "甜柿特寫照片（待提供）",
      color: "#cf6a2c", soft: "#f4dcc6",
    },
  ];
  const MAX_BOXES = 99;
  const STORAGE_KEY = "liangyou-orchard-order";

  // ===== 以下為程式 =====
  const root = document.getElementById("liangyou-orchard");
  const $ = (sel) => root.querySelector(sel);
  const choices = $("[data-choices]");
  const stepButtons = Array.from(root.querySelectorAll("[data-step]"));
  const boxCountLabel = $(".lyo-box-count");
  const totalLabel = $(".lyo-total");
  const lineLink = $("[data-line]");
  const lineLabel = $("[data-line-label]");
  const lineMessage = $("[data-line-message]");
  const linePlains = Array.from(root.querySelectorAll("[data-line-plain]"));

  // 子分頁（story.html）沒有訂購區：只設定 LINE 連結和手機選單。
  if (!choices) {
    for (const link of linePlains) link.href = LINE_ID ? "https://line.me/R/ti/p/" + encodeURIComponent(LINE_ID) : "index.html#lyo-order";
    setupMenu();
    return;
  }

  // 測試用：網址加上 ?month=7 可模擬七月。
  const monthParam = Number(new URLSearchParams(location.search).get("month"));
  const month = monthParam >= 1 && monthParam <= 12 ? monthParam : new Date().getMonth() + 1;

  const monthsUntil = (p) => Math.min(...p.months.map((m) => (m - month + 12) % 12));
  const isInSeason = (p) => p.months.includes(month);
  // 當季的排前面，其餘依「離產季還有幾個月」排序。
  const ordered = [...PRODUCTS].sort((a, b) => monthsUntil(a) - monthsUntil(b));

  let featured = ordered[0];
  let inSeason = isInSeason(featured);
  let boxSize = featured.sizes[0];
  let boxes = 1;

  // ---- 水果線條圖示（24×24，細線，顏色跟著文字或商品色） ----
  const ICON_PATHS = {
    apple: "M12 7.5c-1.6-1.2-4.6-1.3-6 .8-1.6 2.4-.8 6.6 1.2 9.2 1.3 1.7 2.6 2.4 4.8 1.4 2.2 1 3.5.3 4.8-1.4 2-2.6 2.8-6.8 1.2-9.2-1.4-2.1-4.4-2-6-.8ZM12 7.5c0-1.6.4-3 1.4-4M12.6 5.2c1.2-1.4 2.9-1.6 4-1.1-.6 1.3-2.2 2-4 1.1Z",
    pear: "M12 6c-1.3 0-2.2 1-2.3 2.6-.1 1.7-.7 2.6-1.8 3.9C6.6 14 6.4 16.6 8 18.4c1.8 2 6.2 2 8 0 1.6-1.8 1.4-4.4.1-5.9-1.1-1.3-1.7-2.2-1.8-3.9C14.2 7 13.3 6 12 6ZM12 6c.1-1.3.6-2.3 1.4-3M12.9 4.4c1-.9 2.4-1 3.3-.5-.6 1-1.9 1.4-3.3.5Z",
    persimmon: "M4.5 13.2c0-3.3 3.4-5.4 7.5-5.4s7.5 2.1 7.5 5.4-3.4 6.3-7.5 6.3-7.5-3-7.5-6.3ZM12 8.6 9 6.8l.8 2.6M12 8.6l3-1.8-.8 2.6M12 8.6V5.6M9.4 9.1l-3 .3M14.6 9.1l3 .3",
    plum: "M12 8c3.6 0 6 2.6 6 5.8S15.6 20 12 20s-6-2.9-6-6.2S8.4 8 12 8ZM12 8.4c-1.2 2.4-1.2 6.6 0 11.2M12 8c0-1.5.3-2.7 1-3.6",
    peach: "M12 8.2c-1.8-1.4-6.5-.9-7 3.6-.5 4.4 2.6 8 7 8s7.5-3.6 7-8c-.5-4.5-5.2-5-7-3.6ZM12 8.2c-1.6 2.8-1.6 7.3.3 11.6M12 8.2c.8-2 2.8-3.4 5.2-3.2-.7 2.1-2.8 3.4-5.2 3.2Z",
    cabbage: "M12 4.5c4.4 0 7.5 3.2 7.5 7.5s-3.1 7.5-7.5 7.5-7.5-3.2-7.5-7.5S7.6 4.5 12 4.5ZM12 19.5c-2.8-2-3.8-5.2-3-8.6M12 19.5c2.8-2 3.8-5.2 3-8.6M12 19.5v-10M7 8.2c2.4.4 4 1.6 5 3.3 1-1.7 2.6-2.9 5-3.3",
  };
  function icon(id) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "lyo-icon");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ICON_PATHS[id]);
    svg.append(path);
    return svg;
  }

  // ---- 產季表 ----
  function drawCalendar() {
    const grid = $("[data-calendar]");
    const cells = [document.createElement("span")];
    for (let m = 1; m <= 12; m++) {
      const head = document.createElement("span");
      head.className = "lyo-cal-month";
      head.textContent = m;
      if (m === month) {
        head.dataset.now = "";
        const tag = document.createElement("small");
        tag.textContent = "現在";
        head.prepend(tag);
      }
      cells.push(head);
    }
    for (const p of PRODUCTS) {
      const name = document.createElement("span");
      name.className = "lyo-cal-name";
      name.textContent = p.name;
      name.style.setProperty("--cell", p.color);
      name.prepend(icon(p.id));
      cells.push(name);
      for (let m = 1; m <= 12; m++) {
        const cell = document.createElement("span");
        cell.className = "lyo-cal-cell";
        cell.style.setProperty("--cell", p.color);
        if (p.months.includes(m)) cell.dataset.on = "";
        if (m === month && p.months.includes(m)) cell.dataset.now = "";
        cells.push(cell);
      }
    }
    // 現在這個月：整欄淡色底，從月份一路貫穿到最後一列
    // 每格都給固定位置，底色欄才不會擠掉其他格子
    cells.forEach((cell, i) => {
      cell.style.gridRow = String(Math.floor(i / 13) + 1);
      cell.style.gridColumn = String((i % 13) + 1);
    });
    const band = document.createElement("span");
    band.className = "lyo-cal-band";
    band.style.gridColumn = String(month + 1);
    band.style.gridRow = "1 / " + (PRODUCTS.length + 2);
    band.setAttribute("aria-hidden", "true");
    cells.push(band);
    grid.replaceChildren(...cells);
    grid.setAttribute("role", "img");
    grid.setAttribute("aria-label", PRODUCTS.map((p) => p.name + " " + p.seasonText).join("，") + "。現在是 " + month + " 月。");
  }

  // ---- 主角商品 ----
  function drawProduct() {
    root.style.setProperty("--fruit", featured.color);
    root.style.setProperty("--fruit-soft", featured.soft);
    const nameEl = $("[data-product-name]");
    nameEl.textContent = featured.name;
    nameEl.toggleAttribute("data-long", featured.name.length > 6);
    $("[data-product-desc]").textContent = featured.desc;
    $("[data-product-status]").textContent = inSeason
      ? "現在正熟　" + featured.seasonText
      : featured.seasonText + "上市，現在可先預訂";

    const visual = $("[data-product-visual]");
    if (featured.image) {
      const img = document.createElement("img");
      img.src = featured.image;
      img.alt = featured.imageAlt;
      img.width = 1120;
      img.height = 840;
      img.decoding = "async";
      visual.replaceChildren(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "lyo-ph";
      ph.dataset.ph = featured.placeholder;
      visual.replaceChildren(ph);
    }

    choices.replaceChildren(...featured.sizes.map((size) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lyo-choice";
      btn.dataset.size = size;
      btn.textContent = size + " " + featured.unit;
      btn.addEventListener("click", () => {
        if (size === boxSize) return;
        boxSize = size;
        markChoice();
        update();
      });
      return btn;
    }));
  }

  // ---- 六種商品切換 ----
  function drawTabs() {
    const tabs = $("[data-tabs]");
    tabs.replaceChildren(...ordered.map((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lyo-tab";
      btn.dataset.id = p.id;
      btn.textContent = p.name;
      btn.prepend(icon(p.id));
      if (isInSeason(p)) {
        const mark = document.createElement("small");
        mark.textContent = "當季";
        btn.append(mark);
      }
      btn.addEventListener("click", () => select(p, false));
      return btn;
    }));
  }

  function markTab() {
    for (const btn of $("[data-tabs]").children) {
      btn.setAttribute("aria-pressed", String(btn.dataset.id === featured.id));
    }
  }

  function select(p, keepOrder) {
    if (!keepOrder && p.id === featured.id) return;
    featured = p;
    inSeason = isInSeason(p);
    if (!keepOrder) { boxSize = p.sizes[0]; boxes = 1; }
    drawProduct();
    markTab();
    markChoice();
    update();
  }

  function markChoice() {
    for (const btn of choices.children) {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.size) === boxSize));
    }
  }

  // ---- 合計與 LINE ----
  function orderText() {
    const prefix = inSeason ? "我想訂" : "我想預訂";
    const u = featured.unit;
    return "你好，" + prefix + "「" + featured.name + "」" + boxSize + " " + u + "裝 " + boxes + " 盒（共 " + boxes * boxSize + " " + u + "），想請問今年的價格。";
  }

  function update() {
    boxCountLabel.textContent = boxes;
    const u = featured.unit;
    totalLabel.textContent = boxSize + " " + u + " × " + boxes + " 盒，共 " + boxes * boxSize + " " + u;
    stepButtons[0].disabled = boxes <= 1;
    stepButtons[1].disabled = boxes >= MAX_BOXES;

    const text = orderText();
    lineMessage.textContent = text;
    if (LINE_ID) {
      lineLink.href = "https://line.me/R/oaMessage/" + encodeURIComponent(LINE_ID) + "/?" + encodeURIComponent(text);
      lineLabel.textContent = inSeason ? "用 LINE 訂購" : "用 LINE 預訂";
    } else {
      lineLink.removeAttribute("target");
      lineLink.href = "#lyo-order";
      lineLabel.textContent = "複製訂購訊息（LINE 待設定）";
    }
    remember();
  }

  function remember() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: featured.id, boxSize, boxes }));
    } catch { /* 瀏覽器不允許儲存時照常運作 */ }
  }

  function restore() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { saved = null; }
    const match = PRODUCTS.find((p) => p.id === saved?.id);
    if (match) {
      featured = match;
      inSeason = isInSeason(match);
      boxSize = match.sizes.includes(saved.boxSize) ? saved.boxSize : match.sizes[0];
      if (Number.isSafeInteger(saved.boxes)) boxes = Math.max(1, Math.min(saved.boxes, MAX_BOXES));
    }
  }

  for (const btn of stepButtons) {
    btn.addEventListener("click", () => {
      const next = boxes + Number(btn.dataset.step);
      if (next < 1 || next > MAX_BOXES) return;
      boxes = next;
      update();
    });
  }

  lineLink.addEventListener("click", async (event) => {
    if (LINE_ID) return;
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(orderText());
      lineLabel.textContent = "已複製，請貼到 LINE 傳送";
    } catch {
      lineLabel.textContent = "請手動複製下方訊息";
    }
  });

  for (const link of linePlains) {
    if (LINE_ID) {
      link.href = "https://line.me/R/ti/p/" + encodeURIComponent(LINE_ID);
    } else {
      link.removeAttribute("target");
      link.href = "#lyo-order";
    }
  }

  // 桌機的首屏已有品牌與導覽，頁首等捲過首屏才出現（樣式在 styles.css）。
  const hero = $(".lyo-hero");
  const head = root.querySelector(".lyo-head");
  const syncHead = () => head.toggleAttribute("data-over-hero", hero.getBoundingClientRect().bottom > 80);
  addEventListener("scroll", syncHead, { passive: true });
  syncHead();

  drawCalendar();
  drawTabs();
  restore();
  select(featured, true);
  setupFilm();
  setupMenu();
})();

// 品牌影片：捲到畫面一半才播放，捲走就暫停；播完停在最後一格，按「重播」再看一次。
// 先試著「有聲音」播放；瀏覽器不允許（使用者還沒點過頁面）時改成靜音播放，
// 之後使用者在頁面上第一次點擊或按鍵，就自動打開聲音（除非他自己按過「關聲音」）。
// 開啟「減少動態效果」時不自動播放，只顯示封面，按「播放」才開始。
function setupFilm() {
  const video = document.querySelector("[data-film]");
  if (!video) return;
  const playBtn = document.querySelector("[data-film-play]");
  const soundBtn = document.querySelector("[data-film-sound]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let userPaused = reduce, userMuted = false, ended = false;
  video.muted = false;

  const label = () => {
    playBtn.textContent = ended ? "重播" : video.paused ? "播放" : "暫停";
    playBtn.setAttribute("aria-pressed", String(!video.paused));
    soundBtn.textContent = video.muted ? "開聲音" : "關聲音";
    soundBtn.setAttribute("aria-pressed", String(!video.muted));
  };
  const tryPlay = async () => {
    if (!userMuted) video.muted = false;
    try { await video.play(); }
    catch { video.muted = true; try { await video.play(); } catch {} }
    label();
  };
  // 第一次點擊頁面：如果影片是被迫靜音的，就打開聲音
  const unlock = (e) => {
    if (e.target.closest && e.target.closest("[data-film-sound]")) return;
    if (!userMuted && video.muted && !video.paused) { video.muted = false; label(); }
  };
  addEventListener("pointerdown", unlock, { once: true, capture: true });
  addEventListener("keydown", unlock, { once: true, capture: true });

  playBtn.addEventListener("click", () => {
    if (ended) { ended = false; video.currentTime = 0; }
    if (video.paused) { userPaused = false; tryPlay(); }
    else { userPaused = true; video.pause(); }
  });
  soundBtn.addEventListener("click", () => {
    video.muted = !video.muted;
    userMuted = video.muted;
    if (!video.muted && video.paused && !ended) { userPaused = false; tryPlay(); }
    label();
  });
  video.addEventListener("play", label);
  video.addEventListener("pause", label);
  video.addEventListener("volumechange", label);
  video.addEventListener("ended", () => { ended = true; label(); });

  new IntersectionObserver((entries) => {
    const visible = entries[0].isIntersecting;
    if (visible && !userPaused && !ended) tryPlay();
    else if (!visible && !video.paused) video.pause();
  }, { threshold: 0.5 }).observe(video);
  label();
}

// 手機選單：開啟時鎖住背景捲動、焦點移到第一個連結；按 Esc、關閉或點連結就收起，焦點回到 MENU。
function setupMenu() {
  const menu = document.getElementById("lyo-menu");
  const openBtn = document.querySelector("[data-menu-open]");
  if (!menu || !openBtn) return;
  const closeBtn = menu.querySelector("[data-menu-close]");
  const open = () => {
    menu.hidden = false;
    menu.toggleAttribute("data-open", true);
    openBtn.setAttribute("aria-expanded", "true");
    document.documentElement.style.overflow = "hidden";
    menu.querySelector(".lyo-menu-list a").focus({ preventScroll: true });
  };
  const close = (restoreFocus = true) => {
    menu.hidden = true;
    menu.removeAttribute("data-open");
    openBtn.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = "";
    if (restoreFocus) openBtn.focus({ preventScroll: true });
  };
  openBtn.addEventListener("click", open);
  closeBtn.addEventListener("click", () => close());
  menu.querySelectorAll("[data-menu-link]").forEach((a) => a.addEventListener("click", () => close(false)));
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    const items = [...menu.querySelectorAll("a, button")];
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  // 轉成桌機寬度時自動收起
  matchMedia("(min-width: 641px)").addEventListener("change", (m) => { if (m.matches && !menu.hidden) close(false); });
}
