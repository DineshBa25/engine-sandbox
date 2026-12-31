import * as T from "three";
import type {Pose} from "../plan";
import type {TireContact} from "../tireSound";
import type {WheelStations} from "../weather/shelter";
import {meadowGate} from "./farmGround";

// Coordinates are relative to the farm gate. One map records the swept
// contact patch on the soil (R) and the wider fold in the loose hay (G).
// Three's partial DataTexture row uploads require RGBA. Allocate only when
// a car actually rolls into the field.
const scale=12,width=100*scale,height=60*scale,top=7*scale;
export const meadowUV="(vec2(.5,7./60.)+meadow*vec2(.01,1./60.))";
type Print={x:number;z:number};
export type MeadowTracks=ReturnType<typeof meadowTracks>;

export function meadowTracks(){
  const mask:{value:T.DataTexture|null}={value:null};
  const trail:Print[]=Array.from({length:4},()=>({x:0,z:0}));
  let previous:WheelStations|undefined,uploaded=false;
  function create(){
    const map=new T.DataTexture(new Uint8Array(width*height*4),width,height);
    map.minFilter=map.magFilter=T.LinearFilter;
    map.onUpdate=()=>{uploaded=true;};
    map.needsUpdate=true;
    mask.value=map;
    return map;
  }

  // Distance to the swept segment keeps a continuous track at low frame
  // rates. Max coverage makes the result independent of overlapping stamps.
  function sweep(a:Print,x:number,z:number,half:number,pressure:number){
    const dx=x-a.x,dz=z-a.z,len=dx*dx+dz*dz;
    const reach=half+.154;
    const left=Math.max(1,Math.floor((Math.min(a.x,x)-reach)*scale+width/2));
    const right=Math.min(width-2,Math.ceil((Math.max(a.x,x)+reach)*scale+width/2));
    const first=Math.max(1,Math.floor((Math.min(a.z,z)-reach)*scale+top));
    const last=Math.min(height-2,Math.ceil((Math.max(a.z,z)+reach)*scale+top));
    if(first>last || left>right || len<.00001)return;
    const map=mask.value??create(),data=map.image.data!;
    let changed=false;
    for(let j=first;j<=last;j++){
      const v=(j+.5-top)/scale-a.z;
      let from=width,to=-1;
      for(let i=left;i<=right;i++){
        const u=(i+.5-width/2)/scale-a.x;
        const t=Math.min(1,Math.max(0,(u*dx+v*dz)/len));
        const d=Math.hypot(u-t*dx,v-t*dz);
        if(d>=reach)continue;
        const k=(j*width+i)*4;
        const contact=Math.round(pressure*(1-T.MathUtils.smoothstep(d,half-.052,half+.047)));
        const fold=Math.round(255*(1-T.MathUtils.smoothstep(d,half,reach)));
        if(contact<=data[k] && fold<=data[k+1])continue;
        data[k]=Math.max(contact,data[k]);
        data[k+1]=Math.max(fold,data[k+1]);
        from=Math.min(from,i);to=i;
      }
      if(to<from)continue;
      changed=true;
      // Until the first draw the whole image is pending. Defer to that
      // upload for a restored context or a long spell off camera too.
      if(uploaded){
        if(map.updateRanges.length>=192){
          map.clearUpdateRanges();
          uploaded=false;
        }else map.addUpdateRange((j*width+from)*4,(to-from+1)*4);
      }
    }
    if(changed)map.needsUpdate=true;
  }

  function step(p:Pose,axles:WheelStations|undefined,tires:TireContact|undefined,wet:number,dt:number){
    const u=p.x-meadowGate.x,v=p.z-meadowGate.z;
    if(!axles || !tires || Math.abs(u)>54 || v< -11 || v>57){
      previous=undefined;
      return;
    }
    const c=Math.cos(p.heading),s=Math.sin(p.heading);
    const half=tires.radius>.4 ? .119:.098;
    const pressure=182+52*wet+21*Math.min(1,Math.abs(tires.slip));
    const speed=Math.abs(tires.speed),limit=.24+1.6*speed*Math.min(.1,dt);
    for(let i=0;i<4;i++){
      const a=trail[i],along=i<2 ? axles.front:axles.rear;
      const side=(i%2 ? 1:-1)*(i<2 ? axles.half:axles.rearHalf??axles.half);
      const x=u+c*along-s*side,z=v+s*along+c*side;
      const d2=(x-a.x)**2+(z-a.z)**2;
      if(previous===axles && dt>0 && speed>.035 && d2<limit*limit)
        sweep(a,x,z,half,pressure);
      a.x=x;a.z=z;
    }
    previous=axles;
  }
  return {mask,step,dispose(){mask.value?.dispose();mask.value=null;previous=undefined;uploaded=false;}};
}
