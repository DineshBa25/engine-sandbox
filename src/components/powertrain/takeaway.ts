import * as T from "three";
import { cupModel, type Drink } from "../../city/coffee";
import { driverAnchor } from "../../city/fleet/interiors";
import type { StreetSession } from "../../city/walk";
import type { VehicleModel } from "./vehicles";
import { unitsPerMetre } from "./layout";
import { consoles, cupDepth, cupSeat } from "./consoleWells";

// The two large models and the F-150 have molded wells. The other
// consoles receive a removable rubber holder behind the selector.
export function cupHolder(kind:VehicleModel) {
  switch(kind) {
    case "sierra":
    case "integra":return cupSeat(consoles[kind]);
    case "pickup":return new T.Vector3(-.485,.935,-.077);
    case "carrera":return new T.Vector3(.076,.497,0);
    case "runner":return new T.Vector3(-.390,.942,-.046);
    case "mini":return new T.Vector3(.119,.4655,0);
    case "miata":return new T.Vector3(.328,.485,-.038);
    case "prius":return new T.Vector3(-.183,.494,0);
    default:{
      const [x,y]=driverAnchor[kind];
      return new T.Vector3(x-.342,y+.135,-.046);
    }
  }
}

export function takeaway(body:T.Group,kind:VehicleModel,session:StreetSession) {
  const {cup,fill}=cupModel();
  const holder=cupHolder(kind);
  const unit=kind==="sierra" ? unitsPerMetre:1;
  const rise=kind==="sierra" || kind==="integra" ? (cupDepth+.014)*unit:0;
  const insert=new T.Mesh(new T.CylinderGeometry(.053,.055,.045,24,1,true),
    new T.MeshStandardMaterial({color:0x171a1e,roughness:.7,side:T.DoubleSide}));
  insert.position.copy(holder);
  insert.position.y+=unit*.021;
  insert.scale.setScalar(unit);
  const lip=new T.Mesh(new T.TorusGeometry(.053,.0035,6,24),new T.MeshStandardMaterial({color:0x64666f,metalness:.66}));
  lip.rotation.x=Math.PI/2;
  lip.position.y=.022;
  insert.add(lip);
  body.add(cup,insert);
  const adapter=kind!=="integra" && kind!=="pickup" && kind!=="sierra";
  const atMouth=new T.Vector3();
  const rest=new T.Vector3();
  let drinking:Drink|undefined,start=0;
  return (now:number,camera:T.PerspectiveCamera,seated:boolean,visible:boolean,speed:number)=>{
    if(!session.pose && session.action) {
      session.action=false;
      if(session.carrying && Math.abs(speed)<.65) {
        drinking=session.drink??"house";
        session.carrying=false;
        start=now;
      }
    }
    if(!seated || !visible || session.pose || now-start>=1140 || Math.abs(speed)>=.65) drinking=undefined;
    insert.visible=adapter && visible;
    cup.visible=visible && !session.pose && (session.carrying || !!drinking);
    if(!cup.visible) return;
    fill(drinking??session.drink??"house",unit);
    rest.copy(holder);
    rest.y+=.0685*cup.scale.y;
    cup.position.copy(rest);
    cup.rotation.set(0,0,0);
    if(!drinking) return;
    const t=(now-start)/1140;
    // Lift vertically in the body frame before crossing the trim ring.
    cup.position.y+=rise*T.MathUtils.smoothstep(t,0,.155);
    const reach=T.MathUtils.smoothstep(t,rise ? .155:0,.45);
    atMouth.set(.65*(1-reach),-.48-.84*T.MathUtils.smoothstep(t,.71,1),-.87);
    atMouth.applyQuaternion(camera.quaternion).add(camera.position);
    body.worldToLocal(atMouth);
    cup.position.lerp(atMouth,reach);
    cup.rotation.z=-.91*Math.sin(Math.PI*T.MathUtils.smoothstep(t,.33,.89));
  };
}
