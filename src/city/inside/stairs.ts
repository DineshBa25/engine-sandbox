import type {Address} from "./addresses";
import type {Kit} from "./kit";
import type {Layout} from "./layout";

// The stairwell runs beside the garage wall, clear of the front entrance.
// Both floors, the collision solver and the rendered treads use this survey.
export function flight(a:Address,index:number){
  if(a.levels[1]?.use!=="house" || index>1)return;
  const sign=Math.sign(Math.cos(a.yaw));
  const low=a.levels[0].y,high=a.levels[1].y;
  const top=1.44,foot=5.24,half=.78,x=sign*5.44;
  return {x,half,top,foot,low,high,sign,upper:index===1};
}

export function slabs({w,d,stair}:Layout){
  const slab=(left:number,right:number,back:number,front:number)=>({
    x:(left+right)/2,z:(back+front)/2,w:right-left,d:front-back,
  });
  if(!stair)return [slab(-w,w,-d,d)];
  const {x,half,top,foot}=stair;
  return [slab(-w,w,-d,top),slab(-w,w,foot,d),slab(-w,x-half,top,foot),slab(x+half,w,top,foot)];
}

export function staircase(k:Kit,l:Layout){
  const s=l.stair;
  if(!s || s.upper)return;
  const {x,half,foot,top,low,high}=s;
  const {wood,ink,gold,stone}=l.palette;
  const count=18,rise=high-low,run=foot-top,h=rise/count,d=run/count;
  for(let i=0;i<count;i++){
    const z=foot-(i+.5)*d,y=(i+1)*h;
    k.box(wood,x,y/2,z,half*2-.01,y,d);
    k.box(stone,x,y-.021,z+.011,half*2,.043,d+.03);
    k.box(gold,x,y-.068,z+d*.5,1.96*half,.018,.021);
  }
  for(const side of [-1,1]){
    const u=x+side*(half-.052);
    for(let j=0;j<=count;j++){
      const f=j/count,z=foot-run*f;
      k.box(ink,u,rise*f+.459,z,.045,.956,.045);
      k.box(ink,u,rise+.526,z,.043,1.06,.043);
    }
    k.box(wood,u,rise/2+.932,(foot+top)/2,.094,.083,Math.hypot(run,rise),0,Math.atan2(rise,run));
    k.box(gold,u,rise+1.068,(foot+top)/2,.082,.079,run+.1);
  }
  for(let i=-3;i<=3;i++)k.box(ink,x+i*.235,rise+.533,foot,.043,1.06,.043);
  k.box(gold,x,rise+1.068,foot,half*2,.079,.079);
}
