import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { advance, flyover, newFlight } from "../src/aircraft/flight";
import { home } from "../src/city/plan";
import { junctions, signalCycle } from "../src/city/junctions";
import { lighting } from "../src/city/lighting";
import { cityTraffic } from "../src/city/mobility";
import { scenery } from "../src/city/scenery";
import { crowd } from "../src/city/people";
import { entrance } from "../src/city/motors/lot";
import { conditions, weatherFront, weather, setWeather, watchWeather, tireGrip } from "../src/city/weather/conditions";
import { rainfall } from "../src/city/weather/rain";
import { runwayWind } from "../src/city/aviation/windsock";
import { bay } from "../src/aircraft/gannet";
import { fleet } from "../src/city/fleet";
import { reflections } from "../src/city/weather/reflections";
import { center, groundAt } from "../src/city/highlands/route";
import { tireSpray } from "../src/city/weather/spray";
import { wetTracks } from "../src/city/weather/tracks";
import { forecourtRide } from "../src/city/forecourtRide";
import { exposure, tireExposure } from "../src/city/weather/shelter";
import { garages, orchard, terraces, worldPoint, floorY, rampY } from "../src/city/parking/sites";
import { canopyLights, pumpRoof, marketRoof } from "../src/city/fuel";
import { roadVelocity } from "../src/city/roadFrame";
import { stoppedTelemetry, unitsPerMetre, vehicleLayout } from "../src/components/powertrain/layout";
import { createPickup } from "../src/components/powertrain/pickup";
import { createIntegra } from "../src/components/powertrain/integra";
import { automaticWipers } from "../src/components/powertrain/wipers";
import { wiperMotor } from "../src/city/weather/wiperMotor";

const brush = new Proxy({}, { get: () => () => brush });
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});

test("weather changes propagate between flight and driving without changing the light setting",()=>{
  const events=new EventTarget();
  const stored=new Map([["port-alder.light","Sunset"],["port-alder.weather","Fog"]]);
  let writes=0;
  Object.assign(globalThis,{window:events,localStorage:{
    getItem:(key:string)=>stored.get(key),setItem:(key:string,value:string)=>{writes++;stored.set(key,value);}
  }});
  let changes=0;
  const stop=watchWeather(()=>changes++);
  assert.equal(weather(),"Fog");
  setWeather("Rain");
  assert.equal(stored.get("port-alder.light"),"Sunset");
  assert.equal(stored.get("port-alder.weather"),"Rain");
  const sync=(key:string)=>events.dispatchEvent(Object.assign(new Event("storage"),{key}));
  stored.set("port-alder.weather","invalid");
  sync("port-alder.light");
  assert.equal(weather(),"Rain");
  sync("port-alder.weather");
  assert.equal(weather(),"Clear");
  assert.equal(changes,2);
  assert.equal(writes,1);
  stop();
});

test("pavement stays wet as rain stops, dries, and does not disappear when climbing out",()=>{
  const light=lighting();
  const scene=new T.Scene(),fog=new T.FogExp2(0);
  scene.fog=fog;
  const fill=new T.HemisphereLight(), sun=new T.DirectionalLight();
  function sample(height=0) {
    light.step("Day",2,20,height);
    light.illuminate(scene,fill,sun);
    return fog.density;
  }
  const clear=sample();
  setWeather("Rain");
  const raining=sample();
  assert.ok(raining>clear*4 && light.lamps.value>.55);
  assert.equal(light.front.wet.value,1);
  assert.equal(sample(1100),clear);
  assert.equal(light.front.wet.value,1);
  setWeather("Fog");
  assert.ok(sample()>raining);
  assert.equal(light.front.rain.value,0);
  assert.ok(light.front.wet.value>.8);
  assert.equal(sample(550),clear);
  setWeather("Clear");
  light.step("Day",20);
  assert.equal(light.front.wet.value,0);
  assert.equal(light.lamps.value,0);
});

test("aircraft and replacement cars inherit drying streets without replacing shader uniforms",()=>{
  const source=weatherFront("Rain");
  source.step("Fog",1,3);
  const peer=weatherFront("Clear"),wet=peer.wet;
  assert.ok(peer.restore(source.snapshot()));
  assert.equal(peer.wet,wet);
  assert.equal(wet.value,.9375);
  for(const invalid of [{wet:NaN},{rain:-1},{fog:1},{wet:0}]) {
    assert.equal(peer.restore({...source.snapshot(),...invalid}),false);
  }
  peer.step("Fog",.2,3.2);
  source.step("Fog",.2,3.2);
  assert.deepEqual(peer.snapshot(),source.snapshot());
});

test("rain reduces ground braking without changing the forces in flight",()=>{
  function simulate(grip:number) {
    const s={...newFlight(),runway:true,speed:23};
    const air=flyover(-120,-360);
    air.brake=true;
    for(let i=0;i<720;i++) for(const p of [s,air]) advance(p,new Set(),1/90,1,grip);
    assert.equal(s.speed,0);
    return {distance:-s.x,air};
  }
  const dry=simulate(tireGrip(0)),rain=simulate(tireGrip(1));
  assert.ok(rain.distance>dry.distance*1.25);
  assert.deepEqual(rain.air,dry.air);
});

test("NPCs reduce speed progressively in rain and fog while tire travel follows the lane",()=>{
  const distance=conditions.map(condition=>{
    const sim=cityTraffic(),front=weatherFront(condition);
    const stationary=sim.cars.find(c=>c.lane.length-c.distance>55 && c.speed>6)!;
    const from={...stationary};
    for(let i=0;i<50;i++) sim.step(.05,i*.05,home.truck,undefined,front);
    assert.ok(Math.abs(Math.hypot(stationary.x-from.x,stationary.z-from.z)-stationary.odometer)<1e-5);
    return sim.cars.reduce((sum,c)=>sum+c.odometer,0);
  });
  assert.ok(distance[0]>distance[1] && distance[1]>distance[2]);
});

test("the 27R wind cone and rain change direction without teleporting the fabric or drops",()=>{
  const field=new T.Group(),light=lighting(),{front}=light;
  const socks=runwayWind(field,light,()=>{});
  const shower=rainfall(field,front);
  const rain=field.getObjectByName("Port Alder precipitation") as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  const phase=rain.material.uniforms.breeze.value as T.Vector4;
  const station=field.children.find(g=>g.position.z===300-bay.length && g.position.x<0)!;
  const sleeve=station.children[1] as T.Mesh<T.BufferGeometry>;
  const update=(time:number)=>{
    socks(0,300-bay.length,time);
    shower(0,0,time,0);
  };
  front.wind.x=5;front.wind.z=0;
  update(80);
  const east=phase.z;
  assert.ok(station.visible && Math.cos(sleeve.rotation.y)>.99);
  front.wind.x=-5;
  update(80.01);
  assert.ok(Math.abs(phase.z-east+.05)<1e-8);
  assert.ok(Math.cos(sleeve.rotation.y)>.98);
  update(83);
  assert.ok(Math.cos(sleeve.rotation.y)<-.99 && phase.x===-5);
  const fabric=sleeve.geometry;
  fabric.computeBoundingBox();
  const reach=fabric.boundingBox!.max.x;
  front.wind.x=0;
  update(86);
  fabric.computeBoundingBox();
  assert.ok(fabric.boundingBox!.max.x<reach-.5 && fabric.boundingBox!.min.y> -4.8);
  socks(0,4000,87);
  assert.ok(!station.visible);
});

test("rain wraps around the camera, not the pilot; dry weather has no live glint or rain draw calls",()=>{
  const world=new T.Group(),front=weatherFront("Rain");
  const city=scenery(world,{value:1},front);
  const shower=rainfall(world,front), puddles=reflections(city);
  const rain=world.getObjectByName("Port Alder precipitation") as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  const glints=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const car={...home.truck,x:0,z:0};
  const driver={kind:"integra",brake:true} as const;
  shower(0,0,1,0);
  shower(1,0,1.1,0);
  assert.ok(rain.visible && rain.geometry.instanceCount>5000);
  assert.ok(rain.material.uniforms.speed.value.x>0);
  shower(1000,1000,1.2,1100);
  assert.ok(!rain.visible && !rain.material.uniforms.speed.value.length());
  puddles(car,1,[],car,driver);
  assert.ok(glints.visible && glints.count===4);
  const lens=new T.Matrix4();
  glints.getMatrixAt(0,lens);
  assert.ok(lens.elements[12]<-2);
  assert.ok(glints.geometry.getAttribute("beam").getX(0)<0);
  front.step("Clear",20,21);
  shower(0,0,21,0);
  puddles(car,21,[],car,driver);
  assert.ok(!glints.visible && !rain.visible);
});

test("paired traffic lights follow the grade at both detail ranges and stay off on parked cars",()=>{
  const flow=cityTraffic(),group=new T.Group(),lamps={value:1};
  const draw=fleet(group,[{x:0,z:0,heading:0}],lamps,undefined,undefined,weatherFront("Rain"));
  const lights=group.getObjectByName("Traffic running lights") as T.InstancedMesh;
  const vehicle={...flow.cars.find(c=>c.motion && c.motion.pitch>.06)!,braking:false};
  const eye={...home.truck,x:vehicle.x,z:vehicle.z-26,height:vehicle.floor!};
  draw([vehicle],eye,0);
  assert.equal(lights.count,4);
  assert.ok(lights.visible && (lights.material as T.Material).depthTest);
  const at=(i:number)=>new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(lights.instanceMatrix.array,i*16));
  const head=at(0).lerp(at(1),.5),tail=at(2).lerp(at(3),.5);
  assert.ok(at(0).distanceTo(at(1))>1 && at(2).distanceTo(at(3))>1);
  assert.ok(head.y>tail.y && head.z>tail.z);
  const intensity=()=>lights.instanceColor!.getX(2);
  const cruising=intensity();
  vehicle.braking=true;
  draw([vehicle],{...eye,z:vehicle.z-122},1);
  assert.ok(at(0).lerp(at(1),.5).equals(head) && intensity()>cruising);
  // On level pavement, each virtual source is the corresponding live lens
  // minus the small vertical separation used for the contact shadow.
  const flat={...vehicle,x:0,z:0,floor:0,heading:.47,motion:undefined};
  const street={...eye,x:0,z:-26,height:0};
  draw([flat],street,1);
  const wet=reflections(scenery(group,lamps,weatherFront("Rain")),draw.signals,draw.lenses);
  wet(street,1,[flat],street);
  const streaks=group.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  for(const [i,index] of [2,0,3,1].entries()) {
    const m=new T.Matrix4();
    streaks.getMatrixAt(index,m);
    assert.ok(at(i).distanceTo(new T.Vector3().setFromMatrixPosition(m))<.01);
  }
  draw([],{...home.truck,x:0,z:0},2);
  assert.equal(lights.count,0);
  lamps.value=0;
  draw([vehicle],eye,3);
  assert.ok(!lights.visible);
});

test("wet lamp reflections follow the strips of the first descent and leave the enclosed decks dry",()=>{
  const world=new T.Group(),draw=reflections(scenery(world,{value:1},weatherFront("Rain")));
  const mesh=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const {portal,descent}=(mesh.material as T.ShaderMaterial).uniforms;
  const lights={kind:"sierra",brake:true} as const;
  for(const garage of garages.filter(g=>!g.private && !g.above)) {
    const p={...home.truck,...worldPoint(garage,9,1.65),height:rampY(garage,1,9)};
    draw(p,2,[],p);
    const streetLights=mesh.count;
    draw(p,2,[],p,lights);
    assert.ok(mesh.visible && mesh.count===streetLights+4 && mesh.geometry.drawRange.count>6);
    assert.equal(portal.value.x,garage.x);
    assert.equal(portal.value.y,garage.z);
    for(const [u,height] of descent.value.entries())
      assert.ok(Math.abs(height-rampY(garage,1,u))<1e-6);
    const below={...p,height:floorY(garage,2)};
    draw(below,3,[],below,lights);
    assert.ok(!mesh.visible && !mesh.count);
    const street={...p,...worldPoint(garage,-12,9),height:0};
    draw(street,4,[],street,lights);
    assert.ok(mesh.visible && mesh.count>=4 && !portal.value.z);
    assert.equal(mesh.geometry.drawRange.count,6);
  }
});

test("wet lamp reflections follow the local grade above 30 metres and fade from the air",()=>{
  const world=new T.Group();
  const draw=reflections(scenery(world,{value:1},weatherFront("Rain")));
  const glints=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const z=3101,x=center(z)-2,height=groundAt(x,z);
  const truck={...home.truck,x,z,height};
  const lights={kind:"sierra",brake:true} as const;
  draw(truck,2,[],truck,lights);
  assert.ok(height>30 && glints.visible && glints.count===4);
  const grade=(glints.material as T.ShaderMaterial).uniforms.grade.value;
  assert.ok(Math.abs(grade.y-height)<1e-6 && Math.abs(grade.z)>.001);
  assert.ok(Math.abs(grade.y+(z+1-grade.x)*grade.z-groundAt(x,z+1))<1e-6);
  draw({...truck,height:height+50},2,[],truck,lights);
  assert.ok(!glints.visible && !glints.count);
});

test("a lamp streak across the Westview approach follows the grade into the level junction",()=>{
  const world=new T.Group();
  const draw=reflections(scenery(world,{value:1},weatherFront("Rain")));
  const mesh=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const {grade,elevations}=(mesh.material as T.ShaderMaterial).uniforms;
  for(const z of [1318,1300.5,1280.1,1261,1318]) {
    const x=-997.23,p={...home.truck,x,z,height:groundAt(x,z)};
    draw(p,2,[],p,{kind:"sierra",brake:true});
    if(z===1261) {
      assert.equal(mesh.geometry.drawRange.count,6);
      continue;
    }
    assert.ok(mesh.geometry.drawRange.count>6);
    const rows=elevations.value;
    for(let d=0;d<30;d+=.5) {
      const i=(z-d)/4-Math.floor(grade.value.x/4)+(rows.length-1)/2,j=Math.floor(i);
      const h=rows[j]+(i-j)*(rows[j+1]-rows[j]);
      assert.ok(Math.abs(h-groundAt(x,z-d))<1e-5);
    }
  }
});

test("rain reflects both Library Street signals at the active lenses, including a pedestrian hold",()=>{
  const world=new T.Group();
  const draw=reflections(scenery(world,{value:1},weatherFront("Rain")));
  const glints=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const n=junctions.find(j=>j.x===-1000 && j.z===-420)!;
  const eye={...home.truck,x:n.x,z:n.z+40};
  const m=new T.Matrix4(),color=new T.Color();
  for(const hold of [false,true]) {
    draw(eye,signalCycle-n.offset+18,[],eye,undefined,hold ? new Set([n.index]):undefined);
    const offsets=[];
    for(let i=0;i<glints.count;i++) {
      glints.getMatrixAt(i,m);
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(m);
      // The adjacent signals on Market share this Z coordinate.
      if(Math.abs(x-n.x)>8 || Math.abs(z-n.z+8.76)>.001)continue;
      glints.getColorAt(i,color);
      assert.equal(color.r>color.g,hold);
      assert.ok(Math.abs(y-(hold ? 6.71:5.55))<.001);
      offsets.push(Math.round((x-n.x)*100));
    }
    assert.deepEqual(offsets.sort((a,b)=>a-b),[72,355]);
  }
});

test("the Sierra rolls onto dry concrete one axle at a time, reversing the spray source in reverse",()=>{
  const {x,z,length}=pumpRoof;
  const axles={front:vehicleLayout.frontAxleX/unitsPerMetre,rear:vehicleLayout.rearAxleX/unitsPerMetre,
    half:vehicleLayout.wheelCenterZ/unitsPerMetre};
  assert.equal(exposure(marketRoof.x,marketRoof.z),0);
  assert.equal(exposure(x+length/2,z),1);
  assert.ok(Math.abs(exposure(x+length/2-1.4,z)-.5)<1e-10);
  assert.equal(tireExposure(x,z,Math.PI/4,axles),0);
  const car={...home.truck,x:x+length/2-1.7,z:z-2.8,heading:0};
  assert.equal(tireExposure(car.x,car.z,car.heading,axles),.5);
  const world=new T.Group(),show=tireSpray(world,weatherFront("Rain"));
  const spray=world.getObjectByName("Tire spray") as T.Mesh<T.InstancedBufferGeometry>;
  show(car,[],car,{kind:"sierra",velocity:7},axles);
  assert.equal(spray.geometry.instanceCount,2);
  assert.ok(Math.abs(spray.geometry.attributes.origin.getX(0)-car.x-axles.rear)<.0001);
  show(car,[],car,{kind:"sierra",velocity:-7},axles);
  assert.equal(spray.geometry.instanceCount,0);
  car.x=x-length/2;
  show(car,[],car,{kind:"sierra",velocity:-7},axles);
  assert.ok(Math.abs(spray.geometry.attributes.origin.getX(0)-car.x-axles.front)<.0001);
});

test("garage grip and spray follow the axles down the ramp and clear on the underground deck",()=>{
  const wheels={front:-1.25,rear:2.52,half:.84};
  for(const g of garages) {
    const {x,z}=worldPoint(g,10,1.6);
    const heading=g.private ? Math.PI:-Math.PI/2;
    assert.equal(tireExposure(x,z,heading,wheels,g.base),1);
    assert.equal(tireExposure(x,z,heading,wheels,floorY(g,1)),0);
  }
  const roof=terraces[0],p=worldPoint(roof,28,1);
  assert.equal(tireExposure(p.x,p.z,0,wheels,floorY(roof,roof.levels)),1);
  const world=new T.Group(),show=tireSpray(world,weatherFront("Rain"));
  const spray=world.getObjectByName("Tire spray") as T.Mesh<T.InstancedBufferGeometry>;
  const car={...home.truck,...worldPoint(orchard,10,1.6),heading:-Math.PI/2,height:rampY(orchard,1,10),pitch:-Math.atan(.2)};
  const wet=tireExposure(car.x,car.z,car.heading,wheels,car.height,car.pitch);
  function plume(velocity:number) {
    show(car,[],car,{kind:"sierra",velocity},wheels);
    return spray.geometry.attributes.travel.getW(0);
  }
  const forward=plume(6),back=plume(-6);
  assert.ok(forward>wet && wet>back && Math.abs((forward+back)/2-wet)<1e-6);
  assert.ok(spray.geometry.attributes.roadSlope.getX(0)<car.height);
  car.height=floorY(orchard,1);
  car.pitch=0;
  plume(6);
  assert.equal(spray.geometry.instanceCount,0);
  assert.equal(spray.visible,false);
});

test("water carried in on the tread follows the four tyres and dries after parking",()=>{
  const world=new T.Group(),front=weatherFront("Clear");
  const mark=wetTracks(world,front);
  const ride=forecourtRide({front:-1.37,rear:1.37,half:.78});
  const car={...home.truck,x:0,z:pumpRoof.z-2.8,heading:0,height:0};
  const tire={speed:4,radius:.322,lateral:0,slip:0,brakeSlip:0,bump:0,gravel:false,cabin:false};
  function roll(x:number) {
    car.x=pumpRoof.x+x;
    front.clock.value+=.05;
    mark({...tire,apron:ride(car,.05,4)});
  }
  for(let i=0;i<=80;i++)roll(16-i*.2);
  assert.equal(world.children.length,0);
  front.wet.value=1;
  roll(0);
  assert.equal(world.children.length,0);
  for(let i=0;i<=80;i++)roll(16-i*.2);
  const tracks=world.getObjectByName("Wet tyre tracks at Alder Fuel") as T.Mesh<T.InstancedBufferGeometry>;
  const {startEdge,endEdge,transfer}=tracks.geometry.attributes;
  const n=tracks.geometry.instanceCount;
  assert.ok(tracks.visible && n>100 && n<=320);
  const sides=new Set<number>();
  let arrival=0,centre=0;
  for(let i=0;i<n;i++) {
    const u=startEdge.getX(i);
    sides.add(Math.round(startEdge.getY(i)*100));
    assert.ok(Math.abs(u-endEdge.getX(i)-.2)<.00001);
    assert.ok(Math.abs(Math.abs(endEdge.getW(i))-.095)<.00001);
    if(u>8 && u<10)arrival=Math.max(arrival,transfer.getY(i));
    if(Math.abs(u)<1)centre=Math.max(centre,transfer.getY(i));
  }
  assert.deepEqual(sides,new Set([-358,-202]));
  assert.ok(arrival>.25 && centre<arrival*.3);
  for(let i=0;i<40;i++)roll(0);
  roll(-9);
  assert.equal(tracks.geometry.instanceCount,n,"parked wheels and teleports leave no stroke");
  mark();
  assert.ok(tracks.visible,"the walker can inspect the parked car’s tracks");
  front.clock.value+=25;
  mark();
  assert.ok(!tracks.visible && tracks.geometry.instanceCount===0);
});

test("wet approaches reflect the twenty separate Alder Fuel fixtures at their actual height",()=>{
  const world=new T.Group(),draw=reflections(scenery(world,{value:1},weatherFront("Rain")));
  const glints=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const car={...home.truck,x:pumpRoof.x+23,z:pumpRoof.z};
  draw(car,1,[],car);
  const beams=glints.geometry.getAttribute("beam");
  const positions=new Set<string>(),m=new T.Matrix4();
  for(let i=0;i<glints.count;i++) {
    glints.getMatrixAt(i,m);
    const [x,y,z]=m.elements.slice(12,15);
    if(Math.abs(y-canopyLights.y)<.001) {
      assert.ok(Math.abs(beams.getX(i)*2-canopyLights.length)<1e-6);
      assert.ok(Math.abs(beams.getY(i)*2-canopyLights.width)<1e-6);
      assert.equal(beams.getZ(i),0,"use a rectangular diffuser");
      positions.add([x,z.toFixed(2)].join("/"));
    }
  }
  for(const dz of canopyLights.rows)for(const side of [-1,1])for(let i=-2;i<=2;i++)
    assert.ok(positions.has([pumpRoof.x+i*canopyLights.spacing,(pumpRoof.z+side*dz).toFixed(2)].join("/")));
});

test("tire spray trails the moving axle in either rolling gear and stops on dry roads",()=>{
  const world=new T.Group(),front=weatherFront("Rain");
  const show=tireSpray(world,front);
  const spray=world.getObjectByName("Tire spray") as T.Mesh<T.InstancedBufferGeometry>;
  const {origin,travel}=spray.geometry.attributes;
  const driver={...home.truck,x:0,z:0,heading:0};
  const draw=(speed:number,rollingGear:"D"|"R")=>{
    const velocity=roadVelocity({...stoppedTelemetry,vehicleSpeed:speed,rollingGear});
    show(driver,[],driver,{kind:"integra",velocity});
    return spray.geometry.instanceCount;
  };
  assert.equal(draw(0,"D"),0);
  for(const gear of ["D","R"] as const) {
    assert.equal(draw(8,gear),2);
    const sign=gear==="D" ? 1:-1;
    assert.ok(spray.visible && sign*origin.getX(0)>1 && sign*travel.getX(0)===-1);
    assert.equal(travel.getZ(0),8);
    assert.ok(origin.getY(0)*origin.getY(1)<0);
  }
  const npc={...cityTraffic().cars[0],x:10,z:4,heading:Math.PI/2,speed:12};
  show(driver,[npc,{...npc,x:100}],driver);
  assert.equal(spray.geometry.instanceCount,2);
  assert.ok(origin.getY(0)<npc.z && travel.getY(0)===1);
  front.step("Clear",1,1);
  assert.equal(draw(8,"D"),2);
  front.step("Clear",16,17);
  assert.equal(draw(8,"D"),0);
  assert.ok(!spray.visible);
});

test("spray scatters the lamps on the trailing axle and tracks braking on each car",()=>{
  const world=new T.Group(),lamps={value:0};
  const show=tireSpray(world,weatherFront("Rain"),{sky:{value:new T.Color()},lamps,pools:new T.Texture()});
  const spray=world.getObjectByName("Tire spray") as T.Mesh<T.InstancedBufferGeometry>;
  const {roadSlope}=spray.geometry.attributes;
  const player={...home.truck,x:0,z:0};
  const other={...cityTraffic().cars[0],x:11,z:2,speed:9,braking:true};
  function roll(velocity:number,brake=false){
    show(player,[other],player,{kind:"integra",velocity,brake,beam:"auto"});
    assert.equal(spray.geometry.instanceCount,4);
    for(const i of [0,2])assert.equal(roadSlope.getZ(i),roadSlope.getZ(i+1));
    return [roadSlope.getZ(0),roadSlope.getZ(2)];
  }
  const [day,stop]=roll(9);
  assert.equal(day,0);
  lamps.value=1;
  other.braking=false;
  const [rear,traffic]=roll(9);
  assert.ok(rear>0 && rear<stop && rear===traffic);
  assert.equal(roll(9,true)[0],stop);
  assert.ok(roll(-5,true)[0]<0,"the front axle sees the headlights in reverse");
});

test("rain motors change speed at park, finish the return under shelter and pause in mist",()=>{
  for(const truck of [false,true]){
    const {motion:m,update}=wiperMotor(truck);
    const low=truck ? 38:40,high=truck ? 56:60;
    update(1,.1,true);
    assert.equal(m.cpm,low);
    for(let i=0;i<11;i++)update(1,.1,true,undefined,18);
    assert.equal(m.turns,1);
    assert.equal(m.cpm,low);
    for(let i=0;i<6;i++)update(1,.1,true,undefined,18);
    assert.equal(m.cpm,high);
    assert.equal(m.turns,2);
    update(0,.02,true);
    assert.ok(m.water>.9 && m.phase>0);
    for(let i=0;i<60;i++)update(0,.05,true);
    assert.deepEqual([m.water,m.phase,m.turns,m.cpm],[0,0,4,0]);
    for(let i=0;i<40;i++)update(.2,.05,true);
    assert.deepEqual([m.turns,m.phase,m.cpm],[6,0,0]);
    for(let i=0;i<40;i++)update(.2,.05,true);
    assert.ok(m.cpm===low && m.phase>0);
    for(let i=0;i<40;i++)update(1,.05,false);
    assert.deepEqual([m.turns,m.phase,m.cpm],[8,0,0]);
  }
});

test("both wipers follow the curved pane within millimetres and park after the last sweep",()=>{
  for(const [root,scale] of [[createIntegra().root,1],[createPickup().truck,unitsPerMetre]] as const) {
    const pane=root.getObjectByName("Windshield") as T.Mesh;
    const drive=automaticWipers(root)!;
    const v=new T.Vector3(),center=new T.Vector3(),toward=new T.Vector3(.69,-.76,0).normalize();
    for(const name of ["DriverWiper","PassengerWiper"]) {
      const blade=root.getObjectByName(name) as T.Mesh;
      for(let i=0;i<=24;i++) {
        drive.update(1,0,0,true,Math.acos(1-2*i/24)/(2*Math.PI));
        for(let h=0;h<20;h+=3) {
          center.set(0,0,0);
          for(let k=0;k<6;k++) center.add(blade.getVertexPosition(h*7+k,v));
          center.multiplyScalar(1/6);
          const hit=new T.Raycaster(center,toward).intersectObject(pane)[0];
          assert.ok(hit && hit.distance/scale>.005 && hit.distance/scale<.009);
        }
      }
      drive.update(0,1,.1,true);
      assert.ok(drive.phase>.5);
      drive.update(0,2,1,true);
      assert.equal(drive.phase,0);
      drive.update(1,3,.1,false);
      assert.equal(drive.phase,0);
      drive.update(1,4,.2,true);
      assert.ok(drive.phase>0);
    }
  }
});

test("walkers open modelled umbrellas but runners, seated guests and showroom visitors do not",()=>{
  const city=scenery(new T.Group(),{value:1},weatherFront("Rain"));
  const people=crowd(city);
  const model=city.world.getObjectByName("Pedestrian umbrellas") as T.InstancedMesh;
  const person={x:0,z:0,facing:0,id:3,walking:true};
  const draw=()=>{
    people.begin();
    people.draw({...person,coffee:true},1,true);
    people.draw({...person,running:true},1,true);
    people.draw({...person,walking:false,seated:true},1,true);
    people.draw({...person,x:entrance.x,z:entrance.z-1},1,true);
    people.finish();
    return model.count;
  };
  assert.equal(draw(),1);
  assert.ok(Array.from(model.geometry.attributes.normal.array).every(Number.isFinite));
  city.front.step("Clear",2,3);
  assert.equal(draw(),0);
});
