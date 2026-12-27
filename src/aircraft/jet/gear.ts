import * as T from "three";
import {model} from "../../city/harbor/model";
import {alloy,finish,place,steel,shadow,tire,silver,paint} from "./shape";
import type {Jet} from "./flight";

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

export function landingGear(parent:T.Group,lite=false){
  const material=alloy(.547,.241);
  const main=wheel(false,lite),front=wheel(true,lite);
  const legs=[-1,0,1].map(side=>{
    const nose=side===0,r=nose ? .343:.57;
    const h=nose ? 1.777:2.115;
    const pivot=place(parent,[nose ? -13.93:1.67,h,side*2.855],nose ? "Nose gear":"Main bogie");
    const strut=place(pivot,[0,r-h,0]);
    const b=model(),l=h-r;
    // Keep the wheelbase, but rake the top of the main leg forward into
    // the fixed spar. The trunnion stays put as the bogie swings inward.
    const rake=nose ? 0:.548;
    const angle=Math.atan2(rake,l),stretch=Math.hypot(l,rake)/l;
    const rod=(y:number,radius:number,len:number,colour:string)=>{
      b.add(new T.CylinderGeometry(radius,radius,len*stretch,14).rotateZ(angle),colour,[-rake*y/l,y,0]);
    };
    rod(l*.461,.07,l*.952,"#e1edf9");
    rod(l*(nose ? .781:.736),nose ? .093:.134,l*(nose ? .58:.528),steel);
    for(const y of [.18,.519,.61,.893])rod(l*y,nose ? .111:.144,.058,silver);
    b.add(new T.CylinderGeometry(r*.214,r*.218,r*1.107,14).rotateX(Math.PI/2),steel,[0,0,0]);
    b.span(shadow,[-.087-rake*.086,l*.086,0],[-.299-rake*.384,l*.384,0],.047);
    b.span(steel,[-.299-rake*.384,l*.384,0],[-.099-rake*.597,l*.597,0],.046);
    const braces:((travel:number)=>void)[]=[];
    if(!nose){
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
      brace(-rake,-side*.967,.247,.109,steel);
      brace(-.848,-side*.174,.26,.09,silver);
      b.add(new T.CylinderGeometry(.112,.112,.224,16).rotateZ(Math.PI/2),steel,[-rake,l,0]);
      b.add(new T.BoxGeometry(.701,.94,.061).rotateZ(angle),"#a4b2bb",[-rake*.65,l*.65,side*.359]);
      b.add(new T.BoxGeometry(.509,.749,.019).rotateZ(angle),shadow,[-rake*.65,l*.65,side*.312]);
    }else for(const d of [-1,1]){
      b.box(paint,[.199,l*.821,d*.297],.915,.43,.039);
      b.span(steel,[.018,l*.442,d*.075],[.916,l,d*.141],.069);
      b.add(new T.CylinderGeometry(.073,.069,.099,14).rotateZ(Math.PI/2),silver,[-.115,l*.488,d*.097]);
    }
    const leg=finish(strut,b.finish(),material,nose ? "Nose strut":"Main strut");
    const tires=[-1,1].map(d=>{
      const obj=finish(strut,nose ? front:main,material,"Tire");
      obj.position.z=d*r*.43;
      return obj;
    });
    return (s:Jet)=>{
      pivot.visible=s.gear>.046;
      strut.position.y=r-h+s.compression;
      leg.scale.y=1-s.compression/l;
      const folded=(1-s.gear)*Math.PI*.5;
      pivot.rotation.set(folded*side,0,nose ? -folded:0);
      for(const pose of braces)pose(l-s.compression);
      if(nose)pivot.position.y=h+.491*(1-s.gear);
      strut.rotation.y=nose ? -s.steer:0;
      for(const t of tires)t.rotation.z=s.groundRoll/r;
    };
  });
  return (s:Jet)=>legs.forEach(update=>update(s));
}
