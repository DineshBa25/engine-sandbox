import * as T from "three";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import {rooftop as y} from "./floors";
import {brass,teal,slate,walnut,linen,ink,type House} from "./houseKit";
import {leaf,turn,type Builder} from "./interiors/decor";
import {koi,basin} from "./koi";

type V=[number,number,number];
const {x,z,length,width,surface}=basin;
const {sin,cos}=Math;

function maple(b:Builder,u:number,v:number) {
  const rand=seeded(166);
  const trunk:V=[u-.341,y+1.549,v+.078];
  turn(b,"#514437",[u,y+.552,v],[[.153,0],[.106,.421],[.075,.753]],7);
  b.span(walnut,[u,y+.841,v],trunk,.178);
  const colors=["#87262a","#b93725","#ce5032","#e67835","#ed994d"];
  for(let i=0;i<11;i++){
    const a=2.4*i,r=.56+rand()*.678;
    const p:V=[trunk[0]+r*cos(a),y+1.83+rand()*.511+(.91-r)*.998,v+sin(a)*r*.683];
    const mid:V=[.54*p[0]+.46*trunk[0],p[1]-.426,p[2]];
    b.span(walnut,trunk,mid,.111);
    b.span(walnut,mid,p,.072);
    for(let j=0;j<6;j++){
      const d=j*2.4,t=.518*rand();
      const u=p[0]+t*cos(d),v=p[2]+t*sin(d);
      const h=p[1]+.197*(1-t)+.216*rand();
      b.add(new T.DodecahedronGeometry(.321+.093*rand()).scale(1,.461,.826),
        colors[(i+j)%4],[u,h,v]);
      for(let k=0;k<11;k++){
        const angle=k*2.4,l=.228+rand()*.286;
        const q:V=[u+cos(angle)*l,h-.129+rand()*.294,v+sin(angle)*l*.814];
        leaf(b,q,angle,.139,-.11,.102,colors[Math.floor(rand()*5)]);
      }
    }
  }
}

function lantern(h:House,b:Builder,u:number,v:number) {
  const granite="#858175";
  turn(b,granite,[u,y+.68,v],[[.312,0],[.314,.07],[.171,.136],[.118,.554],[.272,.633],[.276,.733],[0,.734]],8);
  h.glow.box("#ffe09c",[u,y+1.596,v],.34,.376,.339);
  for(const sign of [-1,1]) for(const a of [-1,1])
    b.box(slate,[u+.183*sign,y+1.598,v+a*.183],.049,.389,.051);
  turn(b,granite,[u,y+1.78,v],[[0,0],[.439,0],[.471,.052],[.176,.158],[.088,.251],[.109,.292],[0,.413]],8);
  h.lighting.light(u,v,2.41,y);
}

export function lotus(b:Builder,u:number,v:number,variant:number,surface=basin.surface) {
  for(let j=0;j<5;j++){
    const a=variant+j*2.42,r=j ? .268+.065*cos(a):0;
    const pad=new T.CircleGeometry(.169+.042*sin(j),15,.12,5.82).rotateX(-Math.PI/2).rotateY(a);
    b.add(pad,j%2 ? "#549151":"#8fa242",[u+cos(a)*r,surface+.008+.003*j,v+sin(a)*r]);
  }
  for(let i=0;i<19;i++){
    const a=i*2.4;
    leaf(b,[u,surface+.019,v],a,.172-.0062*i,.067+.0057*i,.048,
      i>12 ? "#efb6ab":variant%2 ? "#ffeddd":"#f08c87");
  }
  b.add(new T.IcosahedronGeometry(.053),"#fcca39",[u,surface+.171,v]);
}

export function* buildWaterGarden(h:House) {
  const b=model(),rand=seeded(7514);
  const l=length/2,w=width/2;
  const ledge=z+w;
  b.box(ink,[x,y+.101,z],length+.193,.202,width+.193);
  b.box("#205858",[x,y+.199,z],length,.084,width);
  for(const sign of [-1,1]){
    const u=x+sign*l,v=z+sign*w;
    b.box(slate,[u,y+.376,z],.203,.584,width+.16);
    b.box(slate,[x,y+.376,v],length,.584,.204);
    for(let i=0;i<9;i++){
      b.box(linen,[x+(length+.316)*(i-4)/9,y+.672,v],(length+.316)/9-.008,.082,.323);
      b.box(linen,[u,y+.672,z+(width-.338)*(i-4)/9],.324,.082,(width-.338)/9-.008);
    }
    b.box(brass,[x,y+.561,v+.115*sign],length+.213,.026,.029);
    b.box(brass,[u+.115*sign,y+.561,z],.029,.026,width+.213);
    b.box(slate,[x+sign*(l-.343),surface,ledge-.192],.714,.122,.694);
    lantern(h,b,x+sign*(l-.343),ledge-.192);
    for(let i=0;i<35;i++) {
      const v=z+(i/34-.5)*(width-.763);
      b.box(walnut,[u+.13*sign,y+.357,v],.083,.487,.071);
      if(i<10 || i>24)continue;
      const a=x+sign*(l-.248-rand()*.193);
      b.add(new T.IcosahedronGeometry(.171+rand()*.146),"#585e55",[a,surface-.105,v]);
      for(let j=0;j<7;j++)leaf(b,[a,surface-.068,v],j*2.4,.095+rand()*.199,.32+rand()*.358,.036,"#698840");
    }
    lotus(b,x+sign*2.519,ledge-.664,sign+1);
    lotus(b,x+sign*2.214,z-1.54,sign);
    h.lighting.light(x+sign*.636,ledge,2.671,y);
    h.lighting.light(x+sign*.437,z-w+.801,2.621,y);
    yield;
  }
  h.solid(x,z,length+.329,width+.329,y+.715,y);
  // Cap stones, a recirculating spillway and a dry planting shelf.
  const back=z-w-.616;
  b.box(walnut,[x,y+.361,back],length+.317,.722,1.057);
  h.solid(x,back,length+.317,1.057,y+.737,y);
  for(let i=0;i<38;i++){
    const u=x+(i/37-.5)*(length-.012);
    const a=.216+rand()*.382;
    b.add(new T.IcosahedronGeometry(a).scale(1,1,.987),i%2 ? "#636654":"#728144",[u,y+.684,back]);
    for(let j=0;j<6;j++)leaf(b,[u,y+.825,back],j*2.4,.191+rand()*.312,.22+rand()*.416,.059,"#587736");
  }
  yield;
  maple(b,x-1.229,back);
  yield;
  for(let i=0;i<3;i++) b.box(i%2 ? "#848781":slate,[x,y+.774+i*.189,z-w],2.558-.402*i,.205,.968);
  b.box(teal,[x,y+1.218,z-w+.221],1.477,.079,.921);
  b.box(brass,[x,y+1.186,z-w+.684],1.52,.063,.051);
  h.glass.box("#81e7e3",[x,y+.937,z-w+.689],1.417,.619,.047);
  const spray=model();
  for(let i=0;i<37;i++) {
    const u=x+(i-18)*.039;
    b.span(i%3 ? "#72baba":"#bfe8de",[u,y+1.219,z-w+.714],[u,surface,z-w+.764],.007+.015*rand());
    spray.add(new T.IcosahedronGeometry(.035+.028*rand()),"#d9f6ef",[u-x,.012,z-w+.797+rand()*.104]);
    spray.add(new T.IcosahedronGeometry(.016+rand()*.016),"#bee9e8",[u-x,.018+.155*rand(),z-w+.716+rand()*.183]);
  }
  yield;
  for(let i=0;i<482;i++){
    if(i && i%48===0)yield;
    const u=rand()*(length-.31)-l+.155,v=rand()*(width-.362)-w+.181;
    const stone=new T.IcosahedronGeometry(.068+rand()*.129).scale(1,.478,.725);
    b.addOwned(stone,["#2d6866","#1e494e","#4e8277","#41635d"][i%4],[x+u,y+.234,z+v]);
  }
  yield;
  // Small ceramic feeding bowl on the coping.
  turn(b,teal,[x+.552,y+.714,ledge],[[.082,0],[.149,.115],[.146,.131],[.126,.119],[.079,.048],[0,.044]],18);
  const pellet=new T.IcosahedronGeometry(.021);
  for(let j=0;j<42;j++){
    const r=.104*rand(),a=j*2.4;
    b.add(pellet,"#cf9657",[x+.552+r*sin(a),y+.824-r*.263+rand()*.026,ledge+r*cos(a)]);
  }
  h.decor(b,"Koi garden / maple, stone lanterns and lily pond");
  yield;
  const foam=h.movable(h.room,spray,"Waterfall / spray",new T.MeshBasicMaterial({vertexColors:true}));
  foam.position.set(x,surface,0);
  const swim=koi(h);
  return (time:number)=>{
    foam.scale.y=.783+.265*sin(time*11)+.223*sin(time*19.7);
    foam.position.x=x+.037*cos(time*16.4);
    swim(time);
  };
}
