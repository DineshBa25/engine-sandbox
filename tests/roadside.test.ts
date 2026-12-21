import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { cityTraffic, touchesCar } from "../src/city/mobility";
import { home } from "../src/city/plan";
import { destination, offset, sitesFor, type Call } from "../src/city/roadside/dispatch";
import { atWork, mechanic, visit } from "../src/city/roadside/crew";
import { equipment } from "../src/city/roadside/equipment";
import { scenery } from "../src/city/scenery";
import { districts } from "../src/city/districts";
import { streetNetwork } from "../src/city/streets";
import { taxiStands } from "../src/city/taxi/stands";
import { viaduct } from "../src/city/rail/viaduct";
import { sidewalks } from "../src/city/sidewalks";
import { directions } from "../src/city/navigation";
import { streetSession, walkingCamera } from "../src/city/walk";
import type { createCity } from "../src/city/world";

function world() {
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  streetNetwork(city);
  districts(city);
  taxiStands(city);
  viaduct(city);
  return city;
}

test("each call uses a parked car, a clear visitor bay and a walkable route to the radiator",()=>{
  const city=world();
  const flow=cityTraffic(city.parking);
  const sites=sitesFor(city.parking);
  assert.equal(sites.length,8);
  for(const site of sites) {
    const call:Call={site,unit:flow.cars[0],work:0,elapsed:0,path:[site.lane],helped:false};
    const bay=destination(call);
    assert.ok(!city.solids.blocked(bay.x,bay.z,0,1.28));
    const p=visit(call,bay,city.solids.blocked)!;
    const owner=offset(site,.48,1.94);
    assert.ok(p && Math.hypot(p.x-owner.x,p.z-owner.z)<4.4);
    assert.ok(!city.solids.blocked(owner.x,owner.z,0,.28));
    for(;call.work<=9;call.work+=.05) {
      const m=mechanic(call);
      assert.ok(!city.solids.blocked(m.x,m.z,0,.23),site.x+" at "+call.work);
      assert.ok(Math.hypot(m.x-owner.x,m.z-owner.z)>.52);
    }
  }
});

test("a patrol stops, shares its work site with flight, takes help and rejoins traffic",()=>{
  const city=world();
  const f=cityTraffic(city.parking);
  f.step(.05,.05,home.truck);
  const call=f.service.call!;
  const {unit,site}=call;
  const bay=destination(call);
  assert.equal(bay.street,"Market St");
  assert.equal(unit.duty,"responding");
  assert.ok(directions(bay.name,bay));
  const life=sidewalks(city,f.pedestrians,f.service);
  const visible=equipment(new T.Group());
  const driver={...home.truck,...bay};
  f.clearSpawn(driver);
  const viewer={...driver,...visit(call,bay,city.solids.blocked)};
  const run=(n:number)=>{
    for(let i=0;i<n;i++) {
      f.step(.05,call.elapsed+.05,driver,viewer);
      visible(f.service.call,viewer,call.elapsed);
    }
  };
  run(330);
  assert.equal(unit.duty,"service");
  assert.equal(unit.speed,0);
  assert.ok(atWork(call));
  assert.ok(!touchesCar(unit,mechanic(call).x,mechanic(call).z,.35));
  const e=life.update(viewer,call.elapsed,driver,true);
  assert.equal(e?.aid,site.id);
  assert.equal(e?.action,"Pass hose clamp");
  assert.ok(e?.acceptsCoffee);
  assert.ok(f.service.share(site.id,"cortado")?.includes("Maple cortado"));
  assert.equal(f.service.share(site.id,"house"),undefined);
  assert.equal(life.update(viewer,call.elapsed,driver,true)?.acceptsCoffee,false);
  assert.ok(life.near.some(p=>p.coffee && p.drink==="cortado"));
  assert.ok(life.near.some(p=>p.mechanic && !p.coffee && !p.serving && p.repairHeight));
  const flight=cityTraffic(city.parking);
  assert.ok(flight.restore(f.snapshot()));
  assert.ok(flight.service.restore(f.service.snapshot()));
  assert.equal(flight.service.call?.unit.id,unit.id);
  assert.equal(flight.service.call?.drink,"cortado");
  assert.ok(Math.abs(flight.service.call!.work-call.work)<.001);
  const bad=f.service.snapshot();
  bad[4]=NaN;
  assert.equal(flight.service.restore(bad),false);
  assert.equal(flight.service.call!.site.id,site.id);
  const before=call.work;
  f.service.help(site.id+1);
  assert.equal(call.work,before);
  f.service.help(site.id);
  assert.ok(call.helped && call.work>before+30);
  run(110);
  assert.equal(unit.speed,0);
  assert.ok(!atWork(call));
  run(210);
  assert.equal(unit.duty,undefined);
  assert.ok(f.service.seated.has(site.id));
  assert.ok(flight.service.restore(f.service.snapshot()));
  assert.ok(flight.service.seated.has(site.id));
  assert.ok(unit.speed>0 && unit.distance>site.stop);
  run(130);
  assert.notEqual(f.service.call?.site.id,site.id);
  assert.ok(f.service.call!.path.length>1);
});

test("battery calls use the jump pack and accept a real takeaway without sipping it",()=>{
  const city=world();
  const bay=sitesFor(city.parking).find(s=>s.fault==="battery" && s.dir===1)!;
  const f=cityTraffic(city.parking.filter(p=>p.x===bay.x && p.z===bay.z));
  const life=sidewalks(city,f.pedestrians,f.service);
  f.step(.05,.05);
  const call=f.service.call!;
  assert.equal(call.site.fault,"battery");
  assert.match(f.service.help(call.site.id),/jump pack/);
  const driver={...home.truck,...destination(call)};
  const events={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:events});
  const session=streetSession();
  const walk=walkingCamera(session,new T.PerspectiveCamera(),events as HTMLCanvasElement);
  const sim={cafes:[{...bay,side:1}],blocked:city.solids.blocked,taxis:f,seconds:1} as ReturnType<typeof createCity>;
  assert.ok(walk.enter(sim,driver));
  session.encounter=life.update(session.pose!,1,driver,true);
  session.drink="bay";
  session.carrying=true;
  session.offer=session.encounter?.aid;
  walk.update(sim,driver,.05);
  assert.equal(session.carrying,false);
  assert.equal(call.drink,"bay");
  assert.match(session.reply!,/Bay Blend/);
  call.work=14;
  session.encounter=life.update(session.pose!,15,driver,true);
  assert.equal(session.encounter?.action,"Start jump pack");
  session.action=true;
  walk.update(sim,driver,.05);
  assert.ok(call.helped);
  assert.match(session.reply!,/voltage/);
  walk.dispose();
});
