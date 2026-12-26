import { Vector3, type PerspectiveCamera } from "three";
import { roadBodies } from "../../city/fleet/specs";
import { unitsPerMetre as unit, type RoadLayout } from "./layout";

type Rect={left:number;right:number;top:number;bottom:number};

// Cache the reset projection. Subsequent orbit and zoom gestures must not
// trigger a new fit or the camera would keep pulling back from the car.
export function parkedExtent(camera:PerspectiveCamera,layout:RoadLayout):Rect {
  const {length,width,height}=layout.dimensions ?? roadBodies.integra;
  const floor=layout.wheelCenterY-layout.rollingRadius;
  const p=new Vector3();
  const box={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
  camera.updateMatrixWorld();
  function include(x:number,y:number,z:number) {
    p.set(x,floor+y,z).project(camera);
    box.left=Math.min(box.left,p.x);
    box.right=Math.max(box.right,p.x);
    box.top=Math.min(box.top,-p.y);
    box.bottom=Math.max(box.bottom,-p.y);
  }
  // Include the bumpers, roof corners and contact patches. Full-height
  // corners above the bumpers would reserve space for empty air.
  for(const end of [-1,1]) for(const side of [-1,1]) {
    const x=length*unit*end, z=width*unit*side;
    include(x*.5,height*unit*.11,z*.42);
    include(x*.5,height*unit*.56,z*.46);
    include(x*.21,height*unit,z*.39);
    include(end<0 ? layout.frontAxleX : layout.rearAxleX,0,z*.5);
  }
  return box;
}

export function fitParked(camera:PerspectiveCamera,box:Rect,width:number,height:number,
  top:number,bottom:number,keysRight:number,keysTop:number) {
  const left=(1+box.left)*width/2, right=(1+box.right)*width/2;
  const roof=(1+box.top)*height/2, tires=(1+box.bottom)*height/2;
  const gap=5;
  if(roof>=top+gap && tires<=bottom-gap && (left>=keysRight+gap || tires<=keysTop-gap))return;
  // Take the larger of the spaces above and beside the shifter. In
  // landscape the keys stack on the left, in portrait they span the car.
  const fit=(x:number,y:number)=>Math.min(1,(width-x-2*gap)/(right-left),(y-top-2*gap)/(tires-roof));
  const above=fit(0,keysTop), beside=fit(keysRight,bottom);
  const scale=Math.max(above,beside);
  if(scale<=0)return;
  const x=beside>above ? keysRight : 0;
  const y=beside>above ? bottom : keysTop;
  const offsetX=(left+right)*scale/2-(x+width)/2;
  const offsetY=(roof+tires)*scale/2-(top+y)/2;
  camera.setViewOffset(width*scale,height*scale,offsetX,offsetY,width,height);
}

export function studioFraming(camera:PerspectiveCamera,mount:HTMLElement,layout:RoadLayout) {
  let extent:Rect|undefined;
  let dirty=false;
  const observer=new ResizeObserver(()=>{dirty=true;});
  function clear() {
    observer.disconnect();
    extent=undefined;
    if(camera.view?.enabled)camera.clearViewOffset();
  }
  function frame(engineDistance?:number) {
    clear();
    if(engineDistance) {
      // The transverse inspection window spans the four cylinders and
      // both shafts. Fit that area between the keys and camera strip.
      const scale=unit*.129*camera.projectionMatrix.elements[5]/engineDistance;
      const x=2.15*scale/camera.aspect;
      extent={left:-x,right:x,top:-2.02*scale,bottom:1.94*scale};
    } else extent=parkedExtent(camera,layout);
    mount.parentElement?.querySelectorAll(".vehicle-overlay,.sim-heading,.sim-camera-row")
      .forEach(el=>observer.observe(el));
    dirty=true;
  }
  function update() {
    if(!extent || !dirty)return;
    dirty=false;
    if(camera.view?.enabled)camera.clearViewOffset();
    const parent=mount.parentElement;
    const keys=parent?.querySelector(".studio-shifter .gear-buttons")?.getBoundingClientRect();
    if(!parent || !keys?.width)return;
    const stage=mount.getBoundingClientRect();
    const top=parent.querySelector(".sim-heading")?.getBoundingClientRect().bottom ?? stage.top;
    const bottom=parent.querySelector(".sim-camera-row")?.getBoundingClientRect().top ?? stage.bottom;
    fitParked(camera,extent,stage.width,stage.height,top-stage.top,bottom-stage.top,
      keys.right-stage.left,keys.top-stage.top);
  }
  return {frame,update,clear};
}
