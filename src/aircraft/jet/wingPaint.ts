import * as T from "three";
import {canvasMap} from "../geometry";
import type {model} from "../../city/harbor/model";

type Builder=ReturnType<typeof model>;
const width=1024,height=512;
// The inboard exit path gets a separate row without stencils.
// White margins multiply the colours of the unprinted ribs and brackets.
const bands={main:[8,114],aft:[136,64],spoiler:[212,78],aileron:[302,89],path:[403,101]};
type Leaf=keyof typeof bands;

export function wingPaint(){
  return canvasMap(width,height,c=>{
    c.fillStyle="#fff";c.fillRect(0,0,width,height);
    function line(x:number,y:number,w:number,h:number,tint:string){
      c.fillStyle=tint;c.fillRect(x,y,w,h);
    }
    function rivet(x:number,y:number){
      line(x-1.4,y-1.1,2.8,2.4,"#48535eac");
      line(x-1,y-.4,1.9,1.3,"#f3f4fa");
    }
    function latch(x:number,y:number){
      line(x-12,y-6,24,12,"#667989");
      line(x-10.5,y-5,21,10,"#d8dee4");
      line(x-6,y-1.4,12,2.8,"#79898c");
      for(const s of [-1,1])rivet(x+s*9,y);
    }
    for(const kind of Object.keys(bands) as Leaf[]){
      const [start,h]=bands[kind],flap=kind==="main" || kind==="aft" || kind==="path";
      c.save();
      c.translate(12,start);
      // Rolled lip, abrasion strip and a narrow line at the rear spar.
      // The metallic nose of each leaf becomes visible across the slot.
      const lip=flap ? h*.155:6;
      line(0,0,1000,lip,"#b3c1cd");
      line(0,lip*.32,1000,lip*.6,"#dfe8ee");
      line(0,lip,1000,1.6,"#718291");
      line(0,lip+2,1000,2,"#e3e9ed");
      line(0,h-7,1000,1.6,"#8c9ba4");
      line(0,h-5.4,1000,5.4,"#e6eaf0");
      // End closures, hinge inspection covers and fastener pitch.
      for(const x of [6,994]){
        line(x-.8,lip,1.6,h-7-lip,"#8e9ba5");
        for(let j=0;j<6;j++)rivet(x+(x>500 ? -5:5),lip+7+j*(h-lip-21)/5);
      }
      for(let i=0;i<59;i++){
        const x=18+i*16.6;
        rivet(x,lip+5);
        rivet(x,h-11);
      }
      for(const x of [68,932]){
        line(x-.75,lip,1.5,h-7-lip,"#aebac3");
        for(let j=1;j<6;j++)rivet(x+(x>500 ? 5:-5),lip+j*(h-7-lip)/6);
      }
      for(const x of kind==="path" ? [38,962]:[112,888]){
        latch(x,lip+16);
        if(kind==="main")latch(x,h-26);
      }
      if(kind!=="aft" && kind!=="path"){
        const spoiler=kind==="spoiler";
        c.font="bold 18px sans-serif";
        c.textBaseline="middle";c.textAlign="center";
        c.fillStyle="#354353";
        c.scale(spoiler ? 1.7:1,.65);
        for(const x of spoiler ? [500/1.7]:[236,764])
          c.fillText("NO STEP",x,(lip+(h-lip)*.47)/.65);
      }
      c.restore();
    }
  });
}

// Remember the row starts while the painted batch is still being built.
// Only the upper halves of the two chord sections receive the print. The
// hinge and flex transforms then move the map with the actual vertices.
export function printedLeaves(side:number){
  type Print={start:number;stride:number;band:Leaf;fractions:number[]};
  const ranges=new Map<Builder,Print[]>();
  function mark(b:Builder,start:number,band:Leaf,samples:number[]){
    const u=samples[0],span=samples[samples.length-1]-u;
    const list=ranges.get(b)??[];
    list.push({start,stride:(b.vertices-start)/2,band,fractions:samples.map(v=>(v-u)/span)});
    ranges.set(b,list);
  }
  function finish(b:Builder){
    const g=b.finish();
    const uv=new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2);
    for(const {start,stride,band,fractions} of ranges.get(b)??[]){
      const [y,h]=bands[band];
      for(let i=0;i<2;i++){
        const u=(12+(side>0 ? 1-i:i)*1000)/width;
        fractions.forEach((t,j)=>uv.setXY(start+stride*i+j,u,1-(y+t*h)/height));
      }
    }
    ranges.delete(b);
    g.setAttribute("uv",uv);
    return g;
  }
  return {mark,finish};
}

// One continuous sheet per slat. The first crosses the change in sweep
// at 7.5 m, so the texture coordinates follow physical span on both bays.
const sheetWidth=1024,sheetHeight=360;
export function leadingPaint(){
  return canvasMap(sheetWidth,sheetHeight,c=>{
    c.fillStyle="#fff";c.fillRect(0,0,sheetWidth,sheetHeight);
    const gradient=c.createLinearGradient(0,4,0,156);
    for(const [at,colour] of [[0,"#e4e5df"],[.27,"#fafafa"],[.72,"#eaeeef"],[1,"#cdd4da"]] as const)
      gradient.addColorStop(at,colour);
    c.fillStyle=gradient;c.fillRect(10,4,1004,152);
    function line(x:number,y:number,w:number,h:number,paint:string){
      c.fillStyle=paint;c.fillRect(x,y,w,h);
    }
    function fastener(x:number,y:number){
      line(x-1.6,y-1.6,3.2,3.2,"#606d76");
      line(x-.9,y-.9,1.8,2.2,"#e3e9ed");
    }
    // Wear along the polished nose and the two edges of the aft seal.
    for(let i=0;i<1024;i++){
      line(12+(i*181)%945,5+(i*73)%126,59,.55,i%3 ? "#62685311":"#ffffff79");
    }
    for(const y of [89,140,151]){
      line(12,y,1000,1.3,"#959faa");
      line(12,y+1.4,1000,1.2,"#fff");
    }
    for(let i=0;i<52;i++){
      const x=28+19*i;
      fastener(x,94);fastener(x,136);
    }
    for(const dir of [-1,1]){
      const edge=512+dir*491;
      line(edge,4,1.6,147,"#7c8b98");
      for(let y=14;y<150;y+=16)fastener(edge-6*dir,y);
      for(const u of [.092,.226]){
        const x=512+dir*(.5-u)*1000;
        line(x-12,95,24,40,"#939ea9");
        line(x-11,96,22,38,"#dfe5e9");
        for(const sign of [-1,1]){
          fastener(x-6*sign,101);fastener(x-6*sign,129);
        }
      }
    }
    // The lower half carries both sides of the inboard flap. Keep the
    // fasteners over the same four hinge ribs on the reverse face.
    for(const offset of [0,512]){
      c.save();
      c.translate(offset+8,164);
      line(0,0,496,192,offset ? "#bcc6ca":"#e4eaed");
      for(const y of [3,19,164,187]){
        line(0,y,496,2,"#647481");
        line(0,y+2,496,1,"#f9f8eb");
      }
      for(let x=9;x<495;x+=13){
        for(const y of [12,172,181])fastener(x,y);
      }
      for(const t of [.085,.335,.665,.915]){
        const x=496*t;
        line(x-8,21,16,143,offset ? "#9caaaf":"#d2dadf");
        for(let y=27;y<164;y+=13){
          fastener(x-6,y);fastener(x+6,y);
        }
      }
      for(const x of [5,490]){
        line(x,20,1.5,144,"#586575");
        for(let y=25;y<164;y+=12)fastener(x<10 ? x+6:x-6,y);
      }
      if(!offset){
        for(const t of [.21,.79]){
          const x=t*496;
          line(x-19,116,38,34,"#6e7984");
          line(x-18,117,36,32,"#cad3da");
          for(const a of [-1,1])for(const b of [-1,1])fastener(x+14*a,133+12*b);
        }
      }
      c.restore();
    }
  });
}

export function leadingSheet(inboard=false){
  const strips:{start:number;stride:number;from:number;to:number}[]=[];
  function mark(b:Builder,start:number,from:number,to:number){
    strips.push({start,stride:(b.vertices-start)/2,from,to});
  }
  function finish(b:Builder,samples:number[]){
    const g=b.finish();
    const uv=new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2);
    for(const {start,stride,from,to} of strips){
      for(const [i,t] of [from,to].entries()){
        const base=start+i*stride;
        samples.forEach((u,j)=>{
          const f=(u-samples[0])/(samples[samples.length-1]-samples[0]);
          if(inboard){
            const y=1-(164+192*f)/sheetHeight;
            uv.setXY(base+j,(8+496*t)/sheetWidth,y);
            uv.setXY(base+stride-2-j,(520+496*t)/sheetWidth,y);
          }else uv.setXY(base+j,(12+1000*t)/sheetWidth,1-(4+152*f)/sheetHeight);
        });
        if(inboard)uv.copyAt(base+stride-1,uv,base+stride-2);
      }
    }
    return g.setAttribute("uv",uv);
  }
  return {mark,finish};
}
