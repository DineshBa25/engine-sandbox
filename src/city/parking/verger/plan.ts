import {floorY,orchard,verger,worldPoint} from "../sites";

export const height=floorY(orchard,orchard.levels);
export const spot=(x:number,z:number)=>worldPoint(orchard,verger.entry+x,verger.centre+z);
export const counter=11.14,teaStop={u:verger.entry+counter-1.14,v:verger.centre};
export const tables=[{x:3.37,z:-3.68},{x:7.98,z:-3.68},{x:3.37,z:3.68},{x:7.98,z:3.68}];
export const teacup=({x,z}:typeof tables[number])=>({x:x-.076,z:z-.431*Math.sign(z)});
export const sweets=[
  {name:"Pear tart",detail:"Poached pear, almond cream and vanilla",color:"#ffbf69",v:-2.584},
  {name:"Fraisier",detail:"Strawberries, pistachio and chiffon",color:"#ffa59a",v:0},
  {name:"Macarons",detail:"Blackcurrant, rose and lemon",color:"#aacf8b",v:2.584},
] as const;
export function gardenBlocked(u:number,v:number,r:number){
  const x=u-verger.entry,z=Math.abs(v-verger.centre);
  if(x<.59+r && z>verger.door-.17-r)return true;
  if(x>counter-.077-r && z<4.174+r || x>10.593-r && z>4-r)return true;
  if(x<1.29+r && z>5.03-r || z>5.965-r)return true;
  if([1.37,5.662,10.03].some(a=>Math.hypot(a-x,5.632-z)<.667+r))return true;
  return tables.some(t=>t.z>0 && Math.abs(t.x-x)<1.56+r && Math.abs(t.z-z)<.833+r);
}
