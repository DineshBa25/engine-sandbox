import {SceneShader} from "../../SceneShader";
import * as T from "three";
import type { DrivetrainTelemetry } from "../../engine";
import type { VehicleModel } from "./vehicles";
import { unitsPerMetre as scale, vehicleLayout } from "./layout";
import { tail } from "./pickup/parts";
import type { Point } from "./bodyGeometry";

const dual=(x:number,y:number,...offsets:number[]):Point[]=>
  offsets.flatMap(z=>[[x,y,z],[x,y,-z]] as Point[]);

// Local metres above the tire contact plane, matching the openings in
// the bumpers. The two right-hand truck outlets exit sideways.
const floor=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
export const outlets:Record<VehicleModel,Point[]>={
  sierra:dual((tail+.55)/scale,(-1.52-floor)/scale,3.14/scale),
  integra:dual(2.264,.199,.651),
  camry:dual(2.447,.26,.498,.608),mustang:dual(2.368,.262,.573,.69),
  miata:[[1.932,.224,-.518],[1.932,.224,-.425]],
  carrera:dual(2.226,.222,.318),mini:dual(1.926,.205,.059),
  runner:[[2.081,.345,-.891]],pickup:[[2.436,.387,-.961]],
  prius:[[2.19,.165,-.51]],sienna:[[2.49,.21,-.57]],bronco:[[1.93,.313,.52]],
};

export const sideExit=(model:VehicleModel)=>model==="runner" || model==="pickup";

export function tailTips(model:VehicleModel) {
  return outlets[model].map(([x,y,z])=>new T.Vector3(x*scale,y*scale+floor,z*scale));
}

export function tailVapor(scene:T.Scene,assembly:T.Group,model:VehicleModel) {
  const tips=tailTips(model);
  const exit=sideExit(model) ? new T.Vector3(0,-.09,-1):new T.Vector3(1,-.04,0);
  // One fixed pool. World-space particles stay behind the moving car
  // instead of stretching and rotating along with the bumper.
  const pool=Array.from({length:48},()=>({at:new T.Vector3(),v:new T.Vector3(),life:0,duration:1,opacity:0}));
  const geometry=new T.PlaneGeometry(1,1);
  const alpha=new T.InstancedBufferAttribute(new Float32Array(pool.length),1);
  geometry.setAttribute("opacity",alpha);
  const shader=new SceneShader({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute float opacity;
      varying vec2 p;
      varying float fade;
      void main() {
        p=uv*2.-1.;
        fade=opacity;
        vec4 eye=modelViewMatrix*instanceMatrix[3];
        eye.xy+=position.xy*instanceMatrix[0].x;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float fade;
      void main() {
        float density=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(.65,.71,.76,fade*density*density);
        #include <colorspace_fragment>
      }`,
  });
  const vapor=new T.InstancedMesh(geometry,shader,pool.length);
  vapor.name="Tailpipe vapor";
  vapor.frustumCulled=false;
  vapor.visible=false;
  scene.add(vapor);
  let cursor=0,budget=0,heat=0,phase=0;
  const v=new T.Vector3(),matrix=new T.Matrix4();
  return (s:DrivetrainTelemetry,dt:number,cold:boolean)=>{
    const firing=s.running && s.firing!==false && s.engineRpm>540;
    const load=s.load ?? s.throttle/100;
    heat=T.MathUtils.clamp(heat+dt*(firing ? .04+load*.07:-.012),0,1);
    if(firing) {
      assembly.updateWorldMatrix(true,false);
      const velocity=scale*(.85+1.65*load+s.engineRpm/4100);
      budget+=dt*Math.min(33,9+s.engineRpm/135);
      v.copy(exit).transformDirection(assembly.matrixWorld);
      while(budget>=1) {
        budget--;
        phase+=2.4;
        for(const tip of tips) {
          const puff=pool[cursor++%pool.length];
          puff.at.copy(tip).applyMatrix4(assembly.matrixWorld);
          puff.v.copy(v).multiplyScalar(velocity*(1+.16*Math.sin(phase)));
          puff.v.z+=.48*Math.cos(phase);
          puff.duration=puff.life=.59+.12*Math.sin(phase);
          puff.opacity=(.035+.22*(1-heat)+.07*load+(cold ? .08:0))/Math.sqrt(tips.length);
        }
      }
    } else budget=0;
    let count=0;
    for(const p of pool) {
      if(p.life<=0) continue;
      p.life-=dt;
      if(p.life<=0) continue;
      const age=1-p.life/p.duration;
      p.at.addScaledVector(p.v,dt);
      p.v.multiplyScalar(Math.exp(-2.5*dt));
      p.v.y+=dt*2.7;
      const size=scale*(.112+.44*age);
      vapor.setMatrixAt(count,matrix.makeScale(size,size,size).setPosition(p.at));
      alpha.setX(count++,p.opacity*(1-age)**2);
    }
    vapor.count=count;
    vapor.visible=count>0;
    if(count) vapor.instanceMatrix.needsUpdate=alpha.needsUpdate=true;
    return vapor.visible;
  };
}
