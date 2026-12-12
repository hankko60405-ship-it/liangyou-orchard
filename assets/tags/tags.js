// 良友水果吊牌：資料與吊牌結構（數位版 index.html 與印刷版 print.html 共用）
// 形狀、穿繩孔位置來自 src/shapes.json（由原始蠟筆插畫的輪廓外擴而成）
// 產季與保存文字取自網站「產季表」「收到時」，請勿另外改寫
const FRUITS = [
  { key: "plum",      name: "李子",        en: "Plum",      season: "6–7 月",   care: "常溫放到微軟、聞得到香氣，吃之前再冰一兩個小時。" },
  { key: "peach",     name: "水蜜桃",      en: "Peach",     season: "7–8 月",   care: "常溫放到微軟、聞得到香氣，吃之前再冰一兩個小時。" },
  { key: "cabbage",   name: "高麗菜",      en: "Cabbage",   season: "6–12 月",  care: "整顆用報紙包好冷藏，要吃時從外葉一片片剝。" },
  { key: "pear",      name: "甘露梨・雪梨", en: "Pear",      season: "10–12 月", care: "裝袋冷藏，可以保持脆度比較久。" },
  { key: "apple",     name: "蜜蘋果",      en: "Apple",     season: "10–12 月", care: "裝袋冷藏，可以保持脆度比較久。" },
  { key: "persimmon", name: "甜柿",        en: "Persimmon", season: "10–12 月", care: "收到即可吃，喜歡脆口就早點吃；冷藏可以放久一些。" },
];

const TAG_BASE = window.TAG_BASE || "src/";   // 吊牌素材資料夾（網站裡是 assets/tags/）
const TAG_FRONT = window.TAG_FRONT || ".png";   // 正面插畫副檔名（網站用壓縮過的 .webp）
const ASSET_V = "?v=3";   // 改了 src 裡的圖就把版本加一，避免瀏覽器用舊圖

async function loadTagData() {
  const [shapes, qr] = await Promise.all([
    fetch(TAG_BASE + "shapes.json").then(r => r.json()),
    fetch(TAG_BASE + "line-qr.json").then(r => r.json()),
  ]);
  FRUITS.forEach(f => Object.assign(f, shapes[f.key]));
  return { qr };
}

function qrSVG(rows) {
  const n = rows.length, q = 2;
  let d = "";
  rows.forEach((r, y) => [...r].forEach((b, x) => { if (b === "1") d += `M${x + q} ${y + q}h1v1h-1z`; }));
  return `<svg viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#faf8f2"/><path d="${d}" fill="#1f3329"/></svg>`;
}

// 一張吊牌：正面插畫、紙厚、背面資訊。尺寸用原始像素，外層再縮放
// mirrorBack：背面的外形是正面的鏡像。數位版靠 rotateY(180deg) 自然鏡像；印刷版直接用鏡像的形狀
function tagHTML(f, { qr, layers = 7, print = false, side = "both" } = {}) {
  const m = (file) => `-webkit-mask-image:url(${TAG_BASE}${file}${ASSET_V});mask-image:url(${TAG_BASE}${file}${ASSET_V})`;
  const front = `<div class="lyt-face lyt-front" style="${m(f.key + "-shape.png")};background-image:url(${TAG_BASE}${f.key}-front${TAG_FRONT}${ASSET_V})"></div>`;
  const backShape = print ? f.key + "-shape-m.png" : f.key + "-shape.png";
  const back = `<div class="lyt-face lyt-back" style="${m(backShape)}">
      <div class="lyt-info">
        <p class="lyt-season">產季 ${f.season}</p>
        <p class="lyt-name">${f.name}</p>
        <p class="lyt-en">${f.en}</p>
        <p class="lyt-care">${f.care}</p>
        <div class="lyt-foot">
          <img class="lyt-logo" src="${TAG_BASE}logo-wide.png" alt="良友鮮果農場">
          <div class="lyt-qr">${qrSVG(qr)}<span>LINE @606scepg</span></div>
        </div>
        <p class="lyt-origin">臺中 和平 梨山・海拔 2,000 公尺</p>
      </div>
    </div>`;
  if (print) return side === "front" ? front : back;
  let edges = "";
  for (let i = 0; i < layers; i++) {
    const z = -3 + (6 * i) / (layers - 1);
    edges += `<div class="lyt-face lyt-edge" style="${m(f.key + "-shape.png")};transform:translateZ(${z.toFixed(2)}px)"></div>`;
  }
  return front + edges + back;
}
