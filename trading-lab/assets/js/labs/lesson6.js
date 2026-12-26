import { drawdowns } from "../../../core/portfolio-engine.js";
import { expectancy, positionSize, simulate } from "../../../core/risk-engine.js";
import { fa, esc, svgLineChart, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-28: احتمال و توالی — مقایسه هم‌زمان ۳ مسیر با Seedهای متفاوت و احتمال یکسان
function lab28(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>نرخ برد (احتمال) <output data-o="p">۵۵</output>٪<input data-i="p" type="range" min="20" max="80" value="55"></label>
      <label>تعداد معامله <output data-o="n">۳۰</output><input data-i="n" type="range" min="15" max="60" step="5" value="30"></label>
      <label>Seed پایه <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const p = +stage.querySelector('[data-i="p"]').value / 100;
    const trades = +stage.querySelector('[data-i="n"]').value;
    const s1 = +stage.querySelector('[data-i="seed"]').value || 42;
    const s2 = s1 + 31, s3 = s1 + 73;
    stage.querySelector('[data-o="p"]').textContent = fa(p * 100);
    stage.querySelector('[data-o="n"]').textContent = fa(trades);
    const p1 = simulate({ seed: s1, trades, winRate: p, win: 1.5, loss: 1, risk: 0.02, capital: 1000 });
    const p2 = simulate({ seed: s2, trades, winRate: p, win: 1.5, loss: 1, risk: 0.02, capital: 1000 });
    const p3 = simulate({ seed: s3, trades, winRate: p, win: 1.5, loss: 1, risk: 0.02, capital: 1000 });
    const ends = [p1.at(-1), p2.at(-1), p3.at(-1)];
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        [`پایان مسیر Seed ${fa(s1)}`, fa(ends[0]), ends[0] >= 1000 ? "lab-good" : "lab-bad"],
        [`پایان مسیر Seed ${fa(s2)}`, fa(ends[1]), ends[1] >= 1000 ? "lab-good" : "lab-bad"],
        [`پایان مسیر Seed ${fa(s3)}`, fa(ends[2]), ends[2] >= 1000 ? "lab-good" : "lab-bad"],
        ["دامنه پراکندگی نتیجه نهایی", `${fa(Math.min(...ends))} تا ${fa(Math.max(...ends))}`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: `مسیر ۱ (Seed ${fa(s1)})`, values: p1, color: "var(--brand)" },
          { name: `مسیر ۲ (Seed ${fa(s2)})`, values: p2, color: "var(--good)" },
          { name: `مسیر ۳ (Seed ${fa(s3)})`, values: p3, color: "var(--warn)", dashed: true }
        ],
        xLabels: p1.map((_, i) => fa(i)),
        yLabel: "سرمایه",
        xLabel: "شماره معامله"
      })}</div>` +
      `<p class="lab-note">هر سه مسیر دقیقاً احتمال برد، نسبت سود/زیان (۱٫۵ به ۱) و ریسک ۲٪ یکسان دارند؛ تفاوت نتیجه فقط ناشی از تصادفی بودن ترتیب بردها و باخت‌هاست.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-29: امید ریاضی — کنترل کامل نرخ برد، میانگین برد، میانگین باخت و هزینه هر معامله (تطابق با تمرین درس ۶)
function lab29(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>نرخ برد P(win) <output data-o="p">۴۰</output>٪<input data-i="p" type="range" min="10" max="90" step="5" value="40"></label>
      <label>میانگین برد (AvgWin) <output data-o="w">۳</output><input data-i="w" type="range" min="0.5" max="5" step="0.25" value="3"></label>
      <label>میانگین باخت (قدر مطلق AvgLoss) <output data-o="l">۱</output><input data-i="l" type="range" min="0.5" max="4" step="0.25" value="1"></label>
      <label>هزینه هر معامله (کارمزد+لغزش) <output data-o="c">۰٫۱</output><input data-i="c" type="range" min="0" max="1" step="0.05" value="0.1"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const p = +stage.querySelector('[data-i="p"]').value / 100;
    const w = +stage.querySelector('[data-i="w"]').value;
    const l = +stage.querySelector('[data-i="l"]').value;
    const c = +stage.querySelector('[data-i="c"]').value;
    stage.querySelector('[data-o="p"]').textContent = fa(p * 100);
    stage.querySelector('[data-o="w"]').textContent = fa(w);
    stage.querySelector('[data-o="l"]').textContent = fa(l);
    stage.querySelector('[data-o="c"]').textContent = fa(c);
    const grossE = expectancy(p, w, l);
    const netE = grossE - c;
    const beWinRate = (l + c) / (w + l) * 100;
    const rates = [20, 30, 40, 50, 60, 70, 80];
    const curve = rates.map(r => expectancy(r / 100, w, l) - c);
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["امید ریاضی ناخالص", fa(grossE, 3), grossE >= 0 ? "lab-good" : "lab-bad"],
        ["امید ریاضی خالص (پس از هزینه)", fa(netE, 3), netE >= 0 ? "lab-good" : "lab-bad"],
        ["نرخ برد سربه‌سر لازم", `${fa(beWinRate)}٪`],
        ["میانگین نظری ۱۰۰ معامله", fa(netE * 100)]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "سهم برد P×AvgWin", value: p * w, color: "var(--good)" },
          { label: "سهم باخت −(1−P)×AvgLoss", value: -(1 - p) * l, color: "var(--bad)" },
          { label: "هزینه −Cost", value: -c, color: "var(--warn)" },
          { label: "امید خالص E", value: netE, color: netE >= 0 ? "var(--brand)" : "var(--bad)" }
        ],
        yLabel: "واحد در هر معامله"
      })}</div>` +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "امید خالص بر حسب نرخ برد", values: curve, color: "var(--brand)" },
          { name: "خط صفر (سربه‌سر)", values: rates.map(() => 0), color: "var(--muted)", dashed: true }
        ],
        xLabels: rates.map(r => fa(r) + "٪"),
        yLabel: "امید خالص",
        xLabel: "نرخ برد"
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-30: اندازه موقعیت — کنترل سرمایه، ریسک، قیمت ورود و حد زیان + هشدار سقف سرمایه بدون اهرم
function lab30(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>سرمایه کل <output data-o="cap">۱٬۰۰۰</output><input data-i="cap" type="range" min="200" max="5000" step="100" value="1000"></label>
      <label>ریسک مجاز معامله <output data-o="rk">۱</output>٪<input data-i="rk" type="range" min="0.5" max="5" step="0.5" value="1"></label>
      <label>قیمت ورود <output data-o="ent">۱۰۰</output><input data-i="ent" type="range" min="20" max="500" step="10" value="100"></label>
      <label>فاصله حد زیان (واحد قیمت) <output data-o="sl">۵</output><input data-i="sl" type="range" min="0.5" max="30" step="0.5" value="5"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const cap = +stage.querySelector('[data-i="cap"]').value;
    const rk = +stage.querySelector('[data-i="rk"]').value / 100;
    const ent = +stage.querySelector('[data-i="ent"]').value;
    const sl = +stage.querySelector('[data-i="sl"]').value;
    stage.querySelector('[data-o="cap"]').textContent = fa(cap);
    stage.querySelector('[data-o="rk"]').textContent = fa(rk * 100);
    stage.querySelector('[data-o="ent"]').textContent = fa(ent);
    stage.querySelector('[data-o="sl"]').textContent = fa(sl);
    const budget = cap * rk;
    const rawSize = positionSize(cap, rk, sl);
    const maxNoLev = cap / ent;
    const capped = rawSize > maxNoLev;
    const finalSize = Math.min(rawSize, maxNoLev);
    const notional = finalSize * ent;
    const actualRisk = finalSize * sl;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["بودجه ریسک مجاز", `${fa(budget)} واحد`],
        ["تعداد واحد پیشنهادی فرمول", `${fa(rawSize)} واحد`],
        ["حداکثر تعداد مجاز بدون اهرم (لوریج)", `${fa(finalSize)} واحد`, capped ? "lab-bad" : "lab-good"],
        ["کل پولی که درگیر معامله می‌شود", `${fa(notional)} (${fa(notional / cap * 100)}٪ سرمایه)`]
      ]) +
      (capped ? `<div class="lab-warn">هشدار سقف سرمایه: اندازه نظری (${fa(rawSize)} واحد × ${fa(ent)} = ${fa(rawSize * ent)}) از کل سرمایه (${fa(cap)}) بیشتر است! در بازار بدون اهرم حداکثر ${fa(maxNoLev)} واحد می‌توان خرید و ریسک واقعی به ${fa(actualRisk)} واحد محدود می‌شود.</div>` : "") +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "ارزش موقعیت مجاز", value: notional, color: "var(--brand)" },
          { label: "نقد آزاد باقی‌مانده", value: Math.max(0, cap - notional), color: "var(--good)" },
          { label: "حداکثر زیان روی حد زیان", value: actualRisk, color: "var(--bad)" }
        ],
        yLabel: "واحد پول"
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-31: زیان‌های متوالی — احتمال نظری توالی باخت + اثر درصد ریسک روی افت سرمایه
function lab31(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>نرخ برد راهبرد <output data-o="p">۵۵</output>٪<input data-i="p" type="range" min="30" max="75" value="55"></label>
      <label>تعداد باخت پشت‌سرهم <output data-o="k">۵</output><input data-i="k" type="range" min="2" max="12" value="5"></label>
      <label>Seed (شبیه‌سازی ۶۰ معامله) <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const p = +stage.querySelector('[data-i="p"]').value / 100;
    const k = +stage.querySelector('[data-i="k"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="p"]').textContent = fa(p * 100);
    stage.querySelector('[data-o="k"]').textContent = fa(k);
    const lossP = 1 - p;
    const streakProb = Math.pow(lossP, k) * 100;
    const risks = [0.01, 0.02, 0.05, 0.10];
    const paths = risks.map(r => simulate({ seed, trades: 60, winRate: p, win: 1.4, loss: 1, risk: r, capital: 1000 }));
    const maxStreak = (() => {
      let cur = 0, mx = 0;
      const base = paths[0];
      for (let i = 1; i < base.length; i++) {
        if (base[i] < base[i - 1]) { cur++; mx = Math.max(mx, cur); } else cur = 0;
      }
      return mx;
    })();
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        [`شانس وقوع ${fa(k)} باخت پشت‌سرهم`, `${fa(streakProb, 3)}٪`],
        ["بیشترین باخت پیاپی مشاهده‌شده (۶۰ معامله)", `${fa(maxStreak)} بار`, maxStreak >= 5 ? "lab-bad" : ""],
        ["افت پس از " + fa(k) + " باخت با ریسک ۲٪", `${fa((1 - Math.pow(0.98, k)) * 100)}٪`],
        ["افت پس از " + fa(k) + " باخت با ریسک ۱۰٪", `${fa((1 - Math.pow(0.90, k)) * 100)}٪`, "lab-bad"]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "ریسک ۱٪", values: paths[0], color: "var(--good)" },
          { name: "ریسک ۲٪", values: paths[1], color: "var(--brand)" },
          { name: "ریسک ۵٪", values: paths[2], color: "var(--warn)" },
          { name: "ریسک ۱۰٪", values: paths[3], color: "var(--bad)", dashed: true }
        ],
        xLabels: paths[0].map((_, i) => fa(i)),
        yLabel: "سرمایه",
        xLabel: "شماره معامله"
      })}</div>` +
      tableHTML(
        ["درصد ریسک", `افت پس از ${fa(k)} باخت پیاپی`, "بیشینه افت در ۶۰ معامله (Max DD)", "سرمایه نهایی"],
        risks.map((r, i) => [
          `${fa(r * 100)}٪`,
          `−${fa((1 - Math.pow(1 - r, k)) * 100)}٪`,
          `${fa(Math.min(...drawdowns(paths[i])) * 100)}٪`,
          fa(paths[i].at(-1))
        ])
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-32: مقایسه استراتژی‌ها — دو استراتژی متفاوت روی سناریوی تصادفی یکسان
function lab32(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>نرخ برد راهبرد الف <output data-o="pa">۴۰</output>٪<input data-i="pa" type="range" min="20" max="85" step="5" value="40"></label>
      <label>برد متوسط الف (باخت=۱) <output data-o="wa">۳</output><input data-i="wa" type="range" min="0.5" max="4" step="0.25" value="3"></label>
      <label>نرخ برد راهبرد ب <output data-o="pb">۷۰</output>٪<input data-i="pb" type="range" min="20" max="85" step="5" value="70"></label>
      <label>برد متوسط ب (باخت=۱) <output data-o="wb">۰٫۵</output><input data-i="wb" type="range" min="0.25" max="4" step="0.25" value="0.5"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const pa = +stage.querySelector('[data-i="pa"]').value / 100;
    const wa = +stage.querySelector('[data-i="wa"]').value;
    const pb = +stage.querySelector('[data-i="pb"]').value / 100;
    const wb = +stage.querySelector('[data-i="wb"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="pa"]').textContent = fa(pa * 100);
    stage.querySelector('[data-o="wa"]').textContent = fa(wa);
    stage.querySelector('[data-o="pb"]').textContent = fa(pb * 100);
    stage.querySelector('[data-o="wb"]').textContent = fa(wb);
    const eqA = simulate({ seed, trades: 40, winRate: pa, win: wa, loss: 1, risk: 0.02, capital: 1000 });
    const eqB = simulate({ seed, trades: 40, winRate: pb, win: wb, loss: 1, risk: 0.02, capital: 1000 });
    const eA = expectancy(pa, wa, 1), eB = expectancy(pb, wb, 1);
    const ddA = Math.min(...drawdowns(eqA)) * 100, ddB = Math.min(...drawdowns(eqB)) * 100;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["امید ریاضی الف", `${fa(eA)}R`, eA > 0 ? "lab-good" : "lab-bad"],
        ["امید ریاضی ب", `${fa(eB)}R`, eB > 0 ? "lab-good" : "lab-bad"],
        ["پایان مسیر الف / Max DD", `${fa(eqA.at(-1))} (${fa(ddA)}٪)`],
        ["پایان مسیر ب / Max DD", `${fa(eqB.at(-1))} (${fa(ddB)}٪)`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: `راهبرد الف (برد ${fa(pa * 100)}٪ / ${fa(wa)}R)`, values: eqA, color: "var(--brand)" },
          { name: `راهبرد ب (برد ${fa(pb * 100)}٪ / ${fa(wb)}R)`, values: eqB, color: "var(--brand2)", dashed: true }
        ],
        xLabels: eqA.map((_, i) => fa(i)),
        yLabel: "سرمایه (ریسک ۲٪)",
        xLabel: "شماره معامله"
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

export const lesson6Labs = {
  "lab-28": lab28,
  "lab-29": lab29,
  "lab-30": lab30,
  "lab-31": lab31,
  "lab-32": lab32
};
