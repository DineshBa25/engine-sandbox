import { plots } from "./estates/lots";
import { center, edge, groundAt, lakeBank, lodge, roadWidth, summit, trailStart } from "./route";
import { villa } from "../parking/sites";
import type { Point } from "../plan";

// The dashboard uses (-Z, X) in metres, rotated with the vehicle. Keep
// the same centerline and shoreline as the terrain beneath the wheels.
let shore:number[]|undefined;
function lakeOutline() {
  const points:number[]=[];
  for(let z=1467;z<=2012;z+=10)points.push(-z,lakeBank(z,-1));
  for(let z=2012;z>=1467;z-=10)points.push(-z,lakeBank(z,1));
  return points;
}

// Resolve a signed grade in the direction of travel. The tire tracks on
// the dirt road vary independently, so sample the center rather than a rut.
export function ridgeReading(x:number,z:number,yaw:number) {
  if(z<edge || z>summit+34 || Math.abs(x-center(z))>roadWidth(z))return;
  const low=Math.max(edge,z-5),high=Math.min(summit+34,z+5);
  const a=center(low),b=center(high),dx=b-a,dz=high-low;
  const rise=groundAt(b,high)-groundAt(a,low);
  const grade=Math.round(100*rise*(dz*Math.sin(yaw)-dx*Math.cos(yaw))/(dx*dx+dz*dz));
  const name=z>=trailStart ? "Forest Rd 8":"Hwy 8";
  return name+"   "+Math.round(groundAt(center(z),z))+" m"+(grade ? "   "+(grade>0?"+":"")+grade+"%":"");
}

// Keep the dash phase stable when the visible window moves past a bend.
const trailStep=4;
const lengths=[0];
function trailLength(z:number) {
  const i=(z-trailStart)/trailStep;
  while(lengths.length<=i) {
    const j=lengths.length,s=trailStart+j*trailStep;
    lengths.push(lengths[j-1]+Math.hypot(trailStep,center(s)-center(s-trailStep)));
  }
  return lengths[i];
}

export const mapRange=290;
export function ridgeMap(c:CanvasRenderingContext2D,x:number,z:number,yaw:number,scale:number,destination?:Point) {
  // Overscan the diagonal of the largest display. Only draw the portion
  // of the road that can enter it, keeping dash positions fixed in metres.
  const range=mapRange;
  if(z<edge-range || Math.abs(x+1000)>range+180)return;
  c.save();
  c.lineJoin="bevel";
  const water="#1d536c",ink="#102128";
  if(z>1467-range && z<2012+range) {
    const points=shore??=lakeOutline();
    c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();
    c.fillStyle=water;c.fill();
    c.strokeStyle="#327b85";c.lineWidth=2;c.stroke();
    for(const plot of plots) {
      const u=plot.side*(plot.d-12);
      c.fillStyle="#27483f";c.fillRect(-plot.z-31,-1000+plot.side*10,62,u);
      c.fillStyle="#506570";c.fillRect(-plot.z-4.8,-1000,9.6,u);
      c.fillStyle="#758995";c.fillRect(-plot.z-12,-1000+u,24,plot.side*16);
    }
    c.fillStyle="#536d78";
    for(const entrance of [lodge,villa])c.fillRect(-entrance.z-4,-1000,8,entrance.x+1000);
    c.fillStyle="#aebbb5";c.fillRect(-lodge.z-15,lodge.x,30,24);
    c.fillStyle="#59b6c6";c.fillRect(-lodge.z-14,lodge.x+34,28,9);
  }
  if(Math.abs(z-5280)<range) {
    c.fillStyle=water;c.fillRect(-5292,-1057,24,114);
  }
  function segment(start:number,end:number,trail:boolean) {
    const step=trail ? trailStep:12;
    const low=Math.max(start,Math.floor((z-range)/step)*step);
    const high=Math.min(end,z+range);
    if(low>=high)return;
    c.beginPath();c.moveTo(-low,center(low));
    // The first part through Alder Heights is straight for 850 metres.
    for(let s=low+step;s<high;s+=step)if(s>=2098)c.lineTo(-s,center(s));
    c.lineTo(-high,center(high));
    c.strokeStyle=ink;c.lineWidth=trail ? 13:19;c.stroke();
    c.strokeStyle=trail ? "#885a35":"#90a6af";c.lineWidth=trail ? 9:15;c.stroke();
    c.strokeStyle=trail ? "#f0c385":"#415a65";c.lineWidth=trail ? 5:1.6;
    if(trail) {
      c.setLineDash([8,4]);
      c.lineDashOffset=trailLength(low)%12;
    }
    c.stroke();
    if(trail)c.setLineDash([]);
  }
  segment(edge-8,trailStart,false);
  segment(trailStart,summit,true);
  if(Math.abs(z-5280)<range) {
    c.fillStyle="#ecd5aa";c.fillRect(-5302,-1006,44,12);
    c.fillStyle="#8a6847";c.fillRect(-5302,-1004,44,8);
  }
  if(z>summit-range) {
    c.fillStyle="#bc945f";c.beginPath();c.arc(-summit,center(summit),18,0,Math.PI*2);c.fill();
  }
  // Water and landmark names stay upright on either approach. Leave
  // clearance around the driver's arrow and stay under the route overlay.
  function label(px:number,pz:number,name:string,color:string) {
    const u=z-pz,v=px-x;
    if(Math.abs(u)>range || Math.abs(v)>range)return;
    const dx=scale*(u*Math.cos(yaw)-v*Math.sin(yaw)),dy=scale*(u*Math.sin(yaw)+v*Math.cos(yaw));
    const h=c.canvas.height;
    if(Math.abs(dx)>c.canvas.width*.5-72 || dy<64-h*.6 || dy>h*.4-16)return;
    if(Math.abs(dx)<98 && Math.abs(dy)<42)return;
    if(destination && Math.hypot(px-destination.x,pz-destination.z)<58)return;
    c.save();c.translate(-pz,px);c.rotate(-yaw);
    c.font="bold 14px sans-serif";c.textAlign="center";
    c.fillStyle=ink;c.fillText(name,0,6);
    c.fillStyle=color;c.fillText(name,0,4);c.restore();
  }
  label(-865,1668,"Lake Alder","#96dce0");
  label(lodge.x+26,lodge.z-24,"Glasshouse","#fae5b9");
  label(-925,5280,"Alder Creek","#96dce0");
  label(-922,trailStart,"Cedar Pass","#fae5b9");
  label(-922,summit,"Eagle Lookout","#fae5b9");
  c.restore();
}
