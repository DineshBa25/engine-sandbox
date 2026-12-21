import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {leaf,turn,ring,type Builder} from "../interiors/decor";
import {type House} from "../houseKit";
import {bronze,iron,first,bay,count,centre,type V} from "./plan";
import {lanterns} from "./lighting";
import {placards} from "./placards";

const green=["#628d48","#2f7042","#376032","#639248","#91b952"];
const flowers=["#ffdedd","#df639c","#fff6dc","#a558cf","#ffaf49","#fffaf3"];
const stem="#496a3a";

// Point the two broad petals and three fine sepals out towards the aisle.
function moth(b:Builder,o:V,dir:number,size:number,color:string){
  const at=(x:number,y:number,z:number):V=>[o[0]+dir*x*size,o[1]+y*size,o[2]+z*size];
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,wide=i===1 || i===4;
    const r=wide ? .554:.392,c=Math.cos(a),s=Math.sin(a);
    const mid=at(.096,.6*c,.6*s);
    for(let j=0;j<7;j++){
      const edge=(k:number):V=>{
        const x=k*2*Math.PI/7;
        const length=.55+.561*Math.cos(x),w=r*Math.sin(x);
        return at(.312+.157*Math.sin(x)**2,c*length-s*w,s*length+c*w);
      };
      b.faces(color,[mid,edge(j),edge(j+1)]);
    }
  }
  b.add(new T.IcosahedronGeometry(.399*size).scale(.87,1.17,.83),"#ae244e",at(.371,-.216,0));
  b.add(new T.IcosahedronGeometry(.224*size),"#ffd664",at(.677,-.109,0));
}

function hanging(b:Builder,x:number,z:number) {
  turn(b,iron,[x,2.192,z],[[.07,0],[.228,.101],[.281,.248],[0,.248]],12);
  ring(b,bronze,[x,2.422,z],.282,.018);
  for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3;
    b.span(bronze,[x+.27*Math.cos(a),2.41,z+.27*Math.sin(a)],[x,3.396,z],.012);
  }
  for(let j=0;j<19;j++){
    const a=j*2.394,l=.438+.134*Math.sin(j);
    leaf(b,[x,2.445,z],a,l,.23+.144*Math.cos(j),.097,green[j%5]);
    let v:V=[x+.321*Math.cos(a),2.46,z+.321*Math.sin(a)];
    for(let k=0;k<4;k++){
      const next:V=[v[0]+.028*Math.cos(a),v[1]-.138-.024*Math.sin(k+j),v[2]+.037*Math.sin(a)];
      b.span("#314925",v,next,.013);
      leaf(b,next,a+(k%2 ? 1:-1),.142,-.091,.055,green[(j+k)%5]);
      v=next;
    }
  }
}

export function planting(h:House) {
  const random=seeded(381);
  const labels=placards(h),material=lanterns(h);
  for(const s of [-1,1]){
    const b=model();
    for(let i=0;i<count;i++){
      const z=first-(i+.5)*bay;
      if(s>0 ? i%2===0:i%2===1)hanging(b,centre+s*1.402,z);
      const variety=s>0 ? i:count-i-1,color=flowers[variety];
      for(let j=0;j<4;j++){
        const v=z+(j-1.5)*.31;
        const x=centre+s*(1.542+random()*.206);
        for(let a=0;a<10;a++)leaf(b,[x,.697,v],a*2.4,.239+.315*random(),.18+.64*random(),
          .131,green[Math.floor(random()*green.length)]);
        let p:V=[x,.701,v];
        const rise=.428+random()*.463;
        for(let k=1;k<=8;k++) {
          const q:V=[x-s*(.143*k/8+.248*(k/8)**3),.72+rise*Math.sin(k*.215),v+.129*Math.sin(i+j+.289*k)];
          b.span(stem,p,q,.017);
          if(k===8)b.add(new T.DodecahedronGeometry(.046),color,q);
          else if(k>3){
            const flower:V=[q[0]-.061*s,q[1],q[2]+(k%2 ? .101:-.101)];
            b.span(stem,q,flower,.012);
            moth(b,flower,-s,.089+.049*random(),color);
          }
          p=q;
        }
        for(let a=0;a<9;a++){
          const angle=a*2.399;
          leaf(b,[centre+s*1.318,.679,v],angle,.264,.01+.271*random(),.093,green[a%5]);
        }
      }
      // Fan palms rise between the lower displays, inside the glazing.
      for(let j=0;j<4;j++){
        const base:V=[centre+s*1.927,.707,z-.412+.275*j];
        const top:V=[base[0]-.058*s,1.542+random()*.537,base[2]];
        b.span(stem,base,top,.023);
        for(let a=0;a<8;a++)leaf(b,top,(s>0 ? Math.PI:0)+(a-3.5)*.39,.37+random()*.192,
          random()*.577,.091,green[(a+i)%5]);
      }
      if(i===1 && s===1 || i===4 && s===-1)continue;
      const x=centre+s*1.046;
      b.box(bronze,[x,.501,z],.038,.204,.657);
      labels.add(x-.027*s,z,s,variety);
    }
    h.decor(b,"Orchid house / moth orchids and hanging ferns",material);
  }
  labels.finish();
}
