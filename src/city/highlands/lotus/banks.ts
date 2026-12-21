import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {ink,brass,slate,type House} from "../houseKit";
import {lotus} from "../waterGarden";
import {leaf,type Builder} from "../interiors/decor";
import {arch,pond,spill} from "./plan";

const basalt=["#48454c","#5e666c","#81786a","#434d52","#696352"];
const greens=["#34684c","#587b36","#9caf54","#749249"];

function bamboo(b:Builder,u:number,z:number,seed:number){
  const rand=seeded(seed);
  for(let j=0;j<7;j++){
    const x=u+rand()*.862-.434,v=z+rand()*.42-.216;
    const top=1.92+rand()*1.973;
    const step=(top-.311)/6;
    b.add(new T.CylinderGeometry(.025,.048,top,6),greens[j%4],[x,top/2,v]);
    for(let i=1;i<=6;i++){
      const y=.303+i*step;
      b.add(new T.CylinderGeometry(.05,.046,.038,7),"#99a652",[x,y,v]);
      if(i<3)continue;
      const side=i%2===0 ? 1:-1;
      b.span("#4c7648",[x,y,v],[x+.323*side,y+.237,v+.047],.024);
      for(let n=0;n<7;n++)leaf(b,[x+.287*side,y+.202,v+.043],n*2.39,.269+rand()*.247,
        rand()*.38-.256,.04+rand()*.06,greens[(i+n)%4]);
    }
  }
}

export function banks(h:House){
  const b=model(),rand=seeded(5904);
  const {left,right,near,far,surface}=pond;
  const mid=(left+right)/2,width=right-left,d=far-near;
  const rock=(u:number,y:number,v:number,r:number,dy:number)=>{
    b.add(new T.DodecahedronGeometry(r).scale(.914,dy,1).rotateY(rand()*6),
      basalt[Math.floor(rand()*basalt.length)],[u,y,v]);
  };
  b.box(slate,[mid,.099,near+d/2],width,.198,d);
  const bank=.78;
  for(const s of [-1,1]){
    const v=s>0 ? far:near;
    const rail=arch.z+arch.half*s;
    h.solid(mid,(rail+v)/2,width+.36,Math.abs(rail-v)+.183,.609);
    b.box(ink,[mid,.166,v],width,.312,.125);
    b.box(slate,[mid,.135,v],width+.17,.198,.156);
    const edge=s>0 ? right:left;
    b.box(slate,[edge,.161,near+d*.5],.149,.26,d);
    b.box(ink,[edge,.27,near+d*.5],.167,.046,d);
    for(let j=0;j<28;j++){
      const u=left+j*width/27;
      rock(u,.222,v,.255+rand()*.153,.463+rand()*.245);
      if(j%3===0) {
        for(let k=0;k<14;k++){
          const a=k*2.42;
          leaf(b,[u,.312,v+s*.115],a,.142+rand()*.359,.183+rand()*.62,.059,greens[k%4]);
        }
      }
    }
    for(let j=0;j<=18;j++){
      const z=near+j*d/18;
      rock(edge,.191,z,.219+rand()*.109,.61);
    }
    for(let j=0;j<3;j++){
      lotus(b,mid+s*(1.92+1.21*j/2),near+bank+.165*Math.sin(j*2.64),s+j,surface);
    }
    lotus(b,mid+s*3.68,far-.688,s,surface);
    bamboo(b,mid+s*3.46,far+.02,s+281);
    bamboo(b,mid+s*2.54,far+.142,s+571);
  }
  // A stacked basalt headwall and spillway above a deep reflecting basin.
  for(let j=0;j<7;j++){
    const l=4.136-j*.164;
    for(let i=-1;i<=1;i++){
      b.box(basalt[(4+i+j)%5],[spill.x+i*l/3,.39+j*.297,spill.z+.194],l/3-.036,.275,.843-j*.037);
    }
    for(const s of [-1,1]){
      const u=spill.x+s*(2.446-j*.142);
      rock(u,.232+j*.305,spill.z-.217,.56-j*.032,.766);
      rock(u+s*.36,.216+j*.22,spill.z-.384,.401,.71);
      for(let i=0;i<13;i++)leaf(b,[u+s*.214,.347+j*.299,spill.z-.425],i*2.4,.288+rand()*.256,
        rand()*.311,.082,greens[i%3]);
    }
  }
  b.box(ink,[spill.x,spill.y-.058,spill.z+.14],spill.width+.442,.128,.892);
  b.box(brass,[spill.x,spill.y-.036,spill.z-.319],spill.width+.127,.082,.114);
  h.glow.box("#ffe49c",[spill.x,spill.y-.092,spill.z-.373],spill.width-.009,.019,.043);
  for(let i=-1;i<=1;i++){
    const x=spill.x+i*.929;
    h.glow.box("#94fce2",[x,.292,spill.end+.23],.766,.041,.048);
  }
  h.decor(b,"Lotus garden / bamboo, water lilies & basalt");
}
