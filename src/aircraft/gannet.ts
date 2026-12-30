// East along 09L is positive u, south towards the terminal is positive v.
// Use the same surveyed dimensions for the paint, wheel support and guidance.
export const bay={x:-3900,z:-76000,length:3800,width:60,separation:1600,
  parallel:207,exit:1560,gate:2070,stop:310,radius:32};
// Estimated 3° intercept in metres from the landing threshold. The
// 738's director uses this as its wheel reference. The higher A380
// cockpit flies the existing lower wheel path into the same visual beam.
export const bayGlidePoint=350;
// Grass extends well beyond the paved shoulders and thresholds.
export const airportIsland={end:400,side:390,shoulder:7.5,turf:-.09};
export function onAirportIsland(u:number,v:number){
  return u>=-airportIsland.end && u<=bay.length+airportIsland.end &&
    v>=-airportIsland.side && v<=bay.separation+airportIsland.side;
}
export const bayPoint=(u:number,v:number)=>[bay.x+v,bay.z-u] as const;
export const atBay=(s:{z:number})=>s.z<bay.z/2;
export const bayRange=(s:{x:number;z:number})=>Math.hypot(s.x-bay.x,s.z-bay.z)/1852;

const {radius:r,exit,gate,parallel,stop}=bay;
const arc=r*Math.PI/2,turn=exit-r,join=turn+arc+parallel-2*r;
const east=join+arc,stand=east+gate-exit-2*r,south=stand+arc;
export const gateStation=south+stop-parallel-r;

// Continuous main gear path, starting on 09L and ending at the B2 bar.
export function gatePath(d:number){
  if(d<turn)return [d,0];
  if(d<turn+arc){
    const a=(d-turn)/r;
    return [turn+r*Math.sin(a),r*(1-Math.cos(a))];
  }
  if(d<join)return [exit,r+d-turn-arc];
  if(d<east){
    const a=(d-join)/r;
    return [exit+r*(1-Math.cos(a)),parallel-r+r*Math.sin(a)];
  }
  if(d<stand)return [exit+r+d-east,parallel];
  if(d<south){
    const a=(d-stand)/r;
    return [gate-r+r*Math.sin(a),parallel+r*(1-Math.cos(a))];
  }
  return [gate,parallel+r+d-south];
}

export function gateProgress(u:number,v:number){
  if(v<parallel/2){
    if(u<turn)return u;
    if(v<r)return turn+r*Math.atan2(u-turn,r-v);
    return turn+arc+v-r;
  }
  if(u<exit+r){
    if(v<parallel-r)return join+v-parallel+r;
    return join+r*Math.atan2(v-parallel+r,exit+r-u);
  }
  if(u<gate-r)return east+u-exit-r;
  if(v<parallel+r)return stand+r*Math.atan2(u-gate+r,parallel+r-v);
  return south+v-parallel-r;
}
export function nextBend(d:number){
  return d<turn ? turn-d:d>=east && d<stand ? stand-d:0;
}

export const taxiExits=[60,exit,2900,bay.length-60];
export const taxiHalf=15;
// Four 6 m slabs across a repeating texture. Share its origin with
// the widebody trucks so rolling across painted asphalt stays quiet.
export const apronGrid={west:1690,east:2530,near:bay.parallel+taxiHalf,far:327,slab:6};
// A flared mouth at the runway and a 32 m centreline bend onto the
// parallel. The mesh and wheel support use the same circular fillets.
export function exitHalfWidth(v:number){
  const extra=(radius:number,d:number)=>radius-Math.sqrt(Math.max(0,radius*radius-d*d));
  const runway=bay.width/2+taxiHalf,turn=parallel-r;
  if(v<runway)return taxiHalf+extra(taxiHalf,runway-Math.max(v,bay.width/2));
  if(v>turn)return taxiHalf+extra(r-taxiHalf,Math.min(v,parallel-taxiHalf)-turn);
  return taxiHalf;
}

export function bayPaved(x:number,z:number,margin:number,taxi:boolean){
  const u=bay.z-z,v=x-bay.x;
  if(u<margin || u>bay.length-margin)return false;
  const inset=Math.min(Math.abs(v),Math.abs(v-bay.separation));
  if(inset<=bay.width/2-margin)return true;
  if(!taxi)return false;
  if(u<45+margin || u>bay.length-45-margin)return false;
  if(Math.abs(inset-parallel)<=taxiHalf-margin)return true;
  if(u>apronGrid.west+margin && u<apronGrid.east-margin && v>=parallel && v<=apronGrid.far-margin)return true;
  if(inset>parallel || v<0 || v>bay.separation)return false;
  const extent=exitHalfWidth(inset)-margin;
  return taxiExits.some(d=>Math.abs(u-d)<=extent);
}

// A taxiway is still pavement at takeoff speed. Include the runway
// shoulders, which lie outside the painted strip.
export function grassAt(u:number,v:number){
  const inset=Math.min(Math.abs(v),Math.abs(v-bay.separation));
  if(u>=0 && u<=bay.length && inset<=bay.width/2+airportIsland.shoulder)return false;
  // Both parallel taxiways are on the terminal side.
  if(v<0 || v>bay.separation)return true;
  return !bayPaved(bay.x+v,bay.z-u,0,true);
}

// Flight corridor centred on the 09L extended centreline. Stations are
// kilometres east of the Port Alder origin, lateral offsets in metres.
export const islands=[
  [11,-2500,2150,1360,410],[15,2000,2950,1240,180],[20,-1750,1920,1020,270],
  [24,2750,3540,1860,550],[28,-3160,3930,2180,820],[32,1100,1350,780,95],
  [37,-1840,3000,1200,315],[41,3500,4040,2100,495],[46,-2650,4000,2140,690],
  [50,1650,2250,960,180],[54,-2740,2510,1470,462],[59,2900,3800,1930,490],
  [63,-2620,2800,1490,285],[68,2070,2300,970,142],[72,-3200,1700,1020,304],
  // South channel leading to Port Alder. Its two banks frame the return.
  [40,7460,2400,1120,310],[35,9380,3150,1760,450],[31,5900,2600,1250,259],
  [28,11800,2250,1080,339],[24,7360,3850,1610,411],[20,12900,3490,1730,410],
  [17,7750,2080,1340,310],[12,12300,3050,1430,286],[11,8490,1700,820,186]
];

// Departure from the east end of the northern runway, facing west.
export const e4={u:bay.length-60,hold:104};
export const serviceBay={x:bay.x+bay.stop-15,z:bay.z-bay.gate-10.5};

// Station zero is the first turn off the parallel. A straight section
// includes the hold point before the second left turn onto 27R.
const tangent=e4.u-r,entry=arc+parallel-2*r;
export const lineupStation=entry+arc;
export function departurePath(d:number){
  if(d<0)return [tangent+d,parallel];
  if(d<arc)return [tangent+r*Math.sin(d/r),parallel-r+r*Math.cos(d/r)];
  if(d<entry)return [e4.u,r+entry-d];
  if(d<lineupStation){
    const a=(d-entry)/r;
    return [tangent+r*Math.cos(a),r*(1-Math.sin(a))];
  }
  return [tangent+lineupStation-d,0];
}
export function departureProgress(u:number,v:number){
  if(v>parallel/2){
    if(u<tangent)return u-tangent;
    if(v>parallel-r)return r*Math.atan2(u-tangent,v-parallel+r);
  }else{
    if(u<tangent)return lineupStation+tangent-u;
    if(v<r)return entry+r*Math.atan2(r-v,u-tangent);
  }
  return entry+r-v;
}
