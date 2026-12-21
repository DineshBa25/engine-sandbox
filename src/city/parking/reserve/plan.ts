import {vault} from "../sites";

export const stones=[
  {x:4.326,z:-3.221,name:"Blue Hour",cut:"Sapphire / step cut",origin:"Overlapping facets mirror the ridges above Lake Alder.",color:"#2c83df",sides:8,depth:.71},
  {x:4.326,z:3.221,name:"First Light",cut:"Topaz / radiant cut",origin:"Its honey colour comes from a thin iron-rich band.",color:"#fe9642",sides:12,depth:.917},
  {x:11.322,z:-3.221,name:"Carmine",cut:"Ruby / oval cut",origin:"A rose of gold wraps a stone the colour of embers.",color:"#e12f55",sides:16,depth:.694},
  {x:11.322,z:3.221,name:"Wisteria",cut:"Amethyst / hexagonal cut",origin:"Six polished faces preserve the natural crystal shape.",color:"#b271ef",sides:6,depth:.866},
];
export const iris={x:7.824,r:1.727};
export const lockName="Alder Reserve / rolling door";
export const hallName="Alder Reserve / the jewel room";
export const threshold={u:vault.entry-2.33,v:vault.centre};
export const passage=.885;
export function reserveBlocked(u:number,v:number,r:number) {
  const x=u-vault.entry,z=v-vault.centre,d=Math.abs(z);
  if(x<1.212+r && d>passage-r)return true;
  if(d>vault.half-.71-r || x>vault.end-vault.entry-r-.93)return true;
  if(Math.hypot(x-iris.x,z)<iris.r+r)return true;
  if(stones.some(g=>Math.hypot(x-g.x,z-g.z)<.788+r))return true;
  return Math.abs(x-iris.x)<1.626+r && d>4.639-r;
}
