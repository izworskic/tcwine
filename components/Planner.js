"use client";
import { useEffect } from "react";
import { roomWindow, planningLeg, usableRoad } from "@/lib/field-time.mjs";
import { addDays, nowInTraverseCity as michiganClock } from "@/lib/open-hours.mjs";
import L from "leaflet";
import { addShoreline } from "@/lib/shoreline";
import "leaflet/dist/leaflet.css";
import venuesData from "@/data/venues.json";
import poisData from "@/data/pois.json";
import originsData from "@/data/origins.json";
import shuttleData from "@/data/shuttle.json";
import { trackWineEvent } from "@/lib/wine-analytics";
import { intentsFor, intentById, pickStops, passesNeeds, ceil15, VIEW_WATER } from "@/lib/wine-intents.mjs";
import { CLUSTERS, clusterById, inCluster, clusterInventory } from "@/lib/leelanau-clusters.mjs";
import { PHOTOS, photoThumb } from "@/lib/regional-photos";
import {
  buildWinePlanHash,
  normalizeWinePlan,
  readLastWinePlan,
  readLocalWinePlans,
  readWinePlanFromHash,
  removeSavedWinePlan,
  upsertSavedWinePlan,
  winePlanFingerprint,
  winePlanLabel,
  wineStopCountBucket,
  writeLastWinePlan,
  writeLocalWinePlans,
} from "@/lib/my-wine-day";

const WINERIES = venuesData.filter((venue) => venue.category === "winery");
const WINERY_COUNT = WINERIES.length;
const AREA_COUNT = (area) => WINERIES.filter((venue) => venue.area === area).length;

export default function Planner({
  preset = {},
  onReady,
  embedded = false,
  title = "Traverse City Winery Map",
  description = `Map ${WINERY_COUNT} wineries across Old Mission and Leelanau, choose the stops you want, then route the day around real roads and posted hours.`,
}) {
  useEffect(() => {
    const VENUES = venuesData;
    const POIS = poisData;
    const ORIGINS = originsData;
    const SHUTTLE = shuttleData;
    const ALL = VENUES.concat(POIS);
    const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const CAT_COLOR = { wine:"#7B3B4A", cider:"#B5762A", beer:"#8C7A2E", spirits:"#5C6770", mead:"#9A6A1F" };
    const POI_GREEN = "#3F7A52";
    const BEV_LABEL = { wine:"Wine", cider:"Cider", beer:"Beer", spirits:"Spirits", mead:"Mead" };
    const AREA_LABEL = { "leelanau":"Leelanau Peninsula", "old-mission":"Old Mission Peninsula", "traverse-city":"Traverse City area" };
    const AREA_ORDER = ["leelanau","old-mission","traverse-city"];
    const POI_KINDS = [["beach","Beaches"],["hike","Hikes & trails"],["scenic","Scenic spots"],["lighthouse","Lighthouses"],["town","Towns & landmarks"],["paddle","Paddles & water"],["market","Farms & markets"],["food","Local food"],["history","History & odd places"]];
    const POI_KIND_LABEL = Object.fromEntries(POI_KINDS);
    const STYLE_BEV = {};
    VENUES.forEach((v)=>{ const c=v.category==="winery"?"wine":v.category==="brewery"?"beer":v.category==="distillery"?"spirits":v.category==="cidery"?"cider":null; if(c) v.tags.forEach((t)=>{ if(!STYLE_BEV[t]) STYLE_BEV[t]=c; }); });
    const byId = (id) => ALL.find((v) => v.id === id);
    const accent = (v) => (v.isPoi ? POI_GREEN : (CAT_COLOR[v.beverages[0]] || "#5C6770"));

    function miles(a,b){ const R=3958.8,r=Math.PI/180; const dLat=(b.lat-a.lat)*r,dLng=(b.lng-a.lng)*r,la1=a.lat*r,la2=b.lat*r;
      const h=Math.sin(dLat/2)**2+Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
    const legMin = planningLeg;
    function toMin(s){ if(!s) return null; if(s==="24:00") return 1440; const [h,m]=s.split(":").map(Number); return h*60+m; }
    function pretty(min){ if(min>=1440) return "midnight"; let h=Math.floor(min/60),m=min%60,ap=h>=12?"PM":"AM",hh=h%12; if(hh===0)hh=12; return `${hh}:${String(m).padStart(2,"0")} ${ap}`; }
    function dayName(s){ return DAYS[new Date(s+"T12:00:00").getDay()]; }
    function availableOnDate(v,date){
      if(v.status && v.status!=="open") return false;
      if(v.season){
        const year=String(v.season.year||"");
        if(year && date && date.slice(0,4)!==year) return false;
        if(v.season.start && date && date<v.season.start) return false;
        if(v.season.end && date && date>v.season.end) return false;
      }
      return true;
    }
    function windowFor(v,day,date){
      if(!availableOnDate(v,date)) return null;
      return roomWindow(v,date);
    }
    const isOpen = (v,day,date) => windowFor(v,day,date)!==null;
    const coords = (id) => { const v=byId(id); return {lat:v.lat,lng:v.lng}; };
    const fmtDur = (m) => { const h=Math.floor(m/60),mm=m%60; return h?`${h}h ${mm}m`:`${mm}m`; };
    const prettyTag = (t) => t.replace(/-/g," ").replace(/\b\w/g,(c)=>c.toUpperCase());

    const analyticsContext =
      typeof preset.analyticsContext === "string" && preset.analyticsContext.length <= 40
        ? preset.analyticsContext
        : embedded
          ? "embedded_map"
          : "winery_map_home";
    const {iso:todayReal,minutes:nowMin} = michiganClock();
    const today = nowMin>=17*60 ? addDays(todayReal,1) : todayReal;
    const p2 = n=>String(n).padStart(2,"0");
    const hhmm = m=>p2(Math.floor(m/60))+":"+p2(m%60);
    const defaultStart = today===todayReal ? hhmm(Math.max(ceil15(nowMin),11*60)) : "11:00";
    const winePlanOptions = {
      validOrigins: Object.keys(ORIGINS),
      validIds: ALL.map((v)=>v.id),
      defaultOrigin: "Traverse City",
      defaultDate: today,
    };
    const state = {
      beverages:new Set(Array.isArray(preset.beverages) ? preset.beverages : ["wine"]),
      styles:new Set(Array.isArray(preset.styles) ? preset.styles : []),
      poiKinds:new Set(Array.isArray(preset.poiKinds) ? preset.poiKinds : []),
      area:["any","leelanau","old-mission","traverse-city"].includes(preset.area) ? preset.area : "any",
      origin:ORIGINS[preset.origin] ? preset.origin : "Traverse City",
      date:today, start:defaultStart, doneBy:"18:00",
      pace:"standard", dd:false, suggestN:3,
      selected:Array.isArray(preset.selected) ? preset.selected.filter((id)=>byId(id)) : [],
      mode:"choose", scheduled:null,
      must:{dog:false,food:false,view:false}, userMust:{}, intent:null, auto:false, why:{}, notice:""
    };
    const originPt = () => ORIGINS[state.origin];
    const initialSharedPlan = typeof window !== "undefined"
      ? readWinePlanFromHash(window.location.hash, winePlanOptions)
      : null;

    let routeGeneration = 0;
    let activeCluster = "all";
    let inspectedId=null, routePending=false, pendingBuildSource=null, lastScope=null, regionalBounds=[];
    const regionalMarkers=new Map();
    function currentWinePlan(){
      return normalizeWinePlan({
        origin: state.origin,
        date: state.date,
        start: state.start,
        doneBy: state.doneBy,
        pace: state.pace,
        dd: state.dd,
        area: state.area,
        beverages: [...state.beverages],
        styles: [...state.styles],
        poiKinds: [...state.poiKinds],
        selected: state.selected,
      }, winePlanOptions);
    }

    function applyWinePlan(plan){
      const clean = normalizeWinePlan(plan, winePlanOptions);
      if(!clean) return false;
      state.origin = clean.origin;
      state.date = clean.date;
      state.start = clean.start;
      state.doneBy = clean.doneBy;
      state.pace = clean.pace;
      state.dd = clean.dd;
      state.area = clean.area;
      state.beverages = new Set(clean.beverages);
      state.styles = new Set(clean.styles);
      state.poiKinds = new Set(clean.poiKinds);
      state.selected = clean.selected.slice();
      state.mode = "choose";
      state.scheduled = null;
      inspectedId=null; routePending=false; pendingBuildSource=null; lastScope=null;
      activeCluster = "all"; state.intent = null; state.auto = false; state.notice = ""; state.must = {dog:false,food:false,view:false}; state.userMust = {};
      routeGeneration++;
      return true;
    }

    if(initialSharedPlan) applyWinePlan(initialSharedPlan);

    // Curated starting points, each a real, geographically tight loop of well-rated,
    // open-most-days stops. Tapping one loads it and routes it; the user edits from there.
    const regionalLanding = preset.analyticsContext === "leelanau_map";
    const STARTERS = [
      { id:"old-mission", title:"An Old Mission afternoon", meta:"4 wineries · Old Mission",
        blurb:"Four hilltop wineries strung up the narrow peninsula, with the bay on both sides the whole way. The easiest introduction to the area.",
        origin:"Traverse City", beverages:["wine"], poiKinds:[],
        stops:["peninsula-cellars","chateau-chantal","brys-estate","2-lads"] },
      { id:"leelanau-beach", title:"Leelanau, wine and a beach", meta:"3 wineries and a beach · Leelanau",
        blurb:"A western Leelanau loop through Lake Leelanau and Leland, with a stop at Van's Beach to put your feet in the water before the drive home.",
        origin:"Lake Leelanau", beverages:["wine"], poiKinds:["beach"],
        stops:["good-harbor","boathouse-vineyards","verterra-leland","vans-beach"] },
      { id:"tc-beer", title:"A Traverse City beer day", meta:"3 breweries · Traverse City",
        blurb:"Three of the town's most-loved breweries, from a downtown taproom to a farmhouse on the edge of the orchards. Bring a driver.",
        origin:"Traverse City", beverages:["beer"], poiKinds:[],
        stops:["right-brain","earthen-ales","brewery-terra-firma"] },
    ].filter((s)=>!regionalLanding || s.id==="leelanau-beach");
    function syncCluster(){
      const c=clusterById(activeCluster), info=document.getElementById("leeClusterInfo");
      const group=document.getElementById("leeClusters");
      if(group) [...group.querySelectorAll("[data-cluster]")].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.cluster===activeCluster)));
      if(info) info.textContent=c ? c.tradeoff + " Your selected stops are kept; choosing a suggested day replaces them." : "Narrow the map and suggestions by village. Starting point is set separately.";
    }
    function syncControlsFromState(){
      syncCluster();
      const bc=document.getElementById("bevChips"); if(bc)[...bc.children].forEach((c)=>{ const on=state.beverages.has(c.dataset.bev);c.classList.toggle("chip-on",on);c.setAttribute("aria-pressed",String(on)); });
      const ac=document.getElementById("areaChips"); if(ac)[...ac.children].forEach((c)=>c.classList.toggle("chip-on", c.dataset.area===state.area));
      const gc=document.getElementById("sightChips"); if(gc)[...gc.children].forEach((c)=>c.classList.toggle("chip-on", state.poiKinds.has(c.dataset.sight)));
      const os=document.getElementById("originSelect"); if(os) os.value=state.origin;
      const di=document.getElementById("dateInput"); if(di) di.value=state.date;
      const ti=document.getElementById("timeInput"); if(ti) ti.value=state.start;
      const db=document.getElementById("doneByInput"); if(db) db.value=state.doneBy;
      const pace=document.getElementById("paceChips"); if(pace)[...pace.children].forEach((el)=>el.classList.toggle("chip-on",el.dataset.pace===state.pace));
      const dd=document.getElementById("ddToggle"); if(dd) dd.checked=state.dd;
      const ic=document.getElementById("intentChips"); if(ic)[...ic.children].forEach((c)=>{ const on=c.dataset.intent===state.intent; c.classList.toggle("chip-on",on); c.setAttribute("aria-pressed",on?"true":"false"); });
      const nc=document.getElementById("needChips"); if(nc)[...nc.children].forEach((c)=>{ const on=!!state.must[c.dataset.need]; c.classList.toggle("chip-on",on); c.setAttribute("aria-pressed",on?"true":"false"); });
      buildStyleCloud();
    }

    function setActionLabel(id, label, resetLabel){
      const el=document.getElementById(id); if(!el) return;
      el.textContent=label;
      if(resetLabel) setTimeout(()=>{ const again=document.getElementById(id); if(again) again.textContent=resetLabel; },1600);
    }

    function renderMyWineDay(){
      const shell=document.getElementById("myWineDayShell");
      const drawer=document.getElementById("myWineDayDrawer");
      const resume=document.getElementById("resumeWineBtn");
      const toggle=document.getElementById("myWineDayBtn");
      if(!shell || !drawer || !resume || !toggle) return;

      const saved=readLocalWinePlans(window.localStorage, winePlanOptions);
      const last=readLastWinePlan(window.localStorage, winePlanOptions);
      const current=currentWinePlan();
      const currentFingerprint=current ? winePlanFingerprint(current, winePlanOptions) : "";
      const lastFingerprint=last ? winePlanFingerprint(last, winePlanOptions) : "";
      const canResume=Boolean(last && lastFingerprint && lastFingerprint!==currentFingerprint);

      shell.hidden=!(saved.length || last || state.scheduled);
      resume.hidden=!canResume;
      if(canResume) resume.textContent="Resume last wine day";
      toggle.textContent=saved.length ? `My Wine Day · ${saved.length} saved` : "My Wine Day";

      if(!saved.length){
        drawer.innerHTML=`<div class="my-wine-empty"><strong>No saved wine days yet.</strong><span>Build a route, then save it here. Plans stay in this browser only.</span></div>`;
        return;
      }

      drawer.innerHTML=`<div class="my-wine-drawer-head"><strong>Saved wine days</strong><span>Stored only on this device</span></div>
        <div class="my-wine-saved-list">${saved.map((entry)=>`
          <div class="my-wine-saved">
            <button class="my-wine-open" data-wine-open="${entry.id}">${winePlanLabel(entry.plan, winePlanOptions)}</button>
            <button class="my-wine-remove" data-wine-remove="${entry.id}" aria-label="Remove saved wine day">×</button>
          </div>`).join("")}</div>`;
    }

    async function restoreWinePlan(plan, source){
      if(!applyWinePlan(plan)) return;
      syncControlsFromState();
      renderMyWineDay();
      trackWineEvent("wine_plan_resumed", {
        context: analyticsContext,
        source,
        area: state.area,
        stopCount: wineStopCountBucket(state.selected.length),
      });
      await buildDay();
    }

    function saveCurrentWinePlan(){
      const plan=currentWinePlan(); if(!plan) return;
      const saved=readLocalWinePlans(window.localStorage, winePlanOptions);
      const next=upsertSavedWinePlan(saved, plan, winePlanOptions);
      writeLocalWinePlans(window.localStorage, next);
      writeLastWinePlan(window.localStorage, plan, winePlanOptions);
      trackWineEvent("wine_plan_saved", {
        context: analyticsContext,
        area: state.area,
        stopCount: wineStopCountBucket(plan.selected.length),
      });
      renderMyWineDay();
      setActionLabel("savePlanBtn","Saved to My Wine Day","Save to My Wine Day");
    }

    function removeSavedWineDay(id){
      const saved=readLocalWinePlans(window.localStorage, winePlanOptions);
      writeLocalWinePlans(window.localStorage, removeSavedWinePlan(saved,id));
      trackWineEvent("wine_plan_removed", { context: analyticsContext });
      renderMyWineDay();
    }

    function planSummaryText(){
      const s=state.scheduled; if(!s) return "";
      const lines=[`Our Traverse City wine day · ${dayName(state.date)} · start ${pretty(toMin(state.start))} from ${state.origin}`];
      s.fits.forEach((x,i)=>{ const v=byId(x.id); lines.push(`${i+1}. ${pretty(x.arrive)} · ${v.name}`); });
      lines.push(`Back around ${pretty(s.endTime+s.returnLeg)}.`);
      return lines.join("\n");
    }

    async function shareExactWinePlan(){
      const plan=currentWinePlan(); if(!plan || !state.scheduled) return;
      const hash=buildWinePlanHash(plan, winePlanOptions); if(!hash) return;
      const url=window.location.origin+window.location.pathname+hash;
      const text=planSummaryText();
      let method="clipboard";
      if(navigator.share){
        try{
          await navigator.share({title:"Our Traverse City wine day",text,url});
          method="native";
        }catch(err){
          if(err && err.name==="AbortError") return;
          if(navigator.clipboard) await navigator.clipboard.writeText(text+"\n\n"+url);
        }
      } else if(navigator.clipboard){
        await navigator.clipboard.writeText(text+"\n\n"+url);
      }
      trackWineEvent("wine_plan_shared", {
        context: analyticsContext,
        method,
        area: state.area,
        stopCount: wineStopCountBucket(plan.selected.length),
      });
      setActionLabel("sharePlanBtn",method==="native"?"Shared":"Plan link copied","Share exact plan");
    }
    function loadStarter(id){
      const p = STARTERS.find((s)=>s.id===id); if(!p) return;
      activeCluster="all"; state.intent=null; state.auto=false; state.notice=""; state.must={dog:false,food:false,view:false}; state.userMust={};
      trackWineEvent("wine_starter_loaded", { starter: p.id, context: analyticsContext });
      state.beverages = new Set(p.beverages||[]);
      state.poiKinds = new Set(p.poiKinds||[]);
      state.styles = new Set();
      state.area = regionalLanding ? "leelanau" : "any";
      state.origin = p.origin || state.origin;
      state.selected = p.stops.filter((sid)=>byId(sid));
      syncControlsFromState();
      buildDay();
    }

    function candidates(){
      const day = dayName(state.date);
      return VENUES.filter((v)=>{
        if(v.area==="outer") return false;
        if(state.area!=="any" && v.area!==state.area) return false;
        if(regionalLanding && !inCluster(v,activeCluster)) return false;
        if(state.beverages.size && ![...v.beverages].some((b)=>state.beverages.has(b))) return false;
        if(state.styles.size && !v.tags.some((t)=>state.styles.has(t))) return false;
        if(!isOpen(v,day,state.date)) return false;
        if(!passesNeeds(v,state.must)) return false;
        return true;
      });
    }
    function poiCandidates(){
      const day=dayName(state.date);
      return POIS.filter((p)=>{
        if(state.area!=="any" && p.area!==state.area) return false;
        if(regionalLanding && !inCluster(p,activeCluster)) return false;
        if(!state.poiKinds.has(p.kind)) return false;
        if(state.must.dog && p.dogFriendly!==true) return false;
        if(!isOpen(p,day,state.date)) return false;
        return true;
      });
    }
    const styleMatch = (v) => state.styles.size && v.tags.some((t)=>state.styles.has(t));
    function sortCands(list){
      return list.slice().sort((a,b)=>{
        if(state.styles.size){ const d=(styleMatch(b)?1:0)-(styleMatch(a)?1:0); if(d) return d; }
        return (b.rating||0)-(a.rating||0) || a.name.localeCompare(b.name);
      });
    }
    // Draft loop order + rough drive time for the live preview (real roads come at Build).
    function draftOrder(){ return state.selected.length>=2 ? twoOpt(state.selected) : state.selected.slice(); }
    function draftDriveMin(order){ if(!order.length) return 0; const pts=[originPt(),...order.map(coords),originPt()]; let m=0; for(let i=0;i<pts.length-1;i++) m+=legMin(pts[i],pts[i+1]); return m; }

    function toggleSelect(id){
      const wasIn = state.selected.includes(id);
      const item = byId(id);
      state.auto = false; routeGeneration++;
      if(wasIn) state.selected = state.selected.filter((x)=>x!==id);
      else state.selected = [...state.selected, id];
      if(item) trackWineEvent("wine_stop_toggled", {
        action: wasIn ? "removed" : "added",
        kind: item.isPoi ? "sight" : item.category,
        area: item.area,
        context: analyticsContext,
      });
      if(regionalLanding){
        if(!state.selected.length){ routePending=false;pendingBuildSource=null;state.scheduled=null;state.mode="choose";renderPanel();drawMap(); }
        else if(state.mode==="day"||routePending){buildDay();}
        else {renderPanel();drawMap();}
        return;
      }
      if(state.mode==="day"){ buildDay(); }
      else { renderPanel(); drawMap(); if(!wasIn){ const m=markerById[id]; if(m && m.openPopup) m.openPopup(); } }
    }
    function wineOnlyMode(){ return state.beverages.size===1 && state.beverages.has("wine"); }
    function smartPick(n, intent, keep){
      const date=state.date, day=dayName(date);
      const pool=candidates();
      const r=pickStops({ pool, windowFor:(v)=>windowFor(v,day,date), legMin, origin:originPt(), startMin:toMin(state.start),
        finishMin:toMin(state.doneBy)||1080, n, area:state.area, styles:state.styles, bonus:(intent&&intent.bonus)||(()=>0),
        keep:keep||[], wineOnly:wineOnlyMode(), diversify:!!intent?.diversify,
        desiredBeverages:[...state.beverages], returnByFinish:regionalLanding });
      return r.ids;
    }
    function whyFor(v){
      const out=[];
      if(VIEW_WATER.includes(v.view)) out.push(v.view==="bay"?"Bay view":"Lake view");
      if(v.dogFriendly) out.push("Dogs welcome");
      if(v.food) out.push("Food: "+v.food);
      const hit=state.styles.size?v.tags.filter((t)=>state.styles.has(t)).map(prettyTag):[];
      if(hit.length) out.push(hit.slice(0,2).join(" + "));
      return out;
    }
    function suggest(){
      const keep=state.selected.filter((id)=>byId(id) && !byId(id).isPoi);
      const intent=intentById(state.intent);
      const need=Math.max(state.suggestN,keep.length);
      const ids=smartPick(need,intent,keep);
      const extras=state.selected.filter((id)=>byId(id) && byId(id).isPoi);
      state.selected=regionalLanding ? [...new Set([...keep,...ids,...extras])] : ids.concat(extras); renderPanel(); drawMap();
    }
    function rerunIntent(){
      const intent=intentById(state.intent); if(!intent) return false;
      const ids=smartPick(intent.n,intent,[]);
      let sel=ids.slice();
      if(intent.sights && ids.length){
        const prevKinds=state.poiKinds; state.poiKinds=new Set(intent.sights);
        const sg=suggestSightFor(ids); state.poiKinds=prevKinds;
        if(sg) sel=sel.concat(sg.id);
      }
      state.selected=sel; state.auto=true;
      return sel.length>0;
    }
    function reflow(source="recalculated"){
      if(state.intent && state.auto){
        if(rerunIntent()){ buildDay(source); return; }
        routeGeneration++; routePending=false; pendingBuildSource=null; state.scheduled=null; state.mode="choose"; state.notice="Nothing fits those choices on that day. Try another day, an earlier start, or fewer must-haves."; renderPanel(); drawMap(); return;
      }
      if(state.mode==="day") buildDay(); else { renderPanel(); drawMap(); }
    }
    function applyIntent(id){
      const intent=intentById(id); if(!intent) return;
      state.intent=id; state.auto=true; state.notice="";
      state.styles=new Set();
      state.area=intent.area||"any";
      if(state.area!=="leelanau") activeCluster="all";
      state.beverages=new Set(intent.beverages||["wine"]);
      state.poiKinds=new Set(intent.sights||[]);
      state.must={dog:false,food:false,view:false,...state.userMust,...(intent.must||{})};
      if(!regionalLanding) state.doneBy="18:00";
      if(intent.now){
        state.date=todayReal;
        if(nowMin>=15*60 && nowMin<19*60) state.doneBy="20:00";
        if(nowMin>=19*60){ state.date=addDays(todayReal,1); state.start="11:00"; state.notice="Everything is closed this late, so this is tomorrow's plan."; }
        else state.start=hhmm(Math.max(ceil15(nowMin),10*60));
      }
      trackWineEvent("wine_intent_chosen",{ context:analyticsContext, intent:id });
      syncControlsFromState(); setHero(intent.photo);
      state.focusPlan=!regionalLanding;
      if(regionalLanding){inspectedId=null;routePending=false;pendingBuildSource=null;}
      reflow("intent");
    }
    function focusPlan(){
      if(window.innerWidth>860) return;
      const el=document.getElementById("plan"); if(!el) return;
      const top=el.getBoundingClientRect().top; if(top>window.innerHeight*0.6 || top<0) el.scrollIntoView({behavior:"smooth",block:"start"});
    }
    function setHero(kind){
      if(!kind) return; const ph=PHOTOS[kind]; if(!ph) return;
      const img=document.getElementById("heroImg"), cap=document.getElementById("heroCredit"); if(!img||!cap) return;
      if(img.dataset.kind===kind) return; img.dataset.kind=kind; img.dataset.fb=""; img.onerror=()=>{ if(!img.dataset.fb){ img.dataset.fb="1"; img.src=ph.src; } }; img.src=photoThumb(ph); img.alt=ph.alt;
      cap.innerHTML=`Photo: <a href="${ph.source}" target="_blank" rel="noopener noreferrer">${ph.credit}</a> · <a href="${ph.licenseUrl}" target="_blank" rel="noopener noreferrer">${ph.license}</a>`;
    }
    function toggleNeed(k){
      state.must[k]=!state.must[k]; state.userMust[k]=state.must[k];
      trackWineEvent("wine_need_toggled",{ context:analyticsContext, need:k, action:state.must[k]?"on":"off" });
      syncControlsFromState();
      if(!state.intent && state.mode==="choose" && !state.selected.length && state.must[k]){ applyIntent("first"); return; }
      if(state.intent && state.auto) return reflow();
      refreshChoose();
    }
    function togglePlanStyle(tag){
      if(state.styles.has(tag)) state.styles.delete(tag); else state.styles.add(tag);
      syncControlsFromState();
      if(state.intent && state.auto) return reflow();
      refreshChoose();
    }
    function emitState(){
      try{ window.dispatchEvent(new CustomEvent("tcwine:state",{ detail:{ date:state.date, start:state.start, origin:state.origin,
        originPt:originPt(), selected:state.selected.slice(), styles:[...state.styles], area:state.area, must:{...state.must} } })); }catch(e){}
    }
    function suggestSightFor(anchorIds){
      const kinds = state.poiKinds.size ? state.poiKinds : null;
      const anchors = (anchorIds && anchorIds.length ? anchorIds.map(coords) : [originPt()]);
      const cands = POIS.filter((p)=> !state.selected.includes(p.id)
        && (state.area==="any" || p.area===state.area)
        && (!regionalLanding || inCluster(p,activeCluster))
        && (!kinds || kinds.has(p.kind))
        && isOpen(p,dayName(state.date),state.date));
      let best=null, bestD=Infinity;
      cands.forEach((p)=>{ const d=Math.min(...anchors.map((a)=>miles(a,p))); if(d<bestD){ bestD=d; best=p; } });
      return best;
    }
    function addSightAlongWay(){
      const anchorIds = (state.scheduled && state.scheduled.fits && state.scheduled.fits.length) ? state.scheduled.fits.map((x)=>x.id) : state.selected;
      const p = suggestSightFor(anchorIds);
      if(p) toggleSelect(p.id);
    }

    function twoOpt(ids){
      const tourLen = (order) => { const pts=[originPt(),...order.map(coords),originPt()]; let d=0; for(let i=0;i<pts.length-1;i++) d+=miles(pts[i],pts[i+1]); return d; };
      let best=ids.slice(),improved=true;
      while(improved){ improved=false;
        for(let i=0;i<best.length-1;i++) for(let j=i+1;j<best.length;j++){
          const c=best.slice(0,i).concat(best.slice(i,j+1).reverse(),best.slice(j+1));
          if(tourLen(c)<tourLen(best)-1e-9){ best=c; improved=true; } } }
      return best;
    }

    async function fetchRoute(orderedIds){
      const pts = [[originPt().lng,originPt().lat], ...orderedIds.map((id)=>{ const c=coords(id); return [c.lng,c.lat]; }), [originPt().lng,originPt().lat]];
      try{
        const r = await fetch("/api/route",{ method:"POST", headers:{"Content-Type":"application/json"}, signal:AbortSignal.timeout(11000), body:JSON.stringify({coordinates:pts}) });
        if(!r.ok) return null;
        const j = await r.json();
        return usableRoad(j,orderedIds.length) ? j : null;
      }catch(e){ return null; }
    }

    function schedule(order, legDur){
      const day = dayName(state.date), budget = toMin(state.doneBy);
      const adj = state.pace==="leisurely"?15:(state.pace==="efficient"?-10:0);
      let clock = toMin(state.start), prev = originPt(), lunchDone=false, pending=0;
      const fits=[], conflicts=[], overflow=[]; let lunch=null;
      for(let i=0;i<order.length;i++){
        const id=order[i], v=byId(id);
        let drive;
        if(legDur){ pending += Math.ceil(legDur[i])+6; drive = pending; }
        else { drive = legMin(prev, coords(id)); }
        const breakDue=!lunchDone && clock>=12*60+30 && fits.length;
        let arrive = clock + (breakDue?45:0) + drive;
        const w = windowFor(v,day,state.date);
        if(!w){ conflicts.push({id,reason:"closed that day"}); continue; }
        if(arrive < w.open) arrive = w.open;
        const dwell = Math.max(20, v.dwellMinutes + (v.isPoi?Math.max(0,adj):adj));
        if(arrive >= w.close || arrive+dwell > w.close-(v.isPoi?5:15)){ conflicts.push({id,reason:`closes ${pretty(w.close)}`}); continue; }
        const depart = arrive + dwell;
        if(budget && depart > budget){ overflow.push({id, arrive, depart}); continue; }
        if(breakDue){lunch={time:clock,beforeId:id};lunchDone=true;}
        fits.push({id, drive, arrive, depart, callAhead:w.callAhead, close:w.close, isPoi:!!v.isPoi});
        clock = depart; prev = coords(id); if(legDur) pending=0;
      }
      let returnLeg;
      if(legDur){ returnLeg = fits.length ? (pending + Math.ceil(legDur[order.length])) : 0; }
      else { returnLeg = fits.length ? legMin(prev, originPt()) : 0; }
      const driveTotal = fits.reduce((s,x)=>s+x.drive,0)+returnLeg;
      const tasteTotal = fits.filter((x)=>!x.isPoi).reduce((s,x)=>s+(x.depart-x.arrive),0);
      const sightTotal = fits.filter((x)=>x.isPoi).reduce((s,x)=>s+(x.depart-x.arrive),0);
      const endTime = fits.length ? fits[fits.length-1].depart : clock;
      return { fits, conflicts, overflow, lunch, returnLeg, driveTotal, tasteTotal, sightTotal, endTime };
    }

    async function buildDay(source="recalculated"){
      readBuildControls();
      const request = ++routeGeneration;
      if(!state.selected.length){routePending=false;pendingBuildSource=null;state.scheduled=null;state.mode="choose";renderPanel();drawMap();return;}
      const snapshot = JSON.stringify(currentWinePlan());
      const ordered = state.selected.length===2 ? [...state.selected] : twoOpt(state.selected);
      {
        if(["manual","intent"].includes(source))pendingBuildSource=source;
        routePending=true;state.scheduled=null;state.mode="day";renderPanel();drawMap();
        // Coalesce rapid edits; never show a timed result for obsolete selections.
        await new Promise(resolve=>setTimeout(resolve,180));
        if(request!==routeGeneration||snapshot!==JSON.stringify(currentWinePlan())) return;
      }
      const route = await fetchRoute(ordered);
      if(request !== routeGeneration || snapshot !== JSON.stringify(currentWinePlan())) return;
      let legDur=null, geometry=null;
      if(route && route.legs && route.legs.length === ordered.length+1){
        legDur = route.legs.map((l)=>l.durationMin);
        geometry = route.geometry;
      }
      let scheduled = schedule(ordered, legDur);
      // A polyline through rejected stops is not the timed itinerary.
      {
        const droppedConflicts=[...scheduled.conflicts], droppedOverflow=[...scheduled.overflow];
        let fitting=scheduled.fits.map(x=>x.id);
        // The original return leg may include a rejected stop. First recalculate the
        // retained itinerary, then check its deadline; never drop a valid stop using
        // a drive time through a venue that is no longer in the plan.
        const unique=(rows)=>[...new Map(rows.map(x=>[x.id,x])).values()];
        if(fitting.length!==ordered.length){
          geometry=null; scheduled=schedule(fitting,null);
          droppedConflicts.push(...scheduled.conflicts); droppedOverflow.push(...scheduled.overflow);
        }
        while(state.doneBy && scheduled.fits.length && scheduled.endTime+scheduled.returnLeg>toMin(state.doneBy)){
          fitting=scheduled.fits.map(x=>x.id);
          droppedOverflow.push({id:fitting.pop()});
          geometry=null; scheduled=schedule(fitting,null);
          droppedConflicts.push(...scheduled.conflicts); droppedOverflow.push(...scheduled.overflow);
        }
        scheduled.conflicts=unique(droppedConflicts);
        scheduled.overflow=unique(droppedOverflow);
      }
      const completedSource=regionalLanding?(pendingBuildSource||source):source;
      routePending=false;pendingBuildSource=null;
      state.scheduled = scheduled;
      state.scheduled.geometry = geometry;
      state.scheduled.routed = !!geometry;
      const builtPlan=currentWinePlan();
      if(builtPlan) writeLastWinePlan(window.localStorage, builtPlan, winePlanOptions);
      trackWineEvent("wine_route_built", {
        context: analyticsContext,
        area: state.area,
        stopCount: state.scheduled.fits.length,
        routeMode: geometry ? "routed" : "estimated",
        ...(regionalLanding ? {cluster:activeCluster,intent:state.intent} : {}),
        conflictCount: state.scheduled.conflicts.length + state.scheduled.overflow.length,
      });
      if(regionalLanding && ["manual","intent"].includes(completedSource) && state.scheduled.fits.length>=2 && (!state.doneBy || state.scheduled.endTime+state.scheduled.returnLeg<=toMin(state.doneBy))){
        trackWineEvent("wine_itinerary_built",{context:analyticsContext,cluster:activeCluster,intent:state.intent,routeMode:geometry?"routed":"estimated",stopCount:state.scheduled.fits.length,conflictCount:state.scheduled.conflicts.length+state.scheduled.overflow.length});
      }
      state.mode = "day"; renderPanel(); drawMap(); renderMyWineDay();
      if(state.focusPlan){ state.focusPlan=false; focusPlan(); }
    }
    function removeAndRebuild(id){ if(regionalLanding){toggleSelect(id);return;} routeGeneration++; state.selected = state.selected.filter((x)=>x!==id); if(state.selected.length) buildDay(); else { state.mode="choose"; renderPanel(); drawMap(); } }

    function readBuildControls(){
      state.start = document.getElementById("timeInput").value || state.start;
      state.doneBy = document.getElementById("doneByInput").value || "";
      state.dd = document.getElementById("ddToggle").checked;
      state.suggestN = Math.min(6, Math.max(2, parseInt(document.getElementById("stopsInput").value||"3",10)));
    }

    let map, dotsLayer, routeLayer, clusterLabels, markerById = {};
    function initMap(){
      const initialView = state.area === "old-mission"
        ? { center:[44.94,-85.52], zoom:10 }
        : state.area === "leelanau"
          ? { center:[44.98,-85.82], zoom:9 }
          : { center:[44.95,-85.65], zoom:10 };
      map = L.map("map",{zoomControl:true,scrollWheelZoom:!regionalLanding}).setView(initialView.center, initialView.zoom);
      const osmAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
      const roads = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        { attribution: osmAttribution, maxZoom: 19 });
      const minimal = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        { attribution: osmAttribution, maxZoom: 19, className: "map-tiles-minimal" });
      if(onReady)addShoreline(map,[roads,minimal],document.getElementById("tileWarning") || document.getElementById("leeTileStatus"));
      roads.addTo(map);
      L.control.layers({ "Roads": roads, "Minimal": minimal }, null, { position:"topright" }).addTo(map);
      if(!regionalLanding){
      L.polyline([[45.0,-86.10],[45.0,-85.38]],{color:"#23241F",weight:1,opacity:0.28,dashArray:"2 6",interactive:false}).addTo(map);
      L.marker([45.0,-85.40],{interactive:false,icon:L.divIcon({className:"par-label",html:"45th parallel",iconSize:[80,14]})}).addTo(map);
      }
      dotsLayer = L.layerGroup().addTo(map);
      routeLayer = L.layerGroup().addTo(map);
      clusterLabels = L.layerGroup().addTo(map);
      map.on("popupopen", (e)=>{ try{ const id=e.popup._source && e.popup._source._vid; if(id) flashRow(id); }catch(_){} });
      drawMap();
      setTimeout(() => { try { map.invalidateSize(); } catch (e) {} }, 60);
    }

    // Rich info bubble for ANY pin: identity, hours, match, note, and a clear add/remove.
    function popupHtml(v, extra){
      const day=dayName(state.date), w=windowFor(v,day,state.date);
      const inSel = state.selected.includes(v.id);
      const btn = `<button class="pop-add ${inSel?'on':''}" data-toggle="${v.id}">${inSel?"✓ In your day · remove":"Add to day"}</button>`;
      if(v.isPoi){
        const hrs = extra || (v.needsHours?"":(w?(w.open===420?"Open daily":`Open, closes ${pretty(w.close)}`):"Closed on selected date"));
        return `<div class="pop"><strong>${v.name}</strong>
          <span class="pop-sub"><span class="kindtag">${POI_KIND_LABEL[v.kind]}</span> ${v.town}</span>
          <span class="pop-line">About ${v.dwellMinutes} min${v.fee?` · ${v.fee}`:""}</span>
          ${hrs?`<span class="pop-hrs">${hrs}</span>`:""}
          <span class="pop-note">${v.note}</span>${btn}</div>`;
      }
      const hrs = extra || (w?.callAhead ? "Hours vary, call ahead" : (w?`Posted until ${pretty(w.close)}`:"Closed on selected date"));
      const tags = v.tags.slice(0,5).map((t)=>`<span class="ptag ${state.styles.has(t)?'match':''}">${prettyTag(t)}</span>`).join("");
      const trail = v.officialTrail ? `<span class="pop-trail">Current ${v.officialTrail.name} member</span>` : "";
      const guide = v.category==="winery" ? `<a class="pop-guide" href="/winery/${v.id}">Full winery guide</a>` : "";
      return `<div class="pop"><strong>${v.name}</strong>
        <span class="pop-sub">${v.town} · ${v.beverages.map((b)=>`<span class="bev bev-${b}">${BEV_LABEL[b]}</span>`).join("")}</span>
        ${trail}
        <span class="pop-hrs">${hrs}</span>
        ${tags?`<span class="pop-tags">${tags}</span>`:""}
        <span class="pop-note">${v.note}</span>
        ${guide}${btn}</div>`;
    }
    function ringMarker(v, color){
      const m=L.circleMarker([v.lat,v.lng],{radius:8,color:color,weight:2.5,fillColor:"#fff",fillOpacity:.95});
      m._baseR=8; m._baseW=2.5; m._vid=v.id; return m;
    }
    function flashRow(id){
      const row=document.querySelector(`.cand[data-toggle="${id}"], .stop[data-row="${id}"]`);
      if(row){ row.classList.add("flash"); setTimeout(()=>row.classList.remove("flash"),900); }
    }
    function draftPin(v, n){
      return L.marker([v.lat,v.lng],{icon:L.divIcon({className:"num-pin draft"+(v.isPoi?" poi":""),html:`<span style="border-color:${accent(v)};color:${accent(v)}">${n}</span>`,iconSize:[26,26],iconAnchor:[13,13]})});
    }
    function renderRegionalChrome(){
      if(!regionalLanding)return;
      const status=document.getElementById("leeDayStatus"), action=document.getElementById("leeDayAction");
      const n=state.selected.length, fits=state.scheduled?.fits.length||0;
      if(status)status.textContent=routePending?"Updating your day…":state.mode==="day"&&state.scheduled?fits+" of "+n+" stops fit · "+(state.scheduled.routed?"road route":"estimated route"):n?n+" selected · "+draftDriveMin(draftOrder())+" min estimated driving":"Choose a place to start";
      if(action){action.disabled=!n||routePending;action.textContent=state.mode==="day"?"View my day":"Build my day";}
      const card=document.getElementById("leePlaceDetail");
      if(!card)return;
      const v=inspectedId&&byId(inspectedId);
      if(!v||!regionalMarkers.has(v.id)){card.hidden=true;card.innerHTML="";inspectedId=null;return;}
      const selected=state.selected.includes(v.id), w=windowFor(v,dayName(state.date),state.date);
      const active=document.activeElement;
      const prior=card.contains(active)?active.matches("[data-inspect-toggle]")?"[data-inspect-toggle]":active.matches("[data-inspect-close]")?"[data-inspect-close]":active.matches("a")?"a":null:null;
      card.hidden=false;
      const content=`<div class="lee-place-heading"><div><strong>${v.name}</strong><span>${v.town} · ${v.isPoi?POI_KIND_LABEL[v.kind]:v.beverages.map(b=>BEV_LABEL[b]).join(" / ")}</span></div><button type="button" data-inspect-close aria-label="Close place details">×</button></div><div class="lee-place-meta">${v.needsHours?"Hours vary · call ahead":w?"Posted hours · "+pretty(w.open)+"–"+pretty(w.close):"Closed on selected date"} · about ${v.dwellMinutes} min</div><div class="lee-place-actions"><button type="button" class="lee-place-add" data-inspect-toggle="${v.id}" aria-pressed="${selected}">${selected?"✓ In my day · Remove":"+ Add to my day"}</button>${v.category==="winery"?`<a href="/winery/${v.id}">Details</a>`:v.website?`<a href="${v.website}" target="_blank" rel="noopener noreferrer">Details</a>`:""}</div>`;
      if(card.innerHTML!==content){card.innerHTML=content;if(prior)card.querySelector(prior)?.focus({preventScroll:true});}
    }
    function inspectRegional(id,focus=false){
      if(!regionalMarkers.has(id))return;
      inspectedId=id;drawRegionalMap();
      flashRow(id);
      if(focus)document.querySelector("#leePlaceDetail [data-inspect-toggle]")?.focus({preventScroll:true});
    }
    function scopeForBounds(){return state.area==="leelanau"&&clusterById(activeCluster);}
    function drawRegionalMap(){
      const order=state.mode==="day"&&state.scheduled&&!routePending?state.scheduled.fits.map(x=>x.id):draftOrder();
      const selected=new Set(state.selected), fitted=new Set(order);
      const visible=new Map([...candidates(),...poiCandidates(),...state.selected.map(byId).filter(Boolean)].map(v=>[v.id,v]));
      for(const [id,entry] of regionalMarkers){if(!visible.has(id)){dotsLayer.removeLayer(entry.marker);regionalMarkers.delete(id);delete markerById[id];}}
      const o=originPt(), bounds=[];
      for(const [id,v] of visible){
        const index=order.indexOf(id), picked=selected.has(id), excluded=picked&&!fitted.has(id), focus=inspectedId===id;
        const color=accent(v), key=[index,picked,excluded,focus].join("/");
        const icon=L.divIcon({className:"lee-venue-pin",html:`<span class="lee-pin-dot ${picked?"picked":""} ${excluded?"excluded":""} ${focus?"focused":""}" style="--pin:${color}">${index>=0?index+1:excluded?"!":""}</span>`,iconSize:[32,32],iconAnchor:[16,16]});
        let entry=regionalMarkers.get(id);
        if(!entry){
          const marker=L.marker([v.lat,v.lng],{icon,keyboard:true,autoPanOnFocus:false,title:v.name,alt:v.name,zIndexOffset:focus?500:picked?200:0});
          marker._vid=id;
          marker.on("click",e=>{if(e.originalEvent)L.DomEvent.stopPropagation(e.originalEvent);inspectRegional(id,e.originalEvent?.type==="keypress");});
          marker.addTo(dotsLayer);entry={marker,key};regionalMarkers.set(id,entry);markerById[id]=marker;
        }else if(entry.key!==key){entry.marker.setIcon(icon);entry.marker.setZIndexOffset(focus?500:picked?200:0);entry.key=key;}
        const el=entry.marker.getElement();if(el){el.dataset.venueId=id;el.setAttribute("aria-label",v.name+(picked?", selected":""));el.setAttribute("aria-expanded",String(focus));el.setAttribute("aria-controls","leePlaceDetail");el.setAttribute("role","button");el.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();inspectRegional(id,true);}};}
        if(!scopeForBounds()||inCluster(v,activeCluster))bounds.push([v.lat,v.lng]);
      }
      routeLayer.clearLayers();
      if(order.length){
        const line=[[o.lat,o.lng],...order.map(id=>{const v=byId(id);return [v.lat,v.lng];}),[o.lat,o.lng]];
        const routed=state.mode==="day"&&!routePending&&state.scheduled?.geometry;
        if(order.length>1||routed)L.polyline(routed||line,{color:"#2F5A66",weight:routed?4:2.5,opacity:.8,dashArray:routed?null:"5 6",interactive:false}).addTo(routeLayer);
        L.marker([o.lat,o.lng],{interactive:false,keyboard:false,icon:L.divIcon({className:"origin-pin",html:"●",iconSize:[16,16]})}).addTo(routeLayer);
      }
      const scope=scopeForBounds();
      for(const c of scope?[scope]:state.area==="leelanau"?CLUSTERS:[]){const a=ORIGINS[c.anchor];if(a)bounds.push([a.lat,a.lng]);}
      regionalBounds=bounds;
      const scopeKey=state.area+"/"+activeCluster;
      if(lastScope!==scopeKey){lastScope=scopeKey;fitRegionalMap(false);}
      renderRegionalChrome();
    }
    function fitRegionalMap(preferDay){
      const ids=state.mode==="day"&&state.scheduled?state.scheduled.fits.map(x=>x.id):state.selected;
      const o=originPt();
      const points=preferDay&&ids.length?[[o.lat,o.lng],...ids.map(id=>{const v=byId(id);return [v.lat,v.lng];})]:regionalBounds;
      if(points.length)map.fitBounds(L.latLngBounds(points),{padding:[40,40],maxZoom:12,animate:false});
    }
    function drawMap(){
      if(regionalLanding){drawRegionalMap();return;}
      dotsLayer.clearLayers(); routeLayer.clearLayers(); clusterLabels.clearLayers(); markerById = {};
      const cand = candidates(); const candIds=new Set(cand.map((v)=>v.id)); const selSet=new Set(state.selected);
      const poiC = poiCandidates(); const poiIds=new Set(poiC.map((p)=>p.id));
      const latlngs=[];
      const o = originPt();

      // show faint context dots only when NO filter is active, so applying a filter visibly thins the map
      const filterActive = state.styles.size>0 || state.beverages.size>0 || state.area!=="any";
      if(!filterActive){
        VENUES.filter((v)=>v.area!=="outer" && !candIds.has(v.id) && !selSet.has(v.id)).forEach((v)=>{
          const m=L.circleMarker([v.lat,v.lng],{radius:4,color:"#b8b0a0",weight:1,fillColor:"#fff",fillOpacity:.9,opacity:.7});
          m._baseR=4; m._baseW=1; m._vid=v.id; m.bindPopup(popupHtml(v)); m.addTo(dotsLayer); markerById[v.id]=m;
        });
      }

      if(state.mode==="choose"){
        // unselected matching venues -> category rings
        cand.filter((v)=>!selSet.has(v.id)).forEach((v)=>{
          const m=ringMarker(v, accent(v)); m.bindPopup(popupHtml(v)); m.addTo(dotsLayer); latlngs.push([v.lat,v.lng]); markerById[v.id]=m;
        });
        // unselected sight candidates -> green rings
        poiC.filter((p)=>!selSet.has(p.id)).forEach((p)=>{
          const m=ringMarker(p, POI_GREEN); m.bindPopup(popupHtml(p)); m.addTo(dotsLayer); latlngs.push([p.lat,p.lng]); markerById[p.id]=m;
        });
        // selected -> draft route line + numbered order pins (so picks line up with a loop)
        const ordered = draftOrder();
        if(ordered.length>=2){
          const line=[[o.lat,o.lng],...ordered.map((id)=>{const c=coords(id);return [c.lat,c.lng];}),[o.lat,o.lng]];
          L.polyline(line,{color:"#2F5A66",weight:2.5,opacity:.55,dashArray:"4 7"}).addTo(routeLayer);
          line.forEach((p)=>latlngs.push(p));
        }
        if(ordered.length>=1){
          L.marker([o.lat,o.lng],{icon:L.divIcon({className:"origin-pin",html:"●",iconSize:[16,16]})}).addTo(routeLayer);
          ordered.forEach((id,i)=>{ const v=byId(id); const m=draftPin(v,i+1); m.bindPopup(popupHtml(v)); m._vid=id; m.addTo(routeLayer); latlngs.push([v.lat,v.lng]); markerById[id]=m; });
        }
      } else {
        const s=state.scheduled;
        if(s && s.fits.length){
          if(s.geometry && s.geometry.length){
            L.polyline(s.geometry,{color:"#2F5A66",weight:4,opacity:.85}).addTo(routeLayer);
            s.geometry.forEach((p)=>latlngs.push(p));
          } else {
            const line=[[o.lat,o.lng],...s.fits.map((x)=>[coords(x.id).lat,coords(x.id).lng]),[o.lat,o.lng]];
            L.polyline(line,{color:"#2F5A66",weight:3,opacity:.85,dashArray:"5 6"}).addTo(routeLayer);
            line.forEach((p)=>latlngs.push(p));
          }
          L.marker([o.lat,o.lng],{icon:L.divIcon({className:"origin-pin",html:"●",iconSize:[16,16]})}).addTo(routeLayer);
          s.fits.forEach((x,i)=>{ const v=byId(x.id);
            const m=L.marker([v.lat,v.lng],{icon:L.divIcon({className:"num-pin"+(v.isPoi?" poi":""),html:`<span style="background:${accent(v)}">${i+1}</span>`,iconSize:[26,26],iconAnchor:[13,13]})});
            m.bindPopup(popupHtml(v)); m._vid=x.id; m.addTo(routeLayer); latlngs.push([v.lat,v.lng]); markerById[x.id]=m; });
        }
        const fitIds=new Set((s&&s.fits?s.fits:[]).map((x)=>x.id));
        state.selected.filter((id)=>!fitIds.has(id)).forEach((id)=>{ const v=byId(id);
          const m=L.circleMarker([v.lat,v.lng],{radius:6,color:v.isPoi?POI_GREEN:"#9c958a",weight:2,fillColor:"#fff",fillOpacity:1,dashArray:"2 3"});
          m._baseR=6; m._baseW=2; m._vid=id; m.bindPopup(popupHtml(v,"Not in the timed day")); m.addTo(routeLayer); latlngs.push([v.lat,v.lng]); markerById[id]=m; });
      }
      if(regionalLanding && state.mode==="choose" && state.area==="leelanau"){
        const scope=clusterById(activeCluster);
        if(!scope && !state.selected.length){
          CLUSTERS.forEach(c=>{const a=ORIGINS[c.anchor]; if(a){latlngs.push([a.lat,a.lng]);}});
        } else if(scope && !state.selected.length){const a=ORIGINS[scope.anchor];if(a)latlngs.push([a.lat,a.lng]);}
      }
      if(latlngs.length){ try{ map.fitBounds(L.latLngBounds(latlngs),{padding:[45,45],maxZoom:12}); }catch(e){} }
    }
    function locate(id){ const v=byId(id); if(!v) return; if(regionalLanding){map.panTo([v.lat,v.lng],{animate:false});inspectRegional(id);return;} map.setView([v.lat,v.lng],12,{animate:true}); const m=markerById[id]; if(m && m.openPopup) m.openPopup(); }
    function emphasize(id,on){ const m=markerById[id]; if(m && m.setStyle){ m.setStyle(on?{radius:(m._baseR||5)+3,weight:(m._baseW||2)+1}:{radius:m._baseR||5,weight:m._baseW||2}); } }

    function renderPanel(){ state.mode==="day" ? renderDay() : renderChoose(); if(regionalLanding)renderRegionalChrome(); emitState(); }
    function grapeChips(){
      const day=dayName(state.date); const count={};
      VENUES.filter((v)=>v.category==="winery" && isOpen(v,day,state.date)).forEach((v)=>v.tags.forEach((t)=>{ if(STYLE_BEV[t]==="wine" && !["broad-lineup","small-batch","dry-whites","dry-reds","aromatic-whites"].includes(t)) count[t]=(count[t]||0)+1; }));
      return Object.entries(count).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([t])=>t);
    }
    function planExtras(){
      let h="";
      if(state.notice) h+=`<div class="note notice" role="status">${state.notice}</div>`;
      const intent=intentById(state.intent);
      if(intent && intent.note==="lover"){
        h+=`<div class="grape-pick"><div class="grape-h">Narrow by grape</div><div class="chips">`+grapeChips().map((t)=>`<button type="button" class="chip sty${state.styles.has(t)?" chip-on":""}" data-plan-style="${t}" aria-pressed="${state.styles.has(t)}">${prettyTag(t)}</button>`).join("")+`</div></div>`;
      }
      if(intent && intent.note==="group"){
        h+=`<div class="note"><strong>Group of 6 or more:</strong> larger groups should call ahead for reservations, and hours shift with the season. For a driver, <a href="tel:${SHUTTLE.phone}">${SHUTTLE.name}</a> runs chauffeured tours.</div>`;
      }
      if(intent && intent.note==="family"){
        h+=`<div class="note"><strong>Easy day:</strong> each stop serves food or snacks, and a beach or scenic stop is added so there is time outside. Hours shift with the season, so confirm before you go.</div>`;
      }
      if(state.must.dog) h+=`<div class="note"><strong>Dogs welcome:</strong> only places marked dog-friendly are shown. Policies change, so call ahead to confirm, especially for indoor tasting rooms.</div>`;
      return h;
    }
    function candRow(v, sel){
      if(v.isPoi){
        const fee = v.fee ? ` · ${v.fee}` : "";
        return `<div class="cand ${sel?'sel':''}" data-toggle="${v.id}" role="button" tabindex="0" aria-pressed="${sel}"><span class="box poi">${sel?"✓":""}</span>
          <span class="cand-body"><span class="cand-name">${v.name}</span>
          <span class="cand-sub"><span class="kindtag">${POI_KIND_LABEL[v.kind]}</span> ${v.town} · about ${v.dwellMinutes} min${fee}</span>
          <span class="cand-note">${v.note}</span></span></div>`;
      }
      const day=dayName(state.date), w=windowFor(v,day,state.date);
      const hrs = !w ? "closed on this date" : w.callAhead ? "call ahead" : `closes ${pretty(w.close)}`;
      const trailTag = v.officialTrail ? '<span class="tag official">Official trail</span>' : "";
      const tags = v.tags.map((t)=>`<span class="tag ${state.styles.has(t)?'match':''}">${prettyTag(t)}</span>`).slice(0,4).join("");
      return `<div class="cand ${sel?'sel':''}" data-toggle="${v.id}" role="button" tabindex="0" aria-pressed="${sel}"><span class="box">${sel?"✓":""}</span>
        <span class="cand-body"><span class="cand-name">${v.name}</span>
        <span class="cand-sub">${v.town} · ${v.beverages.map((b)=>`<span class="bev bev-${b}">${BEV_LABEL[b]}</span>`).join("")} · ${hrs}</span>
        <span class="cand-tags">${trailTag}${tags}</span></span></div>`;
    }
    function renderChoose(){
      const plan = document.getElementById("plan");
      const cand = candidates(), poiC = poiCandidates(), selSet = new Set(state.selected);
      const ord = draftOrder(); const est = state.selected.length>=2 ? draftDriveMin(ord) : 0;
      let html = planExtras() + `<div class="choose-head"><h2>${regionalLanding?"Explore places":"Choose your stops"}</h2><p>${regionalLanding?"Tap a place on the map or add it from this list. Build your day when you’re ready.":"Tap a pin to see what it is and add it. As you pick, a draft loop is drawn so your stops line up with a route. Then build it and we time everything against real hours."}</p></div>`;
      if(!state.selected.length && !regionalLanding){
        html += `<div class="starters"><div class="starters-h">New to the area? Start with a day, then make it your own.</div>`;
        STARTERS.forEach((s)=>{ html += `<button class="starter" data-starter="${s.id}">
          <span class="starter-title">${s.title}</span>
          <span class="starter-meta">${s.meta}</span>
          <span class="starter-blurb">${s.blurb}</span></button>`; });
        html += `</div>`;
      }
      html += `<div class="picks-bar"><div class="picks-count">${state.selected.length} selected${est?` <span class="live-est">· ~${est}m driving</span>`:""}</div>
        <div class="picks-btns"><button id="suggestBtn" class="ghost sm">Suggest ${state.suggestN}</button>
        <button id="sightBtn" class="ghost sm leaf">+ a sight</button></div></div>`;
      if(state.selected.length){ const dwellSum=state.selected.reduce((a,id)=>a+(byId(id).dwellMinutes||45),0); const dayMin=est+dwellSum+(state.selected.filter((id)=>!byId(id).isPoi).length>=2?45:0); html += `<div class="day-est">Roughly ${fmtDur(dayMin)} out${est?`, about ${est} min of it driving`:""}</div>`; }
      if(state.selected.length){
        html += `<div class="picks">` + ord.map((id,i)=>{ const v=byId(id);
          return `<span class="pick ${v.isPoi?'poi':''}" data-locate="${id}" style="--a:${accent(v)}"><b>${i+1}</b> ${v.name}<button data-toggle="${id}" aria-label="remove">×</button></span>`; }).join("") + `</div>`;
      }
      html += `<button id="buildBtn2" class="build" ${state.selected.length?"":"disabled"}>Build my day${state.selected.length?` (${state.selected.length})`:""}</button>`;
      const total = cand.length + poiC.length;
      html += `<div class="match-count">${cand.length} tasting stop${cand.length!==1?'s':''}${poiC.length?` · ${poiC.length} sight${poiC.length!==1?'s':''}`:''} match your filters</div>`;
      if(!state.poiKinds.size) html += `<p class="hint">Turn on Beaches, Hikes, or Scenic spots up top to add sights along the way, or tap “+ a sight” for a nearby pick.</p>`;
      if(!total){
        html += `<div class="empty"><p class="warn">Nothing matches those filters on ${dayName(state.date)}. Try another day or time, fewer styles, or more beverages.</p></div>`;
      } else {
        AREA_ORDER.forEach((area)=>{
          const group = sortCands(cand.filter((v)=>v.area===area));
          if(!group.length) return;
          html += `<h3 class="grp-h">${AREA_LABEL[area]} <span>${group.length}</span></h3>`;
          group.forEach((v)=> html += candRow(v, selSet.has(v.id)));
        });
        if(poiC.length){
          const sorted = poiC.slice().sort((a,b)=> a.area===b.area ? a.name.localeCompare(b.name) : AREA_ORDER.indexOf(a.area)-AREA_ORDER.indexOf(b.area));
          html += `<h3 class="grp-h leaf-h">Along the way · sights, hikes &amp; beaches <span>${poiC.length}</span></h3>`;
          sorted.forEach((p)=> html += candRow(p, selSet.has(p.id)));
        }
      }
      plan.innerHTML = html;
    }

    function renderDay(){
      const plan = document.getElementById("plan"), s = state.scheduled;
      let html = `<button id="backBtn" class="back">${regionalLanding?"Explore more places":"← Edit stops"}</button>` + planExtras();
      if(routePending){plan.innerHTML=html+'<div class="lee-route-pending" role="status">Updating your day and checking posted hours…</div>';return;}
      if(!s || !s.fits.length){
        html += `<div class="empty"><p class="warn">None of your stops fit on ${dayName(state.date)} from ${pretty(toMin(state.start))}.</p>`;
        if(s && s.conflicts.length) html += `<p>Closed when you'd arrive: ${s.conflicts.map((c)=>byId(c.id).name).join(", ")}.</p>`;
        if(s && s.overflow.length) html += `<p>Past your finish time: ${s.overflow.map((c)=>byId(c.id).name).join(", ")}. Try a later finish or an earlier start.</p>`;
        html += `</div>`; plan.innerHTML = html; return;
      }
      const homeBy = s.endTime + s.returnLeg;
      const overBudget = state.doneBy && homeBy > toMin(state.doneBy);
      const nSights = s.fits.filter((x)=>x.isPoi).length;
      const nDrinks = s.fits.length - nSights;
      html += `<div class="summary">
        <div class="sum-line"><span class="sum-big">${s.fits.length}</span> ${s.fits.length===1?"stop":"stops"}
          <span class="dot-sep">·</span> ${fmtDur(s.tasteTotal+(s.lunch?45:0))} tasting & food
          <span class="dot-sep">·</span> ${fmtDur(s.driveTotal)} driving</div>
        <div class="sum-sub">Start ${pretty(toMin(state.start))} from ${state.origin} · back by about ${pretty(homeBy)}${nSights?` · ${nSights} stop${nSights>1?'s':''} on foot`:""}${s.routed?"":" · drive times estimated"}</div>
        <div class="loop-actions"><a class="open-maps" href="${gmapsLoop(s)}" target="_blank" rel="noopener">Loop in Google Maps</a>
        <a href="#map">See on map ↑</a></div>
      </div>`;
      const activeIntent = intentById(state.intent);
      if(regionalLanding && (activeIntent?.diversify || state.beverages.size>1)){
        const covered = new Set(s.fits.flatMap((x)=>byId(x.id)?.beverages||[]));
        const missing = [...state.beverages].filter((b)=>!covered.has(b));
        if(missing.length) html += `<p class="note" role="status">This route does not include ${missing.map((b)=>BEV_LABEL[b]).join(", ")}. Try another date, more time, or different stops.</p>`;
      }
      html += responsibleNote(s, nDrinks, nSights);
      html += `<ol class="stops">`;
      s.fits.forEach((x,i)=>{ const v=byId(x.id);
        if(s.lunch && s.lunch.beforeId===x.id) html += `<li class="lunch"><span>${regionalLanding?"Meal break · choose a restaurant":"Meal break · choose a restaurant"}</span><span class="lunch-time">around ${pretty(s.lunch.time)}</span></li>`;
        html += `<li class="leg">${x.drive} min drive</li>`;
        if(v.isPoi){
          html += `<li class="stop poi" data-row="${v.id}">
            <div class="stop-num" style="color:${POI_GREEN}">${i+1}</div>
            <div class="stop-body">
              <div class="stop-head"><button class="stop-name" data-locate="${v.id}">${v.name}</button>
                <span class="stop-time">${pretty(x.arrive)} – ${pretty(x.depart)}</span></div>
              <div class="stop-meta"><span class="kindtag">${POI_KIND_LABEL[v.kind]}</span> ${v.town}${v.fee?` · ${v.fee}`:""}</div>
              <div class="stop-note">${v.note}</div>
              <div class="stop-actions"><a class="act go leaf" href="${v.directionsUrl}" target="_blank" rel="noopener">Navigate</a>
                <button class="act danger" data-remove="${v.id}">Remove</button></div></div></li>`;
        } else {
          const ordered = v.tags.slice().sort((a,b)=>(state.styles.has(b)?1:0)-(state.styles.has(a)?1:0));
          const tags = ordered.slice(0,3).map((t)=>`<span class="tag ${state.styles.has(t)?'match':''}">${prettyTag(t)}</span>`).join("");
          const badges = whyFor(v).map((b)=>`<span class="why">${b}</span>`).join("");
          const isNow = !x.callAhead && state.date===todayReal && nowMin>=windowFor(v,dayName(state.date),state.date).open && nowMin<x.close;
          html += `<li class="stop" data-row="${v.id}">
            <div class="stop-num" style="color:${accent(v)}">${i+1}</div>
            <div class="stop-body">
              <div class="stop-head"><button class="stop-name" data-locate="${v.id}">${v.name}</button>
                <span class="stop-time">${pretty(x.arrive)} – ${pretty(x.depart)}</span></div>
              <div class="stop-meta">${v.town} · ${v.beverages.map((b)=>`<span class="bev bev-${b}">${BEV_LABEL[b]}</span>`).join("")}</div>
              ${badges?`<div class="stop-why">${badges}</div>`:""}
              <div class="stop-tags">${tags}</div>
              <div class="stop-note">${v.note}</div>
              <div class="stop-hrs ${x.callAhead?'call':''}">${x.callAhead?"Hours vary, call ahead":`${isNow?"Within posted hours until":"Posted until"} ${pretty(x.close)}`}</div>
              <div class="stop-actions"><a class="act go" href="${v.directionsUrl}" target="_blank" rel="noopener">Navigate</a>
                ${v.website?`<a class="act" href="${v.website}" target="_blank" rel="noopener">Website</a>`:""}
                <button class="act danger" data-remove="${v.id}">Remove</button></div></div></li>`;
        }
      });
      html += `<li class="leg">${s.returnLeg} min back to ${state.origin}</li></ol>`;
      if(nDrinks>=2 && nSights===0){
        const sg = suggestSightFor(s.fits.map((x)=>x.id));
        if(sg) html += `<div class="suggest-sight"><span class="ss-eyebrow">Stretch your legs</span>
          <div class="ss-row"><div><strong>${sg.name}</strong><div class="ss-sub">${POI_KIND_LABEL[sg.kind]} · ${sg.town} · about ${sg.dwellMinutes} min</div></div>
          <button class="act go leaf" data-toggle="${sg.id}">Add</button></div><p class="ss-note">${sg.note}</p></div>`;
      }
      if(overBudget) html += `<div class="overflow">You finish a little after your ${pretty(toMin(state.doneBy))} target. Drop a stop or set a later finish.</div>`;
      if(s.conflicts.length) html += `<div class="dropped"><strong>Closed when you'd arrive:</strong> ${s.conflicts.map((c)=>`${byId(c.id).name} (${c.reason})`).join(", ")}.</div>`;
      if(s.overflow.length) html += `<div class="dropped"><strong>Past your ${pretty(toMin(state.doneBy))} finish:</strong> ${s.overflow.map((c)=>byId(c.id).name).join(", ")}. Extend your finish time or drop an earlier stop.</div>`;
      html += `<div class="plan-foot">
        <button class="ghost" id="sharePlanBtn">Share exact plan</button>
        <button class="ghost" id="savePlanBtn">Save to My Wine Day</button>
        <button class="ghost" id="shareBtn">Copy summary</button></div>`;
      plan.innerHTML = html;
    }
    function responsibleNote(s, nDrinks, nSights){
      return `<div class="note ${state.dd?"calm":"soft"}">${state.dd?"Designated driver set.":"Arrange a sober driver before tasting."} ${s.lunch?"We set aside 45 minutes for a meal. Check kitchen hours before leaving.":"Plan food separately. This loop has no meal break."} Pace tastings and drink water.</div>`;
    }
    function gmapsLoop(s){ const o=`${originPt().lat},${originPt().lng}`; const pts=s.fits.map((x)=>`${coords(x.id).lat},${coords(x.id).lng}`); const dest=o; const way=pts.map(encodeURIComponent).join("|");
      let u=`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(o)}&destination=${encodeURIComponent(dest)}&travelmode=driving`; if(way) u+=`&waypoints=${way}`; return u; }
    function copyShare(){ const s=state.scheduled; if(!s) return; const lines=[`A day from ${state.origin}, ${dayName(state.date)}, start ${pretty(toMin(state.start))}`];
      s.fits.forEach((x,i)=>{ const v=byId(x.id); lines.push(`${i+1}. ${pretty(x.arrive)} ${v.name} (${v.isPoi?POI_KIND_LABEL[v.kind]:v.town})`); });
      lines.push(`Back by about ${pretty(s.endTime+s.returnLeg)}.`);
      if(navigator.clipboard) navigator.clipboard.writeText(lines.join("\n"));
      trackWineEvent("wine_summary_copied", { context: analyticsContext, area: state.area, stopCount: wineStopCountBucket(s.fits.length) });
      setActionLabel("shareBtn","Summary copied","Copy summary"); }

    function buildStyleCloud(){
      const sc=document.getElementById("styleCloud"); if(!sc) return; sc.innerHTML="";
      const show=(t)=>{ const bev=STYLE_BEV[t]; if(!bev) return false; return state.beverages.size ? state.beverages.has(bev) : true; };
      const tags=[...new Set(VENUES.flatMap((v)=>v.tags))].filter(show).sort();
      if(!tags.length){ sc.innerHTML=`<span class="cloud-hint">No specific styles for those drinks.</span>`; return; }
      tags.forEach((t)=>{ const el=document.createElement("button"); el.className="chip sty"+(state.styles.has(t)?" chip-on":""); el.dataset.style=t; el.textContent=prettyTag(t); sc.appendChild(el); });
    }
    function buildIntents(){
      const ic=document.getElementById("intentChips"); if(ic){ ic.innerHTML="";
        intentsFor(analyticsContext).forEach((it)=>{ const el=document.createElement("button"); el.type="button"; el.className="chip intent"+(state.intent===it.id?" chip-on":""); el.dataset.intent=it.id;
          el.innerHTML=`<span class="intent-name">${it.label}</span><span class="intent-sub">${it.sub}</span>`; el.setAttribute("aria-pressed",state.intent===it.id?"true":"false"); ic.appendChild(el); }); }
      const nc=document.getElementById("needChips"); if(nc){ nc.innerHTML="";
        [["dog","Dogs welcome"],["food","Food on site"],["view","Water views"]].forEach(([k,lab])=>{ const el=document.createElement("button"); el.type="button"; el.className="chip need"+(state.must[k]?" chip-on":""); el.dataset.need=k; el.textContent=lab; el.setAttribute("aria-pressed",state.must[k]?"true":"false"); nc.appendChild(el); }); }
    }
    function buildChips(){
      const bc=document.getElementById("bevChips"); bc.innerHTML="";
      Object.keys(BEV_LABEL).forEach((b)=>{ const el=document.createElement("button"); el.className="chip"+(state.beverages.has(b)?" chip-on":""); el.dataset.bev=b; el.type="button"; el.setAttribute("aria-pressed",String(state.beverages.has(b))); el.textContent=BEV_LABEL[b]; el.style.setProperty("--accent",CAT_COLOR[b]); bc.appendChild(el); });
      const ac=document.getElementById("areaChips"); ac.innerHTML="";
      [["any","All areas"],["leelanau","Leelanau"],["old-mission","Old Mission"],["traverse-city","Traverse City"]].forEach(([k,lab])=>{ const el=document.createElement("button"); el.className="chip"+(state.area===k?" chip-on":""); el.dataset.area=k; el.textContent=lab; ac.appendChild(el); });
      const pc=document.getElementById("paceChips"); pc.innerHTML="";
      [["leisurely","Leisurely"],["standard","Standard"],["efficient","Efficient"]].forEach(([k,lab])=>{ const el=document.createElement("button"); el.className="chip"+(k==="standard"?" chip-on":""); el.dataset.pace=k; el.textContent=lab; pc.appendChild(el); });
      buildStyleCloud();
      const gc=document.getElementById("sightChips"); gc.innerHTML="";
      POI_KINDS.forEach(([k,lab])=>{ const el=document.createElement("button"); el.className="chip leaf"+(state.poiKinds.has(k)?" chip-on":""); el.dataset.sight=k; el.textContent=lab; gc.appendChild(el); });
      const os=document.getElementById("originSelect"); os.innerHTML="";
      Object.keys(ORIGINS).forEach((n)=>{ const op=document.createElement("option"); op.value=n; op.textContent=n; os.appendChild(op); }); os.value=state.origin;
      document.getElementById("dateInput").value=state.date;
      document.getElementById("timeInput").value=state.start;
      document.getElementById("doneByInput").value=state.doneBy;
    }
    function refreshChoose(){ if(state.intent && state.auto){ reflow(); return; } if(state.mode==="choose"){ renderPanel(); drawMap(); } else { buildDay(); } }
    function wireEvents(){
      document.getElementById("bevChips").onclick=(e)=>{ const b=e.target.dataset.bev; if(!b) return;
        const turningOff = state.beverages.has(b);
        if(turningOff){ state.beverages.delete(b); e.target.classList.remove("chip-on"); }
        else { state.beverages.add(b); e.target.classList.add("chip-on"); }
        e.target.setAttribute("aria-pressed",String(!turningOff));
        trackWineEvent("wine_filter_changed", { context: analyticsContext, filter: "beverage", value: b, action: turningOff ? "off" : "on" });
        [...state.styles].forEach((t)=>{ const bev=STYLE_BEV[t]; if(state.beverages.size && bev && !state.beverages.has(bev)) state.styles.delete(t); });
        buildStyleCloud(); refreshChoose(); };
      document.getElementById("styleCloud").onclick=(e)=>{ const s=e.target.dataset.style; if(!s) return;
        if(state.styles.has(s)){ state.styles.delete(s); e.target.classList.remove("chip-on"); } else { state.styles.add(s); e.target.classList.add("chip-on"); } refreshChoose(); };
      document.getElementById("sightChips").onclick=(e)=>{ const k=e.target.dataset.sight; if(!k) return;
        if(state.poiKinds.has(k)){ state.poiKinds.delete(k); e.target.classList.remove("chip-on"); } else { state.poiKinds.add(k); e.target.classList.add("chip-on"); } refreshChoose(); };
      document.getElementById("areaChips").onclick=(e)=>{ const a=e.target.dataset.area; if(!a) return; state.area=a; if(a!=="leelanau") activeCluster="all"; syncCluster();
        trackWineEvent("wine_filter_changed", { context: analyticsContext, filter: "area", value: a, action: "set" });
        [...e.currentTarget.children].forEach((c)=>c.classList.toggle("chip-on",c.dataset.area===a)); refreshChoose(); };
      document.getElementById("paceChips").onclick=(e)=>{ const p=e.target.dataset.pace; if(!p) return; state.pace=p;
        [...e.currentTarget.children].forEach((c)=>c.classList.toggle("chip-on",c.dataset.pace===p)); if(state.mode==="day") buildDay(); };
      document.getElementById("originSelect").onchange=(e)=>{ state.origin=e.target.value; refreshChoose(); };
      document.getElementById("dateInput").onchange=(e)=>{ state.date=e.target.value||state.date; refreshChoose(); };
      document.getElementById("timeInput").onchange=(e)=>{ state.start=e.target.value||state.start; if(state.intent && state.auto) reflow(); else if(state.mode==="day") buildDay(); };
      document.getElementById("doneByInput").onchange=(e)=>{ state.doneBy=e.target.value; if(state.mode==="day") buildDay(); };
      document.getElementById("ddToggle").onchange=(e)=>{ state.dd=e.target.checked;if(routePending){buildDay();return;}if(state.mode==="day")renderDay(); };
      document.getElementById("stopsInput").onchange=(e)=>{ state.suggestN=Math.min(6,Math.max(2,parseInt(e.target.value||"3",10))); if(state.mode==="choose") renderPanel(); };
      const clusterGroup=document.getElementById("leeClusters");
      if(clusterGroup) clusterGroup.onclick=(e)=>{const b=e.target.closest("[data-cluster]");if(!b)return;const id=b.dataset.cluster;if(id!=="all"&&!clusterById(id))return;
        if(id===activeCluster && state.area==="leelanau")return;
        routeGeneration++;activeCluster=id;state.area="leelanau";state.auto=false;state.intent=null;state.must={dog:false,food:false,view:false};state.userMust={};state.notice="";
        const wasPending=routePending; inspectedId=null;syncControlsFromState();
        if(wasPending){buildDay();}else{renderPanel();drawMap();}
        trackWineEvent("wine_cluster_selected",{context:analyticsContext,cluster:id});
      };
      const ich=document.getElementById("intentChips"); if(ich) ich.onclick=(e)=>{ const b=e.target.closest("[data-intent]"); if(b) applyIntent(b.dataset.intent); };
      const nch=document.getElementById("needChips"); if(nch) nch.onclick=(e)=>{ const b=e.target.closest("[data-need]"); if(b) toggleNeed(b.dataset.need); };
      const moreToggle=document.getElementById("moreToggle");
      if(moreToggle) moreToggle.onclick=()=>{ const c=document.getElementById("controls"); const open=c.classList.toggle("hide-adv")===false; moreToggle.setAttribute("aria-expanded", open?"true":"false"); moreToggle.textContent = open?"Fewer filters":"More filters"; };
      const plan=document.getElementById("plan");
      plan.onclick=(e)=>{ const t=e.target.closest("[data-toggle],[data-remove],[data-locate],button"); if(!t) return;
        if(t.dataset && t.dataset.planStyle) return togglePlanStyle(t.dataset.planStyle);
        if(t.dataset && t.dataset.starter) return loadStarter(t.dataset.starter);
        if(t.dataset && t.dataset.remove) return removeAndRebuild(t.dataset.remove);
        if(t.dataset && t.dataset.toggle) return toggleSelect(t.dataset.toggle);
        if(t.dataset && t.dataset.locate) return locate(t.dataset.locate);
        if(t.id==="buildBtn2") return buildDay("manual");
        if(t.id==="suggestBtn") return suggest();
        if(t.id==="sightBtn") return addSightAlongWay();
        if(t.id==="backBtn"){ routeGeneration++; routePending=false; pendingBuildSource=null; state.mode="choose";state.scheduled=null; renderPanel(); drawMap(); return; }
        if(t.id==="sharePlanBtn") return shareExactWinePlan();
      if(t.id==="savePlanBtn") return saveCurrentWinePlan();
      if(t.id==="shareBtn") return copyShare();
      };
      plan.onkeydown=(e)=>{const t=e.target.closest(".cand[role=button]");if(t&&(e.key==="Enter"||e.key===" ")){e.preventDefault();toggleSelect(t.dataset.toggle);document.querySelector(`.cand[data-toggle="${t.dataset.toggle}"]`)?.focus();}};
      plan.onmouseover=(e)=>{ const r=e.target.closest("[data-toggle],[data-row],[data-locate]"); if(!r) return; emphasize(r.dataset.toggle||r.dataset.row||r.dataset.locate,true); };
      plan.onmouseout=(e)=>{ const r=e.target.closest("[data-toggle],[data-row],[data-locate]"); if(!r) return; emphasize(r.dataset.toggle||r.dataset.row||r.dataset.locate,false); };
      document.getElementById("map").onclick=(e)=>{ if(e.target.dataset && e.target.dataset.toggle) toggleSelect(e.target.dataset.toggle); };
      if(regionalLanding){
        const card=document.getElementById("leePlaceDetail");
        card.onclick=e=>{const t=e.target.closest("button");if(!t)return;if(t.hasAttribute("data-inspect-close")){const id=inspectedId;inspectedId=null;drawMap();regionalMarkers.get(id)?.marker.getElement()?.focus({preventScroll:true});}else if(t.dataset.inspectToggle)toggleSelect(t.dataset.inspectToggle);};
        card.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();card.querySelector("[data-inspect-close]")?.click();}};
        document.getElementById("leeFitMap").onclick=()=>fitRegionalMap(state.selected.length>0);
        document.getElementById("leeDayAction").onclick=()=>{if(state.mode==="day"&&!routePending){document.getElementById("plan").scrollIntoView({block:"start",behavior:"instant"});}else buildDay("manual");};
      }

      const myShell=document.getElementById("myWineDayShell");
      const myDrawer=document.getElementById("myWineDayDrawer");
      const myToggle=document.getElementById("myWineDayBtn");
      const resume=document.getElementById("resumeWineBtn");
      if(myToggle) myToggle.onclick=()=>{ if(myDrawer) myDrawer.hidden=!myDrawer.hidden; };
      if(resume) resume.onclick=()=>{
        const last=readLastWinePlan(window.localStorage, winePlanOptions);
        if(last) restoreWinePlan(last,"last");
      };
      if(myShell) myShell.onclick=(e)=>{
        const open=e.target.closest("[data-wine-open]");
        const remove=e.target.closest("[data-wine-remove]");
        if(remove){ removeSavedWineDay(remove.dataset.wineRemove); return; }
        if(open){
          const saved=readLocalWinePlans(window.localStorage, winePlanOptions);
          const entry=saved.find((item)=>item.id===open.dataset.wineOpen);
          if(entry) restoreWinePlan(entry.plan,"saved");
        }
      };
    }

    buildChips(); buildIntents(); syncControlsFromState(); wireEvents(); initMap(); renderPanel(); renderMyWineDay();
    if(onReady){
      const resize=new ResizeObserver(()=>map?.invalidateSize({pan:false}));
      resize.observe(document.getElementById("map"));
      map.once("unload",()=>resize.disconnect());
      const suggested = L.layerGroup().addTo(map);
      const clearPair = () => suggested.clearLayers();
      map.on("click dragstart",clearPair);
      const shell = document.getElementById("map").closest(".atlas");
      const onEdit = e => {if(!e.target.closest("#ideas"))clearPair();};
      shell.addEventListener("click",onEdit,true);
      map.once("unload",()=>shell.removeEventListener("click",onEdit,true));
      onReady({
        hasOtherStops(ids) {
          return state.selected.length>0 && (ids.length!==state.selected.length || state.selected.some(id=>!ids.includes(id)));
        },
        custom({date,start,doneBy,origin}) {
          if(state.selected.length || state.mode==="day")return;
          Object.assign(state,{date,start,doneBy,origin});
          clearPair();syncControlsFromState();renderPanel();drawMap();
        },
        highlight(ids) {
          clearPair();
          if(state.mode!=="choose" || state.selected.length)return;
          const stops=ids.map(byId).filter(Boolean);
          // Put the badges on opposite sides when neighbors share a map pixel.
          // Keep actual pins clickable and avoid drawing an unverified road.
          stops.forEach((v,i)=>{
            const left=stops.length===1 || (i===0 ? stops[0].lng<=stops[1].lng : stops[0].lng>stops[1].lng);
            const icon=L.divIcon({className:"trip-pin "+(left?"left":"right"),html:String(i+1),
              iconSize:[26,26],iconAnchor:[left?33:-7,25]});
            L.marker([v.lat,v.lng],{icon,interactive:false,keyboard:false}).addTo(suggested);
          });
        },
        shared:Boolean(initialSharedPlan),
        locatePair(ids,loop=false) {
          const points=ids.map(byId).filter(Boolean).map(v=>[v.lat,v.lng]);
          if(loop){
            points.push([originPt().lat,originPt().lng]);
            if(state.scheduled?.geometry)points.push(...state.scheduled.geometry);
          }
          if(points.length)map.fitBounds(points,{maxZoom:12,padding:[44,44],animate:false});
        },
        async take(plan,build) {
          clearPair();
          if(!applyWinePlan({...plan,dd:state.dd}))return;
          syncControlsFromState();renderPanel();drawMap();
          if(build)await buildDay("manual");
          const scheduled=state.scheduled?.fits?.map(x=>x.id);
          if(scheduled?.length)this.locatePair(scheduled,true);
          else if(!build)this.locatePair(state.selected);
          document.getElementById("plan").scrollTop=0;
        },
      });
    }
    trackWineEvent("wine_map_loaded", {
      context: analyticsContext,
      area: state.area,
      embedded: embedded ? "yes" : "no",
      wineFirst: state.beverages.has("wine") ? "yes" : "no",
    });
    if(initialSharedPlan){
      trackWineEvent("wine_plan_resumed", {
        context: analyticsContext,
        source: "shared",
        area: state.area,
        stopCount: wineStopCountBucket(state.selected.length),
      });
      buildDay();
    }
    const onLensToggle=(e)=>{ if(e.detail && byId(e.detail.id)) toggleSelect(e.detail.id); };
    const onLensStyle=(e)=>{ if(e.detail && e.detail.tag) togglePlanStyle(e.detail.tag); };
    const onLensTime=(e)=>{ if(!e.detail||!e.detail.time) return; state.start=e.detail.time; const ti=document.getElementById("timeInput"); if(ti) ti.value=state.start; if(state.intent && state.auto) reflow(); else if(state.mode==="day") buildDay(); else emitState(); };
    window.addEventListener("tcwine:toggle",onLensToggle); window.addEventListener("tcwine:style",onLensStyle); window.addEventListener("tcwine:time",onLensTime);
    emitState();
    return () => { routeGeneration++; window.removeEventListener("tcwine:toggle",onLensToggle); window.removeEventListener("tcwine:style",onLensStyle); window.removeEventListener("tcwine:time",onLensTime); if (map) { map.remove(); map = null; } };
  }, []);

  const isLeelanau = preset.analyticsContext === "leelanau_map";
  const intentPanel = ((!embedded || preset.analyticsContext === "leelanau_map") && (
        <section id="intents" className="intent-bar" data-qgroup aria-label="What kind of day are you planning?">
          <div className="intent-label">What kind of day? <span>One tap suggests a route; change anything after.</span></div>
          <div id="intentChips" className="intent-chips" role="group" aria-label="Kind of day"></div>
          {preset.analyticsContext !== "leelanau_map" && <div className="need-row"><span>Must have</span><div id="needChips" className="chips" role="group" aria-label="Must have"></div></div>}
        </section>
      ));
  const controlsPanel = (<section id="controls" className="hide-adv">
        <div className="trip-row" data-qgroup>
        <div className="grp"><label htmlFor="originSelect">Starting from</label><select id="originSelect"></select></div>
        <div className="grp"><label htmlFor="dateInput">Date</label><input type="date" id="dateInput" /></div>
        <div className="grp"><label htmlFor="timeInput">Start time</label><input type="time" id="timeInput" /></div>
        </div>
        <div className="grp adv-phone"><label>Tasting</label><div id="bevChips" className="chips"></div></div>
        <div className="grp grow adv"><label>Styles (optional, pick any)</label><div id="styleCloud" className="chips style-cloud"></div></div>
        <div className="grp adv-phone"><label>Add sights</label><div id="sightChips" className="chips"></div></div>
        <div className="grp adv-phone"><label>Area</label><div id="areaChips" className="chips"></div></div>
        <div className="grp adv"><label htmlFor="doneByInput">Done by</label><input type="time" id="doneByInput" /></div>
        <div className="grp small adv"><label htmlFor="stopsInput">Suggest size</label><input type="number" id="stopsInput" min="2" max="6" defaultValue="3" /></div>
        <div className="grp adv"><label>Pace</label><div id="paceChips" className="chips"></div></div>
        <div className="grp check adv"><label><input type="checkbox" id="ddToggle" /> I have a designated driver</label></div>
        <button type="button" id="moreToggle" className="more-toggle" aria-expanded="false">More filters</button>
      </section>);
  const clusterPanel = (preset.analyticsContext === "leelanau_map" && <section className="lee-cluster-desk" aria-label="Explore by village">
        <div className="lee-cluster-heading"><strong>Explore by village</strong><span>Choose an area, not a fixed tour.</span></div>
        <div id="leeClusters" className="lee-cluster-tabs" role="group" aria-label="Planning area">
          <button type="button" data-cluster="all" aria-pressed="true">All peninsula</button>
          {CLUSTERS.map(c=><button type="button" key={c.id} data-cluster={c.id} aria-pressed="false"><span>{c.name}</span><small>{clusterInventory(venuesData,c.id).total} stops</small></button>)}
        </div>
        <p id="leeClusterInfo" role="status">Choose a village to narrow the map and suggestions.</p>
        <p id="leeTileStatus" role="status" hidden>Road map unavailable. Approximate shorelines shown. Use the stop list to keep planning.</p>
      </section>);
  const savedPanel = (<section id="myWineDayShell" className="my-wine-day-shell" hidden aria-label="My Wine Day">
        <div className="my-wine-day-bar">
          <button type="button" id="resumeWineBtn" className="my-wine-resume" hidden>Resume last wine day</button>
          <button type="button" id="myWineDayBtn" className="my-wine-toggle" aria-controls="myWineDayDrawer">My Wine Day</button>
          <span>Saved on this device. Shared links reopen the exact plan.</span>
        </div>
        <div id="myWineDayDrawer" className="my-wine-day-drawer" hidden></div>
      </section>);
  return (
    <>
      {!onReady && !isLeelanau && <header className={embedded ? "planner-head embedded" : "planner-head has-hero"}>
        {!embedded && (
          <>
            <img id="heroImg" className="hero-img" data-kind="oldMission" src={photoThumb(PHOTOS.oldMission)} alt={PHOTOS.oldMission.alt} decoding="async" fetchPriority="low" onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = "1"; e.currentTarget.src = PHOTOS.oldMission.src; } }} />
            <small id="heroCredit" className="hero-credit">
              Photo: <a href={PHOTOS.oldMission.source} target="_blank" rel="noopener noreferrer">{PHOTOS.oldMission.credit}</a> · <a href={PHOTOS.oldMission.licenseUrl} target="_blank" rel="noopener noreferrer">{PHOTOS.oldMission.license}</a>
            </small>
          </>
        )}
        <h2>{title}</h2>
        <p>{description}</p>
        {!embedded && (
          <div className="map-proof" aria-label="Map coverage">
            <strong>{WINERY_COUNT} wineries</strong>
            <span>{AREA_COUNT("old-mission")} Old Mission</span>
            <span>{AREA_COUNT("leelanau")} Leelanau</span>
            <span>{AREA_COUNT("traverse-city")} Traverse City</span>
            <em>Real-road routing · posted hours · no account</em>
          </div>
        )}
      </header>}
      {isLeelanau ? (
        <div id="main" className="lee-workspace" aria-label="Leelanau map and day planner">
          <div className="lee-map-column">
            {clusterPanel}
            <div className="lee-map-stage"><div id="map" role="group" aria-label="Interactive tasting and sightseeing map"></div><button id="leeFitMap" type="button" className="lee-fit-map">Fit map</button><section id="leePlaceDetail" className="lee-place-detail" aria-label="Selected place details" hidden></section></div>
            <div className="lee-day-dock"><div><strong>My wine day</strong><span id="leeDayStatus" role="status" aria-live="polite">Choose a place to start</span></div><button id="leeDayAction" type="button" disabled>Build my day</button></div>
            <div className="lee-map-key" aria-label="Map legend">
              <span><i style={{borderColor:"var(--wine)"}}/> Wine</span>
              <span><i style={{borderColor:"var(--cider)"}}/> Cider</span>
              <span><i style={{borderColor:"var(--beer)"}}/> Beer</span>
              <span><i style={{borderColor:"var(--spirits)"}}/> Spirits</span>
              <span><i style={{borderColor:"#3F7A52"}}/> Sights</span>
              <span>Pin color = primary beverage</span>
            </div>
          </div>
          <div className="lee-planning-column">
            <header className="lee-plan-heading"><h2>{title}</h2><p>{description}</p></header>
            {savedPanel}
            {controlsPanel}
            {intentPanel}
            <aside id="plan" aria-label="Your tasting day"></aside>
          </div>
        </div>
      ) : (
        <>
          {savedPanel}
          {intentPanel}
          {controlsPanel}
          <div id="main">
        {onReady?<div className="atlas-map"><div id="map" aria-label="Interactive tasting and sightseeing map"></div><p id="tileWarning" hidden role="status">Road map unavailable. Showing approximate shorelines. <a href="#plan">Use the stop list</a></p></div>:<div id="map" aria-label="Interactive tasting and sightseeing map"></div>}
        <aside id="plan"></aside>
      </div>
        </>
      )}
    </>
  );
}
