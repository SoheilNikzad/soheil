import { seeded } from "../../../core/market-engine.js";
import { total, weights, mark } from "../../../core/portfolio-engine.js";
import { fa, esc, svgLineChart, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-11: سازنده پرتفوی — تخصیص واقعی ۱۰۰۰ اعتبار مجازی میان ۴ طبقه دارایی
function lab11(stage) {
  const names = ["وجه نقد", "اوراق بدهی", "سهام", "رمزارز"];
  const colors = ["var(--muted)", "var(--good)", "var(--brand)", "var(--brand2)"];
  const vols = [0.01, 0.06, 0.18, 0.45];
  stage.innerHTML = `
    <div class="controls">
      <label>سهم وجه نقد <output data-o="0">۲۰</output><input data-i="0" type="range" min="0" max="100" value="20"></label>
      <label>سهم اوراق بدهی <output data-o="1">۳۰</output><input data-i="1" type="range" min="0" max="100" value="30"></label>
      <label>سهم سهام <output data-o="2">۳۵</output><input data-i="2" type="range" min="0" max="100" value="35"></label>
      <label>سهم رمزارز <output data-o="3">۱۵</output><input data-i="3" type="range" min="0" max="100" value="15"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const raw = [0, 1, 2, 3].map(i => +stage.querySelector(`[data-i="${i}"]`).value);
    raw.forEach((v, i) => stage.querySelector(`[data-o="${i}"]`).textContent = fa(v));
    const sum = total(raw) || 1;
    const ws = raw.map(v => v / sum);
    const alloc = ws.map(w => w * 1000);
    const hhi = ws.reduce((s, w) => s + w * w, 0);
    const effN = hhi > 0 ? 1 / hhi : 0;
    const estVol = ws.reduce((s, w, i) => s + w * vols[i], 0) * 100;
    const maxW = Math.max(...ws) * 100;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["کل اعتبار تخصیص‌یافته", "۱٬۰۰۰ واحد"],
        ["بزرگ‌ترین وزن", `${fa(maxW)}٪`, maxW > 60 ? "lab-bad" : ""],
        ["میزان واقعی پخش‌شدن سبد (از ۴)", fa(effN)],
        ["میزان ریسک نوسانی سبد (تقریبی)", `${fa(estVol)}٪`]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: names.map((n, i) => ({ label: n, value: ws[i] * 100, color: colors[i] })),
        yLabel: "سهم واقعی هر دارایی (٪)"
      })}</div>` +
      tableHTML(
        ["طبقه دارایی", "مبلغ تخصیص (از ۱۰۰۰)", "وزن نهایی", "میزان نوسان سالانه معمول (فرضی)"],
        names.map((n, i) => [n, fa(alloc[i]), `${fa(ws[i] * 100)}٪`, `${fa(vols[i] * 100)}٪`])
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-12: نقشه وزن دارایی‌ها — رابطه ارزش و تغییر وزن پس از تغییر قیمت یک دارایی
function lab12(stage) {
  const names = ["دارایی الف", "دارایی ب", "دارایی ج", "وجه نقد"];
  const initVals = [250, 250, 250, 250];
  stage.innerHTML = `
    <div class="controls">
      <label>ارزش جدید دارایی الف <output data-o="v0">۵۰۰</output> واحد<input data-i="v0" type="range" min="50" max="1000" step="25" value="500"></label>
      <label>ارزش جدید دارایی ب <output data-o="v1">۲۵۰</output> واحد<input data-i="v1" type="range" min="50" max="600" step="25" value="250"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const v0 = +stage.querySelector('[data-i="v0"]').value;
    const v1 = +stage.querySelector('[data-i="v1"]').value;
    stage.querySelector('[data-o="v0"]').textContent = fa(v0);
    stage.querySelector('[data-o="v1"]').textContent = fa(v1);
    const curVals = [v0, v1, 250, 250];
    const tot = total(curVals);
    const w0 = weights(initVals), w1 = weights(curVals);
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["ارزش اولیه پرتفوی", "۱٬۰۰۰ واحد"],
        ["ارزش جدید پرتفوی", `${fa(tot)} واحد`, tot >= 1000 ? "lab-good" : "lab-bad"],
        ["وزن جدید دارایی الف", `${fa(w1[0] * 100)}٪ (از ۲۵٪)`],
        ["وزن جدید وجه نقد (بدون تغییر ارزش)", `${fa(w1[3] * 100)}٪ (از ۲۵٪)`]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: names.map((n, i) => ({ label: n, value: w1[i] * 100, color: i === 0 ? "var(--brand)" : i === 1 ? "var(--brand2)" : "var(--good)" })),
        yLabel: "وزن جدید (٪)"
      })}</div>` +
      tableHTML(
        ["دارایی", "ارزش اولیه", "وزن اولیه", "ارزش فعلی", "وزن فعلی", "تغییر وزن"],
        names.map((n, i) => [n, fa(initVals[i]), `${fa(w0[i] * 100)}٪`, fa(curVals[i]), `${fa(w1[i] * 100)}٪`, `${(w1[i] - w0[i] >= 0 ? "+" : "")}${fa((w1[i] - w0[i]) * 100)} واحد٪`])
      ) +
      `<p class="lab-note">توجه کن حتی وقتی ارزش «وجه نقد» ثابت ماند (۲۵۰)، تغییر ارزش دارایی الف وزن وجه نقد را عوض کرد چون مخرج کسر (جمع کل پرتفوی) تغییر کرده است.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-13: تنوع‌بخشی — اثر تعداد دارایی و مقایسه پرتفوی متمرکز ۸۰٪ با ۴ دارایی هم‌وزن (تمرین درس ۳)
function lab13(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>تعداد دارایی هم‌وزن در سبد متنوع <output data-o="n">۴</output><input data-i="n" type="range" min="1" max="8" value="4"></label>
      <label>شوک دارایی اول <output data-o="sh">-۲۰</output>٪<input data-i="sh" type="range" min="-50" max="50" step="5" value="-20"></label>
      <label>اگر بقیه دارایی‌ها هم هم‌زمان افت کنند <output data-o="sp">۰</output>٪<input data-i="sp" type="range" min="0" max="100" step="10" value="0"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const n = +stage.querySelector('[data-i="n"]').value;
    const sh = +stage.querySelector('[data-i="sh"]').value;
    const spill = +stage.querySelector('[data-i="sp"]').value / 100;
    stage.querySelector('[data-o="n"]').textContent = fa(n);
    stage.querySelector('[data-o="sh"]').textContent = fa(sh);
    stage.querySelector('[data-o="sp"]').textContent = fa(spill * 100);
    const otherSh = sh * spill;
    const concImpact = 0.8 * sh + 0.2 * otherSh;
    const divImpact = (1 / n) * sh + ((n - 1) / n) * otherSh;
    const curve = Array.from({ length: 8 }, (_, i) => {
      const k = i + 1;
      return Math.abs((1 / k) * sh + ((k - 1) / k) * otherSh);
    });
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["اثر شوک روی پرتفوی متمرکز (۸۰٪)", `${fa(concImpact)}٪`, concImpact < 0 ? "lab-bad" : "lab-good"],
        [`اثر شوک روی سبد ${fa(n)} دارایی هم‌وزن`, `${fa(divImpact)}٪`, Math.abs(divImpact) < Math.abs(concImpact) ? "lab-good" : ""],
        ["ارزش نهایی متمرکز (از ۱۰۰۰)", fa(1000 * (1 + concImpact / 100))],
        ["ارزش نهایی متنوع (از ۱۰۰۰)", fa(1000 * (1 + divImpact / 100))]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [{ name: "اندازه اثر شوک بر کل پرتفوی (٪)", values: curve, color: "var(--brand)" }],
        xLabels: [1, 2, 3, 4, 5, 6, 7, 8].map(fa),
        yLabel: "اندازه تکان کل سبد (٪)",
        xLabel: "تعداد دارایی هم‌وزن",
        markers: [{ xIndex: n - 1, y: Math.abs(divImpact), label: `${fa(n)} دارایی: ${fa(Math.abs(divImpact))}٪`, color: "var(--good)" }]
      })}</div>` +
      (spill >= 0.7 ? `<div class="lab-warn">وقتی سرایت همبسته بالا باشد (${fa(spill * 100)}٪)، زیاد کردن تعداد دارایی‌ها صرفاً تنوع ظاهری است و اثر شوک چندان کم نمی‌شود!</div>` : "");
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-14: همبستگی — دو سری زمانی با ضریب همبستگی هدف و محاسبه همبستگی واقعی نمونه (پیرسون)
function lab14(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>ضریب همبستگی هدف (ρ) <output data-o="rho">۰٫۸</output><input data-i="rho" type="range" min="-1" max="1" step="0.1" value="0.8"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const rho = +stage.querySelector('[data-i="rho"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="rho"]').textContent = fa(rho);
    const r = seeded(seed);
    const gauss = () => {
      const u1 = Math.max(1e-6, r()), u2 = r();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    };
    const steps = 25, rA = [], rB = [], pA = [100], pB = [100], pMix = [100];
    const orth = Math.sqrt(Math.max(0, 1 - rho * rho));
    for (let i = 0; i < steps; i++) {
      const z1 = gauss(), z2 = gauss();
      const a = z1 * 0.03, b = (rho * z1 + orth * z2) * 0.03;
      rA.push(a); rB.push(b);
      pA.push(pA.at(-1) * (1 + a));
      pB.push(pB.at(-1) * (1 + b));
      pMix.push(pMix.at(-1) * (1 + 0.5 * a + 0.5 * b));
    }
    const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
    const mA = mean(rA), mB = mean(rB);
    const cov = rA.reduce((s, x, i) => s + (x - mA) * (rB[i] - mB), 0);
    const sdA = Math.sqrt(rA.reduce((s, x) => s + (x - mA) ** 2, 0));
    const sdB = Math.sqrt(rB.reduce((s, x) => s + (x - mB) ** 2, 0));
    const pearson = sdA && sdB ? cov / (sdA * sdB) : 0;
    const mixRets = rA.map((a, i) => 0.5 * a + 0.5 * rB[i]);
    const mM = mean(mixRets);
    const mixVol = Math.sqrt(mixRets.reduce((s, x) => s + (x - mM) ** 2, 0) / mixRets.length) * 100;
    const singleVol = (sdA / Math.sqrt(rA.length)) * 100;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["همبستگی هدف", fa(rho)],
        ["همبستگی واقعی دیده‌شده در نمودار", fa(pearson)],
        ["نوسان هر دارایی (تقریبی)", `${fa(singleVol)}٪`],
        ["نوسان ترکیب ۵۰/۵۰", `${fa(mixVol)}٪`, mixVol < singleVol * 0.85 ? "lab-good" : ""]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "دارایی الف", values: pA, color: "var(--brand)" },
          { name: "دارایی ب", values: pB, color: "var(--bad)" },
          { name: "سبد ۵۰/۵۰", values: pMix, color: "var(--good)", dashed: true }
        ],
        xLabels: pA.map((_, i) => fa(i)),
        yLabel: "شاخص قیمت (مبنا ۱۰۰)",
        xLabel: "دوره"
      })}</div>` +
      `<p class="lab-note">هرچه همبستگی به منفی ۱ نزدیک‌تر شود، نوسان سبد ۵۰/۵۰ (خط‌چین سبز) کمتر از نوسان تک‌تک دارایی‌ها می‌شود.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-15: مقایسه پرتفوی‌ها — دو سبد با وزن‌های متفاوت تحت یک سناریوی مشترک ۳ دارایی
function lab15(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>بازده سهام در سناریو <output data-o="r1">-۲۰</output>٪<input data-i="r1" type="range" min="-40" max="40" step="5" value="-20"></label>
      <label>بازده اوراق در سناریو <output data-o="r2">۵</output>٪<input data-i="r2" type="range" min="-20" max="20" step="5" value="5"></label>
      <label>بازده طلا در سناریو <output data-o="r3">۱۵</output>٪<input data-i="r3" type="range" min="-30" max="30" step="5" value="15"></label>
      <label>وزن سهام در سبد الف (مابقی مساوی) <output data-o="wa">۸۰</output>٪<input data-i="wa" type="range" min="10" max="90" step="5" value="80"></label>
      <label>وزن سهام در سبد ب (مابقی مساوی) <output data-o="wb">۳۰</output>٪<input data-i="wb" type="range" min="10" max="90" step="5" value="30"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const r1 = +stage.querySelector('[data-i="r1"]').value / 100;
    const r2 = +stage.querySelector('[data-i="r2"]').value / 100;
    const r3 = +stage.querySelector('[data-i="r3"]').value / 100;
    const wa1 = +stage.querySelector('[data-i="wa"]').value / 100;
    const wb1 = +stage.querySelector('[data-i="wb"]').value / 100;
    stage.querySelector('[data-o="r1"]').textContent = fa(r1 * 100);
    stage.querySelector('[data-o="r2"]').textContent = fa(r2 * 100);
    stage.querySelector('[data-o="r3"]').textContent = fa(r3 * 100);
    stage.querySelector('[data-o="wa"]').textContent = fa(wa1 * 100);
    stage.querySelector('[data-o="wb"]').textContent = fa(wb1 * 100);
    const wA = [wa1, (1 - wa1) / 2, (1 - wa1) / 2];
    const wB = [wb1, (1 - wb1) / 2, (1 - wb1) / 2];
    const endA = total(mark(wA.map(w => w * 1000), [r1, r2, r3]));
    const endB = total(mark(wB.map(w => w * 1000), [r1, r2, r3]));
    const retA = (endA / 1000 - 1) * 100, retB = (endB / 1000 - 1) * 100;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["نتیجه سبد الف", `${fa(endA)} (${fa(retA)}٪)`, retA >= 0 ? "lab-good" : "lab-bad"],
        ["نتیجه سبد ب", `${fa(endB)} (${fa(retB)}٪)`, retB >= 0 ? "lab-good" : "lab-bad"],
        ["اختلاف عملکرد (ب − الف)", `${fa(endB - endA)} واحد`]
      ]) +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "بازده سبد الف (٪)", value: retA, color: "var(--brand)" },
          { label: "بازده سبد ب (٪)", value: retB, color: "var(--brand2)" }
        ],
        yLabel: "بازده سناریو (٪)"
      })}</div>` +
      tableHTML(
        ["سبد", "سهام", "اوراق", "طلا", "ارزش نهایی", "بازده"],
        [
          ["سبد الف", `${fa(wA[0] * 100)}٪`, `${fa(wA[1] * 100)}٪`, `${fa(wA[2] * 100)}٪`, fa(endA), `${fa(retA)}٪`],
          ["سبد ب", `${fa(wB[0] * 100)}٪`, `${fa(wB[1] * 100)}٪`, `${fa(wB[2] * 100)}٪`, fa(endB), `${fa(retB)}٪`]
        ]
      );
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

export const lesson3Labs = {
  "lab-11": lab11,
  "lab-12": lab12,
  "lab-13": lab13,
  "lab-14": lab14,
  "lab-15": lab15
};
