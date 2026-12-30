import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { crossings, ridgeJunction } from "../junctions";
import { halfRoad, medianOffset, travelWidth } from "../plan";
import { reflectiveSigns } from "../routeSigns";
import type { TrailGate } from "./greenway";
import type { City } from "../scenery";
import { lawnHeight } from "../paving";

const sandstone="#c7ae8e",stone="#918c80",iron="#314344",oak="#79472f";
const signals=crossings.filter(n=>n.x===ridgeJunction.x);

// The shared fence remains the boundary. All the fittings sit in the strip
// behind the pavement, with room for the dog on the inner walking line.
export function gardenFence(city:City,x:number,from:number,to:number,side:number,top:number,style:number) {
  const {part,box,solids}=city;
  const count=Math.max(2,Math.ceil(Math.abs(to-from)/2.6));
  const span=(to-from)/count;
  const post=style===3 ? iron:style===1 ? "#776f5e":oak;
  const wall=style%2 ? sandstone:stone;
  const bloom=["#e89e51","#d37975","#ab91d1","#e5e5d1","#e1a1ac"][style];
  const planting=x-.41*side;
  for(let i=0;i<=count;i++) {
    const z=from+i*span;
    const pier=i===0 || i===count || i%4===0;
    const width=pier ? .397:.153;
    // Keep the garage clearance behind the fence and the crosswalk
    // approach 10.95 m from the Library Street centerline on the front.
    const depth=pier ? .224:.153;
    const y=top+(pier ? .18:.081);
    const u=x-side*(pier ? .08:.031);
    box(pier ? wall:post,u,(y+lawnHeight)*.5,z,depth,y-lawnHeight,width,true);
    box(pier ? "#f5e4c2":post,u,y+.046,z,depth+.07,.093,width+.07,true);
    if(pier) {
      for(const h of [lawnHeight+.18,y-.15])box(post,u,h,z,depth+.025,.065,width+.025,true);
      solids.add(u,z,depth,width,y+.09);
    }
    if(i===count)break;
    const v=z+span*.5;
    if(signals.some(node=>Math.abs(v-node.z)<33))continue;
    const length=Math.abs(span);
    const run=(i+style)%5;
    if(run===0 || run===3) {
      // A small fan of climbing stems trained to two horizontal battens.
      for(const h of [.44,top-.28])box(post,x-side*.088,h,v,.084,.082,length-.16,true);
      for(let j=-1;j<=1;j++) {
        const h=top*(j===0 ? .87:.61);
        part("shrub",j===0 ? "#b4d7ab":"#e3f4ba",x-side*.213,lawnHeight+h*.42,v+j*.396,.45,h,.867,true);
        part("blossom",bloom,x-side*.41,h*.84,v+j*.396,.161,.224,.283,true);
      }
    } else if(run!==2){
      const color=style===4 ? "#ffaa96":"#acdfbf";
      for(const t of [-1,1])part("shrub",t===1 ? color:"#f1f5c4",planting,.39,v+t*length*.222,.736,
        .69+.2*t*(i%2),length*.644,true);
    }
  }
}

const across=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
const along=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
const enamel="#d73620",gold="#f0af33",flange="#901f18",bolt="#cec5ae";

function hydrant(city:City,x:number,z:number,side:number) {
  const {part,solids}=city;
  const H=lawnHeight;
  const barrel=(color:string,y:number,r:number,h:number)=>
    part("column",color,x,H+y,z,r*2,h,r*2,true);
  // Breakaway coupling, riser, bonnet and operating nut.
  barrel(flange,.048,.192,.115);
  barrel(enamel,.36,.132,.57);
  barrel(flange,.15,.154,.052);
  barrel(gold,.33,.136,.055);
  barrel(flange,.656,.178,.055);
  barrel(enamel,.716,.154,.096);
  barrel(enamel,.775,.117,.052);
  barrel(iron,.827,.047,.074);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    part("column",bolt,x+.159*Math.cos(a),H+.691,z+.159*Math.sin(a),.025,.022,.025,true);
  }
  // Hose outlets run parallel to the sidewalk. The larger pumper cap
  // always faces the road, 480 mm above the surrounding grass.
  for(const s of [-1,1]) {
    part("column",enamel,x,H+.48,z+s*.152,.131,.116,.131,true,along);
    part("column",gold,x,H+.48,z+s*.23,.152,.052,.152,true,along);
    part("column",iron,x,H+.48,z+s*.274,.058,.046,.058,true,along);
  }
  part("column",enamel,x-side*.154,H+.48,z,.199,.152,.199,true,across);
  part("column",gold,x-side*.251,H+.48,z,.211,.059,.211,true,across);
  part("column",iron,x-side*.304,H+.48,z,.075,.055,.075,true,across);
  solids.add(x-side*.071,z,.528,.598,H+.87);
}

// Offset the two-way blue marker six inches from the median stripe.
// Only the small sloped lenses return the headlamps toward the driver.
export function hydrantMarkers(city:City,gates:TrailGate[]){
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const {side,z,reserve} of gates) {
    const station=z+side*(reserve-2.8);
    const x=ridgeJunction.x+side*(medianOffset-travelWidth/2+.1524);
    hydrant(city,ridgeJunction.x+side*(halfRoad+3.48),station,side);
    city.box("#1d4179",x,.009,station,.12,.018,.052,true);
    for(const s of [-1,1]) {
      const i=positions.length/3;
      for(const h of [0,1])for(const d of [-1,1]) {
        positions.push(x+s*d*.059,h*.018,station+s*(.058-.032*h));
        uv.push(.5,.5);
      }
      indices.push(i,i+1,i+2,i+2,i+1,i+3);
    }
  }
  if(!indices.length)return;
  const map=canvasMap(4,4,c=>{
    c.fillStyle="#1e77ff";
    c.fillRect(0,0,4,4);
  });
  const lenses=reflectiveSigns(city,map,positions,uv,indices);
  lenses.name="Library Street / blue hydrant markers";
  city.world.add(lenses);
}
