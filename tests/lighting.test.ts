import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { lighting, skyDome } from "../src/city/lighting";
import { timeOfDay, times, setTimeOfDay, watchTime } from "../src/city/timeOfDay";
import { weather, setWeather } from "../src/city/weather/conditions";
import { approachLights, thresholds } from "../src/aircraft/approach";
import { stopway,strip } from "../src/aircraft/flight";
import { fleet } from "../src/city/fleet";
import { bodies, streetBodies, parkedId } from "../src/city/fleet/specs";
import { cityTraffic } from "../src/city/mobility";
import { home } from "../src/city/plan";
import { unitsPerMetre } from "../src/components/powertrain/layout";

test("paused cameras finish light and weather transitions, then rest while pavement dries",()=>{
  const originalTime=timeOfDay(), originalWeather=weather();
  try {
    setTimeOfDay("Day");
    setWeather("Clear");
    const light=lighting();
    assert.equal(light.transitioning(),false);
    assert.equal(light.daylight,1);
    light.step("Day",0,0,0,.5);
    assert.equal(light.daylight,.5);
    light.step("Day",0,0,0,1);
    assert.equal(light.daylight,0);
    setTimeOfDay("Sunset");
    assert.equal(light.transitioning(),true);
    light.step("Sunset",2);
    assert.equal(light.transitioning(),false);
    const sunset=light.daylight;
    assert.ok(sunset>0 && sunset<1);
    setWeather("Rain");
    assert.equal(light.transitioning(),true);
    light.step("Sunset",1);
    assert.equal(light.transitioning(),true);
    light.step("Sunset",1);
    assert.equal(light.transitioning(),false);
    assert.ok(light.daylight>0 && light.daylight<sunset);
    setWeather("Fog");
    assert.equal(light.transitioning(),true);
    light.step("Sunset",2);
    assert.ok(light.front.wet.value>0);
    assert.equal(light.transitioning(),false);
    light.step("Night",2);
    assert.equal(light.daylight,0);
  } finally {
    setTimeOfDay(originalTime);
    setWeather(originalWeather);
  }
});

test("road and reversing cameras clip behind the overcast horizon and reopen as it clears",()=>{
  const original=weather();
  try {
    setWeather("Clear");
    const light=lighting(),driver=new T.PerspectiveCamera(58,2,.55),mirror=new T.PerspectiveCamera(64,1,.4);
    function advance(dt:number) {
      light.step("Night",dt);
      for(const eye of [driver,mirror])light.roadLens(eye,unitsPerMetre);
      assert.equal(driver.far,mirror.far);
      return driver.far/unitsPerMetre;
    }
    assert.equal(advance(2),14000);
    const full=driver.projectionMatrix.clone();
    setWeather("Rain");
    assert.equal(advance(1),14000);
    const transition=advance(.25),rain=advance(1);
    assert.ok(14000>transition && transition>rain && rain>1200 && rain<1250);
    setWeather("Fog");
    const fog=advance(2);
    assert.ok(fog>light.hazeDepth && fog<420);
    for(const eye of [driver,mirror]){
      const depth=(z:number)=>new T.Vector3(0,0,-z*unitsPerMetre).project(eye).z;
      assert.ok(depth(400)<1 && depth(425)>1);
    }
    setWeather("Clear");
    assert.equal(advance(2),14000);
    assert.ok(full.equals(driver.projectionMatrix));
    assert.equal(mirror.near,.4);
    assert.equal(driver.near,.55);
  } finally {setWeather(original);}
});

test("a change in the other simulator tab updates one scene without writing it back",()=>{
  const events=new EventTarget();
  let value="Night",writes=0,updates=0;
  Object.assign(globalThis,{window:events,localStorage:{
    getItem:()=>value,setItem:(_:string,s:string)=>{value=s;writes++;}
  }});
  const stop=watchTime(()=>updates++);
  assert.equal(timeOfDay(),"Night");
  setTimeOfDay("Day");
  assert.equal(updates,1);
  assert.equal(value,"Day");
  const change=()=>events.dispatchEvent(Object.assign(new Event("storage"),{key:"port-alder.light"}));
  value="Sunset";
  change();
  assert.equal(timeOfDay(),"Sunset");
  assert.equal(updates,2);
  value="bad";
  change();
  assert.equal(timeOfDay(),"Day");
  assert.equal(writes,1);
  stop();
  value="Night";
  change();
  assert.equal(timeOfDay(),"Day");
  assert.equal(updates,3);
});

test("a switch can be reversed mid-transition; illumination agrees in metre and scaled worlds",()=>{
  const light=lighting(), dome=skyDome(light);
  light.step("Day",2);
  light.step("Night",.2);
  const initial=light.sky.phase.value;
  assert.ok(initial>0 && initial<1);
  light.step("Day",.1);
  assert.ok(light.sky.phase.value>0 && light.sky.phase.value<initial);
  const sun=new T.DirectionalLight(), fill=new T.HemisphereLight();
  const scene=new T.Scene(), fog=new T.FogExp2(0);
  scene.fog=fog;
  let previous=-1;
  for(const t of times) {
    light.step(t,2);
    assert.ok(light.lamps.value>previous);
    previous=light.lamps.value;
    sun.target.position.set(-495,2.2,810);
    light.illuminate(scene,fill,sun);
    const c=sun.position.clone().sub(sun.target.position);
    const density=fog.density;
    light.illuminate(scene,fill,sun,unitsPerMetre);
    assert.ok(sun.position.clone().sub(sun.target.position).distanceTo(c.multiplyScalar(unitsPerMetre))<1e-7);
    assert.ok(c.normalize().distanceTo(dome.material.uniforms.direction.value)<1e-7);
    assert.ok(Math.abs(density-fog.density*unitsPerMetre)<1e-9);
    assert.ok(fog.color.equals(dome.material.uniforms.haze.value));
  }
  assert.equal(light.lamps.value,1);
  light.step("Day",2);
  assert.equal(light.lamps.value,0);
});

test("both runway ends have paired identifiers, directional touchdown bars and reciprocal guidance",()=>{
  const group=new T.Group();
  approachLights(group,{value:1});
  const mesh=group.getObjectByName("Runway 18/36 lights") as T.InstancedMesh;
  const optic=mesh.geometry.attributes.optic;
  assert.equal(mesh.count,optic.count);
  assert.equal(group.children.length,2);
  const row=Array.from({length:mesh.count},(_,i)=>{
    const m=new T.Matrix4(), color=new T.Color();
    mesh.getMatrixAt(i,m);
    mesh.getColorAt(i,color);
    return {x:m.elements[12],z:m.elements[14],s:optic.getY(i),angle:optic.getZ(i),red:color.g<.15};
  });
  for(const {x,approach:s} of thresholds) {
    const end=s>0 ? stopway.south:stopway.north;
    const pad=row.filter(p=>(p.x-x)*s>0);
    assert.ok(pad.every(p=>p.red && p.s===-s));
    assert.deepEqual(pad.filter(p=>p.x===end).map(p=>p.z),Array.from({length:21},(_,i)=>-30+3*i));
    for(const side of [-1,1])assert.ok(pad.some(p=>p.z===side*strip.halfWidth && p.x===x+s*15));
    const bank=row.filter(p=>p.s===s && p.angle>0);
    assert.equal(bank.length,4);
    // The lenses sit 0.48 m in front of the 325 m station.
    assert.ok(bank.every(p=>Math.abs((x-p.x)*s-324.52)<.001));
    assert.deepEqual(bank.map(p=>p.z*s-strip.halfWidth),[34,26,18,10]);
    const whites=(a:number)=>bank.filter(p=>p.angle<Math.tan(a*Math.PI/180)).length;
    assert.deepEqual([2,2.68,3,3.32,4].map(whites),[0,1,2,3,4]);
    for(const facing of [s,-s]){
      const lights=row.filter(p=>p.x===x-s && p.s===facing && p.red===(facing!==s));
      assert.deepEqual(lights.map(p=>p.z),Array.from({length:21},(_,i)=>-30+3*i));
    }
    for(const side of [-1,1]) {
      const lights=row.filter(p=>p.angle===0 && p.s===s && p.z*side>0);
      const beacons=lights.filter(p=>Math.abs(p.z)>strip.halfWidth);
      assert.equal(beacons.length,1);
      assert.ok(Math.abs(beacons[0].x-x)<1);
      assert.ok(Math.abs(Math.abs(beacons[0].z)-strip.halfWidth-12.192)<.001);
      const bars=lights.filter(p=>Math.abs(p.z)<strip.halfWidth &&
        Math.abs(x-p.x)>2 && Math.abs(x-p.x)<(strip.start-strip.end)/2);
      const count=Math.floor((strip.start-strip.end)/2/30.48);
      assert.equal(bars.length,count*3);
      for(let i=1;i<=count;i++){
        const bar=bars.filter(p=>Math.abs((x-p.x)*s-30.48*i)<.001);
        assert.deepEqual(bar.map(p=>Math.round(p.z*side*1000)).sort(),[11430,12954,14478]);
      }
    }
    const center=row.filter(p=>p.s===s && p.z===0 && Math.abs(x-p.x)>2);
    assert.ok(center.length>=100);
    for(const lens of center) {
      const remaining=strip.start-strip.end-Math.abs(x-lens.x);
      if(remaining<300) assert.ok(lens.red);
      if(remaining>=900) assert.ok(!lens.red);
    }
  }
});

test("traffic uses its existing lamp pass and keeps parked cars unpowered",()=>{
  const world=new T.Group();
  const draw=fleet(world,[home.truck],{value:1});
  for(const kind of [...Object.keys(bodies),...Object.keys(streetBodies)]) {
    const pair=draw.signals(kind as keyof typeof bodies|keyof typeof streetBodies)!;
    assert.ok(pair && pair.front.x<-1 && pair.rear.x>1,kind);
    assert.ok(pair.front.z>.4 && pair.rear.z>.4,kind);
  }
  const batches=world.children.filter(m=>m instanceof T.InstancedMesh && m.geometry.attributes.lens) as T.InstancedMesh[];
  assert.equal(batches.length,Object.keys(bodies).length+Object.keys(streetBodies).length);
  for(const m of batches) {
    const {lens,position}=m.geometry.attributes;
    assert.ok(lens.array.some((k,i)=>k===3 && position.getX(i)<-1.3));
  }
  const testCar={...cityTraffic().cars[0],...home.truck,braking:false};
  draw([testCar],home.truck,0);
  const status=batches.flatMap(m=>Array.from({length:m.count},(_,i)=>m.instanceColor!.getX(i)));
  assert.deepEqual(status.sort(),[-1,0]);
  for(const [t,expected] of [[0,1],[.5,0]]) {
    draw([],home.truck,t,undefined,parkedId(0));
    const colors=batches.find(m=>m.count)!.instanceColor!;
    assert.deepEqual([colors.getX(0),colors.getY(0),colors.getZ(0)],[-1,expected,expected]);
  }
});
