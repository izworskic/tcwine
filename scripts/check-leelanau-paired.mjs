// Matched baseline/candidate visitor task, not an independent creative score.
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const path="/leelanau-peninsula-wine-trail";
const out="artifacts/leelanau-browser/paired";
await fs.mkdir(out,{recursive:true});
const b=await chromium.launch();
const records=[];
try{
 for(const [width,height] of [[360,800],[390,844],[768,1024],[1440,900]]){
  for(const [variant,base] of [["baseline","http://127.0.0.1:8793"],["candidate","http://127.0.0.1:8792"]]){
   const ctx=await b.newContext({viewport:{width,height},timezoneId:"America/Detroit"});
   const p=await ctx.newPage();
   const errors=[];
   p.on("pageerror",e=>errors.push(String(e)));
   await p.route(/googletagmanager|google-analytics|doubleclick|googlesyndication|\/_vercel\/insights|network-ads-v1/,r=>r.abort());
   await p.route("**/api/route",r=>r.fulfill({status:503,body:"paired fixture: provider unavailable"}));
   await p.goto(base+path,{waitUntil:"domcontentloaded",timeout:45000});
   await p.locator("#plan .match-count").waitFor({timeout:20000});
   await p.waitForFunction(()=>{const t=[...document.querySelectorAll(".leaflet-tile")];return t.length&&t.every(i=>i.complete&&i.naturalWidth>0)},{},{timeout:20000}).catch(()=>{});
   const entry=await p.evaluate(()=>{const r=document.querySelector("#map").getBoundingClientRect(),t=[...document.querySelectorAll(".leaflet-tile")];return {mapTop:Math.round(r.top+scrollY),mapHeight:Math.round(r.height),mapWidth:Math.round(r.width),tiles:t.filter(i=>i.complete&&i.naturalWidth>0).length,totalTiles:t.length,overflow:document.documentElement.scrollWidth>innerWidth+2}});
   await p.screenshot({path:out+"/"+variant+"-"+width+"-entry.png",animations:"disabled"});
   await p.locator("#dateInput").fill("2026-12-12");
   await p.locator("#timeInput").fill("11:00");
   await p.locator("#originSelect").selectOption("Suttons Bay");
   // Establish a deliberately user-panned camera before the same list task.
   await p.locator("#map").scrollIntoViewIfNeeded();
   const box=await p.locator("#map").boundingBox();
   const cx=box.x+box.width*.35,cy=box.y+box.height*.45;
   await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+55,cy+35,{steps:8});await p.mouse.up();
   await p.waitForTimeout(500);
   const camera=()=>p.locator("#map .leaflet-map-pane").evaluate(e=>e.style.transform);
   const panned=await camera();
   for(const id of ["black-star-farms-suttons-bay","mawby"]){await p.locator('#plan .cand[data-toggle="'+id+'"]').click();}
   await p.locator("#buildBtn2").click();
   await p.locator("#plan .summary").waitFor({timeout:15000});
   const result=await p.locator("#plan [data-row]").evaluateAll(xs=>xs.map(x=>x.dataset.row));
   const summary=await p.locator("#plan .sum-sub").innerText();
   const finalCamera=await camera();
   if(variant==="candidate")assert.equal(finalCamera,panned,"panned camera reset during list task");
   await p.locator("#plan .summary").scrollIntoViewIfNeeded();
   await p.screenshot({path:out+"/"+variant+"-"+width+"-result.png",animations:"disabled"});
   records.push({variant,width,height,entry,task:{result,summary,panned,finalCamera,cameraPreserved:panned===finalCamera},errors});
   assert.deepEqual([...result].sort(),["black-star-farms-suttons-bay","mawby"],variant+" two-stop task");
   assert.deepEqual(errors,[],variant+" uncaught browser exceptions");
   await ctx.close();
  }
 }
 for(const width of [360,390,768,1440]){
   const baseline=records.find(x=>x.width===width&&x.variant==="baseline");
   const candidate=records.find(x=>x.width===width&&x.variant==="candidate");
   assert.ok(candidate.entry.mapTop<=baseline.entry.mapTop+24,"candidate map discoverability regressed more than 24px "+width);
   assert.ok(!candidate.entry.overflow,"candidate horizontal overflow "+width);
 }
}finally{
 await fs.writeFile(out+"/paired-evidence.json",JSON.stringify({scope:"same two-stop task with simulated provider failure; real entry maps; no human preference",records},null,2)+"\n");
 console.log("LEELANAU_PAIRED_EVIDENCE "+JSON.stringify(records));
 await b.close();
}
