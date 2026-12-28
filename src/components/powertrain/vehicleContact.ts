import {SceneShader} from "../../SceneShader";
import * as T from "three";
import { roadBodies, type RoadModel } from "../../city/fleet/specs";
import { handles } from "./integra/latches";
import { truckHandles } from "./pickup/doors";
import { unitsPerMetre as scale, vehicleLayout, type RoadLayout } from "./layout";
import type { GroundPlane } from "./terrainRide";

// City lamps contribute to the paving after the sun shadow. Approximate the
// light blocked by the underbody, tyre contacts and the swinging door on one
// small, depth-tested surface. Coordinates in the shader are road metres.
const vertexShader=`
  uniform vec2 grade;
  varying vec2 road;
  void main() {
    road=position.xz;
    vec3 p=position;
    p.y+=dot(grade,road);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;
const fragmentShader=`
  uniform vec2 shell,track;
  uniform vec4 door;
  uniform float axle,radius,amount;
  varying vec2 road;
  void main(){
    // Rounded sill and bumper edges with a wider penumbra under the truck.
    vec2 q=abs(road)-shell+vec2(.34);
    float d=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-.34;
    float edge=d*clamp(.35/radius,.79,1.15);
    float shade=.66*(1.-smoothstep(-.41,.26,edge))+.19*(1.-smoothstep(-.18,.72,d));
    float halfTrack=road.x<0.?track.x:track.y;
    vec2 tyre=vec2(abs(road.x)-axle,abs(road.y)-halfTrack);
    float r=length(tyre/vec2(radius,.44*radius));
    shade=max(shade,.99*(1.-smoothstep(.44,1.68,r)));
    if(abs(door.w)>.001){
      vec2 v=road-door.xy;
      float t=clamp(dot(v,door.zw)/dot(door.zw,door.zw),0.,1.);
      float spread=length(v-t*door.zw);
      float leaf=.49*smoothstep(.001,.7,abs(door.w))*(1.-smoothstep(.05,.53,spread));
      shade+=leaf*(1.-shade);
    }
    gl_FragColor=vec4(0.,0.,0.,amount*shade);
  }
`;

export function vehicleContact(rig:T.Group,body:T.Group,model:RoadModel,layout:RoadLayout) {
  const mid=(layout.frontAxleX+layout.rearAxleX)*.5;
  const {length,width}=roadBodies[model];
  const grade=new T.Vector2(),door=new T.Vector4(0,0,0,0);
  const amount={value:0};
  const material=new SceneShader({
    vertexShader,fragmentShader,transparent:true,depthWrite:false,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{
      shell:{value:new T.Vector2(length/2,width/2)},
      track:{value:new T.Vector2(layout.wheelCenterZ,layout.rearTrackHalf??layout.wheelCenterZ).divideScalar(scale)},
      axle:{value:(layout.rearAxleX-mid)/scale},radius:{value:layout.rollingRadius/scale},
      door:{value:door},grade:{value:grade},amount,
    },
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(length+1.5,width+3.3).rotateX(-Math.PI/2),material);
  mesh.name="Vehicle contact";
  mesh.visible=false;
  mesh.position.x=mid;
  mesh.scale.setScalar(scale);
  mesh.renderOrder=-1;
  mesh.raycast=()=>{};
  rig.add(mesh);
  const hinges=model==="sierra" ? truckHandles:model==="integra" ? handles:[];
  const panels=hinges.map(h=>({h,pivot:body.getObjectByName(h.name)}));
  const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  let coverage=0;
  return {
    place(plane:GroundPlane) {
      // The rig follows the springs. Keep the shadow on the road, including
      // in multi-level parking, and fade where a plane would span a step.
      mesh.position.y=ground+(plane.height+.006)*scale-rig.position.y;
      grade.set(plane.dx,plane.dz);
      coverage=1-T.MathUtils.smoothstep(plane.warp,.012,.058);
    },
    update(enabled:boolean,lamps:number) {
      mesh.visible=enabled && coverage>0;
      if(!mesh.visible)return;
      amount.value=(.65+.31*lamps)*coverage;
      door.set(0,0,0,0);
      // One door can be in use. Follow its pivot through the closing stroke.
      let widest=0;
      for(const {h,pivot} of panels) {
        const angle=Math.abs(pivot?.rotation.y??0);
        if(angle<=widest)continue;
        widest=angle;
        door.set(h.x-mid/scale,h.side*h.z,h.span*Math.cos(angle),h.side*h.span*Math.sin(angle));
      }
    },
  };
}
