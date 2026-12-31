import type {obstacles} from "../plan";
import {fieldRise,fork,orchardLane,yards} from "./farmGround";
import type {Batch} from "./bayPavement";

const foot=(x:number,z:number)=>({x,z,y:fieldRise(x,z)-.09});
function fence(first:number,last:number,side:number){
  const bays=Math.ceil((last-first)/4.2);
  return Array.from({length:bays+1},(_,i)=>{
    const x=first+(last-first)*i/bays;
    return foot(x,orchardLane(x)+5.48*side);
  });
}
// Turn the corners back into the fields. Preserve the openings into the
// orchards, the two sight triangles and the stop posts inside the returns.
function corner(side:number){
  const run=side<0 ? fence(936,fork-10,1):fence(fork+10,1052,1).reverse();
  const x=fork+5.65*side,z=run[run.length-1].z;
  run.push(foot(x+side*1.53,z+1.78));
  for(let i=0;i<9;i++)run.push(foot(x,z+4.28+3.76*i));
  return run;
}
const gate=yards[0].x;
export const orchardRails=[
  fence(756,927,-1),fence(936,1052,-1),fence(1061,gate+33,-1),
  fence(756,927,1),corner(-1),corner(1),fence(1061,gate-12,1),fence(gate+12,gate+33,1)
];
export const bars=[.42,.94];

export function buildRails(b:Batch,solids:ReturnType<typeof obstacles>){
  for(const run of orchardRails)for(const [i,a] of run.entries()){
    const {x,y,z}=a;
    const end=!i || i===run.length-1;
    const size=end ? .212:.164;
    if(x!==756 || z< -1150){
      b.box(i%4===2 ? "#89613d":"#765138",[x,y+.54,z],size,1.36,size);
      b.box(end ? "#e1cb99":"#bca274",[x,y+1.244,z],size+.032,.05,size+.032);
    }
    if(!i)continue;
    const p=run[i-1],dx=x-p.x,dz=z-p.z;
    for(const h of bars)b.span(i%3 ? "#b39261":"#a87143",[p.x,p.y+h,p.z],[x,y+h,z],.114);
    if(i===1 || end)b.span("#845631",[p.x,p.y+(end ? .94:.42),p.z],[x,y+(end ? .42:.94),z],.096);
    // A rectangular collision box alone would block empty space around
    // the bends. Measure to the actual sloped bay in plan, including ends.
    solids.add(x-dx/2,z-dz/2,Math.abs(dx)+.22,Math.abs(dz)+.22,Math.max(y,p.y)+1.27,
      Math.min(y,p.y)-.14,(u,v,r)=>{
        const t=Math.max(0,Math.min(1,((u-p.x)*dx+(v-p.z)*dz)/(dx*dx+dz*dz)));
        return (u-p.x-dx*t)**2+(v-p.z-dz*t)**2<(r+.091)**2;
      });
  }
}
