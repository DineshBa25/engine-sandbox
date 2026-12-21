import * as T from "three";
import {seeded} from "../../plan";
import {brass,ink,walnut,oak,linen,teal,white,type House} from "../houseKit";
import {soft,turn,volumes,type Builder} from "./decor";

export function sofa(h:Pick<House,"solid"|"cloth">,b:Builder,x:number,y:number,z:number,count:number,side:number,
  cloth:string,piping:string,pillows:string[],pitch=1.021) {
  const l=count*pitch;
  h.solid(x,z,l+.4,1.145,y+1.155,y);
  b.box(ink,[x,y+.129,z],l-.08,.108,.924);
  b.box(brass,[x,y+.184,z],l,.018,.96);
  soft(h.cloth,cloth,[x,y+.286,z],l+.36,.205,1.12,.081);
  soft(h.cloth,cloth,[x,y+.685,z-side*.463],l+.29,.867,.25,.112,-side*.059);
  for(const d of [-1,1]){
    const u=x+d*(l/2+.101);
    soft(h.cloth,cloth,[u,y+.499,z],.243,.631,1.165,.101);
    soft(h.cloth,piping,[u,y+.821,z],.24,.047,.983,.023);
  }
  for(let i=0;i<count;i++) {
    const u=x+pitch*(i-(count-1)/2);
    soft(h.cloth,cloth,[u,y+.456,z+side*.131],pitch-.015,.225,.911,.107);
    soft(h.cloth,piping,[u,y+.45,z+side*.131],pitch-.007,.019,.919,.009);
    soft(h.cloth,cloth,[u,y+.82,z-side*.281],pitch-.023,.672,.225,.111,-side*.199);
    for(const d of [-1,1]) b.add(new T.SphereGeometry(.022,6,4),piping,[u+d*pitch*.232,y+.823,z-side*.166]);
  }
  for(const d of [-1,1]) for(let i=0;i<2;i++) {
    const u=x+d*(l/2-.304-i*.422),t=y+(i ? .763:.816),v=z+side*(i ? .141:.024);
    soft(h.cloth,pillows[(i+(d>0 ? 1:0))%pillows.length],[u,t,v],.537,.5-.064*i,.191,.092,
      -side*.366,-side*d*.38,d*(.124-.252*i));
    b.add(new T.SphereGeometry(.021,6,4),brass,[u-d*.034,t+.034,v+side*.082]);
  }
}

export function bookcase(h:House,b:Builder,x:number,y:number,z:number,width:number,side:number,seed:number) {
  const rand=seeded(seed);
  const palette=["#a75f45","#465058","#324b4e","#693c2b",linen,"#19302c",teal,"#884134"];
  h.solid(x,z,width,.58,y+3.73,y);
  b.box("#462f25",[x,y+1.866,z-.204*side],width,3.732,.094);
  b.box(walnut,[x,y+.379,z],width,.757,.578);
  for(const s of [-1,1]){
    b.box(oak,[x+.248*width*s,y+.399,z+side*.291],.483*width,.586,.047);
    b.box(brass,[x+s*.078,y+.429,z+side*.331],.026,.134,.046);
    b.box(walnut,[x+s*(width/2-.036),y+1.868,z+.039*side],.073,3.735,.538);
  }
  for(let j=0;j<=5;j++) {
    const top=y+.778+j*.586;
    b.box(oak,[x,top-.037,z+.073*side],width,.074,.509);
    if(j>0)h.glow.box("#f7ae64",[x,top-.088,z+.11*side],width-.16,.023,.042);
    if(j===5)break;
    const display=(j+seed)%3!==1;
    const dir=(j+seed)%2===0 ? -1:1;
    const end=width/2-(display ? .75:.16);
    let p=-width/2+.117;
    for(;p<end;) {
      const w=.058+rand()*.106,t=.265+rand()*.215,v=z+side*(.055+rand()*.036);
      const u=x+dir*(p+w/2),color=palette[Math.floor(rand()*palette.length)];
      b.box(color,[u,top+t/2,v],w-.012,t,.321);
      b.box(rand()<.6 ? brass:white,[u,top+t*.77,v+.163*side],w*.695,.012,.009);
      if(rand()>.56)b.box(linen,[u,top+.049,v+.163*side],w*.77,.016,.009);
      p+=w;
    }
    if(!display)continue;
    const u=x+dir*(width*.5-.384);
    if(j%2===0) {
      turn(b,j===2 ? teal:linen,[u,top,z+.066*side],[[.065,0],[.159,.088],[.166,.196],[.061,.346],[.075,.394],[0,.394]],12);
    } else volumes(b,u,top,z+.078*side);
  }
  h.lighting.light(x,z,2.2,y);
}

export function readingLamp(h:House,b:Builder,x:number,z:number,y:number) {
  turn(b,brass,[x,y,z],[[.28,0],[.28,.049],[.072,.096],[.026,.178],[.026,1.67],[.081,1.74]]);
  h.glow.add(new T.CylinderGeometry(.232,.39,.427,32),"#ffe5b4",[x,y+1.687,z]);
  for(let j=0;j<22;j++){
    const a=j*2*Math.PI/22;
    b.span("#cb9a5f",[x+.393*Math.cos(a),y+1.473,z+.393*Math.sin(a)],
      [x+.237*Math.cos(a),y+1.9,z+.237*Math.sin(a)],.012);
  }
  h.solid(x,z,.52,.52,y+1.9,y);
  h.lighting.light(x,z,2.5,y);
}
