import * as T from "three";
import {model} from "../../city/harbor/model";
import {alloy,finish,place,steel,shadow,tire,silver,paint} from "./shape";
import {loft} from "../geometry";
import {stowedAngle} from "./mainWell";
import {noseGear} from "./noseGear";
import type {Jet} from "./flight";
import {mainOffset,mainStation} from "./taxi";

function wheel(nose:boolean,lite:boolean){
  const b=model();
  b.add(new T.LatheGeometry([[.481,-.291],[.641,-.326],[.878,-.315],[.983,-.22],
    [1,-.141],[1,.141],[.983,.22],[.878,.315],[.641,.326],[.481,.291]]
    .map(([r,y])=>new T.Vector2(r,y)),lite ? 16:34).rotateX(Math.PI/2),tire,[0,0,0]);
  b.add(new T.CylinderGeometry(.485,.485,.599,22).rotateX(Math.PI/2),shadow,[0,0,0]);
  for(const d of [-1,1]){
    b.add(new T.TorusGeometry(.454,.042,5,26),steel,[0,0,.304*d]);
    b.add(new T.CylinderGeometry(.346,.371,.057,22).rotateX(Math.PI/2),silver,[0,0,.309*d]);
    b.add(new T.CylinderGeometry(.139,.149,.088,20).rotateX(Math.PI/2),steel,[0,0,.335*d]);
    if(lite)continue;
    for(const r of [.532,.764,.852])b.add(new T.TorusGeometry(r,.014,4,28),"#262e39",[0,0,.318*d]);
    for(let j=0;j<10;j++){
      const a=j*Math.PI*.2;
      b.add(new T.CylinderGeometry(.064,.064,.033,8).rotateX(Math.PI/2),shadow,[.252*Math.cos(a),.252*Math.sin(a),.343*d]);
    }
    b.box(paint,[.583,.147,.331*d],.138,.057,.013);
  }
  const r=nose ? .343:.57;
  return b.finish().scale(r,r,r);
}



// Order the shared wheel indices once. At full stow the outboard caps
// and tire carcasses occlude the interior hub hardware. Keep the complete
// rims, bolts, barrels and both sidewalls available as soon as a leg moves.
function stowedWheels(geometry:T.BufferGeometry){
  const p=geometry.getAttribute("position"),index=geometry.getIndex()!;
  const surface:number[]=[],hardware:number[]=[];
  const casing=(i:number)=>p.getX(i)**2+p.getY(i)**2>.286**2;
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    const batch=casing(a) || casing(b) || casing(c) ? surface:hardware;
    batch.push(a,b,c);
  }
  geometry.setIndex(surface.concat(hardware));
  const visible=surface.length,total=index.count;
  return (stowed:boolean)=>geometry.setDrawRange(0,stowed ? visible:total);
}

function wheelCover(lite:boolean){
  const cap=model();
  const points=[[.001,.233],[.083,.233],[.216,.209],[.261,.202],[.286,.185],[.289,.171]];
  cap.addOwned(new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),lite ? 16:32).rotateX(Math.PI/2),paint,[0,0,0]);
  cap.addOwned(new T.CylinderGeometry(.041,.044,.018,12).rotateX(Math.PI/2),steel,[0,0,.235]);
  if(!lite)for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    cap.addOwned(new T.CylinderGeometry(.012,.012,.011,6).rotateX(Math.PI/2),shadow,[.23*Math.cos(a),.23*Math.sin(a),.209]);
  }
  return cap.finish();
}

export function landingGear(parent:T.Group,lite=false){
  const material=alloy(.547,.241);
  const main=wheel(false,lite),front=wheel(true,lite),cap=wheelCover(lite);
  const limit=stowedWheels(main);
  const steer=noseGear(parent,material,front,lite);
  const legs=[-1,1].map(side=>{
    const r=.57,h=2.115;
    const pivot=place(parent,[mainStation,h,side*mainOffset],"Main bogie");
    const strut=place(pivot,[0,r-h,0]);
    const b=model(),l=h-r;
    // Keep the wheelbase, but rake the top of the main leg forward into
    // the fixed spar. The trunnion stays put as the bogie swings inward.
    const rake=.548;
    const angle=Math.atan2(rake,l),stretch=Math.hypot(l,rake)/l;
    const rod=(y:number,radius:number,len:number,colour:string)=>{
      b.add(new T.CylinderGeometry(radius,radius,len*stretch,14).rotateZ(angle),colour,[-rake*y/l,y,0]);
    };
    // Keep the lower piston between the two tire sidewalls. The
    // collars and brace pins sit above the fully compressed tire.
    rod(l*.461,.039,l*.952,"#e1edf9");
    rod(l*.736,.134,l*.528,steel);
    for(const y of [.464,.519,.61,.893])rod(l*y,.144,.058,silver);
    b.add(new T.CylinderGeometry(r*.214,r*.218,r*1.107,14).rotateX(Math.PI/2),steel,[0,0,0]);
    b.span(shadow,[-.087-rake*.086,l*.086,0],[-.299-rake*.384,l*.384,0],.047);
    b.span(steel,[-.299-rake*.384,l*.384,0],[-.099-rake*.597,l*.597,0],.046);
    const braces:((travel:number)=>void)[]=[];
    // In the folding leg's frame the upper fittings rotate the other
    // way. Keeping them on the spar prevents a brace sweeping upward
    // through the spoiler as the wheels enter the well.
    const brace=(x:number,z:number,at:number,width:number,colour:string)=>{
      const part=model();
      part.box(colour,[0,0,0],width,1,width);
      const bar=finish(pivot,part.finish(),material,"Main gear brace");
      const up=new T.Vector3(0,1,0),delta=new T.Vector3();
      braces.push(travel=>{
        const angle=pivot.rotation.x;
        delta.set(x,z*Math.sin(angle),z*Math.cos(angle));
        bar.position.set(-rake*at,-travel*(1-at),0);
        delta.sub(bar.position);
        bar.position.addScaledVector(delta,.5);
        bar.scale.y=delta.length();
        bar.quaternion.setFromUnitVectors(up,delta.normalize());
      });
    };
    brace(-rake,-side*.967,.488,.109,steel);
    brace(-.848,-side*.174,.68,.09,silver);
    b.add(new T.CylinderGeometry(.112,.112,.224,16).rotateZ(Math.PI/2),steel,[-rake,l,0]);
    // Fair the outer face of the leg into the sloping belly at stow.
    const rows=[.409,.61,.829,.988].map(u=>{
      const gap=.389-.296*(u-.409)/.579;
      const x=-rake*u,y=l*u,w=.342;
      const p=(dx:number,dz:number):[number,number,number]=>[x+dx,y,side*(gap+dz)];
      return [p(-w,-.026),p(-w,.006),p(w,.006),p(w,-.026),p(-w,-.026)];
    });
    b.addOwned(loft(rows),paint,[0,0,0]);
    for(const edge of [rows[0],rows[rows.length-1]]){
      b.faces(steel,[edge[0],edge[1],edge[2],edge[2],edge[3],edge[0]]);
    }
    for(const u of [.5,.78]){
      const x=-rake*u,y=l*u;
      b.span(steel,[x,y,side*.09],[x,y,side*(.38-.296*(u-.409)/.579)],.052);
    }
    const leg=finish(strut,b.finish(),material,"Main strut");
    const tires=[-1,1].map(d=>{
      const obj=finish(strut,main,material,"Tire");
      obj.position.z=d*r*.43;
      if(d===side)finish(obj,cap,material,"Outboard hubcap").scale.z=d;
      return obj;
    });
    return (s:Jet)=>{
      strut.position.y=r-h+s.compression;
      leg.scale.y=1-s.compression/l;
      const folded=(1-s.gear)*stowedAngle;
      pivot.rotation.x=folded*side;
      for(const pose of braces)pose(l-s.compression);
      for(const t of tires)t.rotation.z=(s.groundRoll+(side*mainOffset+t.position.z)*s.groundYaw)/r;
    };
  });
  return (s:Jet,night=0)=>{
    limit(s.gear===0);
    steer(s,night);
    for(const update of legs)update(s);
  };
}
