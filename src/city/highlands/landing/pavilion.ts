import * as T from "three";
import {model} from "../../harbor/model";
import {canvasMap} from "../../../aircraft/geometry";
import {ink,brass,white,oak,walnut,teal,linen,type House} from "../houseKit";
import {planter,ring,soft,turn,flowers,volumes,type Builder} from "../interiors/decor";
import {pier,stair,platform} from "./plan";
import {staircase} from "./stair";

const cedar="#925438",light="#ffdf9f",brine="#244552",slate="#346575";
type V=[number,number,number];
const {start,edge,tip,level:y,half,neck}=pier;
const z=stair.z;
const x=(start+edge)/2;

function floor(h:House,b:Builder,lit:Builder){
  function jetty(a:number,c:number,r:number){
    const count=Math.ceil((c-a)/.217);
    b.box(walnut,[(a+c)/2,y-.196,z],c-a,.288,r*2);
    for(let i=0;i<count;i++){
      const u=a+(i+.5)*(c-a)/count;
      b.box([oak,"#b47e52","#aa7652","#b57a4d"][i%4],[u,y-.017,z],(c-a)/count-.009,.108,r*2);
      for(const s of [-1,1])b.box(ink,[u,y+.039,z+s*(r-.32)],.024,.009,.023);
    }
    for(const s of [-1,1]){
      const d=z+s*(r-.138);
      b.box(walnut,[(a+c)/2,y-.172,d],c-a,.394,.325);
      lit.box(light,[(a+c)/2,y-.138,d+s*.165],c-a,.034,.037);
      for(let j=0;j<=4;j++){
        const u=a+.251+(c-a-.502)*j/4;
        if(r===half && s>0 && Math.abs(u-platform.x)<platform.walk+.27)continue;
        b.add(new T.CylinderGeometry(.135,.155,8,12),ink,[u,y-3.59,d]);
        for(const t of [y+.227,y+.276,y+.323])ring(b,"#e6c494",[u,t,d],.14,.02);
        b.add(new T.CylinderGeometry(.168,.168,.057,12),brass,[u,y+.431,d]);
        if(r===neck) {
          lit.add(new T.CylinderGeometry(.106,.106,.048,12),light,[u,y+.477,d]);
          h.solid(u,d,.333,.333,y+.5,y-4);
        }
      }
    }
  }
  jetty(start,edge,half);
  jetty(edge,tip,neck);
  function railing(a:V,c:V,sharedEnd=false){
    const l=Math.hypot(a[0]-c[0],a[2]-c[2]),count=Math.ceil(l/1.74);
    for(let i=0;i<=(sharedEnd ? count-1:count);i++){
      const u=a[0]+(c[0]-a[0])*i/count,d=a[2]+(c[2]-a[2])*i/count;
      b.box(ink,[u,y+.554,d],.075,1.093,.076);
    }
    for(const j of [.23,.484,.731,1.077]){
      const top=j>1;
      b.span(top ? cedar:brass,[a[0],y+j,a[2]],[c[0],y+j,c[2]],top ? .103:.021);
    }
    h.solid((a[0]+c[0])/2,(a[2]+c[2])/2,Math.abs(a[0]-c[0])+.125,Math.abs(a[2]-c[2])+.125,y+1.122,y-2);
  }
  for(const s of [-1,1]){
    const v=z+s*(half-.18);
    if(s<0)railing([start,y,v],[edge,y,v]);
    else {
      railing([start,y,v],[platform.x-platform.walk,y,v]);
      railing([platform.x+platform.walk,y,v],[edge,y,v]);
    }
    railing([start,y,z+s*stair.half],[start,y,v],true);
    railing([edge,y,z+s*neck],[edge,y,v],true);
  }
}

function canopy(h:House,b:Builder,lit:Builder) {
  const eave=y+3.29,ridge=y+5.584,w=half-.55;
  const ribs=[start+.661,x,edge-.661];
  for(const s of [-1,1]){
    const corner=z+s*w;
    const e=z+s*half;
    const a:V=[start-.014,ridge,z],c:V=[edge+.016,ridge,z];
    const f:V=[a[0],eave,e],g:V=[c[0],eave,e];
    b.faces("#253f48",[a,c,f,c,g,f]);
    b.span(cedar,f,g,.219);
    for(let i=0;i<37;i++){
      const t=(i+.44)/37;
      const u=start+(edge-start)*t;
      b.span(slate,[u,ridge+.036,z],[u,eave+.036,e],.049);
      b.span(i%3 ? "#b6784a":oak,[u,ridge-.229,z],[u,eave-.229,e],.322);
    }
    b.box(walnut,[x,eave-.292,corner],edge-start,.388,.414);
    lit.box(light,[x,eave-.465,corner-s*.221],edge-start,.039,.052);
    for(const u of ribs){
      b.box(cedar,[u,y+1.668,corner],.287,3.378,.284);
      b.box(ink,[u,y+.328,corner],.426,.611,.409);
      for(const t of [.639,2.453,2.655])b.box(brass,[u,y+t,corner],.349,.054,.345);
      h.solid(u,corner,.402,.401,eave,y-.35);
      b.span(walnut,[u,eave-.305,corner],[u,ridge-.589,z],.246);
      b.span(walnut,[u,y+2.376,corner],[u,eave+.405,corner-s*2.367],.171);
      lit.span(light,[u,eave-.411,corner-s*.312],[u,ridge-.746,z],.05);
    }
    for(const u of [x-3,x+3]) {
      const d=z+3.968*s;
      b.box(brass,[u,y+3.442,d],.026,1.337,.026);
      turn(b,cedar,[u,y+2.51,d],[[.346,.019],[.324,.234],[.038,.413],[0,.414]]);
      lit.add(new T.SphereGeometry(.177,14,9),light,[u,y+2.491,d]);
    }
  }
  b.box(ink,[x,ridge+.051,z],edge-start+.282,.174,.253);
  for(const u of ribs){
    b.box(cedar,[u,eave-.184,z],.181,.22,half*2-.543);
    for(const i of [-1,0,1]){
      const d=z+i*2.986;
      b.box(walnut,[u,eave+.658-.491*Math.abs(i),d],.142,1.801-.97*Math.abs(i),.142);
    }
  }
}

function lounge(h:House,b:Builder,lit:Builder) {
  for(const s of [-1,1]){
    const u=x-2.224,d=z+3.691*s;
    b.box(brine,[x,y+.056,d],6.828,.028,3.741);
    for(let j=0;j<26;j++) {
      const v=d+(j-12.5)*.141;
      b.box(j%3 ? teal:linen,[x,y+.074,v],6.589,.009,.044);
    }
    soft(b,walnut,[u,y+.244,d],1.132,.327,3.286,.144);
    soft(b,linen,[u-.478,y+.719,d],.248,1.069,3.206,.082,0,0,.138);
    for(const i of [-1,0,1]){
      soft(b,white,[u+.047,y+.464,d+1.059*i],.967,.218,1.045,.077);
      soft(b,"#e4ceb0",[u-.238,y+.892,d+1.059*i],.253,.668,1.048,.109,0,0,.191);
    }
    for(const i of [-1,1]){
      soft(b,i===s ? teal:"#b55330",[u+.072,y+.791,d+i*1.247],.271,.536,.49,.087,.19*i,.127*i,.251);
      b.box(cedar,[u,y+.436,d+i*1.586],1.131,.508,.115);
    }
    h.solid(u,d,1.135,3.291,y+1.223,y-.21);
    turn(b,brass,[x,y+.078,d],[[.362,0],[.134,.219],[.512,.411],[.692,.416],[.691,.488],[0,.488]],24);
    b.add(new T.CylinderGeometry(.687,.688,.038,28),white,[x,y+.592,d]);
    flowers(b,x+.147,y+.618,d+.26,.107,brine);
    volumes(b,x-.15,y+.619,d-.198);
    h.solid(x,d,1.373,1.373,y+.632,y-.54);
    const seat=x+2.153;
    soft(b,s>0 ? "#ce7950":teal,[seat,y+.354,d],1.213,.557,1.632,.197);
    soft(b,white,[seat,y+.651,d],.907,.14,1.408,.058);
    h.solid(seat,d,1.2,1.63,y+.741,y-.4);
    for(const a of [-1,1]){
      const px=x+4.923*a,v=z+s*5.252;
      planter(b,px,v,.433,y+.049);
      h.solid(px,v,.765,.765,y+1.793,y-.29);
    }
  }
  // A backlit transom faces the garden at the foot of the stairs.
  const map=canvasMap(1024,160,c=>{
    c.fillStyle=brine;c.fillRect(0,0,1024,160);
    c.lineWidth=4;c.strokeStyle="#d2a464";c.strokeRect(9,9,1006,142);
    c.fillStyle="#ffdfa2";c.font="600 71px Georgia,serif";c.textAlign="center";
    c.fillText("L A K E   A L D E R",512,101);
  });
  const name=new T.Mesh(new T.PlaneGeometry(3.923,.612),new T.MeshBasicMaterial({map}));
  name.position.set(start+.546,y+3.32,z);
  name.rotation.y=-Math.PI/2;
  h.root.add(name);
  const lightX=start+.272;
  for(const s of [-1,1]){
    b.box(cedar,[lightX,y+1.341,z+s*2.234],.21,2.806,.211);
    lit.box(light,[lightX-.123,y+1.87,z+s*2.234],.044,1.564,.123);
    b.span(oak,[lightX,y+1.993,z+s*2.234],[lightX,y+3.057,z+s*1.303],.087);
  }
}

export function pavilion(h:House) {
  staircase(h);
  const b=model(),lit=model();
  floor(h,b,lit);
  canopy(h,b,lit);
  lounge(h,b,lit);
  h.movable(h.root,b,"Lake walk / pavilion").castShadow=true;
  h.movable(h.root,lit,"Lake walk / lanterns",new T.MeshBasicMaterial({vertexColors:true}));
}
