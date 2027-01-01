import {test,type TestContext} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {indicatorState,lampFinishes,updateLights} from "../src/components/powertrain/roadLights";
import {distribution,roadBeams,highPattern,fogPattern} from "../src/components/powertrain/roadBeams";
import {unitsPerMetre as scale} from "../src/components/powertrain/layout";
import {lampLayout,fogLayout,lampSwitch} from "../src/city/fleet/lamps";
import {obstacles,home} from "../src/city/plan";
import {weatherFront} from "../src/city/weather/conditions";
import {reflections} from "../src/city/weather/reflections";
import {scenery} from "../src/city/scenery";
import {visitorBay} from "../src/city/aviation/farmGround";
import {gravelStart} from "../src/city/orchardEntry";
import {courtesyLight} from "../src/components/powertrain/vehicleLighting";
import {lampLimit,streetLamps} from "../src/city/streetLamps";

test("roadway lighting follows the lens, falls off behind it and respects a roof over the bonnet",()=>{
  const walls=obstacles();
  const bulbs=new Float32Array(lampLimit*4),rays=new Float32Array(lampLimit*4);
  const field=streetLamps([{x:-32,y:7.36,z:0,facing:1}],walls.beamReach);
  const sample=(x:number,z:number,h=0)=>field(x,h,z,2,0,bulbs,rays);
  assert.ok(sample(-32,3));
  assert.equal(bulbs[3],1);
  assert.deepEqual([...rays.slice(0,3)],[1,1,1]);
  assert.ok(sample(-32,-4) && bulbs[3]>0 && bulbs[3]<1);
  assert.ok(!sample(-32,-9) && !sample(-32,0,-2));
  assert.ok(sample(-6,0) && bulbs[3]>0 && bulbs[3]<1);
  assert.ok(!sample(-2,0));
  walls.add(-34,3,1.6,4,3.1,2.9);
  assert.ok(sample(-32,3));
  assert.deepEqual([...rays.slice(0,3)],[0,1,1]);
  walls.add(-32,1,12,.18,9);
  assert.ok(!sample(-32,3));
});

test("vehicle highlights on Library Street follow the block and fade behind the pole",()=>{
  const bulbs=new Float32Array(lampLimit*4),rays=new Float32Array(lampLimit*4);
  const field=streetLamps([{x:-995,y:7.34,z:-1424,facing:-1,alongZ:true}],()=>1);
  const sample=(x:number,z:number)=>field(x,0,z,0,-2,bulbs,rays);
  assert.ok(sample(-998,-1424));
  assert.equal(bulbs[3],1);
  assert.ok(sample(-996,-1398) && bulbs[3]>0 && bulbs[3]<1);
  assert.ok(!sample(-978,-1424) && !sample(-986,-1424));
  assert.ok(!sample(-995,-1394));
});

test("the map lamps follow the doors, hold after closing, then fade on a restart",()=>{
  for(const model of ["integra","sierra"] as const) {
    const light=courtesyLight(model);
    assert.equal(light(1,"Hood",false),0);
    assert.equal(light(.1,"FrontLeftDoor",false),.5);
    assert.equal(light(.1,"FrontLeftDoor",false),1);
    assert.equal(light(model==="integra" ? 29:17,undefined,false),1);
    assert.equal(light(.2,undefined,true),.5);
    assert.equal(light(.2,undefined,true),0);
    assert.equal(light(1,"RearRightDoor",true),1);
    assert.equal(light(1,undefined,false,false),0);
    assert.equal(light(.2,"FrontRightDoor",false),1);
    for(let i=0;i<32;i++)light(1,undefined,false);
    assert.equal(light(0,undefined,false),0);
  }
});

test("two foreground cores meet down the road at the actual low-beam mounting heights",()=>{
  for(const kind of ["integra","sierra"] as const) {
    const {frontZ,frontY}=lampLayout(kind);
    const sum=(x:number,d:number)=>distribution((x-frontZ)/d,-frontY/d)+distribution((x+frontZ)/d,-frontY/d);
    assert.ok(sum(frontZ,4.5)>2*sum(0,4.5));
    assert.ok(sum(0,4.5)>.1);
    assert.ok(sum(0,12)>sum(frontZ,12));
    assert.ok(sum(0,22)>sum(frontZ,22));
  }
  assert.equal(distribution(-.1,0),0);
  assert.ok(distribution(.2,0)>0);
  assert.equal(distribution(.2,.03),0);
});

test("projected LED map picks up the verge beyond 60 m without lifting the oncoming cutoff",()=>{
  const scene=new T.Scene(),rig=new T.Group();
  for(const kind of ["integra","sierra"] as const) {
    const lamps=roadBeams(scene,kind);
    const [right,,left]=lamps.root.children.filter(n=>n instanceof T.SpotLight);
    lamps.update(rig,1,false,false,()=>1);
    scene.updateMatrixWorld();
    // Inspect the actual 8-bit map through the projector. The target at
    // lens height in the facing lane should be dark even at this distance.
    for(const lamp of [right,left]){
      lamp.shadow.updateMatrices(lamp);
      const {data,width,height}=(lamp.map as T.DataTexture).image;
      const sample=(side:number,up:number)=>{
        const target=lamp.getWorldPosition(new T.Vector3());
        // The vehicle looks toward -X and its right lamp is on -Z.
        target.addScaledVector(new T.Vector3(-68,up,-side),scale);
        const uv=target.applyMatrix4(lamp.shadow.matrix);
        assert.ok(uv.z>0 && uv.z<1);
        return data[(Math.floor(uv.y*height)*width+Math.floor(uv.x*width))*4];
      };
      assert.equal(sample(-2.4,0),0);
      assert.ok(sample(2.4,-.55)>150);
      assert.ok(sample(2.4,-.55)>sample(-2.4,-.55)+80);
    }
    lamps.dispose();
  }
});

test("body pitch, a wall in one beam and reversed steering axes preserve lamp separation",()=>{
  const scene=new T.Scene(),rig=new T.Group(),walls=obstacles();
  const lights=roadBeams(scene,"integra");
  const [a,b,c,d]=lights.root.children.filter(n=>n instanceof T.SpotLight);
  assert.equal(a.map,c.map);
  const rigWidth=lampLayout("integra").frontZ;
  walls.add(-5,-rigWidth,.1,1,3);
  lights.update(rig,1,false,false,walls.beamReach);
  assert.ok(a.distance<4*scale && c.distance===100*scale);
  assert.ok(a.intensity>0 && c.intensity===a.intensity);
  const dim=b.color.r;
  lights.update(rig,1,true,false,walls.beamReach);
  assert.ok(b.color.r>dim*5 && d.color.r===b.color.r);
  const dark=b.color.b;
  rig.rotation.y=Math.PI/2;
  rig.userData.pitch=.12;
  lights.update(rig,0,true,true,walls.beamReach);
  assert.equal(a.intensity,0);
  assert.ok(b.color.b>dark*10);
  const left=c.getWorldPosition(new T.Vector3()),right=a.getWorldPosition(new T.Vector3());
  assert.ok(Math.abs(left.x-right.x-2*scale*rigWidth)<1e-6);
  assert.ok(left.y>b.getWorldPosition(new T.Vector3()).y);
  lights.dispose();
  assert.equal(scene.children.length,0);
});

function rainyStreet(t:TestContext) {
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const world=new T.Group();
  const draw=reflections(scenery(world,{value:1},weatherFront("Rain")));
  const mesh=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  return {draw,mesh};
}

test("wet glints track each actual housing, including the Sierra's asymmetric overhangs",t=>{
  const {draw:glints,mesh}=rainyStreet(t);
  const m=new T.Matrix4();
  for(const kind of ["integra","sierra"] as const) {
    const l=lampLayout(kind);
    const p={...home.truck,x:0,z:0,heading:Math.PI/2};
    glints(p,0,[],p,{kind,brake:true});
    for(let i=0;i<4;i++) {
      mesh.getMatrixAt(i,m);
      const v=new T.Vector3().setFromMatrixPosition(m);
      const sign=i<2 ? -1:1;
      const expected=i%2 ? [-l.backZ*sign,l.backY,l.back] : [-l.frontZ*sign,l.frontY,-l.front];
      assert.ok(v.distanceTo(new T.Vector3(...expected))<1e-5);
    }
    glints(p,0,[],p,{kind,brake:true,beam:"fog"});
    assert.equal(mesh.count,6);
    const f=fogLayout(kind)!;
    mesh.getMatrixAt(1,m);
    const first=new T.Vector3().setFromMatrixPosition(m);
    assert.ok(first.distanceTo(new T.Vector3(f.z,f.y,-f.front))<1e-5);
    glints(p,0,[],p,{kind,brake:true,beam:"high"});
    assert.equal(mesh.count,4);
  }
});

test("the farm drive receives light on its own mesh and hands back to asphalt at Southport",t=>{
  const {draw,mesh}=rainyStreet(t);
  const lights={kind:"integra",beam:"low",brake:true,reverse:true} as const;
  const yard={...home.truck,...visitorBay};
  draw(yard,0,[],yard,lights);
  assert.equal(mesh.count,0);
  assert.ok(!mesh.visible);
  const gate={...home.truck,x:gravelStart,z:-1150,heading:Math.PI};
  draw(gate,1,[],gate,lights);
  assert.ok(mesh.visible && mesh.count>=6);
  draw(yard,2,[],yard,lights);
  assert.ok(!mesh.visible);
});

test("a turn flashes on just its own side while braking and reversing in rain",t=>{
  const {draw,mesh}=rainyStreet(t),p={...home.truck,x:0,z:0,heading:Math.PI/2};
  const m=new T.Matrix4(),c=new T.Color();
  for(const kind of ["integra","sierra"] as const) {
    const beams=roadBeams(new T.Scene(),kind),rig=new T.Group();
    const [right,left]=beams.root.children.filter((n):n is T.SpotLight=>n instanceof T.SpotLight && n.name.endsWith("rear lamp"));
    const switches=indicatorState();
    function render() {
      beams.update(rig,1,true,true,()=>1,"auto",switches);
      draw(p,0,[],p,{kind,brake:true,reverse:true,...switches});
      const amber:number[]=[],white:number[]=[];
      for(let i=0;i<mesh.count;i++) {
        mesh.getMatrixAt(i,m);
        mesh.getColorAt(i,c);
        if(c.r>c.g && c.g>.1)amber.push(Math.sign(m.elements[12]));
        if(m.elements[14]>0 && c.b>c.r)white.push(m.elements[12]);
      }
      const z=kind==="sierra" ? .864:.52;
      assert.ok(white.length===2 && Math.abs(white[0]-z)<1e-5 && Math.abs(white[1]+z)<1e-5);
      return amber;
    }
    const count=kind==="sierra" ? 3:2;
    switches.select("left");
    assert.deepEqual(render(),Array(count).fill(-1));
    assert.ok(left.color.g>right.color.g && right.color.b>5 && right.color.r>8);
    switches.tick(.4,0);
    assert.deepEqual(render(),[]);
    assert.ok(left.color.equals(right.color));
    switches.select("right");
    assert.deepEqual(render(),Array(count).fill(1));
    assert.ok(right.color.g>left.color.g);
    switches.select("hazards");
    assert.equal(render().length,count*2);
    assert.ok(left.color.equals(right.color));
    beams.dispose();
  }
});

test("the high beam adds range above the cutoff and preserves the near field",()=>{
  assert.ok(highPattern(0,0)>.57);
  assert.ok(highPattern(-.2,0)<highPattern(0,0)*.1);
  assert.ok(highPattern(.2,0)>highPattern(-.2,0)); // retained shoulder light
  // An elevated sign about 6 m off axis at 20 m must survive 8-bit map quantization.
  assert.ok(255*highPattern(.30,.08)>2 && 255*highPattern(-.30,.08)>2);
  assert.equal(distribution(.30,.08),0);
  assert.ok(highPattern(0,-.18)*376>=distribution(0,-.18)*154);
  assert.equal(fogPattern(0,-.01),0);
  assert.ok(fogPattern(.47,-.087)>.53);
  const scene=new T.Scene(),rig=new T.Group();
  for(const kind of ["sierra","integra"] as const){
    const lamps=roadBeams(scene,kind),f=fogLayout(kind)!;
    const lights=lamps.root.children.filter(light=>light instanceof T.SpotLight);
    const [right,tail,left,,near,other]=lights;
    const low=right.map;
    lamps.update(rig,0,false,false,()=>1,"high");
    assert.notEqual(right.map,low);
    assert.equal(right.map,left.map);
    assert.equal(right.distance,(kind==="integra" ? 192:176)*scale);
    assert.ok(right.intensity>0 && tail.intensity>0);
    assert.equal(near.visible,false);
    const walls=obstacles();
    walls.add(-6,-f.z,.15,.41,.63);
    lamps.update(rig,0,false,false,walls.beamReach,"fog");
    assert.equal(left.distance,(kind==="integra" ? 100:94)*scale);
    assert.equal(right.map,low);
    assert.equal(near.map,other.map);
    assert.ok(near.visible && other.visible && near.distance<5*scale && other.distance===17*scale);
    assert.ok(near.position.y<right.position.y && near.position.z===-other.position.z);
    assert.ok(right.intensity>0 && left.intensity>0);
    lamps.update(rig,0,false,false,()=>1);
    assert.equal(near.visible,false);
    assert.equal(right.intensity+left.intensity+near.intensity+other.intensity,0);
    lamps.dispose();
    assert.equal(scene.children.length,0);
  }
});

test("dipping restores fog lamps with the Sierra ignition on and leaves other trims alone",()=>{
  const switchgear=lampSwitch(), lenses=lampFinishes();
  assert.equal(switchgear.mode("integra",false),"auto");
  switchgear.toggleFog();
  assert.equal(switchgear.mode("sierra",false),"low");
  assert.equal(switchgear.mode("integra",false),"fog");
  assert.equal(switchgear.mode("sierra",true),"fog");
  assert.equal(switchgear.mode("miata",true),"low");
  const show=()=>updateLights(lenses,{left:true,right:false},true,switchgear.mode("sierra",true));
  show();
  assert.ok(lenses.fogLamp.emissiveIntensity>0);
  const low=lenses.projector.emissiveIntensity;
  switchgear.toggleHigh();
  show();
  assert.equal(lenses.fogLamp.emissiveIntensity,0);
  assert.ok(lenses.projector.emissiveIntensity>low);
  assert.ok(lenses.leftSignal.emissiveIntensity>0 && lenses.reverseLamp.emissiveIntensity>0);
  switchgear.toggleHigh();
  assert.equal(switchgear.mode("sierra",true),"fog");
  switchgear.select("auto");
  assert.equal(switchgear.mode("sierra",true),"auto");
});
