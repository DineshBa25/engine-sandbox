import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {type Builder,soft,turn,flowers} from "../interiors/decor";
import {at,run as s} from "./line";
import {groundAt} from "../route";
import {dark,wine,steel,gold,cream,glow} from "./cabin";
import {walnut,oak} from "../houseKit";
import {tables,scope} from "./terrace";

function picnic(b:Builder,lit:Builder,x:number,y:number,v:number){
  for(const d of [-1,1]){
    b.box(steel,[x+d*.873,y+.392,v],.138,.791,.716);
    b.box(dark,[x+d*.873,y+.14,v],.171,.103,1.949);
    for(const t of [-1,1]) {
      b.box(steel,[x+d*.873,y+.321,v+t*.89],.145,.39,.129);
      b.box(dark,[x+d*.874,y+.454,v+t*.913],.144,.067,.608);
      b.box(steel,[x+d*.874,y+.716,v+t*1.2],.071,.607,.084);
    }
  }
  for(let j=-3;j<=3;j++)b.box(j%2 ? oak:"#ad7150",[x,y+.81,v+j*.137],2.81,.123,.131);
  for(const t of [-1,1]){
    soft(b,"#26505a",[x,y+.561,v+t*.947],2.747,.169,.532,.048);
    soft(b,t===1 ? "#a54336":"#cb9042",[x,y+.879,v+t*1.136],2.747,.481,.121,.058);
    b.box(walnut,[x,y+1.149,v+t*1.133],2.83,.064,.136);
    for(const n of [-1,1]){
      const u=x+n*.75,z=v+t*.293;
      b.add(new T.CylinderGeometry(.135,.108,.029,14),cream,[u,y+.888,z]);
      turn(b,n<0 ? wine:steel,[u,y+.906,z],[[.061,0],[.084,.115],[.075,.116],[.071,.093],[0,.091]]);
      b.add(new T.TorusGeometry(.041,.011,5,10),gold,[u+.082,y+.967,z]);
    }
  }
  b.box("#e8c783",[x,y+.878,v],.55,.011,.959);
  b.box(dark,[x,y+.926,v],.239,.103,.231);
  lit.box(glow,[x,y+1.104,v],.174,.311,.178);
  for(const u of [-1,1])for(const t of [-1,1])b.box(dark,[x+u*.096,y+1.111,v+.097*t],.021,.301,.021);
  b.add(new T.ConeGeometry(.197,.147,4).rotateY(Math.PI/4),dark,[x,y+1.317,v]);
}

function telescope(b:Builder,y:number) {
  const x=s+scope.u,v=scope.v;
  turn(b,dark,[x,y,v],[[.291,0],[.291,.095],[.148,.147],[.091,.175],[.084,1.229],[.163,1.341],[0,1.342]]);
  for(const t of [1.117,.233,.288])b.add(new T.CylinderGeometry(.098,.098,.029,14),gold,[x,y+t,v]);
  for(const sign of [-1,1]){
    b.box(gold,[x,y+1.476,v+sign*.165],.142,.421,.059);
    b.add(new T.CylinderGeometry(.083,.079,.077,12).rotateX(Math.PI/2),steel,[x,y+1.625,v+sign*.189]);
    b.span(dark,[x,y+1.558,v+sign*.198],[x+.225,y+1.467,v+sign*.237],.044);
  }
  for(const [offset,l,r,c] of [[-.121,.746,.131,gold],[-.442,.146,.154,dark],
    [-.53,.035,.121,"#409aad"],[.325,.209,.079,dark],[.436,.063,.106,gold]] as const)
    b.add(new T.CylinderGeometry(r,r,l,18).rotateZ(-Math.PI/2+.204),c,[x+offset,y+1.625+.207*offset,v]);
}

function mapPanel(parent:T.Group,b:Builder,y:number){
  b.box(walnut,[s+14.243,y+1.385,0],.296,2.837,7.04);
  b.box(gold,[s+14.064,y+1.585,0],.081,2.334,6.739);
  b.box(dark,[s+14.23,y+2.912,0],.942,.189,7.278);
  const map=canvasMap(1536,512,c=>{
    c.fillStyle="#143339";c.fillRect(0,0,1536,512);
    c.fillStyle=glow;c.font="53px Georgia, serif";
    c.fillText("PORT ALDER    /    THE SUMMIT",71,96);
    c.textAlign="right";c.fillText("171 m",1463,96);
    c.fillStyle="#b1c4b7";c.font="24px sans-serif";c.textAlign="left";
    c.fillText("RIDGE HIGHWAY                         LAKE ALDER                             PINE HILLS                  CROWN CENTER                     PORT",72,162);
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(0,470);
      for(let x=0;x<=1536;x+=4){
        const y=390-130*Math.exp(-x/400)+Math.sin(x*.018+j)*31+Math.cos(.073*x+j)*7+j*26;
        c.lineTo(x,y);
      }
      c.lineTo(1536,470);c.fillStyle=["#86a99a","#3b7368","#215756"][j];c.fill();
    }
    c.fillStyle="#86b8ba";c.beginPath();c.ellipse(511,413,262,39,0,0,2*Math.PI);c.fill();
    for(let i=0;i<51;i++) {
      const x=940+i*8.3;
      c.fillStyle=i%2 ? "#84b5b2":"#477379";
      c.fillRect(x,415-23*Math.sin(.77*i)-94*Math.exp(-((i-22)**2)*.036),8.36,54+94*Math.exp(-((i-22)**2)*.036));
    }
    c.fillStyle=glow;
    for(const x of [137,506,794,1126,1390]){
      c.fillRect(x,192,2,92);
      c.beginPath();c.arc(x,287,8,0,Math.PI*2);c.fill();
    }
  });
  const panel=new T.Mesh(new T.PlaneGeometry(6.588,2.202),new T.MeshBasicMaterial({map}));
  panel.position.set(s+14.016,y+1.585,0);panel.rotation.y=-Math.PI/2;
  parent.add(panel);
}

export function belvedere(parent:T.Group,b:Builder,lit:Builder,y:number){
  b.box(walnut,[s+3,y-.461,0],23.4,.723,21.3);
  for(let j=0;j<78;j++)b.box(j%3 ? oak:"#8a5535",[s-8.55+j*.3,y-.061,0],.287,.114,21.3);
  function base(x:number,v:number){
    const p=at(x,v);
    return groundAt(p.x,p.z)-1.346;
  }
  for(let i=-2;i<=3;i++)for(const v of [-9.43,-4.7,0,4.7,9.43]){
    const u=s+4.1*i,lo=base(u,v);
    b.box(steel,[u,(y+lo-.342)/2,v],.852,y-lo-.342,.829);
  }
  // The runs parallel to the platform own the posts at shared corners.
  function railing(x1:number,z1:number,x2:number,z2:number,shared:"both"|"end"|"none"="none"){
    const steps=Math.ceil(Math.hypot(x2-x1,z2-z1)/2.04);
    for(let j=shared==="both" ? 1:0;j<=(shared==="none" ? steps:steps-1);j++){
      const x=x1+(x2-x1)*j/steps,v=z1+(z2-z1)*j/steps;
      b.box(dark,[x,y+.52,v],.091,1.041,.091);
    }
    for(const t of [.233,.49,.762,1.011])
      b.span(t>1 ? walnut:steel,[x1,y+t,z1],[x2,y+t,z2],t>1 ? .111:.024);
    lit.span(glow,[x1,y+.946,z1],[x2,y+.946,z2],.018);
  }
  for(const a of [-1,1]){
    const v=9.43*a;
    for(let i=-2;i<=2;i++){
      const u=s+4.1*i;
      b.span(steel,[u,base(u,v),v],[u+4.1,y-.75,v],.32);
      b.span(steel,[u+4.1,base(u+4.1,v),v],[u,y-.75,v],.32);
    }
    b.box(wine,[s-1.171,y+.007,a*.516],14.32,.016,.134);
    b.box(cream,[s-1.171,y+.007,a*4.018],14.32,.016,.139);
    railing(s-8.436,4.393*a,s-1.193,4.393*a);
    railing(s+1.193,4.393*a,s+6,4.393*a);
    b.box(wine,[s,y+.919,4.893*a],2.379,.17,.089);
    for(const t of [-1,1])b.box(gold,[s+t*1.193,y+.531,4.893*a],.093,1.064,.09);
    railing(s-8.436,10.372*a,s+14.314,10.372*a);
    railing(s-8.436,4.393*a,s-8.436,10.372*a,"both");
    railing(s+14.314,3.55*a,s+14.314,10.372*a,"end");
    b.box(cream,[s+12.3,y+4.85,6.92*a],.128,9.741,.118);
    b.box(wine,[s+12.3,y+8.657,8.26*a],.179,1.971,2.793);
    for(const u of tables) picnic(b,lit,s+u,y,7.16*a);
    for(const post of [s-.66,s+5.114,s+12.81]){
      b.box(dark,[post,y+1.781,10.38*a],.108,3.561,.108);
      b.box(gold,[post,y+3.506,10.38*a],.235,.171,.236);
      flowers(b,post+.451,y+1.053,10.38*a,.132,"#80472f");
    }
    for(let j=0;j<2;j++){
      const x=s+[-.66,5.114][j],d=[5.774,7.696][j];
      const point=(i:number):[number,number,number]=>[x+d*i/12,y+3.414-.526*Math.sin(Math.PI*i/12),10.38*a];
      for(let i=1;i<=12;i++){
        b.span(dark,point(i-1),point(i),.018);
        if(i<12)lit.add(new T.IcosahedronGeometry(.064),glow,point(i));
      }
    }
  }
  railing(s+6,-4.393,s+6,4.393,"both");
  telescope(b,y);
  mapPanel(parent,b,y);
}
