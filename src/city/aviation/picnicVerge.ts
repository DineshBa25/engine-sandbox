import * as T from "three";
import {seeded} from "../plan";
import type {sprays} from "./foliage";
import {picnicTable,yards} from "./farmGround";
import {pickingPath} from "./orchardArbor";
import {parasolRoof} from "./orchardCover";

const u=picnicTable.x-yards[0].x,v=picnicTable.z-yards[0].z;
const lamp=(parasolRoof.lampRadius/Math.sqrt(2)).toFixed(4);
export const picnicLight=`
  float parasolPool(vec2 offset){
    vec2 d=offset-vec2(${lamp});
    return 1.-smoothstep(.08,10.75,dot(d,d));
  }
`;
export const picnicShade=`
  vec2 bench=abs(yard.xz-vec2(${u.toFixed(3)},${v.toFixed(3)}));
  if(max(bench.x,bench.y)<4.35)vSpill+=darkness*1.18*parasolPool(bench);
`;

// The walk, seats and mower tracks have already been cut into the field.
// Fade through the edges of each one, retaining the bare soil and gravel.
export const picnicLawn=`
  float fieldEdge=max(max(32.17-yardPoint.x,yardPoint.x-41.95),abs(yardPoint.y+2.6)-6.2);
  float scale=max(footprint.x,footprint.y);
  float focus=(1.-smoothstep(.007,.049,scale))*(1.-smoothstep(-.86,.0,fieldEdge));
  if(focus>.0 && fines<1.){
    mat2 spin=mat2(.43,-.52,.52,.43);
    vec2 cuttings=textureGrad(lawnGrain,spin*fieldMetres,spin*dx,spin*dy).rg;
    float tuft=cuttings.r-.5;
    float shortGrass=1.-smoothstep(.05,.62,walk+.18*tuft);
    float green=1.-smoothstep(.04,.93,trodden-.24*tuft);
    // The pressed lane between the rows continues past the table.
    float nap=.065*cos(5.4*yardPoint.x+.38*gravel.b);
    vec3 sod=mix(vec3(.074,.136,.023),vec3(.194,.25,.046),
      clamp(.41+.77*chips.r+.68*gravel.b+.46*tuft,.0,1.));
    sod*=max(.28,1.+1.67*tuft+nap-.24*shortGrass+.37*flecks.b);
    vec3 worn=diffuseColor.rgb*(1.+.72*(cuttings.g-.43)+.37*tuft);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(worn,sod,green),.86*focus*(1.-fines));
  }
`;

// Make small, independently culled colonies. Only the two bigger grass fans
// survive to the middle distance. Folded leaves disappear before the fans.
type Run={first:number;middle:number;far:number};
export function picnicVerge(cover:ReturnType<typeof sprays>,runs:Run[],floor:(x:number,z:number)=>number){
  const random=seeded(70218);
  const greens=["#8fb143","#5d902e","#8aa547","#89b450","#70a150"].map(c=>new T.Color(c));
  const fallen=["#be8433","#deb055","#a98c35"].map(c=>new T.Color(c));
  const p=new T.Vector3();
  function patch(x:number,z:number,scale:number){
    const run={first:cover.indexCount,far:cover.indexCount,middle:0};
    runs.push(run);
    const phase=random()*Math.PI*2;
    for(let i=0;i<6;i++){
      const a=phase+2.4*i,dist=scale*.048*i;
      const px=x+dist*Math.cos(a),pz=z+dist*Math.sin(a);
      const h=scale*(.09+random()*.094);
      cover.tuft(i===3 && scale>1 ? 5:4,px,floor(px,pz)-.027,pz,.19*scale,h,a,
        i%2 ? "#e4ebac":"#bada8a",2);
    }
    run.middle=cover.indexCount;
    for(let i=0;i<8;i++){
      const a=phase+i*2.4,r=scale*(.109+.214*random());
      const px=x+r*Math.cos(a),pz=z+r*Math.sin(a);
      p.set(px,floor(px,pz)-.005,pz);
      for(let j=0;j<3;j++){
        const len=scale*(.063+.048*random());
        cover.leaf(p,a+j*2.094,.36+random()*.53,len,greens[(i+j)%greens.length]);
      }
    }
    for(let i=0;i<3;i++){
      const a=phase+i*2.094,d=.35+.095*random(),px=x+d*Math.cos(a),pz=z+d*Math.sin(a);
      p.set(px,floor(px,pz)-.001,pz);
      cover.leaf(p,a+.37,.105,.079+.051*random(),fallen[i]);
    }
  }
  // Keep the seat approaches and the gap between the path and table bare.
  for(let i=0;i<8;i++){
    const x=u-2.57+.72*i;
    if(Math.abs(x-39.82)<.94)continue;
    patch(x,v+1.64+.18*Math.sin(x*3),.74+.31*random());
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=u+(s<0 ? -2.52:3.01)+.15*Math.sin(i*2);
      patch(x,v+.89-.624*i,.86+.33*random());
    }
    for(let i=0;i<3;i++)patch(u+s*.44,v-.48+.43*i,.54);
  }
  // The ramp into the aisle curves. Offset from the actual path normal.
  for(let i=0;i<7;i++){
    const x=33.94+.83*i,slope=(pickingPath(x+.02)-pickingPath(x-.02))/.04;
    const d=1.21/Math.sqrt(1+slope*slope);
    patch(x+d*slope,pickingPath(x)-d,.82+.31*random());
  }
}
