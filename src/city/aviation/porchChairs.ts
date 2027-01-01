import * as T from "three";
import type {Encounter} from "../sidewalks";
import type {Pose,obstacles} from "../plan";
import {downstairs,homesteads} from "./farmGround";
import type {Batch} from "./bayPavement";

type V=[number,number,number];
export const porchTable={x:-3.712,z:-5.54,y:downstairs+.667};
export const separation=.844,shadeColor="#fce6ac";
const {x,z,y}=porchTable;
const lampZ=z+.022;
export const flame={x,z:lampZ,y:y+.242};

// Seat, rails and arms are in metres from the boards. The back fans
// out above the arms, with the tallest slat at the centre.
function adirondack(b:Batch,a:number){
  const paint="#33766f",light="#5a9686",dark="#234b48",bolt="#eab86b";
  const p=(u:number,h:number,v:number):V=>[a+u,downstairs+h,z+v+.063];
  const cap=(tone:string,u:number,h:number,v:number)=>b.addOwned(
    new T.CylinderGeometry(.009,.009,.006,7),tone,p(u,h,v));
  for(const s of [-1,1]){
    const u=s*.271;
    b.box(paint,p(u,.272,-.236),.049,.544,.102);
    b.box(dark,p(u,.116,.233),.046,.232,.075);
    b.addOwned(new T.BoxGeometry(.057,.101,.748).rotateX(.235),paint,p(u,.262,.007));
    b.span(paint,p(u,.181,.144),p(u,.715,.35),.046);
    b.box(light,p(u,.524,.003),.157,.046,.638);
    b.addOwned(new T.CylinderGeometry(.0785,.0785,.046,14),light,p(u,.524,-.291));
    b.span(dark,p(u,.342,-.219),p(u,.51,-.122),.046);
    for(const v of [-.256,.277])cap(bolt,u,.548,v);
  }
  b.box(dark,p(0,.17,-.244),.525,.093,.044);
  b.box(paint,p(0,.695,.345),.63,.067,.047);
  b.box(paint,p(0,.324,.215),.58,.082,.054);
  // A shallow bucket, then a rounded front edge below the knees.
  for(let i=0;i<8;i++){
    const v=.132-.065*i,h=.295+.24*(.133-v)-.013*Math.sin(i*.44);
    const tilt=i===7 ? -.41:.24;
    b.addOwned(new T.BoxGeometry(.493,.036,.061).rotateX(tilt),i%2 ? paint:light,p(0,h,v));
  }
  for(let i=-3;i<=3;i++){
    const top=.978-.014*i*i;
    const rake=.349,slant=-i*.036;
    const d=top-.281;
    b.addOwned(new T.BoxGeometry(.065,d/Math.cos(rake),.034).rotateZ(slant).rotateX(rake),
      i%2 ? light:paint,p(.0795*i,.281+d/2,.18+.5*d*Math.tan(rake)));
    for(const h of [.337,.694]){
      const u=.0795*i-(h-.281-d/2)*Math.tan(slant)/Math.cos(rake);
      b.addOwned(new T.CylinderGeometry(.008,.008,.009,7).rotateX(rake+Math.PI/2),
        bolt,p(u,h,.157+(h-.281)*Math.tan(rake)));
    }
  }
}

// The hurricane lantern, pedestal table and both chairs share the
// veranda draw. Only this farm gets their triangles and colliders.
export function porchChairs(b:Batch,solids:ReturnType<typeof obstacles>){
  const house=homesteads[0];
  for(const s of [-1,1]){
    const a=x+s*separation;
    adirondack(b,a);
    solids.add(house.x+a,house.z+(z+.079)*house.side,.706,.771,house.level+1.632,house.level+downstairs);
  }
  solids.add(house.x+x,house.z+z*house.side,.593,.593,house.level+y+.512,house.level+downstairs);
  const rim="#d4a067",walnut="#705034",bronze="#ac7440",iron="#273b3a";
  const lathe=(tone:string,d:number,points:number[][],n=16)=>{
    b.addOwned(new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n),tone,[x,y,d]);
  };
  lathe(walnut,z,[[.176,-.667],[.18,-.637],[.111,-.61],[.057,-.553],[.077,-.522],
    [.046,-.486],[.035,-.31],[.061,-.223],[.043,-.173],[.128,-.09],[.128,-.055]]);
  b.addOwned(new T.CylinderGeometry(.298,.283,.058,28),"#a87141",[x,y-.029,z]);
  lathe(rim,z,[[.293,-.032],[.304,-.022],[.304,-.009],[.297,-.003]],28);
  for(const s of [-1,1])b.addOwned(new T.TorusGeometry(.268+s*.007,.0028,4,32)
    .rotateX(Math.PI/2),walnut,[x,y+.001,z]);
  lathe(iron,lampZ,[[.113,0],[.113,.022],[.092,.031],[.105,.073],[.088,.101],
    [.076,.118],[.105,.127],[.102,.146],[0,.146]]);
  lathe(bronze,lampZ,[[.107,.064],[.107,.076],[.1,.082]]);
  lathe(shadeColor,lampZ,[[.074,.143],[.088,.164],[.089,.196],[.062,.314],[.069,.335]]);
  lathe(iron,lampZ,[[.069,.327],[.105,.337],[.105,.35],[.056,.381],[.053,.407],
    [.072,.408],[.072,.419],[.037,.428],[0,.428]]);
  lathe(bronze,lampZ,[[.052,.389],[.057,.395],[.057,.401],[.047,.405]]);
  for(const s of [-1,1]){
    const pt=(u:number,h:number,d=0):V=>[x+s*u,y+h,lampZ+d];
    b.span(iron,pt(.082,.046),pt(.131,.111),.021);
    b.span(iron,pt(.131,.103),pt(.12,.328),.022);
    b.span(iron,pt(.12,.321),pt(.051,.375),.02);
    for(const k of [-1,1]){
      // Wrap the wire guard around the glass from rim to rim.
      let last=pt(.097,.139);
      for(let i=1;i<=8;i++){
        const angle=Math.PI*i/8,r=.101-.002*i;
        const point=pt(r*Math.cos(angle),.139+.025*i,k*r*Math.sin(angle));
        b.span(bronze,last,point,.006);
        last=point;
      }
    }
    b.addOwned(new T.SphereGeometry(.016,8,5),bronze,pt(.131,.233));
  }
  b.addOwned(new T.TorusGeometry(.145,.006,5,20,Math.PI),iron,[x,y+.358,lampZ+.019]);
  for(const s of [-1,1])b.span(iron,[x+s*.145,y+.359,lampZ+.019],[x+s*.133,y+.23,lampZ],.012);
}

export function porchVisit(){
  const h=homesteads[0],name="Orchard Farm";
  const at=(u:number,v:number)=>({x:h.x+u,z:h.z+v*h.side});
  let lit=false;
  const lamp={value:-1};
  const service=()=>({line:"Porch table",action:lit ? "Lantern off":"Lantern on",use:()=>{
    lit=!lit;
    return lit ? "Lantern lit.":"Lantern off.";
  }});
  function update(px:number,pz:number,p?:Pick<Pose,"x"|"z"|"height">):Encounter|undefined{
    lamp.value=(px-h.x)**2+(pz-h.z)**2<72**2 ? Number(lit):-1;
    if(!p || lamp.value<0 || Math.abs(p.height-h.level-downstairs)>.06)return;
    const u=p.x-h.x-x,v=(p.z-h.z)*h.side-z;
    if(Math.abs(u)>1.827 || v< -1.012 || v>.642)return;
    const side=u<0 ? -1:1;
    const stool=at(x+side*separation,z+.073);
    return {...stool,name,line:"Garden view",action:"Sit in chair",reply:"",
      pickHeight:h.level+downstairs+.644,
      place:{name,stool,heading:h.side*(side>0 ? .548:Math.PI-.548),
        pitch:-.26,eyeHeight:1.157,minHorizontalFov:94,
        cup:{...at(x+side*.187,z-.112),y:h.level+y},service}};
  }
  return {lamp,update};
}
