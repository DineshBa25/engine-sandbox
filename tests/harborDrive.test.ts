import {test} from "node:test";
import assert from "node:assert/strict";
import {directions,harborDrive,scenicStops} from "../src/city/navigation";
import {destinations,home,inWater} from "../src/city/plan";
import {forecourt} from "../src/city/fuel";
import {gateway} from "../src/city/highlands/route";

test("Harbor drive advances on the connected lane path around the airfield in both directions",()=>{
  const trip=harborDrive(),s=trip.state;
  trip.update(home.truck);
  assert.equal(s.stage,1);
  assert.equal(s.destination,"Pine Hills");
  trip.update(destinations.find(d=>d.name==="Pine Hills")!);
  assert.equal(s.street,"Central Ave");
  assert.equal(s.next,50);
  let total=0;
  for(let i=1;i<scenicStops.length;i++) {
    assert.equal(s.stage,i+1);
    assert.equal(s.destination,scenicStops[i]);
    // Sample the generated route without jumping to a destination or
    // choosing the next stop by hand. The route must survive each turn.
    const path=s.points;
    for(let j=1;j<path.length;j++) {
      const a=path[j-1],b=path[j];
      const dx=b.x-a.x,dz=b.z-a.z;
      const length=Math.hypot(dx,dz);
      total+=length;
      const samples=Math.ceil(length/4);
      for(let k=1;k<=samples;k++) {
        const p={x:a.x+dx*k/samples,z:a.z+dz*k/samples,heading:Math.atan2(-dz,-dx)};
        assert.ok(!inWater(p.x,p.z));
        assert.ok(p.z>=108-4 || p.z<=-216+4 || p.x<=-1750+4 || p.x>=150-4);
        trip.update(p);
      }
    }
  }
  assert.ok(total>7000 && total<9000,total.toString());
  assert.equal(s.destination,gateway.name);
  assert.equal(s.instruction,"Arrived");
  assert.equal(s.metres,0);
  assert.deepEqual(s.points,[]);
});

test("the drive uses the open pump lane to leave by Union Square or Library Street",()=>{
  const guide=harborDrive();
  for(const name of ["Pine Hills","Crown Center"])guide.update(destinations.find(d=>d.name===name)!);
  guide.update({x:-1003.55,z:-306,heading:3*Math.PI/2});
  assert.equal(guide.state.instruction,"Turn right");
  guide.update(forecourt);
  assert.equal(guide.state.destination,"Harbor Pier");
  assert.equal(guide.state.street,"Union Sq");
  assert.equal(guide.state.instruction,"Turn right");
  guide.update({...forecourt,x:-1049});
  assert.equal(guide.state.next,59);
  guide.update({...forecourt,x:-1049,heading:Math.PI});
  assert.equal(guide.state.street,"Library St");
  assert.equal(guide.state.instruction,"Turn left");
  assert.equal(guide.state.next,53);
  guide.update({x:-996.45,z:-331,heading:Math.PI/2});
  assert.equal(guide.state.street,"Harbor Dr");
  assert.equal(guide.state.instruction,"Turn left");
});

test("Harbor drive offers parking past the taxi, then continues when stopped inside or driving through",()=>{
  for(const park of [true,false]){
    const trip=harborDrive();
    for(const name of ["Pine Hills","Crown Center"])trip.update(destinations.find(d=>d.name===name)!);
    trip.update(forecourt);
    const approach={x:-1063.4,z:-1438.15,heading:Math.PI,speed:3};
    trip.update(approach);
    assert.equal(trip.state.stage,4);
    assert.equal(trip.state.instruction,"Park right");
    assert.equal(trip.state.next,19);
    trip.update({...approach,x:-1036.4,z:park ? -1433.38:approach.z});
    assert.equal(trip.state.stage,4);
    assert.equal(trip.state.instruction,park ? "Stop here":"Park right");
    trip.update(park ? {...approach,x:-1036.4,z:-1433.38,speed:0}:{...approach,x:-1023});
    assert.equal(trip.state.stage,5);
    assert.equal(trip.state.destination,gateway.name);
  }
});

test("a destination picked at the pump follows the aisle and holds the turn across the driveway",()=>{
  const guide=directions("Harbor Pier");
  for(const [side,street,turn,lane] of [[-1,"Union Sq","Turn right",-1108.15],[1,"Library St","Turn left",-996.45]] as const) {
    const heading=side<0 ? 0:Math.PI;
    const z=-295+side*2.8;
    for(const dx of [6,23,38,46,48]) {
      const x=-1055+dx*side;
      guide.update({x,z,heading});
      const {points,instruction,street:name,next}=guide.state;
      assert.equal(instruction,turn);
      assert.equal(name,street);
      assert.equal(next,Math.round(Math.abs(lane-x)));
      assert.deepEqual(points.slice(0,2),[{x,z},{x:lane,z}]);
    }
    guide.update({x:lane,z:z-9,heading:Math.PI/2});
    assert.equal(guide.state.street,"Harbor Dr");
    assert.ok(guide.state.metres>1100 && guide.state.metres<1250);
  }
});

test("outer pump lanes clear the islands before merging, even on the return to Pine Hills",()=>{
  const guide=directions("Pine Hills");
  for(const side of [-1,1])for(const z of [-304,-286]) {
    guide.update({x:-1055,z,heading:side<0 ? 0:Math.PI});
    const [start,clear,merge,corner]=guide.state.points;
    assert.equal(start.z,z);
    assert.equal(clear.z,z);
    assert.ok((clear.x-start.x)*side>12);
    assert.ok((merge.x-clear.x)*side>15);
    assert.equal(merge.z,corner.z);
    assert.equal(guide.state.instruction,side<0 ? "Turn left":"Turn right");
    assert.ok(guide.state.metres>1500);
  }
});
