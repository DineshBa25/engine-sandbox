import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,flush,silver,steel,type V} from "./shape";
import {screwLead as lead} from "./highLift";

type Builder=ReturnType<typeof model>;
const rail="#697c8a",cheek="#8194a1",pin="#384553";

const shaftLength=.536;
export const threadStart=.018,nutDatum=.14;

// One rigid screw per support, shared geometry for all three bays.
// The carriage travels along its thread as the front bearing swivels.
export function screwDrive(segments=8){
  const b=model(),turns=21,n=turns*segments;
  b.addOwned(new T.CylinderGeometry(.014,.014,shaftLength,Math.max(10,segments)).rotateZ(-Math.PI/2),
    pin,[shaftLength/2,0,0]);
  const helix=Array.from({length:n+1},(_,i)=>{
    const angle=i*2*Math.PI/segments,x=threadStart+i*lead/segments;
    const at=(dx:number,r:number):V=>[x+dx,Math.cos(angle)*r,Math.sin(angle)*r];
    if(segments>8)return [at(-.006,.0125),at(-.002,.0159),at(-.0007,.0169),
      at(0,.017),at(.0007,.0169),at(.002,.0159),at(.006,.0125)];
    return [at(-.006,.0125),at(0,.017),at(.006,.0125)];
  });
  b.addOwned(loft(helix),silver,[0,0,0]);
  // The outermost nut reaches 528.5 mm with its aft scraper installed.
  // Keep the circlip behind it, within the root support's 18 mm bore.
  b.addOwned(axis([[.530,.0139],[.530,.016],[.531,.017],[.534,.017],[.535,.014]],segments),
    steel,[0,0,0]);
  return {geometry:b.finish(),material:new T.MeshStandardMaterial({
    vertexColors:true,roughness:.36,metalness:.53,side:T.DoubleSide
  })};
}

// The rollers sit at the mouth of the moving fairing. Trace their centre
// in spar coordinates, including the change in flap rate at ten degrees.
export function carriage(fixed:Builder,moving:Builder,origin:V,bracket:V[][],pose:(angle:number)=>T.Matrix4){
  const [x,y,z]=origin,axle=new T.Vector3(x-.034,y,z);
  const start=new T.Vector3(axle.x-nutDatum,y,z);
  fixed.addOwned(new T.CylinderGeometry(.032,.032,.047,12).rotateZ(-Math.PI/2),
    steel,[x-.188,y,z]);
  for(const side of [-1,1]){
    const centre=z+side*.043;
    // Sweep changes the height of the two ends of the axle differently.
    // Trace each roller in its own chord plane, then offset perpendicular
    // to travel to keep the clearance through the bend.
    const path=[0,5,10,15,20,25,30,35,40].map(angle=>
      new T.Vector3(axle.x,y,centre).applyMatrix4(pose(angle)));
    const last=path[path.length-1];
    const tangent=last.clone().sub(path[path.length-2]).normalize();
    path.unshift(new T.Vector3(x-.13,y,centre));
    path.push(last.clone().addScaledVector(tangent,.026));
    const stations=path.map((p,i)=>{
      const v=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      return (h:number,r:number):V=>[p.x-h*v.y,p.y+h*v.x,centre+r*side];
    });
    pose(0);
    // Opposed guide lips capture a 32 mm roller. The channel web joins
    // them on the outside, leaving the inside clear for the axle.
    for(const sign of [-1,1]){
      const inner=sign*.0195,outer=sign*.031;
      const rings=stations.map(at=>[at(inner,-.011),at(inner,.011),at(outer,.011),
        at(outer,-.011),at(inner,-.011)]);
      fixed.addOwned(loft(rings),rail,[0,0,0]);
    }
    fixed.addOwned(loft(stations.map(at=>[at(-.0195,.011),at(.0195,.011)])),cheek,[0,0,0]);
    // The two lips and outer web already close three sides of the stop.
    // Use the same end section to share the exact corners with the web.
    const stop=stations[stations.length-1];
    fixed.addOwned(loft([-.0195,.0195].map(h=>{
      const end=stop(h,-.011),back=stop(h,.011);
      const inset=([x,y,z]:V):V=>[x-.006*tangent.x,y-.006*tangent.y,z];
      return [inset(back),inset(end),end,back];
    })),steel,[0,0,0]);
    fixed.box(rail,[x-.17,y,centre],.082,.07,.036);
    for(let i=2;i<path.length-1;i+=2){
      const p=path[i];
      fixed.addOwned(new T.CylinderGeometry(.009,.009,.004,6).rotateX(Math.PI/2),
        silver,[p.x,p.y,centre+.012*side]);
    }
    moving.addOwned(new T.CylinderGeometry(.016,.016,.017,12).rotateX(Math.PI/2),
      silver,[axle.x,y,centre]);
    // The roller pin ends at the shoulder of the trunnion. Both
    // cheeks clear the nut as it swivels relative to the carriage.
    moving.addOwned(new T.CylinderGeometry(.008,.008,.016,8).rotateX(Math.PI/2),
      pin,[axle.x,y,z+side*.043]);
    // Wrap the two arms around the outside of the fixed channels.
    // They stay on the carriage when the maintenance cover comes off.
    const edge=bracket.find(row=>(row[3][2]-z)*side>0)!;
    const base=edge[3][0]+.022,tail=edge[2][0]-.022;
    const arm=(u:number,v:number,w:number,a:number,b:number):V[]=>{
      const at=(h:number,d:number):V=>[u,y+v+h,z+side*(w+d)];
      return [at(-a,-b),at(-a,b),at(a,b),at(a,-b),at(-a,-b)];
    };
    moving.box(cheek,[axle.x,y-.032,z+side*.0285],.036,.078,.006);
    moving.addOwned(loft([
      arm(axle.x-.017,-.059,.025,.011,.006),
      arm(axle.x+.012,-.059,.025,.011,.006),
      arm(x+.029,-.061,.068,.015,.008),
      arm(base-.039,-.057,.068,.019,.008),
      arm(base,.057,.068,.023,.008),
      arm(tail,.074,.068,.018,.008)
    ]),rail,[0,0,0]);
    // Witness marks on the outer arm face.
    for(const u of [base+.023,tail-.023]){
      const t=(u-base)/(tail-base);
      const height=y+.057+.017*t;
      const mark=new T.BoxGeometry(.008,.030,.0015).rotateZ(Math.atan2(.017,tail-base));
      moving.addOwned(mark,"#eab755",[u,height,z+side*.0765]);
    }
    for(const u of [base,tail]){
      moving.addOwned(new T.CylinderGeometry(.018,.018,.043,12).rotateX(Math.PI/2),
        cheek,[u,y+.081,z+side*.057]);
      moving.addOwned(flush(new T.CylinderGeometry(.014,.014,.003,12)).rotateX(side*Math.PI/2),
        pin,[u,y+.081,z+side*.08]);
      moving.addOwned(flush(new T.CylinderGeometry(.011,.011,.007,6)).rotateX(side*Math.PI/2),
        silver,[u,y+.081,z+side*.085]);
    }
  }
  moving.addOwned(new T.CylinderGeometry(.013,.013,.068,10).rotateX(Math.PI/2),
    silver,[axle.x,y-.058,z]);
  const delta=new T.Vector3(),centre=new T.Vector3();
  return {axle,start,update(link:T.Mesh,matrix:T.Matrix4){
    centre.copy(axle).applyMatrix4(matrix);
    delta.copy(centre).sub(start);
    const turns=(delta.length()-(axle.x-start.x))/lead;
    link.rotation.set(-turns*Math.PI*2,0,Math.atan2(delta.y,delta.x),"ZXY");
    return centre;
  }};
}

// The main leaf carries two slotted cheeks. A roller on the aft leaf
// follows their curved slots. Build the channels from that leaf's actual
// transform, including the swept hinge. All parts batch with their leaf.
export function aftTrack(fixed:Builder,moving:Builder,lower:(u:number)=>V,
  pose:(extension:number)=>T.Matrix4){
  const a=lower(.863),b=lower(.89),c=lower(.931),d=lower(.956);
  const x=c[0]+.011,y=Math.min(a[1],c[1])-.049,z=c[2];
  const roller=new T.Vector3(x,y,z);
  const path=[0,.25,.5,.75,1].map(t=>roller.clone().applyMatrix4(pose(t)));
  const start=path[0],end=path[path.length-1];
  // Offset perpendicular to travel, including at the closed ends.
  // A vertical gap alone pinches the roller where the inboard slot dives.
  const stations=path.map((point,i)=>{
    const next=path[Math.min(i+1,path.length-1)],prev=path[Math.max(0,i-1)];
    const tangent=next.clone().sub(prev).normalize();
    if(point===start || point===end)point=point.clone().addScaledVector(tangent,point===start ? -.016:.016);
    return {point,tangent};
  });
  const plate=(builder:Builder,colour:string,left:V,right:V,
    front:number,back:number,bottom:number,offset:number,width:number)=>{
    const faces=[-1,1].map(sign=>{
      const h=z+offset+sign*width/2;
      const p:V=[left[0],left[1]+.002,h],q:V=[right[0],right[1]+.002,h];
      const r:V=[back,bottom,h],s:V=[front,bottom,h];
      builder.faces(colour,[p,q,r,r,s,p]);
      return [p,q,r,s,p];
    });
    builder.addOwned(loft(faces),colour,[0,0,0]);
  };
  for(const side of [-1,1]){
    const center=side*.033;
    plate(fixed,cheek,a,b,a[0]+.028,start.x-.021,y-.026,center,.014);
    // Keep the slot open between the flanges so the axle can travel.
    for(const sign of [-1,1]){
      const rings=stations.map(({point:p,tangent:v})=>{
        const at=(d:number,h:number):V=>[p.x-sign*h*v.y,p.y+sign*h*v.x,z+center+d];
        return [at(-.007,.016),at(.007,.016),at(.007,.026),at(-.007,.026),at(-.007,.016)];
      });
      fixed.addOwned(loft(rings),rail,[0,0,0]);
    }
    for(const i of [0,stations.length-1]){
      const {point:p,tangent:v}=stations[i],offset=i ? .005:-.005;
      const stop=new T.BoxGeometry(.01,.052,.014).rotateZ(Math.atan2(v.y,v.x));
      fixed.addOwned(stop,rail,[p.x+offset*v.x,p.y+offset*v.y,z+center]);
    }
    moving.addOwned(new T.CylinderGeometry(.021,.021,.009,10).rotateX(Math.PI/2),
      silver,[x,y,z+side*.047]);
    moving.addOwned(new T.CylinderGeometry(.009,.009,.01,6).rotateX(Math.PI/2),
      pin,[x,y,z+side*.052]);
  }
  plate(moving,steel,c,d,x-.009,x+.012,y-.009,0,.041);
  moving.addOwned(new T.CylinderGeometry(.014,.014,.096,10).rotateX(Math.PI/2),pin,[x,y,z]);
  return roller;
}
