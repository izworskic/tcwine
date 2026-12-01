// Gate for data/seasonal-hours.json and lib/open-hours.mjs.
// Fails if a winery or cidery is missing, if a confirmed record lacks an official source,
// if hours are malformed, or if the engine's holiday, season and time-zone rules regress.
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  dayStatus, liveStatus, easter, thanksgiving, holidaysOn, nowInTraverseCity, weekendOf, inRange, toMin,
} from "../lib/open-hours.mjs";

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const venues = JSON.parse(read("../data/venues.json"));
const raw = read("../data/seasonal-hours.json");
const data = JSON.parse(raw);
const byId = new Map(data.venues.map((r) => [r.id, r]));
const ISO = /^\d{4}-\d{2}-\d{2}$/, MD = /^\d{2}-\d{2}$/, HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const HOLIDAYS = ["thanksgiving", "black-friday", "christmas-eve", "christmas", "new-years-eve", "new-years-day", "easter"];

assert.doesNotMatch(raw, /—|–/, "no em or en dashes in seasonal hours data");
assert.match(data.checkedAt, ISO);

// Every winery and cidery has exactly one record, and every record maps to a real venue.
const tracked = venues.filter((v) => v.category === "winery" || v.category === "cidery");
for (const v of tracked) assert.ok(byId.has(v.id), `missing seasonal record for ${v.id}`);
assert.equal(byId.size, data.venues.length, "duplicate seasonal record ids");
for (const r of data.venues) assert.ok(venues.some((v) => v.id === r.id), `unknown venue id ${r.id}`);

for (const r of data.venues) {
  assert.ok(["confirmed", "unconfirmed"].includes(r.status), `${r.id}: bad status`);
  if (r.status === "unconfirmed") { assert.ok(r.reason, `${r.id}: unconfirmed needs a reason`); continue; }
  assert.match(r.source || "", /^https:\/\//, `${r.id}: confirmed needs an https source`);
  assert.ok(r.sourceLabel, `${r.id}: needs a source label`);
  assert.match(r.validThrough || "", ISO, `${r.id}: validThrough`);
  assert.ok(r.validThrough >= data.checkedAt, `${r.id}: validThrough before the check date`);
  assert.ok(r.schedules?.length, `${r.id}: needs a schedule`);
  for (const s of r.schedules) {
    assert.ok((ISO.test(s.from) && ISO.test(s.to)) || (MD.test(s.from) && MD.test(s.to)), `${r.id}: schedule range format`);
    if (ISO.test(s.from)) assert.ok(s.from <= s.to, `${r.id}: schedule range reversed`);
    // Absolute ranges must not outlive validThrough; posted hours expire rather than linger.
    if (ISO.test(s.to)) assert.ok(s.to <= r.validThrough, `${r.id}: schedule runs past validThrough`);
    for (const k of ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]) {
      assert.ok(k in s.days, `${r.id}: ${k} missing (use null for closed)`);
      const h = s.days[k];
      if (h === null) continue;
      assert.ok(HM.test(h[0]) && HM.test(h[1]) && toMin(h[0]) < toMin(h[1]), `${r.id}: bad hours on ${k}`);
    }
  }
  for (const c of r.closed || []) assert.ok(HOLIDAYS.includes(c) || ISO.test(c), `${r.id}: bad closed rule ${c}`);
  for (const sp of r.special || []) {
    assert.ok(sp.on ? HOLIDAYS.includes(sp.on) || ISO.test(sp.on) : ISO.test(sp.from) && ISO.test(sp.to), `${r.id}: bad special rule`);
    assert.ok(sp.hours === "call" || (HM.test(sp.hours[0]) && HM.test(sp.hours[1])), `${r.id}: bad special hours`);
  }
}

// Calendar rules.
assert.equal(easter(2027), "2027-03-28");
assert.equal(easter(2026), "2026-04-05");
assert.equal(thanksgiving(2026), "2026-11-26");
assert.equal(thanksgiving(2027), "2027-11-25");
assert.deepEqual(holidaysOn("2026-11-27"), ["black-friday"]);
assert.ok(inRange("11-01", "04-30", "2027-01-10") && inRange("11-01", "04-30", "2026-11-30") && !inRange("11-01", "04-30", "2027-06-01"));
assert.deepEqual(weekendOf("2026-11-30"), ["2026-12-05", "2026-12-06"]);
assert.deepEqual(weekendOf("2026-12-06"), ["2026-12-05", "2026-12-06"]);

// Venue behavior against hours read off the wineries' own pages.
const st = (id, iso) => dayStatus(byId.get(id), iso);
assert.deepEqual(st("chateau-grand-traverse", "2026-12-05").hours, ["11:00", "18:00"], "CGT winter Saturday");
assert.deepEqual(st("chateau-grand-traverse", "2027-07-04").hours, ["10:00", "19:00"], "CGT recurring summer Sunday");
assert.equal(st("tabone", "2026-12-08").state, "closed", "Tabone closed Tuesdays");
assert.equal(st("tabone", "2026-11-27").state, "closed", "Tabone closed Black Friday");
assert.equal(st("brys-estate", "2027-01-02").state, "call", "Brys posts no January hours");
assert.equal(st("good-harbor", "2026-12-01").state, "call", "November-only hours expire");
assert.deepEqual(st("mawby", "2026-12-04").hours, ["12:00", "18:00"], "MAWBY live-music Friday runs late");
assert.equal(st("mawby", "2026-12-24").state, "closed");
assert.deepEqual(st("peninsula-cellars", "2026-12-24").hours, ["10:00", "15:00"], "holiday special beats the weekly schedule");
assert.equal(st("chateau-chantal", "2026-12-25").state, "closed");
assert.deepEqual(st("suttons-bay-ciders", "2026-12-21").hours, ["12:00", "18:00"], "holiday window opens Mondays");
assert.equal(st("suttons-bay-ciders", "2026-12-25").state, "closed");
assert.equal(st("suttons-bay-ciders", "2026-12-07").state, "closed", "closed Mondays outside the holiday window");
assert.equal(st("boathouse-vineyards", "2026-12-28").state, "call", "open but unposted holiday-week hours stay call ahead");
assert.equal(st("chateau-fontaine", "2026-11-30").state, "call", "date between two posted ranges is not guessed");
assert.equal(st("2-lads", "2026-12-05").state, "call", "unconfirmed never says open");
assert.equal(st("black-star-farms-old-mission", "2027-01-16").state, "call", "posted hours expire at validThrough");

// Time zone: 2026-12-05 17:30 UTC is 12:30pm in Traverse City (EST, UTC-5).
const tc = nowInTraverseCity(new Date("2026-12-05T17:30:00Z"));
assert.deepEqual(tc, { iso: "2026-12-05", minutes: 750 });
// Just after midnight UTC is still the previous evening in Michigan.
assert.equal(nowInTraverseCity(new Date("2026-12-06T03:00:00Z")).iso, "2026-12-05");
assert.equal(liveStatus(byId.get("chateau-grand-traverse"), tc).live, "now");
assert.equal(liveStatus(byId.get("chateau-grand-traverse"), { iso: "2026-12-05", minutes: 600 }).live, "later");
assert.equal(liveStatus(byId.get("chateau-grand-traverse"), { iso: "2026-12-05", minutes: 1100 }).live, "done");

// The page must read seasonal hours, never the summer schedule in venues.json.
const page = read("../app/wineries-open-today/page.js");
const component = read("../components/WineriesOpenToday.js");
assert.match(page, /@\/data\/seasonal-hours\.json/);
assert.doesNotMatch(page + component, /\.hours\?\.\[|v\.hours\b|openDays/);
assert.doesNotMatch(page + component, /—|–/);
assert.match(read("../app/sitemap.js"), /"wineries-open-today"/);
// The by-winery list must drop expired hours to call ahead, the same as the live answer.
assert.match(page, /validThrough >= ref\.sat/);
assert.match(page, /expired\.map/);

const confirmed = data.venues.filter((r) => r.status === "confirmed").length;
console.log(`open-hours: ${data.venues.length} records, ${confirmed} confirmed, ${data.venues.length - confirmed} call ahead; all checks pass`);
