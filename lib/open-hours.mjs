// Season-aware "is it open" engine for data/seasonal-hours.json.
// Pure functions shared by the open-today page and scripts/check-open-hours.mjs.
// Rules: only a confirmed record can say "open"; anything past its validThrough date,
// outside every posted schedule, or unconfirmed returns "call" (call ahead), never a guess.

export const TIME_ZONE = "America/Detroit";
export const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad = (n) => String(n).padStart(2, "0");
export const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };

// ISO date math done in UTC so it never drifts with the server's own time zone.
export function addDays(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const weekday = (iso) => new Date(iso + "T12:00:00Z").getUTCDay();

// Anonymous Gregorian computus.
export function easter(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function thanksgiving(year) {
  const firstThursday = ((4 - weekday(`${year}-11-01`) + 7) % 7) + 1;
  return `${year}-11-${pad(firstThursday + 21)}`;
}

export function holidaysOn(iso) {
  const year = Number(iso.slice(0, 4)), md = iso.slice(5);
  const keys = [];
  if (iso === thanksgiving(year)) keys.push("thanksgiving");
  if (iso === addDays(thanksgiving(year), 1)) keys.push("black-friday");
  if (md === "12-24") keys.push("christmas-eve");
  if (md === "12-25") keys.push("christmas");
  if (md === "12-31") keys.push("new-years-eve");
  if (md === "01-01") keys.push("new-years-day");
  if (iso === easter(year)) keys.push("easter");
  return keys;
}

const matchesDay = (rule, iso, holidays) => rule === iso || holidays.includes(rule);

// A schedule range is either absolute (YYYY-MM-DD) or recurring every year (MM-DD, may wrap New Year).
export function inRange(from, to, iso) {
  if (from.length === 10) return iso >= from && iso <= to;
  const md = iso.slice(5);
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}

// Status of one venue record on one date: { state: "open"|"closed"|"call", hours?, label?, note? }
export function dayStatus(record, iso) {
  if (!record || record.status !== "confirmed") return { state: "call", note: record?.reason || "No verified hours." };
  if (iso > record.validThrough) return { state: "call", note: "Posted hours are due for a fresh check." };
  const holidays = holidaysOn(iso);
  for (const s of record.special || []) {
    const hit = s.on ? matchesDay(s.on, iso, holidays) : s.from && iso >= s.from && iso <= s.to;
    if (!hit) continue;
    if (s.hours === "call") return { state: "call", note: s.note || "Holiday hours are not posted." };
    return { state: "open", hours: s.hours, label: "Holiday hours" };
  }
  if ((record.closed || []).some((rule) => matchesDay(rule, iso, holidays))) return { state: "closed", label: "Closed for the holiday" };
  // Later schedules win so a narrower holiday window can sit on top of a general one.
  const schedule = [...(record.schedules || [])].reverse().find((s) => inRange(s.from, s.to, iso));
  if (!schedule) return { state: "call", note: "No posted hours cover this date yet." };
  const hours = schedule.days[DAY_KEYS[weekday(iso)]];
  return hours ? { state: "open", hours, label: schedule.label } : { state: "closed", label: schedule.label };
}

// Current date and minute-of-day in Traverse City, whatever the viewer's own time zone.
export function nowInTraverseCity(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(date).map((p) => [p.type, p.value])
  );
  return { iso: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

// Refines a same-day "open" into open now / opens later / closed for the day.
export function liveStatus(record, now) {
  const day = dayStatus(record, now.iso);
  if (day.state !== "open") return day;
  const [open, close] = day.hours.map(toMin);
  if (now.minutes < open) return { ...day, live: "later" };
  if (now.minutes < close) return { ...day, live: "now", minutesLeft: close - now.minutes };
  return { ...day, live: "done" };
}

export function fmtTime(t) {
  const [h, m] = t.split(":").map(Number);
  const ap = h >= 12 ? "pm" : "am";
  const hr = h % 12 || 12;
  return m ? `${hr}:${pad(m)}${ap}` : `${hr}${ap}`;
}
export const fmtHours = (hours) => `${fmtTime(hours[0])} to ${fmtTime(hours[1])}`;

// The next Saturday and Sunday on or after a date (the "this weekend" answer).
export function weekendOf(iso) {
  const wd = weekday(iso);
  if (wd === 0) return [addDays(iso, -1), iso];
  const sat = addDays(iso, (6 - wd + 7) % 7);
  return [sat, addDays(sat, 1)];
}

// The first date on or after `iso` that falls on `day` and is not a holiday (for "typical" answers).
export function nextRegular(iso, day) {
  let d = iso;
  for (let i = 0; i < 21; i++, d = addDays(d, 1)) if (weekday(d) === day && !holidaysOn(d).length) return d;
  return d;
}
