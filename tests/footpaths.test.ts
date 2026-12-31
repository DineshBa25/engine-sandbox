import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { districts } from "../src/city/districts";
import { scenery } from "../src/city/scenery";
import { streetNetwork } from "../src/city/streets";
import { market } from "../src/city/market";
import { taxiStands } from "../src/city/taxi/stands";
import { sidewalkRoutes, personAt, walkers } from "../src/city/footpaths";
import { dogPosition, type Resident } from "../src/city/people";
import { home } from "../src/city/plan";
import { driverBody } from "../src/city/fleet/footprint";
import { pavilion,pavilionDepth,stationBlock } from "../src/city/fuel";
import { greenTaps } from "../src/city/park/marketWalks";
import { garden } from "../src/city/architecture/marketGarden";
import { atPavilion } from "../src/city/park/pavilion";
import { fillingStation } from "../src/city/fillingStation";

test("sidewalk circuits and their dog leads clear the curb, street lamps and building footprints",()=>{
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  streetNetwork(city);
  districts(city);
  market(city);
  taxiStands(city);
  const seen=new Set<number>();
  for(const route of sidewalkRoutes()) {
    for (const p of route.people) {
      assert.ok(!seen.has(p.id));
      seen.add(p.id);
    }
    const b=route.block;
    for(let d=0;d<route.loop;d+=.65) {
      const t=d/route.speed;
      const a=personAt(route,0,t);
      for (const p of a.dog ? [a,dogPosition(a,t)]:[a]) {
        assert.ok(b.length/2-Math.abs(p.x-b.x)>.23 && b.width/2-Math.abs(p.z-b.z)>.23);
        assert.ok(!city.solids.blocked(p.x,p.z,0,.26));
      }
    }
  }
});

test("a visitor leaves Airport Road, shelters by the compass and walks back to the sidewalk",()=>{
  const path=sidewalkRoutes().find(p=>p.inner && p.block===stationBlock)!;
  const i=path.people.findIndex(p=>!p.dog && p.id%4===0);
  const origin=-path.people[i].distance/path.speed;
  const at=(s:number)=>personAt(path,i,origin+s);
  const curb=stationBlock.z+path.width/2;
  let previous=at(0),entry=false,exit=false,rest=0;
  for(let j=1;j<=Math.ceil(20*path.loop/path.speed);j++){
    const p=at(j/20);
    const dist=Math.hypot(p.x-previous.x,p.z-previous.z);
    assert.ok(dist<path.speed/20+.00001);
    assert.equal(p.coffee,true);
    if(Math.abs(p.z-curb)<.1 && p.x>pavilion.x+30)entry=true;
    if(!p.walking){
      assert.ok(entry && p.sheltered && pavilionDepth(p.x,p.z)>1);
      assert.equal(atPavilion(p),undefined);
      if(!previous.walking)assert.ok(dist<1e-6 && Math.abs(p.stridePhase!-previous.stridePhase!)<1e-6);
      rest+=.05;
    }
    for(const tap of greenTaps)assert.ok(Math.hypot(p.x-tap.x,p.z-tap.z)>2.6);
    if(rest && Math.abs(p.z-curb)<.1 && p.x<pavilion.x-30 && !p.sheltered && p.walking)exit=true;
    previous=p;
  }
  assert.ok(rest>4 && rest<6 && exit);
});

test("dog walkers leave both drinking bays open from the path centreline",()=>{
  const path=sidewalkRoutes().find(p=>p.visit)!;
  let passes=0;
  for(let i=0;i<path.people.length;i++){
    if(!path.people[i].dog)continue;
    for(let t=0;t<path.loop/path.speed;t+=.1){
      const lead=personAt(path,i,t);
      for(const tap of greenTaps){
        // One bay is on the street leg, the other beyond the turn.
        // Sweep the whole approach from the path centre to each basin.
        for(const p of [lead,dogPosition(lead,t)]){
          const along=(p.x-pavilion.x)*tap.side;
          const dx=Math.max(0,garden.offset-along,along-Math.abs(tap.x-pavilion.x));
          const dz=Math.max(0,Math.abs(p.z-tap.z)-1.06);
          assert.ok(Math.hypot(dx,dz)>.81);
          if(dx<1.5 && dz===0)passes++;
        }
      }
    }
  }
  assert.ok(passes>0);
});

test("dog walkers ease around corners and wait for a greeting without jumping ahead",()=>{
  const route=sidewalkRoutes().find(p=>p.inner && p.people.length>5)!;
  let prev=personAt(route,0,0);
  for(let t=.05;t<=route.loop/route.speed;t+=.05) {
    const now=personAt(route,0,t);
    const a=dogPosition(prev,t-.05),b=dogPosition(now,t);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.14);
    prev=now;
  }
  let person:Resident=personAt(route,0,0);
  const start={...person};
  const advance=(t:number,greeting?:number)=>{
    walkers([route],t,route.block,home.truck,false,greeting,p=>{if (p.id===start.id) person=p;});
  };
  advance(0);
  for (let i=1;i<=60;i++) advance(i/20,start.id);
  assert.ok(!person.walking);
  assert.ok(Math.hypot(person.x-start.x,person.z-start.z)<.0001);
  advance(3.05);
  assert.ok(person.walking);
  assert.ok(Math.hypot(person.x-start.x,person.z-start.z)<.1);
});

test("a car pulling up while a walker is crossing lets them finish without jumping",()=>{
  const route=sidewalkRoutes().find(p=>!p.inner && !p.running)!;
  const first=personAt(route,0,0);
  const shift=(ahead:number)=>({
    x:first.x+ahead*Math.cos(first.facing)-2.85*Math.sin(first.facing),
    z:first.z+ahead*Math.sin(first.facing)+2.85*Math.cos(first.facing),
  });
  let person=first;
  const step=(time:number,ahead:number)=>walkers([route],time,first,shift(ahead),false,undefined,
    p=>{if(p.id===first.id)person=p;});
  step(0,.9);
  step(.05,.9);
  assert.equal(person.walking,false);
  step(.1,-.25);
  assert.equal(person.walking,true);
  const d=Math.hypot(first.x-person.x,first.z-person.z);
  assert.ok(d>.04 && d<.08);
  for(let i=3;i<51;i++)step(i*.05,-.25);
  assert.ok(Math.hypot(first.x-person.x,first.z-person.z)>2);
});

test("pedestrians can pass a waiting truck's nose but yield to the bed protruding into their path",()=>{
  function step(behind:boolean) {
    const route=sidewalkRoutes().find(p=>!p.inner && !p.running)!;
    const first=personAt(route,0,0);
    const c=Math.cos(first.facing),s=Math.sin(first.facing);
    const driver=driverBody({x:first.x+.8*c-2.85*s,z:first.z+.8*s+2.85*c,
      heading:first.facing+(behind ? -1:1)*Math.PI/2},"sierra");
    let person=first;
    for(const t of [0,.05])walkers([route],t,first,driver,false,undefined,p=>{if(p.id===first.id)person=p;});
    return person.walking;
  }
  assert.equal(step(false),true);
  assert.equal(step(true),false);
});

test("runners use the paved apron around a yielding Sierra at Alder Fuel without cutting through its bumper",()=>{
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  fillingStation(city,stationBlock);
  // Position recorded when braking for the near sidewalk on Library Street.
  const truck=driverBody({x:-1007.804227,z:-298.37262,heading:5.5148525},"sierra");
  const {c,s,front,radius}=truck.footprint!;
  const nose={x:truck.x+front*c,z:truck.z+front*s};
  const routes=sidewalkRoutes().filter(r=>r.block===stationBlock);
  const passage={city,nearby:[] as Resident[]};
  const crossed=new Set<number>(),previous=new Map<number,Resident>();
  for(let frame=0;frame<=480;frame++){
    const near:Resident[]=[];
    walkers(routes,frame/10,truck,truck,false,undefined,p=>{
      if(Math.hypot(p.x-truck.x,p.z-truck.z)>8)return;
      near.push(p);
      if(!p.running)return;
      const last=previous.get(p.id);
      if(last)assert.ok(Math.hypot(last.x-p.x,last.z-p.z)<.28);
      previous.set(p.id,p);
      assert.ok(Math.hypot(p.x-nose.x,p.z-nose.z)>=radius+.4);
      assert.ok((city.pavingTops.height(p.x,p.z)??0)>0);
      if(last && last.z>=nose.z && p.z<nose.z)crossed.add(p.id);
    },passage);
    passage.nearby=near;
  }
  assert.ok(crossed.size>=3);
});

test("walkers yield to a person on the footpath then resume at walking pace",()=>{
  const route=sidewalkRoutes().find(p=>!p.inner && !p.running)!;
  let person=personAt(route,0,0);
  const eye=personAt(route,0,2),id=person.id;
  const advance=(time:number,walking:boolean)=>{
    walkers([route],time,eye,home.truck,walking,undefined,p=>{if(p.id===id) person=p;});
  };
  for(let i=0;i<=80;i++) advance(i/20,true);
  assert.equal(person.walking,false);
  assert.ok(Math.hypot(person.x-eye.x,person.z-eye.z)>.80);
  const last=person;
  advance(4.05,false);
  assert.equal(person.walking,true);
  assert.ok(Math.hypot(person.x-last.x,person.z-last.z)<.1);
});
