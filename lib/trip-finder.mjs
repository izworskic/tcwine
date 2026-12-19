import { planningLeg, previewPair, previewStops, roomWindow, dateOK } from "./field-time.mjs";

// Only use explicit visitor-facing fields. In particular, "Grand Traverse Bay loop"
// in an address or a note is not evidence of a water view.
export const inRegion = (v,edition) => v.area!=="outer" &&
  (edition==="lee" ? v.area==="leelanau" : edition==="old" ? v.area==="old-mission" : true);

export const themes = {
  tc:[["Short drive"], ["Bay views","chateau-chantal"], ["Sparkling","mawby"]],
  lee:[["Short drive"], ["Sparkling","mawby"], ["Dry whites","blustone"]],
  old:[["Short drive"], ["Bay views","chateau-chantal"], ["Riesling","peninsula-cellars"]],
  pet:[["Short drive"], ["Marquette","walloon-lake-winery"], ["Maple wine","maple-moon"]],
};

const norm = s=>String(s||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
  .replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const byName = (a,b)=>a.name.localeCompare(b.name,"en");

export function findRooms(pool, query, date, posted=false) {
  const terms=norm(query).split(" ").filter(Boolean);
  return pool.filter(v=>{
    if(posted){
      const hours=roomWindow(v,date);
      if(!hours||hours.callAhead)return false;
    }
    const fields=norm([v.name,v.category,v.town,v.area,...v.beverages,...(v.varietals||[]),
      ...(v.tags||[]),...(v.specialties||[])].join(" "));
    return terms.every(word=>fields.includes(word));
  }).sort((a,b)=>Number(norm(b.name).startsWith(norm(query)))-Number(norm(a.name).startsWith(norm(query)))||byName(a,b));
}

export function chooseDay({pool,pairs,byId,origins,time,pin,choice=null,alone=false,other=0}) {
  const ranked=pairs.map((p,i)=>({p,i,result:previewPair(p,time,byId,origins)}));
  const better=(a,b)=>a.result.unknown-b.result.unknown || a.result.drive-b.result.drive || a.result.finish-b.result.finish;
  const best=ranked.filter(o=>!o.result.error).sort(better)[0];
  const preferred=ranked[choice]||best||ranked[0];
  const common={ranked,best,...preferred};
  if (!dateOK(time.date) || !time.start || !time.doneBy || time.start>=time.doneBy) return common;
  if(!pin && (choice!==null||best))return common;

  const single=v=>({p:{ids:[v.id]},result:previewStops([v.id],time,byId,origins)});
  const sorted=items=>items.filter(x=>!x.result.error).sort(better);
  if(!pin){
    // A single room can still work on a short afternoon. Never substitute a
    // different venue for a chosen stop or a specific themed itinerary.
    const one=sorted(pool.filter(v=>v.category==="winery").map(single))[0];
    return one?{...common,...one,short:true}:common;
  }
  const solo=single(pin);
  if(solo.result.error)return {...common,...solo};
  // Keep a named stop on its own peninsula. Avoid long detours and duplicate
  // taps that name two labels on the same physical property.
  const nearby=sorted(pool.filter(v=>v.id!==pin.id&&v.category==="winery"&&v.area===pin.area&&
    planningLeg(pin,v)<=32 && planningLeg(pin,v)>6 && !(v.phone&&v.phone===pin.phone)).map(v=>{
      const p={ids:[pin.id,v.id]};
      return {p,result:previewPair(p,time,byId,origins)};
    }));
  const chosen=(!alone&&nearby.length&&nearby[other%nearby.length])||solo;
  return {...common,...chosen,count:nearby.length};
}
