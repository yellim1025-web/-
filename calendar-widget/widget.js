// 오늘 달력: a tear-off calendar leaf with today's date, the month grid, and the days left to New Year.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const nextOccurrence = (month, n, now, zone) => { const today = dayOf(now, zone), year = partsOf(today).year; for (let y = year; y <= year + 8; y++) { const day = dayAt(y, +month, +n); if (day >= today && partsOf(day).n === +n) return day; } return undefined; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));

const S = system({ ground: { light: "#FFCCDB", dark: "#460E25" }, well: { light: "#FFB8CD", dark: "#5E1433" }, ink: { light: "#470A21", dark: "#FFEAF0" }, gray: { light: "#470A21B3", dark: "#FFEAF0B3" }, accent: { light: "#B00E38", dark: "#FF8FB0" }, muted: { light: "#470A21B0", dark: "#FFEAF094" } });
const { t, second, hero } = S;
const WD = ["일", "월", "화", "수", "목", "금", "토"];

// All the facts of one day.
const facts = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today);
  const left = nextOccurrence(1, 1, ctx.now, ctx.timeZone) - today;
  const yearLen = dayAt(p.year + 1, 1, 1) - dayAt(p.year, 1, 1), doy = dayOfYear(today);
  return { today, p, left, doy, yearLen, pct: share(doy, yearLen), wd: WD[p.weekday] + "요일",
    dday: left === 0 ? "새해 첫날" : "새해까지 " + left + "일", short: left === 0 ? "D-day" : "D-" + left };
};

// The motif: a tear-off calendar leaf, the month on a red band, today's number on the page.
const leaf = (f, o, numFont, ...more) => VStack({ spacing: 0, background: S.well, cornerRadius: 16, ...o },
  t(f.p.month + "월" + (o.band ? " " + f.wd : ""), 15, "bold", { color: S.ground, background: S.accent, height: 24, maxWidth: "infinity" }),
  VStack({ spacing: 2, ...FULL }, t(f.p.n, numFont, "bold", { accentable: true, contentTransition: "numericText" }), ...more));

// The month grid: Sunday in the accent, past days faint, today on a filled circle.
const grid = (f, w, h, font, head = true) => {
  const weeks = monthGrid(f.p.year, f.p.month), cw = w / 7, lh = head ? 13 * 1.3 + 6 : 0, rh = (h - lh) / weeks.length;
  const cell = c => {
    if (!c.inMonth) return Rectangle({ fill: "clear", width: cw, height: rh });
    const isToday = c.day === f.today, sun = partsOf(c.day).weekday === 0;
    const label = t(c.n, font, isToday ? "bold" : "regular", { color: isToday ? S.ground : c.day < f.today ? S.muted : sun ? S.accent : S.ink, monospacedDigit: true });
    return ZStack({ width: cw, height: rh }, isToday ? Capsule({ fill: S.accent, width: cw - 2, height: rh - 1 }) : null, label);
  };
  return VStack({ spacing: 0, width: w, height: h },
    head ? HStack({ spacing: 0, height: lh, align: "top" }, WD.map((x, i) => t(x, 13, i === f.p.weekday ? "bold" : "semibold", { width: cw, textAlign: "center", color: i === 0 || i === f.p.weekday ? S.accent : S.gray }))) : null,
    weeks.map(row => HStack({ spacing: 0, height: rh }, row.map(cell))));
};

// The year as 12 rows of days, one row a month.
const year = (f, w) => {
  const data = [];
  for (let m = 1; m <= 12; m++) for (let n = 1; n <= 31; n++) { const day = dayAt(f.p.year, m, n); data.push(n > daysInMonth(f.p.year, m) ? null : day < f.today ? 0.55 : day === f.today ? 1 : 0); }
  return Dots({ data, columns: 31, gap: 0.3, color: S.accent, today: (f.p.month - 1) * 31 + f.p.n - 1, width: w, height: w * 12 / 31, label: "올해 " + f.pct + "% 지남" });
};

widget = {
  layout: 2,
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const f = facts(ctx), fam = ctx.family, W = ctx.width - 40, H = ctx.height - 40;
    const root = { ...S.root, design: "rounded" };
    if (fam === "small")
      return VStack({ ...root, spacing: 0 }, leaf(f, { ...FULL, margin: -4 }, 48, second(f.wd, 15), t(f.dday, 13, "semibold", { color: S.accent, padding: { top: 4 } })));
    if (fam === "medium")
      return HStack({ ...root, spacing: 16, align: "top" },
        leaf(f, { width: 104, height: H + 4, cornerRadius: "concentric", margin: { leading: -2, top: -2, bottom: -2 }, padding: { bottom: 4 }, band: true }, 48, t("새해 " + f.short, 15, "semibold", { color: S.accent })),
        grid(f, W - 120, H, 13, false));
    const top = 96, gh = fam === "large" ? H - top - 16 : 214;
    return VStack({ ...root, spacing: 16, align: "leading" },
      HStack({ spacing: 16, height: top, align: "center" },
        leaf(f, { width: top, height: top, margin: { leading: -4, top: -4 } }, 34, second(f.wd, 15)),
        VStack({ align: "leading", spacing: 6, maxWidth: "infinity", frameAlign: "leading" },
          hero("새해까지", f.left === 0 ? "오늘!" : f.left + "일"),
          second("올해 " + f.doy + "번째 날 · " + f.pct + "%", 15))),
      grid(f, W, gh, 15),
      fam === "extraLarge" ? VStack({ align: "leading", spacing: 8, maxWidth: "infinity" },
        second(f.p.year + "년 한눈에 보기", 15), year(f, W)) : null);
  },
  lockScreen: {
    circular: ctx => { const f = facts(ctx); return VStack({ spacing: 0 }, Text(f.p.month + "월", { font: 13, color: "secondary", lineLimit: 1 }), Text(String(f.p.n), { font: 28, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const f = facts(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(f.p.month + "월 " + f.p.n + "일 " + f.wd, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(f.dday, { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: f.doy, total: f.yearLen })); },
    inline: ctx => { const f = facts(ctx); return Text(f.p.month + "월 " + f.p.n + "일 · 새해 " + f.short); },
  },
};
