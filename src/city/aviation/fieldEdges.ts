import { birchLane, centralAvenue, viewingRoof } from "../central";
import { rampOffset, rampWidth, straightRamp } from "../curbRamps";
import { halfRoad } from "../plan";
import { fieldWalks, walkCenter, walkDepth } from "./fieldWalks";
import { paintOverlook, runwayOverlook } from "./birch";
import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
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

// These are the two long sides of the field. Leave both runway ends
// open and stop short of the public apron access on Airport Road.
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
  function span(a:number,b:number,edge:number,side:number) {
    const at=(d:number)=>edge+d*side;
    const center=(a+b)/2,length=b-a,z=at(14.4);
    const posts=Math.ceil(length/3.1);
    wire.panel(center,1.23,z,length,0,2.4,length/.8,0,3);
    // Permeable to light but solid at walking and driving height.
    solids.add(center,z,length+.1,.11,2.48,0,()=>true);
    // Keep the long rails and curb lips out of building tiles. A single
    // span can otherwise pull whole districts into the view at a ramp.
    for(const y of [.085,2.42])part("fieldStrip",metal,center,y,z,length,.054,.06);
    for(let i=0;i<=posts;i++){
      const x=a+length*i/posts;
      const heavy=i%12===0 || i===posts;
      const width=heavy ? .112:.068;
      box(metal,x,1.242,z,width,2.484,width,true);
      if(!heavy)continue;
      box("#939896",x,.124,z,.286,.249,.257,true);
      box(frame,x,2.487,z,.138,.066,.138,true);
      if(i%36===0 && i<posts-1){
        // Move the notice two fence panels along at the overlook so
        // neither seated visitor looks straight into a solid board.
        const u=x+1.5;
        const notice=side<0 && Math.abs(u-viewingRoof.x)<viewingRoof.length/2
          ? u-2*length/posts:u;
        box(frame,notice,1.52,z,.93,.398,.072,true);
        boards.panel(notice,1.52,z-side*.04,-side*.9,0,.375,1,.251,.1855);
      }
    }
  }
  for(const {side,edge,spans} of fieldWalks){
    const at=(d:number)=>edge+side*d;
    for(const [a,b] of spans) {
      const ramps=edge===birchLane ? [-1,1].map(s=>centralAvenue+s*(halfRoad+rampOffset))
        .filter(x=>a<x && x<b):[];
      let start=a;
      function section(end:number){
        const x=(start+end)/2,length=end-start;
        part(ramps.length ? "approach":"sidewalk",walk,x,curbHeight-.09,at(walkCenter),length,.18,walkDepth);
        part("fieldStrip","#ded9c9",x,.055,at(halfRoad+.085),length,.022,.17);
      }
      for(const x of ramps){
        section(x-rampWidth/2);
        straightRamp(city,x,at(halfRoad),side,walkDepth);
        start=x+rampWidth/2;
      }
      section(b);
      for(let x=a+18;x<b-12;x+=42) {
        if(side===1 && (Math.abs(x+83)<7 || Math.abs(x+276)<7 || Math.abs(x+56)<6))continue;
        const z=at(10.68);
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
          if(ramps.some(u=>Math.abs(x+offset-u)<rampWidth/2))continue;
          box("#dcded8",x+offset,.348,z,.112,.695,.088,true);
          box(frame,x+offset,.553,z,.12,.191,.096,true);
          box("#f4dcad",x+offset,.573,z,.13,.079,.1,true);
        }
      }
    }
    if(side===1) {
      for(const [a,b] of [[-1720,-279],[-273,-86],[-80,-37],[-17,120]])span(a,b,edge,side);
      // Taxi rank, terminal walkway and both sides of the vehicle gate.
      for(const x of [-276,-83,-36,-18])sidewalk(x,-191.9,2,27.8);
      board(-1279,edge,side,0);
      board(-706,edge,side,0);
      board(-56,edge,side,1);
    } else {
      span(-1720,120,edge,side);
      board(-1244,edge,side,2);
      runwayOverlook(city,boards.panel);
    }
  }
  wire.finish("Airfield chain link");
  boards.finish("Airport Road and Birch Lane signs");
}
