import type { Point } from "../plan";
import type { Characters } from "./geometry";
import type { Resident } from "../people";

const cream="#fff0d3",ink="#201e23";
export function residentScale(id:number) { return .91+(id%9)*.019; }
function dogLead(t:number) { return 1.04+.12*Math.sin(t*3); }

export function dogPosition(person:Resident,time:number) {
  const d=dogLead(time+person.id*3.34);
  const scale=residentScale(person.id);
  const c=Math.cos(person.facing),s=Math.sin(person.facing);
  return {x:person.x+scale*(d*c-.49*s),z:person.z+scale*(d*s+.49*c)};
}

const breeds=[
  {fur:"#c48846",ear:"#8c5029",size:1,patch:false,pointed:false},
  {fur:"#34333b",ear:"#1a1c21",size:.91,patch:true,pointed:true},
  {fur:"#efe0b8",ear:"#d19c59",size:.71,patch:false,pointed:true},
  {fur:"#f3dfc4",ear:"#613a27",size:.78,patch:true,pointed:false},
];

export function dogs({root,ball,tube,shadows,part,limb}:Characters) {
  function dog(id:number,t:number,walk:number,bark:boolean,loose=false,dip=0,carrying=false,jump=0) {
    const {fur,ear,size,patch,pointed}=breeds[Math.floor(id/3)%4];
    const k=loose ? 1:size;
    const x=loose ? 0:dogLead(t), z=loose ? 0:.49;
    const pitch=loose ? -.445*dip:bark ? .085 : .03*Math.sin(t*4);
    if(!loose) {
      const y=.48*k;
      limb("#b83021",.231,.946,.273,x*.6,(.946+y)*.5-.18,.37,.019);
      limb("#b83021",x*.6,(.946+y)*.5-.18,.37,x+.219*k,y,z,.019);
      root.multiply(frame.makeScale(k,k,k).setPosition(x,0,z));
    }
    part(shadows,ink,0,.016-jump,0,.98,.09,.55);
    part(ball,fur,0,.37,0,.84,.42,.34);
    part(ball,cream,.23,.36,0,.36,.41,.32);
    if(patch) part(ball,ear,-.1,.45,0,.521,.312,.353);
    for(const s of [-1,1]) {
      const reach=(loose ? .179:.096)*walk*s;
      for(const end of [-1,1]) {
        const px=end*.26;
        const h=.062+Math.max(0,reach*end)*.35;
        const knee=px+end*(reach*.51-.056);
        limb(fur,px,.36,s*.108,knee,.211,s*.108,.123);
        limb(fur,knee,.211,s*.108,px+end*reach,h,s*.105,.083);
        part(ball,cream,px+end*reach+.02,h,s*.105,.15,.116,.109);
      }
    }
    const wag=(bark ? .26:.12)*Math.sin(t*(bark ? 19:9));
    limb(fur,-.31,.45,0,-.516,.61,wag*.62,.094);
    limb(cream,-.516,.61,wag*.62,-.599,.698,wag,.065);
    limb(fur,.23,.387,0,.36,.592+pitch,0,.27);
    part(tube,"#c4332a",.259,.485,0,.327,.045,.348,-.27);
    part(ball,"#e3ae3e",.406,.411,0,.037,.065,.052);
    part(ball,fur,.36,.62+pitch,0,.382,.37,.35);
    part(ball,cream,.52,.57+pitch,0,.23,.17,.216);
    part(ball,ink,.611,.599+pitch,0,.093,.079,.118);
    for(const s of [-1,1]) {
      if(pointed) {
        limb(ear,.29,.714+pitch,s*.1,.255,.871+pitch,s*.155,.099);
        limb("#a4695a",.32,.743+pitch,s*.124,.292,.844+pitch,s*.155,.051);
      } else part(ball,ear,.264,.634+pitch,s*.149,.19,.29,.099,-.21);
      if(patch && s<0) part(ball,ear,.447,.675+pitch,s*.097,.129,.166,.126);
      part(ball,ink,.501,.666+pitch,s*.098,.046,.057,.047);
      part(ball,cream,.523,.677+pitch,s*.098,.012,.014,.012);
    }
    if(!carrying) part(ball,"#cd7768",.555,.49+pitch,0,.08,.109,.079);
  }
  const frame=root.clone();
  function looseDog(p:Point & {facing:number;gait:number;dip:number},id:number,time:number,carrying=false,jump=0) {
    root.makeRotationY(-p.facing).setPosition(p.x,.166+jump,p.z);
    dog(id,time,p.gait,true,true,p.dip,carrying,jump);
  }
  function tennisBall(p:Point & {height:number}) {
    root.identity().setPosition(p.x,.166,p.z);
    part(shadows,ink,0,.006,0,.13,.02,.13);
    part(ball,"#dcff15",0,p.height-.166,0,.116,.116,.116);
  }
  return {dog,looseDog,tennisBall};
}
