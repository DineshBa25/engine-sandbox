import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {meadowGrass,wheat} from "./fieldPlants";
import {orchardLeaves} from "./orchardLeaves";
import {seeded} from "../plan";
import type {cityView} from "../visibility";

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

export function sprays(){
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
    for(let j=0;j<count;j++)card(tile,x,y,z,w,h,angle+j*Math.PI/count,color,w*(tile<4 ? .18:.045)*(j%2 ? -1:1));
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
        const radius=top ? tip:r,tone=bark*(top ? 1:.67);
        vertices.push((top ? x:x0)+radius*c,top ? end:start,(top ? z:z0)+radius*s);
        normals.push(c,slope,s);
        uv.push(.76+.23*i/sides,top ? .24:.01);
        tints.push(.29*tone,.174*tone,.114*tone);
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
        tints.push(.224*tone,.119*tone,.058*tone);
        uv.push(.76+.229*i/sides,end ? .243:.008);
      }
      normal.addScaledVector(axis,(r-tip)/length).normalize();
      for(let j=0;j<2;j++)normals.push(normal.x,normal.y,normal.z);
      const k=start+i*2;
      if(i<sides)indices.push(k,k+1,k+2,k+2,k+1,k+3);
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
  return {card,tuft,limb,bough,finish,get indexCount(){return indices.length;}};
}

export type Tree={x:number;z:number;y:number;r:number;h:number;turn:number;tint:string;apple?:boolean};
type View=ReturnType<typeof cityView>;
export function windbreaks(root:T.Group,mat:T.Material,trees:Tree[],view?:View){
  const tall=instancedTrees(root,mat,trees.filter(t=>!t.apple),false,view);
  const rows=instancedTrees(root,mat,trees.filter(t=>t.apple),true,view);
  function draw(){tall?.();rows?.();}
  return ()=>{if(view && !view.waitForCamera(draw))draw();};
}

function instancedTrees(root:T.Group,mat:T.Material,trees:Tree[],fruit:boolean,view?:View){
  if(!trees.length)return;
  const brush=sprays();
  if(fruit){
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
  // Keep two draws across the entire valley. Each cell has a conservative
  // box around all its branches, so even the tops of the trees count.
  const span=fruit ? 32:180,cells=new Map<string,Tree[]>();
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
      grove.setColorAt(cursor++,paint.set(tint));
    }
    return {start,bounds,count:cell.length,
      transforms:grove.instanceMatrix.array.slice(start*16,cursor*16),
      colors:grove.instanceColor!.array.slice(start*3,cursor*3)};
  });
  // Three must retain the full bounds after the first camera narrows the batch.
  grove.computeBoundingSphere();
  grove.name=fruit ? "South Inlet / apple rows":"Canal trees and windbreaks";
  grove.receiveShadow=true;
  root.add(grove);
  if(!view)return;
  const transforms=grove.instanceMatrix,colors=grove.instanceColor!;
  transforms.setUsage(T.DynamicDrawUsage);
  colors.setUsage(T.DynamicDrawUsage);
  return ()=>{
    let count=0,first=Infinity,end=0;
    for(const packet of packets){
      if(!view.intersects(packet.bounds)){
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
