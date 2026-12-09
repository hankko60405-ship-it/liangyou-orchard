// 良友鮮果農場｜頁面動態
// 參考 Motion Library（motion.kittenjam.com）挑出的效果：
// 緩慢推鏡、晨霧漂移、逐行揭示、模糊對焦、柔和上浮、圖片遮罩揭示、圖框內視差、
// 數據捲到才計數、時間軸延伸、捲動逐字點亮、往下捲隱藏導覽列、滾輪加速跑馬燈、數字更新輕跳。
// 使用者開啟「減少動態效果」時，全部不執行，畫面直接是完成狀態。
(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.getElementById("liangyou-orchard");
  if (!root) return;
  document.documentElement.classList.add("lyo-motion");
  const $$ = (sel) => Array.from(root.querySelectorAll(sel));

  // ---- 逐行揭示：把 <br> 分開的每一行包進遮罩 ----
  function splitLines(el, delay = 0) {
    const lines = [[]];
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeName === "BR") lines.push([]);
      else lines[lines.length - 1].push(node);
    }
    el.replaceChildren(...lines.filter((l) => l.length).map((nodes, i) => {
      const outer = document.createElement("span");
      const inner = document.createElement("span");
      outer.className = "lyo-ln";
      outer.style.setProperty("--i", i);
      inner.append(...nodes);
      outer.append(inner);
      return outer;
    }));
    el.dataset.lines = "";
    if (delay) el.style.setProperty("--d", delay + "ms");
  }
  $$("h1, .lyo-statement, .lyo-cta h2, .lyo-product-name").forEach((el) => splitLines(el));

  // ---- 標記要上浮的元素（同一區塊內依序延遲） ----
  const fadeTargets = [
    ".lyo-kicker", ".lyo-place-cols > p", ".lyo-figures > div", ".lyo-shot figcaption",
    ".lyo-grower h2", ".lyo-grower-note", ".lyo-tabs",".lyo-product-desc", ".lyo-row", ".lyo-total", ".lyo-price",
    ".lyo-line-link", ".lyo-line-preview", ".lyo-next", ".lyo-care > div", ".lyo-note",
    ".lyo-cta-link", ".lyo-access-addr", ".lyo-route > div", ".lyo-route-note", ".lyo-map-link", ".lyo-map", ".lyo-gmap", ".lyo-band", ".lyo-ph", ".lyo-mark", ".lyo-end-grid > *",
  ];
  $$(fadeTargets.join(",")).forEach((el) => {
    if (el.closest(".lyo-hero")) return;
    el.dataset.reveal = "";
    const siblings = Array.from(el.parentElement.children).filter((c) => c.matches(fadeTargets.join(",")));
    el.style.setProperty("--d", Math.max(0, siblings.indexOf(el)) * 110 + "ms");
  });

  // ---- 首屏：每次進入畫面都依序出現 ----
  const hero = root.querySelector(".lyo-hero");
  const heroTitle = hero.querySelector("h1");
  const meta = root.querySelector(".lyo-hero .lyo-meta");
  const side = root.querySelector(".lyo-hero-side");
  meta.dataset.focus = ""; meta.style.setProperty("--d", "200ms");
  side.dataset.focus = ""; side.style.setProperty("--d", "900ms");
  heroTitle.style.setProperty("--d", "350ms");
  const left = root.querySelector(".lyo-hero-left");
  left.dataset.reveal = ""; left.style.setProperty("--d", "500ms");
  const heroParts = [meta, side, left, heroTitle];

  // ---- 產季表格子加上月份序號，用來錯開畫線 ----
  $$(".lyo-cal-cell").forEach((cell, i) => cell.style.setProperty("--m", i % 12));

  // ---- 進入畫面播放，完全離開才重設 ----
  const countFrames = new WeakMap();
  function setInView(el, inView) {
    if (el.classList.contains("is-in") === inView) return;
    el.toggleAttribute("data-replay-reset", !inView);
    el.classList.toggle("is-in", inView);
    if (el === hero) heroParts.forEach((part) => setInView(part, inView));

    if (!el.dataset.count) return;
    if (inView) {
      countUp(el);
    } else if (countFrames.has(el)) {
      cancelAnimationFrame(countFrames.get(el));
      countFrames.delete(el);
    }
  }

  // 以 clip-path 完全遮住的元素（照片框、佔位框），桌機 Chrome 會判定為「不在畫面內」，
  // 所以改觀察它的外層，再把狀態套回元素本身。
  const watchNodeOf = (el) => (el.matches(".lyo-frame, .lyo-ph") ? el.parentElement : el);
  const targetsOf = new Map();
  const enter = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) targetsOf.get(entry.target).forEach((el) => setInView(el, true));
    }
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
  const leave = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) targetsOf.get(entry.target).forEach((el) => setInView(el, false));
    }
  });
  [hero, ...$$("[data-lines]:not(h1), [data-reveal], .lyo-frame, .lyo-calendar, .lyo-figures, [data-count]").filter((el) => !hero.contains(el))]
    .forEach((el) => {
      const node = watchNodeOf(el);
      if (!targetsOf.has(node)) {
        targetsOf.set(node, new Set());
        enter.observe(node);
        leave.observe(node);
      }
      targetsOf.get(node).add(el);
    });

  // ---- 數據捲到才計數 ----
  function countUp(el) {
    const target = Number(el.dataset.count);
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || "";
    const start = performance.now();
    const dur = 1600;
    const fmt = new Intl.NumberFormat("zh-TW", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    (function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = fmt.format(t < 1 ? target * eased : target) + suffix;
      if (t < 1) countFrames.set(el, requestAnimationFrame(step));
      else countFrames.delete(el);
    })(start);
  }

  // ---- 捲動逐字點亮：果農引言 ----
  const quote = root.querySelector(".lyo-grower-line");
  const chars = [];
  if (quote) {
    quote.dataset.ink = "";
    const walk = (node) => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const ch of child.textContent) {
            const span = document.createElement("span");
            span.className = "lyo-ch";
            span.textContent = ch;
            frag.append(span);
            chars.push(span);
          }
          child.replaceWith(frag);
        } else walk(child);
      }
    };
    walk(quote);
    quote.setAttribute("aria-label", quote.textContent);
  }

  // ---- 每一幀：視差、逐字點亮、導覽列、跑馬燈 ----
  const frames = $$(".lyo-frame");
  const head = root.querySelector(".lyo-head");
  const track = root.querySelector("[data-marquee]");
  if (track) track.append(...Array.from(track.children).map((n) => n.cloneNode(true)));
  let lastY = scrollY;
  let marqueeX = 0;
  let velocity = 0;

  function frame() {
    const y = scrollY;
    const vh = innerHeight;
    const dy = y - lastY;
    velocity = velocity * 0.9 + Math.abs(dy) * 0.1;

    for (const f of frames) {
      const r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const p = (r.top + r.height / 2 - vh / 2) / vh; // -1 ~ 1
      f.querySelector("img")?.style.setProperty("--py", (p * -48).toFixed(1) + "px");
    }

    if (chars.length) {
      const r = quote.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.55)));
      const lit = Math.round(p * chars.length);
      chars.forEach((c, i) => c.classList.toggle("on", i < lit));
    }

    if (Math.abs(dy) > 4) {
      head.toggleAttribute("data-hidden", dy > 0 && y > 200);
    }

    if (track) {
      marqueeX -= 0.5 + velocity * 0.6;
      const half = track.scrollWidth / 2;
      if (-marqueeX >= half) marqueeX += half;
      track.style.transform = "translateX(" + marqueeX.toFixed(1) + "px)";
    }

    lastY = y;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // 鍵盤操作進入頁首時，確保導覽列出現
  head.addEventListener("focusin", () => head.removeAttribute("data-hidden"));

  // ---- 合計與盒數更新時輕跳 ----
  for (const el of $$(".lyo-total, .lyo-box-count")) {
    new MutationObserver(() => {
      el.classList.remove("tick");
      void el.offsetWidth;
      el.classList.add("tick");
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }
})();
