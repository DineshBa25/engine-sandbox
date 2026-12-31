import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {meadowGrass,wheat} from "./fieldPlants";
import {orchardLeaves} from "./orchardLeaves";
import {seeded} from "../plan";
import type {cityView} from "../visibility";
import type {Lighting} from "../lighting";

// Two 512 px tree crowns share a mipmapped sheet with two rows of
// 256 px shoots, shrubs, grass, wheat and bark.
const frames=Array.from({length:10},(_,cell)=>{
  if(cell<2)return {x:cell*512,y:0,size:512};
  return {x:cell%4*256,y:cell>=4 && cell<=7 ? 768:512,size:256};
});

export function* ruralLeaves(clock:{value:number},wind:{value:T.Vector2}){
  const random=seeded(113402);
  const map=yield* buildCanvasMap(1024,1024,function*(c){
    function mark(x:number,y:number,w:number,h:number,tint:string,turn=0){
      c.fillStyle=tint;c.beginPath();c.ellipse(x,y,w,h,turn,0,Math.PI*2);c.fill();
    }
    for(const [cell,{x,y,size}] of frames.entries()){
      c.save();c.translate(x,y);
      c.beginPath();c.rect(3,3,size-6,size-6);c.clip();
      if(cell<2 || cell>=8){
        c.scale(size/512,size/512);
        yield* orchardLeaves(c,cell%2===1,cell>=8);
      }else if(cell<=3){
        const leaves=["#253f22","#34602c","#698b33","#8fb33f","#b4cc6b"];
        for(let i=0;i<48;i++){
          const phi=i*2.4,rad=Math.sqrt(random()),x=128+rad*84*Math.cos(phi),y=132+rad*82*Math.sin(phi);
          mark(x,y,21+random()*15,19+random()*15,leaves[1]);
        }
        for(let i=0;i<85;i++){
          const a=2.4*i,r=86*Math.sqrt(random());
          const x=128+Math.sin(a)*r,y=127+Math.cos(a)*r;
          const bright=random()*1.3-y/180;
          for(let j=0;j<33;j++){
            const d=random()*32,t=6.28*random(),dy=Math.sin(t)*d;
            const tone=Math.max(0,Math.min(4,Math.floor(1.39+bright+random()*1.84-dy/12)));
            mark(x+Math.cos(t)*d,y+dy,3.4+random()*6,2.7+random()*4,leaves[tone],t);
          }
          if(cell===3 && i%2){
            const shade=["#a12b42","#d15268","#f6a89d","#fff0cf"];
            for(let j=0;j<15;j++)mark(x+random()*23,y-random()*15,4.7,4.9,shade[Math.floor(j/4)]);
          }
        }
      }else if(cell<6){
        meadowGrass(c,cell===5);
      }else if(cell===6){
        wheat(c);
      }else{
        // Bark shares the final cell with the shelterbelt trunks.
        c.fillStyle="#f9f3e7";c.fillRect(0,0,256,256);
        for(let i=0;i<460;i++){
          const x=random()*256,y=random()*298-42;
          mark(x,y,.7+random()*2.3,4+random()*31,i%3 ? "#80553242":"#fffdf379",random()*.2-.1);
        }
      }
      c.restore();yield;
    }
  });
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.34,vertexColors:true});
  // Each leaf card has a common upward sky normal on both faces.
  m.onBeforeCompile=shader=>{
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
          uv.push(.76+.23*i/sides,.016+.235*y);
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
  function leaf(at:T.Vector3,yaw:number,tilt:number,length:number,c:T.Color){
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
  brush.limb(0,0,.053,.163,.088,.077,10);
  brush.limb(0,0,.163,.372,.077,.064,10);
  brush.limb(.038,-.04,.372,.658,.064,.04,10);
  brush.limb(-.06,.028,.658,.935,.04,.007,10,.038,-.04);
  for(let i=0;i<6;i++){
    const a=i*2.4;
    brush.bough(point(a,.076,.026),point(a+.21,.235+.059*Math.sin(i*7),-.019),.029,.009,5);
  }
  for(let i=0;i<9;i++){
    const a=i*2.4+.23*Math.sin(i),y=.293+.041*i;
    const reach=1-.042*i;
    const root=point(-.82,Math.max(0,y-.372)*.19,y);
    const elbow=point(a,.34*reach,y+.096);
    const end=point(a+.14,.729*reach,y+.187);
    brush.bough(root,elbow,.031-.0016*i,.017);
    brush.bough(elbow,end,.021,.007,5);
    brush.bough(elbow,point(a-.43,.62*reach,y+.149),.016,.006,5);
    const w=1.03*reach;
    const tint=i%2 ? "#c0cdad":"#f3f0cd";
    brush.card(0,end.x,y+.074,end.z,w,.256,a+.48,tint,.15);
    brush.card(0,end.x,y+.103,end.z,w,.226,a+1.94,"#fffada",-.21);
    const spray=point(a-.43,.62*reach,y+.069);
    brush.card(8,spray.x,spray.y,spray.z,.78*reach,.172,a+.87,"#ebedda",.171);
    brush.card(8,end.x*1.19,y+.056,end.z*1.19,.68*reach,.147,a+1.3,"#dfe8bc",-.115);
    // Shallow sprays fill the small gaps between the ends from above.
    if(i%2===0)brush.card(0,elbow.x,y+.12,elbow.z,.97,.118,a+.6,tint,.69);
  }
  brush.tuft(0,-.03,.625,.01,1.22,.376,.27,"#fff9d4");
}

export type Tree={x:number;z:number;y:number;r:number;h:number;turn:number;tint:string;apple?:boolean;alder?:boolean};
type View=ReturnType<typeof cityView>;
export function windbreaks(root:T.Group,mat:T.Material,trees:Tree[],view?:View,light?:Lighting){
  const tall=instancedTrees(root,mat,trees.filter(t=>!t.apple && !t.alder),"tall",view);
  const rows=instancedTrees(root,mat,trees.filter(t=>t.apple),"apple",view);
  const alders=instancedTrees(root,mat,trees.filter(t=>t.alder),"alder",view);
  function draw(){
    const depth=light?.hazeDepth;
    tall?.(depth);rows?.(depth);alders?.(depth);
  }
  return ()=>{if(view && !view.waitForCamera(draw))draw();};
}

function instancedTrees(root:T.Group,mat:T.Material,trees:Tree[],kind:"tall"|"apple"|"alder",view?:View){
  if(!trees.length)return;
  const brush=sprays(kind==="alder" ? new T.Color("#bfb8a9"):undefined);
  if(kind==="alder")pastureAlder(brush);
  else if(kind==="apple"){
    // Low, spreading crowns on a short trunk with five scaffold branches.
    brush.limb(0,0,-.03,.375,.084,.053,7);
    brush.limb(.098,-.051,.37,.71,.053,.015,6);
    for(let i=0;i<5;i++){
      const a=i*2.4,k=Math.sin(a),j=-Math.cos(a),base=.17+.041*(i%3);
      brush.limb(.49*k,.49*j,base,base+.34,.055,.021,5);
      brush.limb(.66*k,.66*j,base+.225,base+.266,.031,.009,4,.325*k,.325*j);
      brush.card(1,.53*k,base+.126,.53*j,1.18,.505,a,i%2 ? "#dfddbe":"#fff4d3",-.24);
      brush.card(1,.36*k,base+.197,.36*j,1.22,.421,a+.92,"#fff6d1",-.37);
      brush.card(9,.67*k,base+.107,.67*j,.67,.253,a-.29,"#fff4e5",.22);
      brush.card(8,.77*k,base+.238,.77*j,.55,.211,a+.67,"#e2ebca",-.12);
    }
    brush.tuft(0,0,.502,0,1.56,.489,.66,"#ffffda");
  }else{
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
  // One draw per tree form. Each cell has a conservative
  // box around all its branches, so even the tops of the trees count.
  const span=kind==="tall" ? 180:32,cells=new Map<string,Tree[]>();
  for(const tree of trees){
    const key=Math.floor(tree.x/span)+","+Math.floor(tree.z/span);
    let cell=cells.get(key);
    if(!cell)cells.set(key,cell=[]);
    cell.push(tree);
  }
  const geometry=brush.finish(),grove=new T.InstancedMesh(geometry,mat,trees.length);
  geometry.computeBoundingBox();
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
      if(kind==="alder")paint.multiplyScalar(.62).addScalar(.32);
      grove.setColorAt(cursor++,paint);
    }
    return {start,bounds,count:cell.length,
      transforms:grove.instanceMatrix.array.slice(start*16,cursor*16),
      colors:grove.instanceColor!.array.slice(start*3,cursor*3)};
  });
  // Three must retain the full bounds after the first camera narrows the batch.
  grove.computeBoundingSphere();
  grove.name=kind==="apple" ? "South Inlet / apple rows":
    kind==="alder" ? "Orchard Farm / red alders":"Canal trees and windbreaks";
  grove.receiveShadow=true;
  root.add(grove);
  if(!view)return;
  const transforms=grove.instanceMatrix,colors=grove.instanceColor!;
  transforms.setUsage(T.DynamicDrawUsage);
  colors.setUsage(T.DynamicDrawUsage);
  return (depth?:number)=>{
    let count=0,first=Infinity,end=0;
    for(const packet of packets){
      if(!view.intersects(packet.bounds,depth)){
        packet.start=-1;
        continue;
      }
      if(packet.start!==count){
        transforms.array.set(packet.transforms,16*count);
        colors.array.set(packet.colors,3*count);
        packet.start=count;
        first=Math.min(first,count);
        end=count+packet.count;
      }
      count+=packet.count;
    }
    grove.count=count;
    if(end){
      // A skipped render can leave the previous edits waiting for upload.
      const pending=transforms.updateRanges[0];
      if(pending){
        first=Math.min(first,pending.start/16);
        end=Math.max(end,(pending.start+pending.count)/16);
      }
      for(const attribute of [transforms,colors]){
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(first*attribute.itemSize,(end-first)*attribute.itemSize);
        attribute.needsUpdate=true;
      }
    }
  };
}
