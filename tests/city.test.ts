// Run with: node_modules/.bin/esbuild tests/city.test.ts --bundle --platform=node | node
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { advance, depart, flyover, pavedHalfWidth, stopway, strip } from "../src/aircraft/flight";
import { buildAirfield, createAirfield, fieldSurface } from "../src/aircraft/airfield";
import { vehicleLayout, unitsPerMetre, tireRadiusMetres } from "../src/components/powertrain/layout";
import { blocks, bridges, destinations, district, harbor, laneCenter, inWater, meadowRoad, river, roads } from "../src/city/plan";
import { lanes, pineAvenue } from "../src/city/junctions";
import { scenery } from "../src/city/scenery";
import { buildDistricts, districts } from "../src/city/districts";
import { centralGate, libraryGate } from "../src/city/architecture/greenway";
import { atTrailSeat, centralAvenue, centralBlocks, trailPocket, trailSeat } from "../src/city/central";
import { drinkingWater, runTime } from "../src/city/architecture/drinkingWater";
import { stationSite, outlets } from "../src/city/architecture/waterStation";
import { curbHeight, walkWidth, lawnHeight } from "../src/city/paving";
import { garden } from "../src/city/architecture/marketGarden";
import { greenHint, marketGreen, pavilion, stationRainGain } from "../src/city/fuel";
import { greenTaps } from "../src/city/park/marketWalks";
import { atPavilion } from "../src/city/park/pavilion";
import { sit } from "../src/city/cafe/plan";
import { exposure } from "../src/city/weather/shelter";
import { streetNetwork } from "../src/city/streets";
import { signalLayout,signalCount,activeLens } from "../src/city/signalLayout";
import { waterfront } from "../src/city/waterfront";
import { taxiStands } from "../src/city/taxi/stands";
import { bays } from "../src/city/taxi/routes";

// The geometry builders only need a drawing surface, not a WebGL context.
let paintCalls=0;
const brush = new Proxy({}, { get: (_,key) => key==="fillRect" || key==="fillText"
  ? () => {paintCalls++;} : () => brush });
Object.assign(globalThis, { Path2D: class {}, document: { createElement: () => ({ getContext: () => brush }) } });
function generate(steps?:number[]) {
  const { world } = createAirfield();
  const city = scenery(world);
  streetNetwork(city);
  if(steps) {
    let last=world.children.length;
    for(const _ of buildDistricts(city)) {
      const placed=world.children.slice(last).filter(o=>o.name.startsWith("Lobby / ")).length;
      if(placed)steps.push(placed);
      last=world.children.length;
    }
  } else districts(city);
  taxiStands(city);
  waterfront(city);
  city.finish();
  return city;
}
const lobbySteps:number[]=[];
const city = generate(lobbySteps);

test("all eight Market Green approaches fit two walkers and meet the sidewalk without a step",()=>{
  const {x,z,length,width}=marketGreen;
  assert.equal(greenHint({x:x+garden.offset,z,height:lawnHeight}),"Pavilion · 27 m");
  assert.equal(greenHint({x,z,height:lawnHeight}),"Market Green");
  assert.equal(greenHint({x,z:z+width/2+1,height:0}),undefined);
  for(const cross of [true,false])for(const offset of cross ? [0]:[-garden.offset,0,garden.offset]){
    const extent=(cross ? length:width)/2-1;
    for(const lane of [-.77,.77]){
      let prev=curbHeight;
      for(let i=0;i<=extent*20;i++){
        const d=i*.1-extent;
        const u=x+(cross ? d:offset+lane),v=z+(cross ? lane:d);
        const y=city.pavingTops.height(u,v)!;
        assert.ok(Math.abs(y-prev)<=.005001,`path step at ${u}, ${v}`);
        assert.ok(!city.solids.blocked(u,v,y,.38),`path obstructed at ${u}, ${v}`);
        if(Math.abs(d)<extent-4)assert.equal(y,lawnHeight);
        prev=y;
      }
      assert.ok(Math.abs(prev-curbHeight)<1e-6);
    }
  }
});

test("Market Green seats face the open centre under the roof, with dry paving and quieter rain",()=>{
  const {x,z,edge}=pavilion;
  assert.equal(atPavilion({x,z}),undefined);
  for(const a of [-1,1])for(const b of [-1,1]){
    const p={x:x+a*1.87,z:z+b*1.87,heading:0,pitch:0,bank:0,height:lawnHeight};
    const bench=atPavilion(p);
    assert.ok(bench?.place && !city.solids.blocked(p.x,p.z,p.height,.38));
    const seated=sit(p,bench.place)!;
    assert.equal(seated.name,"Market Green");
    assert.ok(city.solids.blocked(p.x,p.z,p.height,.1));
    assert.ok(Math.hypot(p.x-x-3.93*Math.cos(p.heading),p.z-z-3.93*Math.sin(p.heading))<.001);
    const cup=seated.cup;
    assert.ok(city.solids.blocked(cup.x,cup.z,cup.y-.01,.01));
    assert.ok(!city.solids.blocked(cup.x,cup.z,cup.y+.01,.01));
    assert.equal(exposure(p.x,p.z),0);
    assert.ok(stationRainGain(p)<.6);
    const corner={...p,x:x+a*(edge-.25),z:z+b*(edge-.25)};
    assert.equal(exposure(corner.x,corner.z),1);
    assert.equal(stationRainGain(corner),1);
  }
});

test("the fountain pullouts connect to the pergola walks at both basin heights",()=>{
  const water=drinkingWater(scenery(new T.Group()),[]);
  for(const {x,z,side} of greenTaps)for(const basin of outlets){
    const eye={x:x-side*1.35,z:z+side*basin.z,height:lawnHeight,heading:side===1 ? Math.PI:0,pitch:0,bank:0};
    for(let i=0;i<29;i++){
      const u=eye.x-side*i*.1;
      assert.equal(city.pavingTops.height(u,eye.z),eye.height);
      assert.ok(!city.solids.blocked(u,eye.z,eye.height,.35));
    }
    const tap=water.update(eye,0,true)!;
    assert.equal(tap.name,"Market Green");
    assert.equal(tap.action,"Drink water");
    tap.use!();
    const off=water.update(eye,.63,true)!;
    assert.equal(off.action,"Stop water");
    assert.equal(water.sound!.height,lawnHeight+basin.height);
    off.use!();
    water.update(eye,2,true);
    assert.equal(water.sound,undefined);
  }
});

for(const [name,street,count,build,from,west,east] of [
  ["Pine Hills",-1000,12,libraryGate,"Library St","Plaza Way","Union Sq"],
  ["Central Avenue",centralAvenue,4,centralGate,"Central Ave","Union Sq","Admiral Ave"]
] as const)test(from+" paths reach the named sidewalk on a continuous grade and fit two walkers",()=>{
  const panels=city.world.getObjectByName(name+" / greenway signs") as T.Mesh;
  const points=panels.geometry.getAttribute("position");
  assert.equal(points.count,count*8);
  for(let i=0;i<points.count;i+=8){
    const x=points.getX(i),z=(points.getZ(i)+points.getZ(i+1))/2;
    const block=blocks.find(b=>b.z===z && Math.abs(x-b.x)<b.length/2)!;
    const gate=build(block,2.5,block.width/2-48)!;
    assert.equal(gate.from,from);
    assert.equal(gate.to,gate.side===1 ? west:east);
    assert.ok(city.solids.blocked(gate.x,z+2.34,.3,.1));
    assert.ok(city.solids.blocked(gate.x,z,3.5,.1));
    for(const dz of [-.97,0,.97]){
      let last=.06;
      for(let step=0;step<=924;step++){
        const u=street+gate.side*(8.8+step*.1);
        const y=city.pavingTops.height(u,z+dz)!;
        assert.ok(!city.solids.blocked(u,z+dz,y,.29),`obstacle at ${u}, ${z+dz}`);
        assert.ok(Math.abs(y-last)<=.00401,`step at ${u}, ${z+dz}`);
        last=y;
      }
      assert.ok(Math.abs(last-.06)<1e-6);
    }
  }
});

test("all Central Avenue seats and fountains have a clear level approach from the sidewalk",()=>{
  for(const {mid} of centralBlocks)for(const side of [-1,1])for(const along of [-1,1]){
    const {z}=trailPocket(mid,side,along);
    // Stand 350 mm short of the front of the bench foot, with space
    // to turn or sit before a walker's 290 mm radius meets the stone.
    const stand=trailSeat(mid,side).x-side*(.34+.35);
    if(side===along)assert.equal(atTrailSeat({x:stand,z})?.action,"Sit on bench");
    for(const offset of [-.53,0,.53])for(let i=0;i<=24;i++){
      const x=stand-side*i*.1;
      const height=city.pavingTops.height(x,z+offset)!;
      assert.ok(Math.abs(height-curbHeight)<1e-6,`step at ${x}, ${z+offset}`);
      assert.ok(!city.solids.blocked(x,z+offset,height,.29),`blocked at ${x}, ${z+offset}`);
    }
  }
});

test("both bowl heights can be used from the open side, then switched off or left to time out",()=>{
  const gates=blocks.flatMap(b=>centralGate(b,walkWidth,b.width/2-48)??[]);
  assert.equal(gates.length,4);
  const water=drinkingWater(scenery(new T.Group()),gates);
  let time=0;
  for(const gate of gates)for(const basin of outlets){
    const {x,z,side}=stationSite(gate);
    const eye={x:x-side*1.35,z:z+side*basin.z,height:curbHeight,heading:side===1 ? Math.PI:0,pitch:0,bank:0};
    assert.ok(city.solids.blocked(x-side*.3,eye.z,eye.height,.1));
    assert.ok(!city.solids.blocked(eye.x,eye.z,eye.height,.29));
    assert.equal(water.update({...eye,heading:eye.heading+Math.PI},time,true),undefined);
    assert.equal(water.update(eye,time,false),undefined);
    const tap=water.update(eye,time,true)!;
    assert.equal(tap.action,"Drink water");
    tap.use!();
    water.update(eye,time+.1,true);
    assert.ok(water.sound?.open && !water.sound.impact);
    const running=water.update(eye,time+.7,true)!;
    assert.equal(running.action,"Stop water");
    assert.ok(water.sound.impact);
    assert.equal(water.sound!.height,curbHeight+basin.height);
    if(basin.z<0)running.use!();
    time+=basin.z<0 ? .7:runTime;
    water.update(eye,time+.1,true);
    assert.ok(water.sound.impact && !water.sound.open);
    time+=.5;
    assert.equal(water.update(eye,time,true)!.action,"Drink water");
    assert.equal(water.sound,undefined);
  }
});

test("blue road markers point to hydrants behind the sidewalk and face approaching traffic",()=>{
  const studs=city.world.getObjectByName("Library Street / blue hydrant markers") as T.Mesh;
  const p=studs.geometry.getAttribute("position"),n=studs.geometry.getAttribute("normal");
  assert.equal(p.count,12*8);
  for(let i=0;i<p.count;i+=8){
    const x=(p.getX(i)+p.getX(i+1))/2,z=(p.getZ(i)+p.getZ(i+4))/2;
    const side=Math.sign(x+1000);
    assert.ok(n.getZ(i)<0 && n.getZ(i+4)>0);
    assert.ok(Math.abs(Math.abs(x+1000)-2.0274)<.001);
    assert.ok(city.solids.blocked(-1000+11.48*side,z,.54,.02));
    assert.ok(!city.solids.blocked(-1000+10.13*side,z,.06,.38));
    assert.ok(!city.solids.blocked(x,z,0,1.15));
  }
});

test("fields keep short triangles under Westview, the flight horizon and the water and runway gaps",()=>{
  const surface=fieldSurface();
  const field=new T.Mesh(surface);
  const down=new T.Raycaster();
  function sample(x:number,z:number) {
    down.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0));
    return down.intersectObject(field)[0];
  }
  const hit=sample(-997.23,1299);
  assert.ok(hit?.face && hit.uv);
  assert.ok(hit.uv.distanceTo(new T.Vector2(-997.23,-1299))<.001);
  const p=surface.getAttribute("position");
  for(const i of [hit.face.a,hit.face.b,hit.face.c]) {
    assert.ok(Math.abs(p.getX(i)-hit.point.x)<=512 && Math.abs(p.getZ(i)-hit.point.z)<=512);
  }
  assert.ok(sample(84000,72000));
  assert.equal(sample(-1000,harbor-1),undefined);
  assert.equal(sample((river.north+river.south)/2,river.end-1),undefined);
  assert.ok(sample((river.north+river.south)/2,river.end+1));
  assert.equal(sample((strip.end+strip.start)/2,strip.halfWidth-1),undefined);
  assert.equal(sample((strip.end+strip.start)/2,pavedHalfWidth-1),undefined);
  assert.ok(sample((strip.end+strip.start)/2,pavedHalfWidth+1));
  for(const [end,s] of [[stopway.north,-1],[stopway.south,1]]){
    assert.equal(sample(end-s,strip.halfWidth-1),undefined);
    assert.ok(sample(end-s,strip.halfWidth+1) && sample(end+s,0));
  }
  surface.dispose();
  field.material.dispose();
});

test("airfield painting can stop early and yields between batches of grass and tarmac",()=>{
  const start=paintCalls;
  const partial=buildAirfield();
  assert.equal(partial.next().done,false);
  const first=paintCalls-start;
  assert.ok(first>0 && first<=2048, String(first));
  partial.return(undefined as never);
  assert.ok(partial.next().done);
  assert.equal(paintCalls-start,first);

  const complete=buildAirfield(), before=paintCalls;
  let last=before;
  for(;;) {
    const step=complete.next();
    assert.ok(paintCalls-last<=2048, String(paintCalls-last));
    last=paintCalls;
    if(step.done)break;
  }
  assert.ok(paintCalls-before>=37000+1563, "runway noise and the repeated grass grain were painted");
});

test("downtown construction yields after each newly placed lobby",()=>{
  assert.ok(lobbySteps.length>1);
  assert.ok(lobbySteps.every(count=>count===1));
});

test("all eight arterials clear the river, street furniture, taxis and parking with the Sierra footprint",()=>{
  const corridors=lanes.filter(l=>l.outer);
  assert.equal(corridors.length,2*(5*11+22+20));
  for(const lane of corridors){
    for(let u=0;u<=lane.length;u+=.5){
      const x=lane.from.x+lane.dx*u-lane.dz*lane.outer!;
      const z=lane.from.z+lane.dz*u+lane.dx*lane.outer!;
      assert.ok(!inWater(x,z,1.2),`open water at ${x}, ${z}`);
      assert.ok(!city.solids.blocked(x,z,0,1.2),`obstruction at ${x}, ${z}`);
      if(lane.dx)assert.ok(!bays.some(r=>Math.abs(x-r.x)<5.6 && Math.abs(z-r.z)<2.25));
    }
  }
});

test("cab bays stay clear of parked cars and let passengers step onto dry pavement",()=>{
  for(const r of bays) {
    assert.ok(!city.solids.blocked(r.curb.x,r.curb.z,0,.44) && !inWater(r.curb.x,r.curb.z,.44),r.name);
    for(const dx of [-1.4,0,1.4]) assert.ok(!city.solids.blocked(r.x+dx,r.z,0,.95),r.name);
    assert.ok(!city.parking.some(p=>Math.abs(p.z-r.z)<1 && Math.abs(p.x-r.x)<15),r.name);
  }
});

test("both modes build the same city and batch the static geometry", () => {
  const signature = (scene: T.Group) => scene.children.filter(m => m instanceof T.InstancedMesh)
    .map(mesh => [mesh.count,mesh.boundingSphere?.radius,mesh.instanceMatrix.array[12]]);
  const meshes = signature(city.world);
  assert.deepEqual(meshes,signature(generate().world));
  assert.ok(meshes.length < 650);
  assert.ok(blocks.length > 350);
});

test("Pine and Meadow numbers face traffic with space to walk past both sides of every post",()=>{
  const plates=city.world.getObjectByName("Pine Hills / house numbers") as T.Mesh;
  const pos=plates.geometry.getAttribute("position"),normal=plates.geometry.getAttribute("normal");
  const sides=new Set<number>();
  for(let i=0;i<pos.count;i+=12){
    const side=normal.getZ(i),x=(pos.getX(i)+pos.getX(i+1))/2,z=pos.getZ(i)-side*.291;
    const axis=Math.abs(z-pineAvenue)<20 ? pineAvenue:meadowRoad;
    sides.add(axis*side);
    assert.ok(Math.abs(side*(axis-z)-11.77)<.001);
    assert.ok(city.solids.blocked(x,z,.13,.1));
    const walk=x-1.754;
    for(const offset of [-.36,.36]){
      for(let d=9.4;d<15;d+=.25)assert.ok(!city.solids.blocked(walk+offset,axis-side*d,.13,.39));
    }
    assert.ok(!city.solids.blocked(x,axis-side*9.4,.13,.39));
    assert.ok(city.solids.blocked(walk-4.4,axis-side*12.6,.13,.1));
  }
  assert.deepEqual(sides,new Set([-pineAvenue,pineAvenue,-meadowRoad,meadowRoad]));
});

test("walking tiles follow the final scaled camera and keep nearby objects available for mirrors",()=>{
  const world=new T.Group(),street=scenery(world);
  world.scale.setScalar(4);
  world.position.set(20,-2,30);
  const start=world.children.length;
  for(const z of [-50,50,350])street.box("#cccccc",0,1,z,3,2,3,true);
  // The middle two corners of this wide building cross the view boundary.
  street.box("#aaaaaa",-36,1,-50,26,2,3,true);
  street.finish();
  const tiles=world.children.slice(start);
  const visible=()=>tiles.map(mesh=>mesh.visible);
  const camera=new T.PerspectiveCamera(60,1,.1,5000);
  camera.position.set(20,2,30);
  street.view.defer();
  assert.ok(street.view.sees(0,1,50,1));
  street.view.prepare(camera);
  street.detail(0,0,0);
  assert.deepEqual(visible(),[true,false,false,true]);
  assert.ok(!street.view.sees(0,1,50,1));
  camera.rotation.y=Math.PI;
  street.view.defer();
  assert.ok(street.view.sees(0,1,50,1));
  street.view.prepare(camera);
  street.detail(0,0,0);
  assert.deepEqual(visible(),[false,true,false,false]);
  street.view.prepare();
  street.detail(0,0,0);
  assert.deepEqual(visible(),[true,true,false,true]);
  street.view.prepare(camera);
  street.detail(0,0,0);
  assert.deepEqual(visible(),[false,true,false,false]);
});

test("road fittings yield to the skyline at range and return on a high view or approach",()=>{
  const world=new T.Group(),street=scenery(world),camera=new T.PerspectiveCamera(60,1,.1,5000);
  const start=world.children.length;
  street.box("#cc0000",1,1,1,1,2,1);
  street.box("#0044ff",3,25,2,26,1,26);
  street.part("fence","#775544",10,1,1,3,2,.2);
  street.finish();
  const [blocks,fence]=world.children.slice(start) as T.InstancedMesh[];
  const draw=(height:number,z:number)=>{
    camera.position.set(0,height,z);
    camera.lookAt(1,0,1);
    street.view.prepare(camera);
    street.detail(0,z,height);
    return [blocks.count,fence.visible];
  };
  assert.deepEqual(draw(2,720),[1,false]);
  const transform=new T.Matrix4(),color=new T.Color();
  blocks.getMatrixAt(0,transform);
  assert.equal(transform.elements[13],25);
  assert.deepEqual(draw(27,720),[1,false]);
  assert.deepEqual(draw(50,720),[2,true]);
  assert.deepEqual(draw(2,720),[1,false]);
  assert.deepEqual(draw(2,80),[2,true]);
  blocks.getColorAt(1,color);
  assert.equal(color.getHex(),0xcc0000);
});

test("turning back to an intersection restores the live light, including in the mirror",()=>{
  const world=new T.Group(),street=scenery(world),update=streetNetwork(street);
  const lamps=world.getObjectByName("Port Alder traffic lights") as T.InstancedMesh;
  assert.equal(lamps.count,signalCount*3);
  const {node,arms}=signalLayout[0];
  const {x,z}=arms[0].heads[0],camera=new T.PerspectiveCamera(60,1,.1,5000);
  camera.position.set(x,2,z+27);
  camera.lookAt(x,6,z);
  const rear=camera.clone();
  rear.rotateY(Math.PI);
  const target=()=>{
    const m=new T.Matrix4(),color=new T.Color();
    for(let i=0;i<lamps.count;i+=3){
      lamps.getMatrixAt(i,m);
      if(Math.hypot(m.elements[12]-x,m.elements[14]-z)>.01)continue;
      for(let j=0;j<3;j++){
        lamps.getColorAt(i+j,color);
        if(color.getHex()===[0xff3022,0xffbb19,0x26ff8a][j])return j;
      }
    }
  };
  street.view.prepare(rear);
  update(1);
  assert.equal(target(),undefined);
  street.view.defer();
  update(6,undefined,new Set([node.index]));
  street.view.prepare(camera);
  assert.equal(target(),0);
  assert.ok(lamps.count<signalCount*3);
  street.view.prepare(rear,camera);
  let time=7;
  const along=!!arms[0].exit.dx;
  while(time<130 && activeLens(node,along,time)!==2)time++;
  update(time);
  assert.equal(target(),2);
  camera.position.z=z+600;
  street.view.prepare(camera);
  update(time);
  assert.equal(target(),undefined);
  camera.position.y=27;
  camera.lookAt(x,6,z);
  street.view.prepare(camera);
  update(time);
  assert.equal(target(),undefined);
  camera.position.y=90;
  camera.lookAt(x,6,z);
  street.view.prepare(camera);
  update(time);
  assert.equal(target(),2);
});

test("each destination starts clear of structures and water, in its own district", () => {
  for (const {x,z,heading,name} of destinations) {
    assert.equal(district(x,z),name);
    for(let i=-3; i<9; i++) {
      const a=x-i*Math.cos(heading), b=z-i*Math.sin(heading);
      assert.ok(!inWater(a,b,1.1) && !city.solids.blocked(a,b),name);
    }
  }
  assert.equal(city.solids.blocked(-1055,-564,165),true);
  assert.equal(city.solids.blocked(-1055,-564,300),false);
});

test("city streets form one connected network with clear driving lanes", () => {
  const reached = new Set([roads[0]]);
  for(const a of reached) {
    for(const b of roads) {
      if (a.alongX === b.alongX) continue;
      if (Math.abs(a.x-b.x) <= (a.alongX ? a : b).length/2 &&
          Math.abs(a.z-b.z) <= (a.alongX ? b : a).length/2) reached.add(b);
    }
  }
  assert.equal(reached.size,roads.length);
  for(const road of roads) {
    const center=laneCenter(road.alongX,road.alongX ? road.z:road.x);
    for (let i=-road.length/2;i<=road.length/2;i+=2) for (const side of [-4,-center,center,4]) {
      const x = road.x+(road.alongX ? i : side);
      const z = road.z+(road.alongX ? side : i);
      assert.ok(!inWater(x,z,1) && !city.solids.blocked(x,z), "Blocked lane at "+x+", "+z);
    }
  }
});

test("only bridge decks allow crossing water and the shoreline stays closed", () => {
  const x = (river.south + river.north)/2;
  for(const z of bridges) assert.equal(inWater(x,z,1.1),false);
  assert.equal(inWater(x,-580),true);
  assert.equal(inWater(0,harbor-1),true);
});

test("the assisted departure and city flyover clear the skyline", () => {
  for (const s of [depart(),flyover(260,-555)]) {
    const controls = new Set<never>();
    for (let i=0;i<75*60;i++) {
      advance(s,controls,1/60);
      assert.equal(city.solids.blocked(s.x,s.z,s.height,2),false);
      if (s.x < -2650) break;
    }
    assert.ok(s.x < strip.end && s.height>20);
  }
});

test("one wheel turn covers the same metres in the engine and city", () => {
  assert.ok(Math.abs(2*Math.PI*vehicleLayout.rollingRadius/unitsPerMetre - 2*Math.PI*tireRadiusMetres)<1e-8);
});
