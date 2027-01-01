import {lightField} from "./fieldLighting";
import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {meadowGrass,wheat} from "./fieldPlants";
import {orchardLeaves} from "./orchardLeaves";
import {appleCrown,appleShoots} from "./appleCrown";
import {lightCrops} from "./yardLamps";
import {gardenLeaves} from "./gardenLeaves";
import {seeded} from "../plan";
import {updateInstances} from "../instanceBatch";
import {mirrorBit,type cityView} from "../visibility";
import type {Lighting} from "../lighting";

// Two 512 px tree crowns share a mipmapped sheet with two rows of
// 256 px shoots, shrubs, grass, wheat and bark.
const frames=Array.from({length:10},(_,cell)=>{
  if(cell<2)return {x:cell*512,y:0,size:512};
  return {x:cell%4*256,y:cell>=4 && cell<=7 ? 768:512,size:256};
});

export function* ruralLeaves(clock:{value:number},wind:{value:T.Vector2}){
  const map=yield* buildCanvasMap(1024,1024,function*(c){
    for(const [cell,{x,y,size}] of frames.entries()){
      c.save();c.translate(x,y);
      c.beginPath();c.rect(3,3,size-6,size-6);c.clip();
      if(cell<2 || cell>=8){
        c.scale(size/512,size/512);
        yield* orchardLeaves(c,cell%2===1,cell>=8);
      }else if(cell<=3){
        yield* gardenLeaves(c,cell===3);
      }else if(cell<6){
        meadowGrass(c,cell===5);
      }else if(cell===6){
        wheat(c);
      }else{
        // Bark shares the final cell with the shelterbelt trunks.
        // Start at the original bark pattern, independent of the shrubs.
        const random=seeded(1866362367);
        c.fillStyle="#f9f3e7";c.fillRect(0,0,256,256);
        for(let i=0;i<460;i++){
          const x=random()*256,y=random()*298-42;
          c.fillStyle=i%3 ? "#80553242":"#fffdf379";
          c.beginPath();c.ellipse(x,y,.7+random()*2.3,4+random()*31,random()*.2-.1,0,Math.PI*2);c.fill();
        }
        // Short scars and mottled lichen across the grain. The atlas
        // stretches much further along a trunk than around its girth.
        for(let i=0;i<69;i++){
          const x=random()*256,y=random()*256;
          c.fillStyle=i%4 ? "#6365465d":"#fffbe2a4";
          for(let j=0;j<12;j++){
            c.beginPath();
            c.ellipse(x+random()*15,y+random()*6,1+random()*4,.5+random()*2,.21,0,Math.PI*2);
            c.fill();
          }
        }
        for(let i=0;i<254;i++){
          const x=random()*256,y=random()*256;
          c.fillStyle=i%3 ? "#4e403a81":"#524031ad";
          c.beginPath();c.ellipse(x,y,1+random()*7,.36+random()*.64,.16*random()-.08,0,Math.PI*2);c.fill();
        }
      }
      c.restore();yield;
    }
  });
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.34,vertexColors:true});
  // Each leaf card has a common upward sky normal on both faces.
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=lightField(shader.fragmentShader);
    // Only the top corners of grass and grain (cells 4–6) flex. Local
    // positions keep phase stable when the world origin moves under the
    // camera. Instanced trees never need these calculations.
    shader.uniforms.fieldTime=clock;
    shader.uniforms.fieldWind=wind;
    shader.vertexShader="uniform float fieldTime;uniform vec2 fieldWind;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
      #ifndef USE_INSTANCING
        if(uv.y<.25 && uv.y>.125 && uv.x<.75){
          float gust=sin(dot(position.xz,vec2(.66,.44))-fieldTime*2.42);
          float ripple=sin(dot(position.xz,vec2(1.45,-.83))-fieldTime*4.03);
          vec2 wind=fieldWind/max(3.,length(fieldWind));
          transformed.xz+=wind*(.53+.36*gust+.11*ripple)*(uv.x>.5 ? .103:.056);
        }
      #endif`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal*=faceDirection;");
  };
  m.customProgramCacheKey=()=>"orchard-breeze-2";
  return m;
}

export function sprays(wood?:T.Color){
  const vertices:number[]=[],uv:number[]=[],tints:number[]=[],normals:number[]=[],indices:number[]=[];
  function card(tile:number,x:number,y:number,z:number,w:number,h:number,angle:number,color:string,
    slant=0,topWidth=1){
    const sx=Math.cos(angle),sz=Math.sin(angle),c=new T.Color(color);
    const edge=vertices.length/3,frame=frames[tile];
    for(let j=0;j<4;j++){
      const top=j>1,k=j%2*2-1,d=k*w*.5*(top ? topWidth:1),lean=(top ? .5:-.5)*slant;
      vertices.push(x+d*sx-lean*sz,y+(top ? h:0),z+d*sz+lean*sx);
      const hot=tile===6 ? (top ? 1.08:.31):top ? 1.18:tile===7 ? .73:.53;
      tints.push(c.r*hot,c.g*hot,c.b*hot);
      uv.push((frame.x+frame.size*(k>0 ? .967:.033))/1024,1-(frame.y+frame.size*(top ? .033:.967))/1024);
      normals.push(k*sx*.43,.87,k*sz*.43);
    }
    indices.push(edge,edge+1,edge+2,edge+2,edge+1,edge+3);
  }
  function tuft(tile:number,x:number,y:number,z:number,w:number,h:number,angle:number,color="#fffafa",count=3){
    // A tight base and a slight lean leave air between the seed heads.
    // Preserve the width of wheat, shrubs and tree branches.
    const grass=tile===4 || tile===5;
    const base=grass ? .72*w:w;
    for(let j=0;j<count;j++)card(tile,x,y,z,base,h,angle+j*Math.PI/count,color,
      w*(tile<4 ? .18:grass ? .157:.045)*(j%2 ? -1:1),grass ? 1.55:1);
  }
  // Tapered wood in the same local coordinates and texture as the leaves.
  // A solid fork stays visible when looking straight along either row.
  function limb(x:number,z:number,start:number,end:number,r:number,tip:number,sides:number,x0=0,z0=0){
    const offset=vertices.length/3;
    for(let i=0;i<=sides;i++){
      const angle=i*2*Math.PI/sides,c=Math.cos(angle),s=Math.sin(angle);
      const slope=(r-tip-c*(x-x0)-s*(z-z0))/(end-start);
      const bark=(i%sides)%2 ? 1:.83;
      for(const top of [false,true]){
        const radius=top ? tip:r,y=top ? end:start;
        vertices.push((top ? x:x0)+radius*c,y,(top ? z:z0)+radius*s);
        if(wood){
          // Share the bark grain, shade and slope of adjoining rings.
          const tone=bark*(.39+.61*T.MathUtils.smoothstep(y,-.023,.163));
          normals.push(c,y<0 ? .7:.13,s);
          // Use the full bark tile on the lower, exposed bole. Mirror
          // the grain above the first fork so the two rims agree.
          const v=y>.372 ? (1-y)/.628:(y+.023)/.395;
          uv.push(.76+.23*i/sides,.01+.23*Math.max(0,v));
          tints.push(wood.r*tone,wood.g*tone,wood.b*tone);
        }else{
          const tone=bark*(top ? 1:.67);
          normals.push(c,slope,s);
          uv.push(.76+.23*i/sides,top ? .24:.01);
          tints.push(.29*tone,.174*tone,.114*tone);
        }
      }
      const a=offset+2*i,b=a+2;
      if(i<sides)indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  // A low fruiting spur and a flared root can be almost horizontal.
  // Cut the bark rings across the branch axis so the wood keeps its
  // thickness from below. Keep the grain along the length of the wood.
  function bough(a:T.Vector3,b:T.Vector3,r:number,tip:number,sides=6){
    const axis=b.clone().sub(a),length=axis.length();
    axis.divideScalar(length);
    const u=new T.Vector3(1,0,0);
    if(Math.abs(axis.x)>.9)u.set(0,1,0);
    u.cross(axis).normalize();
    const v=u.clone().cross(axis),normal=new T.Vector3(),p=new T.Vector3();
    const start=vertices.length/3;
    for(let i=0;i<=sides;i++){
      const angle=i*2*Math.PI/sides;
      normal.copy(u).multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
      for(const end of [false,true]){
        p.copy(end ? b:a).addScaledVector(normal,end ? tip:r);
        vertices.push(p.x,p.y,p.z);
        const tone=(i%sides)%2 ? .76:1;
        if(wood){
          const shade=tone*(.29+.71*T.MathUtils.smoothstep(p.y,-.023,.12));
          tints.push(wood.r*shade,wood.g*shade,wood.b*shade);
        }
        else tints.push(.224*tone,.119*tone,.058*tone);
        uv.push(.76+.229*i/sides,end ? .243:.008);
      }
      normal.addScaledVector(axis,(r-tip)/length).normalize();
      for(let j=0;j<2;j++)normals.push(normal.x,normal.y,normal.z);
      const k=start+i*2;
      if(i<sides)indices.push(k,k+1,k+2,k+2,k+1,k+3);
    }
  }
  // Four folded panels meet along a curved midrib. These close leaves
  // share the bark tile for its fine grain and stay out of the wind mask.
  function leaf(at:T.Vector3,yaw:number,tilt:number,length:number,c:T.Color,
    lod?:{middle:number[];far:number[]}){
    const a=Math.cos(yaw),b=Math.sin(yaw),x=Math.cos(tilt),y=Math.sin(tilt);
    const start=vertices.length/3;
    function corner(t:number,w:number,lift:number,tone:number){
      vertices.push(at.x+length*(t*a*x-w*b),at.y+length*(t*y+lift),at.z+length*(t*b*x+w*a));
      const roll=w*1.8,pitch=y+.29-.66*t;
      normals.push(-a*pitch-b*roll,x,-b*pitch+a*roll);
      uv.push(.867+w*.27,.038+t*.18);
      tints.push(c.r*tone,c.g*tone,c.b*tone);
    }
    corner(0,0,0,.39);
    corner(.25,-.16,.09,.69);corner(.25,0,.055,1.12);corner(.25,.16,.087,.77);
    corner(.6,-.207,.12,.83);corner(.6,0,.077,1.33);corner(.6,.207,.127,.89);
    corner(1,0,-.061,.91);
    for(const i of [0,1,2,0,2,3,1,4,2,4,5,2,2,5,3,5,6,3,4,7,5,5,7,6])indices.push(start+i);
    // Keep the same base, tip and outer edges. The vein is the last
    // fold to disappear when the whole leaf is only a few pixels wide.
    if(lod){
      for(const i of [0,4,5,0,5,6,4,7,5,5,7,6])lod.middle.push(start+i);
      lod.far.push(start,start+4,start+6,start+4,start+7,start+6);
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry().setIndex(indices);
    for(const [key,a,n] of [["position",vertices,3],["normal",normals,3],["uv",uv,2],["color",tints,3]] as const){
      geometry.setAttribute(key,new T.Float32BufferAttribute(a,n));
    }
    geometry.computeBoundingSphere();
    return geometry;
  }
  return {card,tuft,limb,bough,leaf,finish,get indexCount(){return indices.length;}};
}

// Open-grown red alder along the pasture. Heights are fractions of the
// measured height, lateral distances are fractions of the crown radius.
// Branches rise above the vehicle opening and spread out from a narrow
// leader. The same bark and leaf atlas works under the canopy and above it.
function pastureAlder(brush:ReturnType<typeof sprays>){
  const point=(angle:number,r:number,y:number)=>new T.Vector3(Math.cos(angle)*r,y,Math.sin(angle)*r);
  brush.limb(0,0,-.023,.053,.142,.088,10);
  brush.limb(.022,-.01,.053,.163,.088,.077,10);
  brush.limb(0,0,.163,.372,.077,.064,10,.022,-.01);
  const limbs=Array.from({length:9},(_,i)=>{
    const a=i*2.4+.23*Math.sin(i),y=.293+.041*i;
    const reach=1-.042*i;
    const root=point(-.82,Math.max(0,y-.372)*.19,y);
    const elbow=point(a,.34*reach,y+.096);
    const end=point(a+.14,.729*reach,y+.187);
    const w=1.03*reach;
    const tint=i%2 ? "#c0cdad":"#f3f0cd";
    brush.card(0,end.x,y+.074,end.z,w,.256,a+.48,tint,.15);
    brush.card(0,end.x,y+.103,end.z,w,.226,a+1.94,"#fffada",-.21);
    // Shallow sprays fill the small gaps between the ends from above.
    if(i%2===0)brush.card(0,elbow.x,y+.12,elbow.z,.97,.118,a+.6,tint,.69);
    return {a,y,reach,root,elbow,end,fork:point(a-.43,.62*reach,y+.149)};
  });
  brush.tuft(0,-.03,.625,.01,1.22,.376,.27,"#fff9d4");
  const skyline=brush.indexCount;
  for(const {a,reach,y,end,fork} of limbs){
    brush.card(8,fork.x,y+.069,fork.z,.78*reach,.172,a+.87,"#ebedda",.171);
    brush.card(8,end.x*1.19,y+.056,end.z*1.19,.68*reach,.147,a+1.3,"#dfe8bc",-.115);
  }
  brush.limb(.038,-.04,.372,.658,.064,.04,10);
  brush.limb(-.06,.028,.658,.935,.04,.007,10,.038,-.04);
  for(const [i,{root,elbow}] of limbs.entries())brush.bough(root,elbow,.031-.0016*i,.017);
  for(let i=0;i<6;i++){
    const a=i*2.4;
    brush.bough(point(a,.066,.036),point(a+.21,.235+.059*Math.sin(i*7),-.022),.039,.006,5);
  }
  const orchard=brush.indexCount;
  for(const {elbow,end,fork} of limbs){
    brush.bough(elbow,end,.021,.007,5);
    brush.bough(elbow,fork,.016,.006,5);
  }
  return {skyline,orchard};
}

// Young western red cedars keep low, spreading tiers under the alders.
// Branch tips turn upward after dipping below the base of each spray.
function youngCedar(brush:ReturnType<typeof sprays>){
  brush.limb(0,0,-.03,.087,.141,.072,8);
  brush.limb(0,0,.087,.65,.072,.024,8);
  const layers=Array.from({length:24},(_,i)=>{
    const a=i*2.4,h=.278+i*.026,r=(1.09-i*.035)*(.91+.085*Math.sin(i*7));
    const c=Math.cos(a),s=Math.sin(a);
    const w=.86*r+.19;
    brush.card(0,r*.52*c,h-.098,r*.52*s,w,.15+r*.063,a+1.57,
      i%2 ? "#79b6a2":"#69a192",.83*r,.26);
    return {a,h,r,c,s,w};
  });
  // Keep the centre dark, including edge-on views across the lower tiers.
  for(let i=0;i<3;i++)brush.card(0,0,.214,0,1.16,.791,i*1.047,"#57867c",0,.126);
  brush.tuft(8,0,.766,0,.37,.247,.86,"#99caa2");
  const skyline=brush.indexCount;
  for(const {a,h,r,c,s,w} of layers){
    for(const side of [-1,1]){
      const u=r*.83*c-side*s*w*.164,v=r*.83*s+side*c*w*.164;
      brush.card(8,u,h-.097,v,.57*w,.172,a+1.57+side*.34,side<0 ? "#8bbca5":"#a2d1ac",-.32*r,.62);
    }
  }
  brush.limb(0,0,.65,.978,.024,.003,6);
  const orchard=brush.indexCount;
  for(const {r,c,h,s} of layers){
    const joint=new T.Vector3(r*.63*c,h-.025,r*.63*s);
    brush.bough(new T.Vector3(0,h,0),joint,.013*r,.006,4);
    brush.bough(joint,new T.Vector3(r*c,h+.046,r*s),.007,.002,4);
  }
  return {skyline,orchard};
}

// A young Douglas-fir on the crest. Radius and height scale separately.
// The lower boughs sweep down, the new growth points back toward the sky.
function ridgeFir(brush:ReturnType<typeof sprays>){
  const rng=seeded(8129);
  brush.limb(0,0,-.035,.062,.124,.076,8);
  brush.limb(0,0,.062,.436,.076,.052,8);
  brush.limb(0,0,.436,.984,.052,.003,6);
  const shoots=Array.from({length:49},(_,i)=>{
    const t=i/49,a=i*2.4+.42*rng(),c=Math.cos(a),s=Math.sin(a);
    const h=.217+.686*t,reach=(1.12-.94*t)*(.81+.21*rng());
    const end=h-.068+.105*t+.021*rng();
    const w=.78*reach+.057;
    // Dark overlapping sprays reach from the stem to the branch tips.
    brush.card(0,.54*reach*c,end-.044,.54*reach*s,w,.15-.052*t,a+1.57,
      i%3 ? "#70ada9":"#87bbbd",.855*reach,.26);
    return {h,end,reach,a,c,s,w};
  });
  for(let i=0;i<3;i++)brush.card(0,0,.167,0,1.28,.833,i*1.047,"#538d91",0,.07);
  brush.tuft(8,0,.888,0,.25,.112,.54,"#a1d1b5");
  const skyline=brush.indexCount;
  for(const [i,{end,reach,a,c,s,w}] of shoots.entries()){
    for(const sign of [-1,1]){
      const u=.85*reach*c-.18*w*s*sign,v=.85*reach*s+.18*w*c*sign;
      brush.card(8,u,end-.042,v,.59*w,.074+.015*reach,a+1.57+sign*.32,
        (i+sign)%3 ? "#86c1b2":"#aed7be",-.39*reach,.46);
    }
  }
  const orchard=brush.indexCount;
  for(const {h,end,reach,c,s} of shoots){
    const bend=new T.Vector3(.64*reach*c,end-.014,.64*reach*s);
    brush.bough(new T.Vector3(0,h,0),bend,.018*reach,.007,4);
    brush.bough(bend,new T.Vector3(reach*c,end+.016,reach*s),.008,.002,4);
  }
  return {skyline,orchard};
}

export type Tree={x:number;z:number;y:number;r:number;h:number;turn:number;tint:string;apple?:boolean;alder?:boolean;shelter?:boolean;fir?:boolean};
type View=ReturnType<typeof cityView>;
type Form="tall"|"apple"|"alder"|"cedar"|"fir";
type TreeRun={
  passes:number;start:number;rearStart:number;count:number;
  transforms:T.TypedArray;colors:T.TypedArray;
};
export function windbreaks(root:T.Group,mat:T.Material,trees:Tree[],view?:View,light?:Lighting){
  const groups:Record<Form,Tree[]>={tall:[],apple:[],alder:[],cedar:[],fir:[]};
  for(const tree of trees){
    if(tree.fir)groups.fir.push(tree);
    else if(tree.shelter)groups[tree.h<7 ? "cedar":"alder"].push(tree);
    else groups[tree.apple ? "apple":tree.alder ? "alder":"tall"].push(tree);
  }
  let apples=mat;
  if(light && groups.apple.length && mat instanceof T.MeshLambertMaterial){
    const lit=mat.clone();
    lit.onBeforeCompile=mat.onBeforeCompile;
    lightCrops(lit,light,"apple");
    apples=lit;
  }
  const groves=(Object.keys(groups) as Form[]).map(kind=>
    instancedTrees(root,kind==="apple" ? apples:mat,groups[kind],kind,view));
  function draw(){
    const depth=light?.hazeDepth;
    for(const grove of groves)grove?.(depth);
  }
  return ()=>{if(view && !view.waitForCamera(draw))draw();};
}

function instancedTrees(root:T.Group,mat:T.Material,trees:Tree[],kind:Form,view?:View){
  if(!trees.length)return;
  const brush=sprays(kind==="alder" ? new T.Color("#bebfbb"):kind==="tall" ? undefined:
    new T.Color(kind==="apple" ? "#9d8978":"#a78265"));
  let ranges:ReturnType<typeof appleCrown>|undefined;
  if(kind==="alder")ranges=pastureAlder(brush);
  else if(kind==="cedar")ranges=youngCedar(brush);
  else if(kind==="fir")ranges=ridgeFir(brush);
  else if(kind==="apple")ranges=appleCrown(brush);
  else{
    for(let i=0;i<3;i++)brush.card(7,0,-.037,0,.2,.72,i*1.047,"#6f513b",0,.28);
    // Offset boughs break the outline and intersect in depth. Two shallow
    // cards keep the crown intact from the window of a banking airliner.
    for(let i=0;i<6;i++){
      const angle=i*1.047;
      brush.card(0,.44*Math.sin(angle),.23+(i%3)*.061,-.44*Math.cos(angle),
        1.27,.53,angle+.22,i%2 ? "#c5cca3":"#eef4e0",.22);
    }
    brush.tuft(0,.04,.48,-.06,1.55,.54,.3,"#ffffdf");
    for(const s of [-1,1])brush.card(0,0,.48,s*.14,1.38,.32,0,"#fffee1",s*.94);
  }
  // One draw per tree form per camera. Each cell has a conservative
  // box around all its branches, so even the tops of the trees count.
  // An apple aisle is only 6.2 m wide. A turn at the sign can hide
  // almost every tree in a 32 m cell behind the camera.
  const cells=new Map<string,Tree[]>();
  for(const tree of trees){
    // Split the shelterbelt along the two bends in Orchard Walk.
    const span=kind==="apple" ? 8:kind!=="tall" ? 6:tree.x<1360 && tree.z< -835 ? 32:180;
    const key=span+":"+Math.floor(tree.x/span)+","+Math.floor(tree.z/span);
    let cell=cells.get(key);
    if(!cell)cells.set(key,cell=[]);
    cell.push(tree);
  }
  const geometry=brush.finish(),grove=new T.InstancedMesh(geometry,mat,trees.length);
  geometry.computeBoundingBox();
  const tips=kind==="apple" && view ? appleShoots(sprays(new T.Color("#997657"))):undefined;
  if(tips){
    for(const box of tips.boxes)geometry.boundingBox!.union(box);
    geometry.boundingSphere!.union(tips.geometry.boundingSphere!);
  }
  const branches:(TreeRun&{boxes:T.Box3[]})[]=[];
  const matrix=new T.Matrix4(),scale=new T.Vector3(),paint=new T.Color();
  const box=new T.Box3();
  let cursor=0;
  const packets=Array.from(cells.values(),cell=>{
    const start=cursor,bounds=new T.Box3();
    for(const {x,z,y,r,h,tint,turn} of cell){
      matrix.makeRotationY(turn).scale(scale.set(r,h,r)).setPosition(x,y-.08,z);
      bounds.union(box.copy(geometry.boundingBox!).applyMatrix4(matrix));
      grove.setMatrixAt(cursor,matrix);
      paint.set(tint);
      if(kind==="alder" || kind==="fir")paint.multiplyScalar(.68).addScalar(.29);
      grove.setColorAt(cursor++,paint);
    }
    const transforms=grove.instanceMatrix.array.slice(start*16,cursor*16);
    const colors=grove.instanceColor!.array.slice(start*3,cursor*3);
    if(tips)for(let i=0;i<cell.length;i++){
      // Use the float32 transform that the shader receives. Keep the
      // padded boxes in city metres even if the world root moves.
      matrix.fromArray(transforms,16*i);
      const boxes=tips.boxes.map(b=>b.clone().applyMatrix4(matrix).expandByScalar(.013));
      branches.push({boxes,start:-1,rearStart:-1,count:1,passes:0,
        transforms:transforms.subarray(16*i,16*i+16),colors:colors.subarray(3*i,3*i+3)});
    }
    return {start,rearStart:-1,passes:0,tipPasses:0,bounds:bounds.expandByScalar(.11),
      first:start,count:cell.length,transforms,colors};
  });
  // Three must retain the full bounds after the first camera narrows the batch.
  grove.computeBoundingSphere();
  grove.name=kind==="fir" ? "Orchard Farm / Douglas-firs":
    kind==="cedar" ? "Hay Ridge / young cedars":kind==="apple" ? "South Inlet / apple rows":
    kind==="alder" ? "Orchard Farm / red alders":"Canal trees and windbreaks";
  grove.receiveShadow=true;
  root.add(grove);
  if(!view)return;
  // Separate instance lists let the mirror skip trees that are visible
  // only ahead. Keep one copy of the geometry and one detail decision.
  grove.instanceMatrix.setUsage(T.DynamicDrawUsage);
  grove.instanceColor!.setUsage(T.DynamicDrawUsage);
  let rear:T.InstancedMesh|undefined,rearShoots:T.InstancedMesh|undefined;
  function extraTrees(parent:T.Object3D,shape:T.BufferGeometry,name:string){
    const mesh=new T.InstancedMesh(shape,mat,trees.length);
    mesh.name=grove.name+name;
    mesh.receiveShadow=true;
    mesh.boundingSphere=grove.boundingSphere;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(trees.length*3),3)
      .setUsage(T.DynamicDrawUsage);
    parent.add(mesh);
    return mesh;
  }
  const shoots=tips && extraTrees(grove,tips.geometry," / lower shoots");
  function pack(mesh:T.InstancedMesh,mask:number,slot:"start"|"rearStart",runs:TreeRun[]){
    let count=0,first=Infinity,end=0;
    for(const packet of runs){
      if(!(packet.passes&mask)){
        packet[slot]=-1;
        continue;
      }
      if(packet[slot]!==count){
        mesh.instanceMatrix.array.set(packet.transforms,16*count);
        mesh.instanceColor!.array.set(packet.colors,3*count);
        packet[slot]=count;
        first=Math.min(first,count);
        end=count+packet.count;
      }
      count+=packet.count;
    }
    mesh.count=count;
    mesh.visible=count>0;
    mesh.layers.mask=mask;
    if(end)updateInstances(mesh,first,end);
  }
  // Omit only the fine forks within the sprays once they are subpixel.
  // The alder roots and each branch supporting a tier remain to 380 m.
  const close=kind==="apple" ? 204:kind==="cedar" ? 13:22;
  const far=kind==="apple" ? 700:kind==="fir" ? 91:380;
  let bounds:T.Box3,nearest=Infinity;
  function nearTree(eye:T.Vector3){
    nearest=Math.min(nearest,bounds.distanceToPoint(eye));
    return nearest<close;
  }
  const near=(packet:typeof packets[number],pass:number)=>pass && view.detailDistance(packet.bounds,pass)<
    (packet.tipPasses&pass ? 8.6:7.4) ? pass:0;
  return (depth?:number)=>{
    let mask=0,tipMask=0;
    let different=false;
    nearest=Infinity;
    let full=!ranges;
    for(const packet of packets){
      const passes=packet.passes=view.boxMask(packet.bounds,depth);
      if(shoots){
        // Only nearby crowns carry the folded leaves. Test each lens
        // separately so the view over the bonnet cannot lose a branch
        // as the mirror appears or disappears during a camera change.
        const eligible=near(packet,passes&~mirrorBit)|near(packet,passes&mirrorBit);
        if(eligible || packet.tipPasses)for(let i=packet.first;i<packet.first+packet.count;i++){
          const branch=branches[i];
          let lenses=0;
          if(eligible)for(const box of branch.boxes){
            lenses|=view.boxMask(box,depth)&eligible;
            if(lenses===eligible)break;
          }
          branch.passes=lenses;
          if(lenses && (lenses===mirrorBit || !(lenses&mirrorBit)))different=true;
          tipMask|=lenses;
        }
        packet.tipPasses=eligible;
      }
      if(!passes)continue;
      mask|=passes;
      if(!full){
        bounds=packet.bounds;
        full=view.fromCamera(nearTree);
      }
    }
    const split=(mask&mirrorBit)!==0 && mask!==mirrorBit;
    pack(grove,split ? mask&~mirrorBit:mask,"start",packets);
    if(shoots){
      const splitTips=different && !!(tipMask&mirrorBit) && tipMask!==mirrorBit;
      pack(shoots,splitTips ? tipMask&~mirrorBit:tipMask,"start",branches);
      if(splitTips)pack(rearShoots??=extraTrees(grove,shoots.geometry," / lower shoots / mirror"),
        mirrorBit,"rearStart",branches);
      else if(rearShoots){
        rearShoots.visible=false;
        rearShoots.count=0;
      }
    }
    if(split)pack(rear??=extraTrees(root,geometry," / mirror"),mirrorBit,"rearStart",packets);
    else if(rear){
      rear.visible=false;
      rear.count=0;
    }
    if(ranges)geometry.setDrawRange(0,full ? geometry.index!.count:nearest<far ? ranges.orchard:ranges.skyline);
  };
}
