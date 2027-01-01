import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { scenery } from "../src/city/scenery";
import { districts } from "../src/city/districts";
import { market } from "../src/city/market";
import { streetNetwork } from "../src/city/streets";
import { viaduct } from "../src/city/rail/viaduct";
import { taxiStands } from "../src/city/taxi/stands";
import { shelters } from "../src/city/bus/shelters";
import { waterfront } from "../src/city/waterfront";
import { airport } from "../src/city/aviation/apron";
import { estates } from "../src/city/highlands/heights";
import {glasshouse} from "../src/city/highlands/glasshouse";
import {accessible} from "../src/city/highlands/route";
import {walkingSurface} from "../src/city/highlands/floors";
import {avenues,halfRoad,walkableShore,type Pose} from "../src/city/plan";
import {streetSession} from "../src/city/walk";
import {railCamera} from "../src/city/rail/camera";
import {stops,line} from "../src/city/rail/line";
import {local,type Address} from "../src/city/inside/addresses";
import {layout,landingPoint,radius} from "../src/city/inside/layout";
import {advance,landmarks,choices,cabins,pierHeight} from "../src/city/inside/paths";
import {fieldRise,homesteads} from "../src/city/aviation/farmGround";
import {roseSeat} from "../src/city/aviation/roseWalk";
import {interiors} from "../src/city/inside/render";
import {explore,shortcut,moveInRoom} from "../src/city/inside/visit";
import {slide,panelOffset,homeAction,windowAction} from "../src/city/inside/residence";
import {garageAction} from "../src/city/architecture/homeAccess";
import {garageFloor} from "../src/city/architecture/garage";
import {curbHeight,lawnHeight} from "../src/city/paving";
import {chassisFor} from "../src/components/powertrain/dynamics";
import {terrainRide} from "../src/components/powertrain/terrainRide";
import {integraLayout,vehicleLayout,unitsPerMetre} from "../src/components/powertrain/layout";
import {roomBays,bays} from "../src/city/architecture/homeBays";
import type {createCity} from "../src/city/world";

const brush:any=new Proxy(()=>brush,{get:(_,key)=>key==="width" ? 8:brush});
Object.assign(globalThis,{window:{addEventListener(){},removeEventListener(){}},Path2D:class{},document:{createElement:()=>({getContext:()=>brush})}});
const city=scenery(new T.Group());
const shells=new Map<string,number>();
const key=(x:number,z:number)=>x+":"+z;
const part=city.part;
city.part=(...args)=>{
  const [kind,,x,,z]=args;
  if(kind==="home" || kind==="wall"){
    const k=key(x,z);
    const n=kind==="wall" ? Math.max(1,Math.round(args[6]/3.65)):1;
    shells.set(k,(shells.get(k)??0)+n);
  }
  part(...args);
};
streetNetwork(city);
const labels=districts(city);
viaduct(city);taxiStands(city);shelters(city);market(city);
waterfront(city);airport(city);glasshouse(city);estates(city);
const {all,near}=city.addresses;
const blocked=(p:Pose)=>city.solids.blocked(p.x,p.z,p.height,radius);

test("every rendered residential and commercial shell, including setbacks, has a unique searchable entrance",()=>{
  const byLocation=new Map(all.map(a=>[key(a.x,a.z),a]));
  for(const [k,count] of shells){
    const a=byLocation.get(k);
    assert.ok(a,k);
    assert.ok(a.levels.filter(f=>!f.roof).length>=count,a.name+" "+a.number);
  }
  assert.ok(shells.size>2000);
  assert.equal(new Set(all.map(a=>a.number)).size,all.length);
  assert.equal(new Set(all.map(a=>a.seed)).size,all.length);
  const count=(use:string)=>all.filter(a=>a.levels[0].use===use).length;
  assert.ok(count("house")>1300);
  assert.equal(count("house"),count("garage"));
  assert.ok(count("shed")>490);
  assert.deepEqual(["villa","cabin","booth","hangar","terminal","warehouse"].map(count),[6,11,7,6,1,3]);
  for(const t of [...all,...landmarks]){
    const p=t.entry;
    assert.ok(!blocked(p) && walkableShore(p.x,p.z,radius),t.name);
    if(!("levels" in t))continue;
    assert.ok(near(p)?.address===t,t.name);
    if(t.levels[0].use==="cabin")continue;
    assert.ok(accessible(p.x,p.z),t.name);
    assert.ok(Math.abs(walkingSurface(p.x,p.z,p.height)-p.height)<.39,t.name);
  }
  assert.equal(choices(all[0],all,"").length,all.length+landmarks.length);
});

test("the Rose Walk directory stop faces the path to the bench and keeps Orchard Farm separate",()=>{
  const [orchard,ridge]=homesteads;
  const [garden]=choices(orchard,all," rose walk ");
  const p={...garden.entry},forward=new Set(["w"]);
  assert.equal(choices(orchard,all,"alder ridge farm")[0],garden);
  assert.equal(choices(orchard,all,"orchard farm")[0].entry.x,orchard.x);
  assert.equal(p.height,ridge.level);
  assert.ok(!blocked(p) && !roseSeat(ridge,p));
  for(let step=0;step<34;step++){
    advance(p,forward,.1,fieldRise);
    assert.ok(!blocked(p));
  }
  assert.equal(roseSeat(ridge,p)?.action,"Sit in garden");
});

function reachesSidewalk(a:Address){
  const side=Math.sign(Math.cos(a.yaw)),p=a.entry;
  const depth=Math.min(...avenues.map(z=>(z-p.z)*side).filter(v=>v>0))-9.55;
  // Follow the entry walk first. Detour around parked cars, street trees
  // and the main house when verifying paths from the backyard sheds.
  const stack=[[0,0]],seen=new Set<number>();
  while(stack.length){
    const [u,v]=stack.pop()!;
    const k=(u+48)*512+v;
    if(Math.abs(u)>46 || v< -10 || seen.has(k))continue;
    seen.add(k);
    const x=p.x+u*.4,z=p.z+side*v*.4;
    if(city.solids.blocked(x,z,0,radius)||!walkableShore(x,z,radius))continue;
    if(v*.4>=depth)return true;
    stack.push([u,v-1],[u+1,v],[u-1,v],[u,v+1]);
  }
  return false;
}
test("street doors, garages and back garden studios connect to the pavement on foot",()=>{
  const far={...all[0].entry,height:10};
  const homes=all.filter(a=>a.levels[0].use==="house");
  assert.ok(homes.length>1500);
  for(const a of homes){
    const p={...a.entry,x:a.gate!.x,z:a.gate!.z};
    const gate=city.homes.gateAction(p);
    assert.equal(gate?.title,"Open garden gate",a.number);
    assert.ok(blocked(p));
    gate!.use();
  }
  city.homes.step(.6,far,"sierra");
  for(const a of homes)assert.ok(!blocked({...a.entry,x:a.gate!.x,z:a.gate!.z}),a.number);
  const failures=all.filter(a=>(shells.has(key(a.x,a.z)) || ["shed","garage"].includes(a.levels[0].use)) &&
    a.levels[0].use!=="warehouse" && !reachesSidewalk(a));
  assert.deepEqual(failures.map(a=>a.number+" "+a.name),[]);
  for(const a of homes)a.gate!.set(false);
  city.homes.step(.6,far,"sierra");
});

test("both driveway orientations carry each axle from road to curb to garage floor",()=>{
  const pavement=city.pavingTops.height;
  for(const side of [-1,1]){
    const garage=all.find(a=>a.entrance?.garage && a.entrance.side===side)!;
    const {x,z}=garage.entrance!;
    const edge=Math.min(...avenues.map(v=>(v-z)*side).filter(v=>v>0))-halfRoad;
    assert.equal(pavement(x,z+side*6),lawnHeight);
    assert.equal(pavement(x,z-side*3),garageFloor);
    assert.ok(Math.abs(pavement(x,z+side*(edge-.01))!-curbHeight)<1e-6);
    const lip=pavement(x,z+side*(edge+.11),.35)!;
    assert.ok(lip>0 && lip<curbHeight);
    for(const model of ["sierra","integra"] as const){
      const spec=model==="sierra" ? vehicleLayout:integraLayout;
      const sample=terrainRide(spec,chassisFor(model),pavement);
      for(let v=edge+4;v>=-4;v-=.06){
        const ride=sample(x,z+side*v,-side*Math.PI/2,.025);
        for(const [u,lift] of [[spec.frontAxleX,ride.lifts.fl],[spec.rearAxleX,ride.lifts.rl]]){
          const dx=u/unitsPerMetre;
          const contact=z+side*(v+dx*Math.cos(ride.pitch)-lift*Math.sin(ride.pitch));
          const actual=ride.height+dx*Math.sin(ride.pitch)+lift*Math.cos(ride.pitch);
          const expected=Math.max(0,pavement(x,contact,spec.rollingRadius/unitsPerMetre)??0);
          assert.ok(Math.abs(actual-expected)<.001,model+" at "+v+" m");
        }
      }
    }
  }
});

test("the leading tread shoulders meet the curb on diagonal driveway approaches",()=>{
  const {x,z}=all.find(a=>a.entrance?.garage && a.entrance.side===1)!.entrance!;
  const curb=Math.min(...avenues.filter(v=>v>z))-halfRoad;
  const yaw=-Math.PI/4;
  const {frontAxleX,wheelCenterZ,rollingRadius}=vehicleLayout;
  const radius=rollingRadius/unitsPerMetre;
  const sample=terrainRide(vehicleLayout,chassisFor("sierra"),city.pavingTops.height);
  const offset=(frontAxleX-wheelCenterZ)*Math.SQRT1_2/unitsPerMetre;
  const dz=(frontAxleX+wheelCenterZ)*Math.SQRT1_2/unitsPerMetre;
  // The hub centre is still over the street; the inboard shoulder isn't.
  const ride=sample(x-offset,curb+.069-dz,yaw,0,true);
  const rotated=new T.Vector3(frontAxleX/unitsPerMetre,ride.lifts.fl,wheelCenterZ/unitsPerMetre)
    .applyEuler(new T.Euler(ride.bank,0,ride.pitch,"ZXY"));
  assert.ok(ride.height+rotated.y>=curbHeight-.001 && radius*.24*Math.SQRT1_2>.069);
});

test("residential bays have a working shutter, a clear drive-in lane and a safety beam",()=>{
  let count=0;
  for(const a of all){
    const e=a.entrance;
    if(!e?.garage)continue;
    const at=(v:number)=>({...a.entry,x:e.x,z:e.z+v*e.side,height:lawnHeight});
    for(const track of [-.97,.97]){
      assert.equal(city.pavingTops.height(e.x+track,at(4).z),lawnHeight,a.number);
      assert.equal(city.pavingTops.height(e.x+track,at(-3).z),garageFloor,a.number);
    }
    const outside=at(8),inside=at(-4.29);
    assert.equal(city.homes.nearby(outside),a);
    assert.ok(blocked(at(0)));
    // End just beyond the jamb. A car parked on the drive can intercept
    // the same ray less than two metres beyond the open door.
    const through=(h:number)=>city.solids.beamReach(e.x,h,inside.z,e.x,h,at(.5).z);
    assert.ok(through(.5)<1 && through(1.55)<1,a.number);
    garageAction(a,outside,"sierra").use();
    city.homes.step(.5,outside,"sierra");
    assert.ok(e.travel>0 && e.travel<1 && blocked(at(0)));
    assert.equal(through(.5),1,a.number);
    assert.ok(through(1.55)<1,a.number);
    city.homes.step(2,outside,"sierra");
    assert.equal(through(1.55),1,a.number);
    for(let v=.25;v>=-5.5;v-=.25)assert.ok(!city.solids.blocked(e.x,at(v).z,garageFloor,1.2),a.number);
    assert.ok(blocked(at(-7.12)));
    assert.ok(garageAction(a,at(-3),"sierra").blocked);
    assert.ok(garageAction(a,inside,"sierra",at(.23)).blocked);
    garageAction(a,inside,"sierra").use();
    city.homes.step(.25,inside,"sierra");
    assert.ok(e.travel<1);
    city.homes.step(.5,inside,"sierra",at(0));
    assert.equal(e.travel,1);
    garageAction(a,inside,"sierra").use();
    city.homes.step(2,inside,"sierra");
    assert.ok(blocked(at(0)));
    assert.ok(through(.5)<1,a.number);
    count++;
  }
  assert.ok(count>1300);
});

// Check continuity, not just the two endpoints. A clear door can still
// open onto a dead end between the bed and the wardrobe.
function reachable(plan:ReturnType<typeof layout>){
  const step=.18,n=Math.ceil(plan.w/step),m=Math.ceil(plan.d/step),stride=2*n+1;
  const queue=[n+stride*(m+Math.round(plan.spawn.z/step))];
  const seen=new Uint8Array((2*m+1)*stride);
  for(let i=0;i<queue.length;i++){
    const k=queue[i];
    if(seen[k])continue;
    const x=(k%stride-n)*step,z=(Math.floor(k/stride)-m)*step;
    seen[k]=plan.clear(x,z) ? 1:2;
    if(seen[k]===1)queue.push(k+1,k-1,k+stride,k-stride);
  }
  return (x:number,z:number)=>seen[n+Math.round(x/step)+stride*(m+Math.round(z/step))]===1;
}

test("the patio addresses the right side of every floor plan, reachable from the street and inside",()=>{
  let n=0;
  const checked=new Set<string>();
  for(const a of all){
    if(a.levels[0].use!=="house")continue;
    const garden=a.doors[1];
    assert.ok(a.patio && near(garden)?.address===a && !blocked(garden),a.number);
    const plan=layout(a,0),state=plan.controls!;
    for(const door of state.panels)door.open=true;
    slide(state,1);
    const x=-4*a.patio.side,z=.515-plan.d;
    assert.ok(plan.clear(x,z),a.number);
    const shape=JSON.stringify([x,plan.blocks.map(b=>[b.x,b.z,b.w,b.d])]);
    if(!checked.has(shape)){
      checked.add(shape);
      const reaches=reachable(plan);
      assert.ok(reaches(x,z),a.number+" / garden");
      for(const p of state.panels)assert.ok(reaches(p.x,p.z-.5),a.number+" / "+p.name);
    }
    assert.equal(homeAction(a,plan,{x,z})?.title,"Open patio door",a.number);
    for(const door of state.panels)door.open=false;
    slide(state,1);
    n++;
  }
  assert.ok(n>1500);
});

test("each kitchen has a usable range and independent controls across visits",()=>{
  for(const a of all){
    if(!a.patio)continue;
    const l=layout(a,0),k=l.bays.find(b=>b.kind==="kitchen")!;
    const q={x:k.x-k.turn*(k.w/2+.51),z:k.z};
    assert.ok(l.clear(q.x,q.z),a.number);
    const on=homeAction(a,l,q);
    assert.equal(on?.title,"Turn cooktop on",a.number);
    on!.use();
    const off=homeAction(a,layout(a,0),q);
    assert.equal(off?.title,"Turn cooktop off",a.number);
    off!.use();
    assert.equal(l.controls!.cooktops.size,0);
  }
});

test("interior doors in suites and public spaces have clear thresholds on both sides",()=>{
  let n=0;
  for(const a of all)for(const [i,f] of a.levels.entries()){
    if(f.landing || f.roof || f.use==="house")continue;
    const l=layout(a,i),s=l.controls!;
    for(const door of s.panels)door.open=true;
    slide(s,1);
    for(const door of s.panels){
      for(const d of [-.42,0,.58]){
        const x=door.x-(door.alongZ ? d:0),z=door.z+(door.alongZ ? 0:d);
        assert.ok(l.clear(x,z),[a.number,i,door.name,x,z].join(" / "));
      }
      door.open=false;
      n++;
    }
    slide(s,1);
  }
  assert.ok(n>10000);
});

test("street gates, the rear door and window controls animate with the live walker",()=>{
  const s=streetSession(),camera=new T.PerspectiveCamera(),group=new T.Group();
  const rooms=interiors(group);
  const world={homes:city.homes,rooms,addresses:city.addresses,ding(){}} as ReturnType<typeof createCity>;
  const driver={...all[0].entry,height:20};
  const step=(n=1)=>{
    for(let i=0;i<n;i++){
      city.homes.step(.1,driver,"bronco",s.pose);
      explore(s,world,camera,.1);
    }
  };
  const key=(code:string)=>shortcut(s,{code} as KeyboardEvent);
  for(const side of [-1,1]){
    const a=all.find(a=>a.patio?.side===side)!;
    const g={...a.entry,x:a.gate!.x,z:a.gate!.z};
    s.pose={...g,z:g.z+side};
    step();
    assert.equal(s.explore.interaction?.title,"Open garden gate");
    assert.ok(blocked(g));
    key("KeyE");step(6);
    assert.ok(!blocked(g));
    s.pose={...g};
    step();
    assert.ok(s.explore.interaction?.blocked);
    s.pose={...a.doors[1]};
    step();
    key("KeyO");step(6);
    assert.equal(a.patio!.travel,1);
    s.pose.z=a.patio!.z+side*.4;
    s.keys.add("w");step();s.keys.clear();
    const plan=s.explore.room!.plan;
    assert.equal(plan.floor,a.levels[0]);
    const sash=plan.controls!.windows.find(w=>w.z===plan.d)!;
    const q={x:sash.x,z:sash.z-.65};
    assert.equal(windowAction(plan,q)?.title,"Open window");
    Object.assign(s.pose,landingPoint(a,plan.floor,q));step(7);
    key("KeyV");step(6);
    assert.equal(sash.travel,1);
    assert.equal(s.explore.window?.title,"Close window");
    Object.assign(s.pose,landingPoint(a,plan.floor,{x:-side*4,z:-plan.d+.52}));step();
    key("KeyE");step(6);
    s.keys.add("w");step(2);s.keys.clear();
    assert.ok(!s.explore.room);
    assert.equal(s.pose.z,a.doors[1].z);
  }
});

test("each sliding door opens a walkable passage, reopens on obstruction and remembers its state",()=>{
  const styles=new Set<number>();
  for(const a of all){
    if(a.levels[0].use!=="house")continue;
    for(const [i,floor] of a.levels.entries()){
      if(floor.attic)continue;
      const plan=layout(a,i),state=plan.controls!;
      for(const p of state.panels){
        const q={x:p.x,z:p.z+panelOffset};
        assert.ok(!plan.clear(q.x,q.z));
        homeAction(a,plan,{...q,z:q.z+.51})!.use();
        slide(state,1);
        for(let step=-6;step<=6;step++)
          assert.ok(plan.clear(q.x,q.z+step*.1),a.number+" / "+p.name);
        assert.ok(layout(a,i).clear(q.x,q.z));
        p.open=false;
        slide(state,1,q);
        assert.ok(p.open && plan.clear(q.x,q.z));
        p.open=false;
        slide(state,1);
        styles.add(a.style!);
      }
    }
  }
  assert.equal(styles.size,5);
});

test("every level has space to arrive, walk and turn; native lifts stay accessible",()=>{
  let total=0;
  for(const a of all)for(const [i,f] of a.levels.entries()){
    const id=a.number+" / "+f.title;
    total++;
    if(f.landing){
      const p=f.landing;
      if(p.height>0)labels(p.x,p.z,p.height,3);
      assert.ok(!blocked(p),id);
      assert.ok(near(p)?.address===a,id);
      continue;
    }
    const l=layout(a,i),p=landingPoint(a,f,l.spawn);
    if(f.use==="house" && !l.stair)
      assert.ok(l.bays.some(b=>b.kind==="bed"),id+" needs a bedroom on the main floor");
    if(f.attic)assert.ok(l.clear(0,0) && l.bays.some(b=>b.kind==="desk" || b.kind==="art" || b.kind==="map"),id);
    if(f.title==="Music salon")assert.ok(l.bays.some(b=>b.kind==="piano"),id);
    assert.ok(f.roof || f.height>=2.4,id);
    assert.ok(l.clear(l.spawn.x,l.spawn.z),id);
    assert.ok(!l.clear(l.w,0)&&!l.clear(-l.w,0),id);
    const q=local(a,f,p);
    assert.ok(Math.hypot(q.x-l.spawn.x,q.z-l.spawn.z)<1e-6,id);
    assert.ok([1,-1].some(s=>l.clear(q.x,q.z-.44)||l.clear(q.x+s*.44,q.z)),id);
    for(const b of l.bays){
      assert.ok(b.w>0 && b.d>0 && !l.clear(b.x,b.z),id);
      assert.ok(Math.abs(b.x)+b.w/2<=l.w+.001 && Math.abs(b.z)+b.d/2<=l.d+.001,id);
    }
  }
  assert.ok(total>10000);
});

test("all lakeside cottages have a continuous walk from the boat to their own door",()=>{
  assert.equal(choices(all[0],all,"",true).length,cabins.length);
  for(const c of cabins){
    const a=all.find(a=>a.x===c.x && a.z===c.z)!;
    const p={...a.entry,x:c.tip-.34,height:9.448};
    const keys=new Set(["w","shift"]);
    for(let i=0;i<125 && p.x<a.entry.x;i++)advance(p,keys,.1,(x,z)=>pierHeight(c,x,z));
    assert.ok(near(p)?.address===a,a.name);
    assert.equal(p.height,c.y);
    assert.equal(pierHeight(c,c.tip-1,c.z),undefined);
  }
});

test("stairs connect both storeys behind clear front windows on both sides of the street",()=>{
  let flights=0;
  const forward=new Set(["w","shift"]),back=new Set(["s","shift"]);
  for(const a of all){
    if(a.levels[1]?.use!=="house")continue;
    const plan=layout(a,0),s=plan.stair!;
    const room={plan,address:a,index:0,exit:a.entry};
    assert.deepEqual(roomBays(0,false,a.yaw),[-bays.pitch,bays.pitch]);
    assert.deepEqual(roomBays(0,true,a.yaw),[-bays.pitch,0,bays.pitch]);
    assert.equal(roomBays(s.sign>0 ? 1:3,false,a.yaw).length,2);
    const p=landingPoint(a,plan.floor,{x:s.x,z:plan.spawn.z});
    for(let u=0;u<5.45;u+=.08)assert.ok(plan.clear(s.sign*u,plan.spawn.z),a.number);
    for(let i=0;i<11;i++)moveInRoom(p,room,forward,.1);
    assert.equal(room.index,1);
    assert.equal(p.height,s.high);
    for(let u=0;u<5.45;u+=.08)assert.ok(room.plan.clear(s.sign*u,.59),a.number);
    for(let i=0;i<11;i++)moveInRoom(p,room,back,.1);
    assert.equal(room.index,0);
    assert.equal(p.height,s.low);
    flights++;
  }
  assert.ok(flights>700);
});

test("changing buildings disposes old textures and meshes and keeps one active interior",()=>{
  const world=new T.Group(),rooms=interiors(world),uses=new Set<string>();
  for(const a of all)for(const [i,f] of a.levels.entries()){
    const type=f.roof ? "roof":f.use;
    if(f.landing || uses.has(type))continue;
    uses.add(type);
    rooms.show(a,layout(a,i));
    assert.equal(rooms.indoor,!f.roof);
    assert.equal(world.children.length,1);
    const root=world.children[0];
    assert.ok(root.children.length<16,type);
    assert.ok(new T.Box3().setFromObject(root).getSize(new T.Vector3()).y>1,type);
    const pending=new Set<T.Material|T.BufferGeometry|T.Texture>();
    root.traverse(o=>{
      if(o instanceof T.Mesh)for(const r of [o.material,o.geometry,o.material.map,o.material.lightMap]){
        if(!r || pending.has(r))continue;
        pending.add(r);r.addEventListener("dispose",()=>pending.delete(r));
      }
    });
    rooms.clear();
    assert.equal(pending.size,0);
    assert.equal(world.children.length,0);
  }
  assert.ok(uses.size>20);
});

test("Harbor Drive and Crown Avenue rooms have independent sliding street doors, lamps and working lifts",()=>{
  const fronts=all.filter(a=>a.levels[0].frontage);
  assert.deepEqual(fronts.map(a=>a.name).sort(),["Bay Produce","Larch Court","Lemon Grove","Maple Place"]);
  let pier=0,crown=0;
  for(const a of fronts){
    const s=streetSession(),v=s.explore,camera=new T.PerspectiveCamera(),group=new T.Group();
    const rooms=interiors(group),e=a.entrance!;
    const world={rooms,homes:city.homes,addresses:city.addresses,ding(){}} as ReturnType<typeof createCity>;
    const driver={...a.entry,x:a.x+18};
    const display=city.world.getObjectByName(a.name+" window bays")!;
    const market=a.levels[0].use==="produce";
    const glass=city.world.getObjectByName("Street entrance glazing") as T.InstancedMesh;
    const left=market ? 2*crown:4*pier+2;
    if(market)crown++;else pier++;
    const slide=new T.Matrix4();
    const step=(n=1)=>{
      for(let i=0;i<n;i++){
        city.homes.step(.1,driver,"sierra",s.pose);
        explore(s,world,camera,.1);
        labels(a.x,e.z);
      }
    };
    const key=(code:string)=>shortcut(s,{code} as KeyboardEvent);
    s.pose={...a.entry};
    for(const side of [-.55,0,.55]){
      let height=curbHeight;
      for(let i=0;i<60;i++){
        const x=a.x+side,z=e.z-6.4+i*.1;
        const next=city.pavingTops.height(x,z)!;
        assert.ok(next>=height && next-height<=.005);
        assert.ok(!city.solids.blocked(x,z,next,.39));
        height=next;
      }
      assert.ok(Math.abs(a.levels[0].y-height)<.007);
    }
    s.pose.x+=6;
    step();
    assert.ok(display.visible && !v.preview);
    s.pose.x-=6;
    step();
    assert.ok(!display.visible && v.preview===a && !rooms.indoor && !e.open);
    const furnished=group.children[0];
    assert.ok(furnished);
    assert.equal(glass.count,market ? 4:8);
    glass.getMatrixAt(left,slide);
    assert.ok(Math.abs(slide.elements[12]-a.x+.49)<.001);
    key("KeyO");step(6);
    assert.ok(!display.visible && v.preview===a && !rooms.indoor);
    assert.equal(group.children[0],furnished);
    glass.getMatrixAt(left,slide);
    assert.ok(slide.elements[12]-a.x< -1.48);
    s.pose.z=e.z-.45;
    s.keys.add("w");step();
    assert.ok(v.room?.address===a && v.interaction?.blocked && rooms.indoor);
    assert.equal(group.children[0],furnished);
    assert.ok(Math.abs(s.pose.z-e.z+.215)<.001);
    step(10);
    s.keys.clear();
    const l=v.room!.plan;
    assert.ok(l.clear(0,local(a,l.floor,s.pose).z));
    const q={x:l.floor.frontage!.liftX,z:l.d-.63};
    for(let x=q.x;x<=0;x+=.1)assert.ok(l.clear(x,q.z),a.name);
    Object.assign(s.pose,landingPoint(a,l.floor,q));step();
    assert.equal(v.interaction?.title,"Open lift doors");
    key("KeyE");step(6);
    assert.equal(v.interaction?.title,"Choose floor");
    key("KeyE");
    assert.equal(v.menu,"floors");
    v.request={floor:1};step(6);
    assert.equal(s.pose.height,a.levels[1].y);
    assert.ok(display.visible && !e.open);
    v.request={floor:0};step(6);
    assert.equal(v.interaction?.title,"Open front door");
    const afterLift=group.children[0];
    key("KeyL");key("KeyE");step(6);
    if(market){
      const signs=afterLift.getObjectByName("Interior / market signs") as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
      const doors=l.controls!.panels;
      const boards=l.bays.filter(b=>b.z>doors[0].z && (b.kind==="market" || b.kind==="counter"));
      // Each board faces both directions. The door plates and back-wall
      // artwork share its texture and dim with the room.
      assert.equal(signs.geometry.getAttribute("position").count,(doors.length+2*boards.length+1)*6);
      assert.ok(signs.material.color.r<.5);
    }
    s.keys.add("s");step(18);
    s.keys.clear();step(6);
    assert.ok(!v.menu && !v.room && !e.open && !rooms.indoor && v.preview===a);
    assert.equal(group.children[0],afterLift);
    assert.ok(s.pose.z<e.z-.47 && s.pose.z>e.z-.85);
    s.pose.x+=6;
    step();
    assert.ok(display.visible && !v.preview && !group.children.length);
    assert.equal(display.userData.dimmer.value,.12);
    l.controls!.lit=true;
  }
});

test("Crown Avenue shoppers face a real bin, carry its fruit and use each checkout from the aisle",()=>{
  for(const a of all.filter(a=>a.levels[0].frontage && a.levels[0].use==="produce")){
    const s=streetSession(),v=s.explore,camera=new T.PerspectiveCamera(72,.56),group=new T.Group();
    const rooms=interiors(group);
    const world={rooms,addresses:city.addresses,ding(){}} as ReturnType<typeof createCity>;
    const step=()=>explore(s,world,camera,.1);
    const press=()=>{shortcut(s,{code:"KeyE"} as KeyboardEvent);step();};
    s.pose={...a.entry};
    v.request={floor:0};
    step();
    const l=v.room!.plan;
    const bays=l.bays.filter(b=>b.z>l.controls!.panels[0].z);
    const face=(b:typeof bays[number],away=false)=>{
      const yaw=-b.turn*Math.PI/2;
      const depth=(Math.abs(b.turn)===1 ? b.w:b.d)/2+.55;
      const q={x:b.x+Math.sin(yaw)*depth,z:b.z+Math.cos(yaw)*depth};
      assert.ok(l.clear(q.x,q.z));
      const pose=landingPoint(a,l.floor,q);
      pose.heading+=-yaw+(away ? Math.PI:0);
      Object.assign(s.pose!,pose);step();
    };
    const bins=bays.filter(b=>b.kind==="market"),tills=bays.filter(b=>b.kind==="counter");
    const title=()=>v.interaction?.title;
    const names=new Set<string>();
    for(const b of bins){
      face(b,true);assert.ok(!title()?.startsWith("Pick"));
      face(b);assert.match(title()!,/^Pick /);
      names.add(title()!);
      press();assert.match(title()!,/^Put back /);
      press();
    }
    assert.equal(names.size,6);
    const bag=group.getObjectByName("Market purchase")!;
    assert.ok(!bag.visible && tills.length>=2);
    for(const till of tills){
      const paid=s.purchases.length;
      face(bins[0]);press();
      face(bins[1]);assert.match(title()!,/^Swap for /);
      press();
      face(till);assert.equal(title(),a.name==="Bay Produce" ? "Scan plum":"Scan grapefruit");
      press();
      assert.ok(bag.visible && Math.abs(bag.position.y-.936)<.001);
      const receipt=group.getObjectByName("Receipt")!;
      assert.ok(!receipt.visible);
      assert.equal(title(),a.name==="Bay Produce" ? "Pay $0.75":"Pay $1.50");
      face(till,true);assert.ok(!title()?.startsWith("Pay"));
      assert.equal(s.purchases.length,paid);
      face(till);assert.match(title()!,/^Scan /);
      press();
      const pay=v.interaction!;
      press();
      pay.use();
      assert.equal(title(),"Take bag");
      assert.ok(receipt.visible);
      if(till===tills[0])press();else face(till,true);
      assert.ok(!bag.visible);
      assert.equal(s.purchases.length,paid+1);
      assert.equal(s.purchases[paid].item[3],a.name==="Bay Produce" ? "plum":"grapefruit");
      assert.equal(s.purchases[paid].market,a.name);
    }
    face(bins[0]);press();
    rooms.setInside(false);rooms.setInside(true);step();
    assert.ok(!bag.visible && title()?.startsWith("Pick"));
    rooms.clear();
    assert.equal(s.purchases.length,tills.length);
  }
});

test("the lift opens, presents a floor choice and takes the walker to that level",()=>{
  const s=streetSession(),camera=new T.PerspectiveCamera();
  const rooms=interiors(new T.Group());
  const world={rooms,addresses:city.addresses,blocked:city.solids.blocked,ding(){}} as ReturnType<typeof createCity>;
  const a=all.find(a=>a.levels[0].use==="coffee" && !a.levels[0].landing && a.levels[1]?.use==="loft")!;
  s.pose={...a.entry};
  const v=s.explore,step=()=>explore(s,world,camera,.1);
  s.action=true;
  step();
  assert.equal(v.interaction?.title,"Open lift doors");
  shortcut(s,{code:"KeyE"} as KeyboardEvent);
  for(let i=0;i<7;i++)step();
  assert.equal(v.interaction?.title,"Choose floor");
  shortcut(s,{code:"KeyE"} as KeyboardEvent);
  assert.equal(v.menu,"floors");
  v.request={floor:1};
  step();
  assert.equal(v.room?.index,1);
  assert.equal(s.pose.height,a.levels[1].y);
  rooms.clear();
});

test("directory, entry, floor keys, walking, and exit operate on the live walker",()=>{
  const s=streetSession(),camera=new T.PerspectiveCamera();
  const rooms=interiors(new T.Group());
  const world={rooms,addresses:city.addresses,blocked:city.solids.blocked,ding(){}} as ReturnType<typeof createCity>;
  const a=all.find(a=>a.name==="Craftsman" && a.levels.length===3)!;
  s.pose={...landmarks[0].entry};
  const v=s.explore,step=()=>explore(s,world,camera,.1);
  step();
  shortcut(s,{code:"KeyU"} as KeyboardEvent);
  assert.equal(v.menu,"places");
  v.request={travel:{...a,address:a}};
  step();
  assert.ok(v.near===a);
  const arrival={...s.pose};
  s.action=true;
  step();
  assert.equal(v.room?.index,0);
  s.keys.add("w");
  const x=s.pose.x,z=s.pose.z;
  step();
  assert.ok(Math.hypot(s.pose.x-x,s.pose.z-z)>.15);
  shortcut(s,{code:"BracketRight"} as KeyboardEvent);
  step();
  assert.equal(s.pose.height,a.levels[1].y);
  shortcut(s,{key:"Escape"} as KeyboardEvent);
  step();
  assert.equal(v.room,undefined);
  assert.equal(rooms.indoor,false);
  assert.equal(s.pose.x,arrival.x);
  assert.equal(s.pose.z,arrival.z);
});

test("a walk through the front door keeps the furnished room, lights, seat and fireplace interactive",()=>{
  const s=streetSession(),camera=new T.PerspectiveCamera(),group=new T.Group();
  const rooms=interiors(group);
  const world={rooms,addresses:city.addresses,ding(){}} as ReturnType<typeof createCity>;
  const a=all.find(t=>t.name==="Craftsman" && t.yaw===Math.PI)!;
  const e=a.entrance!,v=s.explore;
  const driver={...a.entry,x:a.x+18};
  s.pose={...a.entry};
  const step=()=>{
    city.homes.step(.1,driver,"bronco",s.pose);
    explore(s,world,camera,.1);
  };
  const key=(code:string)=>shortcut(s,{code} as KeyboardEvent);
  step();
  key("KeyO");
  for(let i=0;i<6;i++)step();
  assert.equal(e.travel,1);
  assert.equal(v.preview,a);
  const interior=group.children[0];
  s.pose.z=e.z+e.side*.34;
  s.keys.add("w");
  step();
  s.keys.clear();
  assert.equal(v.room?.address,a);
  assert.equal(group.children[0],interior);
  const l=v.room!.plan,sofa=l.bays.find(b=>b.kind==="sofa")!;
  key("KeyL");step();
  assert.equal(l.controls!.lit,false);
  const point=landingPoint(a,l.floor,{x:sofa.x-Math.sign(sofa.x)*(sofa.w/2+.48),z:sofa.z});
  Object.assign(s.pose,point);
  step();
  key("KeyX");step();
  assert.ok(v.room?.standing);
  assert.equal(v.interaction?.title,"Light fireplace");
  key("KeyE");step();
  assert.ok(l.controls!.hearth);
  key("KeyX");step();
  assert.deepEqual(s.pose,point);
  v.request="leave";step();
  assert.equal(rooms.indoor,false);
  assert.equal(v.seating,undefined);
  assert.equal(e.travel,0);
});

test("the garage entry action opens the physical bay without spawning a second room over the car",()=>{
  const a=all.find(t=>t.entrance?.garage)!;
  const s=streetSession(),camera=new T.PerspectiveCamera();
  const rooms=interiors(new T.Group());
  const world={rooms,addresses:city.addresses} as ReturnType<typeof createCity>;
  const driver={...a.entry,x:a.x+15};
  s.pose={...a.entry};
  s.garageDoor=garageAction(a,driver,"bronco",s.pose);
  s.action=true;
  explore(s,world,camera,.1);
  city.homes.step(2,driver,"bronco",s.pose);
  assert.equal(a.entrance!.travel,1);
  assert.equal(s.explore.room,undefined);
  assert.equal(rooms.indoor,false);
  a.entrance!.set(false);
  city.homes.step(2,driver,"bronco",s.pose);
});

test("station platforms support walking without stepping onto the tracks",()=>{
  const s=streetSession(),camera=new T.PerspectiveCamera();
  const station=stops[0];
  s.pose={...all[0].entry,x:station.x,z:line.z-5,height:line.deck,heading:-Math.PI/2};
  s.transit={station,phase:"arrived",started:0,countdown:0,view:0,direction:0,speed:0};
  const update=railCamera(s,camera);
  const world={seconds:5} as ReturnType<typeof createCity>;
  s.keys.add("w");
  for(let i=0;i<40;i++)update(world,.1);
  assert.ok(s.pose.z>line.z-3 && s.pose.z<=line.z-2.35);
});
