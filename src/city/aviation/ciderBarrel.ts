import * as T from "three";
import {model} from "../harbor/model";
import {menu,type Service} from "../coffee";
import {surface,type Batch} from "./bayPavement";
import type {Lighting} from "../lighting";

const brass="#da9c47",gold="#ffd384",iron="#39413d";
const tapZ=-.864,outlet=1.227,tray=1.007;

// Match the two ends of each oak stave to the head and flare towards
// the bilge. The iron hoops follow that profile rather than a cylinder.
function cooperage(b:Batch){
  const centre=-.37;
  const side=(y:number)=>.32-.061*((y-1.55)/.343)**2;
  const grain=["#ac713d","#a06538","#b37941","#945934","#ac713d","#a06538","#b37941","#89613d"];
  const pitch=2*Math.PI/24;
  const point=(a:number,y:number,offset=0):[number,number,number]=>{
    const r=side(y)+offset;
    return [Math.sin(a)*r,y,centre-Math.cos(a)*r];
  };
  const heights=[1.207,1.32,1.44,1.55,1.66,1.78,1.893];
  for(let i=0;i<24;i++){
    const a=(i-.5)*pitch,c=(i+.5)*pitch;
    for(let j=1;j<heights.length;j++){
      const low=heights[j-1],high=heights[j];
      const p=point(a,low),q=point(a,high),r=point(c-.014,low),s=point(c-.014,high);
      b.faces(grain[i%grain.length],[p,q,r,r,q,s]);
      const t=point(c,low),u=point(c,high);
      b.faces("#57321d",[r,s,t,t,s,u]);
    }
  }
  for(const y of [1.246,1.418,1.68,1.854]){
    b.addOwned(new T.CylinderGeometry(side(y+.022)+.009,side(y-.022)+.009,.044,32,1,true),iron,[0,y,centre]);
    for(let i=-2;i<=2;i++){
      b.addOwned(new T.OctahedronGeometry(.012),gold,point(i*.69+.13,y,.01));
    }
  }
  b.addOwned(new T.CylinderGeometry(.262,.262,.046,24),"#945934",[0,1.9,centre]);
  b.addOwned(new T.CylinderGeometry(.058,.077,.05,16),iron,[0,1.944,centre]);
  // Oak plinth and a recessed slatted grate underneath the tap.
  b.addOwned(new T.CylinderGeometry(.248,.277,.235,24),"#765138",[0,1.099,centre]);
  for(const y of [1.016,1.179])b.addOwned(new T.CylinderGeometry(.281,.281,.034,24),iron,[0,y,centre]);
  b.box(iron,[0,.991,tapZ],.27,.015,.2);
  for(let i=-5;i<=5;i++)b.box("#afb5a7",[i*.023,1.002,tapZ],.012,.01,.18);
  for(const [z,r,d,tint] of [[-.685,.069,.055,brass],[-.719,.045,.027,gold],[-.797,.029,.15,brass]] as const){
    b.addOwned(new T.CylinderGeometry(r,r,d,16).rotateX(Math.PI/2),tint,[0,1.319,z]);
  }
  b.addOwned(new T.CylinderGeometry(.04,.027,1.362-outlet,16),brass,[0,(outlet+1.362)/2,tapZ]);
  for(const y of [1.238,1.357])b.addOwned(new T.CylinderGeometry(.043,.043,.019,16),gold,[0,y,tapZ]);
}

export function ciderBarrel(g:T.Group,b:Batch,light:Lighting){
  cooperage(b);
  const handle=model();
  handle.box(brass,[0,.059,0],.021,.138,.024);
  handle.addOwned(new T.CylinderGeometry(.029,.023,.083,12),"#ac3221",[0,.114,0]);
  handle.addOwned(new T.SphereGeometry(.029,10,6),"#d34f28",[0,.151,0]);
  const lever=surface(g,handle);
  lever.name="Cider tap";
  lever.position.set(0,1.364,tapZ);
  const serving=model();
  serving.addOwned(new T.CylinderGeometry(.05,.035,.14,20,1,true),"#fff3ce",[0,.07,0]);
  serving.addOwned(new T.CylinderGeometry(.048,.041,.068,20,1,true),menu.cider.sleeve,[0,.066,0]);
  serving.addOwned(new T.TorusGeometry(.05,.003,5,20).rotateX(Math.PI/2),"#fff3ce",[0,.14,0]);
  const cup=surface(g,serving);
  cup.position.set(0,tray,tapZ);
  const juice=new T.MeshStandardMaterial({color:"#e89c24",roughness:.27});
  const fill=new T.Mesh(new T.CircleGeometry(1,20),juice);
  fill.rotation.x=-Math.PI/2;
  fill.name="Cider level";
  const stream=new T.Mesh(new T.CylinderGeometry(1,.79,1,10,1,true),juice);
  stream.name="Pour";
  cup.add(fill,stream);
  return (order?:Service)=>{
    const t=order?.drink==="cider" ? order.progress:0;
    const flow=T.MathUtils.smoothstep(t,0,.1)*(1-T.MathUtils.smoothstep(t,.84,.94));
    lever.rotation.x=-.97*flow;
    cup.visible=order?.drink==="cider";
    const glow=light.lamps.value;
    cup.material.emissive.setRGB(.146*glow,.046*glow,.021*glow);
    lever.material.emissive.setRGB(.23*glow,.035*glow,.012*glow);
    if(!cup.visible)return;
    juice.emissive.setRGB(.47*glow,.185*glow,.012*glow);
    // Open cup. Keep the meniscus against the tapered wall and the
    // falling stream in contact all the way from the nozzle to the liquid.
    fill.position.y=.004+.123*T.MathUtils.clamp((t-.06)/.86,0,1);
    fill.scale.setScalar(.0353+fill.position.y*.015/.14);
    stream.visible=flow>.02;
    const length=outlet-tray-fill.position.y;
    stream.position.y=fill.position.y+length/2;
    stream.scale.set(.009*flow,length,.009*flow);
  };
}
