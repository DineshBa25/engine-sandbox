import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {capacity,coolerFace,forecourt,fuelRate,fuelSystem,gallon,insideMarket,marketFront,marketRoof,onForecourt,pumpBeside,pumpRoof,pumps,station,stationRainGain} from "../src/city/fuel";
import {fillingStation} from "../src/city/fillingStation";
import {atMarketTable,garden} from "../src/city/architecture/marketGarden";
import {sit} from "../src/city/cafe/plan";
import {doorTrack,marketDoor} from "../src/city/architecture/marketDoor";
import {marketLevels} from "../src/city/architecture/marketSound";
import {cost,marketVisit,slots,tills,scannerZ} from "../src/city/architecture/marketGoods";
import {frontDoorExit,walkaround,overlapsBody,type Walkaround} from "../src/city/parked";
import {scenery} from "../src/city/scenery";
import {lampLimit,streetLamps} from "../src/city/streetLamps";
import {directions} from "../src/city/navigation";
import {blocks,home} from "../src/city/plan";
import {stoppedTelemetry} from "../src/components/powertrain/layout";

const car={...home.truck,x:pumps[0].x,z:pumps[0].z+2.85};
const off=stoppedTelemetry;
const idle={...off,running:true,engineRpm:820};

test("a market drink must pass the customer side of a scanner before payment",()=>{
  const visit=marketVisit();
  const at=(x:number,z:number)=>({...car,x,z,heading:-Math.PI/2});
  let now=0;
  const step=(point:typeof car,action:boolean,dt=.3)=>visit.update(point,action,now+=dt);
  const counter=at(tills[0],scannerZ-1);
  for(const slot of slots) {
    const bay=at(slot.x,coolerFace-1);
    assert.equal(step({...bay,heading:Math.PI/2},true).choice,undefined);
    assert.equal(visit.held,undefined);
    assert.equal(step(bay,true).choice?.action,"Put back");
    assert.equal(visit.held,slot.drink);
    assert.equal(step(bay,true).choice?.action,"Take");
    assert.equal(visit.held,undefined);
    step(bay,true);
    assert.equal(step(at(counter.x,scannerZ+1.5),true).scan,undefined);
    assert.equal(step(counter,true).choice?.line,"Scanning…");
    assert.equal(step(bay,false).choice?.action,"Put back");
    assert.equal(visit.basket?.till,undefined);
    assert.equal(step(counter,true).choice?.line,"Scanning…");
    const other=at(tills[1],counter.z);
    assert.equal(step(other,false).choice?.action,"Scan");
    assert.equal(step(other,true).choice?.line,"Scanning…");
    assert.equal(step(other,true,.1).purchase,undefined);
    const read=step(other,false);
    assert.ok(read.scan);
    assert.equal(read.choice?.action,"Pay "+cost(slot.drink));
    assert.equal(step(other,true).purchase,slot.drink);
    assert.equal(step(other,true).purchase,undefined);
    assert.equal(visit.held,undefined);
    visit.clear();
  }
  step(at(slots[0].x,coolerFace-1),true);
  step(at(slots[1].x,coolerFace-1),true);
  assert.equal(visit.held,slots[1].drink);
  step(at(station.x,marketFront-.1),false);
  assert.equal(visit.basket,undefined);
});

test("the opening admits street noise and directs the cooler sound toward the entrance",()=>{
  const door=marketDoor();
  const street={...car,x:station.x-.85,z:marketFront-1,heading:-Math.PI/2};
  const entry={...street,x:station.x,z:marketFront+.1};
  const aisle={...entry,z:marketFront+5.4};
  const listen=(p:typeof car)=>marketLevels(p,door)!;
  assert.equal(listen(street).fan,0);
  assert.equal(listen(entry).portal,0);
  assert.equal(listen({...street,z:station.z}),undefined);
  door.step(.6,street);
  const partial=listen(entry).portal;
  assert.ok(door.speed>0 && partial>0);
  door.step(2,entry);
  assert.equal(door.speed,0);
  assert.ok(listen(entry).portal>partial && listen(entry).portal>.99);
  assert.ok(listen(aisle).portal<partial && listen(aisle).fan>listen(entry).fan);
  assert.ok(listen(street).fan>0 && listen(street).fanPan<0);
  assert.ok(listen({...street,heading:Math.PI/2}).fanPan>0);
  door.step(3,aisle);
  assert.ok(door.speed<0);
  door.step(3,aisle);
  assert.equal(door.speed,0);
  assert.equal(listen(street).fan,0);
  assert.ok(listen(aisle).fan>0);
});

test("the market, its overhang and the pump lane shelter listeners while the open walk and rooftops stay exposed",()=>{
  const aisle={x:station.x,z:marketFront+3,height:0},entry={...aisle,z:marketFront-.9};
  assert.ok(insideMarket(aisle) && !insideMarket(entry));
  const lane={x:pumps[0].x,z:pumps[0].z+2.85,height:0};
  assert.ok(stationRainGain(aisle)<stationRainGain(lane) && stationRainGain(lane)<1);
  assert.ok(stationRainGain(aisle)<stationRainGain(entry) && stationRainGain(entry)<1);
  assert.equal(stationRainGain({...entry,z:marketFront-3}),1);
  for(const roof of [marketRoof,pumpRoof]) {
    const above={x:roof.x,z:roof.z,height:roof.top};
    assert.equal(stationRainGain(above),1);
    assert.ok(!insideMarket(above));
  }
});

test("Library Street has two through driveways, accessible pump lanes and a walk-in store",t=>{
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  fillingStation(city,blocks.find(b=>b.x===station.x && b.z===-270)!);
  for(const side of [-1,1]){
    const mid=station.x+side*garden.offset;
    for(let z=station.z+11;z<-268;z+=.12){
      assert.ok(!city.solids.blocked(mid,z,.09,1.1),"through route to the park");
      assert.equal(atMarketTable({x:mid,z}),undefined);
    }
    for(const [z,y] of [[-271.2,.018],[-270.6,.039],[-270,.06],[-269,.06]])
      assert.ok(Math.abs(city.pavingTops.height(mid,z)!-y)<1e-6);
    for(const end of [-1,1])for(const facing of [-1,1]){
      const x=mid+end*3.3,z=garden.z+facing*2.2;
      const p={...car,x,z,height:.018};
      assert.ok(!city.solids.blocked(x,z,p.height,.38));
      const choice=atMarketTable(p);
      const seat=sit(p,choice?.place);
      assert.ok(seat?.picnic && seat.returnTo.z===z);
      assert.ok(city.solids.blocked(p.x,p.z,p.height,.1));
      assert.ok(city.solids.blocked(seat.cup.x,seat.cup.z,seat.cup.y-.01,.01));
      assert.ok(!city.solids.blocked(seat.cup.x,seat.cup.z,seat.cup.y+.02,.01));
      assert.equal(atMarketTable({x,z:garden.z}),undefined);
      assert.ok((seat.cup.z-p.z)*Math.sin(p.heading)<0,"can in front of the seat");
    }
  }
  const poles=city.shade.posts.filter(p=>p.crossing);
  assert.equal(poles.length,2);
  const illuminate=streetLamps(poles,city.solids.beamReach);
  const lamps=new Float32Array(4*lampLimit),rays=new Float32Array(4*lampLimit);
  for(const side of [-1,1]) {
    const lens=poles.find(p=>p.facing===-side)!;
    const lane=station.z+side*2.8;
    assert.ok(illuminate(lens.x,.018,lane,1.45,0,lamps,rays));
    assert.ok(lamps[3]>0 && lamps[3]<1);
    assert.deepEqual([...rays.slice(0,3)],[1,1,1]);
    assert.ok(!illuminate(station.x,.018,lane,1.45,0,lamps,rays));
    assert.ok(!city.solids.blocked(lens.x,lane,.018,1.25));
    assert.ok(city.solids.blocked(lens.x,lens.z+side*5.05,.018,.38));
    const row=station.z+side*6;
    const through=(dx:number,h:number)=>city.solids.beamReach(station.x+dx,h,row-2,station.x+dx,h,row+2);
    assert.ok(city.solids.blocked(station.x,row,.018,.38));
    assert.ok(through(0,.18)<1 && through(0,.7)===1);
    for(const dx of [-7.62,-6,-3,3,6,7.62])assert.ok(through(dx,1.04)<1);
  }
  for(const x of [forecourt.x,station.x+.8,station.x-27]) {
    const here={...car,...forecourt,x,height:.018};
    assert.ok(onForecourt(here));
    assert.equal(pumpBeside(here),undefined);
    for(const kind of ["integra","sierra"] as const) {
      const exit=frontDoorExit(here,kind,city.solids.blocked);
      assert.ok(exit && Math.hypot(exit.x-here.x,exit.z-here.z)<3);
      assert.equal(city.pavingTops.height(exit.x,exit.z),.018);
    }
    assert.equal(onForecourt({...here,height:5}),false);
    assert.equal(onForecourt({...here,z:station.z-29}),false);
  }
  for(const pump of pumps) {
    assert.ok(city.solids.blocked(pump.x,pump.z));
    for(const dir of [-1,1]) {
      const p={...car,x:pump.x,z:pump.z+dir*2.85};
      for(const kind of ["integra","sierra"] as const) for(const heading of [0,Math.PI]) {
        const here={...p,heading,height:.018};
        const exit=frontDoorExit(here,kind,city.solids.blocked);
        assert.ok(exit);
        const eye={...exit,height:city.pavingTops.height(exit.x,exit.z)!};
        assert.equal(eye.height,.018);
        assert.ok(Math.hypot(eye.x-here.x,eye.z-here.z)<3);
        const state:Walkaround={};
        walkaround(state,here,eye,city.solids.blocked,kind);
        assert.ok(state.reach==="FrontLeftDoor" || state.reach==="FrontRightDoor");
        assert.equal(state.blocked,undefined);
        assert.ok(!overlapsBody(kind,here,eye.x,eye.z,state.reach));
      }
      for(let x=station.x-46.9;x<=station.x+46.9;x+=.3) {
        assert.ok(!city.solids.blocked(x,p.z,0,1.2));
        const y=city.pavingTops.height(x,p.z);
        assert.ok(y!==undefined && y<=.06);
      }
      assert.ok(fuelSystem("sierra").step(p,off,0,false)?.take);
    }
  }
  const door=city.shopDoor;
  const atDoor={x:station.x,z:doorTrack,height:.055};
  const blocked=()=>city.solids.blocked(station.x,doorTrack,0,.38);
  assert.ok(blocked());
  door.step(3,{...atDoor,height:4.3});
  assert.equal(door.gap,0);
  door.step(.5,{...atDoor,z:doorTrack-3});
  assert.ok(door.gap>.23 && blocked());
  door.step(2,atDoor);
  assert.ok(door.gap>.94 && !blocked());
  for(let z=station.z+12;z<station.z+22;z+=.1)
    assert.ok(!city.solids.blocked(station.x,z,0,.38));
  // The presence curtain holds for a stationary customer. Approaching
  // from the shop then interrupts the closing stroke immediately.
  door.step(6,atDoor);
  assert.ok(!blocked());
  door.step(2);
  assert.ok(door.gap>.94);
  door.step(1.5);
  const closing=door.gap;
  assert.ok(closing>.4 && closing<.7);
  door.step(.05,{...atDoor,z:doorTrack+3});
  assert.ok(door.gap>closing);
  door.step(6);
  assert.equal(door.gap,0);
  assert.ok(blocked());
  assert.ok(city.solids.blocked(station.x+3,station.z+16.1,0,.38));
  assert.ok(city.solids.blocked(station.x,station.z,5.2,.1));
  // The level sidewalk continues across both cuts. A wheel climbs
  // from the street and descends to the higher forecourt on either side.
  for(const side of [-1,1])for(const lane of [-2.8,2.8]) {
    for(const [offset,expected] of [[.3,.03],[1.5,.06],[2.75,.039],[3.5,.018]]) {
      const y=city.pavingTops.height(station.x+side*(47-offset),station.z+lane);
      assert.ok(y!==undefined && Math.abs(y-expected)<1e-6,`${offset} m from road: ${y}`);
    }
  }
  const navigation=directions(station.name);
  navigation.update(home.truck);
  assert.ok(navigation.state.metres>500);
  navigation.update({...car,x:-1003.55,z:station.z-8,heading:-Math.PI/2});
  assert.equal(navigation.state.instruction,"Turn right");
  navigation.update(forecourt);
  assert.equal(navigation.state.instruction,"Arrived");
});

test("Library Street guides both approaches to the inbound pump lane before reaching the curb cut",()=>{
  for(const [direction,x,z,next,turn] of [[-1,-1003.55,-341,43,"Turn right"],[1,-996.45,-251,47,"Turn left"]] as const){
    const nav=directions(station.name);
    const approach={...car,x,z,heading:direction*Math.PI/2};
    nav.update(approach);
    assert.equal(nav.state.instruction,turn);
    assert.equal(nav.state.next,next);
    assert.equal(nav.state.street,station.name);
    assert.equal(nav.state.points.at(-2)?.z,forecourt.z);
    nav.update({...approach,z:forecourt.z+direction*5});
    assert.equal(nav.state.next,5);
    assert.equal(nav.state.instruction,turn);
    nav.update({...approach,z:forecourt.z,heading:0});
    assert.equal(nav.state.instruction,"Arrive");
    assert.equal(nav.state.next,Math.round(Math.abs(x-forecourt.x)));
  }
});

test("the pump meters actual litres, stops at capacity and cuts out on movement or ignition",t=>{
  const localStorage=globalThis.localStorage;
  const saved=new Map();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>saved.get(k),setItem:(k:string,s:string)=>saved.set(k,s)}});
  t.after(()=>Object.assign(globalThis,{localStorage}));
  for(const kind of ["integra","sierra"] as const) {
    const f=fuelSystem(kind);
    assert.equal(capacity(kind),(kind==="integra" ? 12.4:24)*gallon);
    assert.equal(f.step(car,idle,.05,false)?.take,undefined);
    assert.equal(f.step(forecourt,off,.05,false),undefined);
    assert.equal(f.step(car,off,.05,true),undefined);
    const start=f.litres;
    f.step(car,off,.05,false)!.take!();
    f.step(car,off,1,false);
    assert.ok(Math.abs(f.litres-start-9*gallon/60)<1e-6);
    f.step(car,{...off,vehicleSpeed:.55},.1,false);
    const before=f.litres;
    assert.equal(fuelSystem(kind).litres,before);
    f.step(car,off,1,false);
    assert.equal(f.litres,before);
    f.step(car,off,1,false)!.take!();
    f.step(car,idle,1,false);
    assert.ok(f.litres<before);
    f.step(car,off,.05,false)!.take!();
    assert.match(f.step(car,off,150,false)!.detail,/Full/);
    assert.equal(f.litres,capacity(kind));
    assert.equal(fuelSystem(kind).litres,capacity(kind));
    assert.equal(f.step(car,off,.05,false)?.take,undefined);
  }
});

test("resuming at one nozzle preserves the sale and leaves the opposite face ready for the next customer",()=>{
  const readings:{pump:number;side:number;litres:number;flow:boolean}[]=[];
  const f=fuelSystem("sierra",(pump,side,litres,flow)=>readings.push({pump,side,litres,flow}));
  f.step(car,off,0,false)!.take!();
  assert.deepEqual(readings.at(-1),{pump:0,side:1,litres:0,flow:true});
  const first=f.step(car,off,2,false)!;
  assert.equal(first.detail,"Stop · 1.1 L · $1.11");
  first.take!();
  const paused=readings.at(-1)!;
  assert.equal(paused.flow,false);
  const resume=f.step(car,off,3,false)!;
  assert.equal(readings.at(-1),paused);
  resume.take!();
  assert.equal(readings.at(-1)?.litres,paused.litres);
  const second=f.step(car,off,2,false)!;
  assert.equal(second.detail,"Stop · 2.3 L · $2.21");
  f.step(car,off,.2,true);
  assert.equal(readings.at(-1)?.flow,false);
  assert.ok(Math.abs(readings.at(-1)!.litres-.6*gallon)<1e-8);
  f.step({...car,z:pumps[0].z-2.85},off,0,false)!.take!();
  assert.deepEqual(readings.at(-1),{pump:0,side:-1,litres:0,flow:true});
});

test("fuel use follows shaft load, ignition and closed-throttle overrun",()=>{
  const cruise={...idle,engineRpm:2400,vehicleSpeed:20,throttle:23,inputTorque:78};
  assert.equal(fuelRate("sierra",off),0);
  assert.ok(fuelRate("sierra",idle)>fuelRate("integra",idle));
  assert.ok(fuelRate("integra",cruise)>fuelRate("integra",idle));
  assert.equal(fuelRate("integra",{...cruise,throttle:0}),0);
  assert.equal(fuelRate("integra",{...cruise,firing:false}),0);
  assert.ok(fuelRate("integra",{...cruise,throttle:0,inputTorque:0,firing:true})>0);
  const f=fuelSystem("integra");
  const help=f.step(forecourt,{...idle,inputTorque:180},50000,false);
  assert.equal(f.litres,0);
  help!.take!();
  assert.equal(f.litres,5);
});
