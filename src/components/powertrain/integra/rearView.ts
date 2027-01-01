import { roadRange } from "../../../city/roadLens";
import * as T from "three";
import { unitsPerMetre } from "../layout";
import { observe, reverseLens, type Surroundings } from "./assistance";
import { bodies, roadBodies, type Model, type RoadModel } from "../../../city/fleet/specs";
import { driverAnchor } from "../../../city/fleet/interiors";

export type DriverCar={root:T.Group;kind:Model} | {
  root:T.Group;body:T.Group;detail:T.Group;m:{glass:T.MeshStandardMaterial};sierra?:true;
};

const sierraLensX=17.35;
// Distance from the vehicle origin to the rear lens, in metres. The
// Sierra uses the truck's chassis coordinates instead of a body midpoint.
export function rearLensX(model:RoadModel) {
  if(model==="sierra")return sierraLensX/unitsPerMetre;
  if(model==="integra")return reverseLens.x;
  return bodies[model].length/2;
}

export function rearAlert(rig:T.Group,model:RoadModel,near?:Surroundings,curvature=0,rearAxle?:number) {
  if(!near)return;
  const p={x:rig.position.x/unitsPerMetre,z:rig.position.z/unitsPerMetre,heading:-rig.rotation.y,curvature,rearAxle};
  const warning=observe(p,near,true,rearLensX(model),roadBodies[model].width/2);
  return warning.close ? "Stop":warning.cross ? "Cross":undefined;
}

/** The dashboard and the full-screen view use the same physical lens. */
function rearPosition(car:DriverCar, position:T.Vector3, reverse:boolean) {
  if("kind" in car) {
    const {length,height}=bodies[car.kind];
    position.set(length/2-(reverse ? 0:.34),height*(reverse ? .49:.76),0);
  } else if(car.sierra) position.set(reverse ? sierraLensX:16.1,reverse ? 1.1:3.75,0);
  else position.set(reverse ? reverseLens.x:1.91,reverse ? reverseLens.y:1.08,0);
  car.root.localToWorld(position);
}

/** Keep a broad horizontal field in landscape. Limit vertical distortion on
 * a tall phone. Follow the chassis so a hill does not hide the road. */
export function frameRear(car:DriverCar,camera:T.PerspectiveCamera,body:T.Quaternion) {
  rearPosition(car,camera.position,true);
  camera.rotation.set(-.36,-Math.PI/2,0,"YXZ");
  camera.quaternion.premultiply(car.root.getWorldQuaternion(body));
  const fov=T.MathUtils.clamp(2*T.MathUtils.radToDeg(Math.atan(1.45/camera.aspect)),65,104);
  if(camera.near!==.056 || camera.fov!==fov) {
    camera.near=.056;
    camera.fov=fov;
    camera.updateProjectionMatrix();
  }
}

function mirrorCrops(car:DriverCar) {
  // Some builders join both lenses into one mesh. Work in vehicle space
  // so both the joined mirrors and the Bronco's translated pods line up.
  const mirrors:T.Mesh[]=[];
  const half=new T.Box3();
  const point=new T.Vector3();
  car.root.updateWorldMatrix(true,true);
  const local=car.root.matrixWorld.clone().invert();
  car.root.traverse(part=>{
    if(!(part instanceof T.Mesh)) return;
    if("kind" in car ? part.material.name!=="SideMirror" :
      !["LeftMirror","RightMirror"].includes(part.name)) return;
    mirrors.push(part);
    const matrix=local.clone().multiply(part.matrixWorld);
    const position=part.geometry.getAttribute("position");
    for(let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).applyMatrix4(matrix);
      point.z=Math.abs(point.z);
      half.expandByPoint(point);
    }
  });
  const mid=half.getCenter(new T.Vector3());
  const size=half.getSize(new T.Vector3());
  return mirrors.map(mirror=>{
    const matrix=local.clone().multiply(mirror.matrixWorld);
    const position=mirror.geometry.getAttribute("position");
    const uv=new T.BufferAttribute(new Float32Array(position.count*2),2);
    for(let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).applyMatrix4(matrix);
      const side=Math.sign(point.z);
      uv.setXY(i,.5+side*.29+.36*(point.z-side*mid.z)/size.z,
        .48+.51*(point.y-mid.y)/size.y);
    }
    mirror.geometry.setAttribute("uv",uv);
    return {mirror,stock:mirror.material};
  });
}

// X, height and width of the reflector in each existing mirror housing.
const mirrorSeats:Partial<Record<Model,[number,number,number]>>={
  pickup:[-.684,1.805,.232],mini:[-.372,1.242,.209],
  carrera:[-.264,1.153,.218],runner:[-.407,1.64,.228],
  prius:[-.215,1.274,.198],miata:[-.043,1.1,.2],
};

// A single wide feed supplies all three mirror crops and the reversing screen.
export function rearView(car:DriverCar) {
  const fleet="kind" in car;
  const sierra=!fleet && car.sierra;
  const [x,y,w]=fleet ? mirrorSeats[car.kind] ?? [
    driverAnchor[car.kind][0]-.37,driverAnchor[car.kind][1]+.783,.218,
  ] : sierra ? [-1.899,4.48,1.12] : [-.149,1.238,.213];
  const target=new T.WebGLRenderTarget(512,224);
  target.texture.colorSpace=T.SRGBColorSpace;
  const rear=new T.PerspectiveCamera(reverseLens.fov,target.width/target.height,.4,roadRange*unitsPerMetre);
  const glass=new T.MeshBasicMaterial({map:target.texture,side:T.DoubleSide});
  const mirrors=mirrorCrops(car);
  const center=new T.Mesh(new T.PlaneGeometry(w,w*.246),glass);
  center.position.set(x,y,0);
  center.rotation.y=Math.PI/2;
  const uv=center.geometry.getAttribute("uv");
  for(let i=0;i<uv.count;i++) {
    uv.setXY(i,.5+(.5-uv.getX(i))*.65,.5+(uv.getY(i)-.5)*.4);
  }
  if(fleet && !mirrorSeats[car.kind]) {
    const housing=new T.Mesh(new T.BoxGeometry(w+.014,.067,.027),new T.MeshStandardMaterial({color:0x101417}));
    housing.position.z=-.015;
    center.add(housing);
    const rise=bodies[car.kind].height-y;
    const stem=new T.Mesh(new T.BoxGeometry(.021,rise,.018),housing.material);
    stem.position.set(0,rise/2,-.014);
    center.add(stem);
  }
  (fleet ? car.root : car.detail).add(center);
  center.visible=false;
  function show(on:boolean) {
    for(const {mirror,stock} of mirrors) mirror.material=on ? glass:stock;
    center.visible=on;
  }
  const available=()=>fleet || (car.detail.visible && car.body.visible);
  function pose(rig:T.Group,reverse:boolean) {
    if(!available())return;
    rearPosition(car,rear.position,reverse);
    rear.rotation.set(reverse ? (!fleet && !sierra ? -reverseLens.pitch:-.155):-.075,rig.rotation.y-Math.PI/2,0,"YXZ");
    return rear;
  }
  function render(rig:T.Group,renderer:T.WebGLRenderer,scene:T.Scene) {
    if(!available())return;
    const previous=renderer.getRenderTarget(), shadows=renderer.shadowMap.autoUpdate;
    const visible=rig.visible;
    // Never sample the feed while writing it, or rebuild the sun's shadow map.
    rig.visible=false;
    renderer.shadowMap.autoUpdate=false;
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene,rear);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.shadowMap.autoUpdate=shadows;
      rig.visible=visible;
    }
  }
  function dispose() {
    show(false);
    center.removeFromParent();
    for(const part of center.children) if(part instanceof T.Mesh) {
      part.geometry.dispose();
      part.material.dispose();
    }
    center.geometry.dispose();
    glass.dispose();
    target.dispose();
  }
  return {show,pose,render,dispose,texture:target.texture};
}
