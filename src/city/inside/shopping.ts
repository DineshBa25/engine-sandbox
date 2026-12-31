import * as T from "three";
import type {HomeAction} from "../architecture/homeAccess";
import type {Point} from "../plan";
import {kit,type Kit} from "./kit";
import type {Bay,Layout} from "./layout";
import {crop} from "./marketSigns";
import type {Harvest} from "../retail/ripeApple";

const station=(b:Bay)=>{
  const yaw=-b.turn*Math.PI/2;
  const side=Math.abs(b.turn)===1;
  const depth=(side ? b.w:b.d)/2;
  return {yaw,nx:Math.sin(yaw),nz:Math.cos(yaw),depth,width:side ? b.d:b.w,plate:depth-.5};
};
const surface=.9,printerX=-.435,readerX=.432,steel="#aab4b6",black="#20262d";
type Item=ReturnType<typeof crop>;
export type Purchase={item:Item;market:string;picked?:Harvest};
export const price=(item:Item)=>"$"+(item[4]/100).toFixed(2);

export function checkout(k:Kit,b:Bay,{ink,wood,gold,stone}:Layout["palette"]){
  const {yaw,width,depth,plate}=station(b);
  const {box,lit}=k;
  k.local(b.x,b.z,yaw);
  box(ink,0,.415,.34,width-.48,.82,2*depth-1.04);
  box(stone,0,surface-.04,.34,width-.24,.08,2*depth-.88);
  box(wood,0,.45,depth-.175,width-.55,.64,.04);
  for(const y of [.163,.743])box(gold,0,y,depth-.15,width-.61,.025,.018);
  // Glass weighing plate, receipt slot, raised display and card reader.
  box(steel,0,.914,plate,.61,.028,.5);
  box(black,0,.931,plate,.43,.008,.33);
  for(const s of [-1,1])lit("#ff8068",s*.164,.937,plate,.008,.005,.272);
  box(black,0,1.12,plate-.47,.118,.44,.092);
  box(black,0,1.34,plate-.424,.58,.342,.083);
  lit("#12383f",0,1.34,plate-.38,.533,.298,.012);
  lit("#69cca9",-.136,1.421,plate-.371,.183,.041,.008);
  for(let i=0;i<3;i++){
    lit(stone,-.099,1.33-i*.046,plate-.371,.25-i*.045,.016,.008);
    lit(gold,.177,1.33-i*.046,plate-.371,.091,.016,.008);
  }
  box(black,printerX,1,plate,.216,.2,.302);
  box(steel,printerX,1.101,plate,.174,.01,.058);
  box(black,printerX,1.108,plate,.145,.007,.017);
  box(black,readerX,.986,plate,.19,.158,.266,0,.32);
  lit("#91e6d5",readerX,1.086,plate-.036,.146,.01,.103,0,.32);
  for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)
    box(j===2 && i===1 ? "#6bc983":steel,readerX+i*.044,1.065-j*.011,plate+.036+j*.034,.035,.012,.024,0,.32);
}

export function paperBag(root:T.Object3D){
  const bag=new T.Group();
  bag.name="Market purchase";
  root.add(bag);
  const k=kit(bag),{box}=k;
  const kraft="#c68e58";
  box("#815333",0,.005,0,.186,.01,.152);
  for(const s of [-1,1]){
    box("#a16c40",s*.091,.071,0,.005,.14,.151);
    box(kraft,0,.071,s*.076,.19,.14,.005);
    box("#e3b57f",0,.14,s*.077,.191,.015,.008);
    box("#ae794a",s*.091,.141,0,.007,.012,.15);
    for(let i=-1;i<=1;i++)box("#316246",i*.039,.089,s*.079,.018,.041,.002,-.36);
  }
  const fruit=new T.Mesh(new T.SphereGeometry(.5,20,14),new T.MeshLambertMaterial());
  bag.add(fruit);
  box("#683f23",.009,.208,.007,.006,.04,.006,.22);
  k.ball("#65963f",-.011,.217,.005,.054,.013,.026,-.25,.21);
  k.finish();
  return {bag,display(item:Item,lit:boolean){
    const tall=item[3]==="pear" || item[3]==="lemon";
    const size=item[3]==="melon" || item[3]==="pomelo" ? .148:.114;
    fruit.position.set(.014,.144,.009);
    fruit.scale.set(size,tall ? .14:size*.96,size*.86);
    fruit.material.color.set(item[2]).multiplyScalar(lit ? 1:.35);
    bag.userData.dimmer.value=lit ? 1:.12;
  }};
}

function register(root:T.Group,l:Layout){
  const desk=new T.Group(),paper=new T.Group(),k=kit(paper);
  desk.name="Market register";
  paper.name="Receipt";
  root.add(desk);
  desk.add(paper);
  k.box("#fffae8",0,.086,0,.119,.172,.002);
  for(let i=0;i<6;i++)k.box("#423632",0,.149-i*.012,.002,.085-.009*(i%3),.004,.001);
  for(let i=-6;i<=6;i++)k.box(black,i*.007,.05,.002,i%3 ? .003:.005,.028,.001);
  k.finish();
  const canvas=document.createElement("canvas");
  canvas.width=384;canvas.height=216;
  const c=canvas.getContext("2d")!;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.54,.305),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  screen.position.set(0,1.34,-.357);
  desk.add(screen);
  let last:Item|undefined,settled=false;
  return {desk,display(item:Item,paid:boolean,travel:number){
    paper.visible=paid;
    paper.position.set(printerX,1.111,0);
    paper.scale.y=travel;
    if(last===item && paid===settled)return;
    last=item;settled=paid;
    c.fillStyle="#102d31";c.fillRect(0,0,384,216);
    c.fillStyle=l.palette.ink;c.fillRect(0,0,384,65);
    c.fillStyle="#fff5de";c.font="bold 43px Georgia,serif";
    c.fillText(l.market!,15,48,354);
    c.font="bold 43px Arial,sans-serif";
    c.fillText("1 × "+item[3],15,122,350);
    c.fillStyle=paid ? "#9becaa":"#ffe29b";
    c.font="bold 54px Arial,sans-serif";
    c.fillText((paid ? "Paid   ":"Total   ")+price(item),15,191,350);
    texture.needsUpdate=true;
  }};
}

// Keep a visit on the occupied floor. A glass-door preview can become
// the real room without creating a second till or keeping the last sale.
export function produceVisit(root:T.Group,l:Layout){
  const back=l.walls.find(r=>r.w>r.d && r.z<0)!;
  const stalls=l.bays.filter(b=>b.z>back.z && (b.kind==="counter" || b.kind==="market"))
    .map(b=>({b,...station(b),fruit:b.kind==="market" ? crop(l,b):undefined}));
  type Stall=typeof stalls[number];
  let goods:ReturnType<typeof paperBag>|undefined,terminal:ReturnType<typeof register>|undefined;
  let item:Stall["fruit"],till:Stall|undefined;
  let paid=false,receipt=0,focus=0;
  const view=new T.Euler();
  function clear(){
    item=undefined;
    till=undefined;
    receipt=0;
    paid=false;
    if(goods)goods.bag.visible=false;
    if(terminal)terminal.desk.visible=false;
  }
  function action(stall:Stall,ring:()=>void,purchases:Purchase[]):HomeAction|undefined{
    const fruit=stall.fruit;
    if(fruit){
      if(fruit===item)return {title:"Put back "+fruit[3],use:clear};
      return {title:(item ? "Swap for ":"Pick ")+fruit[3],use(){item=fruit;}};
    }
    if(!item)return;
    if(!till)return {title:"Scan "+item[3],use(){
      till=stall;
      ring();
    }};
    if(!paid){
      const sale=item;
      return {title:"Pay "+price(sale),use(){
        // Keep the receipt on the till and the purchase on the walk.
        // Moving away from the plate after paying also takes the bag.
        if(paid || item!==sale || till!==stall)return;
        paid=true;
        purchases.push({item:sale,market:l.market!});
      }};
    }
    return {title:"Take bag",use:clear};
  }
  function update(p:Point,h:number,pitch:number,aspect:number,dt:number,ring:()=>void,purchases:Purchase[]){
    const c=Math.cos(h),s=Math.sin(h);
    const stall=stalls.find(({b,nx,nz,depth,width,fruit})=>{
      const dx=p.x-b.x,dz=p.z-b.z;
      const distance=nx*dx+nz*dz-depth,side=nz*dx-nx*dz;
      return distance>=0 && distance<=1.24 && Math.abs(side)<(fruit ? width*.46:.99) && nx*c+nz*s>.52;
    });
    // Turning away takes the bag off the plate. An unpaid item can be
    // returned to its bin or carried to a different till.
    if(till && stall!==till){
      if(paid)clear();
      till=undefined;
    }
    focus=T.MathUtils.damp(focus,till ? 1:0,10,dt);
    if(item){
      goods??=paperBag(root);
      const {bag}=goods;
      bag.visible=true;
      receipt=paid ? Math.min(1,receipt+dt*3):0;
      goods.display(item,l.controls!.lit);
      if(till){
        const {b,nx,nz,plate,yaw}=till;
        bag.position.set(b.x+nx*plate,.936,b.z+nz*plate);
        bag.rotation.y=yaw;
        terminal??=register(root,l);
        terminal.desk.visible=true;
        terminal.desk.position.set(bag.position.x,0,bag.position.z);
        terminal.desk.rotation.y=yaw;
        terminal.display(item,paid,receipt);
      }else{
        if(terminal)terminal.desk.visible=false;
        // Position the bag in the room so walls and the counter can
        // occlude it. Keep the rim visible on narrow portrait screens.
        view.set(pitch,Math.PI/2-h,0,"YXZ");
        bag.position.set(Math.min(.34,aspect*.215),-.457,-.57).applyEuler(view);
        bag.position.x+=p.x;bag.position.z+=p.z;bag.position.y+=1.682;
        bag.rotation.y=view.y-.22;
      }
    }
    return stall && action(stall,ring,purchases);
  }
  return {update,clear,get tilt(){return focus*.35;},get busy(){return !!item;}};
}
