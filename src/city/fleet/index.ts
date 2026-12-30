import { buildNow } from "../entry";
import * as T from "three";
import { copyPart, mergeParts } from "./geometry";
import { fleetModels, modelFor, type Model } from "./catalog";
import { busBody, isTaxi, parkedId, trafficBodies, roadModel, type RoadModel, type TrafficModel } from "./specs";
import { streetModels } from "./streetModels";
import { driverGeometry } from "./driver";
import { driverAnchor } from "./interiors";
import { cabBeacon } from "../taxi/stands";
import type { Trip } from "../taxi/service";
import { turnCurvature, turnSignal, type Motorist } from "../mobility";
import { hazardsLit } from "./lamps";
import { lightSurvey, runningLights } from "./runningLights";
import { silhouette } from "./distant";
import type { Point, Pose } from "../plan";
import type { City } from "../scenery";

const palette = ["#edf2f3","#395679","#bb3830","#323c45","#b7bfc5","#253234","#74898c",
  "#164e64","#e5e2d9","#875d48","#1c2635","#dea333","#a7b1bd","#485f4a"].map(c=>new T.Color(c));
// One draw call for all the lights on each model. Instance channels carry
// braking and left/right relay phase; the lens channel identifies the optic.
function lightMaterial(lamps:{value:number}) {
  const m=new T.MeshBasicMaterial({side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.lamps=lamps;
    shader.vertexShader="attribute float lens;\nuniform float lamps;\n"+shader.vertexShader.replace(
      "#include <color_vertex>", `#include <color_vertex>
      float turn = position.z > 0.0 ? instanceColor.g : instanceColor.b;
      float powered=step(0.,instanceColor.r);
      vec3 tail = mix(vec3(.32,.005,.007),vec3(2.,.033,.015),max(0.,instanceColor.r));
      tail.r+=lamps*(powered*.46-.18);
      if(lens > 3.5) {
        tail=mix(vec3(.076,.001,.003),vec3(2.,.016,.008),max(0.,instanceColor.r));
      } else if(lens > 2.5) {
        float beam=powered*step(position.x,-1.3);
        tail=vec3(.74,.88,1.)*mix(.75,.075+beam*1.7,lamps);
      } else if(lens > 1.5) {
        float delay=abs(position.z) < .44 ? 0. : abs(position.z) < .577 ? .23 : .46;
        if(turn > delay) tail=vec3(2.,.09,.012);
      } else if(lens > .5) {
        tail = turn > 0. ? vec3(3.,.53,.008) : vec3(.25,.068,.006);
      }
      vColor.rgb=tail;`);
  };
  return m;
}

type Parked = ParkingSpace & {kind:RoadModel; id:number; braking:false; odometer:number; responder?:false};
type Body = Motorist | Parked;
export type ParkingSpace = Point & { heading:number; travel?:number; motion?:{pitch:number;bend:number;stop:boolean}; cab?:boolean; display?:RoadModel; floor?:number;paint?:string;outdoorDeck?:{visible:boolean};lift?:number };

function batch(world:T.Group, geometry:T.BufferGeometry, material:T.Material, count:number) {
  const mesh = new T.InstancedMesh(geometry,material,count);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  world.add(mesh);
  // A model can arrive between preparation and the first draw. Its light
  // shaders need the instance colors that the next traffic update provides.
  mesh.visible = false;
  mesh.count = 0;
  return mesh;
}

// Flatten once per model, keeping independent paint, lamp and wheel
// instances. The number of draw calls doesn't grow with the number of cars.
function model(world:T.Group, car:T.Object3D, kind:TrafficModel, lighting:{value:number},shade?:City["shade"]) {
  const stock=new T.Color();
  const survey=lightSurvey(trafficBodies[kind]);
  const front=new T.Box3(),rear=new T.Box3(),point=new T.Vector3();
  const fixed:T.BufferGeometry[] = [], paint:T.BufferGeometry[] = [], lamps:T.BufferGeometry[] = [];
  const glass:T.BufferGeometry[]=[];
  const wheels = new Map<T.Object3D,T.BufferGeometry[]>();
  car.updateMatrixWorld(true);
  car.traverse(child=>{
    if (child.name==="wheel") wheels.set(child,[]);
    if (!(child instanceof T.Mesh)) return;
    if(child.material.name==="paint") stock.copy(child.material.color);
    let pivot=child.parent;
    while (pivot && !wheels.has(pivot)) pivot=pivot.parent;
    const source=child.geometry as T.BufferGeometry;
    const geo=copyPart(source);
    geo.applyMatrix4(child.matrixWorld);
    if (pivot) geo.translate(-pivot.position.x,-pivot.position.y,-pivot.position.z);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const lens=["brake","signal","sequential","led","stoplamp"].indexOf(child.material.name.toLowerCase());
    if(lens===3 || lens===0 || lens===2)survey.measure(geo,lens===3);
    // Survey one side once while flattening the actual lamps. Ignore
    // mirror repeaters and roof markers when locating the main clusters.
    if(lens===1 || lens===2) {
      const p=geo.attributes.position,limit=trafficBodies[kind].length*.35;
      for(let i=0;i<p.count;i++) {
        point.fromBufferAttribute(p,i);
        if(point.z>0 && Math.abs(point.x)>limit && point.y<1.8)
          (point.x<0 ? front:rear).expandByPoint(point);
      }
    }
    const set = pivot ? wheels.get(pivot)! : child.material.name==="paint" ? paint :
      lens>=0 ? lamps : child.material.transparent ? glass:fixed;
    if(set===lamps) geo.setAttribute("lens",
      new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(lens),1));
    if (set!==paint && set!==lamps) {
      const channels=set===glass ? 4:3;
      const colors=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*channels),channels);
      const {r,g,b}=child.material.color;
      for (let i=0;i<colors.count;i++) {
        if(channels===4) colors.setXYZW(i,r,g,b,child.material.opacity);
        else colors.setXYZ(i,r,g,b);
      }
      geo.setAttribute("color",colors);
    }
    set.push(geo);
  });
  const metal = new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.19,side:T.DoubleSide});
  const enamel = new T.MeshStandardMaterial({roughness:.29,metalness:.32,side:T.DoubleSide});
  shade?.receive(enamel,.45);
  shade?.receive(metal,.3);
  const capacity=128;
  const shell=batch(world,mergeParts(paint),enamel,capacity);
  const cabin=batch(world,mergeParts(fixed),metal,capacity);
  const tail=batch(world,mergeParts(lamps),lightMaterial(lighting),capacity);
  const tires=Array.from(wheels,([pivot,parts])=>({
    at:pivot.position,
    mesh:batch(world,mergeParts(parts),metal,capacity)
  }));
  const reduced=silhouette(kind,car);
  const distantBody=batch(world,reduced.shell,new T.MeshLambertMaterial({side:T.DoubleSide}),2000);
  const trim=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  trim.onBeforeCompile=shader=>{
    shader.uniforms.lamps=lighting;
    shader.vertexShader="varying float lit;\n"+shader.vertexShader.replace(
      "#include <color_vertex>",`#include <color_vertex>
       vColor.rgb=color;
       lit=step(.68,color.r)*instanceColor.r;`);
    shader.fragmentShader="varying float lit;\nuniform float lamps;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>","#include <color_fragment>\ntotalEmissiveRadiance+=lit*lamps*vColor.rgb*1.8;");
  };
  const distantTrim=batch(world,reduced.trim,trim,2000);
  const near=[shell,cabin,tail,...tires.map(t=>t.mesh)];
  let windows:ReturnType<typeof batch>|undefined;
  if(glass.length) {
    const tint=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.87,
      roughness:.18,metalness:.1,side:T.DoubleSide,depthWrite:false});
    tint.forceSinglePass=true;
    windows=batch(world,mergeParts(glass),tint,capacity);
    near.push(windows);
  }
  const all=[...near,distantBody,distantTrim];
  const wheelbase=Math.max(...tires.map(t=>t.at.x))-Math.min(...tires.map(t=>t.at.x));
  const turn=new T.Matrix4(), steer=new T.Matrix4(), offset=new T.Matrix4();
  const lampState=new T.Color();
  function add(car:Body, matrix:T.Matrix4, color:T.Color,time:number,hazards:boolean) {
    const i=shell.count;
    if (i===capacity) return far(matrix,color,"lane" in car);
    shell.setColorAt(i,color);
    const phase="lane" in car ? turnSignal(car,time):0;
    const flash=hazards && hazardsLit(time) ? 1:0;
    tail.setColorAt(i,lampState.setRGB("lane" in car ? Number(car.braking):car.travel===undefined ? -1:Number(!!car.motion?.stop),Math.max(flash,-phase),Math.max(flash,phase)));
    shell.setMatrixAt(i,matrix);
    cabin.setMatrixAt(i,matrix);
    tail.setMatrixAt(i,matrix);
    windows?.setMatrixAt(i,matrix);
    const curvature="lane" in car ? turnCurvature(car):car.motion?.bend??0;
    for (const {at,mesh} of tires) {
      turn.makeRotationZ(car.odometer/at.y);
      if (at.x<0 && curvature) {
        const angle=-Math.atan2(wheelbase*curvature,1+at.z*curvature);
        turn.premultiply(steer.makeRotationY(angle));
      }
      turn.setPosition(at);
      mesh.setMatrixAt(i,offset.multiplyMatrices(matrix,turn));
    }
    for (const mesh of near) mesh.count++;
  }
  function far(matrix:T.Matrix4,color:T.Color,powered:boolean) {
    distantTrim.setColorAt(distantTrim.count,lampState.setScalar(Number(powered)));
    distantBody.setColorAt(distantBody.count,color);
    distantBody.setMatrixAt(distantBody.count++,matrix);
    distantTrim.setMatrixAt(distantTrim.count++,matrix);
  }
  const signals=front.isEmpty() || rear.isEmpty() ? undefined:
    {front:front.getCenter(new T.Vector3()),rear:rear.getCenter(new T.Vector3())};
  return { all,add,far,stock,signals,lights:survey.centres() };
}

export const fleet=buildNow(buildFleet);

export function* buildFleet(world:T.Group, parking:ParkingSpace[], lamps={value:0},shade?:City["shade"],view?:City["view"],front?:City["front"]) {
  const models=new Map<TrafficModel,ReturnType<typeof model>>();
  const anchor=new Map<TrafficModel,T.Matrix4>();
  const all:T.InstancedMesh[]=[];
  const optics=front && runningLights(lamps,front);
  if(optics) {
    world.add(optics.mesh);
    all.push(optics.mesh);
  }
  function register(kind:TrafficModel,root:T.Object3D) {
    if(models.has(kind)) return;
    for(const child of root.children) {
      if(/^(Front|Rear)(Left|Right)Wheel$/.test(child.name)) child.name="wheel";
    }
    const vehicle=model(world,root,kind,lamps,shade);
    models.set(kind,vehicle);
    all.push(...vehicle.all);
    const transform=new T.Matrix4();
    if(kind==="miata") transform.makeScale(1.09,.986,1);
    if(kind==="sierra") transform.makeScale(.92,.91,1);
    if(kind==="integra") transform.makeScale(.84,.9,1);
    anchor.set(kind,transform.setPosition(...driverAnchor[kind]));
  }
  for(const kind of Object.keys(fleetModels) as Model[]) {
    const root=fleetModels[kind].make();
    yield;
    register(kind,root);
    yield;
  }
  for(const [kind,root] of streetModels()) {
    yield;
    register(kind,root);
    yield;
  }
  // A taxi rank also has a lane. Only moving cars may carry that discriminator.
  const space=({x,z,heading,travel,motion,cab,floor,display,paint,outdoorDeck,lift}:ParkingSpace,i:number):Parked=>({
    x,z,heading,travel,motion,cab,floor,display,paint,outdoorDeck,lift,id:parkedId(i),braking:false,odometer:travel??0,
    kind:display??modelFor(parkedId(i),false,!!cab),
  });
  const parked=parking.map(space);
  const parkedNear:Parked[]=[];
  const finish=new T.Color();
  const matrix=new T.Matrix4();
  const lights=batch(world,new T.BoxGeometry(.27,.13,.55),new T.MeshBasicMaterial({toneMapped:false}),72);
  const barOffset=new T.Matrix4();
  const colors=[new T.Color("#ff2821"),new T.Color("#3cbfff"),new T.Color("#122131")];
  const footprint=new T.Vector3();
  const contact=new T.MeshBasicMaterial({color:"#101520",transparent:true,opacity:.64,depthWrite:false});
  // Fade the footprint around bumpers and tyres without a second shadow pass.
  contact.defines={USE_UV:""};
  contact.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 edge=max(abs(vUv-.5)-vec2(.312,.218),0.)*vec2(5.32,3.55);
      diffuseColor.a*=1.-smoothstep(.01,1.,length(edge));`);
  };
  const shadow=batch(world,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),contact,384);
  const beacons=batch(world,cabBeacon(),new T.MeshBasicMaterial({vertexColors:true}),128);
  const drivers=batch(world,driverGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.78}),256);
  all.push(shadow,lights,beacons,drivers);
  const slope=new T.Matrix4();
  const seat=new T.Matrix4();
  const taxiYellow=new T.Color("#ffbd1c");
  const available=(kind:TrafficModel)=>models.has(kind) ? kind:kind==="sierra" ? "pickup":"camry";
  const signals=(kind:TrafficModel)=>models.get(available(kind))?.signals;
  const lenses=(kind:TrafficModel)=>models.get(available(kind))?.lights;
  function show(car:Body,eye:Pose,time:number,disabled?:number,seated?:ReadonlySet<number>) {
    const deck="outdoorDeck" in car && car.outdoorDeck;
    if(deck && !deck.visible)return;
    const dx=car.x-eye.x, dz=car.z-eye.z;
    const d2=dx*dx+dz*dz;
    if (d2 > (eye.height>65 ? 1180**2 : 510**2)) return;
    const cab="lane" in car ? isTaxi(car):!!car.cab;
    const display="display" in car ? car.display:undefined;
    const floor="floor" in car ? car.floor??0:0;
    const lift="lift" in car ? car.lift??0:0;
    // Keep nearby parked bodies available to the reversing sensors even
    // outside the camera. Skip other decks, lifted cars and reserved bays.
    if(d2<100 && "kind" in car && Math.abs(floor+lift-eye.height)<1.4) parkedNear.push(car);
    // Include cars outside the camera too. Either beam can reach
    // around the frame edge when the orbit faces across the street.
    if(d2<40**2 && shade?.blockers.enabled) {
      const body=trafficBodies["lane" in car ? roadModel(car):car.kind];
      shade.blockers.add(car.x,car.z,car.heading,body.length,body.width,floor+lift);
    }
    // Include both the elevated car and its contact shadow on the floor.
    if(view && !view.sees(car.x,floor+1+lift/2,car.z,4+Math.abs(lift)/2)) return;
    matrix.makeRotationY(Math.PI-car.heading).setPosition(car.x,floor+lift+.009,car.z);
    if("motion" in car && car.motion?.pitch)matrix.multiply(slope.makeRotationZ(-car.motion.pitch));
    if("lane" in car && car.motion?.roll)matrix.multiply(slope.makeRotationX(-car.motion.roll));
    const planned="lane" in car ? roadModel(car):car.kind;
    if(display && !models.has(display)) return;
    const kind=available(planned);
    const vehicle=models.get(kind)!;
    const paint="paint" in car && car.paint ? finish.set(car.paint):display ? vehicle.stock:cab ? taxiYellow:car.responder ? palette[0] : palette[(car.id*47+Math.floor(car.id/11))%palette.length];
    const adjacent=deck && Math.abs(eye.height-floor)>3.7;
    if(optics && lamps.value>.01 && "lane" in car && d2+(eye.height-floor)**2<220**2)
      optics.add(matrix,vehicle.lights,car.braking);
    if (!adjacent && d2+(eye.height-floor)**2 < 74**2) {
      if (car.responder) {
        for(let i=0;i<2;i++) {
          barOffset.makeTranslation(0,1.929,.277*(2*i-1)).premultiply(matrix);
          lights.setMatrixAt(lights.count,barOffset);
          lights.setColorAt(lights.count++,colors[car.duty && Math.floor(time*6)%2===i ? i:2]);
        }
      }
      if(cab && beacons.count<128) beacons.setMatrixAt(beacons.count++,matrix);
      if((("lane" in car && car.duty!=="service") || cab || ("travel" in car && car.travel!==undefined) || seated?.has(car.id)) && drivers.count<256) {
        seat.multiplyMatrices(matrix,anchor.get(kind)!);
        drivers.setMatrixAt(drivers.count,seat);
        drivers.setColorAt(drivers.count++,cab ? palette[0] : palette[(car.id%3)*4]);
      }
      vehicle.add(car,matrix,paint,time,car.id===disabled || ("lane" in car && car.duty==="service"));
      const {length,width}=trafficBodies[kind];
      matrix.scale(footprint.set(length*1.16,1,width*1.33));
      matrix.elements[13]=floor+.026;
      if (shadow.count<384) shadow.setMatrixAt(shadow.count++,matrix);
    } else vehicle.far(matrix,paint,"lane" in car || car.travel!==undefined);
  }
  function draw(cars:Motorist[],eye:Pose,time:number,trip?:Trip,disabled?:number,seated?:ReadonlySet<number>,garage?:ParkingSpace[],outside=true) {
    parkedNear.length=0;
    for (const mesh of all) mesh.count=0;
    if(garage) for(const [i,stall] of garage.entries())show(space(stall,i),eye,time);
    if(outside)for (const car of cars) {
      if(!car.bus && !car.bike)show(car,eye,time);
      else if(car.bus && shade?.blockers.enabled)
        shade.blockers.add(car.x,car.z,car.heading,busBody.length,busBody.width);
    }
    if(outside)for (const car of parked) {
      if (car.cab && trip && ((car.x===trip.from.x && car.z===trip.from.z) ||
        (car.x===trip.to.x && car.z===trip.to.z))) continue;
      show(car,eye,time,disabled,seated);
    }
    shade?.blockers.upload();
    for (const mesh of all) {
      mesh.visible=mesh.count>0;
      if(!mesh.visible) continue;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
      mesh.instanceMatrix.needsUpdate=true;
      if (mesh.instanceColor) {
        mesh.instanceColor.clearUpdateRanges();
        mesh.instanceColor.addUpdateRange(0,mesh.count*3);
        mesh.instanceColor.needsUpdate=true;
      }
    }
  }
  return Object.assign(draw,{register,parkedNear,signals,lenses});
}
