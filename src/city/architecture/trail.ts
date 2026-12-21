import type { Point } from "../plan";

// One continuous south sidewalk on Exchange, from Willow to Stadium.
export const trail=[
  {front:-340,side:1, name:"First Light",artist:"Nia Park",story:"The first trainer out of Alder, before the control tower gets its coffee."},
  {front:-404,side:-1,name:"Two Tides",artist:"Kit Prado",story:"We watched a pair of orcas follow the last ferry all the way to the pier."},
  {front:-436,side:1,name:"The Night Shift",artist:"Lou Grant",story:"Every gold window is someone I know across the river."},
  {front:-500,side:-1,name:"Low Water",artist:"Iris Chen",story:"When the tide goes out, the herons get the rowing course to themselves."},
  {front:-532,side:1,name:"Last Train",artist:"Mika Lane",story:"You can hear the River Line overhead from my kitchen on Market."},
  {front:-596,side:-1,name:"Soundcheck",artist:"Ren Vega",story:"A guitar, three friends and two hundred people singing from the pier."},
].map((piece,index)=>({...piece,index,z:piece.front-15.6*piece.side}));

export const exchange=-490;
export function parkingAt(index:number) {
  return {name:"Exchange St murals",x:exchange+6.43,z:trail[index].z,heading:Math.PI/2};
}

export function byMural(driver:Point,blocked:(x:number,z:number,h:number,r:number)=>boolean) {
  const wall=trail.find(piece=>Math.hypot(driver.x-exchange-6.43,driver.z-piece.z)<1.6);
  if(!wall) return;
  for(const v of [8.58,9.32,9.96]) for(const u of [0,.52,-.52]) {
    const p={x:exchange+v,z:wall.z+u};
    if(!blocked(p.x,p.z,0,.39)) return p;
  }
}
