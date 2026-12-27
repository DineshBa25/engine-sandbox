import {strip} from "./flight";

// Metres in the common Port Alder world. The concrete apron begins at
// the far ends of the two connectors. The parallel line serves both.
export const exits=[{name:"A",x:-27},{name:"B",x:-550}] as const;
export const taxi={halfWidth:10,apron:-46,parallel:-66,radius:16,minX:-588,maxX:-8};
export const jetStand={x:-240,stop:-107,halfWidth:22};

// Support the whole tire footprint at a join. The three pavement rectangles
// meet without a gap, even when front and rear axles are on different ones.
export function paved(x:number,z:number,margin:number){
  if(x<strip.end+margin || x>strip.start-margin || z>strip.halfWidth-margin)return false;
  if(z>=-strip.halfWidth+margin)return true;
  if(z<=taxi.apron-margin){
    if(x<taxi.minX+margin || x>taxi.maxX-margin)return false;
    if(z>=-89+margin)return true;
    // The row of light aircraft is occupied. Only J1 has a jet lead-in.
    return Math.abs(x-jetStand.x)<=jetStand.halfWidth-margin && z>=-113+margin;
  }
  return exits.some(exit=>Math.abs(x-exit.x)<=taxi.halfWidth-margin);
}
