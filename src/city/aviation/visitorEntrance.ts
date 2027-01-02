import { canvasMap } from "../../aircraft/geometry";
import { lamp } from "../libraryLights";
import { curbHeight } from "../paving";
import { airfieldParking, apronEdge, localOffset, terminalGate, travelWidth } from "../plan";
import { reflectiveSigns } from "../routeSigns";
import type { City } from "../scenery";
import { align, bayDepth, bayWidth, inboundX, outboundX, turnIn, visitorBays } from "./visitorDrive";

const steel="#354752",aluminium="#aab8b8",sea="#155768",cream="#fff9e4";
const edge=localOffset+travelWidth/2;

// Draw directly into the existing airfield texture. The yellow pair
// finishes at the turn-in, away from the white aircraft service lanes.
export function paintVisitorDrive(c:CanvasRenderingContext2D){
  const {x}=terminalGate;
  c.save();
  c.fillStyle="#424951";
  c.fillRect(x-7,apronEdge,14,turnIn-apronEdge);
  for(const sign of [-1,1]){
    c.fillStyle="#f7b341";
    c.fillRect(x+sign*.17-.07,apronEdge,.14,turnIn-apronEdge);
    c.fillStyle="#eeeadd";
    c.fillRect(x+sign*edge-.08,apronEdge,.16,turnIn-apronEdge);
    c.strokeStyle="#d9d7cb";c.lineWidth=.15;c.beginPath();
    for(let z=apronEdge;z<turnIn-3;z+=3.5){
      c.moveTo(x+sign*3.9,z);c.lineTo(x+sign*6.82,z+2.92);
    }
    c.stroke();
  }
  for(const [cx,d] of [[inboundX,1],[outboundX,-1]]){
    c.save();
    c.translate(cx,-163);c.scale(1,d);
    c.beginPath();
    for(const [u,v] of [[-.16,-2.1],[.16,-2.1],[.16,.27],[.93,.27],[0,2.1],[-.93,.27],[-.16,.27]])c.lineTo(u,v);
    c.fill();c.restore();
  }
  // Fan the inbound lane into both bays. Leave gaps for cars coming
  // out and finish the turn before the pedestrian route and wheel stops.
  const first=airfieldParking.x-bayWidth/2,mid=first+bayWidth;
  const nose=airfieldParking.z+bayDepth/2;
  c.save();
  for(const side of [-1,1]){
    const start=inboundX+side*travelWidth/2,end=mid+side*bayWidth;
    c.beginPath();c.moveTo(start,turnIn);
    for(let i=1;i<=24;i++){
      const t=i/24;
      c.lineTo(start+(end-start)*(.5-.5*Math.cos(Math.PI*t)),turnIn+(align-turnIn)*t);
    }
    c.lineTo(end,nose-bayDepth);
    c.setLineDash([1.6,2.2]);c.lineWidth=.18;c.strokeStyle="#ede9d8";c.stroke();
  }
  c.translate(inboundX+1.72,turnIn+6.7);
  c.rotate(-.42);
  c.fillStyle="#135884";c.fillRect(-1.13,-1.57,2.26,3.14);
  c.lineWidth=.11;c.setLineDash([]);c.strokeStyle=cream;c.strokeRect(-1.05,-1.47,2.1,2.94);
  c.rotate(Math.PI);c.scale(1,1.4);
  c.textAlign="center";c.fillStyle=cream;c.font="bold 2px sans-serif";c.fillText("P",0,.7);
  c.restore();
  // Mark the limit of public traffic short of taxiway A. Keep the
  // central service corridor open for airside vehicles.
  c.fillStyle="#af392b";c.fillRect(-35,-92,15,3.4);
  c.fillStyle=cream;
  for(const z of [-92,-88.78])c.fillRect(-35,z,15,.18);
  c.textAlign="center";c.font="bold 1.85px sans-serif";
  c.save();c.translate(-27.5,-90.3);c.rotate(Math.PI);c.fillText("AIRCRAFT ONLY",0,.62,14);c.restore();
  for(let z=-86;z<-70;z+=5)c.fillRect(x-.09,z,.18,2);
  // The marked crossing is clear of the turn into both stalls.
  for(let i=0;i<15;i++)c.fillRect(-35+i*1.04,-97.8,.5,2.35);
  c.fillStyle="#35424e";c.fillRect(first,nose-bayDepth,2*bayWidth,bayDepth);
  c.fillStyle=cream;
  for(const mark of [first,mid,mid+bayWidth])c.fillRect(mark-.09,nose-bayDepth,.18,bayDepth);
  c.fillRect(first,nose-.08,2*bayWidth,.16);
  c.fillStyle="#125580";c.fillRect(first,nose+.18,2*bayWidth,1.68);
  c.fillStyle=cream;c.font="bold 1.36px sans-serif";
  c.translate(mid,nose+1.02);c.rotate(Math.PI);c.fillText("VISITOR",0,.46,6.31);
  c.restore();
}

function signs(){
  return canvasMap(512,512,c=>{
    c.textAlign="center";c.textBaseline="middle";c.lineJoin="round";
    for(const [row,label] of ["Visitors","Parking","City exit"].entries()){
      const y=64+row*128;
      c.fillStyle=row===2 ? "#066046":"#105080";
      c.beginPath();c.roundRect(3,y-61,506,122,12);c.fill();
      c.strokeStyle=c.fillStyle="#ffffff";c.lineWidth=5;
      c.beginPath();c.roundRect(11,y-53,490,106,8);c.stroke();
      c.font="bold 69px sans-serif";
      c.fillText(label,row===1 ? 303:206,y+4,339);
      c.save();
      c.translate(row===1 ? 74:437,y);
      if(row===1)c.rotate(-Math.PI/2);
      c.beginPath();
      for(const [u,v] of [[-10,36],[10,36],[10,-8],[31,12],[43,0],[0,-43],[-43,0],[-31,12],[-10,-8]])c.lineTo(u,v);
      c.fill();c.restore();
    }
    c.beginPath();
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      c.lineTo(64+61*Math.cos(a),448+61*Math.sin(a));
    }
    c.closePath();c.fillStyle="#bc1f1c";c.fill();c.lineWidth=4;c.stroke();
    c.fillStyle="white";c.font="bold 35px sans-serif";c.fillText("STOP",64,451,98);
    c.fillStyle=sea;c.fillRect(132,388,376,120);
    c.fillStyle=cream;c.font="bold 39px sans-serif";c.fillText("PORT ALDER",320,427);
    c.fillStyle="#ffcf69";c.font="bold 25px sans-serif";c.fillText("01    /    FLIGHT SCHOOL",320,477);
  });
}

export function visitorEntrance(city:City){
  const {box,part,solids}=city;
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function panel(x:number,y:number,z:number,normal:number,w:number,row:number,postOffset=w*.32){
    const n=positions.length/3,u0=row===4 ? 132:0;
    const du=row===3 ? 128:row===4 ? 376:512;
    const h=w*(row===4 ? 120:128)/du,top=row===4 ? 388:row*128;
    for(const v of [0,1])for(const u of [0,1]){
      positions.push(x+normal*w*(u-.5),y+h*(v-.5),z);
      uv.push((u0+du*u)/512,1-(top+(1-v)*(row===4 ? 120:128))/512);
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
    if(row===4)return;
    for(const side of row===3 ? [0]:[-1,1]){
      const px=x+side*postOffset,pz=z-normal*.085;
      box(steel,px,y/2,pz,.097,y,.097);
      box(aluminium,px,.19,pz,.227,.38,.227,true);
      solids.add(px,pz,.23,.23,y);
    }
    solids.add(x,z,w,.09,y+h/2,y-h/2);
  }
  // A driver leaving the outer lane still needs room to move in.
  // Narrow the post spacing while keeping both feet off the sidewalk.
  panel(-34.12,3.58,-197,-1,4.52,0,.41);
  panel(-20.12,2.65,-202.87,1,1.16,3);
  // Keep the entire panel clear of the 5.6 m trainer envelope at the
  // apron edge, including the inner corner over the outbound shoulder.
  panel(-20.75,3.36,-187,1,4.42,2);
  panel(-15.54,2.9,-145,-1,5.04,1);
  panel(-46.8,6.11,-167.29,-1,13.4,4);
  const mesh=reflectiveSigns(city,signs(),positions,uv,indices);
  mesh.name="Airfield / visitor parking and city exit";
  city.world.add(mesh);

  // Carry the sidewalks through the perimeter gate. The south walk
  // passes behind the parking sign and around the outside of the cars.
  function walk(x:number,z:number,w:number,d:number){
    part("sidewalk","#c0beb1",x,curbHeight-.09,z,w,.18,d);
  }
  walk(-35.83,-150.5,1.66,55);
  walk(-18,-158.75,2,38.5);
  walk(-13.8,-138.5,10.4,2);
  walk(-9.58,-115.4,1.96,44.2);
  for(const [x,z,side] of [[-33.9,-190,-1],[-19.87,-157,1],[-34.9,-124,-1],[-19.96,-98,-1]])
    lamp(city,x,z,side,true);

  function bollard(x:number,z:number){
    part("column",steel,x,.44,z,.178,.88,.178,true);
    part("column","#ffc650",x,.723,z,.184,.139,.184,true);
    part("column",aluminium,x,.893,z,.187,.046,.187,true);
    solids.add(x,z,.19,.19,.92);
  }
  for(const side of [-1,1]){
    for(const z of [-174,-166,-158,-150])bollard(terminalGate.x+side*6.82,z);
    for(const z of [-112,-104,-99])bollard(terminalGate.x+side*7,z);
  }
  // Protect the viewing party without blocking the scope or a return
  // to the apron. Keep clear gaps between the yellow parking stops.
  for(const bay of visitorBays){
    const z=bay.z+bayDepth/2+.08;
    box("#caa445",bay.x,.083,z,1.91,.166,.21,true);
    for(const side of [-1,1])box(cream,bay.x+side*.68,.17,z,.235,.019,.21,true);
    solids.add(bay.x,z,1.91,.21,.17,0,(_x,_z,r)=>r>.55);
  }
  for(const x of [-18.84,-14.22,-9.62])bollard(x,-92.7);
  for(const y of [.45,.88])box(steel,-14.23,y,-92.7,9.22,.064,.061,true);
  solids.add(-14.23,-92.7,9.22,.067,.92);
  // Clerestory and apron lighting on the previously blank hangar end.
  box(steel,-46.8,6.11,-167.14,13.8,4.54,.24);
  for(let i=0;i<10;i++){
    const x=-79.8+4.39*i;
    box(steel,x,9.05,-167.09,4.18,1.22,.16,true);
    box("#518194",x,9.05,-167.19,3.98,.99,.075,true);
    box("#a1c5cb",x,9.4,-167.24,3.98,.16,.051,true);
    box(aluminium,x,9.04,-167.28,.089,1.06,.054,true);
    if(i>=6)continue;
    box(aluminium,x-2.08,4.19,-167.11,.205,8.38,.2,true);
  }
  for(let i=0;i<9;i++){
    const z=-164+i*4;
    box(steel,-36.914,7.53,z,.162,1.86,3.51,true);
    box("#406578",-36.807,7.51,z,.071,1.62,3.27,true);
    box("#79a0ad",-36.756,8.07,z,.036,.32,3.27,true);
    box(aluminium,-36.718,7.5,z,.064,1.72,.078,true);
    box(sea,-36.78,6.49,z,.43,.167,3.72,true);
  }
  for(const x of [-41.5,-46.8,-52.1]){
    box(steel,x,8.27,-167.59,1.85,.16,.82,true);
    part("light",cream,x,8.16,-167.79,1.65,.068,.38,true);
    city.shade.pool(x,-169,10,true);
  }
}
