(() => {
  // ===== 農場設定：之後只要改這裡 =====
  // LINE 官方帳號 ID（含 @），例如 "@liangyou"。留空時按鈕會改成複製訂購訊息。
  const LINE_ID = "";

  // 六種主打商品。months 是可出貨的月份；除水蜜桃外，產期與規格皆為暫定，請農場確認。
  // unit 是計量單位（顆或斤）；image 留空會顯示佔位框，拿到實拍照後填入 assets/ 裡的檔名。
  const PRODUCTS = [
    {
      id: "plum", name: "Lishan Plum", months: [6, 7], seasonText: "Jun–Jul",
      desc: "Deep-red skin and juicy flesh with a bright, sweet-tart bite. One of our first crops of early summer.",
      sizes: [3, 5], unit: "catties", image: "", imageAlt: "", placeholder: "Plum photo to come",
      color: "#8a3456", soft: "#efdbe3",
    },
    {
      id: "peach", name: "Lishan Peach", months: [7, 8], seasonText: "Jul–Aug",
      desc: "Hong-Fu Chen's specialty: fragrant, sweet, and juicy peaches. Each fruit is bagged by hand and picked in July or August.",
      sizes: [6, 8], unit: "pcs", image: "../assets/peach-detail.jpg", imageAlt: "Pink-blushed white peaches, one cut open to show the pale flesh", placeholder: "",
      color: "#e08f86", soft: "#f6e0d8",
    },
    {
      id: "cabbage", name: "Lishan Cabbage", months: [6, 7, 8, 9, 10], seasonText: "Jun–Oct",
      desc: "Lishan's cool summers produce compact heads with crisp, sweet leaves.",
      sizes: [2, 4], unit: "heads", image: "", imageAlt: "", placeholder: "Cabbage photo to come",
      color: "#6b8a4a", soft: "#e2ebd5",
    },
    {
      id: "pear", name: "Lishan Pear", months: [8, 9, 10], seasonText: "Aug–Oct",
      desc: "A crisp, juicy Asian pear with fine-textured flesh. Especially refreshing when chilled.",
      sizes: [8, 12], unit: "pcs", image: "", imageAlt: "", placeholder: "Asian pear photo to come",
      color: "#b39a3e", soft: "#efe8cc",
    },
    {
      id: "apple", name: "Lishan Apple", months: [9, 10, 11], seasonText: "Sep–Nov",
      desc: "Crisp and fragrant, grown in bright mountain sunshine and cool nights. Fully ripe apples can develop a translucent, honey-like centre.",
      sizes: [9, 12], unit: "pcs", image: "", imageAlt: "", placeholder: "Apple photo to come",
      color: "#b5362f", soft: "#f3d8d2",
    },
    {
      id: "persimmon", name: "Lishan Persimmon", months: [10, 11, 12], seasonText: "Oct–Dec",
      desc: "Sweet and crisp, ready to eat once peeled. Cool autumn nights help the fruit develop its sweetness.",
      sizes: [8, 12], unit: "pcs", image: "", imageAlt: "", placeholder: "Persimmon photo to come",
      color: "#cf6a2c", soft: "#f4dcc6",
    },
  ];
  const MAX_BOXES = 99;
  const STORAGE_KEY = "liangyou-orchard-order";
  const calendarLabels = { cabbage: "Cabb.", persimmon: "Kaki" };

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

  // ---- 產季表 ----
  function drawCalendar() {
    const grid = $("[data-calendar]");
    const cells = [document.createElement("span")];
    for (let m = 1; m <= 12; m++) {
      const head = document.createElement("span");
      head.className = "lyo-cal-month";
      head.textContent = m;
      if (m === month) head.dataset.now = "";
      cells.push(head);
    }
    for (const p of PRODUCTS) {
      const name = document.createElement("span");
      name.className = "lyo-cal-name";
      name.textContent = calendarLabels[p.id] || p.name.replace("Lishan ", "");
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
    grid.replaceChildren(...cells);
    grid.setAttribute("role", "img");
    const current = new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2000, month - 1, 15));
    grid.setAttribute("aria-label", PRODUCTS.map((p) => p.name + " " + p.seasonText).join(", ") + ". Current month: " + current + ".");
  }

  // ---- 主角商品 ----
  function drawProduct() {
    root.style.setProperty("--fruit", featured.color);
    root.style.setProperty("--fruit-soft", featured.soft);
    $("[data-product-name]").textContent = featured.name.replace("Lishan ", "");
    $("[data-product-desc]").textContent = featured.desc;
    $("[data-product-status]").textContent = inSeason
      ? "In season · " + featured.seasonText
      : "Harvest " + featured.seasonText + " · Pre-orders";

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
      btn.textContent = p.name.replace("Lishan ", "");
      if (isInSeason(p)) {
        const mark = document.createElement("small");
        mark.textContent = "In season";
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
    const action = inSeason ? "order" : "pre-order";
    const u = featured.unit;
    const boxLabel = boxes === 1 ? " box" : " boxes";
    return "Hello, I'd like to " + action + " " + boxes + boxLabel + " of " + featured.name + ", with " + boxSize + " " + u + " per box (" + boxes * boxSize + " " + u + " total).";
  }

  function update() {
    boxCountLabel.textContent = boxes;
    const u = featured.unit;
    totalLabel.textContent = boxSize + " " + u + " × " + boxes + (boxes === 1 ? " box" : " boxes") + " · " + boxes * boxSize + " " + u + " total";
    stepButtons[0].disabled = boxes <= 1;
    stepButtons[1].disabled = boxes >= MAX_BOXES;

    const text = orderText();
    lineMessage.textContent = text;
    if (LINE_ID) {
      lineLink.href = "https://line.me/R/oaMessage/" + encodeURIComponent(LINE_ID) + "/?" + encodeURIComponent(text);
      lineLabel.textContent = inSeason ? "Order on LINE" : "Pre-order on LINE";
    } else {
      lineLink.removeAttribute("target");
      lineLink.href = "#lyo-order";
      lineLabel.textContent = "Copy order message (LINE pending)";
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
      lineLabel.textContent = "Copied. Paste the message into LINE.";
    } catch {
      lineLabel.textContent = "Please copy the message below.";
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
})();
