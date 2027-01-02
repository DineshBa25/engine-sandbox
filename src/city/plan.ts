/** Port Alder uses the flight simulator's metre grid: north is -X, east is -Z. */
export const meadowRoad = 1070;
export const avenues = [-1440, -1300, -1150, -1020, -900, -804, -708, -612, -516, -420, -324, -216,
  -108, 0, 108, 250, 400, 550, 710, 890, meadowRoad, 1260];
export const streets = [-2700, -2510, -2320, -2130, -1940, -1750, -1610, -1470, -1330, -1220, -1110,
  -1000, -890, -780, -630, -490, -350, -200, -27, 150, 340, 540, 740];
export const harbor = -1454;
export const southInlet={north:780,south:3760,west:770};
// Include the orchard apron between the city and the main valley grid.
// The terrain cut and the map use the same limits, including both verges.
export const orchardGate:[number,number,number,number]=[749,southInlet.north,-1208,-1092];
export const wharves=[-2380,-2120,-1380,-80,280];
export const warehouseBay={width:25,depth:68,z:harbor-53};
export const hasWarehouse=(x:number)=>x>=-1800;
export function onWharf(x:number,z:number,margin=.39){
  if(z>=harbor+1 || z<harbor-99+margin)return false;
  return wharves.some(u=>{
    const dx=Math.abs(u-x);
    if(dx>=27.5-margin)return false;
    // A public walkway surrounds each warehouse; inside the threshold
    // the occupied floor, not the water navigation mask, takes over.
    return !hasWarehouse(u) || dx>=warehouseBay.width/2+margin || Math.abs(z-warehouseBay.z)>=warehouseBay.depth/2+margin;
  });
}
export const pier = { x: -1070, width: 65, length: 99, deck: .25, wheelZ: harbor - 62 };
export const river = { north: -768, south: -642, end: -228 };
export const bridges = [-1300, -804, -420];
export const halfRoad = 8;
// The continuous public promenade between Sailmakers Hall and the river.
export const pierWalk={start:wharves[2]+32.5,end:river.north,curb:avenues[0]-halfRoad,depth:2.12};
// The same width in both directions accommodates a city bus. The river
// crossings and Library Street have a painted median that clears rail piers.
// A second lane fits between through traffic and the gutter.
export const travelWidth = 3.35;
export const localOffset = 1.85, medianOffset = 3.55;
export const outerOffset=localOffset+travelWidth;
// End the wider streets at Airport Road. Depot and Alder continue
// past the runway ends as locals. Keep the waterfront bends local too.
const fourLaneStart=new Map([
  [-1750,-1440],[-1220,-1440],[-780,bridges[0]],[-630,bridges[0]],[-490,-1440],[-27,-1440],[150,-1440]
]);
export function fourLaneBlock(x:number,fromZ:number,toZ:number){
  const start=fourLaneStart.get(x);
  return start!==undefined && Math.min(fromZ,toZ)>=start && Math.max(fromZ,toZ)<=-216;
}
export const laneCenter = (alongX: boolean, axis: number) =>
  (alongX ? bridges.includes(axis) : axis === -1000) ? medianOffset : localOffset;
function avenueStart(name:string, x:number, z:number) {
  return {name,x,z:z-laneCenter(true,z),heading:0};
}
export const soundPier = avenueStart("Sound Pier",-390,-1440);
// A southbound curb space at the last crossing before Orchard Walk.
export const orchardParking={name:"South Inlet",x:719,z:-1150+halfRoad-1.55,heading:Math.PI};
// The airport frontage has a recessed curb. The stall centres bisect
// the distance from the white edge line to the back of the recess.
export const airportAxis=-216;
export const airportCurb=halfRoad+1.2,airportEdge=outerOffset+travelWidth/2;
export const airportBay=(airportCurb+airportEdge)/2;
export const motors = { name:"Alder Motors", x:-935, z:airportAxis-airportBay, heading:0 };
export const paws = { name:"Paws Park", x:-420, z:airportAxis-airportBay, heading:0 };
// Visitor bays beside the terminal access lane, facing the runway.
export const airfieldParking={name:"Airfield",x:-16,z:-102,heading:-Math.PI/2};
export const destinations = [
  avenueStart("Market Street",-375,-420),
  avenueStart("Harbor Pier",pier.x,-1440),
  avenueStart("Crown Center",-1055,-516),
  avenueStart("Ballpark",-2190,-612),
  avenueStart("Pine Hills",-1170,400),
  airfieldParking,
  motors,
  paws,
];
export type Point = { x: number; z: number };
export type Pose = Point & { height: number; heading: number; pitch: number; bank: number };
export const home: Record<"truck" | "plane", Pose> = {
  truck: { ...destinations[0], height: 0, pitch: 0, bank: 0 },
  plane: { x: 0, z: 0, height: 0, pitch: 0, bank: 0, heading: 0 },
};

export function district(x: number, z: number) {
  // The Marina Way curb, Southport crossing and both Orchard Walk
  // benches belong to the same stop as the farmland beyond the gate.
  if(x>=orchardParking.x-halfRoad && x<orchardGate[1] &&
     (Math.abs(z+1150)<=18 || x>=orchardGate[0] && z>=orchardGate[2] && z<=orchardGate[3]))return orchardParking.name;
  if(x>=southInlet.north && x<=southInlet.south && z>=harbor && z<=southInlet.west)return "South Inlet";
  if(z>1268) return z>=6110 ? "Eagle Lookout":z>=4520 ? "Cedar Pass":z>=2110 ? "Ridge Highway":"Alder Heights";
  if (Math.abs(x-soundPier.x)<pier.width/2 && z<harbor+19 && z>harbor-pier.length) return soundPier.name;
  if(Math.abs(x-paws.x)<68 && z<-216 && z>-324) return paws.name;
  if (Math.abs(x+945)<47 && z<-216 && z>-316) return motors.name;
  if (z < -1150) return x < -1750 ? "Container Port" : "Harbor Pier";
  if (z > 108 || (z > -216 && (x < -1750 || x > 150))) return "Pine Hills";
  if (z >= -216) return "Airfield";
  if (x < -1750) return "Ballpark";
  if (x < river.north) return "Crown Center";
  if (x <= river.south) return "Alder River";
  return "Market Street";
}

export type Road = { x: number; z: number; length: number; alongX: boolean };
export const roads: Road[] = [];
function avenue(z: number, start: number, end: number) {
  roads.push({ x: (start + end) / 2, z, length: end - start, alongX: true });
}
for (const z of avenues) {
  if (z > -216 && z < 108) {
    avenue(z, -2700, -1750);
    avenue(z, 150, 740);
  } else if (z < -216 && !bridges.includes(z)) {
    avenue(z, -2700, -780);
    avenue(z, -630, 740);
  } else avenue(z, -2700, 740);
}
function street(x: number, start: number, end: number) {
  roads.push({ x, z: (start + end) / 2, length: end - start, alongX: false });
}
for (const x of streets) {
  if (x > -1750 && x < 150) {
    street(x, -1440, -216);
    street(x, 108, 1260);
  } else street(x, -1440, 1260);
}
// The private access lane continues beyond the last traffic junction.
export const terminalGate={x:-27,z:-216};
export const apronEdge=-178;
street(terminalGate.x,terminalGate.z,apronEdge);

export function inWater(x: number, z: number, margin = 0) {
  return z < harbor + margin || (x > river.north - margin && x < river.south + margin &&
    z < river.end + margin && !bridges.some(b => Math.abs(z - b) < halfRoad + 1 - margin));
}

// Only people can leave the promenade. Keep the road and aircraft water tests
// unchanged and leave room inside the rail for the player's collision radius.
function onPier(x:number,z:number,center:number,margin:number) {
  return Math.abs(x-center) < pier.width/2-.6-margin &&
    z >= harbor-pier.length+.6+margin && z < harbor+6;
}

export const onBoardwalk=(x:number,z:number,margin=0)=>onPier(x,z,pier.x,margin);
export const onSoundPier=(x:number,z:number,margin=0)=>onPier(x,z,soundPier.x,margin);
export const deckHeight=(x:number,z:number)=>onWharf(x,z) ? .48:z<harbor && (onBoardwalk(x,z) || onSoundPier(x,z)) ? pier.deck:0;

export function walkableShore(x:number,z:number,margin=.39) {
  return !inWater(x,z,margin) || onBoardwalk(x,z,margin) || onSoundPier(x,z,margin) || onWharf(x,z,margin);
}

export type Block = Point & { length: number; width: number };
export const blocks: Block[] = [];
for (const [i, north] of streets.slice(0, -1).entries()) {
  for (const [j, east] of avenues.slice(0, -1).entries()) {
    if ((north === -780 && east < -216) ||
        (north >= -1750 && north < 150 && east >= -216 && east < 108)) continue;
    const length = streets[i+1] - north - 2 * halfRoad;
    const width = avenues[j+1] - east - 2 * halfRoad;
    blocks.push({ x: north + halfRoad + length/2, z: east + halfRoad + width/2, length, width });
  }
}

export function seeded(seed: number) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// Bucket building footprints so driving does not require raycasting the skyline.
export type BeamBlock=Block & {height:number;base:number;clearance?:number};
export function obstacles() {
  type Contact=(x:number,z:number,radius:number)=>boolean;
  type Solid=BeamBlock & {contact?:Contact;overhang?:number};
  const cells = new Map<number,Solid[]>();
  const key = (x: number, z: number) => Math.floor(x/100)*1000 + Math.floor(z/100);
  function add(x: number, z: number, length: number, width: number, height: number, base=-Infinity,contact?:Contact) {
    const item:Solid = { x, z, length, width, height, base, contact };
    for (let i = x-length/2-5; i < x+length/2+105; i+=100) {
      for (let j = z-width/2-5; j < z+width/2+105; j+=100) {
        const id = key(i,j);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id)!.push(item);
      }
    }
    return item;
  }
  // A continuous elevation can stop an orbit even where the wall is
  // glazed or the floor is walkable. Keep the real openings for light
  // and collisions, both of which ignore this extra envelope.
  function cameraWall(x:number,z:number,length:number,width:number,height:number,base:number,overhang=0){
    const b=add(x,z,length,width,height,base,()=>false);
    b.overhang=overhang;
    return b;
  }
  function blocked(x: number, z: number, y = 0, radius = 1.2) {
    return cells.get(key(x,z))?.some(b => y < b.height && y+radius >= b.base &&
      Math.abs(x-b.x) < b.length/2 + radius && Math.abs(z-b.z) < b.width/2 + radius &&
      (!b.contact || b.contact(x,z,radius))) ?? false;
  }
  // The first shared grid cell owns the visit, including long walls
  // spanning the whole query. No per-frame list of buildings or rays.
  function forEachBeamBlock(x:number,z:number,radius:number,visit:(b:BeamBlock)=>void) {
    const left=Math.floor((x-radius)/100),right=Math.floor((x+radius)/100);
    const first=Math.floor((z-radius)/100),last=Math.floor((z+radius)/100);
    for(let i=left;i<=right;i++)for(let j=first;j<=last;j++){
      const batch=cells.get(i*1000+j);
      if(!batch)continue;
      for(const b of batch) {
        if(b.contact && b.clearance===undefined)continue;
        if(Math.abs(b.x-x)>radius+b.length/2 || Math.abs(b.z-z)>radius+b.width/2)continue;
        if(i>left && b.x-b.length/2-5<i*100 || j>first && b.z-b.width/2-5<j*100)continue;
        visit(b);
      }
    }
  }
  // The same 100 m cells cover both physical collisions and the chase
  // camera. Only marked buildings have a signed overhang at the street.
  // Intersect the whole sight line so a lens on the far side of a house
  // cannot see through it. Return a fraction of the requested orbit.
  function trace(x:number,y:number,z:number,ex:number,ey:number,ez:number,beam:boolean){
    let reach=1;
    const dx=ex-x,dy=ey-y,dz=ez-z;
    const left=Math.floor(Math.min(x,ex)/100),right=Math.floor(Math.max(x,ex)/100);
    const first=Math.floor(Math.min(z,ez)/100),last=Math.floor(Math.max(z,ez)/100);
    for(let i=left;i<=right;i++)for(let j=first;j<=last;j++){
      const batch=cells.get(i*1000+j);
      if(!batch)continue;
      for(const b of batch){
        // A sliding shutter has its own optical clearance. Keep the
        // conservative vehicle collision test separate as it opens.
        if(beam ? b.contact!==undefined && b.clearance===undefined : b.overhang===undefined) continue;
        // Eaves, trim and a little room for the camera near plane.
        const margin=beam ? 0:1,overhang=beam ? 0:b.overhang!;
        const halfX=b.length/2+margin,halfZ=b.width/2+margin;
        const x0=b.x-halfX-x,x1=b.x+halfX-x;
        const z0=b.z-halfZ+Math.min(0,overhang)-z,z1=b.z+halfZ+Math.max(0,overhang)-z;
        if((!dx && (x0>0||x1<0)) || (!dz && (z0>0||z1<0)))continue;
        let near=Math.max(dx ? (dx>0 ? x0:x1)/dx:-Infinity,dz ? (dz>0 ? z0:z1)/dz:-Infinity);
        if(near<=0){
          // The car can back into the space under an eave. Keep the lens
          // nearly overhead only when the orbit points into the wall. A
          // tiny horizontal offset preserves the view's compass direction.
          const u=x-b.x,v=z-b.z;
          if(!(Math.abs(u)>b.length/2 && u*dx<0 || Math.abs(v)>b.width/2 && v*dz<0))continue;
          near=.001;
        }
        if(near>=reach)continue;
        const far=Math.min(reach,dx ? (dx>0 ? x1:x0)/dx:Infinity,dz ? (dz>0 ? z1:z0)/dz:Infinity);
        if(far<near)continue;
        const a=y+dy*near,c=y+dy*far;
        if(Math.min(a,c)>b.height+margin*.2 || Math.max(a,c)<(b.clearance??b.base)-margin*.2)continue;
        reach=near;
      }
    }
    return reach;
  }
  const cameraReach=(x:number,y:number,z:number,ex:number,ey:number,ez:number)=>trace(x,y,z,ex,ey,ez,false);
  const beamReach=(x:number,y:number,z:number,ex:number,ey:number,ez:number)=>trace(x,y,z,ex,ey,ez,true);
  return { add, cameraWall, blocked, cameraReach, beamReach, forEachBeamBlock };
}
