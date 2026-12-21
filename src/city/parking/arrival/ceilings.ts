import * as T from "three";
import {leaf,ring,turn,type Builder} from "../../highlands/interiors/decor";
import {gold,ivory} from "../kit";
import {seeded} from "../../plan";
type V=[number,number,number];

function palace(b:Builder,lit:Builder,d:number) {
  for(const h of [4.943,4.803,4.704]){
    const r=1.793-(4.943-h)*2.33;
    turn(b,"#46231b",[15,h,d],[[r-.06,0],[r+.031,.046],[r+.13,.19],[0,.19]],32);
    ring(b,gold,[15,h,d],r,.041);
  }
  for(let j=0;j<44;j++){
    const a=2*Math.PI*j/44,x=Math.cos(a),z=Math.sin(a),r=1.014;
    const len=.471+.15*Math.sin(a*8);
    b.span(gold,[15+x*.09,4.512,d+z*.09],[15+x*r,4.556,d+z*r],.023);
    lit.add(new T.OctahedronGeometry(.102).scale(.81,len*5,.81),j%2 ? ivory:"#ffce77",
      [15+x*r,4.657-len/2,d+z*r]);
  }
  ring(b,gold,[15,4.364,d],1.047,.029);
  lit.add(new T.SphereGeometry(.678,24,12).scale(1,.64,1),ivory,[15,4.511,d]);
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const x=15+s*(1.91+i*.289);
    b.box(gold,[x,5.113,d],.077,.091,4.906);
    lit.box("#ffcf8b",[x,5.061,d],.041,.026,3.774-i*.398);
  }
}

function observatory(b:Builder,lit:Builder,d:number) {
  const rand=seeded(Math.round(d*1000));
  b.box("#081931",[15,5.075,d],7.71,.162,5.38);
  for(let i=0;i<177;i++){
    const r=i%13===0 ? .061:.018+.018*rand();
    lit.box(i%6===0 ? "#ffd496":"#b4e5ff",[11.39+rand()*7.22,4.983,d+5*rand()-2.5],r,.026,r);
  }
  const colors=["#96e3ff","#d6ddff","#ffe4af"];
  for(let j=-1;j<=1;j++){
    const a=j*.69+.159;
    const band=(r:number)=>new T.TorusGeometry(1.367,r,6,48).rotateX(Math.PI/2)
      .scale(1.399,1,.641).rotateY(a).rotateX(j*.128);
    const body=band(.071);
    b.add(body,"#537997",[15,4.437,d]);
    lit.add(band(.043),colors[j+1],[15,4.383,d]);
    for(const s of [-1,1]){
      const x=15+s*1.921*Math.cos(a),z=d-s*1.921*Math.sin(a);
      b.box("#a3bacb",[x,4.714,z],.025,.763,.025);
      lit.add(new T.SphereGeometry(.139,10,7),colors[j+1],[x,4.44-s*1.92*Math.sin(a)*.128*j,z]);
    }
  }
  b.box("#9dbcda",[15,4.66,d],.033,.684,.033);
  lit.add(new T.SphereGeometry(.333,18,12),ivory,[15,4.299,d]);
}

function garden(b:Builder,lit:Builder,d:number) {
  const rand=seeded(Math.round(d*119));
  for(let j=-6;j<=6;j++)b.box(j%2 ? "#553522":"#7d452f",[15+.582*j,5.047,d],.088,.228,5.52);
  for(let j=-4;j<=4;j++){
    const x=15+.706*j,z=d+Math.sin(3.7*j)*1.51;
    const y=4.139+.463*rand(),r=(j===0 ? .381:.181+rand()*.139);
    b.box(gold,[x,(y+5.18)/2,z],.021,5.18-y,.021);
    const paper=j%3 ? "#ffc590":"#ff8b68";
    lit.add(new T.SphereGeometry(r,14,10).scale(1,1.23,1),paper,[x,y,z]);
    for(let i=-3;i<=3;i++){
      const p=i/3.35;
      ring(b,"#b45832",[x,y+1.23*r*p,z],r*Math.sqrt(1-p*p),.008);
    }
    b.add(new T.CylinderGeometry(r*.42,r*.42,r*2.686,10),"#562326",[x,y,z]);
    b.box(gold,[x,y-1.46*r,z],.035,r*.44,.035);
  }
  for(const s of [-1,1]){
    for(let j=0;j<10;j++) {
      const v=d-2.22+.486*j;
      const h=4.181+.559*rand(),u=15+3.767*s;
      const start:V=[u,5.123,v],end:V=[u-s*.55,h,v+rand()*.44];
      b.span("#552b20",start,end,.05);
      for(let i=0;i<13;i++) {
        const p:V=[end[0]+(rand()-.5)*.67,h+.616*rand(),end[2]+(rand()-.5)*.519];
        if(i%3)leaf(b,p,rand()*6.28,.238,-.316,.088,i%2 ? "#357656":"#818950");
        else b.add(new T.IcosahedronGeometry(.114),i%2 ? "#ffbcb7":"#e77d86",p);
      }
    }
  }
}

function breakers(b:Builder,lit:Builder,d:number) {
  b.box("#0b2431",[15,5.088,d],7.848,.136,5.293);
  // Five crests of glass rods suspended from copper tracks.
  for(let j=-2;j<=2;j++){
    const z=d+j*.903;
    b.box("#c6814e",[15,5.005,z],6.541,.053,.074);
    for(let i=-16;i<=16;i++){
      const t=i*.296+.92*j;
      const x=15+i*.195,y=4.38+.343*Math.sin(t)+.061*Math.cos(t*2);
      const len=.145+.245*(1-Math.abs(i)/16);
      b.box(gold,[x,(5+y)/2,z],.018,5-y,.018);
      b.box(gold,[x,y+.035,z],.072,.074,.076);
      lit.box(["#47bbbc","#98ece0","#ffefbd","#fff7da","#89e0e6"][j+2],[x,y-len/2,z],.059,len,.061);
      b.box(gold,[x,y-len,z],.067,.027,.069);
    }
  }
  for(const s of [-1,1])lit.box("#95dfd5",[15+s*3.58,4.992,d],.042,.065,4.932);
}

export function ceiling(b:Builder,lit:Builder,d:number,style:number) {
  [palace,breakers,garden,observatory][style](b,lit,d);
}
