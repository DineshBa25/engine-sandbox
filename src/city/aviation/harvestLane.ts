import * as T from "three";
import {seeded,type obstacles} from "../plan";
import {model} from "../harbor/model";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";
import type {FarmDetail} from "./farmDetail";
import {driveRows,fieldRise,yards} from "./farmGround";
import {aisleLight,guideLights} from "./orchardLights";

const farm=yards[0];
const ground=(u:number,v:number)=>fieldRise(farm.x+u,farm.z+v)-.09;
const row=(i:number)=>driveRows.z+driveRows.step*i;
const foot=(u:number,v:number)=>({x:farm.x+u,y:ground(u,v),z:farm.z+v});

// Position each tripod between two crowns. Its broad feet face the
// aisle, with the prop beyond the hinge on the tree side of the ladder.
export const tripods=[[-1,3,1],[1,6,-1]].map(([s,i,f])=>{
  const u=s*(driveRows.x-2.74),v=row(i)+(s<0 ? 1.7:1.26)*f;
  const angle=s<0 ? .118:.644,c=Math.cos(angle),a=Math.sin(angle);
  function at(d:number,w:number){
    return foot(u+s*(c*d-a*w),v+f*(a*d+c*w));
  }
  const hinge=at(.78,0);
  hinge.y+=2.92;
  return {left:at(0,-.66),right:at(0,.66),prop:at(1.96,0),hinge,s,dx:-a*s,dz:c*f};
});

// Pacific Northwest 47 × 47 × 28 inch field bins on forklift skids.
export const binWidth=1.194,binHeight=.711;
export const bins=[
  {...foot(-5.62,row(3)+3.7),count:1,full:true},
  {...foot(5.63,row(6)+2.64),count:1,full:true},
  {...foot(5.96,row(2)-2.47),count:2,full:false},
  {...foot(6.16,row(2)-3.91),count:1,full:false}
];
type Point=ReturnType<typeof foot>;
type V=[number,number,number];
type Solids=ReturnType<typeof obstacles>;
const alloy="#bac4c1",trim="#345b56",orange="#d95022";

// The picking stations have a hooded lamp over the receiving bin.
// All the materials use the same bulb position and falloff in yard metres.
export const stations=bins.filter(b=>b.full).map(bin=>{
  const s=Math.sign(bin.x-farm.x),x=bin.x+s*.93,z=bin.z+.62;
  const y=fieldRise(x,z)-.09;
  return {s,x,y,z,bulb:{x:bin.x-s*.48,y:y+2.18,z}};
});
const bulbs=stations.map(({bulb:p})=>[p.x-farm.x,p.y-farm.level,p.z-farm.z]
  .map(n=>n.toFixed(4)).join(","));
export const harvestLight=`
  ${aisleLight}
  vec3 harvestBulb(float x){
    return x<0. ? vec3(${bulbs[0]}):vec3(${bulbs[1]});
  }
  float harvestPool(vec3 fromBulb){
    float r=dot(fromBulb,fromBulb);
    float hood=1.-smoothstep(-.18,.11,fromBulb.y);
    return hood*(1.-smoothstep(4.,27.,r))*5.3/(1.17+r);
  }
`;

function fixture(b:Batch,solids:Solids,lamp:Lamp,{s,x,y,z,bulb}:typeof stations[number]){
  const iron="#263d3a",brass="#d69b42";
  b.box("#89613d",[x,y+1.22,z],.161,2.62,.161);
  b.box("#8a8170",[x,y+.048,z],.254,.216,.254);
  b.box(iron,[x,y+2.54,z],.204,.057,.204);
  b.box(brass,[x,y+2.46,z],.17,.032,.17);
  b.box(trim,[x-s*.745,y+2.399,z],1.46,.068,.067);
  b.span(iron,[x,y+1.86,z],[x-s*.68,y+2.39,z],.051);
  solids.add(x,z,.194,.194,y+2.57,y-.07);
  const ring=(tint:string,h:number,a:number,d:number,t:number)=>
    b.addOwned(new T.CylinderGeometry(a,d,t,12),tint,[bulb.x,bulb.y+h,z]);
  ring(iron,.158,.066,.089,.078);
  ring(trim,.069,.092,.286,.105);
  ring(brass,.008,.29,.29,.024);
  ring("#ffd688",-.078,.109,.079,.148);
  ring(iron,-.166,.087,.073,.032);
  for(let j=0;j<6;j++){
    const dx=Math.cos(j*Math.PI/3),dz=Math.sin(j*Math.PI/3);
    b.span(iron,[bulb.x+dx*.13,bulb.y,z+dz*.13],[bulb.x+dx*.085,bulb.y-.173,z+dz*.085],.01);
  }
  lamp(-z,bulb.x-s*.103,bulb.y-.078,"#ffd184",.64);
}

function ladder(b:Batch,solids:Solids,{left,right,prop,hinge,dx,dz}:typeof tripods[number]){
  function rail(a:Point,side:number,t:number):V{
    const x=hinge.x+dx*side*.184,z=hinge.z+dz*side*.184;
    return [a.x+t*(x-a.x),T.MathUtils.lerp(a.y-.055,hinge.y,t),a.z+t*(z-a.z)];
  }
  for(const [i,leg] of [left,right,prop].entries()){
    const side=i===2 ? 0:i*2-1;
    const point=(t:number)=>rail(leg,side,t);
    b.span(trim,point(0),point(.074),.089);
    b.span(alloy,point(.074),point(1),side ? .067:.058);
    b.span(orange,point(.907),point(.946),.071);
    // Follow the rake of each leg. Leave the space between the prop
    // and the two front rails free of a large invisible square.
    for(const t of [.14,.43,.72,.94]){
      const [x,y,z]=point(t);
      solids.add(x,z,.28,.28,y+.47,y-.47);
    }
  }
  for(let i=1;i<=9;i++){
    const t=(.024+.302*i)/2.975;
    b.span(i===8 ? orange:alloy,rail(left,-1,t),rail(right,1,t),.069);
  }
  b.span(trim,rail(left,-1,1),rail(right,1,1),.121);
  b.span(alloy,rail(left,-1,1.026),rail(right,1,1.026),.05);
}

function bin(b:Batch,{x,y,z}:Point,tier:number){
  const box=(c:string,u:number,h:number,v:number,w:number,t:number,d:number)=>
    b.box(c,[x+u,y+binHeight*tier+h,z+v],w,t,d);
  const cedar="#a87143",honey="#c18b54",iron="#39484b";
  const half=binWidth/2;
  box("#845631",0,.117,0,binWidth,.038,binWidth);
  for(const s of [-1,1]){
    box("#765138",s*.518,.047,0,.145,.105,1.17);
    for(const f of [-1,1]){
      box(cedar,s*.517,.419,f*.517,.082,.566,.082);
      for(const h of [.196,.625]){
        box(iron,s*.598,h,f*.518,.007,.019,.02);
        box(iron,s*.518,h,f*.598,.02,.019,.007);
      }
    }
    for(let i=0;i<5;i++){
      const c=i===1 ? cedar:i===4 ? "#dca365":honey;
      const h=.136+(i+.5)*.115;
      box(c,s*(half-.017),h,0,.034,.106,binWidth-.068);
      box(c,0,h,s*(half-.017),binWidth,.106,.034);
    }
    // Green packer stripes and an ivory stencil on the aisle faces.
    box(trim,s*.599,.421,0,.007,.096,.613);
    box(trim,0,.421,s*.599,.613,.096,.007);
    for(const t of [-1,0,1]){
      box("#ffe2a9",s*.604,.421,t*.055,.005,.057,.024);
      box("#ffe2a9",t*.055,.421,s*.604,.024,.057,.005);
    }
  }
}

// Only the top fruit projects above the rim. A dark layer below fills
// the cracks in the pile and behind the ventilation slots in the sides.
function load(b:Batch,{x,y,z}:Point,seed:number){
  const rand=seeded(seed),rim=y+binHeight;
  const start=b.drawCount,middle:number[]=[],far:number[]=[];
  const colors=["#bb2314","#e3411e","#a62520","#d9481a","#e09c2d","#a8221c","#ec6120"];
  const skin=new T.LatheGeometry([[0,-39],[41,-16],[47,13],[31,37],[13,41],[0,31]]
    .map(([r,h])=>new T.Vector2(r*.001,h*.001)),8);
  const leaf=new T.OctahedronGeometry(1).scale(.029,.004,.014).rotateZ(.33);
  // Reuse the exact shoulder, centre and base of each apple. At a
  // distance the small dimple and stalk fall below a pixel. Keep the
  // same tilt, spacing and colour even in the opposite mirror.
  const profile=skin.parameters.points.length;
  function shell(out:number[],step:number,rings:number[]){
    for(let i=0;i<skin.parameters.segments;i+=step){
      const a=b.vertices+i*profile,n=a+step*profile;
      for(let j=1;j<rings.length;j++){
        const lo=rings[j-1],hi=rings[j];
        if(lo!==0)out.push(a+lo,n+lo,a+hi);
        if(hi!==profile-1)out.push(n+hi,a+hi,n+lo);
      }
    }
  }
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    if(Math.abs(i*j)===25)continue;
    const u=i*.098+(rand()-.5)*.009,v=j*.098+(rand()-.5)*.009;
    const h=rim-.036+.042*(1.-(i*i+j*j)/50)+rand()*.012;
    const turn=rand()-.5;
    shell(middle,1,[0,2,3,5]);
    shell(far,2,[0,2,5]);
    b.add(skin,colors[Math.floor(rand()*colors.length)],[x+u,h,z+v],
      new T.Quaternion().setFromEuler(new T.Euler(.72*(rand()-.5),0,turn)));
    if(rand()<.23){
      const tip=x+u-.056*Math.sin(turn);
      b.span("#572e15",[x+u-.026*Math.sin(turn),h+.026,z+v],[tip,h+.056,z+v],.005);
      if(rand()<.47)b.add(leaf,"#628025",[tip+.023,h+.059,z+v]);
    }
  }
  return {start,middle:new Uint16Array(middle),far:new Uint16Array(far)};
}

export function binApples(area:T.Group,material:T.Material,detail?:FarmDetail){
  const b=model();
  const tiers=bins.filter(bin=>bin.full).map((bin,i)=>load(b,bin,9173+i));
  const geometry=b.finish();
  // The shared finish shader uses ID zero for unpainted surfaces.
  geometry.setAttribute("finishId",new T.BufferAttribute(new Uint8Array(geometry.attributes.position.count),1));
  const fruit=new T.Mesh(geometry,material);
  fruit.name="Orchard Farm / field bin apples";
  fruit.receiveShadow=true;
  area.add(fruit);
  if(!detail)return;
  const indices=geometry.index!.array as Uint16Array;
  const positions=geometry.attributes.position,point=new T.Vector3();
  const groups=tiers.map(({start,middle,far},i)=>{
    const full=indices.subarray(start,tiers[i+1]?.start ?? indices.length);
    const box=new T.Box3();
    for(const index of full)box.expandByPoint(point.fromBufferAttribute(positions,index));
    return {box,full,middle,far};
  });
  detail(fruit,area,0,groups);
}

export function harvestLane(b:Batch,solids:Solids,lamp:Lamp){
  guideLights(b,solids,lamp);
  for(const post of stations)fixture(b,solids,lamp,post);
  for(const t of tripods)ladder(b,solids,t);
  for(const site of bins){
    for(let j=0;j<site.count;j++)bin(b,site,j);
    if(site.full)b.box("#672b16",[site.x,site.y+binHeight-.321,site.z],1.119,.51,1.119);
    solids.add(site.x,site.z,binWidth,binWidth,site.y+binHeight*site.count,site.y-.02);
  }
}
