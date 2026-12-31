import * as T from "three";
import {seeded} from "../plan";
import {cameraPartition} from "../partition";
import type {cityView} from "../visibility";
import {swathClearance,cuts} from "./cutFields";
import {orchardLane,fieldRise,hayIsland} from "./farmGround";
import {sprays,type Tree} from "./foliage";
import {swordFerns} from "./swordFern";

// Crown centres in the open spaces between the alders. Use the same
// points for the contact shade, the fruiting canes and the fern rosettes.
type Patch={x:number;z:number;h:number;angle:number;fern:boolean};
export function shelterPlants(trees:Tree[]){
  const plants:Patch[]=[],rand=seeded(9753);
  for(const tree of trees){
    if(!tree.shelter)continue;
    const sun=rand();
    for(let i=0;i<9;i++){
      const a=tree.turn+2.4*i,r=.3*tree.r+rand()*2.21;
      const x=tree.x+Math.cos(a)*r,z=tree.z+Math.sin(a)*r;
      const d=orchardLane(x)-z;
      if(Math.abs(d)<9.2 || (d>0 && (swathClearance(x,z)<3.48 ||
        Math.hypot(x-hayIsland.x,z-hayIsland.z)<13 ||
        d<69 && cuts.some(c=>Math.abs(x-c.x)<c.half+1))))continue;
      const fern=i<3 || rand()<.24;
      if(!fern && rand()>sun+.18)continue;
      const h=fern ? .57+rand()*.56:.39+sun*(.49+rand()*.83);
      plants.push({x,z,h,angle:rand()*6.28,fern});
    }
  }
  return plants;
}

export function shelterbelt(parent:T.Group,leaves:T.Material,trees:Tree[],view?:ReturnType<typeof cityView>){
  const plants=shelterPlants(trees);
  const floor=sprays(),random=seeded(270888);
  const ferns:T.Matrix4[]=[];
  const litter=["#b68e42","#7a622b","#bb7033","#756623","#cead55","#827032"].map(c=>new T.Color(c));
  const base=new T.Vector3();
  for(const {x,z,h,angle,fern} of plants){
    if(fern){
      ferns.push(new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(h,h,h))
        .setPosition(x,fieldRise(x,z)-.113,z));
    }else{
      // Loose, uneven sprays with smaller shoots on the sunny edge.
      const w=h*(1.23+random()*.41);
      floor.tuft(2,x,-.157,z,w,h,angle,"#adb586");
      for(let k=0;k<4;k++){
        const a=angle+1.57*k,d=w*(.21+.18*random());
        const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
        floor.card(k===1 && random()<.18 ? 3:2,u,h*.08,v,w*.86,h*(.55+random()*.56),
          a+1.44,k%2 ? "#fff1bd":"#c8e2bf",-.29*h);
      }
    }
    for(let i=0;i<4;i++){
      const a=angle+i*2.4,r=.44+random()*.79;
      floor.tuft(random()<.09 ? 5:4,x+Math.cos(a)*r,-.04,z+Math.sin(a)*r,
        .62+random()*.72,.22+random()*.44,a,i%2 ? "#f0dc9e":"#b8d591",2);
    }
    if(!fern)continue;
    for(let i=0;i<4;i++){
      base.set(x+(random()-.5)*2.3,.019,z+(random()-.5)*2.3);
      floor.leaf(base,random()*6.28,.09,.1+.1*random(),litter[Math.floor(litter.length*random())]);
    }
  }
  // Drape both ends of each plant over the real ground. A single flat
  // base would leave the downhill side in the air.
  const geometry=floor.finish(),p=geometry.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+fieldRise(p.getX(i),p.getZ(i))-.09);
  geometry.computeBoundingSphere();
  const edge=new T.Mesh(geometry,leaves);
  edge.name="Hay Ridge / woodland margin";
  edge.receiveShadow=true;
  parent.add(edge);
  const display=swordFerns(parent,ferns,view);
  if(!view)return;
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox!.clone().expandByScalar(1);
  const frame=cameraPartition(edge,v=>Math.floor(v.x/4)+512*Math.floor(v.z/4));
  const extent=new T.Box3();
  const range=96;
  const inView=(bounds:T.Box3)=>view.boxMask(extent.copy(bounds).expandByScalar(.1),range);
  return ()=>{
    // Ignore this entire strip from the city, the highway and overhead.
    const visible=view.intersects(bounds,range);
    display?.(visible);
    frame(visible ? inView:undefined);
  };
}
