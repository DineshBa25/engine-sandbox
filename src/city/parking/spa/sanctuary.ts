import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {seeded} from "../../plan";
import {flowers,planter,soft,turn,volumes} from "../../highlands/interiors/decor";
import {gold,cedar,ivory,type Kit} from "../kit";
import {spaFace} from "../cabPlan";
import {bath,columns,colonnade,daybed,hall,lounges,tableZ,tides} from "./plan";

const pine="#154341",linen="#f3dfbc",copper="#ab6740",coal="#232d2f",oak="#965d40",warm="#ffdc96";

function mosaic({b,root,lit}:Kit) {
  const rand=seeded(243);
  const map=canvasMap(1280,760,c=>{
    const sky=c.createLinearGradient(0,0,0,760);
    sky.addColorStop(0,"#133a40");sky.addColorStop(.46,"#ec9668");sky.addColorStop(1,"#9accaf");
    c.fillStyle=sky;c.fillRect(0,0,1280,760);
    for(let i=0;i<145;i++){
      c.fillStyle="#fee9c4";
      c.fillRect(rand()*1280,rand()*265,1+rand()*3,1+rand()*3);
    }
    for(const r of [172,193,224]){
      c.strokeStyle="#fadb8e";c.lineWidth=r===193 ? 4:2;
      c.beginPath();c.arc(640,322,r,0,Math.PI*2);c.stroke();
    }
    c.fillStyle="#ffedb2";c.beginPath();c.arc(640,322,155,0,Math.PI*2);c.fill();
    for(const [i,color] of ["#c07f5b","#965b49","#467471","#315b5d","#123a40"].entries()){
      c.beginPath();c.moveTo(0,510);
      for(let x=0;x<1310;x+=13){
        const a=x*.012+i*2.21;
        const y=361+i*35-(.37+.88*Math.abs(x-640)/640)*(72*Math.cos(a)+31*Math.sin(2.12*a)+rand()*21+102);
        c.lineTo(x,y);
      }
      c.lineTo(1310,510);c.fillStyle=color;c.closePath();c.fill();
      c.strokeStyle="#ebbe73";c.lineWidth=2;c.stroke();
    }
    c.fillStyle="#195357";c.fillRect(0,507,1280,253);
    for(let j=0;j<1400;j++){
      const x=rand()*1280,y=rand()*246+507;
      c.fillStyle=Math.abs(643-x)<rand()*176 ? "#ffc873":"#63ac9b62";
      c.fillRect(x,y,rand()*39+3,1+rand()*5);
    }
    for(let i=0;i<1280;i+=10)for(let j=0;j<760;j+=10){
      c.fillStyle=rand()>.6 ? "#fff0d21c":"#0f252622";c.fillRect(i,j,10,10);
      c.strokeStyle="#07151c44";c.lineWidth=1;c.strokeRect(i,j,10,10);
    }
  });
  const panel=new T.Mesh(new T.PlaneGeometry(6.368,3.781),new T.MeshBasicMaterial({map}));
  panel.position.set(0,2.122,-10.819);root.add(panel);
  b.box(pine,[0,2.08,-11.042],9.1,4.16,.41);
  for(const s of [-1,1]) {
    for(let i=0;i<10;i++)b.box(oak,[s*(3.24+.126*i),2,-10.75],.09,4,.175);
    b.box(gold,[s*3.177,2.102,-10.81],.087,3.72,.12);
    lit.box(warm,[s*3.273,2.101,-10.634],.041,3.557,.039);
    b.box(pine,[s*6.138,.31,-10.014],2.577,.62,3.452);
    for(let j=-1;j<=1;j++)planter(b,s*(5.923+j*.788),-9.812+.52*Math.sin(j*4),j ? .39:.612,.62);
    for(let j=0;j<5;j++)flowers(b,s*(5.049+j*.46),.62,-8.779,.131,pine);
  }
  b.box(coal,[0,.238,-10.49],9.8,.476,.864);
  lit.box(warm,[0,.466,-10.101],6.91,.059,.046);
  for(let j=-3;j<=3;j++) {
    const x=j*.963;
    for(const s of [-1,0,1]){
      const h=.126+rand()*.179;
      turn(b,linen,[x+s*.139,.49,-10.344+.061*s],[[.059,0],[.059,h],[0,h]]);
      lit.add(new T.OctahedronGeometry(.025).scale(.75,2.27,.75),warm,[x+s*.139,.5+h,-10.344+.061*s]);
    }
  }
  return map;
}

function canopy({b,lit}:Kit){
  for(const z of columns) {
    for(const s of [-1,1]){
      const x=s*colonnade;
      turn(b,pine,[x,0,z],[[.356,0],[.356,.186],[.291,.235],[.236,.37],[.201,2.447],
        [.249,2.534],[.251,2.688],[.349,2.744],[.35,2.83],[0,2.83]],28);
      for(const y of [.189,.319,2.47,2.684,2.794])
        turn(b,gold,[x,y,z],[[.34,0],[.34,.043],[.205,.043]],24);
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
        b.span("#39736a",[x+.239*dx,.369,z+.239*dz],[x+.204*dx,2.438,z+.204*dz],.031);
      }
      lit.box(warm,[x-s*.242,1.36,z],.067,1.237,.081);
      b.box(gold,[x-s*.242,1.36,z],.142,1.405,.052);
    }
    for(let i=0;i<36;i++){
      const p=(j:number,d:number):[number,number,number]=>[colonnade*Math.cos(j*Math.PI/36),2.781+1.273*Math.sin(j*Math.PI/36),z+d];
      b.span(oak,p(i,0),p(i+1,0),.193);
      for(const d of [-.103,.103])lit.span(warm,p(i,d),p(i+1,d),.032);
    }
  }
  for(let i=1;i<60;i++){
    const a=i*Math.PI/60;
    b.box(i%3 ? cedar:oak,[colonnade*Math.cos(a),2.907+1.273*Math.sin(a),-1.865],.11,.245,18.12);
  }
  for(let j=-1;j<=1;j++){
    const y=3.207+.36*(j===0 ? 0:1);
    const r=j===0 ? .854:.501;
    const z=bath.z+j*4.08+1.61;
    for(let i=0;i<16;i++){
      const a=2*Math.PI*i/16,x=Math.cos(a)*r,v=z+Math.sin(a)*r;
      b.box(gold,[x,(y+4.192)/2,v],.014,4.192-y,.014);
      const d=.146+.064*Math.sin(a*3);
      turn(b,gold,[x,y,v],[[.041,-d],[.044,0],[.03,.052]],10);
      lit.add(new T.SphereGeometry(.091,10,7).scale(1,1.42,1),warm,[x,y-d,v]);
    }
  }
}

function relaxation({b,lit}:Kit,x:number,z:number,s:number){
  soft(b,cedar,[x,.281,z],2.374,.319,1.107,.057);
  b.box(gold,[x,.41,z],2.368,.052,1.138);
  soft(b,linen,[x-s*.327,.53,z],1.735,.208,1.117,.095);
  soft(b,linen,[x+s*.883,.846,z],1.071,.201,1.117,.1,0,0,s*.603);
  soft(b,pine,[x+s*.844,.988,z],.41,.136,.913,.067,0,0,s*.603);
  soft(b,"#539083",[x-s*.493,.653,z],.61,.052,1.117,.021);
  for(const d of [-1,1]){
    b.box(gold,[x-s*.493+d*.251,.681,z],.024,.011,1.11);
    for(const f of [-1,1])b.box(coal,[x+f*.882,.112,z+d*.443],.092,.224,.093);
    b.add(new T.CylinderGeometry(.085,.085,.424,16).rotateX(Math.PI/2),ivory,[x-s*.509,.766,z+.243*d]);
  }
  const u=x+.162*s;
  turn(b,gold,[u,0,tableZ(z)],[[.29,0],[.279,.091],[.06,.198],[.06,.514],[.29,.58],[.289,.604],[0,.604]],24);
  flowers(b,u,.607,tableZ(z),.105,pine);
  turn(b,copper,[x,3.01,z],[[.32,0],[.34,.099],[.151,.342],[.056,.351],[.029,.368],[.029,1.104]],16);
  lit.add(new T.SphereGeometry(.194,12,8),warm,[x,3.012,z]);
}

export function sanctuary(k:Kit){
  const {b,lit,sign}=k;
  b.box("#b5a390",[0,-.098,0],26,.196,24);
  b.box("#462e24",[0,4.195,0],26,.116,24);
  b.box(cedar,[0,2.079,-hall.z],26,4.189,.34);
  b.box(cedar,[0,2.079,hall.z],26,4.189,.34);
  for(const s of [-1,1]) {
    const x=s*hall.divider;
    for(const v of [-1,0,1]){
      const width=v ? 5.35:8.46,z=v ? 9.325*v:0;
      b.box(pine,[x,2.081,z],.304,4.162,width);
      for(let j=-11;j<=11;j++)
        b.box(j%4 ? oak:gold,[x-s*.162,2.092,z+j*width/23],.076,3.967,.094);
    }
    b.box("#44372b",[x,3.672,0],.331,.924,23.9);
    for(const d of [-1,1]) {
      const z=5.44*d;
      sign(x-s*.188,3.512,z,2.277,.545,-s*Math.PI/2,s<0 ? "CEDAR SAUNA":"FITNESS");
      for(const f of [-1,1])lit.box(warm,[x-s*.201,1.552,z+1.246*f],.061,3.067,.04);
    }
    for(const z of lounges)relaxation(k,s*daybed,z,s);
    for(const x of [3.208,4.201])b.box(gold,[s*x,.011,-1.31],.039,.013,16.413);
    for(const z of columns)lit.box(warm,[s*5.478,4.029,z],3.696,.042,.047);
    b.box(coal,[s*4.608,2.068,11.431],6.067,4.114,.956);
    b.box(oak,[s*3.623,.516,11.002],3.49,.978,.668);
    b.box(linen,[s*3.623,1.056,11.002],3.526,.139,.721);
    flowers(b,s*2.449,1.131,10.912,.209,pine);
    volumes(b,s*3.556,1.131,10.824);
    planter(b,s*6.482,9.894,.602,.004);
    sign(s*3.623,2.187,10.933,3.048,.706,Math.PI,s<0 ? "SAUNA":"FITNESS","B2    /    WELLNESS");
    b.box(oak,[s*1.593,1.551,10.78],.28,3.101,.927);
    lit.box(warm,[s*1.591,1.496,10.314],.046,2.77,.031);
  }
  b.box(pine,[0,3.592,11.069],3.486,1.117,1.452);
  sign(0,3.486,spaFace-.074,2.38,.55,Math.PI,"GLASSHOUSE","G   FOYER    /    B1   GALLERY");
  const {x,z}=tides;
  turn(b,pine,[x,0,z],[[.296,0],[.296,.068],[.183,.162],[.183,.991],[.282,1.068],[.282,1.206],[0,1.206]],24);
  turn(lit,"#b5fadd",[x,1.218,z],[[.217,0],[.221,.044],[0,.044]],24);
  sign(x,1.079,z+.281,.532,.16,0,"POOL LIGHTS");
  canopy(k);
  return mosaic(k);
}
