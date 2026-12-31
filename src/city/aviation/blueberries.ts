import type {Lighting} from "../lighting";
import {berrySign,faceLight,paintBerrySign} from "./berryStop";
import * as T from "three";
import {fruitSprays} from "./berrySprays";
import {buildCanvasMap} from "../../aircraft/geometry";
import {seeded,type obstacles} from "../plan";
import {cameraPartition} from "../partition";
import type {cityView} from "../visibility";
import {berryPlot,fieldRise,orchardLane} from "./farmGround";

// Leave an opening halfway up the row for pickers crossing the slope.
const {start,end,first,last,spacing,across,rows,plants}=berryPlot;
const opening=26,skip=4;
const cross=start+spacing*(opening+(skip-1)*.5);

export function* blueberryPlants(){
  const random=seeded(406677);
  for(let j=0;j<rows;j++){
    for(let i=0;i<plants;i++){
      if(i>=opening && i<opening+skip)continue;
      const x=start+spacing*i+.09*random(),z=orchardLane(x)-first-across*j+.14*(random()-.5);
      const radius=.68+.25*random(),h=1.15+.47*random(),theta=random()*Math.PI;
      const tone=.61+random()*.33;
      const widths=Array.from({length:3},()=>radius*(.8+random()*.26));
      yield {x,z,h,radius,theta,tone,widths};
    }
  }
}

export function* rowPosts(){
  const x=start-1;
  for(let j=0;j<rows;j++){
    const z=orchardLane(x)-first-across*j;
    yield {x,z,y:fieldRise(x,z)-.09,n:j};
  }
}

// A strip below the foliage carries all eighteen numbers and the sawn timber.
const sheetHeight=896;
function rowLabels(c:CanvasRenderingContext2D){
  const rand=seeded(16697);
  c.fillStyle="#a07951";
  c.fillRect(0,512,1024,128);
  for(let i=0;i<1700;i++){
    c.fillStyle=rand()<.5 ? "#efd39c44":"#4d342a44";
    c.fillRect(rand()*1024,512+rand()*128,.5+rand(),3+rand()*36);
  }
  c.textAlign="center";
  c.textBaseline="middle";
  for(let n=0;n<rows;n++){
    const left=8+n*56;
    c.fillStyle="#172c45";c.fillRect(left,521,56,56);
    c.strokeStyle="#eed6a0";c.lineWidth=1.3;c.strokeRect(left+4,525,48,48);
    c.fillStyle="#fffae3";
    c.font="bold 33px sans-serif";
    c.fillText(String(n+1).padStart(2,"0"),left+28,551,44);
    for(const side of [6,50])c.fillRect(left+26,520+side,3,3);
  }
}

function* blueberryCanes(c:CanvasRenderingContext2D){
  const rand=seeded(661174);
  const branch=(x:number,y:number,u:number,v:number,width:number,color:string)=>{
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x*.57+u*.43,y*.31+v*.69,u,v);c.stroke();
  };
  function leaf(x:number,y:number,a:number,color:string){
    c.save();c.translate(x,y);c.rotate(a);
    const s=.57+.56*rand();
    c.scale(s,s);
    c.fillStyle=color;
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(7,-8,18,-8,26,0);c.bezierCurveTo(17,7,9,8,0,0);c.fill();
    c.fillStyle="#fffeb733";
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(7,-8,18,-8,26,0);c.fill();
    c.restore();
  }
  function bunch(x:number,y:number){
    branch(x,y,x+4,y+16,1.3,"#9e9b50");
    for(let k=0;k<7;k++){
      const u=x+Math.sin(k*2.4)*6,v=y+6+k*2.8,r=2.8+rand()*2.4;
      c.fillStyle=rand()<.16 ? "#ab7386":"#304269";
      c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fill();
      c.fillStyle="#9facde";
      c.beginPath();c.ellipse(u-r*.17,v-r*.33,r*.77,r*.56,-.14,0,6.29);c.fill();
      c.fillStyle="#192953";
      c.beginPath();c.arc(u+.28*r,v+.22*r,r*.33,0,6.29);c.fill();
    }
  }
  for(let tile=0;tile<2;tile++){
    c.save();c.translate(tile*512,0);
    c.beginPath();c.rect(4,4,504,504);c.clip();
    const tips=[];
    for(let i=0;i<12;i++){
      const d=(i-5.5)/5.5,x=256+26*d;
      const u=x+158*d+rand()*28-14,v=74+171*d*d+rand()*69;
      branch(x,510,u,v,5.7,"#69452d");
      branch(x-2,510,u-2,v,1.5,"#a5915c");
      for(let j=0;j<7;j++){
        const t=(j+4)*.1;
        const bx=x+(u-x)*t*(.86+.14*t),by=510+(v-510)*t*(1.38-.38*t);
        const tx=T.MathUtils.clamp(bx+(j%2?1:-1)*(26+38*rand()),39,473),ty=by-13-42*rand();
        branch(bx,by,tx,ty,2.9,"#82613c");
        tips.push({x:tx,y:ty,lit:rand()*.6-.0012*ty});
      }
      tips.push({x:u,y:v,lit:.49});
    }
    const colors=["#234722","#305728","#45682d","#3e7537","#587f37","#839942","#acc15b"];
    for(const {x,y,lit} of tips){
      const base=rand()*6.28;
      for(let j=0;j<16;j++){
        const a=base+2.4*j,r=rand()*21;
        leaf(x+Math.cos(a)*r,y+Math.sin(a)*r,a+.87*rand(),
          colors[T.MathUtils.clamp(Math.floor(2+lit*4+rand()*2.8-.74*Math.sin(a)),0,6)]);
      }
      if(rand()<.48)bunch(x,y);
    }
    c.restore();
    yield;
  }
  rowLabels(c);
  paintBerrySign(c);
}

export function* berryField(parent:T.Group,solids:ReturnType<typeof obstacles>,light:Lighting,view?:ReturnType<typeof cityView>){
  const map=yield* buildCanvasMap(1024,sheetHeight,blueberryCanes);
  map.anisotropy=2;
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.44,vertexColors:true});
  // The undersides of outward sprays still face the sky.
  mat.onBeforeCompile=shader=>{
    shader.uniforms.berryNight=light.lamps;
    shader.fragmentShader="uniform float berryNight;\n"+shader.fragmentShader
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+faceLight(sheetHeight))
      .replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal*=faceDirection;");
  };
  const positions:number[]=[],normals:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[];
  const shoots:T.Matrix4[]=[];
  for(const {x,z,h,radius,theta,tone,widths} of blueberryPlants()){
    if(view)shoots.push(new T.Matrix4().makeRotationY(theta*2)
      .scale(new T.Vector3(radius,h,radius)).setPosition(x,fieldRise(x,z)-.09,z));
    for(let k=0;k<3;k++){
      const a=theta+k*Math.PI*2/3,c=Math.cos(a),s=Math.sin(a);
      const page=k===1 ? 1:0,width=widths[k];
      const p=positions.length/3;
      for(const top of [0,1])for(const side of [-1,1]){
        const lean=top*width*(.26+.065*side);
        const u=x+width*c*side-lean*s,v=z+width*s*side+lean*c;
        positions.push(u,fieldRise(u,v)-.146+h*top*(.95+width*.13),v);
        normals.push(.32*side*c-.43*s,.82,.32*side*s+.43*c);
        uv.push((page+.5+.493*side)/2,1-(508-504*top)/sheetHeight);
        const light=tone*(top ? 1.19:.36);
        colors.push(.77*light,light,1.22*light);
      }
      indices.push(p,p+2,p+1,p+1,p+2,p+3);
    }
  }
  for(const {x,y,z,n} of rowPosts()){
    const a=.075;
    solids.add(x,z,2*a,2*a,y+1.04,y-.09);
    const wood=8+(n%12)*80;
    function face(angle:number,base:number,top:number,numbered=false){
      const dx=Math.cos(angle),dz=Math.sin(angle);
      const corner=positions.length/3;
      for(const upper of [0,1])for(const side of [-1,1]){
        positions.push(x+a*(dx+dz*side),y+(upper ? top:base),z+a*(dz-dx*side));
        normals.push(dx,0,dz);
        const u=numbered ? 36+n*56+26*side:wood+26+25*side;
        const v=numbered ? 575-upper*52:634-upper*49;
        uv.push(u/1024,1-v/sheetHeight);
        const tint=numbered ? 1.03:upper ? .88:.7;
        colors.push(tint,tint,tint);
      }
      indices.push(corner,corner+1,corner+2,corner+2,corner+1,corner+3);
    }
    face(0,-.12,1.04);
    face(Math.PI/2,-.12,1.04);
    face(-Math.PI/2,-.12,1.04);
    face(Math.PI,-.12,.846);
    face(Math.PI,.846,.996,true);
    face(Math.PI,.996,1.04);
    const corner=positions.length/3;
    for(const dz of [-1,1])for(const dx of [-1,1]){
      positions.push(x+dx*a,y+1.04,z+dz*a);
      normals.push(0,1,0);
      uv.push((wood+6+6*dx)/1024,1-(608+5*dz)/sheetHeight);
      colors.push(.86,.82,.76);
    }
    indices.push(corner,corner+2,corner+1,corner+1,corner+2,corner+3);
  }
  berrySign({positions,normals,uv,colors,indices},solids,sheetHeight);
  const geometry=new T.BufferGeometry().setIndex(indices);
  for(const [name,data,n] of [["position",positions,3],["normal",normals,3],["color",colors,3],["uv",uv,2]] as const)
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,n));
  const field=new T.Mesh(geometry,mat);
  field.name="Hay Ridge / northern highbush blueberries";
  field.receiveShadow=true;
  parent.add(field);
  if(!view)return;
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox!;
  const display=cameraPartition(field,p=>Math.floor(p.x/8)+128*Math.floor(p.z/7));
  const inView=(b:T.Box3)=>view.boxMask(b,135);
  const detail=fruitSprays(parent,view,shoots);
  return ()=>{
    display(inView(bounds) ? inView:undefined);
    detail(view.intersects(bounds,6));
  };
}

export const berrySoil=`
 if(fieldMetres.x>${start-6} && fieldMetres.x<${(end+6).toFixed(4)} && lateral < -6. && lateral > -76.){
   float ends=max(${start}-fieldMetres.x,fieldMetres.x-${end.toFixed(4)});
   float across=max(lateral+${first},-lateral-${last.toFixed(4)});
   float area=1.-smoothstep(2.2,5.6,max(ends,across)+gravel.x+.27*chips.g);
   float border=max(max(ends,across),${(spacing*(skip+.5)*.5).toFixed(3)}-abs(fieldMetres.x-${cross.toFixed(4)}));
   float phase=(lateral+${first})/${across};
   float line=abs(fract(phase+.5)-.5)*${across};
   float pixel=footprint.y+.28*footprint.x;
   float furrow=1.-smoothstep(.21,.63,max(line,border)+.16*gravel.r+.12*chips.b);
   float ground=1.-smoothstep(.15,1.36,pixel);
   float row=(1.-smoothstep(1.15,1.86,pixel))*(1.-smoothstep(.12,1.02,max(line,border)));
   vec3 grass=mix(vec3(.077,.127,.034),vec3(.216,.257,.065),.5+.76*gravel.r);
   float blades=1.-smoothstep(.22,.64,pixel);
   float tramline=abs(line-.83+.08*gravel.g+.05*flecks.g);
   float rut=(1.-smoothstep(.06,.22,tramline))*(1.-smoothstep(0.,1.1,border));
   float cut=sin(phase*3.14159)*.13;
   grass*=max(.34,1.+.57*chips.r+.87*flecks.b+blades*(cut-.24*rut));
   vec3 mulch=vec3(.189,.091,.029)*max(.35,1.+.71*gravel.b+.99*chips.g+1.13*flecks.r);
   vec3 bush=mix(vec3(.086,.149,.037),mulch,ground);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(grass,bush,mix(row,furrow,ground)),area);
 }
`;
