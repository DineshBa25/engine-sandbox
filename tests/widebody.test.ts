import assert from "node:assert/strict";
import {test} from "node:test";
import {bay,bayPaved,bayPoint,e4} from "../src/aircraft/gannet";
import {pivot} from "../src/aircraft/widebody/taxiPath";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {readings,relative} from "../src/aircraft/widebody/instruments";
import {guidance} from "../src/aircraft/widebody/docking";
import {b3,engines,length,noseGear,parkingNose,span,trucks} from "../src/aircraft/widebody/dimensions";

import {Group,Mesh,Vector3} from "three";
import {forebody,skin} from "../src/aircraft/widebody/nose";
import {exteriorEye} from "../src/aircraft/widebody/clearance";

test("B3 fits the double decker and interlocks bridge travel, push and start",()=>{
  const f=new Circuit();
  assert.equal(trucks.reduce((n,t)=>n+t.axles.length*2,0),22);
  assert.equal(parkingNose-noseGear,b3.stop);
  assert.ok(2*b3.halfWidth-span>12);
  assert.ok(parkingNose-length-bay.parallel>40);
  assert.ok(325.16-parkingNose>5);
  assert.ok(engines.every(e=>e.y-1.97>=1.05 && Math.abs(e.z)+1.97<span/2));
  f.command();f.step(4);f.command();f.start(2);
  assert.ok(f.bridge>.48 && f.bridge<.52);
  assert.equal(f.speed,0);
  assert.ok(!f.started.some(Boolean));
  f.step(4.1);f.command();f.step(8);f.start(1);
  assert.equal(f.bridge,0);
  assert.ok(!f.started[1]);
  f.step(71);f.start(1);f.step(24);
  assert.deepEqual(f.n1,[0,21,0,0]);
  assert.equal(f.phase,"start");
});

function circuit(wet:number){
  const f=new Circuit(),stops:string[]=[];
  let climb=false,approach=false,slowed=0,distance=Infinity;
  for(let tick=0;tick<24000;tick++){
    if(f.prompt){
      stops.push(f.phase);
      if(f.phase==="complete")break;
      if(f.phase==="clearRunway"){
        assert.equal(f.u,bay.exit);
        assert.ok(f.v+pivot-length>e4.hold+6);
        assert.equal(f.speed,0);
      }
      if(f.phase==="parked"){
        assert.equal(guidance(f),"STOP");
        assert.ok(distance<=.2);
        assert.equal(f.u,b3.u);
        assert.ok(Math.abs(f.v+pivot-noseGear-b3.stop)<.001);
        assert.equal(f.bridge,0);assert.equal(f.speed,0);
        assert.ok(f.n1.every(n=>n>0));
      }
      if(f.phase==="hold")assert.ok(f.v-pivot>=e4.hold+1.99);
      if(f.phase==="ready")assert.ok(f.v===0 && Math.abs(Math.sin(f.yaw)-1)<1e-6);
      f.command();
    }
    f.step(.05,wet);
    if(f.phase==="parking"){
      const sign=guidance(f);
      if(sign.endsWith(" M")){
        const shown=parseFloat(sign);
        assert.ok(shown<=distance);
        assert.ok(Math.abs(shown-f.toStop)<(shown>15 ? 1:.051));
        distance=shown;
      }
    }
    if(f.height>950){
      climb=true;
      assert.equal(f.gear,0);
      assert.equal(f.flaps,0);
    }
    if(f.phase==="flare"){
      approach=true;
      assert.equal(f.gear,1);
      assert.equal(f.flaps,1);
    }
    if(f.phase==="land" && f.speed<=13 && !slowed)slowed=f.u;
    if(f.phase==="exit")assert.ok(f.speed<4.7);
    if(f.phase==="shutdown")assert.equal(f.bridge,0);
    if(f.phase==="boarding")assert.ok(f.n1.every(n=>n===0));
    if(f.height>0)continue;
    for(const t of trucks)for(const axle of t.axles)for(const side of [-1,1]){
      const dx=t.x+axle-pivot,z=t.z+side*t.radius*.672;
      const u=f.u+dx*Math.sin(f.yaw)-z*Math.cos(f.yaw);
      const v=f.v+dx*Math.cos(f.yaw)+z*Math.sin(f.yaw);
      if(!bayPaved(...bayPoint(u,v),.26,true))assert.fail("Wheel left the pavement during "+f.phase+" at "+u+", "+v);
    }
  }
  assert.ok(climb && approach);
  assert.deepEqual(stops,["docked","clear","start","idle","hold","ready","clearRunway","parked","off","complete"]);
  assert.equal(f.bridge,1);
  assert.ok(f.elapsed>1100 && f.u===b3.u && f.toStop===0);
  f.command();
  assert.deepEqual(f,new Circuit());
  return slowed;
}
test("the guided 380 tracks all 22 wheels from B3 through E4, 27R and E2 back to B3 in the dry and wet",()=>{
  const dry=circuit(0),wet=circuit(1);
  assert.ok(dry>wet+300 && wet>bay.exit+100);
});

test("the 380 pilot sees the centreline ahead and the apron on the left when facing west",()=>{
  const f=new Circuit();
  f.command();f.step(9);f.command();f.step(82);
  assert.equal(readings(f).heading,"090");
  f.command();f.step(42);f.command();f.step(180);f.command();f.step(55);
  assert.equal(f.phase,"ready");
  assert.equal(readings(f).heading,"270");
  const [x,y]=relative(f,bay.exit,0);
  assert.ok(Math.abs(x)<.001 && y<0 && relative(f,b3.u,b3.stop)[0]<0);
  f.command();f.step(59);
  assert.equal(readings(f).flap,13);
  assert.ok(f.lever>.8 && readings(f).fpm>0 && readings(f).feet>0);
  f.step(600);
  assert.equal(readings(f).gear,"DOWN");
  assert.equal(f.phase,"clearRunway");
  f.cut(3);
  assert.ok(f.started.every(Boolean) && !f.parkBrake);
  f.command();f.step(140);
  assert.ok(f.parkBrake);
  f.cut(1);f.step(12);
  assert.ok(f.n1[1]<12 && f.n1[0]===21 && f.n1[2]===21 && f.n1[3]===21);
  assert.equal(String(f.phase),"parked");
  f.cut(2);f.cut(3);f.cut(0);
  f.command();f.step(15);
  assert.equal(f.bridge,0);
  assert.equal(String(f.phase),"shutdown");
  f.step(14);
  assert.equal(String(f.phase),"off");
  assert.ok(f.n1.every(n=>n===0));
});

test("380 skin, cockpit frames and glazing have no open edges forward of the tail",()=>{
  const assembly=new Group();
  forebody(assembly);
  const edges=new Map<string,number>();
  const fuselage=[skin(1),skin(-1)];
  for(const g of [...fuselage,...assembly.children.map(child=>(child as Mesh).geometry)]){
    const p=g.attributes.position,idx=g.index;
    const vertices=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join(","));
    for(let i=0;i<(idx?.count??p.count);i+=3){
      const ids=[0,1,2].map(j=>idx ? idx.getX(i+j):i+j);
      if(fuselage.includes(g))assert.equal(new Set(ids.map(id=>vertices[id])).size,3);
      for(let j=0;j<3;j++){
        const a=ids[j],b=ids[(j+1)%3];
        if(p.getX(a)>72 && p.getX(b)>72)continue;
        const key=[vertices[a],vertices[b]].sort().join("/");
        edges.set(key,1+(edges.get(key)??0));
      }
    }
  }
  const gaps=[...edges].filter(([,n])=>n===1);
  assert.deepEqual(gaps.slice(0,3),[]);
});

test("external zoom clears nose, engines and belly while leaving the low gear view available",()=>{
  const clear=exteriorEye();
  const target=new Vector3(0,6,0);
  const front=clear(new Vector3(-4,6,0),target);
  assert.ok(front.x < -pivot-.28);
  for(const engine of engines){
    const t=new Vector3(engine.x+4-pivot,engine.y,engine.z);
    const camera=clear(t.clone().add(new Vector3(-4,0,0)),t);
    assert.ok(camera.x<engine.x-pivot-.28);
  }
  const below=new Vector3(0,1,0);
  assert.ok(clear(below.clone(),target).equals(below));
});
