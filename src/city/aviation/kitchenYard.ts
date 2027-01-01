import * as T from "three";
import {seeded,type Pose,type obstacles} from "../plan";
import type {Lighting} from "../lighting";
import type {Encounter} from "../sidewalks";
import type {Batch} from "./bayPavement";
import type {sprays} from "./foliage";
import {fieldRise,homesteads,waterButt} from "./farmGround";
import {pathLights,walkFlowers} from "./kitchenWalk";
import {borderWalk,roseSeat} from "./roseWalk";

const {x:mid,z:back}=waterButt;
const timber="#845631",cap="#c18b54",iron="#263d39",edge="#566762",cream="#f5e6c5";
const sill=[-5.08,-1.28];

// Shared near-house details. +Z is away from the front door even at
// the farms on the other side of the lane.
export function kitchenYard(b:Batch){
  const board=(tone:string,x:number,y:number,z:number,w:number,h:number,d:number)=>
    b.box(tone,[x,y,z],w,h,d);
  // Returns cover both exposed ends of the siding. The trellis stands
  // clear of the boards, leaving a slot behind the vines for air.
  for(const sign of [-1,1]){
    const end=mid+sign*3.7,face=end+sign*.19;
    board(cream,end,2.05,9.705,.165,2.99,.322);
    board(cream,end,2.04,4.876,.165,2.98,.175);
    board(cream,end,3.475,7.29,.15,.152,4.9);
    board(iron,end+sign*.055,4.01,7.2,.132,.524,.745);
    for(let k=-2;k<=2;k++)board(edge,end+sign*.135,4.01+k*.093,7.2,.06,.039,.688);
    for(const s of [-1,1]){
      board(timber,face,1.68,7.27+s*1.63,.116,2.61,.133);
      board(cap,face,2.975,7.27+s*1.63,.145,.072,.163);
    }
    for(let j=-4;j<=4;j++){
      const z=7.27+j*.336;
      board("#9b663e",face,1.63,z,.054,2.28,.058);
    }
    for(let j=0;j<8;j++)board(j%2 ? cap:"#b68654",face+sign*.039,.53+j*.318,7.27,.035,.06,3.25);
    board(timber,face,2.82,7.27,.118,.116,3.39);
    const u=face+.25*sign;
    board("#37271b",u,.084,7.27,.73,.472,3.71);
    for(const s of [-1,1]){
      for(let j=-1;j<3;j++)board(j===2 ? cap:timber,u+s*.37,.074+j*.13,7.27,.06,.123,3.83);
      board(timber,u,.106,7.27+s*1.88,.731,.473,.069);
      for(const t of [-1,1])board(iron,u+.411*s,.157,7.27+t*1.69,.021,.42,.118);
    }
  }
  for(const x of sill){
    board(cream,x,2.984,9.87,1.87,.095,.19);
    board("#ad9e83",x,1.529,9.905,1.829,.104,.29);
    board("#603823",x,1.281,10.047,1.698,.34,.446);
    board("#2a2314",x,1.46,10.047,1.645,.033,.414);
    board(timber,x,1.247,10.28,1.7,.168,.052);
    board(cap,x,1.412,10.275,1.776,.092,.081);
    for(const s of [-1,1]){
      board("#215247",x+1.067*s,2.27,9.868,.334,1.52,.108);
      board(iron,x+s*.664,1.08,10.014,.078,.074,.462);
      b.span(iron,[x+s*.664,1.054,10.233],[x+s*.664,.732,9.81],.058);
    }
  }
  // Follow the end of the kitchen roof down to a screened rain barrel.
  board(iron,mid,3.096,10.354,8.21,.138,.153);
  board(edge,mid,3.165,10.435,8.268,.039,.047);
  for(let j=-4;j<=4;j++)board(edge,mid+j*.951,3.09,10.358,.058,.164,.177);
  board(iron,mid,2.918,10.35,.127,.42,.127);
  b.span(iron,[mid,2.735,10.35],[mid,2.391,10.027],.108);
  board(iron,mid,2.038,10.027,.11,.76,.11);
  for(const y of [1.753,2.331])board(edge,mid,y,9.963,.179,.057,.274);
  b.span(iron,[mid,1.689,10.027],[mid,1.574,back],.106);
  board(iron,mid,1.496,back,.104,.217,.107);
  board("#827969",mid,.132,back,.752,.552,.792);
  board("#a59a82",mid,.409,back,.78,.064,.815);
  const drum=(color:string,r:number,y:number,h:number)=>
    b.addOwned(new T.CylinderGeometry(r,r,h,20),color,[mid,y,back]);
  drum("#114944",.302,.902,.91);
  for(const y of [.466,.555,1.25,1.349])drum("#326960",.316,y,.039);
  // Sight glass on the front left. The brass brackets carry quarter
  // marks over the working depth rather than the full height of the tank.
  board(iron,mid-.121,.929,back+.292,.065,.716,.047);
  board("#92b1a6",mid-.121,.929,back+.319,.036,.651,.009);
  for(let j=0;j<=4;j++)
    board("#d4b47b",mid-.163,.608+.16*j,back+.326,.047,.012,.012);
  drum("#0e2426",.266,1.364,.018);
  for(let j=-4;j<=4;j++)for(const side of [-1,1]){
    const a=.055*j,l=2*Math.sqrt(.266**2-a*a);
    board(edge,mid+(side>0 ? a:0),1.375,back+(side<0 ? a:0),side>0 ? .01:l,.008,side<0 ? .01:l);
  }
  // Hose to the adjacent raised bed, above the maximum water level.
  b.span(iron,[mid+.28,1.304,back],[mid+.475,1.304,back],.051);
  b.span(iron,[mid+.475,1.304,back],[mid+.475,.355,back],.051);
  b.span(iron,[mid+.475,.355,back],[mid+.827,.281,back+.51],.051);
  board("#ab772b",mid,.584,back+.405,.063,.063,.252);
  board("#cd9f4d",mid,.537,back+.509,.072,.129,.079);
  board("#e2b769",mid,.644,back+.373,.042,.109,.051);
  board("#2f2114",mid,.021,back+.612,2.68,.295,.583);
  for(const s of [-1,1]){
    board(timber,mid,.039,back+.612+s*.313,2.81,.321,.056);
    board(cap,mid,.201,back+.612+s*.313,2.855,.046,.073);
    board(timber,mid+1.38*s,.039,back+.612,.071,.321,.57);
  }
}

export function kitchenPlants(brush:ReturnType<typeof sprays>){
  walkFlowers(brush);
  const rng=seeded(34170);
  for(const sign of [-1,1]){
    const x=mid+sign*4.035;
    for(let i=0;i<16;i++){
      const z=5.66+i*.214;
      const h=.38+1.64*(.5+.5*Math.cos(3.4*z+sign))+.46*rng();
      for(let j=0;j<h;j+=.285){
        const a=x+sign*rng()*.146,v=z+.165*Math.sin(j*4+z);
        const blossom=j>.3 && rng()<.3;
        brush.tuft(blossom ? 3:2,a,.295+j,v,.483+rng()*.32,.538,rng()*3,
          blossom ? "#ffd4c1":j<.43 ? "#92b77b":"#cce499",2);
      }
    }
    for(let j=0;j<8;j++)brush.tuft(j%3 ? 4:5,mid+sign*(.29+.132*j),.127,back+.632,.41,.23+.225*rng(),j,"#b7e6bf");
  }
  for(const x of sill)for(let i=-3;i<=3;i++)
    brush.tuft(i%3 ? 3:2,x+i*.23,1.371,10.179,.53,.42+.136*rng(),i,"#fff1cd");
}

// US 55 gallon barrel. Leave 10 gal below the tap and 5 gal for the
// overflow. Only water above the outlet is available to the gardener.
const capacity=40*3.785,catchment=7.4*3.05*.85;
export function rainGarden(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>){
  const plots=homesteads.map(h=>{
    borderWalk(h,solids);
    const x=h.x+mid,z=h.z+h.side*back;
    for(const [u,v] of pathLights){
      const a=h.x+u,c=h.z+h.side*v;
      solids.add(a,c,.18,.18,fieldRise(a,c)+.7);
    }
    solids.add(x,z,.85,.94,h.level+1.4);
    solids.add(x,z+h.side*.612,2.84,.717,h.level+.325);
    for(const side of [-1,1])
      solids.add(x+side*4.13,h.z+h.side*7.27,.879,3.84,h.level+2.94);
    for(const u of sill)solids.add(h.x+u,h.z+h.side*10.05,1.78,.54,h.level+1.63);
    return {h,x,z,litres:96,remaining:0,moisture:0};
  });
  // There is never more than one tap within reach. Reuse its moving
  // parts while each barrel keeps its own water balance.
  const tap=new T.Group();
  tap.name="South Inlet / rain barrel";
  root.add(tap);
  function part(name:string,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    m.name=name;
    m.position.set(x,y,z);
    m.receiveShadow=true;
    tap.add(m);
    return m;
  }
  const lever=part("Brass tap / handle","#be3218",0,.691,.373,.171,.025,.047);
  const jet=part("Rainwater / flow","#93d8ee",0,.316,.509,.023,.311,.023);
  const wet=part("Rainwater / damp soil","#160e08",0,.171,.612,2.675,.006,.561);
  const level=part("Rainwater / level","#235076",-.121,.608,.327,.031,.64,.008);
  let last:number|undefined;
  return (x:number,z:number,time:number,walker?:Pose):Encounter|undefined=>{
    const dt=last===undefined ? 0:T.MathUtils.clamp(time-last,0,.25);
    last=time;
    const rain=light.front.rain.value;
    // 14 mm/h over the rear half of the kitchen roof at full rain.
    const runoff=dt*14/3600*catchment*rain;
    tap.visible=false;
    let offer:Encounter|undefined;
    for(const p of plots){
      p.litres=Math.min(capacity,p.litres+runoff);
      const amount=Math.min(p.litres,p.remaining,dt*.52*Math.sqrt(p.litres/capacity));
      p.litres-=amount;
      p.remaining-=amount;
      if(p.litres<.01)p.remaining=0;
      p.moisture=T.MathUtils.clamp(p.moisture+amount/8+dt*(rain/54-1/720),0,1);
      const {h}=p,local=(z-p.z)*h.side;
      if(local< -1.8 || (x-p.x)**2+local**2>32**2)continue;
      tap.visible=true;
      tap.position.set(p.x,h.level,p.z);
      tap.scale.z=h.side;
      const running=p.remaining>0;
      level.scale.y=p.litres/capacity;
      level.position.y=.608+.32*level.scale.y;
      level.visible=p.litres>.01;
      lever.rotation.y=running ? Math.PI*.5:0;
      jet.visible=running;
      jet.scale.x=jet.scale.z=(.87+.087*Math.sin(time*31))*Math.sqrt(p.litres/capacity);
      wet.visible=p.moisture>.002;
      wet.scale.x=Math.sqrt(p.moisture);
      if(walker)offer=roseSeat(h,walker);
      if(!walker || Math.abs(walker.height-h.level)>.45 || (walker.z-p.z)*h.side<.64 ||
        Math.hypot(walker.x-p.x,walker.z-p.z-.373*h.side)>1.93)continue;
      offer={name:"Kitchen garden",x:p.x,z:p.z+.373*h.side,
        line:"Rain barrel · "+Math.floor(p.litres)+" L",reply:"",
        action:running ? "Close tap":p.litres<.5 ? "Check barrel":"Water herbs",
        use(){
          if(p.remaining>0){p.remaining=0;return "Tap closed";}
          if(p.litres<.5)return "Below the tap · Rain refills the barrel";
          p.remaining=Math.min(8,p.litres);
          return "Watering herbs · Up to 8 L";
        }};
    }
    return offer;
  };
}
