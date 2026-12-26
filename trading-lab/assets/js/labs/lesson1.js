import { executeMarket } from "../../../core/order-engine.js";
import { fa, esc, svgLineChart, svgDepthChart, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-01: کشف قیمت عرضه و تقاضا — دو منحنی واقعی با جابه‌جایی و نقطه تعادل
function lab01(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>جابه‌جایی تقاضا <output data-o="d">۰</output><input data-i="d" type="range" min="-20" max="20" step="2" value="0"></label>
      <label>جابه‌جایی عرضه <output data-o="s">۰</output><input data-i="s" type="range" min="-20" max="20" step="2" value="0"></label>
      <label>قیمت فرضی برای تست بازار <output data-o="p">۱۰۰</output><input data-i="p" type="range" min="80" max="120" step="2" value="100"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const dShift = +stage.querySelector('[data-i="d"]').value;
    const sShift = +stage.querySelector('[data-i="s"]').value;
    const testP = +stage.querySelector('[data-i="p"]').value;
    stage.querySelector('[data-o="d"]').textContent = (dShift > 0 ? "+" : "") + fa(dShift);
    stage.querySelector('[data-o="s"]').textContent = (sShift > 0 ? "+" : "") + fa(sShift);
    stage.querySelector('[data-o="p"]').textContent = fa(testP);
    const prices = Array.from({ length: 21 }, (_, i) => 80 + i * 2);
    const demand = p => Math.max(0, 140 - p + dShift);
    const supply = p => Math.max(0, p - 60 + sShift);
    const eqP = 100 + (dShift - sShift) / 2;
    const eqQ = Math.max(0, demand(eqP));
    const dAtP = demand(testP), sAtP = supply(testP), gap = dAtP - sAtP;
    const idx = Math.max(0, Math.min(prices.length - 1, Math.round((eqP - 80) / 2)));
    const chart = svgLineChart({
      series: [
        { name: "تقاضا (خریداران)", values: prices.map(demand), color: "var(--good)" },
        { name: "عرضه (فروشندگان)", values: prices.map(supply), color: "var(--bad)" }
      ],
      xLabels: prices.map(p => fa(p)),
      yLabel: "مقدار (واحد)",
      xLabel: "قیمت",
      markers: [{ xIndex: idx, y: eqQ, label: `تعادل (${fa(eqP)} / ${fa(eqQ)})`, color: "var(--brand)" }]
    });
    const pressure = Math.abs(gap) < 0.01 ? "بازار در قیمت آزمونی متعادل است."
      : gap > 0 ? `کمبود ${fa(gap)} واحد (فشار صعودی قیمت به سمت ${fa(eqP)})`
      : `مازاد عرضه ${fa(-gap)} واحد (فشار نزولی قیمت به سمت ${fa(eqP)})`;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["قیمت تعادل جدید", fa(eqP)],
        ["مقدار تعادل", `${fa(eqQ)} واحد`],
        ["تقاضا در قیمت آزمونی", fa(dAtP), "lab-good"],
        ["عرضه در قیمت آزمونی", fa(sAtP), "lab-bad"]
      ]) +
      `<div class="svg-wrap">${chart}</div>` +
      `<p class="result">${esc(pressure)}</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-02: دفتر سفارش تعاملی — افزودن و حذف سفارش در نردبان قیمت Bid/Ask
function lab02(stage) {
  let nextId = 7;
  let orders = [
    { id: 1, side: "ask", price: 103, qty: 6 },
    { id: 2, side: "ask", price: 102, qty: 5 },
    { id: 3, side: "ask", price: 101, qty: 4 },
    { id: 4, side: "bid", price: 99, qty: 5 },
    { id: 5, side: "bid", price: 98, qty: 7 },
    { id: 6, side: "bid", price: 97, qty: 8 }
  ];
  stage.innerHTML = `
    <div class="controls">
      <label>سمت سفارش<select data-i="side"><option value="bid">خرید (Bid)</option><option value="ask">فروش (Ask)</option></select></label>
      <label>قیمت<input data-i="price" type="number" min="90" max="110" step="0.5" value="100"></label>
      <label>مقدار (واحد)<input data-i="qty" type="number" min="1" max="50" step="1" value="4"></label>
    </div>
    <div class="lab-actions">
      <button class="btn-sm" data-a="add">افزودن سفارش به دفتر</button>
    </div>
    <div data-role="out"></div>`;
  const render = (msg = "") => {
    const asks = orders.filter(o => o.side === "ask").sort((a, b) => a.price - b.price);
    const bids = orders.filter(o => o.side === "bid").sort((a, b) => b.price - a.price);
    const bestAsk = asks[0]?.price ?? null;
    const bestBid = bids[0]?.price ?? null;
    const spread = bestAsk !== null && bestBid !== null ? bestAsk - bestBid : null;
    const crossed = spread !== null && spread <= 0;
    const rows = [
      ...asks.slice().reverse().map(o => `<tr><td class="lab-bad">فروش (Ask)</td><td>${fa(o.price)}</td><td>${fa(o.qty)}</td><td><button class="secondary btn-sm" data-del="${o.id}">حذف</button></td></tr>`),
      ...bids.map(o => `<tr><td class="lab-good">خرید (Bid)</td><td>${fa(o.price)}</td><td>${fa(o.qty)}</td><td><button class="secondary btn-sm" data-del="${o.id}">حذف</button></td></tr>`)
    ];
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["بهترین خرید (Best Bid)", bestBid !== null ? fa(bestBid) : "خالی", "lab-good"],
        ["بهترین فروش (Best Ask)", bestAsk !== null ? fa(bestAsk) : "خالی", "lab-bad"],
        ["اسپرد (Spread)", spread !== null ? fa(spread) : "نامشخص"],
        ["تعداد سفارش فعال", fa(orders.length)]
      ]) +
      (crossed ? `<div class="lab-warn">قیمت خرید به قیمت فروش رسیده یا از آن عبور کرده است؛ در موتور تطبیق واقعی این دو سفارش فوراً با هم معامله می‌شوند.</div>` : "") +
      (msg ? `<p class="lab-note">${esc(msg)}</p>` : "") +
      `<div class="table-wrap"><table><thead><tr><th>سمت</th><th>قیمت</th><th>مقدار</th><th>عملیات</th></tr></thead><tbody>${rows.join("") || `<tr><td colspan="4">دفتر سفارش خالی است.</td></tr>`}</tbody></table></div>`;
    stage.querySelectorAll("[data-del]").forEach(btn => {
      btn.onclick = () => {
        const id = +btn.dataset.del;
        orders = orders.filter(o => o.id !== id);
        render("سفارش از دفتر حذف شد و اولویت‌ها به‌روز شدند.");
      };
    });
  };
  stage.querySelector('[data-a="add"]').onclick = () => {
    const side = stage.querySelector('[data-i="side"]').value;
    const price = +stage.querySelector('[data-i="price"]').value;
    const qty = +stage.querySelector('[data-i="qty"]').value;
    if (!(price > 0 && qty > 0)) return;
    orders.push({ id: nextId++, side, price, qty });
    render(`سفارش ${side === "bid" ? "خرید" : "فروش"} به مقدار ${fa(qty)} در قیمت ${fa(price)} ثبت شد.`);
  };
  render();
}

// lab-03: تطبیق سفارش‌ها — اجرای قیمت-زمان مرحله‌به‌مرحله
function lab03(stage) {
  const initialQueue = [
    { id: "A1", price: 100, time: "۱۰:۰۰:۰۱", qty: 3, rem: 3 },
    { id: "A2", price: 100, time: "۱۰:۰۰:۰۴", qty: 4, rem: 4 },
    { id: "A3", price: 101, time: "۱۰:۰۰:۰۲", qty: 5, rem: 5 },
    { id: "A4", price: 102, time: "۱۰:۰۰:۰۵", qty: 6, rem: 6 }
  ];
  let queue = initialQueue.map(x => ({ ...x }));
  let incoming = 10, left = 10, stepNum = 0, log = [];
  stage.innerHTML = `
    <div class="controls">
      <label>اندازه سفارش خرید بازار ورودی <output data-o="q">۱۰</output> واحد<input data-i="q" type="range" min="1" max="20" value="10"></label>
    </div>
    <div class="lab-actions">
      <button class="btn-sm" data-a="step">اجرای گام بعدی (تطبیق ۱ سفارش صف)</button>
      <button class="secondary btn-sm" data-a="all">اجرای کامل</button>
      <button class="secondary btn-sm" data-a="clear">شروع دوباره صف</button>
    </div>
    <div data-role="out"></div>`;
  const resetRun = () => {
    incoming = +stage.querySelector('[data-i="q"]').value;
    stage.querySelector('[data-o="q"]').textContent = fa(incoming);
    queue = initialQueue.map(x => ({ ...x }));
    left = incoming; stepNum = 0; log = [];
    render();
  };
  const doStep = () => {
    if (left <= 0) return false;
    const target = queue.find(x => x.rem > 0);
    if (!target) return false;
    const fill = Math.min(left, target.rem);
    target.rem -= fill;
    left -= fill;
    stepNum++;
    log.push([`گام ${fa(stepNum)}`, target.id, target.time, fa(target.price), fa(fill), fa(left)]);
    return true;
  };
  const render = () => {
    const filled = incoming - left;
    const totalVal = log.reduce((s, r) => s, 0);
    const execCost = queue.reduce((s, x) => s + (x.qty - x.rem) * x.price, 0);
    const avgP = filled ? execCost / filled : null;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["اجرا شده تا اینجا", `${fa(filled)} از ${fa(incoming)}`],
        ["باقی‌مانده سفارش ورودی", fa(left)],
        ["میانگین قیمت اجرای فعلی", avgP !== null ? fa(avgP) : "—"],
        ["تعداد گام‌های تطبیق", fa(stepNum)]
      ]) +
      `<div class="lab-grid">
        <div class="lab-box"><h4>صف فروش (اولویت قیمت، سپس زمان)</h4>${tableHTML(
          ["سفارش", "قیمت", "زمان ثبت", "اولیه", "باقی‌مانده"],
          queue.map(x => [x.id, fa(x.price), x.time, fa(x.qty), fa(x.rem)])
        )}</div>
        <div class="lab-box"><h4>گزارش گام‌به‌گام تطبیق</h4>${log.length
          ? tableHTML(["گام", "طرف مقابل", "زمان", "قیمت", "مقدار پرشده", "مانده ورودی"], log)
          : `<p class="lab-note">روی «اجرای گام بعدی» کلیک کن تا ببینی چرا A1 قبل از A2 (زمان زودتر) و هر دو قبل از A3 (قیمت بهتر) اجرا می‌شوند.</p>`}</div>
      </div>`;
  };
  stage.querySelector('[data-i="q"]').oninput = resetRun;
  stage.querySelector('[data-a="step"]').onclick = () => { doStep(); render(); };
  stage.querySelector('[data-a="all"]').onclick = () => { while (doStep()) {} render(); };
  stage.querySelector('[data-a="clear"]').onclick = resetRun;
  resetRun();
}

// lab-04: نمودار عمق بازار — نمایش تجمعی واقعی خرید و فروش
function lab04(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>ضریب عمق سمت خرید <output data-o="b">۱</output>×<input data-i="b" type="range" min="0.5" max="3" step="0.5" value="1"></label>
      <label>ضریب عمق سمت فروش <output data-o="a">۱</output>×<input data-i="a" type="range" min="0.5" max="3" step="0.5" value="1"></label>
      <label>اسپرد میانی <output data-o="sp">۲</output> واحد<input data-i="sp" type="range" min="1" max="6" step="1" value="2"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const bm = +stage.querySelector('[data-i="b"]').value;
    const am = +stage.querySelector('[data-i="a"]').value;
    const sp = +stage.querySelector('[data-i="sp"]').value;
    stage.querySelector('[data-o="b"]').textContent = fa(bm);
    stage.querySelector('[data-o="a"]').textContent = fa(am);
    stage.querySelector('[data-o="sp"]').textContent = fa(sp);
    const bestBid = 100 - sp / 2, bestAsk = 100 + sp / 2;
    const bidRaw = [4, 6, 8, 10, 12].map((q, i) => ({ price: bestBid - i, qty: Math.round(q * bm) }));
    const askRaw = [4, 6, 8, 10, 12].map((q, i) => ({ price: bestAsk + i, qty: Math.round(q * am) }));
    let cb = 0;
    const bids = bidRaw.map(x => { cb += x.qty; return { price: x.price, qty: x.qty, cumQty: cb }; });
    let ca = 0;
    const asks = askRaw.map(x => { ca += x.qty; return { price: x.price, qty: x.qty, cumQty: ca }; });
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["بهترین خرید / فروش", `${fa(bestBid)} / ${fa(bestAsk)}`],
        ["عمق تجمعی ۵ سطح خرید", `${fa(cb)} واحد`, "lab-good"],
        ["عمق تجمعی ۵ سطح فروش", `${fa(ca)} واحد`, "lab-bad"],
        ["برتری خریداران یا فروشندگان", `${fa((cb - ca) / (cb + ca) * 100)}٪`]
      ]) +
      `<div class="svg-wrap">${svgDepthChart({ bids, asks })}</div>` +
      tableHTML(["سطح", "قیمت خرید", "تجمعی خرید", "قیمت فروش", "تجمعی فروش"],
        bids.map((b, i) => [fa(i + 1), fa(b.price), fa(b.cumQty), fa(asks[i].price), fa(asks[i].cumQty)]));
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-05: کم‌عمق در برابر پرعمق — مقایسه هم‌زمان دو بازار تحت سفارش یکسان
function lab05(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>اندازه سفارش خرید بازار <output data-o="q">۱۲</output> واحد<input data-i="q" type="range" min="1" max="30" value="12"></label>
      <label>فاصله قیمتی سطوح بازار کم‌عمق <output data-o="step">۲</output> واحد<input data-i="step" type="range" min="1" max="4" value="2"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const q = +stage.querySelector('[data-i="q"]').value;
    const gap = +stage.querySelector('[data-i="step"]').value;
    stage.querySelector('[data-o="q"]').textContent = fa(q);
    stage.querySelector('[data-o="step"]').textContent = fa(gap);
    const shallowLevels = Array.from({ length: 6 }, (_, i) => ({ p: 100 + i * gap, q: 3 }));
    const deepLevels = Array.from({ length: 6 }, (_, i) => ({ p: 100 + i * 0.5, q: 10 }));
    const sh = executeMarket(shallowLevels, q);
    const dp = executeMarket(deepLevels, q);
    const shSlip = (sh.avgPrice ?? 100) - 100;
    const dpSlip = (dp.avgPrice ?? 100) - 100;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["لغزش بازار کم‌عمق", `+${fa(shSlip)} واحد`, "lab-bad"],
        ["لغزش بازار پرعمق", `+${fa(dpSlip)} واحد`, "lab-good"],
        ["اجرا در کم‌عمق", `${fa(sh.filled)} از ${fa(q)}`],
        ["اجرا در پرعمق", `${fa(dp.filled)} از ${fa(q)}`]
      ]) +
      (sh.unfilled > 0 ? `<div class="lab-warn">در بازار کم‌عمق کل نقدینگی ۶ سطح (${fa(sh.filled)} واحد) تمام شد و ${fa(sh.unfilled)} واحد بدون اجرا ماند!</div>` : "") +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "لغزش کم‌عمق", value: shSlip, color: "var(--bad)" },
          { label: "لغزش پرعمق", value: dpSlip, color: "var(--good)" },
          { label: "آخرین قیمت کم‌عمق", value: sh.fills.at(-1)?.price ?? 100, color: "var(--warn)" },
          { label: "آخرین قیمت پرعمق", value: dp.fills.at(-1)?.price ?? 100, color: "var(--brand)" }
        ],
        yLabel: "واحد قیمت"
      })}</div>` +
      `<div class="lab-grid">
        <div class="lab-box"><h4>اجرا در بازار کم‌عمق (میانگین: ${fa(sh.avgPrice)})</h4>${tableHTML(["قیمت سطح", "مقدار پرشده"], sh.fills.map(f => [fa(f.price), fa(f.quantity)]))}</div>
        <div class="lab-box"><h4>اجرا در بازار پرعمق (میانگین: ${fa(dp.avgPrice)})</h4>${tableHTML(["قیمت سطح", "مقدار پرشده"], dp.fills.map(f => [fa(f.price), fa(f.quantity)]))}</div>
      </div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

export const lesson1Labs = {
  "lab-01": lab01,
  "lab-02": lab02,
  "lab-03": lab03,
  "lab-04": lab04,
  "lab-05": lab05
};
