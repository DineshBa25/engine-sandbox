import {Box3,Ray,Vector3} from "three";
import {engines,length} from "./dimensions";
import {pivot} from "./taxiPath";

// Conservative bounds in airframe coordinates. Leave room for the near
// plane on a portrait phone and space below the belly for the gear view.
function bounds(x:number,y:number,z:number,end:number,top:number,far:number){
  return new Box3(new Vector3(x-pivot,y,z),new Vector3(end-pivot,top,far)).expandByScalar(.55);
}
const shell=[
  bounds(0,2.34,-3.57,57,10.75,3.57),
  bounds(57,4.1,-3.52,64,10.75,3.52),
  bounds(64,5.02,-2.55,length,10.25,2.55),
  bounds(55,9,-.86,length,24.17,.86),
  ...engines.map(({x,y,z})=>bounds(x,y-1.98,z-1.98,x+7.1,y+1.98,z+1.98)),
];
for(const side of [-1,1]){
  for(const [x,end,z,far,y,top] of [[21,47,3,12,2.4,5.9],[26,46,12,22,2.9,5.4],
    [32,48,22,32,3.8,6],[40,49.6,32,40,5,6.7],[57,71.5,0,15.2,7.4,11]]){
    shell.push(bounds(x,y,side>0 ? z:-far,end,top,side>0 ? far:-z));
  }
}

// Only push the eye out if it actually enters a volume. A raycast
// against the full model would visit the fan blades every frame.
export function exteriorEye(){
  const ray=new Ray();
  return (eye:Vector3,target:Vector3)=>{
    ray.direction.subVectors(eye,target).normalize();
    for(let i=0;i<shell.length;i++){
      const hit=shell.find(box=>box.containsPoint(eye));
      if(!hit)break;
      ray.origin.copy(eye);
      if(!ray.intersectBox(hit,eye))break;
      eye.addScaledVector(ray.direction,.01);
    }
    return eye;
  };
}
