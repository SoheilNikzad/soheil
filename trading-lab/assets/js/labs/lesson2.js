import { executeMarket, breakEven, recovery } from "../../../core/order-engine.js";
import { fa, esc, svgLineChart, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-06: Market در برابر Limit — مقایسه قطعیت اجرا و قیمت
function lab06(stage) {
  const book = [
    { p: 100, q: 3 }, { p: 101, q: 4 }, { p: 102, q: 5 }, { p: 104, q: 6 }, { p: 106, q: 6 }
  ];
  stage.innerHTML = `
    <div class="controls">
      <label>اندازه سفارش خرید <output data-o="q">۱۰</output> واحد<input data-i="q" type="range" min="1" max="20" value="10"></label>
      <label>سقف قیمت سفارش Limit <output data-o="lim">۱۰۱</output><input data-i="lim" type="range" min="99" max="107" step="1" value="101"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const q = +stage.querySelector('[data-i="q"]').value;
    const lim = +stage.querySelector('[data-i="lim"]').value;
    stage.querySelector('[data-o="q"]').textContent = fa(q);
    stage.querySelector('[data-o="lim"]').textContent = fa(lim);
    const mkt = executeMarket(book, q);
    const eligible = book.filter(l => l.p <= lim);
    const lmt = executeMarket(eligible, q);
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["اجرا با Market", `${fa(mkt.filled)} از ${fa(q)} (میانگین ${fa(mkt.avgPrice)})`],
        ["اجرا با Limit", lmt.filled ? `${fa(lmt.filled)} از ${fa(q)} (میانگین ${fa(lmt.avgPrice)})` : `۰ از ${fa(q)} (در صف)`],
        ["مانده در صف Limit", `${fa(lmt.unfilled)} واحد`, lmt.unfilled ? "lab-bad" : "lab-good"],
        ["صرفه‌جویی قیمت واحد در بخش اجراشده", lmt.filled ? fa(mkt.avgPrice - lmt.avgPrice) : "—"]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "پرشده Market", value: mkt.filled, color: "var(--brand)" },
          { label: "پرشده Limit", value: lmt.filled, color: "var(--good)" },
          { label: "مانده در صف Limit", value: lmt.unfilled, color: "var(--warn)" }
        ],
        yLabel: "مقدار (واحد)"
      })}</div>` +
      tableHTML(
        ["نوع سفارش", "مقدار پرشده", "اجرا نشده / در صف", "میانگین قیمت اجرا", "هزینه کل"],
        [
          ["سفارش بازار (Market)", fa(mkt.filled), fa(mkt.unfilled), fa(mkt.avgPrice), fa(mkt.cost)],
          [`سفارش محدود (Limit ≤ ${fa(lim)})`, fa(lmt.filled), fa(lmt.unfilled), lmt.avgPrice ? fa(lmt.avgPrice) : "اجرا نشد", fa(lmt.cost)]
        ]
      ) +
      `<p class="lab-note">سفارش Market قطعیت اجرا را بالا می‌برد اما قیمت بدتر می‌پذیرد؛ سفارش Limit از سقف قیمت محافظت می‌کند اما ممکن است جزئی اجرا شود یا در صف بماند.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-07: صف و اجرای جزئی — تغییر جایگاه در صف و جریان معاملات ورودی
function lab07(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>حجم جلوتر از تو در صف <output data-o="ahead">۶</output> واحد<input data-i="ahead" type="range" min="0" max="20" value="6"></label>
      <label>حجم سفارش محدود تو <output data-o="mine">۵</output> واحد<input data-i="mine" type="range" min="1" max="15" value="5"></label>
      <label>حجم فروش بازار ورودی <output data-o="flow">۸</output> واحد<input data-i="flow" type="range" min="0" max="30" value="8"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const ahead = +stage.querySelector('[data-i="ahead"]').value;
    const mine = +stage.querySelector('[data-i="mine"]').value;
    const flow = +stage.querySelector('[data-i="flow"]').value;
    stage.querySelector('[data-o="ahead"]').textContent = fa(ahead);
    stage.querySelector('[data-o="mine"]').textContent = fa(mine);
    stage.querySelector('[data-o="flow"]').textContent = fa(flow);
    const aheadFilled = Math.min(ahead, flow);
    const leftFlow = Math.max(0, flow - ahead);
    const myFilled = Math.min(mine, leftFlow);
    const myRem = mine - myFilled;
    const status = myFilled === mine ? "اجرای کامل" : myFilled > 0 ? "اجرای جزئی (باقیمانده در صف)" : "بدون اجرا (نوبت به تو نرسید)";
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["وضعیت سفارش تو", status, myFilled === mine ? "lab-good" : myFilled > 0 ? "" : "lab-bad"],
        ["مقدار پرشده تو", `${fa(myFilled)} از ${fa(mine)} (${fa(myFilled / mine * 100)}٪)`],
        ["باقیمانده در صف", `${fa(myRem)} واحد`],
        ["مقدار فروشی که صف جلویی برداشت", `${fa(aheadFilled)} واحد`]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "صف جلویی پرشده", value: aheadFilled, color: "var(--muted)" },
          { label: "بخش پرشده تو", value: myFilled, color: "var(--good)" },
          { label: "بخش مانده تو در صف", value: myRem, color: "var(--warn)" }
        ],
        yLabel: "واحد"
      })}</div>` +
      `<p class="lab-note">در اولویت قیمت-زمان، تا زمانی که تمام ${fa(ahead)} واحد جلویی در این قیمت پر یا لغو نشوند، سفارش تو اجرا نمی‌شود.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-08: لغزش و میانگین قیمت اجرا — جدول سطوح مصرف‌شده + هشدار unfilled + مقایسه با VWAP بازار
function lab08(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>اندازه سفارش خرید <output data-o="q">۱۲</output> واحد<input data-i="q" type="range" min="1" max="30" value="12"></label>
      <label>عمق هر سطح قیمت <output data-o="d">۴</output> واحد<input data-i="d" type="range" min="1" max="10" value="4"></label>
      <label>معامله دیگر بازار (قیمت مرجع VWAP) <output data-o="mp">۹۸</output><input data-i="mp" type="range" min="94" max="106" value="98"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const q = +stage.querySelector('[data-i="q"]').value;
    const d = +stage.querySelector('[data-i="d"]').value;
    const mp = +stage.querySelector('[data-i="mp"]').value;
    stage.querySelector('[data-o="q"]').textContent = fa(q);
    stage.querySelector('[data-o="d"]').textContent = fa(d);
    stage.querySelector('[data-o="mp"]').textContent = fa(mp);
    const levels = Array.from({ length: 6 }, (_, i) => ({ p: 100 + i, q: d + (i % 2) }));
    const res = executeMarket(levels, q);
    const refPrice = levels[0].p;
    const slip = (res.avgPrice ?? refPrice) - refPrice;
    const slipPct = slip / refPrice * 100;
    const otherVol = 10;
    const marketVwap = (res.cost + otherVol * mp) / (res.filled + otherVol);
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["اجرا شده", `${fa(res.filled)} از ${fa(q)}`],
        ["میانگین وزنی قیمت اجرا", fa(res.avgPrice)],
        ["لغزش نسبت به بهترین Ask (۱۰۰)", `+${fa(slip)} (${fa(slipPct)}٪)`, slip > 1.5 ? "lab-bad" : ""],
        ["VWAP کل بازار (با ۱۰ واحد در " + fa(mp) + ")", fa(marketVwap)]
      ]) +
      (res.unfilled > 0 ? `<div class="lab-warn">هشدار نقدینگی: ${fa(res.unfilled)} واحد از سفارش به دلیل پایان عمق دفتر اجرا نشد!</div>` : "") +
      `<div class="svg-wrap">${svgBarChart({
        items: levels.map(l => {
          const hit = res.fills.find(f => f.price === l.p);
          return { label: fa(l.p), value: hit ? hit.quantity : 0, color: hit ? "var(--brand)" : "var(--line)" };
        }),
        yLabel: "مقدار مصرف‌شده در هر سطح"
      })}</div>` +
      tableHTML(
        ["قیمت سطح", "موجودی سطح", "مقدار اجراشده", "ارزش این بخش"],
        levels.map(l => {
          const hit = res.fills.find(f => f.price === l.p);
          const fq = hit ? hit.quantity : 0;
          return [fa(l.p), fa(l.q), fa(fq), fa(fq * l.p)];
        })
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-09: هزینه و سربه‌سر — متصل به breakEven با اسپرد، کارمزد ورود/خروج و لغزش
function lab09(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>قیمت میانی ورود <output data-o="entry">۱۰۰</output><input data-i="entry" type="range" min="50" max="200" step="5" value="100"></label>
      <label>اسپرد خرید/فروش <output data-o="sp">۰٫۴</output> واحد<input data-i="sp" type="range" min="0" max="3" step="0.1" value="0.4"></label>
      <label>کارمزد ورود (٪) <output data-o="f1">۰٫۱</output>٪<input data-i="f1" type="range" min="0" max="0.6" step="0.05" value="0.1"></label>
      <label>کارمزد خروج (٪) <output data-o="f2">۰٫۱</output>٪<input data-i="f2" type="range" min="0" max="0.6" step="0.05" value="0.1"></label>
      <label>لغزش هر طرف <output data-o="sl">۰٫۲</output> واحد<input data-i="sl" type="range" min="0" max="2" step="0.1" value="0.2"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const entry = +stage.querySelector('[data-i="entry"]').value;
    const spread = +stage.querySelector('[data-i="sp"]').value;
    const f1 = +stage.querySelector('[data-i="f1"]').value / 100;
    const f2 = +stage.querySelector('[data-i="f2"]').value / 100;
    const sl = +stage.querySelector('[data-i="sl"]').value;
    stage.querySelector('[data-o="entry"]').textContent = fa(entry);
    stage.querySelector('[data-o="sp"]').textContent = fa(spread);
    stage.querySelector('[data-o="f1"]').textContent = fa(f1 * 100);
    stage.querySelector('[data-o="f2"]').textContent = fa(f2 * 100);
    stage.querySelector('[data-o="sl"]').textContent = fa(sl);
    const be = breakEven({ entry, feeRate: f1, exitFeeRate: f2, slippage: sl, exitSlippage: sl, spread, side: "buy" });
    const diff = be - entry;
    const diffPct = diff / entry * 100;
    const buyExec = entry + spread / 2 + sl;
    const feeCost = buyExec * f1 + (be - spread / 2 - sl) * f2;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["قیمت لازم برای سربه‌سر شدن (سود صفر)", fa(be, 3)],
        ["رشد لازم فقط برای سربه‌سر", `+${fa(diffPct, 2)}٪`, diffPct > 1 ? "lab-bad" : ""],
        ["کل هزینه خرید و فروش (هر واحد)", fa(diff, 3)],
        ["قیمت تمام‌شده واقعی خرید", fa(buyExec, 2)]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "اسپرد کامل", value: spread, color: "var(--warn)" },
          { label: "لغزش ورود+خروج", value: sl * 2, color: "var(--bad)" },
          { label: "کارمزد ورود+خروج", value: feeCost, color: "var(--brand2)" },
          { label: "جمع فاصله سربه‌سر", value: diff, color: "var(--brand)" }
        ],
        yLabel: "واحد قیمت"
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-10: زیان و جبران — منحنی غیرخطی ۵٪ تا ۸۰٪ بدون کنترل بی‌ربط
function lab10(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>درصد افت سرمایه (زیان) <output data-o="loss">۲۰</output>٪<input data-i="loss" type="range" min="5" max="80" step="5" value="20"></label>
      <label>سرمایه اولیه <output data-o="cap">۱٬۰۰۰</output> واحد<input data-i="cap" type="range" min="100" max="5000" step="100" value="1000"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const lossPct = +stage.querySelector('[data-i="loss"]').value;
    const cap = +stage.querySelector('[data-i="cap"]').value;
    stage.querySelector('[data-o="loss"]').textContent = fa(lossPct);
    stage.querySelector('[data-o="cap"]').textContent = fa(cap);
    const L = lossPct / 100;
    const recPct = recovery(L) * 100;
    const after = cap * (1 - L);
    const xs = Array.from({ length: 16 }, (_, i) => (i + 1) * 5);
    const ys = xs.map(x => recovery(x / 100) * 100);
    const idx = xs.indexOf(lossPct);
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["درصد افت", `${fa(lossPct)}٪`, "lab-bad"],
        ["سرمایه پس از افت", fa(after)],
        ["رشد لازم برای بازگشت به مبدا", `+${fa(recPct)}٪`, recPct >= 100 ? "lab-bad" : "lab-good"],
        ["چند برابر افت باید رشد کند؟", `${fa(recPct / lossPct)} برابر`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "رشد لازم برای جبران (٪)", values: ys, color: "var(--bad)" },
          { name: "خط متقارن (رشد = افت)", values: xs, color: "var(--muted)", dashed: true }
        ],
        xLabels: xs.map(x => fa(x) + "٪"),
        yLabel: "رشد لازم (٪)",
        xLabel: "درصد زیان",
        markers: idx >= 0 ? [{ xIndex: idx, y: recPct, label: `افت ${fa(lossPct)}٪ ← رشد ${fa(recPct)}٪`, color: "var(--brand)" }] : []
      })}</div>` +
      tableHTML(
        ["درصد افت", "ارزش باقی‌مانده (از ۱۰۰)", "رشد لازم برای جبران"],
        [10, 20, 30, 50, 75, 80].map(x => [fa(x) + "٪", fa(100 - x), fa(recovery(x / 100) * 100) + "٪"])
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

export const lesson2Labs = {
  "lab-06": lab06,
  "lab-07": lab07,
  "lab-08": lab08,
  "lab-09": lab09,
  "lab-10": lab10
};
