import * as T from "three";
import {canvasMap} from "../geometry";
import type {Section} from "./wingPlan";

// Four tiles for the upper wing with a strip below for the fairings.
// The gutter leaves a white sample at (0,0) for unmarked parts.
const tile={upper:0,lower:1,pocket:2,cove:3};
type Face=keyof typeof tile;
const size=768,height=960,cell=size/2,border=12,run=cell-2*border;
export const wingMaterialName="380 wing skin";

export function wingFinish(source:T.Material){
  if(!(source instanceof T.MeshStandardMaterial))return source;
  const metal=source.clone();
  metal.name=wingMaterialName;
  metal.onBeforeCompile=source.onBeforeCompile;
  metal.map=canvasMap(size,height,c=>{
    c.fillStyle="#fff";c.fillRect(0,0,size,height);
    const rect=(x:number,y:number,w:number,h:number,color:string)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const gradient=(x:number,y:number,w:number,h:number,vertical:boolean,colors:string[])=>{
      const g=c.createLinearGradient(x,y,vertical ? x:x+w,vertical ? y+h:y);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      c.fillStyle=g;c.fillRect(x,y,w,h);
    };
    const hatch=(x:number,y:number,w:number,h:number,r:number,fill:string)=>{
      c.beginPath();c.roundRect(x,y,w,h,r);
      c.fillStyle=fill;c.fill();c.strokeStyle="#758088";c.lineWidth=1.4;c.stroke();
      for(const i of [x+5,x+w-5])for(const j of [y+7,y+h-7])rect(i,j,1.65,2,"#67727a");
    };
    const rivets=(x:number,y:number,n:number,vertical=false)=>{
      for(let i=0;i<n;i++){
        const a=vertical ? x:x+i*11,b=vertical ? y+i*11:y;
        rect(a,b,1.8,2.4,"#929ca0");rect(a,b+2.4,1.8,1.1,"#fff");
      }
    };
    for(const [face,k] of Object.entries(tile)){
      c.save();
      c.translate((k%2)*cell+border,Math.floor(k/2)*cell+border);
      c.beginPath();c.rect(-3,-3,run+6,run+6);c.clip();
      if(face==="pocket"){
        // Deep shadow at the spar and the return behind the actuator.
        gradient(0,0,360,360,true,["#667478","#c1c9ce","#f5f6f6","#e5ebed","#929da4"]);
        for(const x of [0,68,292,360]){
          gradient(x-13,0,26,360,false,["#ffffff00","#45515b9c","#ffffff00"]);
          rect(x-1,0,2,360,"#65737d");
        }
        for(const x of [89,207]){
          hatch(x,82,64,147,12,"#dfe5e7");
          hatch(x+12,94,40,18,5,"#bcc5ca");
          rect(x+21,101,22,4,"#768391");
          rivets(x+2,243,6);
        }
        for(const y of [48,279,321]){
          rect(0,y,360,3,"#869299");rect(0,y+3,360,1.5,"#e5edee");
          rivets(9,y-7,32);
        }
      }else if(face==="lower"){
        gradient(0,0,360,360,true,["#81929e","#e4e8ea","#fff","#c5cfd2"]);
        for(const x of [68,292]){
          gradient(x-17,0,34,360,false,["#ffffff00","#687984aa","#ffffff00"]);
          rivets(x-10,19,26,true);rivets(x+9,19,26,true);
        }
        // Doubler behind the pin and two lines of bonding fasteners.
        hatch(148,83,64,93,11,"#b4bdc1");
        for(const y of [17,39,317,341]){
          rect(0,y,360,2,"#81929c");rivets(9,y-6,32);
        }
        rect(0,350,360,10,"#e9ecee");
      }else if(face==="upper"){
        rect(0,0,360,360,"#f9fbfd");
        for(const x of [6,352])rivets(x,10,32,true);
        for(const y of [21,333]){
          rect(0,y,360,1.5,"#a9b4bd");
          rivets(12,y<100 ? 12:340,31);
        }
        for(const x of [68,292])hatch(x-13,37,26,38,6,"#eff1f3");
        rect(0,353,360,7,"#c5cbce");
      }else{
        // Removable access panels in the shroud above the drive slot.
        gradient(-2,0,364,360,true,["#a9b4bb","#f5f7fa","#f5f7fa","#d9dee1"]);
        for(const x of [0,359]){
          rect(x-1,0,2.6,360,"#6f777d");rivets(x<100 ? 6:352,11,31,true);
        }
        for(const x of [33,234]){
          hatch(x,92,93,141,16,"#e4eaed");
          for(const h of [x+21,x+67])hatch(h-7,183,14,27,4,"#aab2b6");
        }
        for(const y of [32,58,291,332]){
          rect(0,y,360,2.3,"#919ba2");rivets(9,y-10,32);
        }
        rect(0,344,360,16,"#afb7bd");
      }
      c.restore();
    }
    // Wrap from one lip, across the keel and back up the
    // other side. End the moving centre section at the cone joint.
    c.translate(0,size+border);
    gradient(8,-3,752,174,true,["#919da5","#fafafa","#f2f3f4","#fafafa","#919da5"]);
    for(const x of [84,192,217,264,288,542,638]){
      rect(x,0,1.4,168,"#838e96");
      rivets(x+5,8,15,true);
    }
    for(const y of [27,114]){
      hatch(113,y,45,27,7,"#ecedef");
      hatch(322,y,69,27,6,"#e5e8e9");
      hatch(343,y+8,27,9,3,"#c1c7cc");
      rect(400,y+10,127,1.2,"#a3abb0");
      rivets(404,y+15,11);
    }
    hatch(417,68,85,32,9,"#e4e7e8");
    for(const x of [225,250,640]){
      gradient(x-7,0,14,168,false,["#ffffff00","#54606d99","#ffffff00"]);
      rect(x-1,0,2,168,"#616b75");
    }
    rect(8,-3,752,174,"#ffffff50");
  });
  return metal;
}

// Loft vertices are in span-major order. Bake the UVs once, before the
// wheel wells clip the skin and before any bending or actuator motion.
export class WingUV{
  private patches:{start:number;face:Face;rows:Section[];chord:number[]}[]=[];
  private shells:{start:number;columns:number;rings:{x:number;lip:number}[]}[]=[];
  fairing(start:number,rows:[number,number,number,number,number][],columns:number,mid?:number){
    const a=rows[0][0],end=rows[rows.length-1][0];
    const rings=rows.map(([u,,,radius,gap])=>{
      const x=!mid ? 12+216*(u-a)/(end-a):
        u<=mid ? 248+392*(u-a)/(mid-a):640+116*(u-mid)/(end-mid);
      // A changing slot width must not bend a straight panel line.
      return {x,lip:84*Math.asin(gap/radius)/Math.PI};
    });
    this.shells.push({start,columns,rings});
  }
  mark(start:number,face:Face,rows:Section[],chord:number[]){
    this.patches.push({start,face,rows,chord});
  }
  apply(g:T.BufferGeometry){
    const uv=new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2);
    for(const {start,face,rows,chord} of this.patches){
      const k=tile[face],x=(k%2)*cell+border,y=Math.floor(k/2)*cell+border;
      const u=rows[0][0],v=chord[0];
      const w=run/(rows[rows.length-1][0]-u),h=run/(chord[chord.length-1]-v);
      let index=start;
      for(const [z] of rows)for(const t of chord)uv.setXY(index++,(x+w*(z-u))/size,1-(y+h*(t-v))/height);
    }
    for(const {start,columns,rings} of this.shells){
      let index=start;
      for(const {x,lip} of rings)for(let i=0;i<columns;i++){
        const y=lip+(168-2*lip)*i/(columns-1);
        uv.setXY(index++,x/size,1-(size+border+y)/height);
      }
    }
    return g.setAttribute("uv",uv);
  }
}
