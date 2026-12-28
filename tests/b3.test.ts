import {test} from "node:test";
import assert from "node:assert/strict";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {galleries,onGallery,hallEdge} from "../src/aircraft/widebody/galleries";
import {atDoor,atTaxi,explore,followSigns,hall,nearestBag,visitFloor,type Passenger} from "../src/aircraft/jet/arrivals";

test("Both B3 corridors join the actual sills to the arrivals floor via level landings",()=>{
  for(const g of galleries){
    const pairs=g.joints.slice(1).map((z,i)=>{
      const start=g.joints[i];
      return {length:z-start,rise:g.floor(start)-g.floor(z)};
    });
    assert.equal(g.floor(g.turn.z),g.upper ? 7.87:5.1);
    assert.equal(g.floor(hallEdge),hall.floor);
    for(const [i,p] of pairs.entries()){
      if(i%2===0)assert.ok(Math.abs(p.rise)<1e-9 && p.length>=1.524);
      else assert.ok(p.rise>0 && p.rise<=.76 && p.length/p.rise>=12);
    }
  }
});

test("B3 lets a passenger return after bag claim and pickup without moving or resetting the aircraft",()=>{
  for(const upper of [false,true]){
    const s=new Circuit();
    if(upper)s.phase="complete";
    s.elapsed=100;
    const start={u:s.u,v:s.v,phase:s.phase};
    s.disembark(upper);
    const p=s.passenger!;
    assert.ok(atDoor(p));
    const sill=visitFloor(p);
    assert.equal(sill,upper ? 7.87:5.1);
    s.command();
    assert.equal(s.phase,start.phase);
    function walk(to:Passenger["target"],stop=false){
      followSigns(p,to);
      for(let i=0;i<1200 && p.target;i++){
        const y=visitFloor(p);
        s.step(.1);
        explore(p,s.elapsed,.1);
        if(p.z<hallEdge+.4)assert.equal(onGallery(p.x,p.z)?.upper,upper);
        assert.ok(Math.abs(visitFloor(p)-y)<.0181);
        if(stop && i===33){
          explore(p,s.elapsed,.1,{x:.75,y:0,left:0,right:0});
          assert.equal(p.target,"");
          assert.equal(s.board(),false);
          followSigns(p,to);
        }
      }
      assert.equal(p.target,"",JSON.stringify(p.route));
    }
    walk("bags",true);
    p.bag=nearestBag(p,s.elapsed);
    assert.notEqual(p.bag,undefined);
    walk("exit");
    assert.ok(atTaxi(p));
    assert.equal(s.board(),false);
    walk("gate");
    assert.equal(visitFloor(p),sill);
    assert.ok(s.board());
    assert.ok(s.elapsed>210 && !s.passenger && s.canVisit);
    assert.deepEqual({u:s.u,v:s.v,phase:s.phase},start);
    assert.equal(s.bridge,1);
    assert.equal(s.n1.reduce((sum,n)=>sum+n),0);
  }
});

test("B3 bridge travel and a turning fan lock out disembarkation",()=>{
  const s=new Circuit();
  s.n1[3]=.01;s.disembark(true);
  assert.equal(s.passenger,undefined);
  s.n1[3]=0;
  s.command();s.step(.4);
  assert.ok(s.bridge<1);
  s.disembark(false);
  assert.equal(s.passenger,undefined);
});
