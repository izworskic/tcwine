// Browser acceptance for the Leelanau regional planner. Public, synthetic test inputs only.
// npm install --no-save --package-lock=false playwright@1.51.1
// npx playwright install chromium --with-deps
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
import venues from "../data/venues.json" with { type: "json" };
import { inCluster } from "../lib/leelanau-clusters.mjs";
const base=process.env.TEST_URL||"http://127.0.0.1:8792";
const path="/leelanau-peninsula-wine-trail";
const out="artifacts/leelanau-browser";
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const facts=[];
const sizes=[[360,800],[390,844],[768,1024],[1280,800],[1440,900]];
const errors=[];
const liveAssetFailures=[];
async function open(width,height,{offline=false,url=base}={}){
 const ctx=await browser.newContext({viewport:{width,height},timezoneId:"America/Detroit"});
 const p=await ctx.newPage();
 p.on("pageerror",e=>errors.push(String(e)));
 // Avoid ad and telemetry requests from automation. Capture independent real map and photo separately.
 await p.route(/googletagmanager|google-analytics|doubleclick|googlesyndication|\/_vercel\/insights|network-ads-v1/,r=>r.abort());
 if(offline){
   await p.route("**/api/route",r=>r.fulfill({status:503,body:"fixture: provider unavailable"}));
   await p.route("https://tile.openstreetmap.org/**",r=>r.abort());
 }
 await p.goto(url+path,{waitUntil:"domcontentloaded",timeout:45000});
 await p.locator("#leeClusters button").first().waitFor({timeout:20000});
 await p.locator("#plan .match-count").waitFor({timeout:20000});
 return {ctx,p};
}
try{
 // One real read-only loop through the existing route endpoint. CI has no paid
 // provider token; the endpoint's normal unauthenticated OSRM fallback is used.
 const routePoints=["black-star-farms-suttons-bay","tandem-ciders"].map(id=>venues.find(v=>v.id===id)).map(v=>[v.lng,v.lat]);
 const coordinates=[routePoints[0],routePoints[1],routePoints[0]];
 const live=await fetch(base+"/api/route",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({coordinates}),signal:AbortSignal.timeout(12000)});
 const liveBody=await live.json();
 facts.push({mode:"real_road_route",status:live.status,provider:liveBody.provider||null,geometryPoints:liveBody.geometry?.length||0,legs:liveBody.legs?.map(x=>x.durationMin)||[]});
 assert.ok(live.ok&&liveBody.ok&&liveBody.geometry?.length>2&&liveBody.legs?.length===2&&liveBody.legs.every(l=>Number.isFinite(l.durationMin)&&l.durationMin>0),"real road routing unavailable");
 for(const [width,height] of sizes){
   const {ctx,p}=await open(width,height);
   await p.waitForFunction(()=>{const img=document.querySelector(".lee-masthead-photo img");return img?.complete && img.naturalWidth>0},{},{timeout:15000}).catch(()=>{});
   await p.waitForFunction(()=>{const tiles=[...document.querySelectorAll(".leaflet-tile")];return tiles.length>0&&tiles.every(i=>i.complete&&i.naturalWidth>0);},{},{timeout:20000}).catch(()=>{});
   const state=await p.evaluate(()=>{const map=document.querySelector("#map"),r=map.getBoundingClientRect(),img=document.querySelector(".lee-masthead-photo img");return {mapTop:Math.round(r.top+scrollY),mapWidth:Math.round(r.width),mapHeight:Math.round(r.height),horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,photo:!!(img?.complete&&img.naturalWidth>0),tiles:[...document.querySelectorAll(".leaflet-tile")].filter(i=>i.complete&&i.naturalWidth>0).length,totalTiles:document.querySelectorAll(".leaflet-tile").length}});
   facts.push({mode:"live_assets_candidate",width,height,...state});
   await p.screenshot({path:out+"/candidate-"+width+".png",animations:"disabled"});
   await p.locator("#map").scrollIntoViewIfNeeded();
   await p.screenshot({path:out+"/candidate-map-"+width+".png",animations:"disabled"});
   assert.ok(state.mapWidth>200&&state.mapHeight>=300&&state.mapHeight<=height,"map unusable "+width);
   assert.ok(state.mapTop<height*.72,"map starts too late "+width);
   if(!state.photo||state.tiles===0||state.tiles!==state.totalTiles) liveAssetFailures.push({width,photo:state.photo,tiles:state.tiles});
   assert.equal(state.horizontalOverflow,false,"horizontal overflow "+width);
   await ctx.close();
 }
 const {ctx,p}=await open(390,844,{offline:true});
 // A native close notification can be queued until after the dialog reopens.
 await p.locator(".room-search").focus();
 await p.keyboard.press("Enter");
 await p.locator(".room-picker[open]").waitFor();
 await p.keyboard.press("Escape");
 assert.ok(await p.locator(".room-search").evaluate(el=>el===document.activeElement),"search focus restored");
 await p.keyboard.press("Enter");
 await p.locator(".room-picker[open]").dispatchEvent("close");
 await p.keyboard.type("MAWBY");
 assert.equal(await p.locator(".room-result [data-room=mawby]").count(),1,"stale close cleared the new search");
 // Escape in a populated native search field can clear its text first.
 await p.getByRole("button",{name:"Close search"}).click();
 assert.equal(await p.locator(".room-picker[open]").count(),0);
 const events=()=>p.evaluate(()=>Array.from(window.dataLayer||[],a=>Array.from(a)).filter(a=>a[0]==="event"&&String(a[1]).startsWith("wine_")));
 await p.waitForFunction(()=>Array.from(window.dataLayer||[],a=>Array.from(a)).some(a=>a[0]==="event"&&a[1]==="wine_landing_viewed"),{},{timeout:10000});
 await p.locator("#dateInput").fill("2026-12-12");
 await p.locator("#timeInput").fill("11:00");
 await p.locator("#originSelect").selectOption("Suttons Bay");
 const candidates=()=>p.locator("#plan .cand[data-toggle]").evaluateAll(xs=>xs.map(x=>x.dataset.toggle));
 for(const id of ["suttons-bay","lake-leelanau","leland","northport","glen-arbor","all","suttons-bay"]){
   await p.locator('[data-cluster="'+id+'"]').click();
   assert.equal(await p.locator('[data-cluster="'+id+'"]').getAttribute("aria-pressed"),"true");
   const ids=await candidates();
   assert.ok(ids.every(id2=>{const v=venues.find(x=>x.id===id2);return v&&v.area==="leelanau"&&inCluster(v,id)}),"scope leak "+id);
   facts.push({mode:"cluster_fixture",id,matches:ids.length});
 }
 const first=p.locator("#plan .cand[data-toggle]").first();
 const selected=await first.getAttribute("data-toggle");
 await first.focus();await first.press("Enter");
 assert.ok(await p.locator("#plan .pick").count()>0,"keyboard stop selection");
 await p.locator('[data-cluster="northport"]').click();
 assert.ok(await p.locator('#plan .pick[data-locate="'+selected+'"]').count(),"selected stop lost during area change");
 await p.locator('[data-cluster="suttons-bay"]').click();
 await p.locator('[data-intent="lee-mixed"]').click();
 await p.locator("#plan .summary").waitFor({timeout:15000});
 const rows=await p.locator("#plan [data-row]").evaluateAll(xs=>xs.map(x=>x.dataset.row));
 assert.ok(rows.length>=2,"mixed route failed to produce two stops");
 assert.ok(rows.every(id=>inCluster(venues.find(v=>v.id===id),"suttons-bay")),"mixed route scope leak");
 assert.match(await p.locator("#plan .sum-sub").innerText(),/estimated/);
 assert.match(await p.locator("#plan").innerText(),/driver/i);
 const loop=new URL(await p.locator("#plan .open-maps").getAttribute("href"));
 assert.equal(loop.searchParams.get("origin"),loop.searchParams.get("destination"),"loop does not return");
 await p.locator("#savePlanBtn").click();
 assert.match(await p.locator("#savePlanBtn").innerText(),/Saved/);
 await p.screenshot({path:out+"/mixed-fallback.png",animations:"disabled"});
 const emitted=await events();
 const built=emitted.find(a=>a[1]==="wine_itinerary_built");
 assert.ok(built,"completed explicit itinerary event missing");
 assert.equal(built[2].context,"leelanau_map");
 assert.equal(built[2].stop_count,rows.length);
 for(const a of emitted) assert.ok(Object.keys(a[2]||{}).every(k=>["context","cluster","intent","route_mode","stop_count","conflict_count"].includes(k)),"unexpected event parameter");
 facts.push({mode:"route_fallback_fixture",rows,analyticsEvents:emitted.map(a=>a[1])});
 await p.locator("#backBtn").click();
 await p.locator("#moreToggle").click();
 await p.locator("#doneByInput").fill("11:05");
 await p.locator("#buildBtn2").click();
 await p.locator("#plan .empty").waitFor({timeout:15000});
 assert.equal(await p.locator("#plan .stops").count(),0,"impossible finish represented as feasible");
 facts.push({mode:"impossible_finish_fixture",passed:true});
 await ctx.close();
 // Reproduce the independent review finding with a successful but obsolete route.
 // The first venue fits; the second closes on Wednesday. Its long return leg must
 // not eliminate the retained venue. Synthetic durations are deliberately extreme.
 const regression=await open(390,844,{offline:true});
 const rp=regression.p;
 await rp.locator("#dateInput").fill("2026-12-12");
 await rp.locator("#originSelect").selectOption("Suttons Bay");
 await rp.locator('[data-cluster="suttons-bay"]').click();
 for(const id of ["black-star-farms-suttons-bay","hop-lot"]){
   await rp.locator('#plan .cand[data-toggle="'+id+'"]').click();
 }
 await rp.locator("#dateInput").fill("2026-12-09");
 await rp.locator("#timeInput").fill("16:00");
 await rp.route("**/api/route",async route=>{
   const coordinates=route.request().postDataJSON().coordinates;
   assert.equal(coordinates.length,4);
   await route.fulfill({json:{ok:true,legs:[{durationMin:10},{durationMin:60},{durationMin:60}],geometry:coordinates.map(([lng,lat])=>[lat,lng])}});
 });
 await rp.locator("#buildBtn2").click();
 await rp.locator("#plan .summary").waitFor({timeout:15000});
 const retained=await rp.locator("#plan [data-row]").evaluateAll(xs=>xs.map(x=>x.dataset.row));
 assert.deepEqual(retained,["black-star-farms-suttons-bay"],"closed stop inflated deadline and dropped a valid tasting");
 assert.match(await rp.locator("#plan .sum-sub").innerText(),/estimated/);
 assert.match(await rp.locator("#plan .dropped").innerText(),/Hop Lot/i);
 facts.push({mode:"rejected_stop_return_regression",retained});
 await regression.ctx.close();
 // A map-led planning journey: native marker identity, stable viewport, no modal,
 // draft -> route -> continuous edit, stale response protection, and keyboard dismissal.
 for(const width of [390,1440]){
   const {ctx:ic,p:ip}=await open(width,844,{offline:true});
   await ip.locator("#dateInput").fill("2026-12-12");
   await ip.locator("#timeInput").fill("11:00");
   await ip.locator("#originSelect").selectOption("Suttons Bay");
   await ip.locator('[data-cluster="suttons-bay"]').click();
   const first=ip.locator('#map [data-venue-id="black-star-farms-suttons-bay"]');
   const second=ip.locator('#map [data-venue-id="mawby"]');
   await first.scrollIntoViewIfNeeded();
   await ip.evaluate(()=>{window.__originalPin=document.querySelector('[data-venue-id="black-star-farms-suttons-bay"]');});
   const camera=()=>ip.evaluate(()=>{const m=document.querySelector("#map .leaflet-map-pane"),tile=document.querySelector("#map .leaflet-tile-pane");return [m.style.transform,tile.style.transform,...[...tile.querySelectorAll(".leaflet-tile-container")].map(x=>x.style.transform)]});
   const original=await camera();
   await first.focus();await first.press("Enter");
   await ip.locator("#leePlaceDetail").waitFor();
   assert.match(await ip.locator("#leePlaceDetail").innerText(),/Black Star Farms/i);
   await ip.locator("#leePlaceDetail [data-inspect-toggle]").click();
   assert.match(await ip.locator("#leeDayStatus").innerText(),/1 selected/);
   assert.equal(await ip.evaluate(()=>window.__originalPin===document.querySelector('[data-venue-id="black-star-farms-suttons-bay"]')),true,"marker DOM replaced");
   assert.deepEqual(await camera(),original,"selection moved camera");
   await ip.locator("#leePlaceDetail [data-inspect-close]").click();
   await second.focus();await second.press("Enter");
   await ip.locator("#leePlaceDetail [data-inspect-toggle]").click();
   assert.match(await ip.locator("#leeDayStatus").innerText(),/2 selected/);
   await ip.screenshot({path:out+"/fluid-"+width+"-selection.png",animations:"disabled"});
   // Hold the first road response while a rapid replacement occurs. The explicit
   // conversion belongs to the completed replacement, not the canceled request.
   let requests=0,releaseFirst;
   const firstResponse=new Promise(resolve=>{releaseFirst=resolve});
   await ip.route("**/api/route",async route=>{requests++;if(requests===1)await firstResponse;await route.fulfill({status:503,body:"interaction fixture"});});
   await ip.locator("#leeDayAction").click();
   await ip.waitForFunction(()=>document.querySelector("#leeDayStatus").textContent.includes("Updating"));
   await ip.waitForTimeout(250);
   await ip.locator("#leePlaceDetail [data-inspect-toggle]").click();
   await ip.locator("#leePlaceDetail [data-inspect-toggle]").click();
   await ip.locator("#leePlaceDetail a").focus();
   releaseFirst();
   await ip.locator("#plan .summary").waitFor();
   assert.equal(await ip.locator("#leePlaceDetail a").evaluate(el=>el===document.activeElement),true,"Details focus lost after route update");
   const conversions=await ip.evaluate(()=>Array.from(window.dataLayer||[],x=>Array.from(x)).filter(x=>x[0]==="event"&&x[1]==="wine_itinerary_built").length);
   assert.equal(conversions,1,"explicit itinerary conversion lost or duplicated");
   assert.equal(await ip.locator("#plan [data-row]").count(),2);
   assert.deepEqual(await camera(),original,"building moved camera");
   assert.ok(await ip.locator("#map [data-venue-id]").count()>2,"exploration pins disappeared");
   await second.focus();await second.press("Enter");
   await ip.locator("#leePlaceDetail [data-inspect-toggle]").click();
   await ip.locator("#leePlaceDetail [data-inspect-close]").focus();
   await ip.waitForFunction(()=>document.querySelectorAll("#plan [data-row]").length===1);
   assert.equal(await ip.locator("#leePlaceDetail [data-inspect-close]").evaluate(el=>el===document.activeElement),true,"Close focus lost during route update");
   assert.equal(await ip.locator("#plan [data-row]").getAttribute("data-row"),"black-star-farms-suttons-bay");
   assert.deepEqual(await camera(),original,"editing moved camera");
   await ip.locator("#leePlaceDetail [data-inspect-toggle]").focus();
   await ip.keyboard.press("Escape");
   assert.equal(await ip.locator("#leePlaceDetail").isVisible(),false);
   assert.equal(await second.evaluate(e=>e===document.activeElement),true);
   facts.push({mode:"continuous_map_edit",width,stableCamera:true,stableMarker:true,retainedCandidates:true,keyboardDismiss:true});
   await ic.close();
 }
 // Real tiles plus a native touch/pointer gesture. Pick a marker whose center
 // is actually hit-testable; no force-clicks, dispatchEvent or direct callbacks.
 for(const width of [390,1440]){
   const tc=await browser.newContext({viewport:{width,height:900},timezoneId:"America/Detroit",hasTouch:width===390});
   const tp=await tc.newPage();
   tp.on("pageerror",e=>errors.push(String(e)));
   await tp.route(/googletagmanager|google-analytics|doubleclick|googlesyndication|\/_vercel\/insights|network-ads-v1/,r=>r.abort());
   await tp.route("**/api/route",r=>r.fulfill({status:503,body:"pointer fixture"}));
   await tp.goto(base+path,{waitUntil:"domcontentloaded",timeout:45000});
   await tp.locator("#plan .match-count").waitFor();
   await tp.locator("#dateInput").fill("2026-12-12");
   await tp.locator('[data-cluster="suttons-bay"]').click();
   await tp.locator("#map").scrollIntoViewIfNeeded();
   await tp.waitForFunction(()=>{const tiles=[...document.querySelectorAll("#map .leaflet-tile")];return tiles.length&&tiles.every(t=>t.complete&&t.naturalWidth>0)},{},{timeout:20000});
   const target=await tp.evaluate(()=>{
     const map=document.querySelector("#map").getBoundingClientRect();
     for(const el of document.querySelectorAll("#map [data-venue-id]")){
       const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
       if(x>map.left+50&&x<map.right-50&&y>map.top+40&&y<map.bottom-40&&y<innerHeight&&document.elementFromPoint(x,y)?.closest("[data-venue-id]")===el)return {id:el.dataset.venueId,x,y};
     }
     return null;
   });
   assert.ok(target,"no naturally tappable pin");
   const marker=tp.locator('[data-venue-id="'+target.id+'"]');
   const camera=()=>tp.locator("#map .leaflet-map-pane").evaluate(e=>e.style.transform);
   const before=await camera();
   if(width===390)await tp.touchscreen.tap(target.x,target.y);else await tp.mouse.click(target.x,target.y);
   await tp.locator("#leePlaceDetail").waitFor();
   assert.equal(await tp.locator("#leePlaceDetail [data-inspect-toggle]").getAttribute("data-inspect-toggle"),target.id);
   if(width===390)await tp.locator("#leePlaceDetail [data-inspect-toggle]").tap();else await tp.locator("#leePlaceDetail [data-inspect-toggle]").click();
   assert.match(await tp.locator("#leeDayStatus").innerText(),/1 selected/);
   assert.equal(await marker.getAttribute("aria-expanded"),"true");
   assert.equal(await camera(),before,"native tap/click changed camera");
   await tp.locator("#map").scrollIntoViewIfNeeded();
   await tp.screenshot({path:out+"/native-"+width+"-place.png",animations:"disabled"});
   facts.push({mode:"native_pointer_real_tiles",width,id:target.id,stableCamera:true});
   await tc.close();
 }
 assert.deepEqual(errors,[],"uncaught browser errors");
 assert.deepEqual(liveAssetFailures,[],"real photograph or map tile delivery failed");
} finally{
 await fs.writeFile(out+"/evidence.json",JSON.stringify({facts,errors,liveAssetFailures},null,2)+"\n");
 console.log("LEELANAU_BROWSER_EVIDENCE "+JSON.stringify({facts,errors,liveAssetFailures}));
 await browser.close();
}
