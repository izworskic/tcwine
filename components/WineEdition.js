"use client";

import { useEffect, useRef, useState } from "react";
import venues from "@/data/venues.json";
import origins from "@/data/origins.json";
import { editions, basePath } from "@/lib/afternoons.mjs";
import { dateOK, formatTime, previewPair } from "@/lib/field-time.mjs";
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

export function Afternoon({edition,api}) {
  const {base,pairs,guide}=editions[edition];
  const [time,setTime]=useState({date:"",start:"11:00",doneBy:"17:00",origin:base});
  const [index,setIndex]=useState(null);
  const [list,setList]=useState(false);
  const [story,setStory]=useState(false);
  const [pending,setPending]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [started,setStarted]=useState(false);
  const [anchor,setAnchor]=useState(null);
  const version=useRef(0);

  useEffect(()=>{
    const clock=here();
    setTime({origin:base,...clock});
    const id=new URLSearchParams(location.hash.slice(1)).get("stop");
    if (id && byId.has(id)) setAnchor(byId.get(id));
    setStarted(true);
  },[base]);
  useEffect(()=>{
    if (api?.shared) jump("plan");
  },[api]);

  const options=pairs.map(pair=>previewPair(pair,time,byId,origins));
  const rank=o=>o.error?Infinity:o.unknown*1000+o.drive;
  const best=options.reduce((a,o,i)=>rank(o)<rank(options[a])?i:a,0);
  const active=index??best;
  const pair=pairs[active];
  const result=options[active];
  useEffect(()=>{
    if (api && started && !api.shared) api.highlight(pair.ids);
  },[api,started,pair]);
  const suggestions=result.stops||pair.ids.map(id=>({v:byId.get(id)}));
  const noTime=started&&(!dateOK(time.date)||time.date<time.today||!time.start||!time.doneBy||time.start>=time.doneBy);
  const error=noTime?"Set a date from today onward and return after you leave.":result.error;
  const change=patch=>{setTime(t=>({...t,...patch}));};
  const day=dateOK(time.date)?new Date(time.date+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"}):"Choose date";
  function swap(i) {
    setIndex(i);
    setList(false);
    if(api)api.locatePair(pairs[i].ids);
  }
  async function useStops(ids,build){
    if(!api||pending||noTime)return;
    const n=++version.current;
    setPending(true);
    try {
      await api.take({...time,selected:ids,area:edition==="lee"?"leelanau":edition==="old"?"old-mission":"any",
        beverages:[...new Set(ids.flatMap(id=>byId.get(id).beverages))]},build);
      if(n===version.current)jump("plan");
    }finally{if(n===version.current)setPending(false);}
  }

  return <section id="ideas" className="folio" aria-label="Suggested afternoons">
    <div className="folio-rail"><button type="button" className="view-pairs" aria-expanded={list} aria-controls="pair-list" onClick={()=>setList(!list)}>{pair.region} <span>/</span> {active+1} of {pairs.length} {list?"▴":"▾"}</button>
      <button type="button" className="swap" disabled={pending} onClick={()=>swap((active+1)%pairs.length)}>Another pair <span aria-hidden="true">→</span></button>
    </div>
    <div id="pair-list" hidden={!list}>
      {pairs.map((p,i)=><button type="button" key={p.title} aria-pressed={active===i} disabled={pending} onClick={()=>{swap(i);setList(false)}}>
        <b>{p.title}</b>
        <span>{p.names.join(" + ")}</span>
        <small>{!started?"Check the date":noTime?"Check times":options[i].error||(options[i].unknown?"Call ahead · ":"")+"Back by "+formatTime(options[i].finish)+" · "+options[i].drive+" min driving"}</small>
      </button>)}
    </div>
    {anchor&&<div className="anchor-choice"><strong>{anchor.name}</strong>
      <button type="button" disabled={!api||noTime||pending} onClick={()=>useStops([anchor.id],false)}>Start with this stop</button>
      <button type="button" onClick={()=>setAnchor(null)}>Dismiss</button></div>}
    <div aria-live="polite" aria-atomic="true">
      <h2>{pair.title}<button className="story-toggle" type="button" aria-expanded={story} aria-controls="why" onClick={()=>setStory(!story)}>{story?"Less ↑":"Why? ↓"}</button></h2>
      <p id="why" className={"folio-story"+(story?" revealed":"")}>{pair.story} <a className="story-guide" href={guide[0]}>{guide[1]} →</a></p>
      <ol className="folio-stops">{suggestions.map(({v,arrive,callAhead,open,close})=>{
        const i=pair.ids.indexOf(v.id);
        return <li className="wine-stop" key={v.id}><div><a href={basePath+"/winery/"+v.id+(basePath?"/":"")}>{pair.names[i]}</a>
          <small>{pair.notes[i]}</small></div>
          {started&&!error&&<div className="visit-time">{callAhead?<a href={v.phone?"tel:"+v.phone.replace(/[^+\d]/g,""):v.website}>Call first</a>:<>
            {formatTime(arrive)}<small><a href={v.website} aria-label={"Check hours at "+v.name}>{formatTime(open)} – {formatTime(close)}</a></small></>}</div>}
        </li>})}</ol>
      {!started?<p className="time-note">Check dates with the tasting rooms.</p>:error?<p className="time-note attention">{error}</p>:
        <p className={"time-note"+(result.unknown?" attention":"")}>{result.unknown?"Tentative · Confirm hours first. ":""}Est. return {formatTime(result.finish)} · {result.drive} min driving{result.pause?" · 45 min break":""}</p>}
    </div>
    <button type="button" aria-expanded={expanded} aria-controls="timing" className="when" onClick={()=>setExpanded(!expanded)}>
      <span>{day} · {time.origin}{time.start&&time.doneBy&&<span className="clock-range"> · {formatTime(toMin(time.start))} to {formatTime(toMin(time.doneBy))}</span>}</span><b>{expanded?"Done":"Edit"}</b>
    </button>
    <div id="timing" hidden={!expanded}>
      <label>Start town<select value={time.origin} onChange={e=>change({origin:e.target.value})} disabled={pending}>{Object.keys(origins).map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Date<input type="date" min={time.today} value={time.date} disabled={pending} onChange={e=>change({date:e.target.value})}/></label>
      <label>Leave at<input type="time" value={time.start} disabled={pending} onChange={e=>change({start:e.target.value})}/></label>
      <label>Back by<input type="time" value={time.doneBy} disabled={pending} onChange={e=>change({doneBy:e.target.value})}/></label>
      <button type="button" onClick={()=>setIndex(null)}>Find the shortest fit</button>
      <small>Michigan time. Arrange a sober ride. Confirm tastings. We allow for parking, a full visit, a 15-minute margin before closing and a break between stops if you leave the first after 12:30. The road check may change the estimate.</small>
    </div>
    <div className="folio-actions">
      {error&&started?<button type="button" onClick={()=>{setExpanded(true);setIndex(null)}}>Adjust the day</button>:
        <button type="button" disabled={!started||!api||pending} onClick={()=>useStops(suggestions.map(s=>s.v.id),true)}>{pending?"Checking roads…":result.unknown?"Check tentative route":"Build this loop"}</button>}
      <a href="#controls" onClick={e=>{
        e.preventDefault();
        if(api && !noTime && !pending)api.custom(time);
        jump("controls");
      }}>Pick my own</a>
    </div>
    <p className="folio-foot"><span>Arrange a sober ride. Confirm tastings.</span> <a href={guide[0]}>{guide[1]} →</a></p>
  </section>;
}
