import {berrySignPosts} from "./berryStop";
import {fenceReturns,trailhead} from "../orchardEntry";
import {apiary,hives,trailLamps} from "./meadowTrail";
import {pastureShade} from "./pastureLayout";
import {ridgeShade} from "./vineyardLayout";
import {blueberryPlants,rowPosts} from "./blueberries";
import * as T from "three";
import {arbor,pathPlants} from "./orchardArbor";
import type {Tree} from "./foliage";
import {appleBoughs} from "./appleCrown";
import {bins,binHeight,binWidth,tripods,stations} from "./harvestLane";
import {fieldCrates,crateHeight} from "./fieldCrates";
import {windmill,yards,waterButt,frontPier,gardenBox,overlook,pickingBoard,picnicTable,meadowGate as opening,orchardEntry as entry,visitorSign,visitorMap,visitorTurn,packingHouse,mailboxPost} from "./farmGround";
import {bars,orchardRails} from "./orchardRails";
import {pathLights} from "./kitchenWalk";
import {frontBeds,fenceGrass,millBorder,swalePlants} from "./farmGarden";
import {drainRoots,fieldstones,flowerRoots} from "./farmFlowers";
import {yardPosts} from "./yardLamps";
import {dayShadow} from "../lighting";
import {meadowHedge,runs,rolls,roadsideHay} from "./hayMeadow";
import {hayIsland as island,oakBench} from "./farmGround";
import {oakCrown} from "./pastureOak";
import {shelterPlants} from "./shelterbelt";
import {wagon} from "./flowerWagon";
import {aisle,plot,gate,rowZ,seedPitch,verge,vergeRows} from "./sunflowerPlot";

// One footprint per trunk, in metres on the ground mesh. R stores local
// contact, G the daylight silhouette. Sampling from the soil keeps it
// attached on slopes and avoids a second sheet of geometry in the mirrors.
// The old east edge stopped part way up the wheat field. Keep the
// original texel size through the last windbreak and its cast shadow.
// Turn the vineyard strip a quarter turn alongside the orchard. Both
// roads share a single filtered shadow lookup and the original 33 cm pitch.
const scale=3,baseX=736,baseZ=-1264,orchardWidth=592,ridgeWidth=90;
const width=(orchardWidth+ridgeWidth)*scale,depth=304*scale;
const ridgeX=2370,ridgeZ=-1121;
export const shadeFrame=new T.Vector4(baseX,baseZ,scale/width,scale/depth);
export const shadeLookup=`
  vec2 shadeUV=fieldMetres-groveFrame.xy;
  if(fieldMetres.x>2000.){
    shadeUV=fieldMetres.yx-vec2(${ridgeZ-orchardWidth}.,${ridgeX}.);
    shadeUV.x=max(shadeUV.x,${orchardWidth+1}.);
  }else shadeUV.x=min(shadeUV.x,${orchardWidth-1}.);
  vec2 contact=texture2D(groveMap,shadeUV*groveFrame.zw).rg;
`;

export function orchardShade(trees:Tree[]){
  const data=new Uint8Array(width*depth*2);
  function stamp(x:number,z:number,a:number,b:number,opacity:number,channel:0|1,square=false){
    const ridge=x>2000;
    const u=(ridge ? z-ridgeZ+orchardWidth:x-baseX)*scale-.5;
    const v=(ridge ? x-ridgeX:z-baseZ)*scale-.5;
    const m=(ridge ? b:a)*scale,n=(ridge ? a:b)*scale;
    const left=ridge ? orchardWidth*scale+2:1,right=ridge ? width-2:orchardWidth*scale-2;
    for(let j=Math.max(1,Math.floor(v-n));j<=Math.min(v+n,depth-2);j++){
      const dy=Math.abs(j-v)/n;
      for(let i=Math.max(left,Math.floor(u-m));i<=Math.min(u+m,right);i++){
        const dx=Math.abs(i-u)/m;
        const d=square ? Math.max(dx,dy):dx*dx+dy*dy;
        const index=2*(j*width+i)+channel;
        const feather=square ? Math.min(m,n)*.71:2.2;
        const t=Math.min(1,Math.max(0,(1-d)*feather));
        data[index]=Math.max(data[index],255*opacity*t);
      }
    }
  }
  for(const s of [-1,1]){
    const {x,z,bay,half}=entry;
    const post=x+s*half,mid=post+s*bay/2;
    for(let i=0;i<=4;i++){
      const u=post+s*i*bay,heavy=!i || (i===1 && s<0);
      const r=heavy ? .51:.33;
      stamp(u,z,r,r,.97,0,true);
      for(let y=.22;y<(heavy ? 2.17:1.6);y+=.34)
        stamp(u+y*dayShadow.x,z+y*dayShadow.y,r*.79,r*.84,.74,1,true);
      if(i)stamp(u-s*bay/2,z,bay*.56,.62,.56,0,true);
    }
    stamp(mid,z,bay*.63,1.29,.77,0);
    for(const y of s<0 ? [.87,1.12,1.37,1.62,1.87]:[.5,.92,1.31])
      stamp(mid+y*dayShadow.x,z+y*dayShadow.y,bay*.51,.29,.69,1,true);
    const u=visitorSign.x,v=visitorSign.z+s*visitorSign.post;
    stamp(u,v,.52,.52,.96,0);
    for(let y=.22;y<2.8;y+=.31)
      stamp(u+y*dayShadow.x,v+y*dayShadow.y,.29,.29,.69,1,true);
  }
  for(let y=1.52;y<2.81;y+=.24)
    stamp(visitorSign.x+y*dayShadow.x,visitorSign.z+y*dayShadow.y,.28,1.74,.79,1,true);
  stamp(visitorMap.x,visitorMap.z,.58,1.56,.96,0,true);
  stamp(visitorTurn.x,visitorTurn.z-.14,1.67,.77,.89,0,true);
  for(let h=1.07;h<2.26;h+=.17)
    stamp(visitorTurn.x+h*dayShadow.x,visitorTurn.z+h*dayShadow.y,1.51,.29,.81,1,true);
  for(const offset of [-9,0,9])
    stamp(packingHouse.x+offset,packingHouse.z-8.88,2.13,.91,.95,0,true);
  for(let h=.89;h<2.22;h+=.19)
    stamp(visitorMap.x+h*dayShadow.x,visitorMap.z+h*dayShadow.y,.31,1.36,.76,1,true);
  stamp(mailboxPost.x,mailboxPost.z,.34,.34,.95,0);
  stamp(mailboxPost.x-.19+1.24*dayShadow.x,mailboxPost.z+1.24*dayShadow.y,.49,.31,.83,1,true);
  meadowHedge((x,z,h)=>{
    const r=.23+.48*h;
    stamp(x,z,r,r,.63,0);
    stamp(x+dayShadow.x*h*.66,z+dayShadow.y*h*.66,r,r,.74,1);
  });
  stamp(island.x,island.z,1.8,1.74,.9,0);
  for(const {x,z,h,fern} of shelterPlants(trees)){
    const r=h*(fern ? .71:.88);
    stamp(x,z,r,r,fern ? .46:.64,0);
    stamp(x+h*.62*dayShadow.x,z+h*.62*dayShadow.y,r,r,.57,1);
  }
  pastureShade(stamp);
  ridgeShade(stamp);
  for(const p of berrySignPosts){
    stamp(p.x,p.z,.52,.52,.84,0);
    for(let j=0;j<7;j++)stamp(p.x+.32*j*dayShadow.x,p.z+.32*j*dayShadow.y,.29,.29,.64,1);
  }
  for(let k=0;k<=10;k++){
    const a=berrySignPosts[0],b=berrySignPosts[1],t=k*.14-.2;
    const x=a.x*(1-t)+t*b.x,z=a.z*(1-t)+t*b.z;
    for(const h of [.85,1.2,1.62,2.06])stamp(x+dayShadow.x*h,z+dayShadow.y*h,.32,.31,.81,1);
  }
  for(const {x,z} of rowPosts()){
    stamp(x,z,.39,.39,.94,0);
    for(const h of [.23,.56,.91])stamp(x+h*dayShadow.x,z+h*dayShadow.y,.27,.27,.65,1);
  }
  for(const {x,z,h,radius:r} of blueberryPlants()){
    stamp(x,z,r,r,.63,0);
    stamp(x+dayShadow.x*h*.66,z+dayShadow.y*h*.66,.91*r,.81*r,.75,1);
  }
  stamp(oakBench.x,oakBench.z,1.35,.62,.71,0,true);
  for(const {pos,size} of oakCrown){
    const x=island.x+pos.x+pos.y*dayShadow.x,z=island.z+pos.z+pos.y*dayShadow.y;
    stamp(x,z,size*.61,size*.56,.83,1);
  }
  for(const crop of [rolls,roadsideHay])for(const {center:{x,z}} of crop){
    stamp(x,z,1.1,.85,.92,0);
    for(const y of [.35,.8,1.2])
      stamp(x+dayShadow.x*y,z+dayShadow.y*y,1,.86,.81,1);
  }
  for(const run of runs)for(const [i,{x}] of run.entries()){
    const z=opening.z;
    stamp(x,z,.39,.41,.96,0);
    if(!i)continue;
    const mid=(x+run[i-1].x)*.5;
    stamp(mid,z,1.63,.56,.48,0,true);
    for(const y of [.38,.74,1.11])stamp(mid+dayShadow.x*y,z+dayShadow.y*y,1.59,.29,.86,1,true);
  }
  for(const {x,z,r,h,apple,turn,fir} of trees){
    if(x>2000 ? x<ridgeX || x>=ridgeX+depth/scale || z<ridgeZ || z>=ridgeZ+ridgeWidth:
      x<baseX || x>=baseX+orchardWidth || z<baseZ || z>=baseZ+depth/scale)continue;
    const reach=h*(fir ? .26:.61);
    stamp(x,z,r*.98,r*.95,.32,0);
    stamp(x,z,1.13,1.13,.87,0);
    stamp(x,z,.54,.54,1,0);
    // The narrower shadow connects the foot to the first branch.
    for(let i=1;i<9;i++){
      const d=i*reach/9;
      stamp(x+d*dayShadow.x,z+d*dayShadow.y,.34,.34,.72,1);
    }
    if(fir){
      // Project the narrowing tiers down the slope, from the first
      // drooping branches through the short sprays at the leader.
      for(let i=0;i<=17;i++){
        const t=i/17,d=h*(.16+.83*t);
        const radius=r*(1-.86*t)*(.91+.09*Math.sin(turn+i*2.4));
        stamp(x+d*dayShadow.x,z+d*dayShadow.y,radius,.98*radius,.84,1);
      }
      continue;
    }
    if(apple){
      const c=r*Math.cos(turn),s=r*Math.sin(turn);
      stamp(x+h*.78*dayShadow.x,z+h*.78*dayShadow.y,r*.48,r*.46,.71,1);
      for(const {elbow,tip,fork} of appleBoughs)for(const point of [elbow,tip,fork]){
        const elevation=point.y*h-.08;
        const width=r*(point===elbow ? .47:.35);
        stamp(x+c*point.x+s*point.z+elevation*dayShadow.x,
          z+c*point.z-s*point.x+elevation*dayShadow.y,width,width,.83,1);
      }
      continue;
    }
    stamp(x+reach*dayShadow.x,z+reach*dayShadow.y,r*.97,r*.85,.71,1);
    // Seven overlapping boughs leave an irregular rim of light.
    for(let i=0;i<7;i++){
      const angle=i*.898+x+z,d=h*(.53+.21*Math.sin(i*2.42));
      stamp(x+d*dayShadow.x+Math.cos(angle)*r*.49,
        z+d*dayShadow.y+Math.sin(angle)*r*.43,r*.53,r*.5,.85,1);
    }
  }
  for(const run of orchardRails)for(const [i,{x,z}] of run.entries()){
    stamp(x,z,.49,.49,.85,0);
    for(let h=.19;h<1.29;h+=.32)stamp(x+h*dayShadow.x,z+h*dayShadow.y,.31,.31,.74,1);
    if(!i)continue;
    const p=run[i-1];
    for(let j=1;j<14;j++){
      const u=x+(p.x-x)*j/14,v=z+(p.z-z)*j/14;
      for(const h of bars)stamp(u+h*dayShadow.x,v+h*dayShadow.y,.32,.32,.63,1);
    }
  }
  for(const [a,b,count] of fenceReturns){
    stamp(755.38,(a+b)*.5,1.18,(b-a)*.5+.3,.83,0,true);
    for(let i=0;i<=count;i++)stamp(trailhead.fence,a+(b-a)*i/count,.58,.58,.96,0);
  }
  for(const side of [-1,1])stamp(753.44,-1150+19.6*side,2.21,1.09,.62,0,true);
  for(const {x,z} of trailLamps)stamp(x,z,.49,.49,.97,0);
  for(const {x,z} of hives)stamp(x+.84*dayShadow.x,z+.84*dayShadow.y,.79,.83,.94,1);
  stamp(apiary.x+2.22*dayShadow.x,apiary.z+2.22*dayShadow.y,1.69,.92,.97,1,true);
  stamp(trailhead.fence+3*dayShadow.x,trailhead.z+3*dayShadow.y,.9,1.92,.89,1,true);
  stamp(756,-1150+7.74,.73,2.48,.83,0,true);
  stamp(756+dayShadow.x*1.9,-1150+7.74+dayShadow.y*1.9,.86,2.34,.91,1,true);
  const {x,z}=yards[0];
  const wx=x+wagon.x,wz=z+wagon.z;
  stamp(wx,wz,2.28,1.52,.89,0,true);
  for(const i of [-1,1])for(const j of [-1,1])
    stamp(wx+i*wagon.axle,wz+j*wagon.track,.48,.26,.96,0);
  for(const h of [.49,1,1.51])
    stamp(wx+h*dayShadow.x,wz+h*dayShadow.y,1.97,1.03,.72,1,true);
  // The root stays dark in cloud. Only the shorter, offset patch
  // follows the same daylight control as the trees and buildings.
  function stalk(u:number,v:number,h:number){
    const r=.174+.42*h;
    stamp(u,v,r,r,.76,0);
    stamp(u+dayShadow.x*h*.55,v+dayShadow.y*h*.55,r,r,.59,1);
  }
  fenceGrass(stalk);
  frontBeds((_tile,u,y,v,_w,h)=>{
    if(y<.15)stalk(x+23+u,z+14+v,h);
  });
  for(const p of flowerRoots)stalk(x+23+p.x,z+14+p.z,p.h);
  // Even a small pebble halfway between four samples must touch the map.
  const halfDiagonal=Math.SQRT1_2/scale;
  for(const p of fieldstones){
    stamp(x+23+p.x,z+14+p.z,p.r+halfDiagonal,p.d+halfDiagonal,p.h<.08 ? .45:.84,0);
  }
  const mill=windmill;
  for(const {base,bulb} of yardPosts){
    const a=mill.x+base.x,b=mill.z+base.z;
    stamp(a,b,.41,.41,.92,0);
    for(let i=0;i<=10;i++)stamp(a+dayShadow.x*.3*i,b+dayShadow.y*.3*i,.27,.27,.84,1);
    stamp(mill.x+bulb.x+2.82*dayShadow.x,mill.z+bulb.z+2.82*dayShadow.y,.38,.38,.81,1);
  }
  for(const h of [1.2,1.6,2]){
    stamp(x+pickingBoard.x-.12+h*dayShadow.x,z+pickingBoard.z+h*dayShadow.y,.34,1.1,.83,1,true);
  }
  for(const {u,v,count} of fieldCrates){
    const a=x+pickingBoard.x+u,b=z+pickingBoard.z+v;
    stamp(a,b,.49,.59,.94,0,true);
    for(const h of [.14,count*crateHeight])
      stamp(a+h*dayShadow.x,b+h*dayShadow.y,.42,.49,.81,1,true);
  }
  // The striped parasol casts one continuous patch across the lawn.
  const {x:tx,z:tz}=picnicTable;
  stamp(tx,tz,1.38,1.43,.49,0,true);
  stamp(tx+dayShadow.x*2.3,tz+dayShadow.y*2.3,1.86,1.86,.86,1);
  for(const s of [-1,1]){
    stamp(tx+s*.75,tz,.49,1.32,.54,0,true);
    for(const d of [-1,1])stamp(tx+s*.56,tz+d*.697,.38,.38,.97,0);
  }
  function roots(u:number,v:number,h:number){
    // Resolve narrow roots on the existing three-texels-per-metre map.
    const width=.25+.58*h;
    stamp(x+u,z+v,width,width,.26+.33*h,0);
    stamp(x+u+dayShadow.x*h*.6,z+v+dayShadow.y*h*.6,width,width,.45*h,1);
  }
  millBorder(roots);
  swalePlants(roots);
  for(const p of drainRoots)roots(p.x,p.z,p.h);
  pathPlants(roots);
  for(const s of [-1,1]){
    const v=z+arbor.z+s*arbor.half;
    stamp(x+arbor.x,v,.97,.48,.93,0,true);
    for(let i=0;i<8;i++){
      const h=i*arbor.top/8;
      stamp(x+arbor.x+dayShadow.x*h,v+dayShadow.y*h,.84,.39,.72,1,true);
    }
  }
  stamp(x+arbor.x+dayShadow.x*arbor.top,z+arbor.z+dayShadow.y*arbor.top,1.14,1.74,.76,1,true);
  for(const i of [-1,1])for(const j of [-1,1]){
    stamp(mill.x+i*mill.span,mill.z+j*mill.span,.42,.43,.99,0,true);
    for(let k=0;k<=28;k++){
      const r=mill.span-(mill.span-.246)*k/28,y=k*9.45/28;
      stamp(mill.x+i*r+y*dayShadow.x,mill.z+j*r+y*dayShadow.y,.24,.24,.65,1);
    }
  }
  stamp(mill.x,mill.z,.84,.84,.95,0);
  stamp(mill.x+9.16*dayShadow.x,mill.z+9.16*dayShadow.y,.9,.76,.75,1,true);
  stamp(overlook.x,overlook.z,.61,1.38,.81,0,true);
  stamp(overlook.x+.38,overlook.z-.28,.62,1.36,.83,1,true);
  for(const side of [-1,1]){
    for(const dz of [1.39,3.87,6.35])stamp(overlook.x+.29,overlook.z+side*dz,.39,.41,.97,0);
    stamp(overlook.x+.56,overlook.z+side*3.87-.25,.33,2.61,.67,1,true);
  }
  for(let row=0;row<plot.rows;row++){
    if(aisle(row))continue;
    const span=seedPitch*plot.plants/2;
    const u=plot.x+span-.18,v=rowZ(row);
    stamp(u,v,span+.32,.49,.85,0,true);
    stamp(u+dayShadow.x*1.35,v+dayShadow.y*1.35,span+.23,.61,.79,1,true);
  }
  for(const {x,count} of vergeRows){
    const span=seedPitch*count/2,z=verge.z-span+seedPitch/2;
    stamp(x,z,.49,span+.32,.85,0,true);
    stamp(x+dayShadow.x*1.35,z+dayShadow.y*1.35,.61,span+.23,.79,1,true);
  }
  for(let j=0;j<17;j++){
    const v=gate.z-gate.span/2-3*j;
    stamp(gate.x,v,.49,.5,.94,0);
    stamp(gate.x+dayShadow.x*.69,v+dayShadow.y*.69,.43,.42,.71,1);
  }
  function footprint(u:number,v:number,w:number,d:number,h:number){
    stamp(x+u,z+v,w/2+.44,d/2+.44,.78,0,true);
    for(let i=1;i<=6;i++){
      const y=i*h/6;
      stamp(x+u+y*dayShadow.x,z+v+y*dayShadow.y,w/2+.23,d/2+.23,.83,1,true);
    }
  }
  footprint(-23,-9,32,16,6);
  for(const bin of bins)footprint(bin.x-x,bin.z-z,binWidth,binWidth,binHeight*bin.count);
  for(const post of stations){
    footprint(post.x-x,post.z-z,.2,.2,2.54);
    const h=post.bulb.y-post.y;
    stamp(post.bulb.x+h*dayShadow.x,post.bulb.z+h*dayShadow.y,.4,.4,.73,1);
  }
  for(const {left,right,prop,hinge} of tripods){
    for(const foot of [left,right,prop]){
      stamp(foot.x,foot.z,.34,.34,.81,0);
      for(let i=0;i<=14;i++){
        const t=i/14,h=(hinge.y-foot.y)*t;
        const u=foot.x+t*(hinge.x-foot.x),v=foot.z+t*(hinge.z-foot.z);
        stamp(u+h*dayShadow.x,v+h*dayShadow.y,.25,.25,.65,1);
      }
    }
  }
  footprint(-25,17,20,13,5);
  footprint(-4.55,0,2.52,8.24,2.58);
  footprint(23,14,15.5,10.6,6.28);
  footprint(23,8,14.1,3.51,3.12);
  // The kitchen extends beyond the rectangle of the main roof.
  // Include the trellises, the garden barrel and the mailbox post.
  const kitchen=23+waterButt.x;
  footprint(kitchen,21.29,7.56,4.9,3.48);
  footprint(kitchen,14+waterButt.z,.76,.81,1.38);
  footprint(23+gardenBox.x,14+gardenBox.z,.41,2*gardenBox.depth,gardenBox.hinge+gardenBox.rise+gardenBox.radius);
  for(const side of [-1,1])footprint(23+side*frontPier.offset,14+frontPier.z,.305,.305,frontPier.top);
  for(const side of [-1,1])footprint(kitchen+side*4,21.27,.48,3.25,2.95);
  for(const [u,v] of pathLights)stalk(x+23+u,z+14+v,.68);
  footprint(29,.06,3.65,1.54,2.85);
  // The two ranks leave daylight between adjacent rolls. Keep the
  // dark contact narrow and let just the sun shadow extend past them.
  for(let i=0;i<7;i++){
    const u=x+35.055+2.03*(i%4),v=z-18.09-2.1*Math.floor(i/4);
    stamp(u,v,1.08,.86,1,0,true);
    for(const h of [.31,.74,1.16]){
      stamp(u+h*dayShadow.x,v+h*dayShadow.y,.98,.97,.84,1,true);
    }
  }
  for(const side of [-1,1]){
    stamp(x+23+side*8.72,z+1.89,7.36,.66,.68,0,true);
    stamp(x+side*24,z-35,20.1,7.82,.63,0,true);
  }
  const map=new T.DataTexture(data,width,depth,T.RGFormat);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
