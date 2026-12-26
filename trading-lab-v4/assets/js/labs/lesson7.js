import { series, ohlcv } from "../../../core/market-engine.js";
import { fa, esc, svgCandles, svgBarChart, tableHTML } from "./chart.js";

const kpi = items => `<div class="lab-kpis">${items.map(([l, v, cls]) => `<div class="kpi"><small>${esc(l)}</small><b class="${cls || ""}">${v}</b></div>`).join("")}</div>`;

// lab-33: مرورگر داده بازار — جدول واقعی معاملات نمونه با فیلتر سمت، حداقل مقدار و قیمت
function lab33(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>سمت معامله<select data-i="side"><option value="all">همه</option><option value="buy">فقط خرید</option><option value="sell">فقط فروش</option></select></label>
      <label>حداقل مقدار (Qty) <output data-o="mq">۳۰</output><input data-i="mq" type="range" min="20" max="90" step="5" value="30"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const side = stage.querySelector('[data-i="side"]').value;
    const minQ = +stage.querySelector('[data-i="mq"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="mq"]').textContent = fa(minQ);
    const raw = series({ seed, start: 100, steps: 20, vol: 0.025 }).map((x, i) => ({
      ts: `2026-12-26T10:${String(i).padStart(2, "0")}:00Z`,
      side: i % 2 === 0 ? "buy" : "sell",
      price: +x.p.toFixed(2),
      qty: x.v,
      val: +(x.p * x.v).toFixed(2)
    }));
    const rows = raw.filter(r => (side === "all" || r.side === side) && r.qty >= minQ);
    const totalQty = rows.reduce((s, r) => s + r.qty, 0);
    const totalVal = rows.reduce((s, r) => s + r.val, 0);
    const vwap = totalQty ? totalVal / totalQty : 0;
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["ردیف‌های مطابق فیلتر", `${fa(rows.length)} از ${fa(raw.length)}`],
        ["مجموع حجم فیلترشده", fa(totalQty)],
        ["مجموع ارزش معاملات", fa(totalVal)],
        ["میانگین وزنی قیمت (VWAP بخش)", rows.length ? fa(vwap) : "—"]
      ]) +
      (rows.length
        ? tableHTML(
            ["Timestamp (UTC)", "سمت", "قیمت", "مقدار", "ارزش معامله"],
            rows.slice(0, 12).map(r => [r.ts, r.side === "buy" ? "خرید" : "فروش", fa(r.price), fa(r.qty), fa(r.val)])
          )
        : `<div class="lab-warn">هیچ ردیفی با این فیلتر یافت نشد. حداقل مقدار را کمتر کن.</div>`);
  };
  stage.querySelectorAll("input,select").forEach(el => el.oninput = el.onchange = go);
  go();
}

// lab-34: Trade به OHLCV — نمایش هم‌زمان معاملات خام و جدول + نمودار OHLCV تجمیع‌شده
function lab34(stage) {
  stage.innerHTML = `
    <div class="controls">
      <label>تعداد معامله در هر بازه <output data-o="b">۴</output><input data-i="b" type="range" min="2" max="8" value="4"></label>
      <label>Seed <input data-i="seed" type="number" min="1" max="9999" value="42"></label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const bucket = +stage.querySelector('[data-i="b"]').value;
    const seed = +stage.querySelector('[data-i="seed"]').value || 42;
    stage.querySelector('[data-o="b"]').textContent = fa(bucket);
    const raw = series({ seed, start: 100, steps: 24, vol: 0.03 }).map((x, i) => ({
      t: i, time: `۱۰:${String(i).padStart(2, "0")}`, p: +x.p.toFixed(2), v: x.v
    }));
    const candles = ohlcv(raw, bucket).map((c, i) => ({ ...c, label: `ب${fa(i + 1)}` }));
    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["معاملات خام ورودی", fa(raw.length)],
        ["ردیف‌های OHLCV خروجی", fa(candles.length)],
        ["مجموع حجم خام / OHLCV (باید مساوی باشد)", `${fa(raw.reduce((s, x) => s + x.v, 0))} / ${fa(candles.reduce((s, c) => s + c.volume, 0))}`]
      ]) +
      `<div class="svg-wrap">${svgCandles({ candles, volumes: true, height: 240 })}</div>` +
      `<div class="lab-grid">
        <div class="lab-box"><h4>۸ معامله خام اول</h4>${tableHTML(["زمان", "قیمت", "مقدار"], raw.slice(0, 8).map(r => [r.time, fa(r.p), fa(r.v)]))}</div>
        <div class="lab-box"><h4>جدول OHLCV ساخته‌شده</h4>${tableHTML(["بازه", "O", "H", "L", "C", "V"], candles.map(c => [c.label, fa(c.open), fa(c.high), fa(c.low), fa(c.close), fa(c.volume)]))}</div>
      </div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.oninput = go);
  go();
}

// lab-35: JSON و CSV — تبدیل دوطرفه و اعتبارسنجی واقعی ساختار
function lab35(stage) {
  const sampleCsv = "time,price,quantity\n10:00,100,2\n10:01,102,1\n10:02,101,3\n10:03,103,2\n10:04,104,2";
  const sampleJson = JSON.stringify([
    { time: "10:00", price: 100, quantity: 2 },
    { time: "10:01", price: 102, quantity: 1 },
    { time: "10:02", price: 101, quantity: 3 },
    { time: "10:03", price: 103, quantity: 2 },
    { time: "10:04", price: 104, quantity: 2 }
  ], null, 2);
  stage.innerHTML = `
    <div class="lab-grid">
      <div class="lab-box">
        <h4>CSV (جدولی)</h4>
        <textarea class="code-box" data-i="csv">${esc(sampleCsv)}</textarea>
      </div>
      <div class="lab-box">
        <h4>JSON (ساختاریافته)</h4>
        <textarea class="code-box" data-i="json">${esc(sampleJson)}</textarea>
      </div>
    </div>
    <div class="lab-actions">
      <button class="btn-sm" data-a="c2j">تبدیل CSV ← JSON</button>
      <button class="secondary btn-sm" data-a="j2c">تبدیل JSON ← CSV</button>
      <button class="secondary btn-sm" data-a="val">اعتبارسنجی هر دو</button>
      <button class="secondary btn-sm" data-a="bad">تزریق خطای ساختاری نمونه</button>
    </div>
    <div data-role="out"></div>`;
  const csvEl = stage.querySelector('[data-i="csv"]');
  const jsonEl = stage.querySelector('[data-i="json"]');
  const outEl = stage.querySelector('[data-role="out"]');

  const parseCsv = txt => {
    const lines = txt.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return { err: "CSV باید حداقل یک سطر سرستون و یک سطر داده داشته باشد." };
    const headers = lines[0].split(",").map(s => s.trim());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map(s => s.trim());
      if (cols.length !== headers.length) return { err: `تعداد ستون در سطر ${fa(i + 1)} با سرستون هم‌خوان نیست.` };
      const obj = {};
      headers.forEach((h, idx) => {
        const v = cols[idx];
        obj[h] = h === "time" ? v : Number(v);
      });
      if (!Number.isFinite(obj.price) || !Number.isFinite(obj.quantity)) return { err: `مقدار عددی نامعتبر در سطر ${fa(i + 1)}.` };
      rows.push(obj);
    }
    return { rows, headers };
  };

  const validateAll = (msg = "") => {
    const c = parseCsv(csvEl.value);
    let jErr = "", jRows = null;
    try {
      const parsed = JSON.parse(jsonEl.value);
      if (!Array.isArray(parsed)) jErr = "JSON باید آرایه‌ای از شیءها باشد.";
      else if (parsed.some(o => !o || typeof o !== "object" || !Number.isFinite(Number(o.price)) || !Number.isFinite(Number(o.quantity)))) {
        jErr = "برخی شیءهای JSON فاقد کلیدهای عددی معتبر price/quantity هستند.";
      } else jRows = parsed;
    } catch (e) {
      jErr = "خطای نحوی JSON: " + e.message;
    }
    const ok = !c.err && !jErr;
    outEl.innerHTML =
      kpi([
        ["وضعیت CSV", c.err ? "دارای خطا" : `معتبر (${fa(c.rows.length)} ردیف)`, c.err ? "lab-bad" : "lab-good"],
        ["وضعیت JSON", jErr ? "دارای خطا" : `معتبر (${fa(jRows.length)} شیء)`, jErr ? "lab-bad" : "lab-good"],
        ["تطابق تعداد ردیف", ok && c.rows.length === jRows.length ? "یکسان" : "نامنطبق"]
      ]) +
      (c.err ? `<div class="lab-warn">خطای CSV: ${esc(c.err)}</div>` : "") +
      (jErr ? `<div class="lab-warn">خطای JSON: ${esc(jErr)}</div>` : "") +
      (msg && ok ? `<div class="lab-ok">${esc(msg)}</div>` : "");
  };

  stage.querySelector('[data-a="c2j"]').onclick = () => {
    const c = parseCsv(csvEl.value);
    if (!c.err) jsonEl.value = JSON.stringify(c.rows, null, 2);
    validateAll("CSV با موفقیت به JSON تبدیل و اعتبارسنجی شد.");
  };
  stage.querySelector('[data-a="j2c"]').onclick = () => {
    try {
      const arr = JSON.parse(jsonEl.value);
      if (Array.isArray(arr) && arr.length) {
        const keys = Object.keys(arr[0]);
        csvEl.value = [keys.join(","), ...arr.map(o => keys.map(k => o[k] ?? "").join(","))].join("\n");
      }
    } catch {}
    validateAll("JSON با موفقیت به CSV تبدیل و اعتبارسنجی شد.");
  };
  stage.querySelector('[data-a="val"]').onclick = () => validateAll("هر دو ساختار معتبرند.");
  stage.querySelector('[data-a="bad"]').onclick = () => {
    csvEl.value = "time,price,quantity\n10:00,100,2\n10:01,abc,1\n10:02,101";
    jsonEl.value = '[{"time":"10:00","price":100,"quantity":2}, {"time":"10:01","price":"bad"}]';
    validateAll();
  };
  validateAll("داده نمونه معتبر است؛ می‌توانی متن را ویرایش یا خطای ساختاری تزریق کنی.");
}

// lab-36: پاک‌سازی داده — دیتاست واقعی دارای تکرار، مقدار منفی، گمشده و ترتیب زمانی غلط + سیاست قابل انتخاب
function lab36(stage) {
  const dirty = [
    { id: 1, ts: "10:00", price: 100, qty: 2, issue: "سالم" },
    { id: 2, ts: "10:01", price: 102, qty: 3, issue: "سالم" },
    { id: 2, ts: "10:01", price: 102, qty: 3, issue: "ردیف تکراری (Duplicate)" },
    { id: 3, ts: "10:04", price: 105, qty: 2, issue: "زمان نامرتب (قبل از ۱۰:۰۲)" },
    { id: 4, ts: "10:02", price: 101, qty: -4, issue: "مقدار منفی نامعتبر" },
    { id: 5, ts: "10:03", price: null, qty: 2, issue: "قیمت گمشده (Missing)" },
    { id: 6, ts: "10:05", price: 104, qty: 5, issue: "سالم" }
  ];
  stage.innerHTML = `
    <div class="controls">
      <label><input data-i="dup" type="checkbox" checked> حذف ردیف‌های تکراری (ID یکسان)</label>
      <label><input data-i="neg" type="checkbox" checked> حذف مقدار/قیمت منفی یا صفر</label>
      <label><input data-i="miss" type="checkbox" checked> حذف ردیف دارای قیمت گمشده</label>
      <label><input data-i="sort" type="checkbox" checked> مرتب‌سازی صعودی بر اساس Timestamp</label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const rmDup = stage.querySelector('[data-i="dup"]').checked;
    const rmNeg = stage.querySelector('[data-i="neg"]').checked;
    const rmMiss = stage.querySelector('[data-i="miss"]').checked;
    const doSort = stage.querySelector('[data-i="sort"]').checked;

    const seen = new Set();
    const removed = [];
    let cleaned = [];
    for (const r of dirty) {
      if (rmDup && seen.has(r.id)) { removed.push([fa(r.id), r.ts, "تکرار شناسه"]); continue; }
      seen.add(r.id);
      if (rmMiss && (r.price === null || !Number.isFinite(r.price))) { removed.push([fa(r.id), r.ts, "قیمت گمشده"]); continue; }
      if (rmNeg && (r.qty <= 0 || (r.price !== null && r.price <= 0))) { removed.push([fa(r.id), r.ts, "مقدار منفی"]); continue; }
      cleaned.push({ ...r });
    }
    if (doSort) cleaned.sort((a, b) => a.ts.localeCompare(b.ts));

    const validRawPrices = dirty.filter(r => Number.isFinite(r.price)).map(r => r.price);
    const rawMean = validRawPrices.reduce((a, b) => a + b, 0) / validRawPrices.length;
    const rawVol = dirty.reduce((s, r) => s + r.qty, 0);
    const cleanPrices = cleaned.filter(r => Number.isFinite(r.price)).map(r => r.price);
    const cleanMean = cleanPrices.length ? cleanPrices.reduce((a, b) => a + b, 0) / cleanPrices.length : 0;
    const cleanVol = cleaned.reduce((s, r) => s + r.qty, 0);

    stage.querySelector('[data-role="out"]').innerHTML =
      kpi([
        ["ردیف خام / پس از پاک‌سازی", `${fa(dirty.length)} ← ${fa(cleaned.length)}`],
        ["تعداد ردیف حذف‌شده", fa(removed.length), removed.length ? "lab-good" : ""],
        ["مجموع حجم خام ← پاک‌شده", `${fa(rawVol)} ← ${fa(cleanVol)}`],
        ["میانگین قیمت خام ← پاک‌شده", `${fa(rawMean)} ← ${fa(cleanMean)}`]
      ]) +
      `<div class="lab-grid">
        <div class="lab-box"><h4>داده خروجی پس از اعمال سیاست</h4>${tableHTML(
          ["شناسه", "زمان", "قیمت", "مقدار", "برچسب اولیه"],
          cleaned.map(r => [fa(r.id), r.ts, r.price === null ? "گمشده" : fa(r.price), fa(r.qty), r.issue])
        )}</div>
        <div class="lab-box"><h4>گزارش ثبت‌شده پاک‌سازی (Audit Log)</h4>${removed.length
          ? tableHTML(["شناسه", "زمان", "علت حذف"], removed)
          : `<p class="lab-warn">هیچ ردیفی حذف نشد؛ داده‌های معیوب هنوز در محاسبه میانگین و حجم باقی مانده‌اند!</p>`}</div>
      </div>`;
  };
  stage.querySelectorAll("input").forEach(el => el.onchange = go);
  go();
}

// lab-37: ممیزی پاسخ AI — داده خام واقعی درس ۷ + مقایسه ادعاهای AI با بازسازی مستقل
function lab37(stage) {
  const rows = [
    { time: "10:00", price: 100, qty: 2 },
    { time: "10:01", price: 102, qty: 1 },
    { time: "10:02", price: 101, qty: 3 },
    { time: "10:03", price: 103, qty: 2 },
    { time: "10:04", price: 104, qty: 2 }
  ];
  const realVol = rows.reduce((s, r) => s + r.qty, 0); // 10
  const realClose = rows.at(-1).price; // 104
  const realAvg = rows.reduce((s, r) => s + r.price, 0) / rows.length; // 102
  const realVwap = rows.reduce((s, r) => s + r.price * r.qty, 0) / realVol; // 102.1

  const cases = [
    {
      title: "نمونه تمرین درس ۷ (خطای عددی در حجم و قیمت پایانی)",
      aiText: "«بر اساس ۵ معامله، حجم کل ۱۲ واحد و قیمت پایانی ۱۰۳ است؛ بنابراین قیمت در دقیقه ۱۰:۰۵ قطعاً به ۱۰۶ می‌رسد.»",
      checks: [
        ["حجم کل معاملات", "۱۲ واحد", `${fa(realVol)} واحد (۲+۱+۳+۲+۲)`, "نادرست ❌"],
        ["قیمت پایانی (۱۰:۰۴)", "۱۰۳", `${fa(realClose)} (آخرین ردیف)`, "نادرست ❌"],
        ["پیش‌بینی قطعی ۱۰۶", "ادعای قطعی آینده", "بدون شاهد؛ داده گذشته آینده را تضمین نمی‌کند", "ادعای بدون شاهد ⚠️"]
      ]
    },
    {
      title: "نمونه دوم (خلط میانگین ساده با VWAP)",
      aiText: "«میانگین ساده قیمت ۱۰۲ و VWAP دقیقاً برابر ۱۰۰ است؛ حجم کل نیز ۱۰ واحد است.»",
      checks: [
        ["میانگین ساده قیمت", "۱۰۲", `${fa(realAvg)}`, "درست ✅"],
        ["VWAP بازه", "۱۰۰", `${fa(realVwap, 2)} (۱۰۲۱ ÷ ۱۰)`, "نادرست ❌"],
        ["حجم کل", "۱۰ واحد", `${fa(realVol)} واحد`, "درست ✅"]
      ]
    }
  ];

  stage.innerHTML = `
    <div class="controls">
      <label>انتخاب پاسخ نمونه AI برای ممیزی<select data-i="case">${cases.map((c, i) => `<option value="${i}">${esc(c.title)}</option>`).join("")}</select></label>
      <label><input data-i="show" type="checkbox" checked> نمایش جدول ممیزی و بازسازی مستقل</label>
    </div>
    <div data-role="out"></div>`;
  const go = () => {
    const idx = +stage.querySelector('[data-i="case"]').value;
    const show = stage.querySelector('[data-i="show"]').checked;
    const cur = cases[idx];
    stage.querySelector('[data-role="out"]').innerHTML =
      `<div class="lab-box"><h4>داده خام مرجع (۵ معامله)</h4>${tableHTML(
        ["زمان", "قیمت", "مقدار", "ارزش (قیمت×مقدار)"],
        rows.map(r => [r.time, fa(r.price), fa(r.qty), fa(r.price * r.qty)])
      )}</div>` +
      `<div class="lab-warn"><b>متن پاسخ AI برای بررسی:</b> ${esc(cur.aiText)}</div>` +
      (show
        ? kpi([
            ["حجم بازسازی‌شده", `${fa(realVol)} واحد`],
            ["قیمت پایانی واقعی", fa(realClose)],
            ["میانگین ساده واقعی", fa(realAvg)],
            ["VWAP واقعی بازه", fa(realVwap, 2)]
          ]) +
          tableHTML(["شاخص", "ادعای AI", "محاسبه مستقل روی داده خام", "نتیجه ممیزی"], cur.checks)
        : `<p class="lab-note">تیک «نمایش جدول ممیزی» را بزن تا نتیجه محاسبه مستقل را با بررسی خودت مقایسه کنی.</p>`);
  };
  stage.querySelectorAll("input,select").forEach(el => el.onchange = go);
  go();
}

export const lesson7Labs = {
  "lab-33": lab33,
  "lab-34": lab34,
  "lab-35": lab35,
  "lab-36": lab36,
  "lab-37": lab37
};
