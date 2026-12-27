import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type {DrivetrainTelemetry} from "../../../engine";
import {bankPhase,l84} from "../../../sierraEngine";
import {pinRise,shaftY} from "../../../inlineFour";
import {cylinder,createCamLobeGeometry,createSuspensionLink} from "../geometry";
import type {pickupDriveline} from "./driveline";

const V=T.Vector3;
const radius=.345*l84.stroke/l84.bore;
const rodLength=1.126,camY=.565;
const boreSpace=.84;
const xAt=(i:number)=>-6.16+i*boreSpace;
const surface=(color:string,metalness=.53,roughness=.39)=>
  new T.MeshStandardMaterial({color,metalness,roughness});

// The crankpin angle in each local bank plus its 45 degree inclination
// gives the same world-space pin for an odd/even pair of rods.
export function crossPlane(engine:T.Group,steel:T.MeshStandardMaterial,dark:T.MeshStandardMaterial,
  block:T.MeshStandardMaterial,head:T.MeshStandardMaterial,
  cut:Parameters<typeof pickupDriveline>[4],label:Parameters<typeof pickupDriveline>[5]) {
  const crank=new T.Group(),cam=new T.Group();
  crank.position.y=shaftY;
  cam.position.y=shaftY+camY;
  engine.add(crank,cam);
  const alloy=surface("#c7cbd0"),iron=surface("#5a5150");
  const rubber=surface("#20252b",.12,.61),lid=surface("#333c4b",.41);
  const red=surface("#b7442a"),brass=surface("#bd9768");
  const cover=surface("#a5adb7"),coilPack=surface("#282832",.19,.59);
  cut(cover,.12);cut(coilPack,.18);cut(red,.18);
  cut(lid,.11);
  cut(iron,.36);
  const root=new T.Group();
  engine.add(root);
  const heads:T.Object3D[]=[],pistons:T.Object3D[]=[],pipes:T.Object3D[]=[];
  const dynamic:Array<(angle:number,flash:number)=>void>=[];
  const box=(w:number,h:number,d:number,m:T.Material,x:number,y:number,z=0)=>{
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    o.position.set(x,y,z);
    return o;
  };
  function pipe(points:T.Vector3[],r:number,material:T.Material) {
    const curve=new T.CatmullRomCurve3(points);
    return new T.Mesh(new T.TubeGeometry(curve,points.length*4,r,8,false),material);
  }
  // Collapse only rigid pieces with a shared material and a common pivot.
  function batch(group:T.Group) {
    const buckets=new Map<T.Material,T.Mesh[]>();
    for(const child of group.children) {
      if(!(child instanceof T.Mesh))continue;
      if(!buckets.has(child.material))buckets.set(child.material,[]);
      buckets.get(child.material)!.push(child);
    }
    for(const [material,meshes] of buckets) {
      if(meshes.length<2)continue;
      const indexed=meshes.every(m=>m.geometry.index);
      const parts=meshes.map(m=>{
        m.updateMatrix();
        const g=!indexed && m.geometry.index ? m.geometry.toNonIndexed():m.geometry.clone();
        return g.applyMatrix4(m.matrix);
      });
      group.remove(...meshes);
      group.add(new T.Mesh(mergeGeometries(parts),material));
      for(const g of parts)g.dispose();
      for(const m of meshes)m.geometry.dispose();
    }
  }
  const pan=box(3.82,.45,1.31,dark,-4.92,shaftY-.88);
  root.add(pan,box(4.06,.09,1.6,steel,-4.92,shaftY-.64));
  const front=cylinder(.125,.77,steel);
  front.position.x=-6.65;
  const rear=cylinder(.19,.59,steel);
  rear.position.x=-3.23;
  crank.add(front,rear);
  for(let i=0;i<=4;i++){
    const bearing=cylinder(.156,.38,steel);
    bearing.position.x=xAt(i)-boreSpace/2;
    crank.add(bearing);
    root.add(box(.16,.16,1.35,block,bearing.position.x,shaftY-.25));
    for(const sign of [-1,1])root.add(box(.094,.24,.094,steel,bearing.position.x,shaftY-.24,sign*.47));
    if(i===4)continue;
    const angle=bankPhase(2*i+1)+Math.PI/4;
    const pin=cylinder(.104,.51,alloy,18);
    pin.position.set(xAt(i),radius*Math.cos(angle),radius*Math.sin(angle));
    crank.add(pin);
    for(const shift of [-.246,.246]){
      const web=box(.097,.71,.23,dark,xAt(i)+shift,.02*Math.cos(angle),.02*Math.sin(angle));
      web.rotation.x=angle;
      const weight=cylinder(.211,.126,iron,15);
      weight.position.set(web.position.x,-.3*Math.cos(angle),-.3*Math.sin(angle));
      crank.add(web,weight);
    }
  }
  const shaft=cylinder(.086,3.97,steel);
  shaft.position.x=-4.92;
  cam.add(shaft);
  const plenum=box(3.61,.53,1.06,rubber,-4.94,.86);
  engine.add(plenum);
  for(let i=0;i<10;i++)root.add(box(.047,.087,1.02,dark,-6.5+i*.348,1.138));
  const throttle=cylinder(.27,.56,alloy);
  throttle.position.set(-6.97,.86,0);
  root.add(throttle,pipe([new V(-7.2,.86,0),new V(-7.63,.86,-.38),new V(-7.6,.68,-1.73),
    new V(-7.43,.39,-2.25)],.202,rubber),box(1.25,.85,1.06,rubber,-7,.3,-2.5));
  const spring=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:65},(_,i)=>
    new V(.061*Math.cos(i*Math.PI/7),i/64*.235,.061*Math.sin(i*Math.PI/7)))),50,.012,5,false);
  const lobe=createCamLobeGeometry();
  for(const sign of [1,-1]){
    const tilt=sign*Math.PI/4,stagger=-sign*.104;
    const bank=new T.Group();
    bank.position.y=shaftY;
    bank.rotation.x=tilt;
    engine.add(bank);
    const casting=new T.Group();
    bank.add(casting);
    const deck=box(3.83,.28,1,head,-4.9+stagger,1.89);
    bank.add(deck);
    heads.push(deck);
    casting.add(box(3.83,.045,1.02,dark,deck.position.x,1.729),
      box(3.86,.36,.9,lid,deck.position.x,2.345),
      box(3.83,.085,.94,cover,deck.position.x,2.144));
    for(const z of [-.44,.44])casting.add(box(3.84,1.06,.104,block,deck.position.x,1.17,z));
    const rail=cylinder(.044,3.7,brass,12);
    rail.position.set(deck.position.x,1.94,-sign*.63);
    casting.add(rail);
    const header=pipe([new V(-6.27,-.36,sign*1.95),new V(-5.2,-.61,sign*1.92),
      new V(-3.3,-.84,sign*1.91),new V(-2.58,-1.26,sign*1.98),new V(-1.52,-1.64,sign*2.02),
      new V(.4,-1.73,sign*1.9),new V(1.16,-1.77,.53+sign*.12)],.123,iron);
    engine.add(header);
    pipes.push(header);
    const cat=cylinder(.203,.82,steel,16);
    cat.position.set(-.88,-1.67,sign*2.01);
    root.add(cat);
    for(let i=0;i<4;i++){
      const number=2*i+(sign>0 ? 1:2),x=xAt(i)+stagger;
      const phase=bankPhase(number);
      const crown=surface("#aeb9c6",.65,.27);
      const piston=new T.Group(),rod=new T.Group();
      const slug=new T.Mesh(new T.CylinderGeometry(.345,.295,.262,24),crown);
      slug.position.y=.051;
      piston.add(slug,cylinder(.055,.699,steel,14));
      for(const h of [.102,.131,.164]){
        const ring=new T.Mesh(new T.TorusGeometry(.342,.011,5,24),dark);
        ring.rotation.x=Math.PI/2;ring.position.y=h;
        piston.add(ring);
      }
      const big=cylinder(.148,.154,alloy,20);
      big.position.y=-rodLength/2;
      const little=cylinder(.087,.146,alloy,16);
      little.position.y=rodLength/2;
      rod.add(big,little,box(.1,rodLength,.106,alloy,0,0),box(.145,.08,.35,alloy,0,-rodLength/2));
      batch(rod);batch(piston);
      piston.name="Piston "+number;rod.name="Rod "+number;
      bank.add(piston,rod);
      pistons.push(piston,rod);
      const welt=box(.095,1.25,.82,block,x-.409,1.087);
      casting.add(welt,box(.38,.18,.53,coilPack,x,2.581),box(.27,.041,.42,red,x,2.674));
      const plug=new T.Mesh(new T.CylinderGeometry(.038,.038,.298,10),alloy);
      plug.position.set(x,1.84,sign*.35);
      casting.add(plug,pipe([new V(x,2.55,sign*.29),new V(x-.08,2.25,sign*.65),
        new V(x,1.92,sign*.51),plug.position.clone()],.028,rubber));
      casting.add(pipe([new V(x,1.87,sign*.43),new V(x,1.83,sign*.82),
        new V(x+.12,1.56,sign*1.14),new V(x+.25,1.73-.16*i,sign*(1.025+.16*i))],.086,iron));
      root.add(pipe([new V(x,.99,sign*.27),new V(x,.95,sign*.74),
        new V(x,.69,sign*.98),new V(x,.585,sign*.99)],.122,rubber));
      const valves=[-1,1].map((side,j)=>{
        const vx=x+side*.153;
        const push=new T.Group(),valve=new T.Group();
        const seal=new T.Mesh(new T.CylinderGeometry(.102,.102,.033,14),alloy);
        const stem=new T.Mesh(new T.CylinderGeometry(.021,.021,.49,8),alloy);
        stem.position.y=.245;
        valve.add(stem,seal);batch(valve);
        valve.position.x=vx;
        const coil=new T.Mesh(spring,steel);
        coil.position.set(vx,2.005,0);
        const rocker=new T.Group();
        rocker.position.set(vx,2.288,-sign*.23);
        rocker.add(box(.087,.074,.615,steel,0,0));
        const sock=new V(vx,.53,-sign*.45);
        push.add(createSuspensionLink(sock,new V(vx,2.228,-sign*.476),.025,steel));
        const nose=new T.Mesh(lobe,alloy);
        nose.rotation.x=tilt+phase/2-(j ? 1.75:.25)*Math.PI;
        nose.scale.set(.48,.81,.81);
        nose.position.x=vx;
        cam.add(nose);
        bank.add(valve,coil,push,rocker);
        return {valve,coil,push,rocker};
      });
      dynamic.push((angle,flash)=>{
        const theta=angle+phase;
        const z=Math.sin(theta)*radius,y=Math.cos(theta)*radius,rise=pinRise(rodLength,z);
        piston.position.set(x,y+rise,0);
        rod.position.set(x,y+rise/2,z/2);
        rod.rotation.x=Math.atan2(-z,rise);
        const stroke=theta%(4*Math.PI);
        crown.emissive.setRGB(stroke>=2*Math.PI && stroke<2.135*Math.PI ? flash:0,.015,0);
        for(let j=0;j<2;j++){
          const {valve,coil,push,rocker}=valves[j];
          const t=stroke/Math.PI-(j ? 3:0);
          const lift=t>=0 && t<=1 ? .092*Math.sin(Math.PI*t)**2:0;
          valve.position.y=1.734-lift;
          coil.scale.y=1-lift/.235;
          rocker.rotation.x=sign*lift/.245;
          push.position.y=lift;
        }
      });
    }
    batch(casting);
  }
  const tail=pipe([new V(1.16,-1.77,.53),new V(3.12,-1.75,1.61),new V(9.98,-1.74,1.61),
    new V(11.55,-.48,1.61),new V(13.02,-1.68,1.61),new V(14.33,-1.93,1.82)],.124,iron);
  engine.add(tail);
  batch(root);batch(crank);batch(cam);
  label(heads[0],"V8 CYLINDER HEADS",heads,new V(0,.35,0));
  label(cam,"CAMSHAFT",[cam],new V(-4.9,.35,0));
  label(pistons[2],"PISTONS",pistons,new V(0,.48,0));
  label(crank,"CROSS-PLANE CRANK",[crank],new V(-4.87,-.5,0));
  label(plenum,"INTAKE",[plenum],new V(0,.55,0));
  label(pipes[0],"EXHAUST",[...pipes,tail],new V(-3,-.8,1.92));
  return (state:DrivetrainTelemetry)=>{
    const angle=state.crankAngle;
    crank.rotation.x=angle;
    cam.rotation.x=angle*.5;
    const burning=state.running && state.engineRpm>510 && (state.firing ?? state.status!=="Limit");
    const flash=burning ? .64+.74*(state.load ?? state.throttle/100):0;
    for(const move of dynamic)move(angle,flash);
  };
}
