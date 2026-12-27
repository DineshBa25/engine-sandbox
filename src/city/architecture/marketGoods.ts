import { coolerFace, coolerOffsets, insideMarket, marketFront, station } from "../fuel";
import type { Pose } from "../plan";

export const cans={
  lime:{name:"Lime fizz",sleeve:"#167453",cents:175,taste:"Cold lime and a dry, sparkling finish."},
  orange:{name:"Orange soda",sleeve:"#d45216",cents:225,taste:"Sweet orange with a little bitter peel."},
  cherry:{name:"Black cherry",sleeve:"#92244a",cents:250,taste:"Dark cherries and a hint of vanilla."},
};
export type Can=keyof typeof cans;
export const flavours=Object.keys(cans) as Can[];
export const isCan=(key?:string):key is Can=>!!key && Object.prototype.hasOwnProperty.call(cans,key);
export const cost=(drink:Can)=>"$"+(cans[drink].cents/100).toFixed(2);
export const tills=[station.x-4.75,station.x+4.75];
export const scannerZ=marketFront+3.042;
export const shelfX=[station.x-coolerOffsets[0],station.x+coolerOffsets[0]];
export const slots=shelfX.flatMap(centre=>flavours.map((drink,i)=>({drink,x:centre+(.62*(1-i))})));
export const scanTime=.24;
export type Basket={slot:typeof slots[number];till?:number;readAt?:number;paid?:boolean};
type Choice={name:string;line:string;action:string;slot?:typeof slots[number];till?:number};

// Test the projected line of sight as well as reach. A customer behind a
// register or on the other side of the wall cannot operate a scanner.
export function marketChoice(p:Pose,basket?:Basket):Choice|undefined {
  if(!insideMarket(p) || basket?.paid)return;
  const forward=-Math.sin(p.heading);
  const depth=coolerFace-p.z;
  if(forward>.32 && depth>0 && depth<=1.45) {
    const aim=p.x-depth*Math.cos(p.heading)/forward;
    const slot=slots.find(s=>Math.abs(s.x-aim)<=.31 && Math.abs(s.x-p.x)<1.1);
    if(slot) {
      const {drink}=slot;
      return {slot,name:cans[drink].name,line:"355 ml · "+cost(drink),
        action:basket?.slot===slot ? "Put back":basket ? "Swap":"Take"};
    }
  }
  if(!basket)return;
  const {drink}=basket.slot;
  const till=tills.find(x=>Math.abs(x-p.x)<.91 && scannerZ-p.z>.33 && scannerZ-p.z<1.56 &&
    forward*(scannerZ-p.z)-Math.cos(p.heading)*(x-p.x)>.28);
  const name=cans[drink].name;
  if(till!==undefined) {
    const scanned=basket.till===till;
    if(scanned && basket.readAt!==undefined)return {name,till,line:"Scanning…",action:""};
    return {name,till,line:scanned ? "1 item · Scanned":"Self checkout · "+cost(drink),
      action:scanned ? "Pay "+cost(drink):"Scan"};
  }
  return {name,line:p.z>marketFront+3 ? "Checkout by exit":"Face a scanner",action:""};
}

export function marketVisit() {
  let basket:Basket|undefined;
  function update(p:Pose,activate:boolean,now:number) {
    const choice=marketChoice(p,basket);
    if(!insideMarket(p))basket=undefined;
    // Stepping away retrieves an unpurchased can from the scanner.
    if(basket && !basket.paid && basket.till!==choice?.till) {
      basket.till=basket.readAt=undefined;
    }
    if(basket?.readAt!==undefined) {
      if(now<basket.readAt)return {choice};
      basket.readAt=undefined;
      return {scan:true,choice:marketChoice(p,basket)};
    }
    if(activate && choice?.slot) {
      basket=choice.slot===basket?.slot ? undefined:{slot:choice.slot};
    } else if(activate && basket && choice?.till!==undefined) {
      if(basket.till!==choice.till) {
        basket.till=choice.till;
        basket.readAt=now+scanTime;
        return {choice:marketChoice(p,basket)};
      }
      basket.paid=true;
      return {purchase:basket.slot.drink};
    }
    return {choice:activate ? marketChoice(p,basket):choice};
  }
  return {
    get basket(){return basket;},
    get held(){return basket && !basket.paid ? basket.slot.drink:undefined;},
    clear(){basket=undefined;},
    update,
  };
}
