// Keep the map, suggestion, route and shared-day rebuild on the same date rules.
import { dayStatus, holidaysOn, weekday, DAY_NAMES, toMin } from "./open-hours.mjs";
import hours from "../data/seasonal-hours.json" with { type: "json" };

const records = new Map(hours.venues.map(v => [v.id, v]));
export const dateOK = iso => typeof iso === "string" && /^20\d\d-\d\d-\d\d$/.test(iso)
  && Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().slice(0,10) === iso;
const safeTime = t => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
const unknown = {open:0, close:1440, callAhead:true}; // unconstrained, not an opening time
export function roomWindow(v,date) {
  if (!dateOK(date) || (v.status && v.status !== "open")) return null;
  const record = records.get(v.id);
  if (record) {
    const status = dayStatus(record,date);
    if (status.state === "closed") return null;
    if (status.state !== "open" || (holidaysOn(date).length && status.label !== "Holiday hours")) return unknown;
    return {open:toMin(status.hours[0]), close:toMin(status.hours[1]),callAhead:false};
  }
  if (v.needsHours || v.category === "winery" || (!v.isPoi && holidaysOn(date).length)) return unknown;
  const h = v.hours?.[DAY_NAMES[weekday(date)]];
  if (!h || h.closed) return null;
  return {open:toMin(h.open), close:toMin(h.close),callAhead:false};
}

export function planningLeg(a,b) {
  const r = Math.PI/180;
  const h = Math.sin((b.lat-a.lat)*r/2)**2 + Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;
  // Great-circle screening allowance plus time to park. A road check can change this.
  return Math.ceil(6 + 2.5*7917.6*Math.asin(Math.sqrt(h)));
}
export function usableRoad(data,count) {
  return data?.ok && Array.isArray(data.legs) && data.legs.length === count+1
    && data.legs.every(l=>Number.isFinite(l?.durationMin) && l.durationMin>=0 && l.durationMin<1440)
    && Array.isArray(data.geometry) && data.geometry.length>1 && data.geometry.length<=15000
    && data.geometry.every(p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite)
      && Math.abs(p[0])<=90 && Math.abs(p[1])<=180);
}
export function formatTime(m) {
  return (Math.floor(m/60)%12||12) + (m%60 ? ":" + String(m%60).padStart(2,"0") : "") + (m>=720?" pm":" am");
}
export function previewPair(pair, options, index, origins) {
  if (pair.ids.length!==2) return {error:"Choose a different pair."};
  return previewStops(pair.ids,options,index,origins);
}
export function previewStops(ids, options, index, origins) {
  const {date,start,doneBy,origin}=options, base=origins[origin];
  if (!base || !dateOK(date) || !safeTime(start) || !safeTime(doneBy) || start>=doneBy)
    return {error:"Choose a date and a return later than your start."};
  const places=ids.map(id=>index.get(id));
  if (![1,2].includes(places.length) || places.some(x=>!x) || places[0]===places[1]) return {error:"Choose a different pair."};
  for(const v of places) if (!roomWindow(v,date)) return {error:v.name+" is closed on this date."};
  const results=[];
  for (const order of (places.length===1?[places]:[places,[...places].reverse()])) {
    let clock=toMin(start), previous=base, pause=false, drive=0;
    const stops=[];
    for(const v of order) {
      const w=roomWindow(v,date);
      const leg=planningLeg(previous,v);
      if(stops.length && clock>=750){clock+=45;pause=true;}
      drive+=leg;
      const arrive=Math.max(clock+leg,w.open);
      clock=arrive+v.dwellMinutes;
      if(clock>w.close-15)break;
      stops.push({v,arrive,leave:clock,...w});
      previous=v;
    }
    if(stops.length!==places.length)continue;
    const back=planningLeg(previous,base);
    const finish=clock+back;
    if(finish<=toMin(doneBy))results.push({stops,finish,drive:drive+back,pause,unknown:stops.filter(s=>s.callAhead).length});
  }
  return results.sort((a,b)=>a.finish-b.finish)[0] || {error:places.length===1?"This visit and return won’t fit. Change the time or date.":"Both stops won’t fit. Leave earlier or try a shorter trip."};
}
