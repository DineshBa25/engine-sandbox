import {Box3,Ray,Vector3} from "three";
import {engines,length} from "./dimensions";
import {pivot} from "./taxiPath";
import {plugEnd} from "./pylon";
import type {Actuators} from "./actuators";
import {deflection,outerDeflection} from "./wingPlan";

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
  // Include full trim and elevator travel, including the tip wicks.
  ...[-1,1].map(side=>bounds(57,6.2,side>0 ? 0:-15.6,72,12.6,side>0 ? 15.6:0)),
];

// Only push the eye out if it actually enters a volume. A raycast
// against the full model would visit the fan blades every frame.
export function exteriorEye(){
  const ray=new Ray();
  const volumes=shell.slice();
  const panels:Box3[]=[];
  function flexible(box:Box3,z:number,far=z){
    volumes.push(box);
    const low=box.min.y,high=box.max.y,a=deflection(z),b=deflection(far);
    const c=outerDeflection(z),d=outerDeflection(far);
    return (tip:number,outer:number)=>{
      // Opposing bends can put the extremum between the end ribs.
      box.min.y=low+Math.min(a*tip,b*tip)+Math.min(c*outer,d*outer);
      box.max.y=high+Math.max(a*tip,b*tip)+Math.max(c*outer,d*outer);
    };
  }
  const wings=[-1,1].map(side=>{
    const parts=engines.filter(e=>e.z*side>0).map(({x,y,z})=>
      flexible(bounds(x,y-1.98,z-1.98,x+plugEnd+.05,y+1.98,z+1.98),z));
    // The underside at the forward spar sits well above the engine
    // axis. Keep the path behind the exhaust clear of the lower box
    // that protects the extended flaps and their track fairings.
    for(const [x,end,z,far,y,top] of [[21,47,3,11.4,2.4,6],
      [26,36,11.4,22,3.82,6.75],[36,47,11.4,22,3,6.75],
      [32,48,22,32,3.8,7],[40,50.05,32,40,5,8.04]]){
      const panel=bounds(x,y,side>0 ? z:-far,end,top,side>0 ? far:-z);
      panels.push(panel);
      parts.push(flexible(panel,z,far));
    }
    let previous=0,lastOuter=0;
    return (controls?:Actuators)=>{
      const tip=controls?.tip(side)??0;
      const outer=controls?.outerBend(side)??0;
      if(tip===previous && outer===lastOuter)return;
      previous=tip;lastOuter=outer;
      for(const move of parts)move(tip,outer);
    };
  });
  function below(eye:Vector3,boxes:Box3[]){
    for(const {min,max} of boxes){
      const gap=Math.max(0,min.x-eye.x,eye.x-max.x,min.z-eye.z,eye.z-max.z);
      eye.y=Math.min(eye.y,min.y-.025+1.35*gap);
    }
  }
  return (eye:Vector3,target:Vector3,controls?:Actuators,inspection:"gear"|"engine"|"free"="free")=>{
    for(const adjust of wings)adjust(controls);
    if(inspection==="gear"){
      // The wing settles several metres during lift dump. Following a
      // shallow ray OUT of a descending box can carry the gear camera
      // right through another nacelle. Stay below the moving underside.
      // Slope the ceiling away from the edges for a continuous orbit.
      below(eye,volumes);
      return eye;
    }
    // A level orbit behind the reverser can graze the spar's underside.
    // Follow that ceiling before resolving the nacelle itself. Otherwise
    // a shallow ray exits behind the flaps, well past the desired eye.
    for(let i=0;i<volumes.length;i++){
      if(inspection==="engine")below(eye,panels);
      const hit=volumes.find(box=>box.containsPoint(eye));
      if(!hit)break;
      ray.direction.subVectors(eye,target).normalize();
      ray.origin.copy(eye);
      if(!ray.intersectBox(hit,eye))break;
      eye.addScaledVector(ray.direction,.01);
    }
    return eye;
  };
}
