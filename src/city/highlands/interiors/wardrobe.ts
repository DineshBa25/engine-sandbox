import * as T from "three";
import {model} from "../../harbor/model";
import {brass,ink,linen,oak,slate,teal,walnut,white,type House} from "../houseKit";
import {soft,turn,type Builder} from "./decor";

const z=-11,spacing=1.184,rail=13.827;
const garments=["#a96b4c",linen,"#26394a","#e1ded0",teal,"#c1a271","#713e3c",slate,white];
const leather=["#824b31","#b67541","#43544e","#512c2b",ink];

function jacket(b:Builder,v:number,i:number) {
  const paint=garments[i%garments.length];
  const long=i%3===1,hem=long ? .991:1.284;
  b.add(new T.TorusGeometry(.044,.007,5,14,Math.PI*1.62).rotateZ(-1.24),brass,[rail,2.475,v]);
  b.box(brass,[rail,2.393,v],.012,.116,.012);
  soft(b,paint,[rail,(hem+2.236)/2,v],.384,2.236-hem,.126,.06);
  for(const s of [-1,1]){
    b.span(oak,[rail,2.352,v],[rail+s*.208,2.253,v],.036);
    b.span(linen,[rail,2.129,v-.065],[rail+s*.078,2.283,v-.061],.027);
    soft(b,paint,[rail+s*.188,1.904,v],.115,.659,.121,.052,0,0,s*.103);
    b.box(brass,[rail+s*.215,1.61,v],.08,.023,.107);
  }
  for(let j=0;j<4;j++)b.box(brass,[rail,2.013-j*.14,v-.063],.016,.016,.012);
}

function bag(b:Builder,v:number,color:string) {
  soft(b,color,[rail,2.937,v],.269,.318,.428,.048);
  b.box(brass,[rail-.137,2.968,v],.017,.054,.083);
  for(const d of [-1,1]){
    b.add(new T.TorusGeometry(.107,.014,5,14,Math.PI).rotateY(Math.PI/2),color,[rail+d*.053,3.094,v]);
    b.box(brass,[rail-.131,2.945,v+d*.151],.016,.288,.01);
  }
}

function shoes(b:Builder,v:number,y:number,i:number) {
  for(const s of [-1,1]){
    const pos=v+s*.083;
    soft(b,i%2 ? linen:ink,[rail,y+.028,pos],.346,.049,.132,.021);
    soft(b,leather[i%leather.length],[rail,y+.088,pos],.337,.098,.129,.041);
    soft(b,leather[i%leather.length],[rail+.038,y+.143,pos],.198,.118,.132,.053);
    b.add(new T.CircleGeometry(.041,12).rotateX(-Math.PI/2),ink,[rail+.071,y+.203,pos]);
    for(let j=0;j<3;j++)b.box(linen,[rail-.071+j*.019,y+.156+j*.016,pos],.006,.008,.072);
  }
}

export function wardrobe(h:House) {
  const b=model();
  b.box(walnut,[14.127,1.974,z],.083,3.775,6.122);
  h.solid(13.826,z,.676,6.119,3.896);
  for(const y of [.118,.272,.577,.892,2.761,3.427,3.786]){
    b.box(walnut,[rail,y,z],.566,.053,5.989);
    b.box(brass,[13.535,y,z],.021,.018,5.943);
    if(y===2.761 || y===3.427 || y===.892)h.glow.box("#ffcd8b",[13.576,y-.035,z],.032,.017,5.839);
  }
  for(let j=-2;j<=3;j++)b.box(walnut,[rail,1.984,z+(j-.5)*spacing],.564,3.787,.033);
  for(let j=-2;j<=2;j++) {
    const v=z+j*spacing;
    for(let k=-1;k<=1;k++)for(let i=0;i<2;i++)
      shoes(b,v+.35*k,.302+i*.304,8+j+k+i);
    if(!j){
      for(let i=0;i<4;i++){
        const y=.923+i*.319;
        b.box(oak,[rail,y+.144,v],.538,.302,1.108);
        b.box(brass,[rail-.284,y+.144,v],.062,.031,.261);
      }
      b.box(walnut,[rail,2.213,v],.57,.049,1.147);
      for(const s of [-1,1]){
        turn(b,s===1 ? teal:slate,[rail,2.237,v+s*.234],[[.219,0],[.222,.027],[.143,.042],[.132,.165],[.107,.179],[0,.179]]);
        turn(b,brass,[rail,2.28,v+s*.234],[[.148,0],[.147,.034]]);
      }
    }else if(j!==1){
      b.add(new T.CylinderGeometry(.018,.018,1.154,9).rotateX(Math.PI/2),brass,[rail,2.481,v]);
      for(let i=0;i<6;i++)jacket(b,v-.447+i*.18,i+3*j+9);
    }else {
      for(let i=0;i<4;i++){
        const y=.902+i*.461;
        if(i)b.box(oak,[rail,y,v],.534,.034,1.165);
        for(const s of [-1,1])for(let k=0;k<5;k++){
          const c=garments[(k+i*2+s+9)%9];
          soft(b,c,[rail-.011*Math.cos(k*i),y+.065+k*.079,v+s*.268],.444,.078,.463,.036);
          b.box(k%3 ? brass:white,[rail-.231,y+.073+k*.079,v+s*.313],.015,.019,.103);
        }
      }
    }
    for(const s of [-1,1]){
      bag(b,v+s*.253,leather[(j+4+s)%5]);
      b.box(s===-1 ? "#776c63":slate,[rail,3.604,v+s*.273],.462,.29,.516);
      b.box(brass,[13.592,3.624,v+s*.273],.01,.055,.146);
    }
  }
  // Full-height recessed sconces leave the dressing aisle clear.
  for(let j=-23;j<=23;j++)
    b.box(walnut,[12.144,1.984,z+.128*j],.042,3.766,.056);
  for(let i=-1;i<=1;i++){
    const v=z+1.916*i;
    b.box(ink,[12.168,2.087,v],.047,2.968,.264);
    b.box(brass,[12.209,2.087,v],.062,2.697,.164);
    h.glow.box("#ffe1b4",[12.254,2.087,v],.044,2.536,.104);
    b.add(new T.CylinderGeometry(.156,.166,.073,18),brass,[12.76,3.853,v]);
    h.glow.add(new T.CylinderGeometry(.144,.144,.021,18),"#ffe7b4",[12.76,3.814,v]);
    h.lighting.light(12.992,v,1.68);
  }
  b.box(teal,[12.834,.077,z],1.077,.017,6.664);
  for(const s of [-1,1]){
    b.box(brass,[12.834+s*.481,.088,z],.032,.006,6.564);
    for(let j=-18;j<=18;j++){
      const v=z+j*.173;
      b.span("#9db5a5",[12.834,.089,v],[12.834+s*.431,.089,v+.299],.014);
    }
  }
  h.decor(b,"Suite / dressing room");
  const panels=[-1,1].map(s=>{
    const v=z+s*spacing;
    b.box(teal,[13.512,1.971,v],.047,3.601,1.166);
    for(const a of [-1,1]){
      for(const j of [0,1])b.box(brass,[13.481,1.97,v+a*(.559-.048*j)],.022,3.551,.018);
      b.box(brass,[13.481,1.97+a*1.732,v],.021,.023,1.131);
    }
    for(let j=-4;j<=4;j++)
      b.add(new T.TorusGeometry(.338,.012,5,28).rotateY(Math.PI/2),j===0 ? linen:brass,[13.463,2+j*.274,v]);
    b.box(brass,[13.435,1.664,v-s*.433],.091,.608,.034);
    return h.movable(h.room,b,"Suite / pocket panel");
  });
  let target=0,travel=0,last=0;
  h.action(12.831,z,1.731,"Suite / wardrobe","Open wardrobe","Close wardrobe",on=>{
    target=Number(on);
    return on ? "The dressing room is open.":"Sliding the panels closed.";
  });
  return (time:number)=>{
    const step=Math.min(.13,Math.max(0,time-last));
    last=time;
    if(target===travel)return;
    travel+=T.MathUtils.clamp(target-travel,-step,step);
    const shift=T.MathUtils.smoothstep(travel,0,1)*spacing;
    panels[0].position.z=-shift;
    panels[1].position.z=shift;
  };
}
