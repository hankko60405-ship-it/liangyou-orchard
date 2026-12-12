// 商品頁（products.html）：可以拖曳旋轉的水果吊牌
// 吊牌結構與產季、保存文字來自 assets/tags/tags.js；介紹與規格要跟 app.js 的 PRODUCTS 一致
const PD_INFO = {
  plum:      { desc: "高山李子果皮深紅、果肉多汁，酸甜分明。初夏最早上市的一批。", sizes: "3 斤／5 斤裝" },
  peach:     { desc: "陳宏福專精的梨山水蜜桃，香甜多汁、品質穩定。全程套袋，7–8 月採收。", sizes: "6 顆／8 顆裝" },
  cabbage:   { desc: "夏天平地種不好的高麗菜，在梨山涼爽的氣候裡長得緊實，葉片脆甜。一年採收兩到三批。", sizes: "2 顆／4 顆裝" },
  pear:      { desc: "甘露梨和雪梨兩個品種，果肉細緻、水分多，咬下去清脆。", sizes: "8 顆／12 顆裝" },
  apple:     { desc: "高山日照足、夜裡冷，蜜蘋果脆口、香氣濃，熟透的果心會出現蜜。", sizes: "9 顆／12 顆裝" },
  persimmon: { desc: "脆甜的甜柿，削了皮就能吃。入秋後山上溫差大，甜度慢慢堆起來。", sizes: "8 顆／12 顆裝" },
};

(async () => {
  const stage = document.getElementById("pd-stage");
  if (!stage) return;
  const { qr } = await loadTagData();
  const hang = document.getElementById("pd-hang"), string = document.getElementById("pd-string"),
        list = document.getElementById("pd-list"), flipBtn = document.getElementById("pd-flip");
  const $ = id => document.getElementById(id);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  FRUITS.forEach(f => {
    const li = document.createElement("li");
    li.innerHTML = `<button type="button" data-key="${f.key}"><img src="${TAG_BASE}${f.key}-front${TAG_FRONT}" alt="" width="${f.w}" height="${f.h}" loading="lazy"><span>${f.name}</span></button>`;
    li.firstElementChild.onclick = () => select(f.key, true);
    list.append(li);
  });

  let cur, tag, scale = 1, ang = 0, vel = 0, target = null, drag = null;
  const rad = a => a * Math.PI / 180;

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight, top = 48;
    // 吊牌繞著穿繩孔轉，孔不一定在正中間：取孔左右兩邊較寬的那一邊，轉到背面也不會超出畫面
    const half = Math.max(cur.hx, cur.w - cur.hx);
    scale = Math.min((h - top - 32) / 884, (w / 2 - 12) / half, 0.68);
    string.style.height = (top + cur.hy * scale) + "px";
    hang.style.top = top + "px";
    hang.style.transform = `translateX(${-cur.hx * scale}px) scale(${scale})`;
  }

  function select(key, fromUser) {
    cur = FRUITS.find(f => f.key === key) || FRUITS[0];
    const info = PD_INFO[cur.key];
    hang.innerHTML = `<div class="lyt-tag" style="--w:${cur.w};--h:${cur.h};--hx:${cur.hx};--hy:${cur.hy}">${tagHTML(cur, { qr })}</div>`;
    tag = hang.firstElementChild;
    $("pd-season").textContent = "產季 " + cur.season;
    $("pd-name").textContent = cur.name;
    $("pd-en").textContent = cur.en;
    $("pd-desc").textContent = info.desc;
    $("pd-sizes").textContent = info.sizes;
    $("pd-care").textContent = cur.care;
    list.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.key === cur.key));
    if (fromUser) history.replaceState(null, "", "#" + cur.key);
    // 手機上選單在吊牌下面，選了之後把吊牌捲回畫面裡
    if (fromUser && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // 換吊牌時轉一圈停在正面；減少動態效果時直接停在正面
    ang = reduce ? 0 : -360; vel = 0; target = 0;
    if (reduce) target = null;
    layout();
  }

  // 拖曳：手指左右移動就轉，放開後帶一點慣性再慢慢停下；上下滑仍然可以捲頁面（touch-action: pan-y）
  stage.addEventListener("pointerdown", e => { drag = { x: e.clientX, t: performance.now() }; target = null; vel = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", e => {
    if (!drag) return;
    const now = performance.now(), dx = e.clientX - drag.x;
    ang += dx * 0.55; vel = (dx * 0.55) / Math.max(1, now - drag.t) * 16; drag = { x: e.clientX, t: now };
  });
  const end = () => { drag = null; if (reduce) vel = 0; };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); target = (target ?? ang) + (e.key === "ArrowRight" ? 45 : -45); vel = 0; }
  });
  flipBtn.onclick = () => {
    const front = Math.cos(rad(ang)) > 0;
    target = front ? Math.round((ang - 180) / 360) * 360 + 180 : Math.round(ang / 360) * 360;
    vel = 0;
    if (reduce) { ang = target; target = null; }
  };

  let t0 = performance.now();
  function tick(now) {
    const dt = Math.min(48, now - t0) / 16; t0 = now;
    if (!drag) {
      if (target !== null) { ang += (target - ang) * (1 - Math.pow(0.9, dt)); if (Math.abs(target - ang) < 0.05) { ang = target; target = null; } }
      else if (Math.abs(vel) > 0.01) { ang += vel * dt; vel *= Math.pow(0.94, dt); }
    }
    const sway = reduce ? 0 : Math.sin(now / 1400) * 2;   // 掛著輕輕晃
    if (tag) tag.style.transform = `rotateZ(${sway}deg) rotateY(${ang}deg)`;
    const back = Math.cos(rad(ang)) < 0;
    const label = back ? "翻到正面" : "翻到背面";
    if (flipBtn.textContent !== label) flipBtn.textContent = label;
    requestAnimationFrame(tick);
  }

  addEventListener("resize", () => cur && layout());
  select(location.hash.slice(1));
  requestAnimationFrame(tick);
})();
