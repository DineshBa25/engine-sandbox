import * as T from "three";
import {pavilion as roof,pavilionDepth} from "../fuel";
import {model} from "../harbor/model";
import {lawnHeight as floor} from "../paving";
import type {Point} from "../plan";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";

const {x,z,edge,eave,peak}=roof;
const cedar="#874328",oak="#c0804e",cream="#f3ddac",iron="#153b39",brass="#cf9143";
const step=Math.PI/4,apothem=Math.cos(step/2);
const ring=Array.from({length:8},(_,i)=>i*step);
const benches=ring.filter((_,i)=>i%2).map(angle=>{
  const a=Math.sin(angle),b=Math.cos(angle);
  return {x:x+a*3.93,z:z+b*3.93,a,b,angle};
});

export function atPavilion(p:Point):Encounter|undefined {
  if(Math.abs(p.x-x)>5 || Math.abs(p.z-z)>5)return;
  for(const seat of benches){
    const {x,z,a,b}=seat,u=x-p.x,v=z-p.z;
    const inward=u*a+v*b;
    if(inward<.16 || inward>1.94 || Math.abs(u*b-v*a)>1.16)continue;
    const name="Market Green";
    return {x,z,name,line:"Garden pavilion",action:"Sit on bench",reply:"",
      place:{name,stool:{x,z},heading:Math.atan2(b,a),pitch:.035,picnic:true,
        cup:{x:x+b*.875-a*.07,z:z-a*.875-b*.07,y:floor+.46}}};
  }
}

type V=[number,number,number];
export function buildPavilion(city:City){
  const m=model(),up=new T.Vector3(0,1,0);
  const at=(angle:number,r:number,y:number):V=>[r*Math.sin(angle),y,r*Math.cos(angle)];
  // Each span has its own section plane. Keep the hip creases sharp and
  // the soffit closed when the player looks up from a bench.
  function canopy(low:number,high:number,radius:number,cap:number){
    const run=radius-cap;
    for(const [i,angle] of ring.entries()){
      const left=angle-step/2,right=angle+step/2;
      const a=at(left,radius,low),b=at(right,radius,low);
      const c=at(right,cap,high),d=at(left,cap,high);
      const underside=(v:V):V=>[v[0],v[1]-.139,v[2]];
      const [e,f,g,h]=[a,b,c,d].map(underside);
      m.faces(i%2 ? "#29736c":"#22645f",[a,b,c,a,c,d]);
      m.faces("#a76136",[e,h,g,e,g,f]);
      m.faces(iron,[e,f,b,e,b,a]);
      m.span("#588f7b",a,d,.064);
      m.span(brass,e,f,.044);
      // Standing seams terminate at a raised hip on each side.
      const n=run>2 ? 8:3;
      for(let j=1;j<n;j++){
        const lerp=(p:V,q:V):V=>[p[0]+(q[0]-p[0])*j/n,p[1],p[2]+(q[2]-p[2])*j/n];
        m.span("#3e8177",lerp(a,b),lerp(d,c),.029);
      }
    }
  }
  const radius=edge/apothem;
  canopy(eave,peak,radius,.97);
  canopy(peak+1.07,peak+1.88,1.389,.103);
  const oct=(color:string,r:number,y:number,h:number)=>
    m.addOwned(new T.CylinderGeometry(r,r,h,8,1,false,step/2),color,[0,y,0]);
  oct(iron,1.11,peak+.018,.176);
  oct(cream,1.04,peak+.844,.151);
  oct(brass,.12,peak+2.025,.36);
  m.addOwned(new T.SphereGeometry(.192,10,7),brass,[0,peak+2.244,0]);
  city.part("light","#ffdf97",x,peak+.437,z,1.19,.711,1.19,true);
  for(const [i,angle] of ring.entries()){
    const l=angle-step/2,r=angle+step/2;
    const post=5.06,beam=3.185;
    const [a,,b]=at(l,post,0);
    m.box(cedar,[a,(beam+floor)/2,b],.258,beam-floor,.258);
    for(const [y,w,h,c] of [[floor+.204,.39,.408,iron],[floor+.42,.41,.046,brass],
      [2.818,.328,.114,cream],[2.929,.375,.108,oak]] as const)m.box(c,[a,y,b],w,h,w);
    city.solids.add(x+a,z+b,.41,.41,beam);
    city.shade.building(x+a,z+b,.29,.29,beam);
    m.span(cedar,at(l,post,beam),at(r,post,beam),.268);
    m.span(cream,at(l,post,beam-.142),at(r,post,beam-.142),.054);
    const tx=Math.cos(angle),tz=-Math.sin(angle);
    for(const [end,dir] of [[l,1],[r,-1]]){
      const [u,,v]=at(end,post,0);
      m.span(oak,[u,2.302,v],[u+dir*tx*.935,beam,v+dir*tz*.935],.15);
    }
    m.span(cedar,at(l,radius,eave-.197),at(l,.89,peak-.197),.155);
    m.span(cream,at(l,.9,peak),at(l,.9,peak+.84),.128);
    // A suspended light in each open entrance.
    if(i%2===0){
      const [u,,v]=at(angle,3,0);
      m.box(iron,[u,3.716,v],.037,.643,.037);
      m.box(iron,[u,3.443,v],.46,.082,.46);
      city.part("light","#ffdd97",x+u,3.21,z+v,.288,.385,.288,true);
      m.box(iron,[u,2.985,v],.38,.071,.38);
      for(const i of [-1,1])for(const j of [-1,1])
        m.box(iron,[u+i*.15,3.21,v+j*.15],.026,.39,.026);
      city.shade.pool(x+u,z+v,7.4,false,.87);
    }
  }
  // The diagonal bays hold the seats. Rotate their contact rectangles
  // into bench coordinates as well, leaving the four through aisles open.
  for(const seat of benches){
    const {a,b,angle}=seat,rotation=new T.Quaternion().setFromAxisAngle(up,angle);
    function slat(color:string,u:number,h:number,v:number,l:number,thick:number,w:number){
      m.addOwned(new T.BoxGeometry(l,thick,w),color,
        [a*(3.93+v)+b*u,floor+h,b*(3.93+v)-a*u],rotation);
    }
    for(const side of [-1,1]){
      slat(iron,side*.82,.21,0,.093,.42,.405);
      slat(iron,side*.82,.623,.265,.078,.72,.075);
      slat(iron,side*1.02,.545,0,.066,.231,.064);
      slat(oak,side*1.02,.683,0,.089,.051,.509);
    }
    for(let i=0;i<5;i++){
      slat(i%2 ? oak:"#ab6039",0,.432,(i-2)*.1,2.193,.056,.091);
      if(i<4)slat(i%2 ? "#ad5c31":oak,0,.576+i*.115,.212+i*.016,2.19,.104,.051);
    }
    const contact=(back:boolean)=>(u:number,v:number,r:number)=>{
      const dx=u-seat.x,dz=v-seat.z;
      return Math.abs(b*dx-a*dz)<1.1+r && Math.abs(a*dx+b*dz-(back ? .26:0))<(back ? .06:.25)+r;
    };
    city.solids.add(seat.x,seat.z,2.02,2.02,floor+.46,0,contact(false));
    city.solids.add(seat.x,seat.z,2.02,2.02,floor+.986,0,contact(true));
  }
  city.solids.add(x,z,2*edge,2*edge,peak,eave-.24,(u,v,r)=>pavilionDepth(u,v)>-r);
  city.solids.add(x,z,2.1,2.1,peak+2.44,peak);
  const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.69});
  city.shade.receive(wood);
  const structure=new T.Mesh(m.finish().translate(x,0,z),wood);
  structure.name="Market Green / octagonal pavilion";
  structure.receiveShadow=true;
  city.world.add(structure);
}
