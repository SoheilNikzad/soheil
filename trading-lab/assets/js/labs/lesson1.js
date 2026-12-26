import { executeMarket } from "../../../core/order-engine.js";
import { fa, esc, svgDepthChart, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-01: کشف قیمت عرضه و تقاضا — محور کاملاً ثابت (Fixed Scale) با منحنی پایه خط‌چین و خط قیمت آزمونی
function lab01(stage) {
  const P_MIN = 70, P_MAX = 130;
  const Q_MIN = 0, Q_MAX = 110;
  const BASE_P = 100, BASE_Q = 40;
  const S_SLOPE = 0.8, D_SLOPE = -0.8;
  const W = 680, H = 340;
  const PAD = { top: 24, right: 24, bottom: 48, left: 58 };
  const IW = W - PAD.left - PAD.right;
  const IH = H - PAD.top - PAD.bottom;

  const xOf = p => PAD.left + ((p - P_MIN) / (P_MAX - P_MIN)) * IW;
  const yOf = q => PAD.top + IH - ((q - Q_MIN) / (Q_MAX - Q_MIN)) * IH;
  const supplyQ = (p, shiftS) => BASE_Q + S_SLOPE * (p - BASE_P) + shiftS;
  const demandQ = (p, shiftD) => BASE_Q + D_SLOPE * (p - BASE_P) + shiftD;

  const clippedSegment = fn => {
    const p0 = P_MIN, p1 = P_MAX;
    const q0 = fn(p0), q1 = fn(p1);
    const slope = (q1 - q0) / (p1 - p0);
    let lo = p0, hi = p1;
    const pAt = q => p0 + (q - q0) / slope;
    if (slope > 0) {
      lo = Math.max(lo, pAt(Q_MIN));
      hi = Math.min(hi, pAt(Q_MAX));
    } else if (slope < 0) {
      lo = Math.max(lo, pAt(Q_MAX));
      hi = Math.min(hi, pAt(Q_MIN));
    }
    if (lo >= hi) return null;
    return { x1: xOf(lo), y1: yOf(fn(lo)), x2: xOf(hi), y2: yOf(fn(hi)) };
  };

  stage.innerHTML = `
    <div class="controls">
      <label>قیمت فرضی برای تست بازار <output data-o="p">۱۰۰</output><input data-i="p" type="range" min="70" max="130" step="1" value="100"></label>
      <label>جابه‌جایی عرضه <output data-o="s">۰</output><input data-i="s" type="range" min="-25" max="25" step="1" value="0"></label>
      <label>جابه‌جایی تقاضا <output data-o="d">۰</output><input data-i="d" type="range" min="-25" max="25" step="1" value="0"></label>
    </div>
    <div data-role="out"></div>`;

  const go = () => {
    const testP = +stage.querySelector('[data-i="p"]').value;
    const shiftS = +stage.querySelector('[data-i="s"]').value;
    const shiftD = +stage.querySelector('[data-i="d"]').value;
    stage.querySelector('[data-o="p"]').textContent = fa(testP, 0);
    stage.querySelector('[data-o="s"]').textContent = (shiftS > 0 ? "+" : "") + fa(shiftS, 0);
    stage.querySelector('[data-o="d"]').textContent = (shiftD > 0 ? "+" : "") + fa(shiftD, 0);

    const qsTest = Math.max(0, supplyQ(testP, shiftS));
    const qdTest = Math.max(0, demandQ(testP, shiftD));
    const eqP = BASE_P + (shiftD - shiftS) / (S_SLOPE - D_SLOPE);
    const eqQ = supplyQ(eqP, shiftS);
    const diff = qdTest - qsTest;

    const eqPStr = fa(eqP, 1);
    const eqQStr = fa(eqQ, 1);
    const pressure = Math.abs(diff) < 0.5
      ? `تعادل کامل در قیمت ${eqPStr} (بدون مازاد یا کمبود)`
      : diff > 0
        ? `کمبود ${fa(diff, 0)} واحد (فشار صعودی قیمت به سمت ${eqPStr})`
        : `مازاد عرضه ${fa(Math.abs(diff), 0)} واحد (فشار نزولی قیمت به سمت ${eqPStr})`;

    let body = "";
    // شبکه پس‌زمینه و برچسب‌های کاملاً ثابت محورها
    for (let q = 0; q <= 100; q += 20) {
      const y = yOf(q);
      body += `<line x1="${PAD.left}" y1="${y}" x2="${W - PAD.right}" y2="${y}" stroke="var(--line)" stroke-width="1" opacity="0.65"/>`;
      body += `<text x="${PAD.left - 8}" y="${y + 4}" text-anchor="end" font-size="11.5" fill="var(--muted)">${fa(q, 0)}</text>`;
    }
    for (let p = 70; p <= 130; p += 10) {
      const x = xOf(p);
      body += `<line x1="${x}" y1="${PAD.top}" x2="${x}" y2="${H - PAD.bottom}" stroke="var(--line)" stroke-width="1" opacity="0.65"/>`;
      body += `<text x="${x}" y="${H - PAD.bottom + 18}" text-anchor="middle" font-size="11.5" fill="var(--muted)">${fa(p, 0)}</text>`;
    }

    // محورهای اصلی
    body += `<line x1="${PAD.left}" y1="${H - PAD.bottom}" x2="${W - PAD.right}" y2="${H - PAD.bottom}" stroke="var(--muted)" stroke-width="1.5"/>`;
    body += `<line x1="${PAD.left}" y1="${PAD.top}" x2="${PAD.left}" y2="${H - PAD.bottom}" stroke="var(--muted)" stroke-width="1.5"/>`;
    body += `<text x="${PAD.left + IW / 2}" y="${H - 10}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--ink)">قیمت</text>`;
    body += `<text x="16" y="${PAD.top + IH / 2}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--ink)" transform="rotate(-90 16 ${PAD.top + IH / 2})">مقدار (واحد)</text>`;

    // منحنی‌های اولیه (پایه — خط‌چین ثابت و بی‌حرکت)
    const baseS = clippedSegment(p => supplyQ(p, 0));
    const baseD = clippedSegment(p => demandQ(p, 0));
    if (baseS) body += `<line x1="${baseS.x1}" y1="${baseS.y1}" x2="${baseS.x2}" y2="${baseS.y2}" stroke="var(--bad)" stroke-width="1.8" stroke-dasharray="5 5" opacity="0.35"/>`;
    if (baseD) body += `<line x1="${baseD.x1}" y1="${baseD.y1}" x2="${baseD.x2}" y2="${baseD.y2}" stroke="var(--good)" stroke-width="1.8" stroke-dasharray="5 5" opacity="0.35"/>`;

    // خط عمودی قیمت فرضی تست بازار
    const xt = xOf(testP);
    body += `<line x1="${xt}" y1="${PAD.top}" x2="${xt}" y2="${H - PAD.bottom}" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 4"/>`;

    // منحنی‌های فعلی (عرضه و تقاضا)
    const curS = clippedSegment(p => supplyQ(p, shiftS));
    const curD = clippedSegment(p => demandQ(p, shiftD));
    if (curS) body += `<line x1="${curS.x1}" y1="${curS.y1}" x2="${curS.x2}" y2="${curS.y2}" stroke="var(--bad)" stroke-width="2.6"/>`;
    if (curD) body += `<line x1="${curD.x1}" y1="${curD.y1}" x2="${curD.x2}" y2="${curD.y2}" stroke="var(--good)" stroke-width="2.6"/>`;

    // نمایش فاصله کمبود/مازاد روی خط قیمت تست + نقاط عرضه و تقاضا
    const qsClamped = Math.min(Q_MAX, Math.max(Q_MIN, qsTest));
    const qdClamped = Math.min(Q_MAX, Math.max(Q_MIN, qdTest));
    if (Math.abs(diff) >= 0.5) {
      body += `<line x1="${xt}" y1="${yOf(qsClamped)}" x2="${xt}" y2="${yOf(qdClamped)}" stroke="var(--warn)" stroke-width="3" opacity="0.7"/>`;
    }
    if (qsTest >= Q_MIN && qsTest <= Q_MAX) {
      body += `<circle cx="${xt}" cy="${yOf(qsTest)}" r="4.5" fill="var(--bad)" stroke="var(--panel)" stroke-width="1.5"/>`;
    }
    if (qdTest >= Q_MIN && qdTest <= Q_MAX) {
      body += `<circle cx="${xt}" cy="${yOf(qdTest)}" r="4.5" fill="var(--good)" stroke="var(--panel)" stroke-width="1.5"/>`;
    }

    // نقطه تعادل جدید
    if (eqP >= P_MIN && eqP <= P_MAX && eqQ >= Q_MIN && eqQ <= Q_MAX) {
      const xe = xOf(eqP), ye = yOf(eqQ);
      const dy = ye < PAD.top + 30 ? 22 : -14;
      body += `<circle cx="${xe}" cy="${ye}" r="6" fill="var(--brand)" stroke="var(--panel)" stroke-width="2"/>`;
      body += `<text x="${xe}" y="${ye + dy}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--brand)" paint-order="stroke" stroke="var(--panel)" stroke-width="4">تعادل (${eqPStr} ، ${eqQStr})</text>`;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="width:100%;height:auto;display:block" role="img" aria-label="نمودار عرضه و تقاضا با محور ثابت" direction="ltr">${body}</svg>`;
    const legend = `
      <div class="lab-legend">
        <span><i class="swatch" style="background:var(--bad)"></i>عرضه (فروشندگان)</span>
        <span><i class="swatch" style="background:var(--good)"></i>تقاضا (خریداران)</span>
        <span><i class="swatch dashed" style="border-color:var(--muted)"></i>منحنی اولیه (پایه)</span>
        <span><i class="swatch dashed" style="border-color:var(--ink)"></i>قیمت تست بازار</span>
      </div>`;

    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["قیمت تعادل جدید", eqPStr],
        ["مقدار تعادل", `${eqQStr} واحد`],
        ["تقاضا در قیمت آزمونی", fa(qdTest, 0), "lab-good"],
        ["عرضه در قیمت آزمونی", fa(qsTest, 0), "lab-bad"]
      ]) +
      `<div class="svg-wrap">${svg}${legend}</div>` +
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
