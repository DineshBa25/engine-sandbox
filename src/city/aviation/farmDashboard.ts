import {orchardJunction} from "../junctions";
import {harbor,southInlet} from "../plan";
import {canal,crossLanes,farmLoop,fieldLanes,homesteads,orchardLane,packingHouse,visitorBay,yards,workshop,inWorkshop} from "./farmGround";

// The dash rotates the chart under the car. Store east and south in
// metres once, including the same quadratic bends as the gravel texture.
function survey(){
  const tracks=new Path2D(),drives=new Path2D(),water=new Path2D();
  function trace(target:Path2D,points:[number,number][]){
    target.moveTo(-points[0][1],points[0][0]);
    for(let i=1;i<points.length;i++)target.lineTo(-points[i][1],points[i][0]);
  }
  trace(water,canal);
  for(const route of [...crossLanes,...fieldLanes])trace(tracks,route);
  tracks.moveTo(-orchardJunction.z,orchardJunction.x);
  const [link]=crossLanes[0][0];
  for(let x=orchardJunction.x+5;x<link;x+=5)tracks.lineTo(-orchardLane(x),x);
  tracks.lineTo(-orchardLane(link),link);
  for(const {x,z,d,kind} of yards){
    drives.moveTo(d-z,x);
    if(kind!=="house"){
      drives.lineTo(-z,x);
      continue;
    }
    const side=Math.sign(d);
    drives.lineTo(-z-side*farmLoop[0][1],x);
    for(let i=1;i<farmLoop.length-1;i++){
      const [u,v]=farmLoop[i],[a,b]=farmLoop[i+1];
      drives.quadraticCurveTo(-z-side*v,x+u,-z-side*(b+v)/2,x+(a+u)/2);
    }
    const [u,v]=farmLoop[farmLoop.length-1];
    drives.lineTo(-z-side*v,x+u);
  }
  return {tracks,drives,water};
}

let surveyLines:ReturnType<typeof survey>|undefined;
export function farmMap(c:CanvasRenderingContext2D,x:number,z:number,range:number){
  if(x<orchardJunction.x-range || x>southInlet.south+range || z<harbor-range || z>southInlet.west+range)return;
  const {tracks,drives,water}=surveyLines??=survey();
  c.save();
  c.lineJoin="round";
  c.strokeStyle="#1d536c";c.lineWidth=22;c.stroke(water);
  c.strokeStyle="#8d754f";c.lineWidth=7;c.stroke(drives);
  c.strokeStyle="#d3b783";c.lineWidth=12;c.stroke(tracks);
  c.strokeStyle="#866e4a";c.lineWidth=1.4;c.stroke(tracks);
  if(Math.abs(x-visitorBay.x)<range && Math.abs(z-visitorBay.z)<range){
    const house=homesteads[0];
    c.fillStyle="#995240";
    c.fillRect(-packingHouse.z-8,packingHouse.x-16,16,32);
    c.fillStyle="#48897c";
    c.fillRect(-workshop.z-6.5,workshop.x-10,13,20);
    c.fillStyle="#ffdc89";
    c.fillRect(-workshop.z-3,workshop.x+8.5,6,1.5);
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
  if(x<=yards[0].x+5 && Math.abs(z-orchardLane(x))<8)return "ORCHARD WALK";
  if(Math.abs(x-yards[0].x)<60 && Math.abs(z-yards[0].z)<70)return "ORCHARD FARM";
}
