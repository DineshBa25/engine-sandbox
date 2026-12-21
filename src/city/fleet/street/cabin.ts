import * as T from "three";
import { driverAnchor } from "../interiors";
import { circle,panels,type P } from "../panels";
import { mix,offset,sample,type Shell } from "./coachwork";

export function cabin(root:T.Group,s:Shell) {
  const {kind,skin,solo,spec,m}=s;
  const [x,y,z]=driverAnchor[kind];
  const vintage=kind==="camper" || kind==="classic",ev=kind==="electric";
  const low=kind==="classic",truck=kind==="express";
  const height=low ? .69:truck ? .789:.754;
  for(const u of [x,...spec.seats]) {
    const chair=(a:number,b:number,l:number,w:number)=>circle(12,(cx,cz)=>
      [a+l*Math.sign(cx)*Math.sqrt(Math.abs(cx)),b,z+w*Math.sign(cz)*Math.sqrt(Math.abs(cz))]);
    const rear=u!==x,top=y+(rear ? height-.076:height);
    skin.solid(m.leather,[chair(u-.049,y-.144,.187,.203),chair(u-.046,y-.031,.252,.24),chair(u-.055,y,.225,.223)]);
    skin.solid(m.leather,[chair(u+.155,y-.059,.061,.225),chair(u+.184,top-.422,.087,.243),
      chair(u+.23,top-.267,.071,.21),chair(u+.237,top-.209,.056,.161)]);
    skin.solid(m.leather,[chair(u+.244,top-.182,.06,.113),chair(u+.244,top-.036,.079,.139),chair(u+.242,top,.059,.122)]);
    for(const sign of [-1,1]) {
      const k=z+.19*sign;
      skin.rod(m.leather,[u+.107,y+.04,k],[u+.168,top-.283,k],.046,.039,9);
      skin.rod(m.steel,[u+.238,top-.23,z+.061*sign],[u+.238,top-.151,z+.061*sign],.011);
      skin.rod(m.pad,[u-.26,y+.007,k],[u+.064,y+.006,k],.007);
    }
    for(let j=0;j<6;j++) skin.rod(m.pad,[u+.091+j*.01,y+.076+j*.056,z-.133],
      [u+.091+j*.01,y+.076+j*.056,z+.133],.005);
  }
  const panel=x-.537,h=s.waist(s.from)-.108,w=s.width(x)-.104;
  const dash=(u:number,v:number):P[]=>[[u,v,0],[u,v-.001,w*.68],[u+.023,v-.036,w]];
  skin.surface(m.pad,[dash(s.from-.03,h+.012),dash(panel-.156,h+.047),dash(panel-.018,h+.037),
    dash(panel+.038,h-.014),dash(panel+.028,h-.19),dash(panel-.024,h-.238)]);
  skin.surface(m.dark,sample(10,t=>offset(s.top(s.from,t),.005,-.035,0))
    .map(p=>[p,[panel-.045,h-.037,p[2]*.979]]));
  solo.box(vintage ? m.oak:m.black,panel+.039,h-.045,0,.029,.087,w*1.91);
  solo.box(m.alloy,panel+.057,h-.092,0,.009,.008,w*1.91);
  for(let i=0;i<5;i++) skin.box(m.steel,panel+.063,h-.068+.012*i,w-.132,.013,.006,.127);
  for(const [i,d] of [-1,1].entries()) {
    const dial=(r:number,depth:number)=>circle(22,(u,v)=>[panel+depth,h+.007+u*r,z+d*.083+v*r]);
    solo.solid(m.black,[dial(.084,.023),dial(.078,.104)]);
    solo.surface(m.chrome,[dial(.077,.106),dial(.07,.106)],true);
    for(let j=-5;j<=5;j++) {
      const a=j*.454;
      solo.rod(m.ivory,[panel+.111,h+.007+.057*Math.cos(a),z+d*.083+.057*Math.sin(a)],
        [panel+.111,h+.007+.066*Math.cos(a),z+d*.083+.066*Math.sin(a)],.0019,.0019,4);
    }
    solo.rod(m.red,[panel+.113,h+.007,z+d*.083],[panel+.113,h+.041,z+d*.083+(i?.036:-.044)],.004);
  }
  if(vintage) {
    solo.box(m.chrome,panel+.065,h-.051,0,.053,.073,.256);
    solo.box(m.black,panel+.096,h-.045,0,.009,.043,.159);
    for(let i=0;i<8;i++) solo.box(m.ivory,panel+.101,h-.036,i*.02-.07,.006,.018,.003);
  } else {
    solo.box(m.black,panel+.065,h+.047,0,.063,.176,ev ? .42:.293);
    solo.box(m.lens,panel+.1,h+.047,0,.009,.152,ev ? .396:.267);
    for(let i=0;i<4;i++) for(let j=0;j<3;j++)
      solo.box(i===j ? m.signal:m.steel,panel+.109,h+.043+.043*(j-1),.056*(i-1.5),.004,.028,.044);
  }
  skin.box(m.steel,panel+.061,h-.138,.09,.031,.039,.04);
  const level=y+(truck ? .205:.315),cx=x-.34;
  solo.rod(m.black,[panel,h-.067,z],[cx,level,z],.047);
  const wheel=new T.Group();
  wheel.name="SteeringWheel";
  wheel.position.set(cx,level,z);
  wheel.rotation.z=truck ? .69:.27;
  root.add(wheel);
  const wheelSkin=panels();
  wheelSkin.single();
  const ring=Array.from({length:29},(_,i)=>{
    const a=Math.PI*i/14;
    return circle(7,(u,v)=>[.017*u,(.167+.017*v)*Math.cos(a),(.167+.017*v)*Math.sin(a)]);
  });
  wheelSkin.surface(vintage ? m.oak:m.black,ring,true);
  for(const a of [0,Math.PI,1.5*Math.PI]) {
    const spoke=(d:number,w:number,rise:number):P=>[rise,d*Math.sin(a)+w*Math.cos(a),d*Math.cos(a)-w*Math.sin(a)];
    const lip=(d:number,w:number):P[]=>[spoke(d,w,.019),spoke(d,-w,.019),spoke(d,-w,-.015),spoke(d,w,-.015)];
    wheelSkin.solid(vintage ? m.chrome:m.pad,[lip(.041,.035),lip(.112,.027),lip(.164,.021)]);
    if(!vintage && a<=Math.PI) {
      wheelSkin.box(m.black,.022,0,Math.cos(a)*.098,.009,.047,.059);
      for(let i=-1;i<=1;i++) wheelSkin.box(m.alloy,.029,i*.012,Math.cos(a)*.098,.004,.004,.024);
    }
  }
  wheelSkin.solid(m.black,[-.038,.032].map(d=>circle(14,(c,b)=>[d,c*.058,b*.069])));
  wheelSkin.box(m.alloy,.036,0,0,.008,.017,.039);
  wheelSkin.build(wheel);
  if(!truck) {
    solo.box(m.pad,x-.082,y-.081,0,.799,.214,.196);
    solo.rod(m.steel,[x-.258,y,0],[x-.224,y+.158,0],.012);
    solo.box(m.black,x-.224,y+.152,0,.053,.049,.051);
  }
  for(const side of [-1,1]) {
    const lower=(u:number)=>offset(s.top(s.from,u*side),.002,.01,0);
    solo.rod(m.black,lower(.09),lower(.697),.009);
    solo.rod(m.black,lower(.344),lower(.811),.006);
  }
  const high=spec.sections.find(p=>p[2]>p[1])!;
  const mx=mix(x,high[0],.79),my=high[2]-.127;
  solo.rod(m.black,[mx,my,0],[high[0],high[2]-.012,0],.013);
  solo.box(m.black,mx,my,0,.054,.074,.241);
  solo.box(m.mirror,mx+.028,my,0,.004,.062,.223);
}
