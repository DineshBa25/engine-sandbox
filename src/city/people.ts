import type { Point } from "./plan";
import type { City } from "./scenery";
import { carriesUmbrella } from "./weather/umbrellas";
import { dogs, residentScale } from "./residents/dogs";
import { characters } from "./residents/geometry";
import { portraits } from "./residents/portrait";
import { bicycles } from "./cycling/render";
import { menu, type Drink } from "./coffee";
import { isCan } from "./architecture/marketGoods";
import { perform, type Act } from "./festival/players";
export { dogPosition } from "./residents/dogs";

export type Resident=Point & {
  id:number; facing:number; walking:boolean;
  seated?:boolean; typing?:boolean; dog?:boolean; coffee?:boolean; speaking?:boolean; barista?:boolean;
  running?:boolean; height?:number; shirt?:string; look?:number;
  stridePhase?:number; serving?:number; drink?:Drink; phone?:boolean; book?:boolean; parcel?:boolean;
  mechanic?:boolean; repairHeight?:number; sheltered?:boolean; cook?:number;
  act?:Act; rhythm?:number;
};

const coats=["#c45038","#3f7185","#b28753","#eaa63a","#3a435b","#447452","#e9d6ac","#aa4463","#398b92","#766891"];
const skin=["#905237","#f4c7a2","#c68759","#633c32","#d99970","#ebb497"];
const pants=["#273547","#585c54","#456283","#48373b","#b7a28c"];
const cream="#ffeedc", ink="#1a2028";

export function crowd(city:City,interior=false) {
  const {front}=city;
  const model=characters(city,interior);
  const {anchor,part,limb,box,ball,tube,torso,umbrellas,shadows}=model;
  const {dog,looseDog,tennisBall}=dogs(model);
  const portrait=portraits(model);
  const cyclists=bicycles(model,portrait);

  function parasol(id:number,hip:number,hand:number,wrist:number,near:boolean) {
    const y=hip+1.04;
    limb(ink,hand+.014,wrist-.098,-.24,.092,y+.277,-.102,.026);
    part(umbrellas,coats[(id*7+3)%coats.length],.092,y,-.102,1,1,1);
    if(near) {
      limb(ink,hand+.047,wrist-.126,-.256,hand-.036,wrist-.123,-.256,.038);
      limb(ink,hand-.036,wrist-.123,-.256,hand-.039,wrist-.063,-.256,.038);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        limb(ink,.13,y-.062,-.16,.092+.613*Math.cos(a),y,-.102+.613*Math.sin(a),.012);
      }
    }
  }

  function draw(person:Resident,time:number,near:boolean,alert=false) {
    const {id,x,z,seated,dog:pet,coffee,walking,speaking,barista,running,serving}=person;
    const cook=person.cook;
    const uniform=barista || cook!==undefined;
    const coat=uniform ? "#f8eddb" : person.shirt ?? coats[id%coats.length];
    const denim=pants[Math.floor(id/4)%pants.length], face=skin[Math.floor(id/3)%skin.length];
    const size=seated || uniform || (person.act && person.act!=="dance") ? 1:residentScale(id);
    const t=time+id*3.34;
    const cycle=person.stridePhase ?? t*(running ? 11:6.2);
    const gait=walking ? Math.sin(cycle):0;
    const beat=person.rhythm??0;
    const bob=person.act ? -.024+.035*Math.cos(beat*2):walking ? .035*(1-gait*gait):.006*Math.sin(3*t);
    const crouch=person.repairHeight===undefined ? 0:Math.max(0,1.08-person.repairHeight);
    const hip=(person.typing ? .724:seated ? .54:.883)+bob-crouch*.68;
    const covered=carriesUmbrella(person,front.rain.value);
    const breadth=.92+(id%5)*.042;
    const y=person.height??.125;
    const sip=coffee && !walking && !speaking && !person.look ? Math.max(0,Math.sin(t*.81))**7:0;
    const apron=cook!==undefined ? "#124566":barista ? menu[person.drink??"house"].sleeve:undefined;
    const jacket=!apron && !running && id%3!==2;
    const shoulder=.19*breadth;
    anchor(x,y,z,person.facing,size);
    part(shadows,ink,0,.014,0,.62,.05,.7);
    part(torso,coat,0,hip,0,breadth,1,breadth);
    part(tube,face,0,hip+.568,0,.139,.137,.135);
    part(ball,denim,-.006,hip-.014,0,.286,.214,.357);
    if(near) {
      part(tube,jacket ? coat:ink,0,hip+.527,0,.204,.051,.198);
      if(person.mechanic) {
        for(const u of [.18,.28]) part(model.band,cream,0,hip+u,0,breadth,1,breadth);
        for(const s of [-1,1]) limb(cream,.149*breadth,hip+.28,s*.108,.106*breadth,hip+.498,s*.108,.034);
        part(box,ink,.158*breadth,hip+.373,.082,.034,.083,.061);
      } else if(apron) {
        part(box,apron,.143*breadth,hip+.171,0,.042,.584,.307);
        part(box,"#103b34",.169*breadth,hip+.074,0,.009,.124,.207);
        part(box,cream,.169*breadth,hip+.368,-.057,.01,.05,.105);
        part(box,"#e3ae3e",.172*breadth,hip+.365,-.084,.011,.031,.026);
        for(const s of [-1,1]) limb(apron,.164*breadth,hip+.446,.119*s,.027,hip+.532,.11*s,.033);
      } else if(jacket) {
        part(tube,ink,0,hip+.01,0,.305*breadth,.032,.399*breadth);
        limb(ink,.141*breadth,hip+.021,0,.155*breadth,hip+.342,0,.01);
        limb(ink,.155*breadth,hip+.342,0,.111*breadth,hip+.501,0,.01);
        part(box,cream,.152*breadth,hip+.388,.071,.015,.023,.043);
      } else {
        for(const u of [.312,.356]) part(model.band,cream,0,hip+u,0,breadth,1,breadth);
      }
      if(!person.act && !uniform && !seated && !running && id%3===0) {
        part(ball,"#844b36",-.17,hip+.273,0,.211,.461,.339);
        part(box,"#623926",-.266,hip+.164,0,.066,.143,.248);
        for(const s of [-1,1]) {
          limb("#4b3530",-.16,hip+.421,s*.13,.038,hip+.493,s*.144,.058);
          limb("#4b3530",.038,hip+.493,s*.144,.117,hip+.229,s*.123,.051);
        }
      }
    }
    const tilt=person.look ?? (walking ? .051*Math.sin(t*2):.119*Math.sin(t*1.3));
    if(near) anchor(x,y,z,person.facing+tilt,size);
    portrait(id,t,hip+.721+(speaking ? .008*Math.sin(t*6):0),face,coat,near,speaking,uniform);
    if(near) anchor(x,y,z,person.facing,size);
    const play=person.act && perform(model,person.act,beat,hip,id);
    for(const s of [-1,1]) {
      const stride=person.act==="dance" ? .087*Math.sin(beat)*s:(running ? .424:.302)*gait*s;
      const forward=walking ? Math.max(0,s*Math.cos(cycle)):0;
      const sole=.063+(running ? .21:.095)*forward;
      const knee=seated ? .383:stride*.48+.046+crouch*.59+forward*(running ? .201:.135);
      const lift=person.typing ? .658:seated ? .459:hip*.514+forward*(running ? .161:.048);
      const foot=seated ? .446:stride;
      limb(denim,0,hip,.092*s,knee,lift,.092*s,.165);
      limb(running ? face:denim,knee,lift,.092*s,foot,sole,.092*s,.125);
      const shoe=id%3 && !running ? ink:cream;
      part(ball,shoe,foot+.051,sole,.092*s,.278,.137,.148);
      if(near) {
        part(ball,denim,knee,lift,.092*s,.157,.154,.157);
        part(box,shoe===ink ? cream:ink,foot+.048,sole-.046,.092*s,.232,.029,.123);
        if(running) part(tube,cream,foot,sole+.06,.092*s,.131,.117,.132);
      }

      const raised=covered && s===-1;
      const gesture=(speaking && s===-1 || alert) && !walking && !raised && !barista;
      const presenting=serving!==undefined && s===1;
      const holding=coffee && s===1 || presenting;
      const reading=person.phone && s===1;
      const leash=pet && s===1;
      const reach=presenting ? Math.max(0,(serving-.48)/.52):0;
      const target=person.repairHeight===undefined ? undefined:person.repairHeight/size;
      const ratchet=target!==undefined;
      const stroke=Math.sin(t*6.2);
      const targetHand=cook!==undefined ? [.31+.285*cook,hip+.181-.148*cook,s*.217]:
        person.typing ? [.483+.017*Math.cos(t*5+s),hip+.301+.013*Math.sin(t*14+s),s*.134]:
        person.parcel ? [.337,hip+.218,s*.161]:person.book ? [.402,hip+.323,s*.164]:play?.(s);
      const hand=targetHand ? targetHand[0]:ratchet ? .35+.025*stroke:reading ? .363:raised ? .235:presenting ? .313+.175*reach:gesture ? .385:
        holding ? seated ? .403-.19*sip:.318-.105*sip:leash ? .23:seated || barista ? .324:.093-stride*.78;
      const wrist=targetHand ? targetHand[1]:ratchet ? target+.068+(s===1 ? stroke*.068:0):
        hip+(raised ? .41:presenting ? .356+.107*Math.sin(serving*Math.PI):
        gesture ? .456+.066*Math.sin(t*5):holding ? seated ? .389+.19*sip:.273+.306*sip:
        leash ? .064:barista ? .335:reading ? .427:seated ? .114:running ? .237:-.044+Math.abs(stride)*.22);
      const side=targetHand ? targetHand[2]:s*(ratchet ? .13:raised ? .24:leash ? .273:holding ? .233-.172*sip:reading ? .092:seated ? .187:.244);
      const elbow=play || cook!==undefined ? hand*.39:.047-stride*.58+(.11*sip+.104*reach)*(s===1 ? 1:0);
      const elbowY=play ? (hip+.42+wrist)*.5-.127:hip+.191+.105*(s===1 ? sip:0);
      limb(coat,0,hip+.437,s*shoulder,elbow,elbowY,s*.252,.132);
      limb(jacket ? coat:face,elbow,elbowY,s*.252,hand,wrist,side,.095);
      part(ball,person.mechanic ? ink:face,hand,wrist,side,.099,.122,.094);
      if(near && ratchet && s===1) {
        limb("#bdc5cc",hand-.073,wrist+.036,side,.543,target,side,.034);
        limb("#df4224",hand-.073,wrist+.036,side,hand+.052,wrist-.01,side,.047);
        part(ball,"#d9dfe4",.543,target,side,.079,.077,.057);
      }
      if(near) {
        part(ball,coat,0,hip+.44,s*shoulder,.135,.141,.131);
        part(ball,coat,elbow,elbowY,s*.252,.119,.116,.121);
        if(holding || raised) part(ball,face,hand+.033,wrist+.025,side-.034*s,.041,.063,.043);
      }
      if(raised) parasol(id,hip,hand,wrist,near);
      if(reading && near) {
        part(box,ink,hand+.02,wrist+.059,side-.042,.012,.16,.08,-.36);
        part(box,"#92d9e6",hand+.013,wrist+.062,side-.042,.004,.144,.069,-.36);
        part(box,"#51616e",hand+.043,wrist+.12,side-.064,.01,.026,.022,-.36);
        part(ball,face,hand-.011,wrist+.055,side-.032,.027,.062,.031);
      }
      if(holding) {
        const angle=sip*.64,cx=hand+.042-.049*sip,cz=side-.057;
        const sleeve=menu[person.drink??"house"].sleeve;
        if(isCan(person.drink)) {
          part(tube,"#b8cace",cx,wrist+.026,cz,.066,.122,.066,angle);
          part(tube,sleeve,cx,wrist+.026,cz,.067,.105,.067,angle);
        } else {
          part(tube,cream,cx,wrist+.026,cz,.102,.158,.102,angle);
          part(tube,ink,cx-.086*Math.sin(angle),wrist+.026+.086*Math.cos(angle),cz,.111,.023,.111,angle);
          part(tube,sleeve,cx,wrist+.026,cz,.108,.064,.108,angle);
        }
      }
    }
    if(person.parcel) {
      part(box,"#bc7541",.326,hip+.222,0,.251,.195,.299);
      part(box,cream,.326,hip+.222,0,.254,.201,.046);
    }
    if(person.book) {
      for(const side of [-1,1]) {
        part(box,"#99372e",.412,hip+.396,side*.091,.028,.253,.18,-.626);
        part(box,cream,.386,hip+.416,side*.09,.039,.238,.165,-.626);
        if(near) for(let i=0;i<5;i++)
          part(box,"#917967",.329+i*.018,hip+.393+i*.025,side*.09,.01,.005,.125,-.626);
      }
    }
    if(pet) dog(id,t,gait,alert);
  }
  return {begin:model.begin,draw,cyclists,looseDog,tennisBall,finish:model.finish};
}
