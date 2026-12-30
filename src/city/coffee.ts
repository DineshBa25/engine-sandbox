import * as T from "three";
import { unitsPerMetre as scale, vehicleLayout } from "../components/powertrain/layout";
import type { Seat } from "./cafe/plan";
import type { Encounter } from "./sidewalks";
import { cans,isCan,scannerZ,scanTime,type Basket } from "./architecture/marketGoods";
import { carryCan } from "./architecture/drinkCan";

export const menu={
  ramp:{name:"Cinnamon latte",sleeve:"#157879",brew:"Steaming milk with a pinch of cinnamon...",taste:"Cinnamon, toasted sugar and silky foam."},
  sound:{name:"Honey cold brew",sleeve:"#cc3e50",brew:"Stirring wildflower honey into cold brew...",taste:"Bright orange peel, honey and a little sea salt."},
  cortado:{name:"Maple cortado",sleeve:"#ad5426",brew:"Pulling two shots and steaming milk...",taste:"Maple, brown butter, then dark chocolate."},
  house:{name:"House roast",sleeve:"#1d604b",brew:"Grinding beans for your house roast...",taste:"A warm, nutty finish."},
  bay:{name:"Bay Blend",sleeve:"#146e8b",brew:"Pouring a Bay Blend...",taste:"Dark cocoa with a hint of sea salt."},
  sky:{name:"Sky Bar espresso",sleeve:"#986c2f",brew:"Pulling an espresso...",taste:"Bright citrus, with a thick crema."},
  match:{name:"Double espresso",sleeve:"#bf3128",brew:"Two shots coming up...",taste:"Strong enough for extra time."},
  showroom:{name:"Alder double shot",sleeve:"#c34c21",brew:"Pulling a double shot...",taste:"A little burnt caramel, then hazelnut."},
  park:{name:"Oat flat white",sleeve:"#127976",brew:"Steaming oat milk for your flat white...",taste:"Silky foam and toasted oats."},
  ...cans,
  cider:{name:"Orchard cider",sleeve:"#982e1f",brew:"Filling your cup from the barrel…",taste:"Tart apple skins and a sweet finish."},
};
export type Drink=keyof typeof menu;
export type Order={x:number;z:number;shop:string;drink:Drink;ready:number;reply:string};
export type Service=Pick<Order,"x"|"z"|"drink"> & {progress:number};
const brewTime=2;
export function service(pending?:Order,now=performance.now()/1000):Service|undefined {
  if(!pending) return;
  const {x,z,drink,ready}=pending;
  return {x,z,drink,progress:T.MathUtils.clamp(1+(now-ready)/brewTime,0,1)};
}
export function validDrink(value:unknown):value is Drink {
  return typeof value==="string" && Object.prototype.hasOwnProperty.call(menu,value);
}
export function orderAt(e:Encounter,now:number):Order {
  if(!e.cafe) throw new Error("Not a coffee counter");
  return {x:e.x,z:e.z,shop:e.name,drink:e.cafe,ready:now+brewTime,reply:e.reply};
}

export function sameCounter(order:Order,encounter?:Encounter) {
  return order.drink===encounter?.cafe && order.x===encounter.x && order.z===encounter.z;
}

export function cupModel() {
  const cup=new T.Group();
  cup.name="Takeaway";
  const band=(r:number,b:number,h:number,y:number,color:string)=>{
    const mesh=new T.Mesh(new T.CylinderGeometry(r,b,h,32),new T.MeshStandardMaterial({color}));
    mesh.position.y=y;
    cup.add(mesh);
    return mesh.material;
  };
  band(.047,.031,.137,0,"#fff4d5");
  const sleeve=band(.045,.038,.068,-.007,menu.house.sleeve);
  band(.051,.051,.009,.071,"#25262b");
  band(.044,.048,.012,.081,"#282931");
  band(.031,.031,.004,.087,"#1e2026");
  const tab=new T.Mesh(new T.BoxGeometry(.019,.004,.008),new T.MeshBasicMaterial({color:"#070808"}));
  tab.position.set(.004,.088,.035);
  cup.add(tab);
  cup.visible=false;
  const paper=cup.children.slice();
  let can:ReturnType<typeof carryCan>|undefined;
  function fill(drink:Drink,unit:number) {
    if(isCan(drink)) {
      if(!can) {
        can=carryCan();
        cup.add(can.group);
      }
      can.group.visible=true;
      can.fill(drink);
      for(const child of paper)child.visible=false;
      cup.scale.setScalar(unit);
      return;
    }
    if(can?.group.visible) {
      can.group.visible=false;
      for(const child of paper)child.visible=true;
    }
    const size=drink==="match" || drink==="sky" || drink==="showroom" || drink==="cortado" ? .76:1;
    sleeve.color.set(menu[drink].sleeve);
    cup.scale.setScalar(unit*size);
  }
  return {cup,fill};
}

export function paperCup(camera:T.PerspectiveCamera) {
  const {cup,fill}=cupModel();
  camera.add(cup);
  let drinking=-Infinity;
  let liftOff=-Infinity;
  let lastScanner:number|undefined;
  const rest=new T.Vector3(), upright=new T.Quaternion();
  return {
    hide(){cup.visible=false;drinking=liftOff=-Infinity;lastScanner=undefined;},
    sip(now:number){drinking=now;},
    update(carrying:boolean,drink:Drink,now:number,bob:number,seat?:Seat,basket?:Basket) {
      const t=Math.min(1,(now-drinking)/.94);
      cup.visible=carrying || t<1;
      if(!cup.visible) return;
      const lift=Math.sin(t*Math.PI)**2;
      fill(drink,scale);
      cup.position.set(Math.min(1.12,camera.aspect*.91)*(1-.85*lift),
        -.861+.027*Math.sin(bob*.5)+.537*lift-(carrying ? 0:Math.max(0,t-.62)*2.8),-1.75+.97*lift);
      cup.rotation.set(.22-.87*lift,.17,-.11);
      let scanner=basket?.paid ? undefined:basket?.till;
      let weight=1;
      if(isCan(drink)) {
        // Keep the label clear of the walking controls in narrow views.
        const half=1.75*Math.tan(camera.fov*Math.PI/360);
        cup.position.x=half*Math.min(.65,.58*camera.aspect)*(1-.85*lift);
        cup.position.y+=.861-(camera.aspect<.8 ? .15:.30)*half;
        cup.rotation.y=Math.atan2(-cup.position.x,-cup.position.z);
        if(scanner!==undefined) {
          lastScanner=scanner;
          liftOff=-Infinity;
          if(basket?.readAt!==undefined)weight=1-T.MathUtils.smoothstep(basket.readAt-now,0,scanTime);
        } else if(lastScanner!==undefined) {
          if(liftOff===-Infinity)liftOff=now;
          weight=1-T.MathUtils.smoothstep(now-liftOff,0,scanTime);
          if(weight>0)scanner=lastScanner;
          else lastScanner=undefined;
        }
      }
      if((seat || scanner!==undefined) && (carrying || t<.42)) {
        // The cup is camera-parented for sipping. Keep the rest pose fixed
        // on the actual table or ledge even while looking around.
        const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
        upright.copy(camera.quaternion).invert();
        const place=scanner===undefined ? seat!.cup:{x:scanner,y:1.286,z:scannerZ};
        rest.set(place.x*scale,ground+place.y*scale+.0685*cup.scale.y,place.z*scale)
          .sub(camera.position).applyQuaternion(upright);
        const down=weight*(carrying ? 1:1-T.MathUtils.smoothstep(t,0,.42));
        cup.position.lerp(rest,down);
        if(scanner!==undefined)cup.position.y+=.32*Math.sin(down*Math.PI);
        cup.quaternion.slerp(upright,down);
      }
    }
  };
}
