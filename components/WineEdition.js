"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import venues from "@/data/venues.json";
import origins from "@/data/origins.json";
import { editions, basePath } from "@/lib/afternoons.mjs";
import { dateOK, formatTime, roomWindow } from "@/lib/field-time.mjs";
import { chooseDay, findRooms, inRegion, themes } from "@/lib/trip-finder.mjs";
import { addDays, toMin } from "@/lib/open-hours.mjs";

const byId = new Map(venues.map(v=>[v.id,v]));
const hub="https://chrisizworski.com";
const tc=basePath?"https://tcwine.chrisizworski.com":"";
const regions=[
  ["tc","Traverse City",tc+"/"],["old","Old Mission",tc+"/old-mission-peninsula-wineries"],
  ["lee","Leelanau",tc+"/leelanau-peninsula-wine-trail"],["pet","Petoskey",basePath?basePath+"/":hub+"/petoskey-wine/"],
];

function here(){
  const now=new Date();
  const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/Detroit",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now).map(p=>[p.type,p.value]));
  const today=parts.year+"-"+parts.month+"-"+parts.day;
  const min=+parts.hour*60+Number(parts.minute);
  const tomorrow=min>=14*60;
  const depart=tomorrow?660:Math.max(660,Math.ceil(min/30)*30);
  return {today,date:tomorrow?addDays(today,1):today,start:String(Math.floor(depart/60)).padStart(2,"0")+":"+(depart%60?"30":"00"),doneBy:"17:00"};
}

function jump(id){
  const target=document.getElementById(id);
  if(!target)return;
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"start"});
}

export function Masthead({edition,children}) {
  const {lead,photo}=editions[edition];
  const [file,alt,source,author,license,url]=photo;
  const credit="https://commons.wikimedia.org/wiki/File:"+source;
  return <div className="wine-head">
    <a className="skip-day" href="#ideas">Skip to day planner</a>
    <div className="wine-mast">
      <a className="wine-by" href={hub+"/"}>Chris Izworski</a>
      <nav aria-label="Wine regions">{regions.map(([id,name,href])=><a href={href} key={id} aria-current={id===edition?"page":undefined}>{name}</a>)}</nav>
      <div className="hub-links"><a href={hub+"/tools/"}>Tools</a><a href={hub+"/guides/"}>Guides</a>
      <details><summary>Menu</summary><div><a href={hub+"/michigan-wine-cider-spirits/"}>Wine, cider &amp; spirits</a><a href={tc+"/wineries-open-today"}>TC hours today</a><a href={tc+"/compare-wineries"}>Compare TC wineries</a><a href={hub+"/petoskey-wine/venues/"}>Petoskey directory</a><a href={hub+"/chris-izworski/"}>About Chris</a></div></details></div>
    </div>
    <header className="wine-cover">
      <figure className="lee-masthead-photo"><img src={basePath+"/images/"+file} alt={alt} width="960" height={edition==="pet"?635:edition==="old"?655:720} fetchPriority="high" />
        <figcaption><a href={credit}>{author}</a> · <a href={url||credit+"#Licensing"}>{license}</a></figcaption>
      </figure>
      <div><span>Northern Michigan &nbsp; / &nbsp; Wine country</span>{children}<p>{lead}</p></div>
    </header>
  </div>;
}

const phoneOf = v=>v.phone ? "tel:"+v.phone.replace(/[^+\d]/g,"") : v.website;
const linkOf = v=>basePath?basePath+"/winery/"+v.id+"/":v.category==="winery"?"/winery/"+v.id:
  ["tandem-ciders","nocturnal-bloom","grand-traverse-distillery"].includes(v.id)?"/venue/"+v.id:v.website||v.mapsUrl;
const timeLabel = m=>formatTime(m).replace(" ","\u00a0");

function Icon({name}){
  const paths={
    search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
    date:"M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2",
    down:"M6 9l6 6 6-6",close:"M5 5l14 14M19 5L5 19",
    turn:"M4 20v-7q0-6 6-6h9M14 2l6 5-6 5",
    next:"M4 12h16M14 6l6 6-6 6",
  };
  return <svg aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d={paths[name]}/></svg>;
}

function Finder({dialog,pool,date,day,select}){
  const [query,setQuery]=useState("");
  const [posted,setPosted]=useState(false);
  const [opened,setOpened]=useState(false);
  const search=useRef(null),box=useRef(null);
  const rooms=opened?findRooms(pool,query,date,posted):[];
  useEffect(()=>{if(box.current)box.current.scrollTop=0;},[query,posted]);
  return <>
    <button className="room-search" type="button" aria-haspopup="dialog" onClick={()=>{
      setQuery("");setPosted(false);setOpened(true);dialog.current.showModal();search.current.focus();
    }}><Icon name="search"/>Find a stop</button>
    <dialog className="room-picker" ref={dialog} aria-labelledby="room-title" onClose={e=>{
      // The close event can arrive after a quick Escape and reopen.
      if(!e.currentTarget.open)setOpened(false);
    }}>
      <div className="room-tools">
        <div><h2 id="room-title">Find a tasting room</h2>
          <button type="button" aria-label="Close search" onClick={()=>dialog.current.close()}><Icon name="close"/></button>
        </div>
        <input type="search" ref={search} value={query} placeholder="Name, town or wine style" aria-label="Name, town or wine style" onChange={e=>setQuery(e.target.value)} autoComplete="off" />
        <div><label><input type="checkbox" checked={posted} onChange={e=>setPosted(e.target.checked)} disabled={!date}/>Posted hours {date?"· "+day:""}</label>
          <span role="status">{rooms.length} {rooms.length===1?"place":"places"}</span></div>
        <small>Choose a stop to see what else fits nearby.</small>
      </div>
      <div className="room-results" ref={box}>
        {!rooms.length&&<p>No matches. Try a town or a shorter name. <button type="button" onClick={()=>{setQuery("");setPosted(false);search.current.focus()}}>Show all places</button></p>}
        {rooms.map(v=>{
          const w=date?roomWindow(v,date):null;
          return <div className="room-result" key={v.id}>
            <button type="button" data-room={v.id} onClick={()=>{dialog.current.close();select(v)}}>
              <strong>{v.name}</strong>
              <span>{v.town} · {v.category}</span>
              <span className={w&&!w.callAhead?"open-window":"check-window"}>{!date?"Choose a date":!w?"Closed on this date":w.callAhead?"Check hours first":timeLabel(w.open)+" – "+timeLabel(w.close)}</span>
              <Icon name="next"/>
            </button>
            <div><a href={v.directionsUrl} target="_blank" rel="noopener noreferrer">Directions</a>
              {v.phone&&<a href={phoneOf(v)}>Call</a>}
              {v.website&&<a href={v.website} target="_blank" rel="noopener noreferrer">Website</a>}
            </div>
          </div>
        })}
      </div>
    </dialog>
  </>;
}

export function Afternoon({edition,api}){
  const {base,pairs,guide}=editions[edition];
  const [time,setTime]=useState({date:"",start:"11:00",doneBy:"17:00",origin:base});
  const [choice,setChoice]=useState(null);
  const [pin,setPin]=useState(null);
  const [other,setOther]=useState(0);
  const [alone,setAlone]=useState(false);
  const [panel,setPanel]=useState("");
  const [pending,setPending]=useState(false);
  const [story,setStory]=useState(false);
  const [replace,setReplace]=useState(false);
  const dialog=useRef(null),version=useRef(0);
  const pool=useMemo(()=>venues.filter(v=>inRegion(v,edition)),[edition]);
  const started=Boolean(time.today);
  const dated=dateOK(time.date)&&time.date>=time.today;
  const valid=dated&&time.start&&time.doneBy&&time.start<time.doneBy;

  useEffect(()=>{
    setTime({origin:base,...here()});
    const id=new URLSearchParams(location.hash.slice(1)).get("stop");
    setPin(pool.find(v=>v.id===id)||null);
  },[base,pool]);
  useEffect(()=>{if(api?.shared)jump("plan")},[api]);

  const pick=useMemo(()=>chooseDay({pool,pairs,byId,origins,time,pin,choice,alone,other}),
    [pool,pairs,time,pin,choice,alone,other]);
  const {result,p}=pick;
  const stops=result.stops||p.ids.map(id=>({v:byId.get(id)}));
  const ids=stops.map(x=>x.v.id);
  const focusIds=valid&&result.stops?ids.join(","):"";
  const error=!started?"":!valid?"Choose today or later and a return after you leave.":result.error;
  const day=dated?new Date(time.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",weekday:"short",timeZone:"UTC"}):"Choose date";
  const shortDay=!dated?"Set date":time.date===time.today?"Today":time.date===addDays(time.today,1)?"Tomorrow":day.replace(/^[^,]+, /,"");
  const title=p.title||(pick.short?"Time for one tasting":stops.length===1?"One stop in "+stops[0].v.town:"Near "+pin.town);
  const expanded=panel==="time";
  const list=panel==="trips";
  const busy=!started||!api||pending;
  useEffect(()=>{
    if(!api||!started||api.shared)return;
    const points=focusIds?focusIds.split(","):[];
    api.highlight(points);
    if(pin)api.locatePair(points.length?points:[pin.id]);
  },[api,started,focusIds,pin]);

  function reset(){
    setPanel("");setReplace(false);setStory(false);setOther(0);setAlone(false);
  }
  function choose(i){
    reset();setChoice(i);setPin(null);
    const o=i===null?pick.best:pick.ranked[i];
    if(o?.result.stops)api?.locatePair(o.p.ids);
  }
  function anchor(v){
    reset();setChoice(null);setPin(v);
  }
  function change(patch){setReplace(false);setTime(t=>({...t,...patch}));}
  async function useStops(selected,build,confirmed=false){
    if(busy||!valid)return;
    if(!confirmed&&api.hasOtherStops(selected)){setReplace({selected,build});return;}
    setReplace(false);
    const n=++version.current;
    setPending(true);
    try {
      await api.take({...time,selected,area:edition==="lee"?"leelanau":edition==="old"?"old-mission":"any",
        beverages:[...new Set(selected.flatMap(id=>byId.get(id).beverages))]},build);
      if(n===version.current)jump("plan");
    }finally{if(n===version.current)setPending(false);}
  }
  const matches=themes[edition].map(([label,id])=>({label,i:id?pairs.findIndex(q=>q.ids.includes(id)):null}));
  return <section id="ideas" className="folio trip-desk" aria-label="Plan a tasting trip">
    <div className="trip-tools">
      <Finder dialog={dialog} pool={pool} date={dated?time.date:""} day={day} select={anchor}/>
      <button type="button" className="when" aria-label={`Edit trip timing. ${day} from ${time.origin}${valid?", leave at "+formatTime(toMin(time.start))+", back by "+formatTime(toMin(time.doneBy)):""}`} aria-expanded={expanded} aria-controls="timing" onClick={()=>setPanel(expanded?"":"time")}>
        <Icon name="date"/><span>{shortDay}{valid?" · "+timeLabel(toMin(time.start)):""} · {time.origin}</span><Icon name="down"/>
      </button>
    </div>
    <div id="timing" hidden={!expanded}>
      <label>Start from<select value={time.origin} onChange={e=>change({origin:e.target.value})} disabled={pending}>{Object.keys(origins).map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Date<input type="date" min={time.today} value={time.date} disabled={pending} onChange={e=>change({date:e.target.value})}/></label>
      <label>Leave at<input type="time" value={time.start} disabled={pending} onChange={e=>change({start:e.target.value})}/></label>
      <label>Back by<input type="time" value={time.doneBy} disabled={pending} onChange={e=>change({doneBy:e.target.value})}/></label>
      <small>Michigan time. Estimates include parking and a 15-minute margin at closing. If you finish your first tasting at 12:30 pm or later, we allow 45 minutes for lunch before a second stop.</small>
      <button className="apply-time" type="button" disabled={!valid||pending} onClick={()=>setPanel("")}>See what fits <Icon name="down"/></button>
    </div>
    {pin?<div className="pin-rail">
      <button type="button" disabled={pending} onClick={()=>choose(null)}>← All trips</button>
      {pick.count>0&&<button type="button" disabled={pending} onClick={()=>{setAlone(!alone);setReplace(false)}}>{alone?"Add a nearby winery":"Just this stop"}</button>}
      {!alone&&pick.count>1&&<button type="button" disabled={pending} onClick={()=>{setOther(n=>n+1);setReplace(false)}}>Swap nearby ↻</button>}
    </div>:<div className="trip-themes" role="group" aria-label="Choose a tasting trip">
      {matches.map(({label,i})=><button key={label} type="button" aria-pressed={choice===i} disabled={pending} onClick={()=>choose(i)}>{label}</button>)}
      <button className="view-pairs" type="button" aria-expanded={list} aria-controls="pair-list" onClick={()=>setPanel(list?"":"trips")}>All trips<Icon name="down"/></button>
    </div>}
    <div id="pair-list" hidden={!list||Boolean(pin)}>
      {pick.ranked.map(({p:q,result:r,i})=><button type="button" key={q.title} aria-pressed={!pick.short&&pick.i===i} disabled={pending} onClick={()=>choose(i)}>
        <b>{q.region} · {q.title}</b><span>{q.names.join(" + ")}</span>
        <small>{!valid?"Check times":r.error||(r.unknown?"Call first · ":"")+"Back about "+formatTime(r.finish)+" · "+r.drive+" min driving"}</small>
      </button>)}
    </div>
    <div className="trip-answer" aria-live="polite" aria-atomic="true">
      <div className="trip-caption">{p.region||pin?.town||stops[0].v.town} · {valid?timeLabel(toMin(time.start))+" – "+timeLabel(toMin(time.doneBy)):"Set your times"}</div>
      <h2>{title}</h2>
      {p.story&&<p className="folio-story">{p.story}</p>}
      {pick.short&&<p className="trip-hint">There’s time for one winery. The two-stop trips need a longer window.</p>}
      {pin&&!alone&&!pick.count&&!error&&<p className="trip-hint">No nearby second winery fits this route. Here’s the visit on its own.</p>}
      <ol className="folio-stops">
      {stops.map(({v,arrive,callAhead,open,close})=>{
        const i=p.ids.indexOf(v.id), contact=phoneOf(v);
        return <li className="wine-stop" key={v.id} data-trip-stop={v.id}>
          <div><a href={linkOf(v)}>{p.names?.[i]||v.name}</a>
            <small>{p.notes?.[i]||[v.town,...(v.specialties||[]).slice(0,2)].join(" · ")}</small></div>
          {valid&&!error&&<div className="visit-time">{callAhead?
            (contact?<a href={contact}>{v.phone?"Call first":"Check hours"}</a>:"Check hours"):
            <>{timeLabel(arrive)}<small>{timeLabel(open)} – {timeLabel(close)}</small></>}</div>}
        </li>})}</ol>
      {!started?<p className="time-note">Checking tasting hours…</p>:error?<p className="time-note attention" role="status">{error}</p>:
        <div className="return-row"><p className={"time-note"+(result.unknown?" attention":"")}>
          {result.unknown?"Tentative · ":""}Back about {timeLabel(result.finish)} · {result.drive} min drive</p>
          <button type="button" className="story-toggle" aria-expanded={story} aria-controls="why" onClick={()=>setStory(!story)}>{story?"Less":"Details"} <Icon name="down"/></button>
        </div>}
    </div>
    <div id="why" hidden={!story||Boolean(error)} className="trip-reading">
      {p.story&&<p className="mobile-story">{p.story}</p>}
      {valid&&<p>{day} · Leave {time.origin} at {timeLabel(toMin(time.start))}. Return by {timeLabel(toMin(time.doneBy))}.{result.pause?" Includes a 45-minute break.":""} Drive times are estimates and include parking. Confirm tasting availability and arrange a sober ride.</p>}
      {valid&&stops.map(({v,open,close,callAhead})=><p key={v.id}><strong>{v.name}</strong><br/>{v.town} · {v.dwellMinutes} min · {callAhead?"Hours unconfirmed":timeLabel(open)+" – "+timeLabel(close)}
        <br/>{v.phone&&<a href={phoneOf(v)}>Call</a>} {v.website&&<a href={v.website} target="_blank" rel="noopener noreferrer">Website</a>} <a href={v.directionsUrl} target="_blank" rel="noopener noreferrer">Directions</a></p>)}
      <a href={guide[0]}>{guide[1]} →</a>
    </div>
    {error&&valid&&pick.best&&!pin&&<button type="button" className="try-best" onClick={()=>choose(null)}>Try {pick.best.p.names.join(" + ")} · back about {formatTime(pick.best.result.finish)}</button>}
    {pin&&<div className="anchor-choice">
      <strong>{pin.name} · {pin.town}</strong>
      <a href={pin.directionsUrl} target="_blank" rel="noopener noreferrer">Directions</a>
      {pin.phone&&<a href={phoneOf(pin)}>Call</a>}
      {pin.website&&<a href={pin.website} target="_blank" rel="noopener noreferrer">Website</a>}
    </div>}
    {replace?<div className="confirm-trip">
      <p>Replace your current stops with this trip?</p>
      <button type="button" onClick={()=>useStops(replace.selected,replace.build,true)}>Replace stops</button>
      <button type="button" onClick={()=>{setReplace(false);jump("plan")}}>Keep my plan</button>
    </div>:<div className="folio-actions">
      {error?<button type="button" onClick={()=>{setPanel("time");document.getElementById("ideas").scrollIntoView({block:"start"})}}>Change date or time</button>:
        <button type="button" disabled={busy} onClick={()=>useStops(ids,true)}><Icon name="turn"/>{pending?"Checking roads…":result.unknown?"Check tentative trip":"Build my route"}</button>}
      <button className="own-trip" type="button" disabled={busy} onClick={()=>{
        if(pin&&valid&&!error)useStops(ids,false);
        else{if(valid)api.custom(time);jump("controls");}
      }}>{pin&&valid&&!error?"Edit stops":"Pick my own"}</button>
    </div>}
    <p className="folio-foot"><span>Arrange a sober ride. Confirm tastings.</span> <a href={guide[0]}>{guide[1]} →</a></p>
  </section>;
}
