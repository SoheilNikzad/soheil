import { series } from "../../../core/market-engine.js";
import { total, weights, mark, rebalance, drawdowns, compounded } from "../../../core/portfolio-engine.js";
import { simulate } from "../../../core/risk-engine.js";
import { fa, esc, svgLineChart, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-16: Mark-to-Market روزانه — تفکیک سود و زیان تحقق‌یافته و تحقق‌نیافته با داستان زنده
function lab16(stage) {
  const prices = [100, 104, 98, 92, 90, 95, 103, 97, 94, 106];
  stage.innerHTML = `
    <div class="controls">
      <label>تعداد واحد خریداری‌شده در روز ۱ (قیمت ۱۰۰) <output data-o="qty">۶</output><input data-i="qty" type="range" min="2" max="12" value="6"></label>
      <label>در کدام روز بخشی از دارایی را بفروشی؟ <output data-o="day">روز ۵ (قیمت ۹۰)</output><input data-i="day" type="range" min="2" max="9" value="5"></label>
      <label>تعداد واحد فروخته‌شده در آن روز <output data-o="sell">۲</output><input data-i="sell" type="range" min="0" max="6" value="2"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const qty = +stage.querySelector('[data-i="qty"]').value;
    const sellDay = +stage.querySelector('[data-i="day"]').value;
    const sellEl = stage.querySelector('[data-i="sell"]');
    sellEl.max = String(qty);
    if (+sellEl.value > qty) sellEl.value = String(qty);
    const sold = +sellEl.value;
    const entry = 100, sellPrice = prices[sellDay - 1], endPrice = prices.at(-1);
    stage.querySelector('[data-o="qty"]').textContent = `${fa(qty)} واحد`;
    stage.querySelector('[data-o="day"]').textContent = `روز ${fa(sellDay)} (قیمت ${fa(sellPrice)})`;
    stage.querySelector('[data-o="sell"]').textContent = `${fa(sold)} واحد`;
    const realized = sold * (sellPrice - entry);
    const rem = qty - sold;
    const unrealized = rem * (endPrice - entry);
    const cashInHand = sold * sellPrice;
    const endTotal = cashInHand + rem * endPrice;
    const eq = prices.map((p, idx) => {
      const d = idx + 1;
      if (d < sellDay) return qty * p;
      return cashInHand + rem * p;
    });
    const signed = n => (n > 0 ? "+" : "") + fa(n);
    const story = sold > 0
      ? `<b>داستان این نمودار:</b> روز ۱ تعداد <b>${fa(qty)}</b> واحد در قیمت ۱۰۰ خریدی (پول اولیه: <b>${fa(qty * entry)}</b>). در <b>روز ${fa(sellDay)}</b> (قیمت <b>${fa(sellPrice)}</b>)، تعداد <b>${fa(sold)}</b> واحد را فروختی؛ <b>${fa(cashInHand)}</b> واحد نقد شد و نتیجهٔ قطعی (تحقق‌یافته) آن <b>${signed(realized)}</b> ثبت شد. در <b>روز ۱۰</b> (قیمت <b>${fa(endPrice)}</b>)، برای <b>${fa(rem)}</b> واحد باقی‌مانده سود/زیان روی کاغذ (تحقق‌نیافته) برابر <b>${signed(unrealized)}</b> است؛ پس ارزش کل روز (نقد + دارایی) شده <b>${fa(endTotal)}</b>.`
      : `<b>داستان این نمودار:</b> روز ۱ تعداد <b>${fa(qty)}</b> واحد در قیمت ۱۰۰ خریدی (پول اولیه: <b>${fa(qty * entry)}</b>) و تا روز ۱۰ هیچ فروشی انجام ندادی؛ بنابراین سود/زیان قطعی صفر است و کل تغییر ارزش (<b>${signed(unrealized)}</b>) روی کاغذ (تحقق‌نیافته) است.`;

    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["پول اولیه خرید (روز ۱)", fa(qty * entry)],
        [`سود/زیان قطعی (فروش روز ${fa(sellDay)})`, signed(realized), realized > 0 ? "lab-good" : realized < 0 ? "lab-bad" : ""],
        ["سود/زیان روی کاغذ (روز ۱۰)", signed(unrealized), unrealized > 0 ? "lab-good" : unrealized < 0 ? "lab-bad" : ""],
        ["جمع کل سود/زیان (نقد + باز)", signed(realized + unrealized), realized + unrealized >= 0 ? "lab-good" : "lab-bad"]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "ارزش روزانه کل (نقد + دارایی)", values: eq, color: "var(--brand)" },
          { name: "پول اولیه خرید", values: prices.map(() => qty * entry), color: "var(--muted)", dashed: true }
        ],
        xLabels: prices.map((_, i) => `روز ${fa(i + 1)}`),
        yLabel: "ارزش کل (واحد)",
        markers: sold > 0 ? [{ xIndex: sellDay - 1, y: eq[sellDay - 1], label: `فروش ${fa(sold)} در ${fa(sellPrice)}`, color: "var(--warn)" }] : []
      })}</div>` +
      `<p class="lab-note">${story}</p>` +
      tableHTML(
        ["روز", ...prices.map((_, i) => `روز ${fa(i + 1)}`)],
        [["قیمت روز بازار", ...prices.map(p => fa(p))]]
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-17: رانش وزن‌ها (Drift) — تغییر وزن بدون معامله در ۳ دارایی
function lab17(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>بازده دارایی اول (هدف ۵۰٪) <output data-o="r1">۳۰</output>٪<input data-i="r1" type="range" min="-40" max="60" step="5" value="30"></label>
      <label>بازده دارایی دوم (هدف ۳۰٪) <output data-o="r2">-۱۰</output>٪<input data-i="r2" type="range" min="-40" max="60" step="5" value="-10"></label>
      <label>بازده دارایی سوم (هدف ۲۰٪) <output data-o="r3">۵</output>٪<input data-i="r3" type="range" min="-40" max="60" step="5" value="5"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const rets = ["r1", "r2", "r3"].map(k => +stage.querySelector(`[data-i="${k}"]`).value / 100);
    ["r1", "r2", "r3"].forEach((k, i) => stage.querySelector(`[data-o="${k}"]`).textContent = fa(rets[i] * 100));
    const target = [0.5, 0.3, 0.2];
    const start = target.map(w => w * 1000);
    const end = mark(start, rets);
    const curW = weights(end);
    const drifts = curW.map((w, i) => (w - target[i]) * 100);
    const maxDrift = Math.max(...drifts.map(Math.abs));
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["ارزش کل جدید", fa(total(end))],
        ["بیشترین فاصله از وزن هدف (Drift)", `${fa(maxDrift)} واحد٪`, maxDrift > 5 ? "lab-bad" : "lab-good"],
        ["وضعیت آستانه ۵٪", maxDrift > 5 ? "نیازمند بررسی تراز مجدد" : "در محدوده قابل قبول"]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "رانش دارایی ۱", value: drifts[0], color: drifts[0] >= 0 ? "var(--brand)" : "var(--bad)" },
          { label: "رانش دارایی ۲", value: drifts[1], color: drifts[1] >= 0 ? "var(--brand2)" : "var(--bad)" },
          { label: "رانش دارایی ۳", value: drifts[2], color: drifts[2] >= 0 ? "var(--good)" : "var(--bad)" }
        ],
        yLabel: "رانش وزن (واحد درصد)"
      })}</div>` +
      tableHTML(
        ["دارایی", "وزن هدف", "ارزش جدید", "وزن جدید", "رانش (Drift)"],
        ["دارایی ۱", "دارایی ۲", "دارایی ۳"].map((n, i) => [n, `${fa(target[i] * 100)}٪`, fa(end[i]), `${fa(curW[i] * 100)}٪`, `${drifts[i] >= 0 ? "+" : ""}${fa(drifts[i])} واحد٪`])
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-18: تراز مجدد و هزینه — نمایش صریح نرخ کارمزد دوطرفه و معامله دقیق خرید/فروش (تطابق با تمرین درس ۴)
function lab18(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>وزن هدف دارایی اول <output data-o="w">۶۰</output>٪<input data-i="w" type="range" min="20" max="80" step="5" value="60"></label>
      <label>بازده دارایی اول <output data-o="r1">۲۵</output>٪<input data-i="r1" type="range" min="-40" max="60" step="5" value="25"></label>
      <label>بازده دارایی دوم <output data-o="r2">-۵</output>٪<input data-i="r2" type="range" min="-40" max="60" step="5" value="-5"></label>
      <label>نرخ کارمزد هر طرف معامله <output data-o="fee">۰٫۲</output>٪<input data-i="fee" type="range" min="0" max="1" step="0.05" value="0.2"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const w = +stage.querySelector('[data-i="w"]').value / 100;
    const r1 = +stage.querySelector('[data-i="r1"]').value / 100;
    const r2 = +stage.querySelector('[data-i="r2"]').value / 100;
    const fee = +stage.querySelector('[data-i="fee"]').value / 100;
    stage.querySelector('[data-o="w"]').textContent = fa(w * 100);
    stage.querySelector('[data-o="r1"]').textContent = fa(r1 * 100);
    stage.querySelector('[data-o="r2"]').textContent = fa(r2 * 100);
    stage.querySelector('[data-o="fee"]').textContent = fa(fee * 100);
    const start = [1000 * w, 1000 * (1 - w)];
    const moved = mark(start, [r1, r2]);
    const gross = total(moved);
    const rb = rebalance(moved, [w, 1 - w], fee);
    const driftedW = weights(moved);
    const leg = Math.abs(rb.trades[0]);
    const dir = rb.trades[0] < 0 ? `فروش ${fa(leg)} از دارایی ۱ و خرید ${fa(leg)} از دارایی ۲` : `فروش ${fa(leg)} از دارایی ۲ و خرید ${fa(leg)} از دارایی ۱`;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["ارزش پیش از تراز", fa(gross)],
        ["حجم کل معاملات (فروش + خرید)", fa(rb.twoWayVolume)],
        ["کارمزد دوطرفه (" + fa(fee * 100) + "٪ هر طرف)", fa(rb.twoWayCost, 3), "lab-bad"],
        ["ارزش خالص پس از تراز", fa(total(rb.values))]
      ]) +
      `<p class="result">${esc(dir)}</p>` +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "وزن هدف ۱", value: w * 100, color: "var(--muted)" },
          { label: "وزن رانش‌یافته ۱", value: driftedW[0] * 100, color: "var(--warn)" },
          { label: "وزن هدف ۲", value: (1 - w) * 100, color: "var(--muted)" },
          { label: "وزن رانش‌یافته ۲", value: driftedW[1] * 100, color: "var(--brand2)" }
        ],
        yLabel: "وزن (٪)"
      })}</div>` +
      tableHTML(
        ["دارایی", "ابتدا", "پس از تغییر قیمت", "مقدار هدف (پیش از هزینه)", "معامله لازم", "ارزش نهایی پس از کارمزد"],
        [0, 1].map(i => [`دارایی ${fa(i + 1)}`, fa(start[i]), fa(moved[i]), fa(gross * (i ? 1 - w : w)), `${rb.trades[i] >= 0 ? "+" : ""}${fa(rb.trades[i])}`, fa(rb.values[i])])
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-19: منحنی سرمایه و Drawdown — رفع کامل کنترل‌های مرده؛ دو نمودار هم‌زمان Equity و Drawdown
function lab19(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>نرخ برد مسیر <output data-o="p">۵۵</output>٪<input data-i="p" type="range" min="30" max="75" value="55"></label>
      <label>ریسک هر گام <output data-o="r">۲</output>٪<input data-i="r" type="range" min="0.5" max="6" step="0.5" value="2"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const p = +stage.querySelector('[data-i="p"]').value / 100;
    const r = +stage.querySelector('[data-i="r"]').value / 100;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="p"]').textContent = fa(p * 100);
    stage.querySelector('[data-o="r"]').textContent = fa(r * 100);
    const path = simulate({ seed, trades: 28, winRate: p, win: 1.4, loss: 1, risk: r, capital: 1000 });
    const dds = drawdowns(path).map(d => d * 100);
    const peaks = [];
    let pk = -Infinity;
    for (const v of path) { pk = Math.max(pk, v); peaks.push(pk); }
    const maxDD = Math.min(...dds);
    const maxIdx = dds.indexOf(maxDD);
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["ارزش پایانی", fa(path.at(-1)), path.at(-1) >= 1000 ? "lab-good" : "lab-bad"],
        ["بالاترین قله (Peak)", fa(Math.max(...path))],
        ["بیشینه افت از قله (Max DD)", `${fa(maxDD)}٪`, "lab-bad"],
        ["گام وقوع بدترین افت", `گام ${fa(maxIdx)}`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "منحنی سرمایه", values: path, color: "var(--brand)" },
          { name: "قله جاری (Peakₜ)", values: peaks, color: "var(--good)", dashed: true }
        ],
        xLabels: path.map((_, i) => fa(i)),
        yLabel: "ارزش سرمایه"
      })}</div>` +
      `<div class="svg-wrap">${svgLineChart({
        series: [{ name: "افت از قله (Drawdown ٪)", values: dds, color: "var(--bad)" }],
        xLabels: dds.map((_, i) => fa(i)),
        yLabel: "درصد افت",
        markers: [{ xIndex: maxIdx, y: maxDD, label: `Max DD: ${fa(maxDD)}٪`, color: "var(--bad)" }]
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-20: ساده در برابر مرکب — ۳ دوره مستقل با نمایش هم‌زمان جمع ساده، بازده مرکب و مسیر سرمایه
function lab20(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>بازده دوره ۱ <output data-o="r1">۲۰</output>٪<input data-i="r1" type="range" min="-50" max="60" step="5" value="20"></label>
      <label>بازده دوره ۲ <output data-o="r2">-۲۰</output>٪<input data-i="r2" type="range" min="-50" max="60" step="5" value="-20"></label>
      <label>بازده دوره ۳ <output data-o="r3">۱۰</output>٪<input data-i="r3" type="range" min="-50" max="60" step="5" value="10"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const rs = ["r1", "r2", "r3"].map(k => +stage.querySelector(`[data-i="${k}"]`).value / 100);
    ["r1", "r2", "r3"].forEach((k, i) => stage.querySelector(`[data-o="${k}"]`).textContent = fa(rs[i] * 100));
    const simplePct = rs.reduce((a, b) => a + b, 0) * 100;
    const compPct = compounded(rs) * 100;
    const path = [100];
    const simplePath = [100];
    let acc = 0;
    for (const r of rs) {
      path.push(path.at(-1) * (1 + r));
      acc += r;
      simplePath.push(100 * (1 + acc));
    }
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["جمع ساده درصدها (غلط برای مرکب)", `${fa(simplePct)}٪`],
        ["بازده مرکب واقعی", `${fa(compPct)}٪`, compPct >= 0 ? "lab-good" : "lab-bad"],
        ["اختلاف مرکب با جمع ساده", `${fa(compPct - simplePct)} واحد٪`],
        ["ارزش نهایی از مبنای ۱۰۰", fa(path.at(-1))]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "مسیر واقعی (مرکب)", values: path, color: "var(--brand)" },
          { name: "تخمین جمع ساده", values: simplePath, color: "var(--warn)", dashed: true }
        ],
        xLabels: ["شروع", "دوره ۱", "دوره ۲", "دوره ۳"],
        yLabel: "ارزش سرمایه"
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-21: پرتفوی و Benchmark — مقایسه هم‌بازه و هم‌مبنا (شروع ۱۰۰) با کارمزد و اختلاف عملکرد (Alpha)
function lab21(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>میزان حساسیت سبد نسبت به بازار (بتا) <output data-o="beta">۱٫۲</output><input data-i="beta" type="range" min="0.5" max="1.8" step="0.1" value="1.2"></label>
      <label>کارمزد و هزینه دوره‌ای سبد <output data-o="drag">۰٫۲</output>٪<input data-i="drag" type="range" min="0" max="1" step="0.1" value="0.2"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const beta = +stage.querySelector('[data-i="beta"]').value;
    const drag = +stage.querySelector('[data-i="drag"]').value / 100;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="beta"]').textContent = fa(beta);
    stage.querySelector('[data-o="drag"]').textContent = fa(drag * 100);
    const benchSeries = series({ seed, start: 100, steps: 26, drift: 0.004, vol: 0.03 });
    const extra = series({ seed: seed + 17, start: 100, steps: 26, drift: 0.001, vol: 0.015 });
    const bench = [100], port = [100];
    for (let i = 1; i < benchSeries.length; i++) {
      const rb = benchSeries[i].p / benchSeries[i - 1].p - 1;
      const re = extra[i].p / extra[i - 1].p - 1;
      const rp = beta * rb + 0.5 * re - drag;
      bench.push(bench.at(-1) * (1 + rb));
      port.push(port.at(-1) * (1 + rp));
    }
    const retB = bench.at(-1) - 100, retP = port.at(-1) - 100;
    const ddB = Math.min(...drawdowns(bench)) * 100, ddP = Math.min(...drawdowns(port)) * 100;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["بازده پرتفوی (مبنا ۱۰۰)", `${fa(retP)}٪`, retP >= 0 ? "lab-good" : "lab-bad"],
        ["بازده Benchmark", `${fa(retB)}٪`],
        ["اختلاف عملکرد (پرتفوی − معیار)", `${fa(retP - retB)} واحد٪`, retP >= retB ? "lab-good" : "lab-bad"],
        ["بیشینه افت پرتفوی / معیار", `${fa(ddP)}٪ / ${fa(ddB)}٪`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "پرتفوی", values: port, color: "var(--brand)" },
          { name: "Benchmark (شاخص معیار)", values: bench, color: "var(--good)", dashed: true }
        ],
        xLabels: bench.map((_, i) => fa(i)),
        yLabel: "مقایسه از نقطه شروع یکسان (۱۰۰)",
        xLabel: "دوره"
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

export const lesson4Labs = {
  "lab-16": lab16,
  "lab-17": lab17,
  "lab-18": lab18,
  "lab-19": lab19,
  "lab-20": lab20,
  "lab-21": lab21
};
