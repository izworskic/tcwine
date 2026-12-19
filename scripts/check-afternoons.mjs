import assert from "node:assert/strict";
import {chooseDay, findRooms, inRegion, themes} from "../lib/trip-finder.mjs";
import { existsSync } from "node:fs";
import venues from "../data/venues.json" with { type:"json" };
import origins from "../data/origins.json" with { type:"json" };
import { editions } from "../lib/afternoons.mjs";
import { dateOK, planningLeg, previewPair, roomWindow, usableRoad } from "../lib/field-time.mjs";
import { addDays } from "../lib/open-hours.mjs";

const byId=new Map(venues.map(v=>[v.id,v]));
assert.equal(dateOK("2027-02-29"),false);
assert.equal(dateOK("2028-02-29"),true);
assert.ok(roomWindow({category:"winery",needsHours:true},"2026-12-17").callAhead);
const response={ok:true,legs:[5,10,15].map(durationMin=>({durationMin})),geometry:[[45,-85],[44.9,-85.1]]};
assert.ok(usableRoad(response,2));
for(const x of [{legs:response.legs.slice(1)},{geometry:[]},{geometry:[[45,-85],[95,1]]},{legs:[{},...response.legs.slice(1)]}]){
  assert.ok(!usableRoad({...response,...x},2));
}
let cases=0, fits=0;
for(const [code,edition] of Object.entries(editions)){
  assert.ok(origins[edition.base]);
  assert.ok(existsSync(new URL("../public/images/"+edition.photo[0],import.meta.url)));
  for(const pair of edition.pairs){
    assert.equal(new Set(pair.ids).size,2);
    assert.ok(pair.ids.every(id=>byId.get(id)?.category==="winery"), pair.title);
    if(code==="lee"||code==="old")assert.ok(pair.ids.every(id=>byId.get(id).area===(code==="lee"?"leelanau":"old-mission")));
    const at={origin:edition.base,date:"2026-12-19",start:"11:00",doneBy:"17:00"};
    const test=opts=>previewPair(pair,{...at,...opts},byId,origins);
    for(const bad of [{start:""},{date:"2027-02-29"},{doneBy:"11:05"},{doneBy:"08:00"},{origin:""}])assert.ok(test(bad).error);
    for(const origin of Object.keys(origins))for(let i=0;i<14;i++)for(const start of ["11:00","13:30"]){
      const date=addDays("2026-12-17",i),result=test({date,origin,start});
      cases++;
      if(result.error)continue;
      assert.equal(result.stops.length,2);
      assert.ok(result.finish<=17*60);
      const last=result.stops[1];
      assert.equal(result.finish,last.leave+planningLeg(last.v,origins[origin]));
      assert.deepEqual(result.stops.map(x=>x.v.id).sort(),[...pair.ids].sort());
      for(const {v,arrive,leave,callAhead} of result.stops){
        const window=roomWindow(v,date);
        assert.ok(window);
        assert.equal(callAhead,window.callAhead);
        assert.ok(arrive>=window.open && leave<=window.close-15);
        assert.equal(leave-arrive,v.dwellMinutes);
      }
      fits++;
    }
  }
}
assert.ok(fits>0&&fits<cases);
console.log(cases+" pair/date/town scenarios, "+fits+" time fits including tentative stops");

assert.equal(roomWindow(byId.get("chateau-chantal"),"2026-12-25"),null);
assert.ok(roomWindow(byId.get("leelanau-wine-cellars"),"2026-12-19").callAhead);
assert.ok(roomWindow(byId.get("blustone"),"2027-03-06").callAhead);

// Visitor tasks on a fixed winter date. A missing schedule is never a posted opening.
for (const [edition,{pairs,base}] of Object.entries(editions)){
  const pool=venues.filter(v=>inRegion(v,edition));
  const time={date:"2026-12-19",origin:base,start:"11:00",doneBy:"17:00"};
  const pick=options=>chooseDay({pool,pairs,byId,origins,time,...options});
  const quick=pick({time:{...time,doneBy:"12:30"}});
  assert.ok(quick.short && quick.result.stops.length===1 && quick.result.finish<=750);
  const day=pick();
  assert.equal(day.result.unknown,0);
  assert.equal(day.result.drive,Math.min(...day.ranked.filter(x=>x.result.unknown===0).map(x=>x.result.drive)));
  for(const [,id] of themes[edition].slice(1)){
    assert.ok(pool.includes(byId.get(id)) && pairs.some(q=>q.ids.includes(id)));
  }
  assert.equal(findRooms(pool,"unlikely place 777",time.date).length,0);
  assert.ok(findRooms(pool,base,time.date).length);
  assert.ok(findRooms(pool,"",time.date,true).every(v=>roomWindow(v,time.date)?.callAhead===false));
  if(edition!=="pet")assert.ok(findRooms(pool,"gewurztraminer",time.date).length);
  if(edition==="lee")assert.equal(findRooms(pool,"peninsula cellars",time.date).length,0);
  const pin=day.result.stops[0].v;
  assert.equal(findRooms(pool,pin.name,time.date)[0].id,pin.id);
  const first=pick({pin}),next=pick({pin,other:1}),solo=pick({pin,alone:true});
  assert.ok(first.count>1);
  assert.notDeepEqual(first.p.ids,next.p.ids);
  for(const x of [first,next,solo]){
    assert.ok(x.result.stops.some(s=>s.v===pin));
    assert.ok(x.result.stops.every(s=>s.v.area===pin.area));
    assert.ok(x.result.finish<=1020);
  }
  assert.deepEqual(solo.p.ids,[pin.id]);
  assert.equal(pick({pin,pool:[pin]}).result.stops.length,1);
  const noTime=pick({pin,time:{...time,doneBy:"11:10"}});
  assert.ok(noTime.result.error);
  assert.deepEqual(noTime.p.ids,[pin.id]);
  const unconfirmed=pool.find(v=>roomWindow(v,time.date)?.callAhead);
  assert.ok(pick({pin:unconfirmed}).result.unknown>0);
  assert.ok(!findRooms(pool,"",time.date,true).includes(unconfirmed));
  const sunday="2026-12-20";
  const closed=pool.find(v=>!roomWindow(v,sunday));
  if(closed){
    const miss=pick({pin:closed,time:{...time,date:sunday}});
    assert.deepEqual(miss.p.ids,[closed.id]);
    assert.match(miss.result.error,/closed/);
    assert.ok(!findRooms(pool,"",sunday,true).includes(closed));
  }
}
console.log("Passed regional search, timed suggestions, single visits, swaps and schedule uncertainty");
