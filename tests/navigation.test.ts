import {test} from "node:test";
import assert from "node:assert/strict";
import {directions} from "../src/city/navigation";
import {visitorBay,meadowGate,farmHint,workshop,hayIsland,hayTurn} from "../src/city/aviation/farmGround";
import {airfieldParking,destinations,district,home,inWater,localOffset,orchardParking,terminalGate} from "../src/city/plan";
import {toAirfield,visitorBays,inboundX,outboundX} from "../src/city/aviation/visitorDrive";
import {farmReading} from "../src/city/aviation/farmDashboard";
import {ranks} from "../src/city/taxi/routes";
import {lanes} from "../src/city/junctions";
import {highwayEdges, normalScale, passTurn} from "../src/city/highlands/highway";
import {center, trailStart} from "../src/city/highlands/route";
import {pineVisitors,pierVisitors,visitorRows} from "../src/city/architecture/pineLayout";
import {curbPath} from "../src/city/visitorGuide";
import {roadBodies} from "../src/city/fleet/specs";
import {bodyOffset} from "../src/city/parked";
import {bays} from "../src/city/taxi/routes";

test("directions to town take an uphill driver around the island before calling the first street turn",()=>{
  const guide=directions("Pine Hills");
  const {z,radius}=passTurn;
  guide.update({x:-1006,z:z-18,heading:-Math.PI/2});
  assert.equal(guide.state.instruction,"Turn around");
  assert.equal(guide.state.next,18);
  assert.equal(guide.state.street,"Cedar Pass");
  let last=guide.state.metres;
  for(let i=0;i<=12;i++) {
    const angle=Math.PI*i/12;
    guide.update({x:-1000-radius*Math.cos(angle),z:z+radius*Math.sin(angle),heading:-Math.PI/2-angle});
    assert.ok(guide.state.metres<=last && guide.state.metres>=last-19);
    last=guide.state.metres;
    if(i<12)assert.equal(guide.state.instruction,"Turn around");
  }
  assert.equal(guide.state.instruction,"Turn left");
  assert.equal(guide.state.street,"Meadow Rd");
  assert.equal(guide.state.destination,"Pine Hills");
});

test("the guide follows the correct side of the Cedar Pass island on both journeys",()=>{
  for(const side of [-1,1]) {
    const guide=directions(side<0 ? "Eagle Lookout":"Pine Hills");
    guide.update({x:-1000,z:side<0 ? 1510:trailStart+12,heading:side*Math.PI/2});
    const approach=guide.state.points.filter(p=>p.z>=passTurn.start && p.z<trailStart-12);
    assert.ok(approach.length>=6);
    for(const p of approach) {
      const {inner,outer}=highwayEdges(p.z);
      const across=(p.x-center(p.z))*side*normalScale(p.z);
      assert.ok(Math.abs(across-(inner+outer)/2)<.01);
    }
  }
});

test("drivers can cross Southport, park at the farm and follow the loop back to town",()=>{
  assert.equal(farmReading(768,-1148),"ORCHARD WALK");
  assert.equal(farmReading(visitorBay.x,visitorBay.z),"ORCHARD FARM");
  assert.equal(farmReading(workshop.x,workshop.z),"FARM WORKSHOP");
  assert.equal(farmReading(meadowGate.x,meadowGate.z-8),"ORCHARD FARM");
  assert.equal(farmReading(meadowGate.x,meadowGate.z+31),"HAY MEADOW");
  assert.equal(farmReading(hayTurn.x,hayTurn.z),"ORCHARD WALK");
  assert.equal(farmReading(hayIsland.x+hayTurn.radius,hayIsland.z),"HAY RIDGE");
  assert.equal(farmHint(meadowGate.x,meadowGate.z+31),"Orchard Farm · Hay meadow");
  assert.equal(farmReading(home.truck.x,home.truck.z),undefined);
  for(const x of [orchardParking.x,740,768,780]){
    for(const side of [1,-1])assert.equal(district(x,-1150+side*localOffset),orchardParking.name);
  }
  const guide=directions(visitorBay.name);
  for(const side of [-1,1]){
    guide.update({x:740,z:-1150+side*30,heading:side*Math.PI/2});
    assert.equal(guide.state.instruction,side>0 ? "Turn right":"Turn left");
    assert.equal(guide.state.street,"Orchard Walk");
    assert.equal(guide.state.next,30);
  }
  guide.update({x:698,z:-1148.15,heading:Math.PI});
  assert.equal(guide.state.instruction,"Turn right");
  assert.equal(guide.state.street,"Farm entrance");
  assert.ok(guide.state.next>440 && guide.state.next<475);
  assert.equal(guide.state.points.at(-1),visitorBay);
  for(const [x,z,heading] of [[768,-1148,Math.PI],[1110,-1143,Math.PI],[1152,-1144,-Math.PI/2]]){
    const prev=guide.state.metres;
    guide.update({x,z,heading});
    assert.ok(guide.state.metres<prev && guide.state.metres>90);
  }
  assert.equal(guide.state.instruction,"Arrive");
  guide.update(visitorBay);
  assert.equal(guide.state.instruction,"Arrived");
  const back=directions(orchardParking.name);
  back.update(visitorBay);
  assert.ok(back.state.points.some(p=>p.x>visitorBay.x+8));
  assert.equal(back.state.instruction,"Turn left");
  back.update({x:758,z:-1151.64,heading:0});
  assert.ok(Math.abs(back.state.metres-39)<2);
  back.update({x:719,z:-1151.85,heading:0});
  assert.equal(back.state.instruction,"Arrived");
});

test("South Inlet directions finish at the Marina Way curb on either approach",()=>{
  for(const side of [-1,1]){
    const guide=directions(orchardParking.name);
    guide.update(home.truck);
    const {points,metres}=guide.state;
    assert.ok(metres>1000);
    const end=points.at(-1)!;
    assert.equal(end.x,orchardParking.x);
    assert.ok(Math.abs(end.z+1150)<4);
    guide.update({x:end.x,z:-1150+side*localOffset,heading:side>0 ? Math.PI:0});
    assert.equal(guide.state.instruction,"Arrived");
  }
});

test("Pine Hills, Harbor Pier and both Airport Road destinations use white stalls clear of the taxis",()=>{
  assert.deepEqual(pineVisitors.map(r=>r.stalls.length),[2,1]);
  assert.deepEqual(pierVisitors.map(r=>r.stalls.length),[3,3]);
  for(const {name,side,lane,stalls} of visitorRows){
    const heading=side<0 ? 0:Math.PI;
    const taxi=bays.find(b=>b.lane===lane)!;
    for(const model of ["sierra","integra"] as const){
      const body={...roadBodies[model],offset:bodyOffset(model)};
      const guide=directions(name);
      const p={x:lane.from.x+side*13,z:lane.from.z+side*lane.offset,heading,body};
      guide.update(p);
      assert.equal(guide.state.instruction,"Park right");
      assert.equal(guide.state.points.at(-1)?.x,stalls[0].x);
      for(const b of stalls){
        assert.ok(Math.abs(taxi.x-b.x)>4+body.length/2);
        const x=b.x+side*body.offset,z=b.z;
        guide.update({...p,x});
        assert.notEqual(guide.state.instruction,"Arrived");
        guide.update({...p,x,z,heading:heading+.23});
        assert.notEqual(guide.state.instruction,"Arrived");
        guide.update({...p,x,z:z+side*.56});
        assert.notEqual(guide.state.instruction,"Arrived");
        guide.update({...p,x:x-side*2.5,z});
        assert.equal(guide.state.instruction,"Pull forward");
        guide.update({...p,x:x+side*2.5,z});
        assert.equal(guide.state.instruction,"Back up");
        guide.update({...p,x,z,speed:2});
        assert.equal(guide.state.instruction,"Stop here");
        guide.update({...p,x,z,speed:0});
        assert.equal(guide.state.instruction,"Arrived");
        assert.equal(guide.state.metres,0);
      }
      guide.update({...p,x:taxi.x,z:taxi.z});
      assert.notEqual(guide.state.instruction,"Arrived");
      if((stalls[0].x-taxi.x)*side>0){
        assert.equal(guide.state.instruction,"Pull forward");
        assert.equal(guide.state.points.length,2);
        assert.equal(guide.state.points.at(-1)?.x,stalls[0].x);
      }
      guide.update({...p,x:stalls.at(-1)!.x+side*6});
      assert.ok(guide.state.metres>100);
      assert.equal(guide.state.points.at(-1)?.z,visitorRows.find(r=>r.name===name && r.side!==side)!.stalls[0].z);
    }
  }
});

test("directions from Market Street reach every destination on land, including the airfield gate",()=>{
  for(const target of destinations) {
    const guide=directions(target.name);
    guide.update(home.truck);
    const {points,metres,destination}=guide.state;
    const parking=visitorRows.find(r=>r.name===destination && r.stalls[0].z===points.at(-1)?.z);
    const airport=target===airfieldParking;
    const end=airport ? airfieldParking:parking?.stalls[0]??ranks.find(r=>r.name===destination)!;
    if(airport)assert.equal(destination,airfieldParking.name);
    if(!metres) {assert.equal(target.name,"Market Street");continue;}
    assert.ok(Math.hypot(end.x-points.at(-1)!.x,end.z-points.at(-1)!.z)<11);
    const tail=airport ? toAirfield:parking ? curbPath(parking.lane,end):[];
    if(airport){
      assert.deepEqual(points.slice(-tail.length),tail);
      assert.ok(Math.hypot(points.at(-tail.length-1)!.x-terminalGate.x,
        points.at(-tail.length-1)!.z-terminalGate.z)<2);
    }
    if(parking){
      assert.equal(points[points.length-tail.length-1],parking.lane.from);
      assert.deepEqual(points.slice(-tail.length),tail);
    }
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      if(i>1 && i<points.length-(airport ? tail.length+1:tail.length||1))
        assert.ok(lanes.some(l=>l.from===a && l.to===b));
      for(let step=0;step<=50;step++) {
        const t=step/50;
        assert.ok(!inWater(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t),target.name);
      }
    }
    guide.update({...home.truck,x:end.x,z:end.z,heading:airport ? airfieldParking.heading:parking?.side===1 ? Math.PI:0});
    assert.equal(guide.state.instruction,"Arrived");
    assert.equal(guide.state.metres,0);
  }
});

test("three public approaches lead to the visitor bays without claiming the taxi rank",()=>{
  for(const [x,z,heading,cue] of [[-83,-214.15,Math.PI,"Turn right"],[32,-217.85,0,"Turn left"],
    [inboundX,-250,-Math.PI/2,"Continue"]] as const){
    const guide=directions("Airfield");
    guide.update({x,z,heading});
    assert.equal(guide.state.instruction,cue);
    assert.equal(guide.state.street,"Visitor bays");
    assert.equal(guide.state.next,Math.round(Math.max(Math.abs(x+27),Math.abs(z+216))));
    assert.ok(guide.state.metres>guide.state.next+114);
    let previous=guide.state.metres;
    for(const p of toAirfield.slice(1,-1)){
      guide.update({...p,heading:-Math.PI/2,speed:4});
      assert.ok(guide.state.metres<previous);
      assert.notEqual(guide.state.instruction,"Arrived");
      previous=guide.state.metres;
    }
  }
  const cab=directions("Airfield gate");
  cab.update({...ranks[5]});
  assert.equal(cab.state.instruction,"Arrived");
});

test("both Airfield bays need a stopped, aligned body and give a route back through the gate",()=>{
  for(const model of ["integra","sierra"] as const)for(const bay of visitorBays){
    const guide=directions("Airfield");
    const body={...roadBodies[model],offset:bodyOffset(model)};
    const p={...bay,z:bay.z+body.offset,body};
    for(const pose of [{...p,x:p.x-.91},{...p,z:p.z-1.4},{...p,heading:p.heading+.46},{...p,x:inboundX}]){
      guide.update(pose);
      assert.notEqual(guide.state.instruction,"Arrived");
    }
    guide.update({...p,speed:-2});
    assert.equal(guide.state.instruction,"Stop here");
    guide.update({...p,speed:0});
    assert.equal(guide.state.instruction,"Arrived");
    const out=directions("Market Street");
    out.update(p);
    assert.equal(out.state.instruction,"Back up");
    out.update({...p,z:-122});
    assert.equal(out.state.instruction,"Turn around");
    out.update({...p,x:p.x-1.2,z:-118,heading:-1});
    assert.equal(out.state.instruction,"Turn around");
    out.update({x:outboundX,z:-167,heading:Math.PI/2});
    assert.equal(out.state.next,49);
    assert.deepEqual(out.state.points[1],{x:outboundX,z:terminalGate.z});
    assert.ok(out.state.metres>250);
  }
});

test("driving to the showroom gives correct turns, shorter distances and an arrival cue",()=>{
  const guide=directions("Alder Motors");
  let previous=Infinity;
  for(const [x,z,heading,instruction,next] of [
    [-375,-424,0,"Turn left",115],[-454,-424,0,"Turn left",36],
    [-492,-390,-Math.PI/2,"Turn right",174],[-492,-301,-Math.PI/2,"Turn right",85],
    [-645,-218,0,"Park right",290],[-918,-218,0,"Park right",18],[-929,-218,0,"Park right",9],
    [-935,-224.04,0,"Arrived",0]
  ] as const) {
    guide.update({x,z,heading});
    assert.equal(guide.state.instruction,instruction);
    assert.equal(guide.state.next,next);
    assert.ok(guide.state.metres<previous);
    previous=guide.state.metres;
  }
});

test("missing a turn replans from the actual approach without teleporting the driver",()=>{
  const g=directions("Alder Motors");
  g.update(home.truck);
  const driver={...home.truck,x:-553};
  g.update(driver);
  assert.equal(driver.x,-553);
  assert.equal(g.state.points[0].x,driver.x);
  assert.equal(g.state.points[1].x,-630);
  g.update({...home.truck,x:0,z:0});
  assert.equal(g.state.instruction,"Rejoin road");
});

test("the downhill route keeps its city destination and first turn through Westview",()=>{
  for(const name of ["Pine Hills","Alder Fuel","Crown Center","Harbor Pier"]){
    const heading=Math.PI/2;
    const city=directions(name),guide=directions(name);
    city.update({x:-996.45,z:1260,heading});
    const {street,instruction,points,next,metres}=city.state;
    assert.equal(street,name==="Pine Hills" ? "Meadow Rd":"Birch Ln");
    assert.equal(instruction,"Turn left");
    for(const z of [1480,1360,1300,1269,1268,1267,1261,1260,1259,1220]){
      const {inner,outer}=highwayEdges(z);
      const x=-1000+(inner+outer)/2;
      guide.update({x,z,heading});
      const result=guide.state;
      assert.equal(result.street,street);
      assert.equal(result.instruction,instruction);
      assert.deepEqual(result.points.at(-1),points.at(-1));
      assert.equal(result.metres,metres+z-1260);
      assert.equal(result.next,next+z-1260);
      for(const p of result.points){
        if(p.z<=1260)break;
        const limits=highwayEdges(p.z);
        assert.ok(p.x+1000>limits.inner && p.x+1000<limits.outer);
      }
    }
    if(name==="Pine Hills"){
      guide.update({x:-1033,z:1068.15,heading:0});
      assert.equal(guide.state.street,"Union Sq");
      assert.equal(guide.state.instruction,"Turn right");
    }
  }
});
