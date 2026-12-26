import { series, movingAverage, ohlcv } from "../../../core/market-engine.js";
import { fa, esc, svgLineChart, svgCandles, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

const LESSON5_TRADES = [
  100, 102, 101, 103, 99, 104, 105, 103, 106, 102, 107, 104
].map((p, i) => ({ t: i, time: `۱۰:${String(i).padStart(2, "0")}`, p, v: 1 }));

function aggregateByMinutes(trades, minutes) {
  const out = [];
  for (let i = 0; i < trades.length; i += minutes) {
    const chunk = trades.slice(i, i + minutes);
    const ps = chunk.map(x => x.p);
    out.push({
      label: chunk[0].time || fa(Math.floor(i / minutes) + 1),
      open: ps[0],
      high: Math.max(...ps),
      low: Math.min(...ps),
      close: ps.at(-1),
      volume: chunk.reduce((s, x) => s + x.v, 0)
    });
  }
  return out;
}

// lab-22: کندل‌ساز معاملات — ساخت OHLC واقعی از ۱۲ معامله نمونه درس ۵ یا داده Seed
function lab22(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>منبع داده معاملات<select data-i="src"><option value="lesson5">۱۲ معامله نمونه درس ۵</option><option value="sim">۳۶ معامله شبیه‌سازی‌شده</option></select></label>
      <label>طول هر کندل (دقیقه) <output data-o="tf">۳</output><input data-i="tf" type="range" min="2" max="6" value="3"></label>
      <label>Seed (برای حالت شبیه‌سازی) <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const src = stage.querySelector('[data-i="src"]').value;
    const tf = +stage.querySelector('[data-i="tf"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="tf"]').textContent = fa(tf);
    const trades = src === "lesson5"
      ? LESSON5_TRADES
      : series({ seed, start: 100, steps: 36, vol: 0.03 }).map((x, i) => ({
          t: i, time: `۱۰:${String(i).padStart(2, "0")}`, p: +x.p.toFixed(2), v: x.v
        }));
    const candles = aggregateByMinutes(trades, tf);
    const bullish = candles.filter(c => c.close >= c.open).length;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["تعداد معاملات خام", fa(trades.length)],
        ["تعداد کندل ساخته‌شده", fa(candles.length)],
        ["کندل‌های صعودی / نزولی", `${fa(bullish)} / ${fa(candles.length - bullish)}`],
        ["نسبت فشرده‌سازی", `${fa(trades.length / candles.length, 1)} معامله در هر کندل`]
      ]) +
      `<div class="svg-wrap">${svgCandles({ candles, volumes: false })}</div>` +
      tableHTML(
        ["بازه شروع", "Open", "High", "Low", "Close", "Volume"],
        candles.map(c => [c.label, fa(c.open), fa(c.high), fa(c.low), fa(c.close), fa(c.volume)])
      );
  };
  stage.querySelectorAll("input,select").forEach(el => el.oninput = el.onchange = go);
  go();
}

// lab-23: تبدیل Timeframe — مقایسه هم‌زمان یک داده در دو بازه زمانی متفاوت
function lab23(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>بازه اول (کوچک‌تر) <output data-o="tf1">۳</output> دقیقه<input data-i="tf1" type="range" min="2" max="6" value="3"></label>
      <label>بازه دوم (بزرگ‌تر) <output data-o="tf2">۶</output> دقیقه<input data-i="tf2" type="range" min="4" max="12" value="6"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const tf1 = +stage.querySelector('[data-i="tf1"]').value;
    const tf2 = +stage.querySelector('[data-i="tf2"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="tf1"]').textContent = fa(tf1);
    stage.querySelector('[data-o="tf2"]').textContent = fa(tf2);
    const raw = series({ seed, start: 100, steps: 48, vol: 0.025 }).map((x, i) => ({
      t: i, time: `۱۰:${String(i).padStart(2, "0")}`, p: +x.p.toFixed(2), v: x.v
    }));
    const c1 = aggregateByMinutes(raw, tf1);
    const c2 = aggregateByMinutes(raw, tf2);
    const flips = cs => cs.slice(1).filter((c, i) => (c.close >= c.open) !== (cs[i].close >= cs[i].open)).length;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        [`تعداد کندل ${fa(tf1)} دقیقه‌ای`, fa(c1.length)],
        [`تعداد کندل ${fa(tf2)} دقیقه‌ای`, fa(c2.length)],
        ["تعداد بالا و پایین شدن‌های پی‌درپی (نویز)", `${fa(flips(c1))} / ${fa(flips(c2))}`],
        ["بیشینه و کمینه کل داده (یکسان)", `${fa(Math.max(...raw.map(x => x.p)))} / ${fa(Math.min(...raw.map(x => x.p)))}`]
      ]) +
      `<div class="lab-grid">
        <div class="lab-box"><h4>نمای ${fa(tf1)} دقیقه‌ای</h4>${svgCandles({ candles: c1, height: 210 })}</div>
        <div class="lab-box"><h4>نمای ${fa(tf2)} دقیقه‌ای</h4>${svgCandles({ candles: c2, height: 210 })}</div>
      </div>` +
      `<p class="lab-note">هر دو نمودار دقیقاً از همین ۴۸ معامله ساخته شده‌اند؛ تغییر Timeframe داده جدید نمی‌سازد، فقط تجمیع و میزان جزئیات قابل مشاهده را عوض می‌کند.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-24: بازپخش بدون آینده — آشکارسازی واقعی گام‌به‌گام با پنهان‌نگه‌داشتن آینده
function lab24(stage) {
  let seed = 42, shown = 6, guesses = [], allCandles = [];
  const build = () => {
    const raw = series({ seed, start: 100, steps: 90, vol: 0.025 }).map((x, i) => ({
      t: i, time: `ک${fa(Math.floor(i / 3) + 1)}`, p: +x.p.toFixed(2), v: x.v
    }));
    allCandles = aggregateByMinutes(raw, 3);
    shown = 6; guesses = [];
  };
  stage.innerHTML = `
    <div class="controls">
      <label>Seed مسیر <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div class="lab-actions">
      <button class="btn-sm" data-a="up">حدس گام بعد: صعودی ↑</button>
      <button class="secondary btn-sm" data-a="down">حدس گام بعد: نزولی ↓</button>
      <button class="secondary btn-sm" data-a="step">فقط آشکارسازی ۱ کندل</button>
      <button class="secondary btn-sm" data-a="restart">شروع از کندل ۶</button>
    </div>
    <div data-role="out"></div>`;
  const render = () => {
    const visible = allCandles.slice(0, shown);
    const hits = guesses.filter(g => g.ok).length;
    const last = visible.at(-1);
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["کندل‌های آشکارشده", `${fa(shown)} از ${fa(allCandles.length)}`],
        ["کندل‌های پنهان (آینده)", fa(allCandles.length - shown)],
        ["آخرین قیمت Close مشاهده‌شده", fa(last.close)],
        ["دقت حدس‌های ثبت‌شده", guesses.length ? `${fa(hits)} از ${fa(guesses.length)} (${fa(hits / guesses.length * 100)}٪)` : "هنوز ثبت نشده"]
      ]) +
      `<div class="svg-wrap">${svgCandles({ candles: visible, volumes: false })}</div>` +
      (shown >= allCandles.length ? `<div class="lab-ok">پخش سری به پایان رسید. بدون دانستن آینده، تشخیص مسیر بعدی بسیار دشوارتر از تحلیل گذشته‌نگر است.</div>` : "");
  };
  const advance = dir => {
    if (shown >= allCandles.length) return;
    const prevClose = allCandles[shown - 1].close;
    const nextClose = allCandles[shown].close;
    if (dir) {
      const actual = nextClose >= prevClose ? "up" : "down";
      guesses.push({ bar: shown + 1, guess: dir, actual, ok: dir === actual });
    }
    shown++;
    render();
  };
  stage.querySelector('[data-i="seed"]').oninput = e => { seed = +e.target.value || 42; build(); render(); };
  stage.querySelector('[data-a="up"]').onclick = () => advance("up");
  stage.querySelector('[data-a="down"]').onclick = () => advance("down");
  stage.querySelector('[data-a="step"]').onclick = () => advance(null);
  stage.querySelector('[data-a="restart"]').onclick = () => { build(); render(); };
  build(); render();
}

// lab-25: قیمت و حجم — دو متغیر هم‌زمان روی محور زمان مشترک
function lab25(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>حجم غیرعادی بالا چند برابر میانگین باشد؟ <output data-o="mult">۱٫۳</output>×<input data-i="mult" type="range" min="1.1" max="2" step="0.1" value="1.3"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const mult = +stage.querySelector('[data-i="mult"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="mult"]').textContent = fa(mult);
    const raw = series({ seed, start: 100, steps: 60, vol: 0.028 });
    const candles = ohlcv(raw, 3).map((c, i) => ({ ...c, label: `ب${fa(i + 1)}` }));
    const avgVol = candles.reduce((s, c) => s + c.volume, 0) / candles.length;
    const spikes = candles.filter(c => c.volume >= avgVol * mult);
    const upSpikes = spikes.filter(c => c.close >= c.open).length;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["میانگین حجم هر بازه", fa(avgVol)],
        ["تعداد جهش‌های حجم", fa(spikes.length)],
        ["جهش حجم صعودی / نزولی", `${fa(upSpikes)} / ${fa(spikes.length - upSpikes)}`],
        ["بیشترین حجم مشاهده‌شده", fa(Math.max(...candles.map(c => c.volume)))]
      ]) +
      `<div class="svg-wrap">${svgCandles({ candles, volumes: true, height: 270 })}</div>` +
      `<p class="lab-note">حجم بالا هم در کندل‌های صعودی (سبز) و هم در کندل‌های نزولی (قرمز) رخ می‌دهد؛ حجم شدت فعالیت را نشان می‌دهد، نه جهت قطعی آینده.</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-26: روند، حمایت و مقاومت — ناحیه‌های قیمتی (نه خط قطعی) و قله/کف توصیفی
function lab26(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>پهنای ناحیه حمایت/مقاومت (٪) <output data-o="band">۲</output>٪<input data-i="band" type="range" min="1" max="5" step="0.5" value="2"></label>
      <label>جهت کلی حرکت بازار نمونه <output data-o="dr">۰٫۴</output>٪<input data-i="dr" type="range" min="-1" max="1" step="0.2" value="0.4"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const band = +stage.querySelector('[data-i="band"]').value / 100;
    const drift = +stage.querySelector('[data-i="dr"]').value / 100;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="band"]').textContent = fa(band * 100);
    stage.querySelector('[data-o="dr"]').textContent = fa(drift * 100);
    const s = series({ seed, start: 100, steps: 32, drift, vol: 0.032 });
    const ps = s.map(x => x.p);
    const sorted = ps.slice().sort((a, b) => a - b);
    const sup = sorted[Math.floor(sorted.length * 0.15)];
    const res = sorted[Math.floor(sorted.length * 0.85)];
    const supTouches = ps.filter(p => p >= sup * (1 - band) && p <= sup * (1 + band)).length;
    const resTouches = ps.filter(p => p >= res * (1 - band) && p <= res * (1 + band)).length;
    const half = Math.floor(ps.length / 2);
    const h1 = Math.max(...ps.slice(0, half)), h2 = Math.max(...ps.slice(half));
    const l1 = Math.min(...ps.slice(0, half)), l2 = Math.min(...ps.slice(half));
    const trend = h2 > h1 && l2 > l1 ? "صعودی توصیفی (قله و کف بالاتر)"
      : h2 < h1 && l2 < l1 ? "نزولی توصیفی (قله و کف پایین‌تر)"
      : "خنثی / نوسانی (قله و کف هم‌جهت نیستند)";
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["توصیف روند گذشته", trend],
        ["ناحیه حمایت نمونه", `${fa(sup * (1 - band))} تا ${fa(sup * (1 + band))}`, "lab-good"],
        ["ناحیه مقاومت نمونه", `${fa(res * (1 - band))} تا ${fa(res * (1 + band))}`, "lab-bad"],
        ["برخورد با حمایت / مقاومت", `${fa(supTouches)} / ${fa(resTouches)} بار`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [{ name: "مسیر قیمت", values: ps, color: "var(--brand)" }],
        xLabels: ps.map((_, i) => fa(i + 1)),
        yLabel: "قیمت",
        zones: [
          { from: sup * (1 - band), to: sup * (1 + band), color: "var(--good)", label: "ناحیه حمایت" },
          { from: res * (1 - band), to: res * (1 + band), color: "var(--bad)", label: "ناحیه مقاومت" }
        ]
      })}</div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-27: میانگین متحرک و تأخیر — رسم خط SMA روی خود قیمت برای مشاهده مستقیم تأخیر (Lag)
function lab27(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>پنجره میانگین کوتاه (SMA₁) <output data-o="n1">۴</output><input data-i="n1" type="range" min="2" max="10" value="4"></label>
      <label>پنجره میانگین بلند (SMA₂) <output data-o="n2">۱۰</output><input data-i="n2" type="range" min="5" max="18" value="10"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const n1 = +stage.querySelector('[data-i="n1"]').value;
    const n2 = +stage.querySelector('[data-i="n2"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="n1"]').textContent = fa(n1);
    stage.querySelector('[data-o="n2"]').textContent = fa(n2);
    const ps = series({ seed, start: 100, steps: 36, drift: 0.002, vol: 0.038 }).map(x => x.p);
    const ma1 = movingAverage(ps, n1);
    const ma2 = movingAverage(ps, n2);
    const avgAbsDiff = ma => {
      const ds = ma.map((v, i) => v === null ? null : Math.abs(ps[i] - v)).filter(x => x !== null);
      return ds.reduce((a, b) => a + b, 0) / (ds.length || 1);
    };
    const crosses = ma => {
      let c = 0;
      for (let i = 1; i < ps.length; i++) {
        if (ma[i - 1] !== null && ma[i] !== null && (ps[i] > ma[i]) !== (ps[i - 1] > ma[i - 1])) c++;
      }
      return c;
    };
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["آخرین قیمت", fa(ps.at(-1))],
        [`میانگین ${fa(n1)}تایی / فاصله میانگین از قیمت`, `${fa(ma1.at(-1))} (فاصله ${fa(avgAbsDiff(ma1))})`],
        [`میانگین ${fa(n2)}تایی / فاصله میانگین از قیمت`, `${fa(ma2.at(-1))} (فاصله ${fa(avgAbsDiff(ma2))})`],
        ["تعداد تقاطع قیمت با SMA₁ / SMA₂", `${fa(crosses(ma1))} / ${fa(crosses(ma2))}`]
      ]) +
      `<div class="svg-wrap">${svgLineChart({
        series: [
          { name: "قیمت خام", values: ps, color: "var(--muted)" },
          { name: `SMA (${fa(n1)})`, values: ma1, color: "var(--brand)" },
          { name: `SMA (${fa(n2)})`, values: ma2, color: "var(--bad)", dashed: true }
        ],
        xLabels: ps.map((_, i) => fa(i + 1)),
        yLabel: "قیمت",
        xLabel: "دوره"
      })}</div>` +
      `<p class="lab-note">پنجره بزرگ‌تر (${fa(n2)}) نویز و تقاطع‌های کاذب را کم می‌کند اما دیرتر به چرخش قیمت واکنش نشان می‌دهد (تأخیر بیشتر).</p>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

export const lesson5Labs = {
  "lab-22": lab22,
  "lab-23": lab23,
  "lab-24": lab24,
  "lab-25": lab25,
  "lab-26": lab26,
  "lab-27": lab27
};
