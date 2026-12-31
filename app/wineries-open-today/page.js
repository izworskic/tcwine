import { pageCredit } from "@/lib/page-credit.mjs";
import venues from "@/data/venues.json";
import seasonal from "@/data/seasonal-hours.json";
import WineriesOpenToday from "@/components/WineriesOpenToday";
import {
  addDays, dayStatus, nextRegular, inRange, fmtTime, DAY_KEYS,
} from "@/lib/open-hours.mjs";

const BASE = "https://tcwine.chrisizworski.com";
const PATH = "/wineries-open-today";
const TITLE = "Traverse City Wineries Open Today & This Weekend";
const DESCRIPTION =
  "Which Traverse City wineries are open today? Winter hours for Old Mission and Leelanau, checked on each winery's own site, with call-ahead flags, not guesses.";

const records = new Map(seasonal.venues.map((r) => [r.id, r]));
const list = venues
  .filter((v) => v.category === "winery" || v.category === "cidery")
  .map((v) => ({ id: v.id, name: v.name, town: v.town, area: v.area, category: v.category, phone: v.phone, record: records.get(v.id) }))
  .sort((a, b) => a.name.localeCompare(b.name));

const confirmed = list.filter((v) => v.record?.status === "confirmed");
const unconfirmed = list.filter((v) => v.record?.status !== "confirmed");

const checked = seasonal.checkedAt;
const checkedLabel = new Date(checked + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });

// "Typical" answers use regular (non-holiday) days in the week after the check date.
const base = addDays(checked, 7);
const ref = { mon: nextRegular(base, 1), fri: nextRegular(base, 5), sat: nextRegular(base, 6), sun: nextRegular(base, 0) };
const refMonth = new Date(ref.sat + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long" });
// The by-winery list shows only hours still in force for the reference week; anything that
// has expired (for example November-only hours) moves to call ahead, matching the live answer.
const current = confirmed.filter((v) => v.record.validThrough >= ref.sat && scheduleFor(v.record, ref.sat));
const expired = confirmed.filter((v) => !current.includes(v));
const openOn = (iso) => list.filter((v) => dayStatus(v.record, iso).state === "open");
const names = (arr) => {
  const n = arr.map((v) => v.name);
  return n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
};
const satOpen = openOn(ref.sat);
const monOpen = openOn(ref.mon);
const sunOpen = openOn(ref.sun);
const lateOpen = list.filter((v) =>
  [ref.fri, ref.sat].some((d) => { const s = dayStatus(v.record, d); return s.state === "open" && s.hours[1] >= "19:00"; })
);
const lateOpenSet = new Set(lateOpen.map((v) => v.id));

// Condensed weekly text for the schedule in force on a date, e.g. "Sun-Thu 11am-5pm; Fri-Sat 11am-6pm".
const ABBR = { sun: "Sun", mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat" };
function weekText(schedule) {
  const order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const runs = [];
  for (const k of order) {
    const h = schedule.days[k];
    const key = h ? `${fmtTime(h[0])}-${fmtTime(h[1])}` : "closed";
    const last = runs[runs.length - 1];
    if (last && last.key === key) last.end = k; else runs.push({ key, start: k, end: k });
  }
  return runs.map((r) => `${ABBR[r.start]}${r.start === r.end ? "" : "-" + ABBR[r.end]} ${r.key}`).join("; ");
}
function scheduleFor(record, iso) {
  return [...(record.schedules || [])].reverse().find((s) => inRange(s.from, s.to, iso));
}

export const metadata = pageCredit({
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { type: "website", title: TITLE, description: DESCRIPTION, url: BASE + PATH, siteName: "Traverse City Wine Country Planner" },
});

const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": BASE + PATH,
      url: BASE + PATH,
      name: TITLE,
      description: DESCRIPTION,
      dateModified: checked,
      author: { "@id": "https://chrisizworski.com/#person" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: BASE },
        { "@type": "ListItem", position: 2, name: "Wineries open today", item: BASE + PATH },
      ],
    },
  ],
};

export default function Page() {
  return (
    <main className="tc-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <h1>Traverse City Wineries Open Today and This Weekend</h1>
      <p className="search-lede">
        Most Traverse City wineries stay open in winter, but on shorter hours, and many close a few days a week. This page uses
        winter hours checked on each winery&apos;s own website on {checkedLabel}, not summer schedules. {confirmed.length} of the{" "}
        {list.length} wineries and cideries we track post current hours. The other {unconfirmed.length} are marked call ahead with a
        phone number, because a guess sends you to a locked door.
      </p>

      <WineriesOpenToday venues={list} checkedLabel={checkedLabel} />

      <section className="quick-answer">
        <h2>Are Traverse City wineries open in winter?</h2>
        <p>
          Yes, most are, on shorter hours. Of the {confirmed.length} Old Mission and Leelanau wineries and cideries whose own websites
          posted current hours on {checkedLabel}, {satOpen.length} are open on a regular {refMonth} Saturday, usually from late morning or noon
          until 5 to 7pm. Winter closing days vary by winery: several close Tuesday and Wednesday, and a few open only Friday through Sunday.
          Holidays matter too. Thanksgiving, Christmas Eve, Christmas Day and New Year&apos;s Day close many tasting rooms, and some post
          special short hours for Christmas Eve and New Year&apos;s Eve. Summer hours on map apps and older guides can run an hour or more
          later than winter reality. Another {unconfirmed.length} wineries and cideries post no reliable winter schedule at all, so call
          them before you drive out.
        </p>

        <h2>Which Traverse City wineries are open on Mondays in winter?</h2>
        <p>
          On a regular {refMonth} Monday, {monOpen.length} of the wineries and cideries with verified winter hours are open: {names(monOpen)}.
          Mondays are easier than midweek: Tuesday and Wednesday are the most common winter closing days around Traverse City. Old Mission
          Peninsula is the safest bet, because most of its tasting rooms keep daily winter hours. Hours were checked on each winery&apos;s own website on {checkedLabel}.
        </p>

        <h2>Which Traverse City wineries are open on Sundays in winter?</h2>
        <p>
          On a regular {refMonth} Sunday, {sunOpen.length} wineries and cideries with verified winter hours are open: {names(sunOpen)}. Most
          open between 11am and 1pm and close by 5 or 6pm, so a Sunday tasting day should start early. Hours were checked on each
          winery&apos;s own website on {checkedLabel}.
        </p>

        <h2>Which Traverse City wineries are open late?</h2>
        <p>
          In winter, few tasting rooms stay open past 6pm. On a regular {refMonth} Friday or Saturday, {lateOpen.length} with verified hours
          stay open until 7pm or later: {names(lateOpen)}. Everywhere else, plan to finish your last tasting by about 5pm. Hours were
          checked on each winery&apos;s own website on {checkedLabel}.
        </p>

        <h2>Why do some wineries say call ahead?</h2>
        <p>
          A winery is marked call ahead when its own website lists no hours, lists two different schedules, or only shows hours for a
          season that has ended. We do not fill those gaps with hours from map apps, trail sites or old articles, because those often
          carry summer or prior-year schedules. Posted hours without a stated season are also re-checked every few weeks. Until then,
          that winery drops to call ahead rather than showing hours that may have changed.
        </p>
      </section>

      <section>
        <h2>Posted winter hours by winery</h2>
        <p>Hours in force the week after {checkedLabel}, from each winery&apos;s own website. Holiday closures are applied in the live answer above.</p>
        <ul className="ot-static">
          {current.map((v) => {
            const s = scheduleFor(v.record, ref.sat);
            return (
              <li key={v.id}>
                <a href={`/winery/${v.id}`}>{v.name}</a>, {v.town}: {s ? `${weekText(s)} (${s.label.toLowerCase()})` : "see source"}.{" "}
                {lateOpenSet.has(v.id) ? "Open late on weekends. " : ""}
                <a href={v.record.source} rel="nofollow noopener">Source: {v.record.sourceLabel}</a>.
              </li>
            );
          })}
        </ul>
        <h3>Call ahead before visiting</h3>
        <ul className="ot-static">
          {expired.map((v) => (
            <li key={v.id}>
              <a href={`/winery/${v.id}`}>{v.name}</a>, {v.town}: posted hours only through{" "}
              {new Date(v.record.validThrough + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" })}.
              {v.phone ? ` Phone ${v.phone.replace(/^\+1 /, "")}.` : ""}
            </li>
          ))}
          {unconfirmed.map((v) => (
            <li key={v.id}>
              <a href={`/winery/${v.id}`}>{v.name}</a>, {v.town}: {v.record?.reason || "No verified hours."}
              {v.phone ? ` Phone ${v.phone.replace(/^\+1 /, "")}.` : ""}
            </li>
          ))}
        </ul>
        <p>
          Planning the whole day? <a href="/">Open the route planner</a>, or compare <a href="/old-mission-peninsula-wineries">Old Mission</a>{" "}
          and <a href="/leelanau-peninsula-wine-trail">Leelanau</a> wineries.
        </p>
      </section>
    </main>
  );
}
