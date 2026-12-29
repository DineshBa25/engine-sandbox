import * as T from "three";
import type {model} from "../../city/harbor/model";
import {axis,shadow,silver,steel,type V} from "../jet/shape";
import {rearPin,section,skin,trackDrop} from "./wingPlan";
import {flapArc,flapCrown} from "./flapProfile";
import {railHeight,rollerHeight,rollerRadius,rollerStations,slope} from "./flapLinkage";

type Batch=ReturnType<typeof model>;
type Pt=[number,number];
const primer="#617a7e",gunmetal="#344859",bronze="#b87937",bright="#ebeff1";

export function trackBeam(fixed:Batch,b:Batch,pivot:V,t:number,run:number,detail?:Batch){
  const [x,y,z]=pivot;
  // Each shop dimension below is in section coordinates. Bearings and
  // machined shoulders have their own contour on the open inspection side.
  const at=(u:number,h:number,w=0):V=>[x+u*t,y+h*t,z+w*t];
  function collar(batch:Batch,color:string,u:number,h:number,profile:Pt[],n=16){
    batch.addOwned(axis(profile.map(([w,r])=>[w*t,r*t]),n).rotateY(-Math.PI/2),color,at(u,h));
  }
  function bolt(batch:Batch,u:number,h:number,w:number,r:number){
    collar(batch,gunmetal,u,h,[[w-.004,r*1.46],[w+.012,r*1.46],[w+.014,r*.88]],12);
    collar(batch,bright,u,h,[[w+.011,r],[w+.03,r],[w+.034,r*.82],[w+.034,0]],6);
  }
  function web(batch:Batch,color:string,pts:Pt[],w:number,width:number,holes:[number,number,number?][]=[]){
    const shape=new T.Shape(pts.map(([a,h])=>new T.Vector2(a,h)));
    for(const [u,r,v=0] of holes){
      const cut=new T.Path();
      cut.absarc(u,v,r,0,Math.PI*2);
      shape.holes.push(cut);
    }
    const g=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,curveSegments:6});
    batch.addOwned(g.scale(t,t,t),color,at(0,0,w-width*.5));
  }
  const scale=run/t;
  function mount(ax:number,ay:number,external:boolean){
    const end=run/t-.09;
    const from=-.553,to=(u:number)=>railHeight-u*trackDrop;
    const edge:Pt[]=[[-1.94,-.48],[-1.82,-.48],[-1.82,-.729],[-.828,-.729],[from,to(from)],[end,to(end)],
      [end,to(end)-.111],[from,to(from)-.142],[-.822,-.812],[-1.94,-.812]];
    // Pick up the forward spar foot below the crank's swept arc.
    web(fixed,gunmetal,edge,0,.102);
    for(const sign of [-1,1]){
      const strip=(u:number)=>at(u,to(u)-.022,sign*.109);
      const mid=(from+end)*.5;
      fixed.addOwned(new T.BoxGeometry((end-from)*slope*t,.044*t,.101*t).rotateZ(-Math.atan(trackDrop)),
        steel,strip(mid));
      fixed.span(primer,at(-1.884,-.738,sign*.115),at(-1.884,-.394,sign*.115),.086*t);
    }
    collar(fixed,shadow,ax,ay,[[-.19,0],[-.19,.143],[.19,.143],[.19,0]],detail ? 24:9);
    if(external){
      const a=rearPin.foot*scale,h=rearPin.base*scale;
      web(fixed,primer,[[.37*scale,to(.37*scale)-.058],[end,to(end)-.03],[a+.061,h+.038],
        [a-.032,h-.051],[a-.133,h+.006]],0,.094);
      collar(fixed,gunmetal,a,h,[[-.124,.061],[.124,.061],[.124,0]],detail ? 15:7);
      if(detail){
        detail.span(steel,at(.45*scale,to(.45*scale)-.101,.055),at(a-.082,h+.052,.055),.029*t);
        bolt(detail,a,h,.125,.039);
      }
    }
    if(!detail)return;
    // Cast gearbox flange, output shaft, and the flanged rail below.
    web(detail,primer,[[-1.94,-.74],[-1.94,.222],[-.852,.222],[-.86,-.098],[-1.64,-.74]],-.194,.06);
    collar(detail,primer,ax,ay,[[.166,.174],[.191,.174],[.201,.164],[.201,.106],[.214,.106],[.219,.095],[.219,.063]],32);
    collar(detail,gunmetal,ax,ay,[[.201,.069],[.241,.069],[.246,.061],[.246,0]],24);
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5;
      bolt(detail,ax+.137*Math.cos(angle),ay+.137*Math.sin(angle),.201,.014);
    }
    bolt(detail,ax,ay,.246,.04);
    const line=(u:number,h:number)=>at(u,to(u)+h,.102);
    detail.span(shadow,line(from,-.094),line(end,-.094),.032*t);
    detail.span(steel,at(-1.91,-.804,.074),at(-.812,-.804,.074),.03*t);
    for(const u of [-1.875,-1.68,-1.43,-1.18,-.93])bolt(detail,u,-.768,.05,.013);
    for(let u=from+.08;u<end-.03;u+=.134)bolt(detail,u,to(u)-.077,.05,.011);
    for(const u of [from+.006,end-.006]){
      detail.box(bronze,at(u,to(u)+.018),.032*t,.092*t,.314*t);
    }
  }
  function arm(length:number){
    for(const sign of [-1,1]){
      if(!detail || sign<0){
        b.box(steel,at(length*.5,0,sign*.101),length*t,.108*t,.062*t);
        continue;
      }
      const outline:Pt[]=[[-.037,.079],[.075,.104],[.83*length,.072],[length,.085],[length+.051,.053],
        [length+.051,-.053],[length,-.085],[.83*length,-.072],[.075,-.104],[-.037,-.079]];
      web(b,"#8ea9b8",outline,.108,.064,[[.257,.045],[.401,.038],[.522,.029]]);
      for(const sign of [-1,1]){
        detail.span(silver,at(.068,sign*.094,.141),at(length-.058,sign*.066,.141),.019*t);
      }
      collar(detail,bronze,length,0,[[.135,.081],[.155,.081],[.165,.071],[.165,.045]],18);
      bolt(detail,length,0,.166,.043);
    }
  }
  function rod(length:number){
    if(!detail)return;
    const bands=detail;
    for(const end of [0,length]){
      const s=end ? -1:1;
      const sleeve=(w:number,l:number,r:number,color:string)=>{
        bands.addOwned(axis([[w,r],[w+l,r],[w+l,.042]],16),color,pivot);
      };
      sleeve(end+s*.123-.017,.034,.066,gunmetal);
      sleeve(end+s*.187-.022,.044,.053,bright);
      sleeve(end+s*.248-.007,.014,.049,bronze);
    }
    collar(detail,bronze,0,0,[[.152,.076],[.176,.076],[.184,.061],[.184,.044]]);
    bolt(detail,0,0,.192,.034);
  }
  function shoe(){
    const fore=rollerStations[0],aft=rollerStations[1];
    // The yoke pivots at the flap hinge. Neither axle turns with the skin.
    const foot=(u:number)=>rollerHeight(u);
    for(const sign of [-1,1]){
      const k=sign*.092;
      if(detail){
        const plate:Pt[]=[[fore-.051,foot(fore)-.032],[fore-.054,foot(fore)+.044],
          [-.061,.058],[.048,.052],[.072,-.014],[aft+.061,foot(aft)+.03],[aft+.05,foot(aft)-.035]];
        web(b,"#719399",plate,sign*.045,.045);
        detail.span(silver,at(fore-.022,foot(fore)+.036,k),at(-.024,.013,k),.022*t);
        detail.span(silver,at(aft+.041,foot(aft)+.041,k),at(.031,.01,k),.022*t);
      }else b.span(steel,at(-.31,-.537,k),at(0,0,k),.078*t);
    }
    b.addOwned(new T.BoxGeometry(.326*t,.073*t,.136*t).rotateZ(-Math.atan(trackDrop)),gunmetal,at(-.313,foot(-.313)));
    if(detail){
      collar(b,gunmetal,0,0,[[-.14,.095],[.146,.095],[.155,.087],[.155,.061]],20);
      collar(detail,bronze,0,0,[[.149,.073],[.178,.073],[.182,.067],[.182,.036]],20);
      bolt(detail,0,0,.182,.037);
      for(const [u,h] of [[-.21,-.31],[-.296,-.435]]){
        collar(detail,gunmetal,u,h,[[.061,.037],[.072,.037],[.073,0]]);
      }
    }
  }
  function roller(){
    const r=rollerRadius;
    // Both treads share one axle and roll on the two bright strips.
    for(const sign of [-1,1]){
      const mid=sign*.114;
      collar(b,steel,0,0,[[mid-.042,0],[mid-.042,r],[mid+.042,r],[mid+.042,0]],detail ? 18:7);
    }
    if(!detail)return;
    collar(detail,gunmetal,0,0,[[.151,.061],[.171,.061],[.176,.054],[.176,.026]],24);
    collar(detail,bronze,0,0,[[.173,.032],[.185,.032],[.188,.027],[.188,.018]]);
    bolt(detail,0,0,.19,.015);
    detail.box("#ffcf61",at(.044,0,.179),.021*t,.012*t,.009*t);
    for(let i=1;i<6;i++){
      const a=i*Math.PI/3;
      collar(detail,silver,.044*Math.cos(a),.044*Math.sin(a),[[.171,.005],[.18,.005],[.18,0]],7);
    }
  }
  function lug(u:number,h:number){
    // Pick up the flap rib on both sides of the aft bearing.
    web(b,gunmetal,[[u-.193,-.116],[u+.087,-.118],[u+.061,h-.039],
      [u-.049,h-.047]],0,.09);
    collar(b,steel,u,h,[[-.123,.055],[.126,.055],[.126,0]],detail ? 16:7);
    if(!detail)return;
    bolt(detail,u,h,.129,.034);
    // The rib is inside the cut skin. Follow the same taper as the
    // flap and stop just short of its trailing edge.
    const s=section(-z);
    // Offset the web inside the actual moving profile. A full airfoil
    // here would poke through the recessed crown and the fixed lip.
    const inset=([px,py]:V):Pt=>{
      const centre=-.48*(px-x)/(s[2]-s[1]);
      return [(px-x)/t,centre+.9*((py-y)/t-centre)];
    };
    const bottom=[.834,.857,.915,.963,.991].map(u=>inset(skin(s,u,-1,-1)));
    const top=[...flapCrown(s,-1),...[.915,.963,.991].map(u=>skin(s,u,-1))].map(inset);
    const arc=flapArc(s,-1,true).slice(1,-1).map((p):Pt=>{
      const [a,h]=inset(p);
      return [top[0][0]+(a-top[0][0])*.93,h];
    });
    function height(points:Pt[],u:number){
      const i=points.findIndex(([px])=>px>u),[a,ha]=points[i-1],[b,hb]=points[i];
      return ha+(hb-ha)*(u-a)/(b-a);
    }
    const holes:[number,number,number][]=[[.47,.191,-.011],[1.033,.148,-.03],[1.565,.09,-.036],[2.005,.067,-.056]];
    web(detail,"#698485",[...bottom,...top.slice().reverse(),...arc],-.033,.049,holes);
    for(const [u,r,h] of holes){
      collar(detail,steel,u,h,[[-.01,r],[.007,r],[.012,r+.019],[.005,r+.03],[-.012,r+.03]],22);
    }
    for(const u of [.19,.77,1.31,1.82,2.17]){
      bolt(detail,u,height(top,u)-.032,-.01,.012);
      bolt(detail,u,height(bottom,u)+.032,-.01,.012);
    }
  }
  function rearLink(){
    const d=rearPin.length*scale;
    for(const sign of [-1,1]){
      const mid=sign*.083;
      if(detail && sign>0){
        web(b,"#afbec6",[[0,-.084],[d,-.07],[d,.07],[0,.084]],mid,.057,
          [[.23*d,.042],[.49*d,.038],[.75*d,.034]]);
        for(const u of [0,d])collar(detail,bronze,u,0,[[.054,.084],[.113,.084],[.12,.073],[.12,.045]],18);
      }else b.box(steel,at(.5*d,0,mid),d*t,.098*t,.057*t);
    }
  }
  return {mount,arm,rod,shoe,roller,lug,rearLink};
}
