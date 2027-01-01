import * as T from "three";
import {buildCanvasMap} from "../../aircraft/geometry";
import {cameraGroups} from "../partition";
import {seeded} from "../plan";
import type {cityView} from "../visibility";
import type {Lighting} from "../lighting";
import {lightField} from "./fieldLighting";
import {lamps,lavenderRows,plantGap,plotPoint} from "./lavenderLayout";

// A flower spike is a succession of paired whorls, paler at the tip.
// Paint the low, woody dome separately from the new year's long stems.
function* blossoms(c:CanvasRenderingContext2D){
  const random=seeded(803769);
  function dab(x:number,y:number,w:number,h:number,a:number,color:string){
    c.fillStyle=color;
    c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill();
  }
  for(let tile=0;tile<8;tile++){
    c.save();
    c.translate(256*(tile%4),tile<4 ? 0:256);
    c.beginPath();c.rect(4,4,248,248);c.clip();
    const close=tile>=4;
    if(!close){
      dab(128,201,83,43,0,"#344126");
      dab(128,170,89,51,0,"#515c32");
      for(let k=0;k<2100;k++){
        const yaw=random()*Math.PI,r=Math.sqrt(random());
        const x=128+94*r*Math.cos(yaw),y=214-114*r*Math.sin(yaw)+random()*16;
        const color=y>189 ? ["#454b31","#637043","#555734"]:["#6e7e41","#879653","#a5b171","#7c8f62"];
        dab(x,y,1.1+random(),3+5*random(),1.31-yaw+.38*random(),color[k%color.length]);
      }
    }
    const shades=tile===1 || tile===6 ? ["#523275","#8653c1","#b580e0","#d8b2ff"]:
      tile===3 ? ["#464275","#7368bd","#9f92ee","#c6bcff"]:
        ["#442668","#713aa7","#a36bda","#c49cff"];
    for(let k=0;k<(close ? 22:173);k++){
      const s=2*random()-1,x=128+(close ? 103:111)*s;
      const y=21+Math.pow(Math.abs(s),1.64)*59+random()*51;
      const a=Math.atan(.45*s+.14*random()-.07);
      const u=Math.sin(a),v=Math.cos(a),length=(close ? 36:22)*(1+.53*random());
      const foot=x-u*(228-y)/v;
      c.beginPath();c.moveTo(foot,232);c.lineTo(x-u*length,y+v*length);
      c.strokeStyle=k%3 ? "#7a9153":"#abb579";c.lineWidth=close ? 2.45:1.18;c.stroke();
      for(let i=0;i<4;i++){
        const d=lerp(length+16,215-y,random());
        dab(x-u*d,y+v*d,close ? 2.2:1.2,close ? 12:7,a+(i%2 ? .4:-.4),i%3 ? "#96a969":"#657d4b");
      }
      const size=close ? 4.6:2.34;
      dab(x-u*length*.6,y+v*length*.6,size,.57*length,a,shades[0]);
      for(let h=0;h<=6;h++)for(const sign of [-1,1]){
        const t=length*(h+.7*random())/6;
        const rad=size*(.64+.21*random()+.27*Math.sin(.43*h));
        dab(x-u*t+sign*rad*.72,y+v*t,rad,rad*1.55,a+sign*.36,
          shades[h===0 && k%2 ? 3:random()>.43 ? 2:1]);
      }
      if(k%36===0)yield;
    }
    c.restore();
  }
}
const lerp=T.MathUtils.lerp;
type View=ReturnType<typeof cityView>;

export function* lavender(parent:T.Group,light:Lighting,wind:{value:T.Vector2},view?:View){
  const random=seeded(61234),map=yield* buildCanvasMap(1024,512,blossoms);
  map.anisotropy=4;
  const mat=new T.MeshLambertMaterial({map,alphaTest:.36,vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>"lavender-wind";
  mat.onBeforeCompile=s=>{
    s.uniforms.flowerTime=light.front.clock;
    s.uniforms.flowerWind=wind;
    s.uniforms.night=light.lamps;
    s.vertexShader="uniform float flowerTime;uniform vec2 flowerWind;attribute float glow;varying float spill;\n"+
      s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        spill=glow;
        if(fract(uv.y*2.)>.5){
          float phase=dot(position.xz,vec2(.69,.5))-flowerTime*2.14;
          transformed.xz+=flowerWind/max(3.,length(flowerWind))*(.044+.032*sin(phase)+.013*sin(2.1*phase));
        }`);
    s.fragmentShader="uniform float night;varying float spill;\n"+lightField(s.fragmentShader)
      .replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal*=faceDirection;")
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance+=night*spill*diffuseColor.rgb*vec3(1.,.58,.31);`);
  };
  const pos:number[]=[],normals:number[]=[],uv:number[]=[],tint:number[]=[],glow:number[]=[],indices:number[]=[];
  const cells:{box:T.Box3;mask:number;indices:Uint16Array;near:Uint16Array;far:Uint16Array}[]=[];
  const point=new T.Vector3(),color=new T.Color();
  function tuft(x:number,y:number,z:number,w:number,h:number,a:number,slope:number,tile:number,spill:number){
    const c=Math.cos(a),s=Math.sin(a),base=pos.length/3;
    for(let k=0;k<4;k++){
      const top=k>>1,side=k%2,shift=(side-.5)*w,out=top*slope;
      pos.push(x+c*shift-s*out,y+h*top,z+s*shift+c*out);
      uv.push((tile%4+.012+.976*side)/4,(1-(tile>>2)+.012+.976*top)/2);
      // The lower foliage sits in deep shade beneath the flower heads.
      const value=top ? 1.073:.253;
      tint.push(color.r*value,color.g*value,color.b*value);
      normals.push(.27*c*(side-.5),1,.27*s*(side-.5));
      glow.push(spill);
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  for(const {u,v,count,across} of lavenderRows){
    const rowTone=random(),group=across ? 0:Math.PI/2;
    for(let i=0;i<count;i+=9){
      const run=indices.length,start=pos.length/3,plants=[];
      for(let k=i;k<Math.min(i+9,count);k++){
        const step=k*plantGap,du=u-(across ? step:0),dv=v+(across ? 0:step);
        // Retain the old trees at the far edge as a break between beds.
        if(du< -51 && du> -60 && dv>46)continue;
        const {x,y,z}=plotPoint(du+.12*random()-.06,dv+.11*random()-.055);
        const h=.85+.13*rowTone+.18*random(),r=1.29+.22*random(),tile=Math.floor(random()*4);
        let spill=0;
        for(const l of lamps){
          const d=(l.x-x)**2+(l.z-z)**2;
          if(d<14)spill+=1.91*(1-T.MathUtils.smoothstep(d,2,14))/(d+.48);
        }
        const gain=.71+.19*rowTone+.23*random();
        const a=group+.3+.87*random(),level=y-.067;
        color.setScalar(gain);
        tuft(x,level,z,r,h,a,.065,tile,spill);
        tuft(x,level,z,r*.97,h*.959,a+1.51,-.116,(tile+1)%4,spill);
        plants.push({x,z,y:level,h,a,spill,gain});
      }
      if(!plants.length)continue;
      const cut=indices.length;
      for(const {x,y,z,h,a,spill,gain} of plants){
        color.setScalar(gain);
        for(let k=0;k<4;k++){
          const yaw=a+k*Math.PI*.5+.42*random();
          // Start the outer stems inside the crown at soil level. The
          // tips lean out, but no cut ends hang above the mulch.
          tuft(x-.183*Math.sin(yaw),y,z+.183*Math.cos(yaw),.46+.23*random(),
            h*(.94+.19*random()),yaw,.23+random()*.17,4+Math.floor(random()*4),spill);
        }
      }
      const box=new T.Box3();
      for(let j=start*3;j<pos.length;j+=3)box.expandByPoint(point.fromArray(pos,j));
      const near=new Uint16Array(indices.slice(run));
      cells.push({box:box.expandByScalar(.1),mask:1,indices:near,near,far:near.subarray(0,cut-run)});
    }
    yield;
  }
  const g=new T.BufferGeometry().setIndex(indices);
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setAttribute("color",new T.Float32BufferAttribute(tint,3));
  g.setAttribute("glow",new T.Float32BufferAttribute(glow,1));
  const mesh=new T.Mesh(g,mat);
  mesh.name="Lavender Hill / flowering rows";
  parent.add(mesh);
  if(!view)return;
  const trim=cameraGroups(mesh,cells),bounds=new T.Box3();
  for(const cell of cells)bounds.union(cell.box);
  const mask=(box:T.Box3)=>view.boxMask(box,440);
  const select=(i:number,passes:number)=>{
    const cell=cells[i];
    return view.detailDistance(cell.box,passes)<(cell.indices===cell.near ? 20:17) ? cell.near:cell.far;
  };
  return ()=>mask(bounds) ? trim(mask,select):trim();
}
