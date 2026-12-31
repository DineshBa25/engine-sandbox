import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {accessible,center,course,edge,groundAt,heightsSign,lodge,roadWidth,stops,summit,trailStart,walkingHint} from "../src/city/highlands/route";
import {ridgeMap,ridgeReading} from "../src/city/highlands/dashboard";
import {houseKit} from "../src/city/highlands/houseKit";
import {buildGarden} from "../src/city/highlands/veranda/garden";
import {buildGlasshouse} from "../src/city/highlands/glasshouse";
import {plots} from "../src/city/highlands/estates/lots";
import {bay} from "../src/city/highlands/estates/coachHouse";
import {flightAt,launchPoint,duration,drifting,fleetSize} from "../src/city/highlands/balloons/flight";
import {balloonTour} from "../src/city/highlands/balloons/ride";
import {upper,flight,skyFlight,rooftop} from "../src/city/highlands/floors";
import {bowl,chair,table,perch,positions as songbirds} from "../src/city/highlands/terrace/plan";
import {basin} from "../src/city/highlands/koi";
import {arch,pond} from "../src/city/highlands/lotus/plan";
import {lanterns} from "../src/city/highlands/lotus";
import {base,walks,places,foyer,gallery,spa,estateFloor,type Waypoint} from "../src/city/highlands/guide/places";
import {guidance} from "../src/city/highlands/guide/route";
import {walkingSurface} from "../src/city/highlands/floors";
import {parkingBlocked} from "../src/city/parking/layout";
import {doorTrack,foyerFace} from "../src/city/parking/cabPlan";
import {villa} from "../src/city/parking/sites";
import {liftPrompt} from "../src/city/parking/access";
import {cinemaSeats} from "../src/city/highlands/cinema/screening";
import {soundtrack} from "../src/city/highlands/cinema/soundtrack";
import {spaBlocked} from "../src/city/parking/spa/plan";
import {nectar,valve,centre,first,last} from "../src/city/highlands/orchid/plan";
import {pier,stair,terraceHeight} from "../src/city/highlands/landing/plan";
import {surveyCabins} from "../src/city/highlands/landing/quays";
import {berth,cruise,cruisePose,jetty,length} from "../src/city/highlands/landing/cruise";
import {at,boarding,bearing,track,ascent,distance,travel,period,run,cable,towers,platformClearance} from "../src/city/highlands/tram/line";
import {aerialTour} from "../src/city/highlands/tram/ride";
import {canStand,peakLens} from "../src/city/highlands/tram/terrace";
import {terraceLens} from "../src/city/highlands/telescope";
import {acts,formation,fleet,interval} from "../src/city/highlands/observatory/formations";
import {chimes} from "../src/city/highlands/observatory/music";
import {pieces,offset,tray,seat as watchSeat} from "../src/city/highlands/timepieces/plan";
import {chronograph,moonPhase,reading} from "../src/city/highlands/timepieces/complications";
import {ladder,pool} from "../src/city/highlands/swim";
import {grill,stools,cookTime} from "../src/city/highlands/cookout/plan";
import {ballRadius,poolShot} from "../src/city/highlands/interiors/break";
import {match as poolMatch,tableX,tableZ,ballY} from "../src/city/highlands/billiards/match";
import {lens,lookDown,pointCue} from "../src/city/highlands/billiards/lens";
import {occluded} from "../src/city/highlands/interiors/visibility";
import {chairs} from "../src/city/highlands/interiors/banquet";
import {estates} from "../src/city/highlands/heights";
import {forestFloor} from "../src/city/highlands/forestFloor";
import {buildTerrain} from "../src/city/highlands/terrain";
import {wilderness} from "../src/city/highlands/trail";
import {trailBoards,warnings} from "../src/city/highlands/warnings";
import {guideLens,guidePanel,highwayEdges,highwayOffset,passBay,passTurn} from "../src/city/highlands/highway";
import {atTrailhead} from "../src/city/highlands/trailhead";
import {scenery} from "../src/city/scenery";
import {streetNetwork} from "../src/city/streets";
import {districts} from "../src/city/districts";
import {directions} from "../src/city/navigation";
import {home} from "../src/city/plan";
import {unitsPerMetre,vehicleLayout} from "../src/components/powertrain/layout";
import {walkingCamera,streetSession} from "../src/city/walk";
import type {createCity} from "../src/city/world";

const handlers={addEventListener(){},removeEventListener(){}};
let marks=0;
const mark=()=>{marks++;};
const brush:any=new Proxy(()=>brush,{get:(_,key)=>key==="width" ? 8:key==="fillRect" ? mark:brush});
Object.assign(globalThis,{window:handlers,Path2D:class{},document:{createElement:()=>({getContext:()=>brush})}});
const city=scenery(new T.Group());
streetNetwork(city);
districts(city);
const ridgePaint:number[]=[],ridgeIntervals:number[]=[];
const ridgeFloor=forestFloor();
function assembleRidge() {
  const ridge=buildTerrain(city,ridgeFloor);
  let lastCount=city.world.children.length,lastStep=0;
  for(let i=0;;i++) {
    marks=0;
    const step=ridge.next();
    if(marks)ridgePaint.push(marks);
    if(step.done)return step.value;
    if(city.world.children.length!==lastCount) {
      ridgeIntervals.push(i-lastStep);
      lastStep=i;
      lastCount=city.world.children.length;
    }
  }
}
const view=assembleRidge(),forest=wilderness(city,ridgeFloor);
estates(city);
// Reuse the gameplay fixture. Record when each group first appears without
// depending on wall time, machine speed or a particular total step count.
const sections=["Great room / flame","Infinity edge / rippling water","Cedar spa / steam",
  "Roof garden / lavender beds","Roof garden / citrus","Garden pavilion / shade",
  "Koi garden / maple, stone lanterns and lily pond","Waterfall / spray","Roof garden / lantern pavilion",
  "Sky lounge / shoal","Billiards / pendants","Glasshouse / garden wing",
  "Garden balcony / rose arbours and sun chairs","Garden balcony / pouring",
  "Alder / ice divide","Alder / boathouses",
  "Lake Alder / mountain firs"];
const builtAt=new Map<string,number>();
function assembleHouse() {
  const building=buildGlasshouse(city);
  for(let i=0;;i++) {
    const step=building.next();
    if(step.done)return step.value;
    for(const name of sections) {
      if(!builtAt.has(name) && city.world.getObjectByName(name))builtAt.set(name,i);
    }
  }
}
const house=assembleHouse();

test("three floors share one two-channel linear contact and lamp map",()=>{
  const field=house.lighting.field.value;
  assert.ok(field instanceof T.CanvasTexture);
  assert.deepEqual([field.image.width,field.image.height],[1024,2304]);
  assert.equal(field.format,T.RGFormat);
  assert.equal(field.type,T.UnsignedByteType);
  assert.equal(field.colorSpace,T.NoColorSpace);
  assert.equal(field.flipY,false);
  assert.equal(field.anisotropy,4);
  assert.ok(field.generateMipmaps);
});

test("the ridge yields during painting and between rows of every detailed tile",()=>{
  assert.equal(ridgePaint.reduce((a,b)=>a+b,0),76072);
  assert.ok(Math.max(...ridgePaint)<=1600);
  const tiles=city.world.children.filter((m):m is T.Mesh=>
    m instanceof T.Mesh && (m.name==="Ridge Highway / Cedar Pass" || m.name==="Ridge skyline"));
  assert.equal(tiles.length,38);
  assert.equal(ridgeIntervals.length,tiles.length);
  for(const [i,tile] of tiles.entries()){
    assert.equal(tile.userData.far,!!(i%2));
    assert.equal(tile.geometry.attributes.position.count,tile.geometry.attributes.normal.count);
    assert.equal(tile.geometry.attributes.position.count,tile.geometry.attributes.roadOffset.count);
    if(tile.userData.far)continue;
    assert.ok(ridgeIntervals[i]>1);
    assert.equal(tile.material.map.version,1);
    assert.equal(tile.material.map,tiles[0].material.map);
    assert.equal(tile.material.map.wrapT,T.RepeatWrapping);
  }
});

test("Cedar Pass branches clear the road and terrain across the playable shoulders",()=>{
  const m=new T.Matrix4(),p=new T.Vector3();
  let trees=0,near=0,batches=0,gap=Infinity,clearance=Infinity;
  for(const group of city.world.children) {
    if(!group.name.startsWith("Cedar Pass / "))continue;
    for(const mesh of group.children) {
      if(!(mesh instanceof T.InstancedMesh) || !mesh.material.vertexColors)continue;
      batches++;
      assert.ok(mesh.geometry.index.count<=76*3);
      const points=mesh.geometry.attributes.position;
      const tips=[];
      for(let j=0;j<points.count;j++) {
        if(Math.hypot(points.getX(j),points.getZ(j))>.03)tips.push(j);
      }
      assert.ok(tips.length);
      trees+=mesh.count;
      for(let i=0;i<mesh.count;i++) {
        mesh.getMatrixAt(i,m);
        p.setFromMatrixPosition(m);
        if(Math.abs(p.x-center(p.z))-roadWidth(p.z)>54)continue;
        near++;
        for(const j of tips) {
          p.fromBufferAttribute(points,j).applyMatrix4(m);
          gap=Math.min(gap,Math.abs(p.x-center(p.z))-roadWidth(p.z));
          clearance=Math.min(clearance,p.y-groundAt(p.x,p.z));
        }
      }
    }
  }
  assert.deepEqual({trees,batches,near},{trees:5288,batches:48,near:2403});
  assert.ok(gap>=1,`road edge gap ${gap} m`);
  assert.ok(clearance>0,`lowest branch ${clearance} m above ground`);
});

test("fir detail changes beyond the roadside cell without moving trunks or replacing the canopy map",()=>{
  const trees=city.world.getObjectByName("Ridge Highway / Douglas-firs") as T.InstancedMesh;
  const middle=Number(trees.parent!.name.split("/ ")[1]);
  const near=trees.geometry,mat=trees.material as T.MeshLambertMaterial;
  const bases=trees.instanceMatrix.array.slice();
  assert.equal(mat.map!.image.width,1024);
  assert.ok(mat.alphaTest>0);
  forest(middle+340);
  assert.equal(trees.geometry,near);
  forest(middle+341);
  assert.equal(trees.parent!.visible,true);
  assert.ok(trees.geometry.index!.count<near.index!.count*.5);
  assert.equal(trees.material,mat);
  assert.deepEqual(trees.instanceMatrix.array,bases);
  forest(middle);
  assert.equal(trees.geometry,near);
});

test("trees, shrubs and rocks leave the route boards in view around bends",()=>{
  const ray=new T.Raycaster();
  for(const [z,name] of trailBoards) {
    forest(z);
    const sign=city.world.getObjectByName("Cedar Pass / "+z)!.getObjectByName(name)!;
    const plants=city.world.children.filter(g=>g.name.startsWith("Cedar Pass / ") &&
      Math.abs(Number(g.name.split("/ ")[1])-z)<175).flatMap(g=>g.children.filter(o=>
        o instanceof T.InstancedMesh || o.name==="Ridge Highway / salal and wildflowers"));
    assert.ok(plants.length);
    for(const gap of z<trailStart ? [10,30,60]:[6,18,25]) {
      const sample=z-gap,x=center(sample)-(sample<trailStart ? highwayOffset(sample):0);
      const eye=new T.Vector3(x,groundAt(x,sample)+1.35,sample);
      for(let i=-4;i<=4;i++) {
        const delta=sign.position.clone().sub(eye);
        delta.x+=i*.495;
        ray.far=delta.length();
        ray.set(eye,delta.normalize());
        assert.equal(ray.intersectObjects(plants,false).length,0,name+" at "+gap+" m");
      }
    }
  }
});

test("Alder Heights keeps the entrance visible above the planted banks with room to turn",()=>{
  const {z,offset}=heightsSign,x=center(z)-offset;
  forest(z);
  const sign=city.world.getObjectByName("Alder Heights / lakeside entrance")!;
  const plants=city.world.children.filter(g=>g.name.startsWith("Cedar Pass / ") && g.visible)
    .flatMap(g=>g.children.filter(o=>o instanceof T.InstancedMesh || o.name==="Ridge Highway / salal and wildflowers"));
  const ray=new T.Raycaster();
  for(const distance of [12,25,40,60]){
    const v=z-distance,u=center(v)-highwayOffset(v);
    const eye=new T.Vector3(u,groundAt(u,v)+1.19,v);
    for(const dx of [-2,-1,0,1,2]){
      const delta=sign.position.clone().add(new T.Vector3(dx,-.43,0)).sub(eye);
      ray.far=delta.length();
      ray.set(eye,delta.normalize());
      assert.equal(ray.intersectObjects(plants,false).length,0,"driver "+distance+" m");
    }
  }
  assert.match(walkingHint({x,z:z-3}),/^Alder Heights/);
  for(const s of [-1,1]){
    assert.ok(city.solids.blocked(x+s*2.49,z,groundAt(x,z),.22));
    assert.ok(groundAt(center(1584)+s*32,1584)>groundAt(center(1584),1584)+.5);
    for(let v=1576;v<1644;v++)
      assert.ok(!city.solids.blocked(center(v)+s*6.6,v,groundAt(center(v),v),1.34));
  }
});

test("the near slope and the opposite verge stay in the mirror when the driver looks uphill",()=>{
  const at=1575,x=center(at)-2;
  const camera=(sign:number)=>{
    const lens=new T.PerspectiveCamera(57,1.65,.1,1900);
    lens.position.set(x,groundAt(x,at)+1.61,at);
    lens.lookAt(x,groundAt(x,at+36*sign)+1.61,at+36*sign);
    return lens;
  };
  const front=camera(1),back=camera(-1);
  const slope=city.world.children.find(m=>m.name==="Ridge Highway / Cedar Pass" &&
    Math.abs(m.userData.middle-at)<150) as T.Mesh;
  const verge=city.world.getObjectByName("Cedar Pass / 1568")!.getObjectByName("Ridge Highway / salal and wildflowers") as T.Mesh;
  function draw(a?:T.Camera,b?:T.Camera){
    city.view.defer();
    view(at);forest(at);
    city.view.prepare(a,b);
    return [slope,verge].map(m=>new Set(m.geometry.index!.array.slice(0,m.geometry.drawRange.count)));
  }
  const all=draw(),forward=draw(front),behind=draw(back),both=draw(front,back);
  for(let i=0;i<2;i++){
    assert.ok(forward[i].size>0 && behind[i].size>0 && forward[i].size<all[i].size);
    assert.deepEqual(both[i],new Set([...forward[i],...behind[i]]));
  }
  assert.deepEqual(draw(),all);
});

test("cancelling the highway atlas never exposes unfinished terrain",()=>{
  const target=scenery(new T.Group()),count=target.world.children.length;
  const work=buildTerrain(target);
  for(let i=0;i<6;i++)assert.equal(work.next().done,false);
  work.return(()=>{});
  assert.equal(target.world.children.length,count);
});

test("the entire Glasshouse collection is painted before the city is ready",()=>{
  const art=["Study / plate 1","Study / plate 2","Study / plate 3",
    "Billiards / combed baize","Alder at dusk / lacquer triptych","Alder Hillclimb / 1968"];
  const pictures=house.room.children.filter((m):m is T.Mesh=>
    m instanceof T.Mesh && (art.includes(m.name) || [4.877,-4.875].includes(m.position.z) && m.material.map));
  const maps=pictures.map(m=>m.material.map);
  assert.deepEqual(maps.map(m=>m.image.width).sort((a,b)=>a-b),[720,720,1024,1280,1280,1408,1420,1536]);
  for(const m of maps) {
    assert.equal(m.version,1);
    assert.equal(m.colorSpace,T.SRGBColorSpace);
    assert.equal(m.anisotropy,4);
  }
  assert.ok(house.artwork.paint().next().done);
  for(const [n,m] of pictures.entries()) {
    assert.equal(m.onBeforeRender,T.Mesh.prototype.onBeforeRender);
    assert.equal(m.material.map,maps[n]);
  }
});

test("interrupted room construction never publishes a half-painted texture",()=>{
  for(const cancel of [true,false]) {
    const kit=houseKit(scenery(new T.Group()));
    const paper=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial());
    const layers:number[]=[];
    kit.artwork.add(paper,48,32,function* (){
      try {
        layers.push(1); yield;
        layers.push(2); yield;
        layers.push(3);
      } finally {layers.push(4);}
    });
    assert.ok(kit.room.children.includes(paper));
    const job=kit.artwork.paint();
    assert.equal(paper.material.map,null);
    assert.ok(!job.next().done);
    assert.deepEqual(layers,[1]);
    assert.equal(paper.material.map,null);
    if(cancel) {
      job.return();
      assert.deepEqual(layers,[1,4]);
      assert.equal(paper.material.map,null);
    } else {
      assert.ok(!job.next().done);
      assert.equal(paper.material.map,null);
      assert.ok(!job.next().done);
      assert.deepEqual(layers,[1,2,3,4]);
      assert.equal(paper.material.map.image.width,48);
      assert.ok(job.next().done);
    }
  }
});

test("estate and lakeside construction can be interrupted between large assemblies",()=>{
  assert.deepEqual([...builtAt.keys()],sections);
  assert.equal(new Set(builtAt.values()).size,sections.length);
});
const {blocked}=city.solids;

test("the six hillside garages have separate visitor bays connected to the driveway",()=>{
  const models=new Set();
  for(const {name,side,d,z} of plots){
    const face=d-bay.face,mid=face+bay.length/2;
    const [car]=city.parking.filter(v=>Math.abs(v.z-z-bay.centre)<4 && Math.abs(v.x+1000-side*mid)<1);
    assert.ok(car?.display,name);
    models.add(car.display);
    const h=groundAt(car.x,car.z),open=2*(z+bay.centre)-car.z;
    assert.ok(Math.abs(car.floor!-h-.06)<.01);
    assert.ok(blocked(car.x,car.z,h,.21));
    assert.ok(blocked(-1000+side*(face+7.45),open,h,.23));
    const cross=face-4.28;
    for(let u=8;u<cross;u+=.22)assert.ok(!blocked(-1000+side*u,z,h,1.2),name+" approach");
    for(let v=z;v>=open;v-=.22)assert.ok(!blocked(-1000+side*cross,v,h,1.2),name+" turn");
    for(let u=cross;u<face+5.44;u+=.23)assert.ok(!blocked(-1000+side*u,open,h,1.2),name+" visitor bay");
  }
  assert.equal(models.size,6);
});

test("the approach promenade clears the water walls and keeps the driveway open",()=>{
  const y=groundAt(lodge.x,lodge.z);
  const at=(u:number,v:number,r=.39)=>blocked(lodge.x+u,lodge.z+v,y,r);
  for(const s of [-1,1]){
    assert.ok(at(-21.92,s*11.16) && at(-21.22,s*20.916));
    for(let i=0;i<=100;i++)assert.ok(!at(-24.39,s*i*.254));
    for(let i=0;i<11;i++)assert.ok(!at(-25+i*.637,s*3.04,1.29));
    const pos={x:lodge.x-24.39,z:lodge.z+s*11.16,height:y};
    assert.match(walkingHint(pos),s<0 ? /^Motor gallery/:/^Glasshouse/);
  }
  const water=house.root.getObjectByName("Alder Heights / water curtains") as T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  house.update(lodge,26);
  assert.equal(water.material.uniforms.time.value,26);
});

test("villa culling respects open doorways and the full stairwell, including from below",()=>{
  const box=(x:number,y:number,z:number)=>new T.Box3(new T.Vector3(x,y,z),new T.Vector3(x+1,y+1,z+1));
  const eye=new T.Vector3(6,1.78,0);
  assert.ok(occluded(eye,box(5,1,9)));
  assert.ok(!occluded(eye,box(18,1,9)));
  assert.ok(occluded(eye,box(6,5,1)));
  assert.ok(!occluded(eye,box(6,6,-6)));
  eye.set(14,6.25,1);
  assert.ok(occluded(eye,box(19,.12,-2)));
  const obj=house.room.getObjectByName("Sky lounge / cocktail counter")!;
  const camera=new T.PerspectiveCamera(67,1.65,.02,1250);
  camera.position.copy(house.root.position).add(new T.Vector3(1,1.77,0));
  camera.rotation.y=-Math.PI/2;
  house.view.prepare(camera);
  assert.equal(obj.visible,false);
  camera.position.y+=upper;
  house.view.prepare(camera);
  assert.equal(obj.visible,true);
  house.view.prepare();
});

test("the suite mirrors only render in view, and the bath, linen shades and closet can reverse mid-travel",()=>{
  const mirror=house.room.getObjectByName("Suite / paired mirrors")!;
  const water=house.room.getObjectByName("Suite / water")!;
  const stream=house.room.getObjectByName("Suite / tap")!;
  const linen=house.room.getObjectByName("Suite / motorized linen") as T.InstancedMesh;
  const panel=house.room.getObjectByName("Suite / pocket panel")!;
  const camera=new T.PerspectiveCamera(63,1.57,.02,1200);
  camera.position.copy(house.root.position).add(new T.Vector3(17.616,1.77,-8.4));
  house.view.prepare(camera);
  assert.ok(!mirror.visible);
  camera.rotation.y=Math.PI;
  house.view.prepare(camera);
  assert.ok(mirror.visible);
  camera.position.y+=upper;
  house.view.prepare(camera);
  assert.ok(!mirror.visible);
  house.view.prepare();
  const motor=(z:number)=>house.actions.find(a=>a.z===lodge.z+z && a.label.startsWith("Suite /"))!;
  const bath=motor(-7.24);
  const toggle=(on:boolean)=>{
    for(const a of house.actions)if(a.label.startsWith("Suite /"))a.switch(on);
  };
  const advance=(start:number,count:number)=>{
    for(let i=1;i<=count;i++)house.update(lodge,start+i*.1);
  };
  const drop=(i:number)=>{
    const m=new T.Matrix4();
    linen.getMatrixAt(i,m);
    return m.elements[5];
  };
  toggle(true);
  advance(0,5);
  assert.ok(water.visible && stream.visible && water.position.y<.4);
  assert.ok(panel.position.z<0 && panel.position.z>-1.1);
  for(let i=0;i<6;i++)assert.ok(drop(i)>.15 && drop(i)<1);
  toggle(false);
  advance(.5,7);
  assert.ok(!water.visible && !stream.visible);
  assert.equal(Math.abs(panel.position.z),0);
  toggle(true);
  advance(1.2,52);
  assert.ok(!stream.visible && water.visible && water.position.y>.66);
  assert.ok(panel.position.z<-1.1);
  for(let i=0;i<6;i++)assert.ok(drop(i)>3.6);
  bath.switch(false);
  advance(6.4,5);
  assert.ok(!stream.visible && water.visible && water.position.y<.62);
  toggle(false);
  advance(6.9,36);
  assert.ok(!water.visible);
});

test("billiards: the cue hits a stationary rack, balls separate and slow regardless of frame rate",()=>{
  function play(fps:number){
    const shot=poolShot();
    shot.rack(true);shot.advance(.15);
    assert.equal(shot.balls[1].vx,0);
    assert.ok(shot.balls[0].x>-.26);
    for(let i=1;i<=fps*14;i++)shot.advance(i/fps);
    for(const b of shot.balls)if(!b.sunk){
      assert.ok(Math.abs(b.x)<1.66-ballRadius && Math.abs(b.z)<.89-ballRadius);
      assert.equal(Math.hypot(b.vx,b.vz),0);
    }
    assert.ok(shot.balls.some(b=>b.sunk||Math.abs(b.z)>.33));
    return shot.balls;
  }
  assert.deepEqual(play(12),play(60));
});

test("overhead cue follows the same point on the baize in portrait, square and widescreen",()=>{
  const game=poolMatch();
  game.playing=true;
  for(const aspect of [.42,.64,.91,1.6,2.4]){
    const camera=new T.PerspectiveCamera(lens(aspect),aspect,.1,100);
    const floor=groundAt(lodge.x,lodge.z)+upper;
    lookDown(camera,floor);
    camera.updateMatrixWorld();
    const cue=game.shot.balls[0];
    for(const [x,z] of [[-1.64,.9],[1.64,-.9],[.6,.4],[-1.35,-.64]]){
      const point=new T.Vector3((lodge.x+tableX+x)*unitsPerMetre,
        vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+(floor+ballY)*unitsPerMetre,
        (lodge.z+tableZ+z)*unitsPerMetre).project(camera);
      assert.ok(Math.abs(point.x)<.93 && Math.abs(point.y)<.78);
      pointCue(game,aspect,point.x,-point.y);
      assert.ok(Math.abs(game.angle-Math.atan2(z-cue.z,x-cue.x))<1e-7);
    }
  }
});

test("the hillclimb case, sofa and coffee table leave the billiard room walkable",()=>{
  const height=groundAt(lodge.x,lodge.z)+upper;
  const at=(x:number,z:number)=>blocked(lodge.x+x,lodge.z+z,height,.29);
  assert.ok(at(8.65,5.78) && at(4.88,7.92) && at(4.1,6.1));
  assert.ok(house.room.getObjectByName("Alder Hillclimb / 1968"));
  for(let x=3;x<13.12;x+=.06)assert.ok(!at(x,6.956),"clearance at x="+x);
  for(let z=6.97;z<10.89;z+=.06)assert.ok(!at(7.233,z),"clearance at z="+z);
});

test("pool: predict first contact, gate shots, replace a scratched cue, clear and replay",()=>{
  const game=poolMatch(),{balls,sound}=game.shot;
  game.shoot();
  assert.equal(game.strokes,0);
  game.playing=true;
  assert.equal(game.guide().hit,balls[1]);
  game.shoot();game.shoot();game.reset();
  assert.equal(game.strokes,1);
  game.advance(17);
  assert.ok(game.cleared>0 && sound.collision>0 && sound.pocket>0 && sound.rail>0);
  game.confirming=true;
  game.shoot();
  assert.equal(game.strokes,1);
  game.reset();
  Object.assign(balls[0],{x:0,z:.48});
  Object.assign(balls[1],{x:-1.18,z:0});
  game.aim(0,.85);game.shoot();game.advance(17);
  assert.equal(game.scratches,1);
  assert.ok(!balls[0].sunk && balls[0].x>balls[1].x);
  for(const b of balls.slice(2))b.sunk=true;
  Object.assign(balls[1],{x:0,z:.62});
  Object.assign(balls[0],{x:0,z:.1});
  game.adjust(0,-12);
  game.aim(0,.8);game.shoot();game.advance(17);
  assert.equal(game.cleared,15);
  assert.match(game.message,/Cleared/);
  game.shoot();assert.equal(game.strokes,2);
  game.reset();
  assert.equal(game.strokes+game.scratches+game.cleared,0);
  assert.ok(balls.every(b=>!b.sunk));
});

test("dashboard follows the ridge with no destination and reverses the road grade on the return trip",()=>{
  assert.equal(ridgeReading(-1002,1240,Math.PI/2),undefined);
  assert.equal(ridgeReading(-1002,1438,Math.PI/2),"Hwy 8   11 m   +12%");
  assert.equal(ridgeReading(-998,1438,-Math.PI/2),"Hwy 8   11 m   -12%");
  assert.match(ridgeReading(-1000,summit,0)!,/Forest Rd 8.*307 m/);
  assert.equal(ridgeReading(lodge.x,lodge.z,0),undefined);
  const path:number[][]=[],names:string[]=[];
  const mock=new Proxy({
    canvas:{width:640,height:310},
    beginPath:()=>path.push([NaN,NaN]),
    moveTo:(a:number,b:number)=>path.push([a,b]),
    lineTo:(a:number,b:number)=>path.push([a,b]),
    fillText:(s:string)=>names.push(s),
  },{get:(obj,key)=>Reflect.get(obj,key)??(()=>{})}) as unknown as CanvasRenderingContext2D;
  for(const z of [1640,2916,trailStart,5280,summit]) {
    path.length=0;
    ridgeMap(mock,center(z),z,Math.PI/2,1.63);
    assert.ok(path.some(([a,b],i)=>{
      if(!i)return false;
      const [u,v]=path[i-1];
      return u>=-z && a<=-z && u>a && Math.abs(v+(b-v)*(-z-u)/(a-u)-center(z))<.35;
    }),"missing road at "+z);
  }
  assert.ok(names.includes("Glasshouse") && names.includes("Alder Creek"));
  names.length=0;
  ridgeMap(mock,-1002,1640,Math.PI/2,1.63,stops[1]);
  assert.ok(!names.includes("Glasshouse"));
});

test("Ridge Highway connects to a clear, graded two-way forest drive with a bridge and turnaround",()=>{
  assert.equal(groundAt(-1000,edge),0);
  assert.ok(groundAt(-1000,summit)>300);
  for(let z=1240;z<=summit;z+=.5) {
    const x=center(z),h=groundAt(x,z);
    const slope=Math.abs(groundAt(center(z+1),z+1)-h);
    assert.ok(slope<.237,"grade at "+z+": "+slope);
    const lane=z>4480 ? 0:3.55;
    const direction=Math.atan2(center(z+1)-center(z-1),2);
    for(const d of [-1,1]) for(const a of [-2.6,0,2.6]) {
      const px=x+d*lane+a*Math.sin(direction),pz=z+a*Math.cos(direction);
      assert.ok(accessible(px,pz) && !blocked(px,pz,groundAt(px,pz),1.2),"obstacle at "+px+" / "+pz);
    }
  }
  const trace=course(trailStart,summit);
  assert.ok(Math.max(...trace.map(p=>p.x))-Math.min(...trace.map(p=>p.x))>80);
  assert.ok(roadWidth(summit)>14);
  for(const d of stops) assert.ok(!blocked(d.x,d.z,groundAt(d.x,d.z),1.2));
});

test("the Cedar Pass pull-off leaves the return loop, driving lanes and path to the map clear",()=>{
  const {offset,halfWidth,halfLength,z}=passBay;
  assert.ok(z-halfLength>passTurn.z+passTurn.radius+4);
  for(let v=z-halfLength;v<=z+halfLength;v+=.2){
    assert.ok(offset-halfWidth>highwayEdges(v).outer+.6);
    assert.ok(offset+halfWidth<roadWidth(v)-.12);
    const x=center(v)-offset;
    assert.ok(!blocked(x,v,groundAt(x,v),1.38));
  }
  const approach=(x:number,z:number)=>({...home.truck,x,z,height:groundAt(x,z)});
  for(let v=4507.8;v<=4514;v+=.2){
    const p=approach(-1011.54,v);
    assert.ok(!blocked(p.x,p.z,p.height,.39));
  }
  const p=approach(-1011.54,4514);
  assert.equal(atTrailhead(p)?.action,"Read trail guide");
  for(const aspect of [320/568,390/844,768/1024,844/390]){
    const front={...p,heading:0};
    const lens=guideLens(front,aspect);
    assert.ok(2*aspect*(p.x-guidePanel.x)*Math.tan(lens*Math.PI/360)>guidePanel.width);
    assert.equal(guideLens({...front,heading:Math.PI/2},aspect),72);
    assert.equal(guideLens({...front,x:front.x+3},aspect),72);
  }
  assert.equal(atTrailhead({...p,height:0}),undefined);
  assert.equal(atTrailhead({...p,x:-1014}),undefined);
  assert.ok(blocked(-1013.36,4514,p.height,.32));
  const bench=atTrailhead(approach(-1012.22,4507.9))?.place;
  assert.ok(bench && blocked(bench.stool.x,bench.stool.z,p.height,.32));
  const sign=city.world.getObjectByName("Cedar Pass / Forest Road 8 guide") as T.Mesh<T.PlaneGeometry,T.MeshLambertMaterial>;
  const lamps=city.lamps.value;
  forest(z);
  const day=sign.material.emissiveIntensity;
  city.lamps.value=1;forest(z);
  assert.ok(sign.material.emissiveIntensity>day+.5);
  city.lamps.value=lamps;forest(edge);
  assert.ok(!sign.parent!.visible);
});

test("Highway 8 signposts stay on the shoulder with the reflective face towards traffic",()=>{
  const faces:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>[]=[];
  city.world.traverse(o=>{
    if(o instanceof T.Mesh && o.name==="Highway 8 signs and delineators")faces.push(o);
  });
  assert.equal(new Set(faces.map(f=>f.material.map)).size,1);
  for(const [z,side,kind] of warnings) {
    const x=center(z)+side*(roadWidth(z)+1.04);
    assert.ok(blocked(x,z,groundAt(x,z),.2),kind);
    assert.ok(faces.some(({geometry})=>{
      const {position,normal}=geometry.attributes;
      for(let i=0;i<position.count;i+=4) {
        if(Math.abs(position.getX(i)-position.getX(i+1))<.6)continue;
        if(Math.abs((position.getZ(i)+position.getZ(i+1))/2-z)<.1 && normal.getZ(i)*side>.9)return true;
      }
      return false;
    }),kind);
  }
});

test("simulated tire and pedestrian elevations agree with the visible mesh at and off the road",()=>{
  const down=new T.Raycaster();
  const roads=city.world.children.filter(m=>m.name==="Ridge Highway / Cedar Pass");
  for(const z of [1295,1710,2106,3036.7,4432.18,4524,4592.3,4701.17,4989.3,5557.74,5738.1,6200,6652]) {
    view(z);
    for(const u of [-25,-10,-1,-.73,.82,1.44,3,11,20]) {
      const x=center(z)+u;
      down.set(new T.Vector3(x,800,z),new T.Vector3(0,-1,0));
      const hit=down.intersectObjects(roads.filter(t=>t.visible),false)[0];
      assert.ok(hit && Math.abs(hit.point.y-groundAt(x,z))<.004,"height at "+z+" / "+u);
    }
  }
  view(-420);forest(-420);house.update(home.truck,0);
  assert.ok(!house.root.visible && !house.room.visible);
  assert.ok(!city.world.children.some(o=>o.visible && (o.name.startsWith("Cedar Pass") || o.name.startsWith("Ridge Highway"))));
});

test("city directions follow the winding road out, reach the destinations and return to town",()=>{
  for(const d of stops) {
    const guide=directions(d.name);
    guide.update(home.truck);
    assert.ok(guide.state.metres>1400);
    if(d.z>edge) assert.ok(guide.state.points.some(p=>p.z>=d.z-12));
    guide.update(d);
    assert.equal(guide.state.instruction,"Arrived");
  }
  const guide=directions("Market Street");
  guide.update(stops[3]);
  assert.ok(guide.state.metres>4800);
  guide.update(home.truck);
  assert.equal(guide.state.instruction,"Arrived");
});

test("sliding doors open from either side, and only on the occupied floor",()=>{
  const frames=house.room.getObjectByName("Gallery / sliding door frames") as T.InstancedMesh;
  const glass=house.room.getObjectByName("Gallery / sliding door glass") as T.InstancedMesh;
  const matrix=new T.Matrix4(),pane=new T.Matrix4();
  const doors=[[0,0,1.6],[24.112,0,1.84],[22.122,upper,2],[.506,upper,1.5]];
  for(const [i,[u,level,width]] of doors.entries())for(const dx of [-1.2,1.2]){
    house.update({x:lodge.x+u+dx,z:lodge.z,height:house.root.position.y+level},0);
    for(let j=0;j<frames.count;j++){
      frames.getMatrixAt(j,matrix);glass.getMatrixAt(j,pane);
      assert.ok(pane.equals(matrix));
      const travel=Math.abs(matrix.elements[14]);
      assert.ok(Math.floor(j/2)===i ? travel>=width:travel<.01);
    }
  }
});

test("koi stay in the water, approach the feeding ledge and return to the pond",()=>{
  const fish=house.room.getObjectByName("Koi garden / butterfly carp") as T.InstancedMesh;
  const food=house.room.getObjectByName("Koi garden / feed")!;
  const here={x:lodge.x+basin.x,z:lodge.z+basin.z+basin.width/2+.53};
  const height=house.root.position.y;
  assert.equal(house.prompt({...here,height:height+upper}),undefined);
  const action=house.prompt({...here,height:height+rooftop})!;
  assert.equal(action.action,"Feed koi");
  const matrix=new T.Matrix4(),point=new T.Vector3();
  for(let i=0;i<=240;i++) {
    if(i===48 || i===168)house.prompt({...here,height:height+rooftop})!.use!();
    house.update(here,i*.125);
    assert.equal(food.visible,i>=48 && i<168);
    let mean=0;
    for(let j=0;j<fish.count;j++){
      fish.getMatrixAt(j,matrix);
      point.setFromMatrixPosition(matrix);
      assert.ok(Math.abs(point.x)<basin.length/2-.46);
      assert.ok(Math.abs(point.z)<basin.width/2-.42);
      assert.ok(point.y<-.091 && point.y>-.32);
      mean+=point.z/fish.count;
    }
    if(i>=96 && i<168)assert.ok(mean>1);
    if(i>=220 || i<48)assert.ok(Math.abs(mean)<.29);
  }
});

test("the boathouse piers reach water, and the lake launch clears every dock",()=>{
  for(const {tip,x,z} of surveyCabins()){
    assert.ok(groundAt(x,z)>10);
    for(const v of [-3.53,0,3.53])assert.ok(groundAt(tip+1.5,z+v)<=8.5);
    for(let d=0;d<length;d+=.5){
      const boat=cruisePose(d);
      assert.ok(Math.hypot(Math.max(0,tip-3-boat.x-lodge.x),Math.max(0,Math.abs(boat.z+lodge.z-z)-3.68))>6);
    }
  }
});

test("the launch stays clear of the sailboats and dock and backs into its berth",()=>{
  const start=cruisePose(0);
  assert.equal(start.x,berth.x);
  assert.equal(start.z,berth.z);
  const fleet:T.Object3D[]=[];
  city.world.traverse(o=>{if(o.name==="Lake Alder / sloop")fleet.push(o);});
  assert.equal(fleet.length,9);
  for(let d=0;d<length;d+=.25){
    const {x,z,yaw}=cruisePose(d);
    assert.ok(groundAt(lodge.x+x,lodge.z+z)<7.2,"stay in deep water");
    assert.ok(fleet.every(s=>Math.hypot(s.position.x-x-lodge.x,s.position.z-z-lodge.z)>12));
    for(let i=-4.43;i<4.19;i+=.29) {
      const u=x+i*Math.cos(yaw),v=z+i*Math.sin(yaw);
      const clearance=(tip:number,half:number)=>Math.hypot(Math.max(0,u-tip),Math.max(0,Math.abs(v-stair.z)-half));
      assert.ok(clearance(pier.tip,pier.neck)>1.37 && clearance(pier.edge,pier.half)>1.37);
    }
  }
  assert.ok(cruisePose(length-2).x>berth.x);
  assert.deepEqual(cruisePose(length),{...berth,yaw:0,steer:0});
});

test("the two gondolas follow the cables, keep pace and clear the mountain and sailboats",()=>{
  const sailboats:T.Object3D[]=[];
  city.world.traverse(o=>{if(o.name==="Lake Alder / sloop")sailboats.push(o);});
  const arclength=(s:number,t:number)=>Math.hypot(s-t,cable(s)-cable(t));
  let travelled=0;
  for(let t=0;t<ascent;t+=.05){
    const a=travel(t),b=travel(t+.05);
    const up=arclength(a.s,b.s),down=arclength(a.opposite,b.opposite);
    assert.ok(Math.abs(up-down)<.024);
    assert.ok(up<=.54 && b.s>=a.s && b.opposite<=a.opposite);
    assert.ok(Math.abs(travel(period-t).s-a.s)<.001);
    travelled+=up;
    for(const v of [-track,track]){
      const {x,z}=at(a.s,v);
      assert.ok(a.y-platformClearance>Math.max(9,groundAt(x,z))+.6);
      if(a.s>12 && a.s<run-14)assert.ok(a.y-platformClearance>groundAt(x,z)+6);
      if(a.y<28)assert.ok(sailboats.every(o=>Math.hypot(o.position.x-x,o.position.z-z)>6.5));
    }
  }
  assert.ok(Math.abs(travelled-distance)<.17);
  for(let i=0;i<length;i+=.5){
    const {x,z}=cruisePose(i);
    for(const [s] of towers){
      const p=at(s,0);
      assert.ok(Math.hypot(x+lodge.x-p.x,z+lodge.z-p.z)>7.1);
    }
  }
});

test("Alder Express: board, pause, walk the summit, use its scope and take the return car",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera(72,1.66);
  const initial={...home.truck,...boarding,heading:-Math.PI/2,pitch:0};
  const p=session.pose={...initial};
  const lens=terraceLens(session,camera);
  const tick=()=>{
    session.encounter=undefined;
    return lens.update(p) || aerialTour(session,camera,p,.05);
  };
  p.height+=2;assert.ok(!tick() && !session.encounter);
  p.height=initial.height;
  assert.ok(!tick());assert.equal(session.encounter?.action,"Board gondola");
  session.action=true;assert.ok(tick());
  for(let i=0;i<139;i++)tick();
  const ride=session.gondola!;
  const t=ride.elapsed;
  ride.paused=true;session.changeSeat=true;
  p.pitch=-.061;
  for(let i=0;i<30;i++)tick();
  assert.ok(ride.outside && ride.elapsed===t);
  house.update(p,42,true);
  house.liftCar(ride.elapsed);
  const c=city.world.getObjectByName("Alder Express / lake cabin")!;
  const pos=c.getWorldPosition(new T.Vector3());
  assert.ok(pos.distanceTo(new T.Vector3(p.x,p.height,p.z))<.001);
  session.changeSeat=true;ride.paused=false;
  session.keys.add("w");
  for(let i=0;i<680 && !ride.deck;i++)tick();
  assert.equal(ride.elapsed,ascent);
  assert.ok(ride.deck && canStand(ride.deck.u,ride.deck.v));
  assert.ok(!ride.outside && !session.keys.size);
  for(let i=0;i<400;i++)tick();
  assert.equal(ride.elapsed,ascent);
  p.heading=bearing;
  session.keys.add("w");
  for(let i=0;i<20;i++)tick();
  assert.ok(canStand(ride.deck.u,ride.deck.v) && ride.deck.u>-8.03);
  session.keys.clear();session.keys.add("a");
  for(let i=0;i<9;i++)tick();
  session.keys.clear();
  assert.equal(session.encounter?.name,peakLens.name);
  session.action=true;tick();assert.equal(camera.fov,18);
  session.action=true;tick();assert.equal(camera.fov,72);
  session.keys.add("d");
  for(let i=0;i<11;i++)tick();
  session.keys.clear();
  assert.equal(session.encounter?.action,"Take gondola down");
  session.action=true;tick();
  assert.ok(!ride.deck && travel(ride.elapsed).downhill);
  for(let i=0;i<1320 && tick();i++)assert.ok(p.height>=boarding.height-.001);
  assert.equal(session.gondola,undefined);
  assert.deepEqual(p,initial);
  session.action=true;assert.ok(tick());
  session.action=true;assert.ok(!tick());
  assert.deepEqual(p,initial);
});

test("board the Vesper, change view, pause and return to the same plank",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera(72,1.66);
  const initial={...home.truck,x:jetty.x,z:jetty.z,height:jetty.y,heading:Math.PI};
  const p=session.pose={...initial};
  const tick=()=>cruise(session,camera,p,.05);
  assert.ok(!tick());
  assert.equal(session.encounter?.action,"Board launch");
  session.action=true;
  assert.ok(tick());
  for(let i=0;i<100;i++)tick();
  const run=session.launch!;
  assert.ok(run.distance>2);
  assert.ok(Math.abs(camera.position.y-vehicleLayout.wheelCenterY+vehicleLayout.rollingRadius-10.497*unitsPerMetre)<.001);
  session.changeSeat=true;run.paused=true;
  for(let i=0;i<110;i++)tick();
  assert.ok(run.chase && run.speed<.001);
  run.paused=false;
  let astern=false;
  for(let i=0;i<4100 && tick();i++) {
    if(run.astern)astern=true;
    assert.ok(Math.abs(lodge.x+run.x-p.x)<.001);
  }
  assert.ok(astern);
  assert.equal(session.launch,undefined);
  assert.deepEqual(p,initial);
  session.action=true;assert.ok(tick());
  session.action=true;assert.ok(!tick());
  assert.deepEqual(p,initial);
});

test("the orchid path clears the beds; the valve waters them and nectar attracts butterflies",()=>{
  const at=(x:number,z:number)=>({x:lodge.x+x,z:lodge.z+z,height:house.root.position.y});
  const start=at(centre,first);
  for(let z=last-.5;z<first+.5;z+=.17) {
    assert.ok(!blocked(start.x,lodge.z+z,start.height,.44));
    if(z<first-.5 && z>last+.5)for(const sign of [-1,1])
      assert.ok(blocked(start.x+1.4*sign,lodge.z+z,start.height,.31));
  }
  const water=house.room.getObjectByName("Orchid house / mist")!;
  const valveWheel=house.room.getObjectByName("Orchid house / mist valve")!;
  const swarm=house.room.getObjectByName("Glasswings") as T.InstancedMesh;
  const control=at(centre,valve.z),tray=at(centre,nectar.z);
  house.prompt(control)!.use!();
  house.prompt(tray)!.use!();
  for(let i=0;i<45;i++)house.update(tray,i/10,true);
  assert.ok(water.visible && valveWheel.rotation.x>5);
  const m=new T.Matrix4(),p=new T.Vector3();
  for(let i=0;i<10;i++){
    swarm.getMatrixAt(i,m);
    p.setFromMatrixPosition(m);
    assert.ok(Math.hypot(p.x-nectar.x,p.z-nectar.z)<.85);
  }
  house.prompt(control)!.use!();
  house.prompt(tray)!.use!();
  for(let i=0;i<24;i++)house.update(control,5+i/10,true);
  assert.ok(!water.visible && valveWheel.rotation.x<.001);
});

test("the oven and cold store stop for a walker, reverse mid-swing and leave a clear path",()=>{
  const h=house.root.position.y;
  const p={x:0,z:0,height:h};
  let t=81;
  const advance=(n:number)=>{for(let i=0;i<n;i++)house.update(p,t+=.061,true);};
  for(const [i,x] of [1.604,4.582].entries()){
    const door=house.room.getObjectByName(i ? "Kitchen / upper oven":"Fridge / left")!;
    const angle=()=>i ? -door.rotation.x:door.rotation.y;
    const toggle=()=>house.prompt(p)!.use!();
    const clear=(z:number,level=0)=>!house.applianceBlocked(p.x,lodge.z+z,h+level,.29);
    Object.assign(p,{x:lodge.x+x,z:lodge.z+13.403});
    assert.equal(house.prompt(p)?.action,i ? "Open oven":"Open fridge");
    toggle();advance(24);
    assert.ok(angle()<.27 && clear(13.403));
    p.z=lodge.z+12.544;
    advance(4);
    const half=angle();
    assert.ok(half>.12 && half<1.38);
    toggle();advance(2);assert.ok(angle()<half);
    toggle();advance(20);
    assert.equal(angle(),Math.PI/2);
    assert.ok(!clear(13.397) && clear(13.397,upper) && clear(12.372));
    toggle();advance(24);
    assert.equal(angle(),0);
    assert.ok(clear(13.393));
  }
  Object.assign(p,{x:lodge.x+3.5,z:lodge.z+12.25});
  const steam=house.room.getObjectByName("Kitchen / steam")!;
  house.prompt(p)!.use!();advance(14);assert.equal(steam.visible,true);
  house.prompt(p)!.use!();advance(40);assert.equal(steam.visible,false);
});

test("all six recliners point at the film, extend individually and return to the aisle",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  const sim={cafes:city.storefronts,blocked,seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:base};
  assert.ok(walker.enter(sim,driver));
  const p=session.pose!,m=new T.Matrix4();
  const screen=house.room.getObjectByName("Theatre / projection") as T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  const seats=house.room.getObjectByName("Screening room / powered footrests") as T.InstancedMesh;
  let t=0;
  function tick(n=1){
    for(let j=0;j<n;j++){
      house.update(p,t+=.05,true);
      session.encounter=house.prompt(p);
      walker.update(sim,driver,.05);
    }
  }
  for(const [i,{x,z}] of cinemaSeats.entries()){
    Object.assign(p,{x:lodge.x+x,z:lodge.z+z+1.26});
    const before={...p};
    assert.ok(!blocked(p.x,p.z,p.height,.29));
    assert.equal(house.prompt(p)!.action,"Recline");
    session.action=true;tick(15);
    const remote=session.seat!.remote!;
    assert.equal(p.heading,Math.atan2(z+14.563,x-4));
    assert.equal(p.z,lodge.z+z);
    for(let j=0;j<seats.count;j++){
      seats.getMatrixAt(j,m);
      assert.equal(m.elements[14]<z-.76,j===i);
    }
    session.action=true;tick(2);
    assert.ok(screen.visible && house.film);
    assert.equal(screen.material.uniforms.reel.value,i%3);
    const frame=screen.material.uniforms.time.value;
    remote.pause();tick(3);
    assert.equal(screen.material.uniforms.time.value,frame);
    assert.equal(house.film,undefined);
    remote.pause();tick();
    assert.ok(screen.material.uniforms.time.value>frame);
    if(i===5)remote.stop();
    session.toggleStool=true;tick(16);
    assert.deepEqual(p,before);
    assert.equal(session.reply,undefined);
    assert.equal(camera.fov,72);
  }
  assert.ok(!screen.visible && !house.film);
  walker.dispose();
});

test("cinema score follows the film clock once per beat and changes with the reel",()=>{
  const tones:number[]=[];
  const play=soundtrack((_,pitch)=>tones.push(pitch));
  play({time:0,reel:0,volume:.6});
  const n=tones.length;
  assert.ok(n>0);
  play({time:.003,reel:0,volume:.6});
  assert.equal(tones.length,n);
  play({time:.003,reel:1,volume:.6});
  assert.notEqual(tones[0],tones[n]);
  play();
  assert.equal(tones.length,n*2);
});

test("all eight dining chairs share one three-course service and return to a clear aisle",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  const citySim={cafes:city.storefronts,blocked,seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:groundAt(stops[1].x,stops[1].z)};
  assert.ok(walker.enter(citySim,driver));
  const p=session.pose!;
  const tick=()=>{
    session.encounter=house.prompt(p);
    walker.update(citySim,driver,.05);
    return session.encounter;
  };
  const menu=["Serve starter","Serve main","Serve dessert","Clear table"];
  for(const [i,{x,s}] of chairs.entries()){
    const z=9+s*2.102;
    Object.assign(p,{x:lodge.x+x,z:lodge.z+z});
    assert.ok(!blocked(p.x,p.z,p.height,.29));
    assert.equal(house.prompt({...p,height:p.height+upper}),undefined);
    const before={...p};
    assert.equal(tick()?.action,"Sit for dinner");
    session.action=true;tick();
    assert.equal(tick()?.action,menu[i%4]);
    assert.ok(session.seat && p.z===lodge.z+9+s*1.268 && p.x===before.x);
    const eye=(camera.position.y-vehicleLayout.wheelCenterY+vehicleLayout.rollingRadius)/unitsPerMetre;
    assert.ok(Math.abs(eye-p.height-1.424)<.001);
    session.action=true;tick();
    assert.equal(tick()?.action,menu[(i+1)%4]);
    assert.ok(session.reply && session.seat);
    const dishes=house.room.children.filter(m=>m.name.startsWith("Dining / 0") && m.visible);
    assert.equal(dishes.length,(i+1)%4 ? 1:0);
    session.toggleStool=true;tick();
    assert.deepEqual(p,before);
    assert.equal(session.seat,undefined);
  }
  walker.dispose();
});

test("estate routes connect all stops and use the right lift and both staircases",()=>{
  const at=(p:Waypoint)=>({...home.truck,x:p.x+lodge.x,z:p.z+lodge.z,height:p.h+base,heading:Math.PI});
  const stop=(name:string)=>places.find(p=>p.name===name)!;
  for(const from of places){
    assert.equal(estateFloor(at(from)),from.floor);
    for(const to of places){
      const walk=guidance(at(from),to);
      assert.ok(Number.isFinite(walk.metres));
      assert.equal(walk.path.at(-1),to);
      assert.equal(walk.arrived,from===to);
    }
  }
  const roof=guidance(at(gallery),stop("Koi pond"));
  assert.equal(roof.lift,"G");
  assert.deepEqual([...new Set(roof.path.map(p=>p.floor))],[4,0,2,3]);
  assert.equal(guidance(at(foyer),stop("Cedar sauna")).lift,"B2");
  assert.equal(guidance(at(spa),stop("Workshop")).lift,"B1");
  assert.equal(guidance(at(spa),stop("Kitchen")).lift,"G");
  const path=guidance(at(stop("Foyer")),stop("Lake launch"));
  assert.equal(path.cue,"Turn back");
  assert.ok(path.path.some(p=>p.x===stair.start) && path.metres>140);
  assert.equal(guidance(at(stop("Foyer")),stop("Telescope")).cue,"Left");
  assert.equal(guidance({...at(stop("Foyer")),x:foyer.x+lodge.x},stop("Mustang")).cue,"Right");
});

test("the private foyer lift clears the sliding entrance and keeps controls inside the car",()=>{
  const x=lodge.x+foyerFace.x,z=lodge.z+foyerFace.z;
  const p={...home.truck,x:x+5,z,height:base};
  const wall=(u:number,d:number)=>blocked(x-d,z+u,base,.29);
  for(let i=0;i<16;i++)house.update(p,i*.12,true);
  assert.ok(wall(0,doorTrack));
  p.x=x+1.04;
  for(let i=0;i<16;i++)house.update(p,2+i*.12,true);
  for(let i=0;i<19;i++){
    const d=-1.04+i*.1;
    assert.ok(!wall(0,d));
    p.x=x-d;
    assert.equal(liftPrompt(villa,p,home.truck)?.lift?.level,0);
  }
  assert.ok(wall(.78,doorTrack) && wall(0,.96));
  assert.ok(!wall(-3,1.4));
  liftPrompt(villa,p,home.truck)!.lift!.select(2);
  assert.equal(p.height,base+spa.h);
  assert.equal(p.z,lodge.z+spa.z);
});

test("the aeronauts clear the forest and Solstice returns to the same launch pad",()=>{
  const start=flightAt(0),finish=flightAt(duration);
  assert.ok(Math.hypot(start.x-finish.x,start.z-finish.z,start.height-finish.height)<1e-7);
  for(let i=0;i<fleetSize;i++)for(let t=0;t<=900;t+=2){
    const {x,y,z}=drifting(i,t);
    assert.ok(y+base>groundAt(lodge.x+x,lodge.z+z)+23);
    for(let j=i+1;j<fleetSize;j++){
      const peer=drifting(j,t);
      assert.ok(Math.hypot(x-peer.x,z-peer.z)>18);
    }
  }
  let previous=flightAt(0);
  for(let j=1;j<=duration*10;j++){
    const p=flightAt(j/10);
    assert.ok(Math.hypot(p.x-previous.x,p.z-previous.z,p.height-previous.height)<1.01);
    if(Math.hypot(p.x-launchPoint.x,p.z-launchPoint.z)>6)assert.ok(p.height>groundAt(p.x,p.z)+17);
    previous=p;
  }
});

test("Solstice: follow the moving basket, pause, orbit, return and leave early",()=>{
  const session=streetSession(),cam=new T.PerspectiveCamera(72,1.77);
  const start={...home.truck,...launchPoint},p={...start};
  const ride=(dt:number)=>balloonTour(session,cam,p,dt);
  assert.ok(!ride(0));
  assert.equal(session.encounter?.action,"Board balloon");
  session.action=true;
  assert.ok(ride(0));
  for(let i=1;i<=80;i++){
    assert.ok(ride(1));
    assert.ok(Math.cos(p.heading-flightAt(i).heading)>.99999);
    house.flyBalloon(i);
    const basket=house.root.getObjectByName("Solstice / balloon")!;
    assert.ok(Math.abs(basket.position.y+base-p.height)<.0001);
    assert.ok(Math.abs(basket.position.x+lodge.x-p.x)<.0001 && Math.abs(basket.position.z+lodge.z-p.z)<.0001);
    assert.ok(Math.abs(cam.position.x-p.x*unitsPerMetre)<.0001);
  }
  const frozen=p.height;
  session.balloon!.paused=true;
  session.changeSeat=true;
  assert.ok(ride(3) && session.balloon!.outside);
  assert.equal(p.height,frozen);
  const eye=cam.position.clone();
  p.heading+=.5;
  assert.ok(ride(2) && cam.position.distanceTo(eye)>10*unitsPerMetre);
  session.balloon!.paused=false;
  session.keys.add("w");
  assert.ok(!ride(18));
  assert.deepEqual(p,start);
  assert.ok(!session.balloon && !session.keys.size);
  session.action=true;assert.ok(ride(4));
  session.action=true;assert.ok(!ride(.03));
  assert.deepEqual(p,start);
});

test("leaving the city during the first rose border does not attach unfinished garden meshes",()=>{
  const kit=houseKit(scenery(new T.Group()));
  const work=buildGarden(kit);
  for(let i=0;i<8;i++) assert.equal(work.next().done,false);
  assert.equal(kit.room.children.length,0);
  work.return();
  assert.equal(work.next().done,true);
  assert.equal(kit.room.children.length,0);
});

test("garden balcony: guarded on three sides, two separate settings, no phantom floor below",()=>{
  const height=base+upper;
  const here=(x:number,z:number)=>({x:lodge.x+x,z:lodge.z+z,height});
  const a=here(-1.72,-1.39),b=here(-1.72,1.39);
  assert.equal(house.prompt({...a,height:base})?.place,undefined);
  for(let x=-4.11;x<=1;x+=.18){
    assert.equal(walkingSurface(lodge.x+x,lodge.z,height),height);
    assert.equal(walkingSurface(lodge.x+x,lodge.z,base),base);
    if(x< -1.5)assert.equal(walkingSurface(lodge.x+x,lodge.z-5,height),base);
    for(const s of [-1,1])assert.ok(blocked(lodge.x+x,lodge.z+s*3.91,height,.29));
  }
  for(let z=-3.91;z<=3.91;z+=.21)assert.ok(blocked(lodge.x-4.11,lodge.z+z,height,.29));
  assert.equal(house.prompt(a)?.action,"Sit on balcony");
  house.update(a,50,true);
  const left=house.prompt(a)!.place!.service!,right=house.prompt(b)!.place!.service!;
  assert.equal(left().action,"Pour lemonade");
  left().use();
  house.update(a,51,true);
  const pour=house.room.getObjectByName("Garden balcony / pouring")!;
  const drink=house.room.getObjectByName("Garden balcony / lemonade")!;
  assert.ok(pour.visible && drink.visible && drink.scale.y<.1);
  house.update(a,53,true);
  assert.ok(!pour.visible && drink.visible && drink.scale.y>.14);
  assert.equal(right().action,"Pour lemonade");
  assert.equal(left().action,"Sip lemonade");
  left().use();
  house.update(a,54,true);
  assert.ok(!drink.visible);
});

test("breakfast terrace: feed the birds from the lake seat and return to the walkway",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  const sim={cafes:city.storefronts,blocked,seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:base};
  assert.ok(walker.enter(sim,driver));
  const p=session.pose!,height=base+upper;
  const stop=places.find(s=>s.name==="Breakfast terrace")!;
  Object.assign(p,{x:lodge.x+stop.x,z:lodge.z+stop.z,height});
  for(const seat of [chair,table,bowl])assert.ok(blocked(lodge.x+seat.x,lodge.z+seat.z,height,.29));
  assert.equal(house.prompt({...p,height:base})?.place,undefined);
  function tick(t:number){
    house.update(p,t,true);
    session.encounter=house.prompt(p);
    walker.update(sim,driver,.04);
  }
  const wings=house.room.getObjectByName("Bird feeder / flight feathers") as T.InstancedMesh;
  const seed=house.room.getObjectByName("Bird feeder / sunflower seed")!;
  const birds=songbirds.map(a=>house.room.getObjectByName("Bird feeder / "+a.kind)!);
  tick(33);
  const before={...p};
  assert.equal(session.encounter?.action,"Sit by the lake");
  session.action=true;tick(33.04);
  assert.equal(p.x,chair.x+lodge.x);
  assert.equal(p.heading,Math.PI);
  assert.equal(session.seat!.service!().action,"Scatter seed");
  assert.ok(!wings.visible && !seed.visible);
  session.action=true;tick(34);
  tick(35.151);
  assert.ok(seed.visible && wings.visible && birds[0].position.x>bowl.x+2);
  assert.ok(!birds[2].visible && house.birds!>1);
  tick(39);
  assert.equal(wings.count,6);
  for(const [i,bird] of birds.entries()){
    assert.ok(bird.visible);
    assert.equal(bird.position.y,perch);
    assert.equal(bird.position.x,songbirds[i].x);
    assert.equal(bird.position.z,songbirds[i].z);
  }
  session.action=true;tick(40);tick(41);
  assert.ok(!seed.visible && birds[0].position.y>perch);
  assert.equal(house.birds,undefined);
  tick(45);
  assert.ok(!wings.visible && birds.every(b=>!b.visible));
  session.toggleStool=true;tick(45.04);
  assert.deepEqual(p,before);
  walker.dispose();
});

test("mechanical complications count paused splits and show the illuminated side of the moon",()=>{
  const timer=chronograph();
  timer.toggle(200);
  assert.equal(reading(timer.seconds(61956)),"01:01.7");
  timer.toggle(62200);
  assert.equal(timer.seconds(70000),62);
  timer.toggle(70400);
  assert.equal(reading(timer.seconds(3670400)),"1:01:02.0");
  timer.reset();
  assert.ok(!timer.running && timer.seconds()===0);
  const epoch=Date.UTC(2000,0,6,18,14);
  const day=86400000;
  assert.equal(moonPhase(epoch).lit,0);
  assert.ok(moonPhase(epoch+7.39*day).waxing);
  assert.ok(moonPhase(epoch+14.77*day).lit>.9999);
  assert.ok(!moonPhase(epoch-7.39*day).waxing);
});

test("the dressing stool offers three real watches, centred on desktop and phone, then returns to the aisle",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera(72,1.66,.09,3000);
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  const sim={cafes:city.storefronts,blocked,seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:base};
  assert.ok(walker.enter(sim,driver));
  const p=session.pose!,stop=places.find(s=>s.name==="Watch collection")!;
  Object.assign(p,{x:lodge.x+stop.x,z:lodge.z+stop.z,height:base});
  const before={...p};
  function tick(){
    house.update(p,23,true);
    session.encounter=house.prompt(p);
    walker.update(sim,driver,.05);
  }
  const watches=house.room.getObjectByName("Suite / timepieces")!;
  assert.equal(house.prompt({...p,height:base+upper})?.place,undefined);
  assert.ok(!blocked(p.x,p.z,base,.29));
  assert.ok(blocked(watchSeat.x,watchSeat.z,base,.29));
  tick();
  assert.ok(watches.visible);
  assert.equal(session.encounter?.action,"Sit at dressing table");
  session.action=true;tick();
  const watch=session.seat!.watch!;
  assert.equal(watch.index,-1);
  for(const [i,piece] of pieces.entries()){
    session.action=true;tick();
    assert.ok(watches.getObjectByName("Suite / "+piece.title+" / Second"));
    assert.equal(watch.index,i);
    for(const aspect of [1.66,.43]){
      camera.aspect=aspect;camera.updateProjectionMatrix();tick();camera.updateMatrixWorld();
      const v=new T.Vector3(lodge.x+tray.x,base+tray.y,lodge.z+tray.z+offset(i)).multiplyScalar(unitsPerMetre);
      v.y+=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
      const focus=v.clone().project(camera);
      assert.ok(Math.hypot(focus.x,focus.y)<.001);
      const edge=v.add(new T.Vector3(0,0,.031*unitsPerMetre)).project(camera);
      assert.ok(edge.x>.25 && edge.x<.84 && Math.abs(edge.y)<.001);
    }
  }
  session.action=true;tick();assert.equal(watch.index,-1);
  session.action=true;tick();session.toggleStool=true;tick();
  assert.equal(watch.index,-1);
  assert.deepEqual(p,before);
  assert.equal(camera.fov,72);
  house.update(driver,24);
  assert.ok(!watches.visible);
  walker.dispose();
});

test("library desk uses live estate switches and does not move the walker to a camera",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera(72,1.76,.09,1500);
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  const sim={cafes:city.storefronts,blocked,seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:base};
  assert.ok(walker.enter(sim,driver));
  const p=session.pose!,stop=places.find(s=>s.name==="Library desk")!;
  Object.assign(p,{x:lodge.x+stop.x,z:lodge.z+stop.z,height:base+upper});
  const before={...p};
  let time=43;
  function tick(){
    house.update(p,time+=.05,true);
    session.encounter=house.prompt(p);
    walker.update(sim,driver,.05);
  }
  assert.ok(!house.prompt({...p,height:base})?.place?.desk);
  tick();
  assert.equal(session.encounter?.action,"Use desk");
  session.action=true;
  tick();
  const desk=session.seat!.desk!;
  const monitor=house.room.getObjectByName("Library / estate controls") as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
  const texture=monitor.material.map!;
  const seat={...p},initial=camera.position.clone();
  assert.equal(desk.channels.length,10);
  assert.equal(camera.fov,43);
  desk.select(-1);
  assert.equal(desk.index,desk.channels.length-1);
  desk.viewing=true;
  for(const [i,{device,view}] of desk.channels.entries()){
    const was=device.active;
    desk.select(i);tick();
    const version=texture.version;
    session.action=true;
    tick();
    assert.equal(device.active,!was);
    assert.ok(texture.version>version);
    assert.deepEqual(p,seat);
    assert.ok(Math.abs(camera.position.x/unitsPerMetre-lodge.x-view[0])<.001);
    const aim=new T.Vector3(view[3]-view[0],view[4]-view[1],view[5]-view[2]).normalize();
    assert.ok(aim.dot(camera.getWorldDirection(new T.Vector3()))>.9999);
    const local=house.prompt({x:device.x,z:device.z,height:base+device.level})!;
    assert.equal(local.action,was ? device.off:device.on);
    local.use!();tick();
    assert.equal(device.active,was);
    assert.equal(session.encounter?.action,was ? device.on:device.off);
    const stable=texture.version;
    tick();
    assert.equal(texture.version,stable,"stationary monitor uploaded again");
  }
  desk.viewing=false;tick();
  assert.ok(camera.position.distanceTo(initial)<.001);
  desk.viewing=true;
  session.toggleStool=true;tick();
  assert.ok(!desk.viewing && !session.seat);
  assert.equal(camera.fov,72);
  assert.deepEqual(p,before);
  walker.dispose();
});

test("the summer kitchen and all three counter seats share one roast, dessert and reset",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera(72,.55,.01,5000);
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  const sim={cafes:city.storefronts,blocked,seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:base};
  assert.ok(walker.enter(sim,driver));
  const p=session.pose!;
  let time=235;
  function tick(){
    house.update(p,time+=.1,true);
    session.encounter=house.prompt(p);
    walker.update(sim,driver,.04);
  }
  function act(text:string){
    assert.equal(session.encounter?.action,text);
    session.action=true;tick();tick();
  }
  const kitchen={x:lodge.x+grill.x,z:lodge.z+12.18,height:base};
  Object.assign(p,kitchen);tick();
  act("Open grill");
  const rack=house.room.getObjectByName("Cabana / spit rack")!;
  const kebabs=house.room.getObjectByName("Cabana / skewers") as T.InstancedMesh;
  const lamp=house.room.getObjectByName("Cabana / temperature gauge") as T.InstancedMesh;
  const meal=house.room.getObjectByName("Supper terrace / skewers")!;
  const tart=house.room.getObjectByName("Supper terrace / lemon tart")!;
  tick(); // The spit slides in after the hood clears it.
  assert.ok(rack.visible && house.barbecue && !meal.visible);
  const before=kebabs.instanceMatrix.array.slice();
  tick();tick();
  assert.notDeepEqual(kebabs.instanceMatrix.array,before);
  act("Close grill");
  assert.ok(!rack.visible && !house.barbecue && !meal.visible);
  act("Open grill");
  const stop=places.find(p=>p.name==="Supper terrace")!;
  for(const [i,a] of stools.entries()){
    const start={...p,x:lodge.x+stop.x,z:lodge.z+a.z};
    Object.assign(p,start);tick();
    assert.ok(!blocked(p.x,p.z,p.height,.29));
    assert.ok(blocked(lodge.x+a.x,lodge.z+a.z,p.height,.29));
    act("Sit for supper");
    assert.equal(p.x,lodge.x+a.x);
    assert.equal(p.z,lodge.z+a.z);
    assert.ok(camera.fov>72 && p.heading===Math.PI);
    if(i===0){
      for(let j=0;j<10*cookTime;j++)tick();
      assert.ok(!house.barbecue && rack.visible && lamp.count===14);
      assert.equal(house.prompt(kitchen)?.action,"Serve skewers");
      act("Serve skewers");
      assert.ok(meal.visible && !rack.visible && !tart.visible);
    }else if(i===1){
      act("Serve tart");assert.ok(tart.visible && !meal.visible);
    }else{
      act("Clear plates");assert.ok(!tart.visible && !meal.visible);
      act("Start grill");assert.ok(house.barbecue);
      act("Close grill");
    }
    session.toggleStool=true;tick();
    assert.equal(camera.fov,72);
    assert.deepEqual(p,start);
  }
  assert.equal(house.prompt(kitchen)?.action,"Open grill");
  walker.dispose();
});

test("the outdoor spa steps, pump panel and library all operate the same whirlpool",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  const sim={cafes:city.storefronts,blocked,seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:base};
  assert.ok(walker.enter(sim,driver));
  const p=session.pose!,steps=places.find(s=>s.name==="Whirlpool")!;
  Object.assign(p,{x:lodge.x+steps.x,z:lodge.z+steps.z,height:base});
  const start={...p};
  function tick(t:number){
    house.update(p,t,true);
    session.encounter=house.prompt(p);
    walker.update(sim,driver,.04);
  }
  const spa=house.room.getObjectByName("Cedar spa / aerated water") as T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  const remote=house.actions.find(a=>a.label==="Cedar spa / jets")!;
  const panel={x:lodge.x+28,z:lodge.z+6.87,height:base};
  assert.equal(house.prompt({...p,height:base+upper})?.place,undefined);
  tick(41);
  assert.equal(session.encounter?.action,"Enter spa");
  session.action=true;tick(42);
  assert.equal(session.seat?.name,"Cedar whirlpool");
  assert.equal(p.heading,Math.PI);
  assert.ok(Math.hypot(p.x-lodge.x-spa.position.x,p.z-lodge.z-spa.position.z)<1.45);
  session.action=true;tick(43);
  assert.ok(house.spaJets && remote.active);
  assert.equal(spa.material.uniforms.flow.value,1);
  assert.equal(house.prompt(panel)!.action,"Stop jets");
  remote.switch(false);tick(44);
  assert.equal(session.encounter?.action,"Start whirlpool");
  assert.equal(spa.material.uniforms.flow.value,0);
  session.toggleStool=true;tick(45);
  assert.deepEqual(p,start);
  assert.equal(blocked(p.x,p.z,p.height,.31),false);
  walker.dispose();
});

test("Solstice jets only run with the fountain and land inside its illuminated basin",()=>{
  const p={x:lodge.x+6.12,z:lodge.z-22.9,height:base};
  const arcs=house.room.getObjectByName("Sculpture court / water arcs") as T.Mesh;
  const basin=house.room.getObjectByName("Sculpture court / reflecting basin") as T.Mesh<T.CircleGeometry,T.ShaderMaterial>;
  assert.ok(!house.fountain && !arcs.visible);
  house.prompt(p)!.use!();
  house.update(p,51,true);
  assert.ok(house.fountain && arcs.visible);
  assert.equal(basin.material.uniforms.flow.value,1);
  assert.equal(basin.material.uniforms.clock.value,51);
  assert.deepEqual(arcs.position,basin.position);
  const pos=arcs.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)assert.ok(Math.hypot(pos.getX(i),pos.getZ(i))<basin.geometry.parameters.radius);
  house.prompt(p)!.use!();
  assert.ok(!arcs.visible && !house.fountain);
  assert.equal(basin.material.uniforms.flow.value,0);
});

test("the Glasshouse guide follows unobstructed paths on each floor",()=>{
  const errors:string[]=[];
  for(const walk of walks)for(let i=1;i<walk.length;i++){
    const a=walk[i-1],b=walk[i];
    if(a.floor!==b.floor && (a.floor>=4 || b.floor>=4))continue;
    let y=base+a.h;
    const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*10);
    for(let j=0;j<=n;j++){
      const x=lodge.x+a.x+(b.x-a.x)*j/n,z=lodge.z+a.z+(b.z-a.z)*j/n;
      const next=a.floor>=4 ? y:walkingSurface(x,z,y);
      if(Math.abs(next-y)>.09 || (spaBlocked(x,z,next,.31)??parkingBlocked(x,z,next,.31)??blocked(x,z,next,.31))){
        errors.push([a.x,a.z]+" to "+[b.x,b.z]+" blocked at "+[x-lodge.x,z-lodge.z,y-base]);
        break;
      }
      y=next;
    }
  }
  assert.deepEqual(errors,[]);
});

test("the south garden contains the cascade and launches a moving procession over the pond",()=>{
  const p={x:lodge.x+arch.x,z:lodge.z+arch.z,height:groundAt(lodge.x,lodge.z)+arch.rise};
  const falls=house.room.getObjectByName("Lotus garden / silver falls") as T.Mesh;
  falls.geometry.computeBoundingBox();
  const box=falls.geometry.boundingBox!.clone().translate(falls.position);
  assert.ok(box.min.x>pond.left && box.max.x<pond.right && box.min.z>arch.z+arch.half && box.max.z<pond.far);
  const lights=house.room.getObjectByName(lanterns) as T.InstancedMesh;
  assert.ok(!lights.visible);
  const first=new T.Matrix4(),next=new T.Matrix4();
  house.prompt(p)!.use!();
  house.update(p,41);house.update(p,42);
  lights.getMatrixAt(0,first);
  assert.ok(lights.visible && first.determinant()>.99);
  house.update(p,46);
  lights.getMatrixAt(0,next);
  assert.ok(next.elements[13]>first.elements[13]+1 && next.elements[12]>first.elements[12]);
  house.prompt(p)!.use!();
  assert.ok(!lights.visible);
});

test("the roof show keeps a constant fleet and score, resumes cleanly, and ends on its own",()=>{
  for(let i=0;i<acts.length;i++){
    const lights=formation(i);
    assert.equal(lights.length,fleet);
    assert.ok(lights.every(p=>Number.isFinite(p.x+p.y)));
  }
  const p={...home.truck,x:lodge.x+6.181,z:lodge.z+6.146,height:base+rooftop};
  const name="Meridian / 360 lights";
  const music:number[]=[];
  const audio=chimes((_,hz)=>music.push(hz));
  assert.ok(!house.prompt({...p,height:base+upper})?.name.startsWith("Meridian"));
  house.update(p,14,true);
  assert.equal(house.root.getObjectByName(name),undefined);
  const place=house.prompt(p)!.place!;
  place.service!().use();
  const mesh=house.root.getObjectByName(name) as T.InstancedMesh;
  assert.equal(mesh.count,fleet);
  const frames=new Set();
  for(const [i,act] of acts.entries()){
    house.update(p,14+i*interval+2,true);
    assert.equal(mesh.visible,true);
    frames.add(mesh.geometry);
    assert.ok(place.service!().line.startsWith(act));
    audio(p,house.meridian);
    audio(p,house.meridian);
  }
  assert.equal(frames.size,acts.length);
  assert.equal(music.length,acts.length*3);
  house.update(p,14+interval*acts.length,true);
  assert.equal(house.meridian,undefined);
  assert.equal(mesh.visible,false);
  place.service!().use();
  assert.equal(mesh.visible,true);
  assert.equal(house.root.getObjectByName(name),mesh);
  place.service!().use();
  assert.equal(mesh.visible,false);
});

test("walk from the drive to both floors, roof garden, pool and pier and use every amenity",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walker=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  const citySim={cafes:city.storefronts,blocked:(x:number,z:number,y:number,r:number)=>
    y<groundAt(x,z)-.01||blocked(x,z,y,r)||house.gateBlocked(x,z,y,r)||house.applianceBlocked(x,z,y,r),seconds:0} as unknown as ReturnType<typeof createCity>;
  const driver={...home.truck,...stops[1],height:groundAt(stops[1].x,stops[1].z)};
  assert.ok(walker.enter(citySim,driver));
  const p=session.pose!;
  assert.match(walkingHint(p),/^Glasshouse/);
  const tick=()=>{
    house.update(p,12);
    session.encounter=house.prompt(p);
    walker.update(citySim,driver,.05);
  };
  const used=new Set<string>();
  function walk(x:number,z:number,action?:string,level=0) {
    const dx=lodge.x+x,dz=lodge.z+z;
    session.keys.add("w");
    for(let j=0;j<440 && Math.hypot(dx-p.x,dz-p.z)>.115;j++) {
      p.heading=Math.atan2(p.z-dz,p.x-dx);
      const last=p.height;
      tick();
      assert.ok(Math.abs(last-p.height)<.09,"continuous floor contact");
    }
    session.keys.clear();
    tick();
    assert.ok(Math.hypot(dx-p.x,dz-p.z)<.13,"blocked approaching "+x+", "+z+" from "+(p.x-lodge.x)+", "+(p.z-lodge.z));
    assert.ok(Math.abs(p.height-driver.height-level)<.07,"wrong floor at "+x+" / "+z+" : "+p.height);
    const eye=(camera.position.y-vehicleLayout.wheelCenterY+vehicleLayout.rollingRadius)/unitsPerMetre;
    assert.ok(Math.abs(eye-p.height-1.77)<.04);
    if(!action) return;
    assert.equal(session.encounter?.action,action);
    used.add(action);
    session.action=true;
    tick();tick();
    assert.ok(session.reply && session.encounter?.action!==action);
    session.action=true;
    tick();tick();
    assert.equal(session.encounter?.action,action);
  }
  walk(1,0,"Lights on"); walk(6.61,.94,"Play nocturne"); walk(12,0);
  walk(12,-7.56);walk(4,-7.56,"Play film");
  assert.match(walkingHint(p),/^Cinema/);
  walk(12.83,-7.56);walk(12.83,-11,"Open wardrobe");walk(12.83,-7.56);
  walk(19,-7.56);walk(19,-11,"Lower blinds");
  walk(19,-7.56);walk(21.02,-7.24,"Fill bath");walk(19,-7.56);
  walk(12,-7.56);walk(12,7.8);
  walk(9.7,7.8);walk(9.7,12.8);walk(8.5,12.8,"Pull espresso");
  walk(6.39,12.25,"Run faucet");walk(3.5,12.25,"Heat hob");
  walk(1.604,12.71,"Open fridge");walk(4.58,12.69,"Open oven");
  walk(9.7,12.8);walk(9.7,7.8);walk(12,7.8);walk(12,1);
  walk(12,6.716);walk(17.39,6.716);
  assert.equal(session.encounter?.action,"Sit for dinner");
  walk(12,6.716);walk(12,1);
  walk(18,2.32,"Light fire");walk(22,0);
  walk(28,0);walk(28,6.87,"Start whirlpool");
  walk(31.67,6.87);walk(31.67,12.18);walk(28,12.18,"Open grill");
  walk(31.67,12.18);walk(31.67,0);walk(28,0);
  walk(33.3,0,"Pool lights on");
  assert.ok(blocked(lodge.x+39,lodge.z,p.height,.29));
  walk(ladder.x,ladder.z);
  assert.equal(session.encounter?.action,"Enter pool");
  const before={...p};
  session.action=true;
  for(let i=0;i<28;i++)tick();
  assert.equal(session.encounter?.action,"Climb out");
  const swimHeight=(camera.position.y-vehicleLayout.wheelCenterY+vehicleLayout.rollingRadius)/unitsPerMetre;
  assert.ok(Math.abs(swimHeight-p.height-pool.surface-.289)<.061);
  session.keys.add("w");session.keys.add("shift");
  for(let i=0;i<110;i++)tick();
  assert.ok(p.x-lodge.x>42 && p.x-lodge.x<pool.x+pool.length/2);
  session.keys.clear();session.keys.add("d");
  for(let i=0;i<280;i++)tick();
  assert.ok(p.z-lodge.z>13 && p.z-lodge.z<pool.width/2);
  session.keys.clear();
  session.action=true;
  for(let i=0;i<230 && session.swimming;i++)tick();
  assert.equal(session.swimming,undefined);
  assert.deepEqual(p,before);
  walk(33.3,0);
  walk(28,0);walk(22,0);walk(1,0);
  walk(1,flight.z);walk(6.2,flight.z,undefined,upper/2);
  walk(12,flight.z,undefined,upper);
  assert.equal(house.prompt({...p,x:lodge.x+19,z:lodge.z-11}),undefined);
  walk(12,0,undefined,upper);walk(-1.72,0,undefined,upper);
  walk(-1.72,-1.39,undefined,upper);
  assert.equal(session.encounter?.action,"Sit on balcony");
  assert.match(walkingHint(p),/Garden balcony/);
  session.action=true;tick();
  assert.equal(session.seat!.service!().action,"Pour lemonade");
  session.toggleStool=true;tick();
  walk(-1.72,0,undefined,upper);walk(28,0,undefined,upper);
  assert.match(walkingHint(p),/Lake Alder/);
  assert.ok(blocked(lodge.x+28.94,lodge.z,p.height,.29));
  walk(26.66,-2.84,undefined,upper);
  assert.equal(session.encounter?.action,"Use telescope");
  session.action=true;tick();
  assert.equal(camera.fov,18);
  const start=camera.rotation.y;
  session.keys.add("a");tick();session.keys.clear();
  assert.notEqual(camera.rotation.y,start);
  assert.equal(session.encounter?.action,"Step back");
  session.action=true;tick();
  assert.equal(camera.fov,72);
  walk(26.66,0,undefined,upper);
  walk(13,0,undefined,upper);walk(13,7,undefined,upper);
  walk(10,7,undefined,upper);
  assert.equal(session.encounter?.action,"Play pool");
  const baize=house.room.getObjectByName("Billiards / pendants")!;
  const beforePool={...p};
  session.action=true;tick();tick();
  const poolGame=session.seat!.pool!;
  assert.ok(poolGame.playing && !baize.visible);
  assert.equal(camera.fov,lens(camera.aspect));
  session.keys.add("d");tick();session.keys.clear();
  assert.ok(poolGame.angle>0);
  session.action=true;tick();tick();
  assert.ok(poolGame.shot.running);
  session.toggleStool=true;tick();tick();
  assert.deepEqual(p,beforePool);
  assert.ok(!poolGame.playing && baize.visible);
  assert.equal(session.encounter?.action,"Return to table");
  assert.equal(camera.fov,72);
  walk(13,7,undefined,upper);
  walk(13,skyFlight.z,undefined,upper);
  walk(22.4,skyFlight.z,undefined,rooftop);
  assert.match(walkingHint(p),/^Roof garden/);
  walk(22.4,0,undefined,rooftop);
  assert.ok(blocked(lodge.x+23.97,lodge.z,p.height,.29));
  walk(17.22,0,undefined,rooftop);
  walk(17.22,-1.91,"Feed koi",rooftop);
  assert.ok(blocked(lodge.x+17.22,lodge.z-3,p.height,.29));
  walk(17.22,0,undefined,rooftop);
  walk(11.57,0,"Extend awning",rooftop);
  walk(9.66,1.44,undefined,rooftop);
  walk(9.66,4.45,undefined,rooftop);
  assert.match(walkingHint(p),/observatory/);
  assert.ok(blocked(lodge.x+8.26,lodge.z+4.15,p.height,.29));
  assert.equal(session.encounter?.action,"Use telescope");
  session.action=true;tick();
  const scope=session.encounter!.scope!;
  const saved={...p};
  assert.equal(scope.index,0);
  assert.equal(camera.fov,18);
  assert.ok(camera.getObjectByName("Meridian / eyepiece"));
  scope.magnify();tick();
  assert.equal(camera.fov,9);
  const azimuth=camera.rotation.y;
  session.keys.add("d");tick();session.keys.clear();
  assert.notEqual(camera.rotation.y,azimuth);
  scope.choose(-1);tick();
  assert.equal(scope.index,2);
  assert.equal(camera.rotation.y,azimuth);
  assert.deepEqual(p,saved);
  session.action=true;tick();
  assert.equal(camera.fov,72);
  assert.ok(!camera.getObjectByName("Meridian / eyepiece"));
  walk(9.73,5.637,undefined,rooftop);
  walk(6.47,5.637,undefined,rooftop);
  walk(6.181,6.146,undefined,rooftop);
  assert.equal(session.encounter?.action,"Sit for light show");
  const beforeShow={...p};
  session.action=true;tick();
  assert.equal(session.encounter?.action,"Start light show");
  session.action=true;tick();tick();
  assert.equal(session.encounter?.action,"End show");
  session.action=true;tick();
  session.toggleStool=true;tick();
  assert.deepEqual(p,beforeShow);
  walk(6.47,5.637,undefined,rooftop);
  walk(9.73,5.637,undefined,rooftop);
  walk(9.66,4.45,undefined,rooftop);
  walk(9.66,1.44,undefined,rooftop);
  walk(11.57,0,undefined,rooftop);
  walk(22.4,0,undefined,rooftop);
  walk(22.4,skyFlight.z,undefined,rooftop);
  walk(13,skyFlight.z,undefined,upper);
  walk(13,-8,undefined,upper);
  walk(16.46,-7.3,"Play vinyl",upper);
  walk(13,-8,undefined,upper);
  walk(8,-7,undefined,upper);
  walk(12,-7,undefined,upper);walk(12,flight.z,undefined,upper);
  walk(1,flight.z);walk(1,0);walk(-9,0);
  walk(-5,0);walk(-5,4.19);walk(-9,4.19);
  walk(-9,17.78);walk(19.718,17.78);walk(19.718,arch.z);
  walk(arch.x,arch.z,"Launch lanterns",arch.rise);
  assert.match(walkingHint(p),/^Lotus garden/);
  for(const s of [-1,1])assert.ok(blocked(p.x,p.z+arch.half*s,p.height,.29));
  walk(32.253,arch.z);walk(32.253,17.78);
  walk(-9,17.78);walk(-9,4.19);walk(-5,4.19);walk(-5,0);walk(-9,0);
  walk(-9,-9.01,"Mist orchids");
  assert.match(walkingHint(p),/^Orchid house/);
  walk(-9,-13.58,"Feed butterflies");
  walk(-9,-17.78);walk(2,-17.78);walk(2,-22.9);walk(6.12,-22.9,"Start fountain");
  walk(2,-22.9);walk(2,stair.z);walk(43,stair.z);
  walk(79,stair.z,undefined,terraceHeight(79));
  walk(108,stair.z,undefined,pier.level);
  walk(pier.tip-.69,stair.z,undefined,pier.level);
  walk(79,stair.z,undefined,terraceHeight(79));
  walk(44,stair.z);walk(-1,stair.z);
  assert.equal(used.size,house.actions.length);
  assert.equal(used.size,22);
  const x=lodge.x-19;
  assert.ok(house.gateBlocked(x,lodge.z,p.height,.29));
  house.update({x:x-5,z:lodge.z},12);
  assert.ok(!house.gateBlocked(x,lodge.z,p.height,1.21));
  assert.ok(blocked(x-.54,lodge.z+5.24,p.height,.29));
  walker.dispose();
});
