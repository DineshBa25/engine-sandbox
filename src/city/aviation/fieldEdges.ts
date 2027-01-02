import { birchLane, centralAvenue, viewingRoof } from "../central";
import { cornerExtent, placeCorner, rampOffset, rampWidth, straightRamp } from "../curbRamps";
import { halfRoad } from "../plan";
import { recessed, splitWalk } from "../airportBays";
import { airportRoad, depotRoad, depotWalk, fieldWalks, walkCenter, walkDepth } from "./fieldWalks";
import { paintOverlook, runwayOverlook } from "./birch";
import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { depotGuide } from "./depot";
import { curbHeight } from "../paving";
import type { City } from "../scenery";

const metal="#576169",frame="#35424a",walk="#bbb9ac";

// Group the chain link and all the sign faces separately. Keeping the
// weave in one repeating map avoids thousands of individual wires.
function panels(city:City,material:T.Material) {
  const points:number[]=[],uv:number[]=[],index:number[]=[];
  function panel(x:number,y:number,z:number,dx:number,dz:number,h:number,u:number,v:number,height:number) {
    const n=points.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {
      points.push(x+dx*(a-.5),y+h*(b-.5),z+dz*(a-.5));
      uv.push(u*a,v+height*b);
    }
    index.push(n,n+1,n+2,n,n+2,n+3);
  }
  function finish(name:string) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
    mesh.name=name;
    city.world.add(mesh);
  }
  return {panel,finish};
}

function meshFence(city:City) {
  const map=canvasMap(256,256,c=>{
    c.strokeStyle="#60707a";
    c.lineWidth=1.3;
    c.beginPath();
    for(let i=-256;i<=512;i+=32)for(const s of [-1,1]){
      c.moveTo(i,0);
      c.lineTo(i+s*256,256);
    }
    c.stroke();
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
  material.forceSinglePass=true;
  return panels(city,material);
}

function airportBoards(city:City) {
  const map=canvasMap(512,1024,c=>{
    paintOverlook(c);
    c.textAlign="center";
    for(const [i,label] of ["AIRPORT","TERMINAL","RUNWAY","AIRFIELD"].entries()){
      const y=192*i;
      c.fillStyle=i===3 ? "#a52c20":"#095272";
      c.fillRect(0,y,512,192);
      c.strokeStyle="#eff6f3";
      c.lineWidth=6;
      c.strokeRect(8,y+8,496,176);
      c.fillStyle="#ffffff";
      c.font="bold 75px sans-serif";
      c.fillText(label,201,y+96,340);
      c.font="bold 47px sans-serif";
      c.fillText(["PORT ALDER","AIRPORT","OVERLOOK","NO ENTRY"][i],201,y+157,323);
      // Direction arrows and the no-entry symbol use the same atlas.
      c.beginPath();
      if(i===3){
        c.arc(438,y+96,51,0,2*Math.PI);
        c.stroke();
        c.fillRect(398,y+87,80,18);
      } else {
        const right=i===1;
        for(const [a,b] of [[0,-55],[47,-7],[32,8],[12,-13],[12,52],[-12,52],[-12,-13],[-32,8],[-47,-7]]){
          c.lineTo(438+(right ? -b:a),y+96+(right ? a:b));
        }
        c.fill();
      }
    }
  });
  const material=new T.MeshLambertMaterial({map});
  city.floodlight(material,.56);
  return panels(city,material);
}

// Fit the perimeter to the public paths. Keep the runway approaches
// open and stop short of the vehicle gate on Airport Road.
export function fieldEdges(city:City) {
  const {box,part,solids}=city;
  const wire=meshFence(city),boards=airportBoards(city);
  function sidewalk(x:number,z:number,length:number,width:number) {
    part("sidewalk",walk,x,curbHeight-.09,z,length,.18,width);
  }
  function board(x:number,edge:number,side:number,row:number) {
    const z=edge+side*12.27;
    for(const d of [-.96,.96]) {
      box(metal,x,1.47,z+d,.095,2.94,.095,true);
      solids.add(x,z+d,.105,.105,2.96);
    }
    box(frame,x,2.96,z,.128,1.38,3.63,true);
    boards.panel(x-side*.067,2.96,z,0,side*3.58,1.33,1,.8135-row*.1875,.1855);
    solids.add(x,z,.13,3.63,3.66,2.26);
  }
  const setback=14.4;
  function span(a:number,b:number,edge:number,side:number,turn=false) {
    const center=(a+b)/2,length=b-a,across=edge+side*setback;
    const u=(d:number)=>turn ? across:d,v=(d:number)=>turn ? d:across;
    const dx=turn ? 0:length,dz=turn ? length:0;
    const posts=Math.ceil(length/3.1);
    wire.panel(u(center),1.23,v(center),dx,dz,2.4,length/.8,0,3);
    // Permeable to light but solid at walking and driving height.
    solids.add(u(center),v(center),dx+.11,dz+.11,2.48,0,()=>true);
    // Keep long rails and curb lips out of building tiles. A single
    // span can otherwise pull whole districts into the view at a ramp.
    for(const y of [.085,2.42])part("fieldStrip",metal,u(center),y,v(center),dx||.06,.054,dz||.06);
    for(let i=0;i<=posts;i++){
      // The adjoining straight already supplies the corner post.
      if(turn && (a>0 ? i===posts:i===0))continue;
      const station=a+length*i/posts,x=u(station),z=v(station);
      const heavy=i%12===0 || i===posts;
      const width=heavy ? .112:.068;
      box(metal,x,1.242,z,width,2.484,width,true);
      if(!heavy)continue;
      box("#939896",x,.124,z,.286,.249,.257,true);
      box(frame,x,2.487,z,.138,.066,.138,true);
      if(i%36===0 && i<posts-1){
        const sign=station+1.5;
        if(turn){
          box(frame,x,1.52,sign,.072,.398,.93,true);
          boards.panel(x-.04,1.52,sign,0,.9,.375,1,.251,.1855);
        }else{
          // Move notices clear of the sight line from either bench.
          const notice=side<0 && Math.abs(sign-viewingRoof.x)<viewingRoof.length/2
            ? sign-2*length/posts:sign;
          box(frame,notice,1.52,z,.93,.398,.072,true);
          boards.panel(notice,1.52,z-side*.04,-side*.9,0,.375,1,.251,.1855);
        }
      }
    }
  }
  const firstPost=depotRoad+setback;
  for(const {side,edge,spans} of fieldWalks){
    const at=(d:number)=>edge+side*d;
    for(const [a,b] of spans) {
      const ramps=edge===birchLane ? [-1,1].map(s=>centralAvenue+s*(halfRoad+rampOffset))
        .filter(x=>a<x && x<b):[];
      const depot=a===depotRoad+halfRoad;
      if(depot)placeCorner(city,a,at(halfRoad),1,side);
      let start=depot ? a+cornerExtent:a;
      function section(end:number){
        function span(left:number,right:number,inset:number){
          const x=(left+right)/2,length=right-left;
          const width=walkDepth-inset+(inset ? .4:0);
          part(depot || ramps.length || inset ? "approach":"sidewalk",walk,x,curbHeight-.09,
            at(halfRoad+inset+width/2),length,.18,width);
          if(!inset)part("fieldStrip","#ded9c9",x,.055,at(halfRoad+.085),length,.022,.17);
        }
        if(edge===airportRoad)splitWalk(start,end,side,span);
        else span(start,end,0);
      }
      for(const x of ramps){
        section(x-rampWidth/2);
        straightRamp(city,x,at(halfRoad),side,walkDepth);
        start=x+rampWidth/2;
      }
      section(b);
      for(let x=a+18;x<b-12;x+=42) {
        if(side===1 && (Math.abs(x+83)<7 || Math.abs(x+276)<7 || Math.abs(x+56)<6))continue;
        const z=at(side===1 && recessed(x,side) ? 10.88:10.68);
        box(metal,x,3.8,z,.132,7.6,.132,true);
        box(frame,x,.44,z,.252,.88,.252,true);
        box("#e1ae4b",x,.67,z,.26,.111,.26,true);
        box(metal,x,7.49,at(9.33),.13,.12,2.85,true);
        box(frame,x,7.49,at(7.8),.48,.157,1.12,true);
        part("light","#fff1ca",x,7.38,at(7.8),.424,.074,.954,true);
        city.shade.streetlight(x,7.38,at(7.8),-side);
        solids.add(x,z,.25,.25,7.6);
        // White curb reflectors on the traffic-facing edge of the verge.
        for(const offset of [-10,10]) {
          if(ramps.some(u=>Math.abs(x+offset-u)<rampWidth/2) || side===1 && recessed(x+offset,side))continue;
          box("#dcded8",x+offset,.348,z,.112,.695,.088,true);
          box(frame,x+offset,.553,z,.12,.191,.096,true);
          box("#f4dcad",x+offset,.573,z,.13,.079,.1,true);
        }
      }
    }
    if(side===1) {
      for(const [a,b] of [[firstPost,-279],[-273,-86],[-80,-37],[-17,120]])span(a,b,edge,side);
      // Taxi rank, terminal walkway and both sides of the vehicle gate.
      for(const x of [-276,-83,-36,-18]){
        const added=recessed(x,side) ? .4:0;
        sidewalk(x,-191.9+added/2,2,27.8-added);
      }
      board(-1279,edge,side,0);
      board(-706,edge,side,0);
      board(-56,edge,side,1);
    } else {
      span(firstPost,120,edge,side);
      board(-1244,edge,side,2);
      runwayOverlook(city,boards.panel);
    }
  }
  // Join the two corner landings behind Runway 18. Keep poles and
  // mesh clear of the extended centreline so the approach stays open.
  const [start,end]=depotWalk.spans[0];
  const length=end-start-2*cornerExtent,mid=(start+end)/2;
  part("approach",walk,depotRoad+walkCenter,curbHeight-.09,mid,walkDepth,.18,length);
  part("fieldStrip","#ded9c9",depotRoad+halfRoad+.085,.055,mid,.17,.022,length);
  span(airportRoad+setback,-60,depotRoad,1,true);
  span(60,birchLane-setback,depotRoad,1,true);
  depotGuide(city);
  wire.finish("Airfield chain link");
  boards.finish("Airport Road and Birch Lane signs");
}
