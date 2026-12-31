import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {curbHeight} from "../paving";
import {harbor,pier,pierWalk,seeded,type Point} from "../plan";
import type {City} from "../scenery";
import {concreteFinish} from "../weather/concrete";
import {model} from "./model";

const {start,end,curb,depth}=pierWalk;
const inside=curb-depth,run=inside-harbor;
const left=pier.x-pier.width/2,right=pier.x+pier.width/2;
const top=.08;
export const quayHeight=(z:number)=>top-(top-curbHeight)*(z-harbor)/run;

// Six metres of running bond with a band of glazed wave tiles by the
// through path. Mipmapping averages the narrow joints in the driver view.
function pavingMap(){
  const rng=seeded(71127);
  const map=canvasMap(768,512,c=>{
    c.fillStyle="#716458";
    c.fillRect(0,0,768,512);
    const stone=["#c3b7a3","#d8c9b2","#cbbba6","#cabcaa","#d4c4ae"];
    for(let j=0;j<12;j++){
      const y=j*42;
      for(let i=0;i<12;i++){
        const x=i*64-32*(j%2);
        const paint=stone[Math.floor(stone.length*rng())];
        const block=(u:number)=>{
          c.fillStyle=paint;
          c.fillRect(u+1,y+1,62,40);
          c.fillStyle="#fff6dd77";
          c.fillRect(u+1,y+1,62,1.4);
          c.fillRect(u+1,y+1,1,40);
        };
        block(x);
        if(x<0)block(x+768);
      }
    }
    for(const y of [0,420]){
      c.fillStyle="#443e37";
      c.fillRect(0,y,768,8);
      c.fillStyle="#bc8b51";
      c.fillRect(0,y+2,768,4);
    }
    c.fillStyle="#22525a";
    c.fillRect(0,428,768,42);
    for(const [dy,paint] of [[0,"#e5d8b5"],[9,"#699a96"]] as const){
      c.beginPath();
      for(let i=0;i<=768;i++)c.lineTo(i,444+dy+10*Math.sin(Math.PI*i/48));
      c.strokeStyle=paint;
      c.lineWidth=5;
      c.stroke();
    }
    for(let i=0;i<32;i++){
      c.fillStyle="#5c514c";
      c.fillRect(i*24,428,1.5,84);
      c.fillStyle=i%3 ? "#95735a":"#ae8c68";
      c.fillRect(i*24+1,472,22,38);
    }
  });
  map.wrapS=T.RepeatWrapping;
  return map;
}

// Contact shade needs finer detail than the 2 m city sun mask. Store only
// this strip, in one byte per texel, and let moving headlamps light it.
function contacts(posts:number[],seats:Point[]){
  const width=4096,height=32,values=new Uint8Array(width*height);
  const sx=width/(end-start),sz=height/run;
  function shadow(x:number,z:number,dx:number,dz:number,power:number,blur:number){
    const u=(x-start)*sx-.5,v=(z-harbor)*sz-.5;
    const w=(dx+blur)*sx,h=(dz+blur)*sz;
    for(let j=Math.max(0,Math.ceil(v-h));j<=Math.min(height-1,v+h);j++){
      for(let i=Math.max(0,Math.ceil(u-w));i<=Math.min(width-1,u+w);i++){
        const d=Math.hypot(Math.max(0,Math.abs(i-u)/sx-dx),Math.max(0,Math.abs(j-v)/sz-dz));
        const k=j*width+i;
        values[k]=Math.max(values[k],Math.round(power*(1-T.MathUtils.smoothstep(d,0,blur))));
      }
    }
  }
  for(const x of posts)shadow(x,harbor+1.54,.23,.23,175,.32);
  for(const {x,z} of seats){
    shadow(x,z,1,.23,88,.49);
    for(const d of [-1,1])shadow(x+d*.826,z,.094,.29,215,.26);
  }
  for(const [a,b] of [[start,left],[right,end]])shadow((a+b)*.5,harbor+.31,(b-a)*.5,.21,144,.35);
  const texture=new T.DataTexture(values,width,height,T.RedFormat);
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=texture.needsUpdate=true;
  return texture;
}

export function quayStone(city:City,posts:number[],seats:Point[]){
  const m=model();
  // The boxes meet at their grade breaks. The same rise and run define
  // the collision survey and the actual upper faces, without overlays.
  function slab(a:number,b:number,y:number){
    const c=(a+b)/2,rise=y-curbHeight,angle=Math.atan2(rise,run);
    const mid=(inside+harbor)/2,h=(y+curbHeight)/2;
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);
    m.addOwned(new T.BoxGeometry(b-a,.32,Math.hypot(run,rise)),y===pier.deck ? "#ffe7cf":"#ffffff",
      [c,h-.16*Math.cos(angle),mid-.16*Math.sin(angle)],q);
    city.pavingTops.add(c,mid,b-a,run,h,0,-rise/run);
  }
  slab(start,left,top);
  slab(left,right,pier.deck);
  slab(right,end,top);
  const surface=m.finish(),p=surface.attributes.position;
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-pier.x)/(run*1.5),(inside-p.getZ(i))/run);
  surface.setAttribute("uv",uv);
  const material=new T.MeshStandardMaterial({map:pavingMap(),vertexColors:true,roughness:.91});
  const contact=contacts(posts,seats);
  city.shade.receive(material,1,true);
  concreteFinish(material,city.front,pier.deck+.01);
  const finish=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"harbor-drive-paving";
  material.onBeforeCompile=(s,r)=>{
    finish.call(material,s,r);
    s.uniforms.contact={value:contact};
    s.fragmentShader="uniform sampler2D contact;\n"+s.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      vec2 strip=vec2((site.x-(${start}))/${end-start},1.-vMapUv.y);
      diffuseColor.rgb*=1.-texture2D(contact,strip).r;
    `);
  };
  material.addEventListener("dispose",()=>contact.dispose());
  const paving=new T.Mesh(surface,material);
  paving.name="Harbor Drive / stone walk";
  paving.receiveShadow=true;
  city.world.add(paving);
}
