import * as T from "three";
import {model} from "../../harbor/model";
import {upper as y} from "../floors";
import {type House,ink,brass,oak,teal,linen,walnut} from "../houseKit";
import {turn,ring,leaf,type Builder} from "../interiors/decor";

function vines(b:Builder,x:number,z:number,s:number){
  for(let i=0;i<11;i++) {
    const h=.81+1.456*(Math.sin(10.804*i)+1)*.5;
    const v=z+s*(.338*i-1.694);
    const stem=(t:number):[number,number,number]=>[x+.112*Math.cos(4*t+i),y+.574+t*h,v+s*.186*Math.sin(t*6+i)];
    let prev=stem(0);
    for(let j=1;j<9;j++){
      const p=stem(j/8);
      b.span("#564e28",prev,p,.017);
      for(const d of [-1,1])leaf(b,p,d*1.052+.391*Math.sin(j),.242,.106*Math.sin(j*i),.081,
        ["#42643d","#627e38","#295744","#83a543"][(i+j+d+1)%4]);
      if((j+i)%4===0){
        for(let k=0;k<7;k++) {
          b.add(new T.IcosahedronGeometry(.056-k*.004),["#c26496","#d991ad","#f6ccc4"][k%3],
            [p[0]+.123+.034*Math.sin(k*2.4),p[1]+.1-.041*k,p[2]+.039*Math.cos(k*2.4)]);
        }
      }
      prev=p;
    }
  }
}

function lantern(h:House,b:Builder,x:number,v:number,z:number,drop:number){
  b.span(ink,[x,v,z],[x,v+drop,z],.021);
  turn(b,brass,[x,v,z],[[.05,-.105],[.123,-.086],[.123,-.049],[.081,-.034],[.044,.005],[0,.005]]);
  for(let i=0;i<11;i++){
    const a=i*.5712;
    b.span(oak,[x+.117*Math.sin(a),v-.08,z+.117*Math.cos(a)],[x+.178*Math.sin(a),v-.451,z+.178*Math.cos(a)],.019);
  }
  ring(b,brass,[x,v-.45,z],.179,.016);
  h.glow.add(new T.SphereGeometry(.117,11,8).scale(1,1.36,1),"#ffe1a1",[x,v-.249,z]);
  h.lighting.light(x,z,1.93,y);
}

export function pergola(h:House){
  for(const s of [-1,1]){
    const b=model();
    const x=22.446,z=s*7.351;
    for(const d of [-1,1]){
      const v=z+d*1.894;
      b.box(walnut,[x,y+1.883,v],.161,3.766,.154);
      b.box(brass,[x,y+.728,v],.166,.163,.159);
    }
    for(let j=0;j<12;j++)b.box(oak,[x,y+1.925,z-1.584+j*.288],.046,2.807,.043);
    for(let j=0;j<10;j++)b.box(oak,[x+.032,y+.636+j*.29,z],.047,.041,3.75);
    b.box(ink,[x+.189,y+.291,z],.703,.576,4.025);
    h.solid(x+.189,z,.718,4.109,y+3.77,y);
    for(let i=0;i<18;i++)b.box(teal,[x+.527,y+.307,z-1.87+i*.22],.054,.452,.195);
    b.box(brass,[x+.548,y+.567,z],.049,.045,4.092);
    vines(b,x+.207,z,s);
    for(let i=0;i<17;i++){
      const u=22.29+i*.281;
      b.box(i%2 ? oak:walnut,[u,y+3.527,z],.149,.164,4.451);
    }
    for(const d of [-1,1]){
      b.box(walnut,[24.52,y+3.366,z+d*2.084],4.822,.174,.151);
      b.box(brass,[24.52,y+3.261,z+d*2.084],4.69,.041,.096);
      b.span(brass,[22.477,y+2.215,z+d*1.91],[23.811,y+3.321,z+d*2.085],.112);
      for(let i=0;i<9;i++)h.glow.add(new T.SphereGeometry(.032,7,5),"#ffe9c9",[22.587+i*.498,y+3.224,z+d*2.084]);
    }
    for(let i=0;i<3;i++)lantern(h,b,24.257+i*.562,y+2.971-(i%2)*.268,s*7.876,.558+i%2*.268);
    b.box(teal,[25.185,y+.015,s*8.136],3.936,.029,3.489);
    for(const d of [-1,1])for(let j=0;j<3;j++){
      b.box(linen,[25.185+d*(1.858-.041*j),y+.032,s*8.136],.027,.006,3.246);
      b.box(linen,[25.185,y+.032,s*8.136+d*(1.629-.041*j)],3.747,.006,.027);
    }
    for(let i=0;i<61;i++)b.box(linen,[23.297+i*.063,y+.019,6.342*s],.029,.013,.148);
    h.decor(b,"Lake terrace / "+(s>0 ? "south":"north")+" pergola");
  }
}
