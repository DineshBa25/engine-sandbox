import {bayNumber,freeSpaces} from "./locator";
import {charcoal,type Kit} from "./kit";
import {floorName,run,turn} from "./sites";
import type {Stall} from "./layout";

const available="#44ffc3",ev="#84cfff",occupied="#ff745b",mine="#ffbd60";

// Register each address once with the level sign atlas and emissive batch.
// Roof bays carry the indicator on the guard rail instead of in midair.
function address(k:Kit,bay:Stall) {
  const {b,g,level}=k;
  const {u,v,side,charging,model}=bay;
  const rail=g.above && level===g.levels;
  const floor=floorName(g,level);
  const title=floor+"    /    "+bayNumber(bay);
  const back=v+side*3.31;
  const angle=side>0 ? Math.PI:0;
  const y=g.above ? .754:2.963;
  const z=back-side*(g.above ? .081:.17);
  const lampY=rail ? 1.291:g.above ? 3.111:3.011;
  const lampZ=rail ? back:v-side*3.15;
  if(!rail)b.box(charcoal,[u,(4.26+lampY)/2,lampZ],.045,4.26-lampY,.045);
  b.box(charcoal,[u,lampY+.094,lampZ],.432,.119,.291);
  const color=charging ? ev:available;
  const lamp=k.lamp([u,lampY,lampZ],[.356,.134,.242],model ? occupied:color);
  if(model) {
    k.sign(u,y,z,2.21,.555,angle,title,g.private ? "ALDER   /   COLLECTION":"RESERVED");
    return;
  }
  const sign=k.board(u,y,z,2.21,.555,angle,[
    {title,line:charging ? "EV   /   22 KW":"AVAILABLE",tone:color},
    {title,line:"YOUR CAR",tone:mine},
  ]);
  return (here:boolean)=>{
    lamp(here ? mine:color);
    sign(Number(here));
  };
}

export function vacancyBoard(k:Kit,bays:Stall[]) {
  const {g,level}=k;
  const slots=new Map<number,(here:boolean)=>void>();
  for(const bay of bays) {
    const change=address(k,bay);
    if(change)slots.set(bay.id,change);
  }
  const d=level%2 ? 1:-1;
  const count=freeSpaces(g,level);
  const landing=g.private ? undefined:k.board((d>0 ? run:0)-d*.057,3.716,d>0 ? 0:turn,3.863,.603,-d*Math.PI/2,
    [count,count-1].map(n=>({title:floorName(g,level)+"   /   "+n+" OPEN",line:"",tone:available})));
  let last:number|undefined;
  return (bay?:Stall)=>{
    if(bay?.id===last)return;
    if(last!==undefined)slots.get(last)?.(false);
    if(bay)slots.get(bay.id)?.(true);
    landing?.(Number(!!bay));
    last=bay?.id;
  };
}
