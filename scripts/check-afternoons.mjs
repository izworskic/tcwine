import assert from "node:assert/strict";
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
