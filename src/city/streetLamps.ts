import { MathUtils } from "three";

export type Lamp={x:number;y:number;z:number;facing:number;crossing?:boolean;alongZ?:boolean};
type Reach=(x:number,y:number,z:number,ex:number,ey:number,ez:number)=>number;
export const lampLimit=4;
const cell=(n:number)=>Math.floor(n/32);
const along=29,across=15;

// Bin each lens along its street so the driver looks up one small list.
// The wet-road pass also uses these lens coordinates.
export function streetLamps(posts:readonly Lamp[],reach:Reach) {
  const cells=new Map<number,Lamp[]>();
  for(const post of posts) {
    const rx=post.alongZ ? across:along,rz=post.alongZ ? along:across;
    for(let i=cell(post.x-rx);i<=cell(post.x+rx);i++)
      for(let j=cell(post.z-rz);j<=cell(post.z+rz);j++) {
        const key=i*1000+j;
        const row=cells.get(key);
        if(row)row.push(post);
        else cells.set(key,[post]);
      }
  }
  // Origin is the middle of the wheelbase in city metres. The two ends
  // and centre can have different exposure near an overpass or doorway.
  return (x:number,y:number,z:number,dx:number,dz:number,bulbs:Float32Array,rays:Float32Array)=>{
    const row=cells.get(cell(x)*1000+cell(z));
    if(!row || y<-.25 || y>6)return false;
    let count=0;
    for(const p of row) {
      // Short driveway and promenade fixtures have a smaller pool of light.
      const short=p.y<5;
      const forward=p.alongZ ? z-p.z:x-p.x,side=p.alongZ ? x-p.x:z-p.z;
      const u=forward/(short ? 14:along),v=side/(short ? 10:across);
      const d=u*u+v*v;
      if(d>=1)continue;
      const spill=MathUtils.smoothstep(side*p.facing,-8,-1);
      const gain=spill*(1-MathUtils.smoothstep(d,.38,1))*(short ? .52:1);
      if(gain===0)continue;
      const front=Number(reach(p.x,p.y,p.z,x-dx,y+.97,z-dz)===1);
      const roof=Number(reach(p.x,p.y,p.z,x,y+1.3,z)===1);
      const rear=Number(reach(p.x,p.y,p.z,x+dx,y+.97,z+dz)===1);
      if(!(front || roof || rear))continue;
      const i=count*4;
      bulbs[i]=p.x;bulbs[i+1]=p.y;bulbs[i+2]=p.z;bulbs[i+3]=gain;
      rays[i]=front;rays[i+1]=roof;rays[i+2]=rear;
      if(++count===lampLimit)break;
    }
    // The shader branches on the fourth channel. Clear old entries when
    // the next block has fewer lights than the previous one.
    for(let i=count;i<lampLimit;i++)bulbs[i*4+3]=0;
    return count>0;
  };
}
export type StreetLamps=ReturnType<typeof streetLamps>;
