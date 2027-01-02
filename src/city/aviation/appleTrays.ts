import * as T from "three";
import {seeded,type Pose} from "../plan";
import {distantApples,ripeApples} from "../retail/ripeApple";
import type {Encounter} from "../sidewalks";
import type {Lighting} from "../lighting";
import type {Batch} from "./bayPavement";

// Frame both inserts on the same pitched bed. Local Y is normal to the
// slats, so the low point of every apple stays in contact with the wood.
export const insert={angle:.259,y:1.178,z:-.442,x:.998};
const pitch=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-insert.angle);
const varieties=[
  {side:-1,name:"Honeycrisp",skin:"#cf3221",description:"Sweet and tart",tints:["#fff2dc","#ffdae1","#ffe8b8"]},
  {side:1,name:"Orin",skin:"#c6cb4d",description:"Sweet and fragrant",tints:["#fff7e4","#f0ffde","#fff1c8"]}
];

function rack(b:Batch,x:number){
  const pos=(u:number,y:number,z:number):[number,number,number]=>[x+u,
    insert.y+Math.cos(insert.angle)*y+Math.sin(insert.angle)*z,
    insert.z-Math.sin(insert.angle)*y+Math.cos(insert.angle)*z];
  const board=(tone:string,u:number,h:number,z:number,w:number,t:number,d:number)=>
    b.addOwned(new T.BoxGeometry(w,t,d).applyQuaternion(pitch),tone,pos(u,h,z));
  // Rails below the insert carry its weight to the worktop.
  for(const end of [-1,1]){
    const z=insert.z+.29*end,top=insert.y+.29*end*Math.tan(insert.angle)-.02;
    b.box("#805a38",[x,(top+.984)/2,z],.84,top-.984,.054);
  }
  for(let j=-2;j<=2;j++)
    board(j%2 ? "#8d7048":"#805a38",0,-.014,j*.119,.846,.028,.117);
  for(const s of [-1,1]){
    board("#c18b54",0,.003,.309*s,.904,.113,.026);
    board("#c18b54",s*.436,.003,0,.026,.113,.592);
    for(const end of [-1,1]){
      board("#945934",s*.449,.004,.25*end,.019,.135,.041);
      board("#35413e",s*.46,.034,.25*end,.007,.012,.012);
    }
  }
  // Back the front label with a timber lip joined to the lower rail.
  b.box("#805a38",[x,1.048,-.773],.893,.131,.086);
  b.box("#bf9551",[x,1.063,-.835],.619,.153,.041);
}

export function appleTrays(g:T.Group,b:Batch,light:Lighting){
  const rand=seeded(1958),rows=5,columns=8;
  const crop=ripeApples(2*rows*columns,true);
  crop.name="Orchard Farm / apple trays";
  const {material,geometry}=crop,prepare=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"apple-trays";
  material.onBeforeCompile=(s,renderer)=>{
    prepare.call(material,s,renderer);
    s.uniforms.taskLights=light.lamps;
    s.vertexShader="varying float warm;\n"+s.vertexShader.replace("#include <begin_vertex>",
      `#include <begin_vertex>
        vec3 point=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 bulb=vec3(sign(point.x)*.998,1.93,-.46);
        vec3 toLamp=bulb-point;
        float face=max(0.,dot(normalize(toLamp),normalize(mat3(instanceMatrix)*normal)));
        warm=(.31+face)/(.58+dot(toLamp,toLamp));`);
    s.fragmentShader="varying float warm; uniform float taskLights;\n"+s.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.12,.74,.41)*taskLights*warm;`);
  };
  type Apple={point:T.Vector3;q:T.Quaternion;variety:typeof varieties[number];
    slot:number;tint:string;size:number;orin:boolean};
  const fruit:Apple[]=[];
  const height=geometry.attributes.position;
  let bottom=0;
  for(let i=0;i<height.count;i++)bottom=Math.min(bottom,height.getY(i));
  const color=new T.Color(),m=new T.Matrix4(),scale=new T.Vector3(),turn=new T.Quaternion();
  const axis=new T.Vector3(0,1,0);
  for(const variety of varieties){
    const x=insert.x*variety.side;
    rack(b,x);
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      const size=.696+.068*rand(),yaw=rand()*2*Math.PI;
      const tint=variety.tints[Math.floor(rand()*variety.tints.length)];
      const point=new T.Vector3(.102*(i-3.5)+.004*(rand()-.5),-bottom*size,
        .112*(j-2)+.009*(rand()-.5)).applyQuaternion(pitch);
      point.x+=x; point.y+=insert.y; point.z+=insert.z;
      const q=new T.Quaternion().setFromAxisAngle(axis,yaw).premultiply(pitch);
      const slot=fruit.length,orin=variety.side>0;
      fruit.push({point,q,variety,slot,tint,size,orin});
      crop.setMatrixAt(slot,m.compose(point,q,scale.setScalar(size)));
      crop.setColorAt(slot,color.set(tint));
      geometry.attributes.orin.setX(slot,orin ? 1:0);
    }
  }
  // Use the picking row's distant silhouette through the windscreen.
  // Both ranges read the same placement and variety for every slot.
  const far=distantApples(crop);
  far.name=crop.name+" / distant";
  far.instanceMatrix=crop.instanceMatrix;
  far.instanceColor=crop.instanceColor;
  for(const mesh of [crop,far]){
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.2,-.46),1.65);
    mesh.receiveShadow=true;
    g.add(mesh);
  }
  let held:{apple:Apple;start:number}|undefined;
  const target=new T.Vector3(),roll=new T.Vector3(1,0,0);
  function update(now:number,d2:number){
    if(held){
      const {apple,start}=held,t=(now-start)/.48;
      const {point,q,slot,size}=apple;
      if(t<1){
        const lift=T.MathUtils.smoothstep(t,0,.52),reach=T.MathUtils.smoothstep(t,.52,1);
        target.copy(point);
        target.y+=.224*lift-.164*reach;
        target.z-=.39*reach;
        turn.setFromAxisAngle(roll,-1.7*lift).multiply(q);
        crop.setMatrixAt(slot,m.compose(target,turn,scale.setScalar(size*(1-reach))));
      }else{
        // Keep the visible instances compact as customers empty the trays.
        const last=fruit.pop()!;
        if(last!==apple){
          crop.getMatrixAt(last.slot,m);
          crop.setMatrixAt(slot,m);
          crop.setColorAt(slot,color.set(last.tint));
          geometry.attributes.orin.setX(slot,last.orin ? 1:0);
          geometry.attributes.orin.needsUpdate=crop.instanceColor!.needsUpdate=true;
          fruit[slot]=last;
          last.slot=slot;
        }
        held=undefined;
      }
      crop.instanceMatrix.needsUpdate=true;
    }
    crop.count=far.count=fruit.length;
    const near=d2<(crop.visible ? 6.5:5.9)**2;
    crop.visible=near && !!fruit.length;
    far.visible=!near && d2<94**2 && !!fruit.length;
  }
  function offer(p:Pose,now:number):Encounter|undefined{
    const x=p.x-g.position.x,z=p.z-g.position.z;
    if(held || Math.abs(x)<.57 || Math.abs(x)>1.51 || z< -2.42 || z> -1.)return;
    let chosen:Apple|undefined,dist=Infinity;
    for(const a of fruit){
      if(x*a.variety.side<=0)continue;
      const u=a.point.x-x,v=a.point.z-z;
      const d=u*u+v*v;
      if(d<dist){chosen=a;dist=d;}
    }
    if(!chosen)return;
    const item=chosen,{variety,point,size,tint,orin}=item;
    const {name,skin,description}=variety;
    return {x:g.position.x+point.x,z:g.position.z+point.z,pickHeight:g.position.y+point.y,
      name:"Orchard Farm",line:description,action:"Take "+name,reply:name+" in your basket.",
      fruit:{market:"Orchard Farm",item:[name,skin,skin,"apple",0],picked:{size,tint,orin}},
      pick(){
        if(held || fruit[item.slot]!==item)return false;
        held={apple:item,start:now};
        return true;
      }};
  }
  return {update,offer,busy:()=>!!held};
}
