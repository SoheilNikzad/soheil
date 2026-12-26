import { series, movingAverage } from "../../../core/market-engine.js";
import { drawdowns } from "../../../core/portfolio-engine.js";
import { fa, esc, svgLineChart, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-38: سازنده قواعد — ترکیب واقعی متغیر، عملگر، آستانه و اقدام روی داده قیمت
function lab38(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>شرط قاعده<select data-i="cond"><option value="gt_sma">Close بالاتر از SMA(n)</option><option value="lt_sma">Close پایین‌تر از SMA(n)</option><option value="gt_th">Close بالاتر از آستانه ثابت</option><option value="lt_th">Close پایین‌تر از آستانه ثابت</option></select></label>
      <label>پنجره SMA یا آستانه <output data-o="val">۱۰</output><input data-i="val" type="range" min="3" max="15" value="10"></label>
      <label>آستانه قیمتی ثابت <output data-o="th">۱۰۲</output><input data-i="th" type="range" min="90" max="115" value="102"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const cond = stage.querySelector('[data-i="cond"]').value;
    const n = +stage.querySelector('[data-i="val"]').value;
    const th = +stage.querySelector('[data-i="th"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="val"]').textContent = fa(n);
    stage.querySelector('[data-o="th"]').textContent = fa(th);
    const ps = series({ seed, start: 100, steps: 32, drift: 0.002, vol: 0.032 }).map(x => +x.p.toFixed(2));
    const ma = movingAverage(ps, n);
    const refSeries = cond.includes("sma") ? ma : ps.map(() => th);
    const triggers = [];
    for (let i = 0; i < ps.length; i++) {
      const r = refSeries[i];
      if (r === null) continue;
      const hit = (cond === "gt_sma" && ps[i] > r) || (cond === "lt_sma" && ps[i] < r) || (cond === "gt_th" && ps[i] > r) || (cond === "lt_th" && ps[i] < r);
      if (hit) triggers.push({ i, price: ps[i], ref: r });
    }
    const ruleText = cond === "gt_sma" ? `اگر Close > SMA(${fa(n)}) آنگاه ثبت سیگنال خرید برای گام بعد`
      : cond === "lt_sma" ? `اگر Close < SMA(${fa(n)}) آنگاه ثبت سیگنال خروج برای گام بعد`
      : cond === "gt_th" ? `اگر Close > ${fa(th)} آنگاه هشدار عبور از سقف`
      : `اگر Close < ${fa(th)} آنگاه هشدار عبور از کف`;
    stage.querySelector('[data-role="out"]').innerHTML =
      `<div class="formula" style="direction:rtl">${esc(ruleText)}</div>` +
      kpi([
        ["تعداد روزهای بررسی‌شده", fa(ps.length)],
        ["تعداد دفعات برقراری شرط", fa(triggers.length)],
        ["درصد زمان فعال بودن شرط", `${fa(triggers.length / ps.length * 100)}٪`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "قیمت پایانی (Close)", values: ps, color: "var(--brand)" },
          { name: cond.includes("sma") ? `SMA(${fa(n)})` : `آستانه (${fa(th)})`, values: refSeries, color: "var(--warn)", dashed: true }
        ],
        xLabels: ps.map((_, i) => fa(i + 1)),
        yLabel: "قیمت",
        markers: triggers.slice(0, 6).map(t => ({ xIndex: t.i, y: t.price, label: `ر${fa(t.i + 1)}`, color: "var(--good)" }))
      })}</div>`;
  };
  stage.querySelectorAll("input,select").forEach(el => el.oninput = el.onchange = go);
  go();
}

// lab-39: هشدار بازار — پایش آستانه بالا/پایین، فیلتر جلوگیری از هشدار تکراری (Cooldown) و لاگ رخداد
function lab39(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>آستانه هشدار بالا <output data-o="hi">۱۰۵</output><input data-i="hi" type="range" min="101" max="120" value="105"></label>
      <label>آستانه هشدار پایین <output data-o="lo">۹۵</output><input data-i="lo" type="range" min="80" max="99" value="95"></label>
      <label>فاصله صبر بین دو هشدار تکراری <output data-o="cd">۳</output> گام<input data-i="cd" type="range" min="0" max="8" value="3"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const hi = +stage.querySelector('[data-i="hi"]').value;
    const lo = +stage.querySelector('[data-i="lo"]').value;
    const cd = +stage.querySelector('[data-i="cd"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="hi"]').textContent = fa(hi);
    stage.querySelector('[data-o="lo"]').textContent = fa(lo);
    stage.querySelector('[data-o="cd"]').textContent = fa(cd);
    const ps = series({ seed, start: 100, steps: 35, vol: 0.038 }).map(x => +x.p.toFixed(2));
    let rawCount = 0, lastAlert = -999;
    const events = [];
    for (let i = 0; i < ps.length; i++) {
      const type = ps[i] >= hi ? "عبور از سقف" : ps[i] <= lo ? "عبور از کف" : null;
      if (!type) continue;
      rawCount++;
      if (i - lastAlert > cd) {
        events.push({ i, ts: `روز ${fa(i + 1)}`, type, price: ps[i], ref: type === "عبور از سقف" ? hi : lo });
        lastAlert = i;
      }
    }
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["تعداد کل برخوردها (بدون فیلتر تکرار)", fa(rawCount)],
        ["هشدارهای تمیز و غیرتکراری", fa(events.length), "lab-good"],
        ["هشدارهای تکراری حذف‌شده", fa(rawCount - events.length)]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "قیمت", values: ps, color: "var(--brand)" },
          { name: "سقف هشدار", values: ps.map(() => hi), color: "var(--good)", dashed: true },
          { name: "کف هشدار", values: ps.map(() => lo), color: "var(--bad)", dashed: true }
        ],
        xLabels: ps.map((_, i) => fa(i + 1)),
        yLabel: "قیمت",
        markers: events.slice(0, 8).map(e => ({ xIndex: e.i, y: e.price, label: e.ts, color: e.type === "عبور از سقف" ? "var(--good)" : "var(--bad)" }))
      })}</div>` +
      (events.length
        ? tableHTML(["زمان", "نوع هشدار", "قیمت ثبت‌شده", "آستانه", "نسخه قاعده"], events.map(e => [e.ts, e.type, fa(e.price), fa(e.ref), "v4.0"]))
        : `<p class="lab-note">در این مسیر و با این آستانه‌ها هشداری فعال نشد؛ آستانه‌ها را نزدیک‌تر کن.</p>`);
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-40: موتور Backtest واقعی — جداسازی ۷۰٪ آموزش (Train) و ۳۰٪ آزمون (Test)، اجرای روز بعد (بدون نگاه به آینده) + هزینه
function runBacktest(ps, smaWin, feeRate, slipRate) {
  const ma = movingAverage(ps, smaWin);
  let cash = 1000, pos = 0, trades = 0, totalCost = 0;
  const equity = [];
  for (let i = 0; i < ps.length; i++) {
    // تصمیم فقط بر اساس داده روز قبل (i-1) و اجرا روی قیمت روز i (پرهیز کامل از Look-ahead)
    if (i > 0 && ma[i - 1] !== null) {
      const signalBuy = ps[i - 1] > ma[i - 1];
      const signalSell = ps[i - 1] < ma[i - 1];
      if (signalBuy && pos === 0) {
        const execP = ps[i] * (1 + slipRate);
        const qty = (cash / (execP * (1 + feeRate)));
        const cost = qty * execP * feeRate + qty * ps[i] * slipRate;
        pos = qty; cash = 0; trades++; totalCost += cost;
      } else if (signalSell && pos > 0) {
        const execP = ps[i] * (1 - slipRate);
        const gross = pos * execP;
        const fee = gross * feeRate;
        totalCost += fee + pos * ps[i] * slipRate;
        cash = gross - fee; pos = 0; trades++;
      }
    }
    equity.push(cash + pos * ps[i]);
  }
  return { equity, trades, totalCost };
}

function lab40(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>پنجره قاعده SMA <output data-o="n">۷</output><input data-i="n" type="range" min="3" max="18" value="7"></label>
      <label>کارمزد هر طرف <output data-o="fee">۰٫۲</output>٪<input data-i="fee" type="range" min="0" max="1" step="0.1" value="0.2"></label>
      <label>لغزش هر طرف <output data-o="sl">۰٫۱</output>٪<input data-i="sl" type="range" min="0" max="0.8" step="0.1" value="0.1"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const n = +stage.querySelector('[data-i="n"]').value;
    const fee = +stage.querySelector('[data-i="fee"]').value / 100;
    const sl = +stage.querySelector('[data-i="sl"]').value / 100;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="n"]').textContent = fa(n);
    stage.querySelector('[data-o="fee"]').textContent = fa(fee * 100);
    stage.querySelector('[data-o="sl"]').textContent = fa(sl * 100);
    const full = series({ seed, start: 100, steps: 60, drift: 0.002, vol: 0.032 }).map(x => x.p);
    const split = 42; // 70% Train, 30% Test
    const trainPs = full.slice(0, split);
    const testPs = full.slice(split);
    const tr = runBacktest(trainPs, n, fee, sl);
    const te = runBacktest(testPs, n, fee, sl);
    const trRet = (tr.equity.at(-1) / 1000 - 1) * 100;
    const teRet = (te.equity.at(-1) / 1000 - 1) * 100;
    const trDD = Math.min(...drawdowns(tr.equity)) * 100;
    const teDD = Math.min(...drawdowns(te.equity)) * 100;
    const bhFull = full.map(p => 1000 * p / full[0]);
    const scaleFactor = tr.equity.at(-1) / 1000;
    const combinedEq = [...tr.equity, ...te.equity.map(v => v * scaleFactor)];
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["بازده دوره آموزش (Train ۷۰٪)", `${fa(trRet)}٪`, trRet >= 0 ? "lab-good" : "lab-bad"],
        ["بازده دوره آزمون (Test ۳۰٪)", `${fa(teRet)}٪`, teRet >= 0 ? "lab-good" : "lab-bad"],
        ["بیشینه افت Train / Test", `${fa(trDD)}٪ / ${fa(teDD)}٪`],
        ["مجموع معاملات و هزینه کل", `${fa(tr.trades + te.trades)} معامله • هزینه ${fa(tr.totalCost + te.totalCost)}`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "منحنی سرمایه قاعده (پس از هزینه)", values: combinedEq, color: "var(--brand)" },
          { name: "نگه‌داری ساده (Buy & Hold)", values: bhFull, color: "var(--muted)", dashed: true }
        ],
        xLabels: combinedEq.map((_, i) => fa(i + 1)),
        yLabel: "ارزش سرمایه",
        xLabel: "روز (روز ۴۲ مرز جداسازی آموزش و آزمون)",
        markers: [{ xIndex: split - 1, y: combinedEq[split - 1], label: "شروع Test", color: "var(--warn)" }]
      })}</div>` +
      `<p class="lab-note">سیگنال پایان روز t فقط در روز t+۱ اجرا می‌شود (بدون نگاه به آینده). به تفاوت عملکرد میان Train و Test دقت کن: بهترین پنجره روی Train لزوماً روی Test برنده نیست.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-41: Paper Trading — معامله مجازی گام‌به‌گام روی جریان آینده پنهان
function lab41(stage) {
  let seed = 42, idx = 8, cash = 1000, pos = 0, avgCost = 0, fees = 0, trades = [], eqHist = [], prices = [];
  const init = () => {
    prices = series({ seed, start: 100, steps: 28, drift: 0.002, vol: 0.032 }).map(x => +x.p.toFixed(2));
    idx = 8; cash = 1000; pos = 0; avgCost = 0; fees = 0; trades = [];
    eqHist = Array.from({ length: idx }, () => 1000);
  };
  stage.innerHTML = `
    <div class="controls">
      <label>Seed جریان بازار <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div class="lab-actions">
      <button class="btn-sm" data-a="buy">خرید ۱ واحد و گام بعد</button>
      <button class="secondary btn-sm" data-a="sell">فروش ۱ واحد و گام بعد</button>
      <button class="secondary btn-sm" data-a="hold">بدون معامله (گام بعد)</button>
      <button class="secondary btn-sm" data-a="restart">شروع مجدد تمرین</button>
    </div>
    <div data-role="out"></div>`;
  const render = (note = "") => {
    const visible = prices.slice(0, idx);
    const curP = visible.at(-1);
    const equity = cash + pos * curP;
    const pnl = equity - 1000;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["گام فعلی (آینده پنهان)", `${fa(idx)} از ${fa(prices.length)}`],
        ["قیمت جاری", fa(curP)],
        ["نقد / دارایی باز", `${fa(cash)} / ${fa(pos)} واحد`],
        ["ارزش کل و سود/زیان خالص", `${fa(equity)} (${pnl >= 0 ? "+" : ""}${fa(pnl)})`, pnl >= 0 ? "lab-good" : "lab-bad"]
      ]) +
      (note ? `<p class="lab-note">${esc(note)}</p>` : "") +
      `<div class="svg-wrap">${svgLineChart({
        series: [{ name: "قیمت مشاهده‌شده تا این لحظه", values: visible, color: "var(--brand)" }],
        xLabels: visible.map((_, i) => fa(i + 1)),
        yLabel: "قیمت"
      })}</div>` +
      (trades.length
        ? tableHTML(["گام", "عملیات", "قیمت اجرا", "کارمزد ۰٫۱٪", "ارزش کل پس از گام"], trades.slice(-6))
        : `<p class="lab-note">بدون دیدن گام‌های آینده تصمیم بگیر؛ هر معامله ۰٫۱٪ کارمزد مجازی دارد.</p>`);
  };
  const act = type => {
    if (idx >= prices.length) { render("دوره تمرین تمام شد؛ برای تمرین جدید Seed را عوض کن یا شروع مجدد بزن."); return; }
    const p = prices[idx - 1];
    const fee = p * 0.001;
    let msg = "";
    if (type === "buy") {
      if (cash >= p + fee) {
        avgCost = (avgCost * pos + p) / (pos + 1);
        cash -= p + fee; pos += 1; fees += fee;
        msg = `خرید ۱ واحد در قیمت ${fa(p)} (کارمزد ${fa(fee, 3)}) ثبت شد.`;
      } else msg = "نقد کافی برای خرید وجود ندارد.";
    } else if (type === "sell") {
      if (pos >= 1) {
        cash += p - fee; pos -= 1; fees += fee;
        if (pos === 0) avgCost = 0;
        msg = `فروش ۱ واحد در قیمت ${fa(p)} (کارمزد ${fa(fee, 3)}) ثبت شد.`;
      } else msg = "موقعیت بازی برای فروش وجود ندارد.";
    }
    idx++;
    const nextP = prices[idx - 1];
    const eq = cash + pos * nextP;
    eqHist.push(eq);
    if (type !== "hold" && msg.includes("ثبت شد")) {
      trades.push([`گام ${fa(idx - 1)}`, type === "buy" ? "خرید ۱" : "فروش ۱", fa(p), fa(fee, 3), fa(eq)]);
    }
    render(msg);
  };
  stage.querySelector('[data-i="seed"]').oninput = e => { seed = +e.target.value || 42; init(); render(); };
  stage.querySelector('[data-a="buy"]').onclick = () => act("buy");
  stage.querySelector('[data-a="sell"]').onclick = () => act("sell");
  stage.querySelector('[data-a="hold"]').onclick = () => act("hold");
  stage.querySelector('[data-a="restart"]').onclick = () => { init(); render(); };
  init(); render();
}

// lab-42: داشبورد پروژه نهایی — تجمیع وضعیت داده، قاعده، ریسک، عملکرد، هزینه و چک‌لیست محدودیت‌ها
function lab42(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>قاعده پروژه<select data-i="rule"><option value="sma5">تقاطع SMA(۵) (واکنش سریع)</option><option value="sma10" selected>تقاطع SMA(۱۰) (متعادل)</option><option value="sma15">تقاطع SMA(۱۵) (کند و کم‌معامله)</option></select></label>
      <label>هزینه رفت‌وبرگشت (کارمزد+لغزش) <output data-o="cost">۰٫۳</output>٪<input data-i="cost" type="range" min="0" max="1" step="0.1" value="0.3"></label>
      <label>Seed پروژه <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const rule = stage.querySelector('[data-i="rule"]').value;
    const win = rule === "sma5" ? 5 : rule === "sma15" ? 15 : 10;
    const costPct = +stage.querySelector('[data-i="cost"]').value / 100;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="cost"]').textContent = fa(costPct * 100);
    const ps = series({ seed, start: 100, steps: 50, drift: 0.002, vol: 0.03 }).map(x => x.p);
    const bt = runBacktest(ps, win, costPct * 0.6, costPct * 0.4);
    const dds = drawdowns(bt.equity).map(d => d * 100);
    const netRet = (bt.equity.at(-1) / 1000 - 1) * 100;
    const maxDD = Math.min(...dds);
    const health = ps.every(Number.isFinite) ? "سالم (۰ گمشده / ۰ منفی)" : "نیازمند بررسی";
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["وضعیت سلامت داده", health, "lab-good"],
        ["بازده خالص قاعده", `${fa(netRet)}٪`, netRet >= 0 ? "lab-good" : "lab-bad"],
        ["بیشینه افت از قله (Max DD)", `${fa(maxDD)}٪`, "lab-bad"],
        ["تعداد اجرا و هزینه کل", `${fa(bt.trades)} معامله • ${fa(bt.totalCost)} واحد`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [{ name: `منحنی سرمایه پروژه (SMA ${fa(win)})`, values: bt.equity, color: "var(--brand)" }],
        xLabels: bt.equity.map((_, i) => fa(i + 1)),
        yLabel: "سرمایه"
      })}</div>` +
      `<div class="svg-wrap">${svgBarChart({
        items: [
          { label: "بازده خالص (٪)", value: netRet, color: netRet >= 0 ? "var(--good)" : "var(--bad)" },
          { label: "بیشینه افت (٪)", value: maxDD, color: "var(--bad)" },
          { label: "اثر هزینه (٪ سرمایه)", value: -(bt.totalCost / 10), color: "var(--warn)" }
        ],
        yLabel: "درصد"
      })}</div>` +
      tableHTML(
        ["بخش‌های گزارش پروژه نهایی", "مقدار / وضعیت ثبت‌شده"],
        [
          ["هدف و افق", "آزمون آموزشی قاعده پیروی از میانگین با اعتبار مجازی ۱۰۰۰ واحدی"],
          ["قاعده اجرا", `ورود/خروج بر اساس Close روز قبل نسبت به SMA(${fa(win)})؛ اجرا در گام بعد (بدون نگاه به آینده)`],
          ["فرض هزینه", `${fa(costPct * 100)}٪ هزینه کل هر طرف (کارمزد + لغزش)`],
          ["محدودیت کلیدی", "داده شبیه‌سازی‌شده با Seed ثابت است؛ نتیجه آزمون تاریخی تضمینی برای آینده نیست."]
        ]
      );
  };
  stage.querySelectorAll("input,select").forEach(el => el.oninput = el.onchange = go);
  go();
}

export const lesson8Labs = {
  "lab-38": lab38,
  "lab-39": lab39,
  "lab-40": lab40,
  "lab-41": lab41,
  "lab-42": lab42
};
