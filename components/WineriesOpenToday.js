"use client";

// Live "open today / this weekend" answer. Computed in the browser from verified seasonal
// hours (data/seasonal-hours.json) against the current time in Traverse City, so it needs
// no server function and stays correct between deploys until a record's validThrough date.
import { useEffect, useState } from "react";
import {
  addDays, dayStatus, liveStatus, nowInTraverseCity, weekendOf, fmtHours, fmtTime, DAY_NAMES, weekday,
} from "@/lib/open-hours.mjs";

const AREA_LABEL = { "old-mission": "Old Mission", leelanau: "Leelanau", "traverse-city": "Traverse City", outer: "Nearby" };

function dayLabel(iso, todayIso) {
  if (iso === todayIso) return "Today";
  if (iso === addDays(todayIso, 1)) return "Tomorrow";
  return DAY_NAMES[weekday(iso)];
}

function longDate(iso) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
}

function Row({ v, status, isToday }) {
  let when = "";
  if (status.state === "open") {
    when = fmtHours(status.hours);
    if (isToday && status.live === "now") when = `Open now, until ${fmtTime(status.hours[1])}`;
    if (isToday && status.live === "later") when = `Opens at ${fmtTime(status.hours[0])}, until ${fmtTime(status.hours[1])}`;
    if (isToday && status.live === "done") when = `Closed for the day (was ${fmtHours(status.hours)})`;
  }
  return (
    <li className="ot-row">
      <div className="ot-name">
        <a href={`/winery/${v.id}`}>{v.name}</a>
        <span className="ot-place">{v.town} · {AREA_LABEL[v.area] || v.area}{v.category === "cidery" ? " · cidery" : ""}</span>
      </div>
      <div className="ot-when">
        {status.state === "open" && <span>{when}</span>}
        {status.state === "closed" && <span>{status.label === "Closed for the holiday" ? "Closed for the holiday" : "Closed"}</span>}
        {status.state === "call" && (
          <span>
            Call ahead{v.phone ? <>: <a href={`tel:${v.phone.replace(/[^+\d]/g, "")}`}>{v.phone.replace(/^\+1 /, "")}</a></> : null}
          </span>
        )}
        {status.state !== "call" && v.record?.source && (
          <a className="ot-source" href={v.record.source} rel="nofollow noopener" target="_blank">hours source</a>
        )}
      </div>
    </li>
  );
}

export default function WineriesOpenToday({ venues, checkedLabel }) {
  const [now, setNow] = useState(null);
  const [pick, setPick] = useState(0);
  const [area, setArea] = useState("all");

  useEffect(() => {
    setNow(nowInTraverseCity());
    const t = setInterval(() => setNow(nowInTraverseCity()), 60000);
    return () => clearInterval(t);
  }, []);

  if (!now) {
    return <div className="ot-box" aria-live="polite"><p className="ot-loading">Checking which wineries are open right now in Traverse City…</p></div>;
  }

  const [sat, sun] = weekendOf(now.iso);
  const days = [now.iso, addDays(now.iso, 1), sat, sun].filter((d, i, a) => a.indexOf(d) === i);
  const iso = days[Math.min(pick, days.length - 1)];
  const isToday = iso === now.iso;
  const list = venues.filter((v) => area === "all" || v.area === area);
  const rows = list.map((v) => ({ v, status: isToday ? liveStatus(v.record, now) : dayStatus(v.record, iso) }));

  const groups = isToday
    ? [
        ["Open now", rows.filter((r) => r.status.state === "open" && r.status.live === "now")],
        ["Opening later today", rows.filter((r) => r.status.state === "open" && r.status.live === "later")],
        ["Closed now", rows.filter((r) => r.status.state === "closed" || (r.status.state === "open" && r.status.live === "done"))],
        ["Call ahead", rows.filter((r) => r.status.state === "call")],
      ]
    : [
        ["Open", rows.filter((r) => r.status.state === "open")],
        ["Closed", rows.filter((r) => r.status.state === "closed")],
        ["Call ahead", rows.filter((r) => r.status.state === "call")],
      ];
  const tomorrowCount = list.filter((v) => dayStatus(v.record, addDays(now.iso, 1)).state === "open").length;
  const openCount = rows.filter((r) => r.status.state === "open" && (!isToday || r.status.live !== "done")).length;

  return (
    <div className="ot-box">
      <div className="ot-controls" role="group" aria-label="Choose a day">
        {days.map((d, i) => (
          <button key={d} type="button" className={i === pick ? "chip chip-on" : "chip"} aria-pressed={i === pick} onClick={() => setPick(i)}>
            {dayLabel(d, now.iso)}
          </button>
        ))}
      </div>
      <div className="ot-controls" role="group" aria-label="Choose an area">
        {[["all", "All"], ["old-mission", "Old Mission"], ["leelanau", "Leelanau"], ["traverse-city", "Traverse City"]].map(([key, label]) => (
          <button key={key} type="button" className={key === area ? "chip chip-on" : "chip"} aria-pressed={key === area} onClick={() => setArea(key)}>
            {label}
          </button>
        ))}
      </div>
      <p className="ot-answer" aria-live="polite">
        <strong>{longDate(iso)}:</strong>{" "}
        {isToday && openCount === 0
          ? `Every tasting room has closed for today. Tomorrow, ${tomorrowCount} ${tomorrowCount === 1 ? "posts" : "post"} hours.`
          : isToday
          ? `${openCount} ${openCount === 1 ? "is" : "are"} open now or later today, out of ${rows.length} listed.`
          : `${openCount} ${openCount === 1 ? "posts" : "post"} hours for this day, out of ${rows.length} listed.`}{" "}
        Hours checked on each winery&apos;s own site, {checkedLabel}.
      </p>
      {groups.map(([title, items]) =>
        items.length ? (
          <section key={title} className="ot-group">
            <h3>{title} <span className="ot-count">{items.length}</span></h3>
            <ul className="ot-list">
              {items.map(({ v, status }) => <Row key={v.id} v={v} status={status} isToday={isToday} />)}
            </ul>
          </section>
        ) : null
      )}
    </div>
  );
}
