import {orchardJunction} from "../junctions";
import {harbor,southInlet} from "../plan";
import {canal,crossLanes,farmLoop,fieldLanes,homesteads,orchardLane,packingHouse,visitorBay,yards,workshop,inWorkshop,
  meadowGate,tractor,inHayMeadow,serviceLoop,yardSpurs} from "./farmGround";
import {hayIsland,hayTurn,nearHayTurn,verge,roads} from "./farmGround";
import {plot,lastVine,rowStations,endPost,stop} from "./vineyardLayout";
import {runs,rolls,roadsideHay} from "./hayMeadow";
import {flowerGate} from "./farmGround";
import {flowerRoad,inLavender,lavenderRows,plantGap} from "./lavenderLayout";
import {apiary,inMeadow,trailZ} from "./meadowTrail";
import {trailhead} from "../orchardEntry";

// From the break in the sunflower beds to the oak. A cubic with its
// controls at the thirds and horizontal tangents follows the exact
// smoothstep used in the soil. The two entry curves meet the loop at 60°.
function hayTrail(target:Path2D){
  const {x,z,split,radius:r}=hayTurn;
  const u=-z+split,v=hayIsland.x;
  target.moveTo(-verge.z,x);
  target.lineTo(4-z,x);
  target.bezierCurveTo(14-z,x,24-z,v,34-z,v);
  target.lineTo(u,v);
  const a=Math.PI/6;
  target.arc(u,v+r,r,-3*a,-a);
  target.arc(-hayIsland.z,v,r,5*a,-5*a,true);
  target.arc(u,v-r,r,a,3*a);
}

// The dash rotates the chart under the car. Store east and south in
// metres once, including the same quadratic bends as the gravel texture.
function survey(){
  const tracks=new Path2D(),drives=new Path2D(),water=new Path2D(),service=new Path2D();
  function trace(target:Path2D,points:[number,number][]){
    target.moveTo(-points[0][1],points[0][0]);
    for(let i=1;i<points.length;i++)target.lineTo(-points[i][1],points[i][0]);
  }
  trace(water,canal);
  const vines=new Path2D(),flowers=new Path2D();
  const trail=new Path2D();
  trail.moveTo(-trailhead.z,trailhead.x);
  for(let x=Math.ceil(trailhead.x);x<=915;x++)trail.lineTo(-trailZ(x),x);
  for(const x of rowStations){
    vines.moveTo(-roads[0](x)-plot.front,x);
    vines.lineTo(-roads[0](x)-endPost,x);
  }
  trace(service,[-21,-12,12,21].map(dx=>{
    const x=stop.x+dx;
    return [x,roads[0](x)+(Math.abs(dx)===21 ? 1.6:stop.offset)];
  }));
  for(const route of [...crossLanes,...fieldLanes])trace(tracks,route);
  tracks.moveTo(-orchardJunction.z,orchardJunction.x);
  const [link]=crossLanes[0][0];
  for(let x=orchardJunction.x+5;x<link;x+=5)tracks.lineTo(-orchardLane(x),x);
  tracks.lineTo(-orchardLane(link),link);
  // Both arms share a single gravel throat before the fence.
  const g=-flowerRoad;
  drives.moveTo(g,flowerGate);
  drives.lineTo(g-10,flowerGate);
  for(const side of [-1,1]){
    drives.moveTo(g-10,flowerGate);
    drives.bezierCurveTo(g-16,flowerGate,g-18,flowerGate+8*side,g-24,flowerGate+8*side);
    drives.lineTo(g-28,flowerGate+8*side);
  }
  drives.arc(g-28,flowerGate,8,Math.PI/2,1.5*Math.PI);
  for(const {u,v,across,count} of lavenderRows){
    const length=plantGap*(count-1);
    flowers.moveTo(g-v,flowerGate+u);
    flowers.lineTo(g-v-(across ? 0:length),flowerGate+u-(across ? length:0));
  }
  for(const {x,z,d,kind} of yards){
    drives.moveTo(d-z,x);
    if(kind!=="house"){
      drives.lineTo(-z,x);
      continue;
    }
    const side=Math.sign(d);
    drives.lineTo(-z-side*farmLoop[0][1],x);
    for(const path of [farmLoop,serviceLoop,...yardSpurs]){
      const line=path===farmLoop ? drives:service;
      // The apron paint continues under the barn. Do not mark a
      // drive-through beyond its rear wall.
      const start=path===yardSpurs[0] ? -23:path[0][0];
      line.moveTo(-z-side*path[0][1],x+start);
      for(let i=1;i<path.length-1;i++){
        const [u,v]=path[i],[a,b]=path[i+1];
        line.quadraticCurveTo(-z-side*v,x+u,-z-side*(b+v)/2,x+(a+u)/2);
      }
      const [u,v]=path[path.length-1];
      line.lineTo(-z-side*v,x+u);
    }
  }
  const fence=new Path2D(),hay=new Path2D(),rut=new Path2D(),banks=new Path2D();
  for(const row of runs){
    const start=row[0].x,end=row[row.length-1].x;
    fence.moveTo(-meadowGate.z,start);
    fence.lineTo(-meadowGate.z,end);
    banks.moveTo(-meadowGate.z-14.5,start);
    banks.lineTo(-meadowGate.z-14.5,end);
  }
  const turn=new Path2D();
  hayTrail(turn);
  for(const {center} of [...rolls,...roadsideHay]){
    hay.moveTo(-center.z+1.25,center.x);
    hay.arc(-center.z,center.x,1.25,0,Math.PI*2);
  }
  // Begin on the service apron. Follow the same wandering centre as
  // the wheel marks and end in the field, before the last row of hay.
  rut.moveTo(-workshop.z,meadowGate.x);
  for(let t=-10;t<=30;t+=2)rut.lineTo(-meadowGate.z-t,meadowGate.x+tractor.bend*Math.sin(t*tractor.frequency));
  return {tracks,drives,service,water,fence,hay,rut,banks,turn,vines,flowers,trail};
}

let surveyLines:ReturnType<typeof survey>|undefined;
export function farmMap(c:CanvasRenderingContext2D,x:number,z:number,range:number){
  if(x<orchardJunction.x-range || x>southInlet.south+range || z<harbor-range || z>southInlet.west+range)return;
  const {tracks,drives,service,water,fence,hay,rut,banks,turn,vines,flowers,trail}=surveyLines??=survey();
  c.save();
  c.lineJoin="round";
  c.strokeStyle="#1d536c";c.lineWidth=22;c.stroke(water);
  if(Math.abs(x-835)<range+82 && Math.abs(z+1115)<range+21){
    c.save();
    c.strokeStyle="#ffe8a1";c.lineWidth=1.76;c.setLineDash([3,1.5]);c.stroke(trail);
    c.fillStyle="#ffb136";c.fillRect(-apiary.z-1.65,apiary.x-1.65,3.3,3.3);
    c.restore();
  }
  if(Math.abs(x-flowerGate)<range+112 && Math.abs(z-flowerRoad)<range+66){
    c.strokeStyle="#a088d3";c.lineWidth=1.29;c.stroke(flowers);
    c.fillStyle="#f1d9a0";c.fillRect(-flowerRoad-32,flowerGate-17,6,3.4);
  }
  c.strokeStyle="#937853";c.lineWidth=4.15;c.stroke(service);
  if(Math.abs(x-hayIsland.x)<range+74 && Math.abs(z-hayIsland.z)<range+82){
    c.strokeStyle="#efcc8c";c.lineWidth=4.6;c.stroke(turn);
    c.strokeStyle="#8a6d42";c.lineWidth=1.1;c.stroke(turn);
    c.beginPath();
    c.arc(-hayIsland.z,hayIsland.x,4.86,0,2*Math.PI);
    c.fillStyle="#75b872";c.fill();
  }
  c.strokeStyle="#ba9c6a";c.lineWidth=5.9;c.stroke(drives);
  c.strokeStyle="#d3b783";c.lineWidth=12;c.stroke(tracks);
  c.strokeStyle="#866e4a";c.lineWidth=1.4;c.stroke(tracks);
  if(x>plot.start-range && x<stop.x+range+20 && Math.abs(z-roads[0](stop.x))<range+110){
    c.strokeStyle="#66893d";c.lineWidth=1.96;c.stroke(vines);
    c.fillStyle="#8fd7ff";c.fillRect(-roads[0](stop.x)-stop.offset-2,stop.x-9,4,18);
  }
  if(Math.abs(x-visitorBay.x)<range && Math.abs(z-visitorBay.z)<range){
    c.fillStyle="#4e542e";c.fillRect(-meadowGate.z-52,meadowGate.x-50,52,100);
    c.strokeStyle="#2e533b";c.lineWidth=4.8;c.stroke(banks);
    c.strokeStyle="#d2ae76";c.lineWidth=3.8;c.stroke(rut);
    c.strokeStyle="#897239";c.lineWidth=1.45;c.stroke(rut);
    c.strokeStyle="#e1d2ac";c.lineWidth=1.1;c.stroke(fence);
    c.fillStyle="#efc36f";c.fill(hay);
    const house=homesteads[0];
    c.fillStyle="#995240";
    c.fillRect(-packingHouse.z-8,packingHouse.x-16,16,32);
    c.fillStyle="#48897c";
    c.fillRect(-workshop.z-6.5,workshop.x-10,13,20);
    c.fillStyle="#ffdc89";
    c.fillRect(-workshop.z-3,workshop.x+8.5,6,1.5);
    c.fillRect(-packingHouse.z-3,packingHouse.x+14.5,6,1.5);
    c.fillStyle="#ead9b5";
    c.fillRect(-house.z-5,house.x-7,10,14);
    c.fillStyle="#8fd7ff";
    c.fillRect(-visitorBay.z-3,visitorBay.x-4,6,8);
  }
  c.restore();
}

export function farmReading(x:number,z:number){
  if(x<orchardJunction.x)return;
  if(inWorkshop(x,z))return "FARM WORKSHOP";
  if(inHayMeadow(x,z))return "HAY MEADOW";
  if(inMeadow(x,z))return "MEADOW TRAIL";
  if(inLavender(x-flowerGate,z-flowerRoad) && z>orchardLane(x)+6)return "LAVENDER HILL";
  if(x>plot.start-20 && x<lastVine+30){
    const offset=z-roads[0](x);
    if(offset>4 && offset<endPost+3)return "VINEYARD";
    if(Math.abs(offset)<=4)return "ALDER RIDGE";
  }
  if(x<=hayIsland.x+24 && Math.abs(z-orchardLane(x))<(x<=yards[0].x+5 ? 8:5))return "ORCHARD WALK";
  if(nearHayTurn(x,z))return "HAY RIDGE";
  if(Math.abs(x-yards[0].x)<60 && Math.abs(z-yards[0].z)<70)return "ORCHARD FARM";
}
