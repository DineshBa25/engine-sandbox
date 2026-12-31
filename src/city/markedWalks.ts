import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { birchJunction, crossingCenter, depotBirch, markedJunctions, minorApproach, pierJunctions, ridgeJunction, type Junction } from "./junctions";
import type { Crosswalks } from "./crosswalks";
import { halfRoad } from "./plan";
import { reflectiveSigns } from "./routeSigns";
import type { City } from "./scenery";

// W11-2 with a W16-7P plaque. The arrow points down toward the crossing
// from the driver's point of view.
function crossingSign() {
  return canvasMap(256,384,c=>{
    const yellow="#e7fc39",black="#151c18";
    c.lineJoin=c.lineCap="round";
    function polygon(points:number[][],fill:string){
      c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();
      c.fillStyle=fill;
      c.fill();
    }
    for(const [inset,color] of [[1,yellow],[9,black],[16,yellow]] as const)
      polygon([[128,inset],[256-inset,128],[128,256-inset],[inset,128]],color);
    c.fillStyle=c.strokeStyle=black;
    c.beginPath();c.arc(119,66,14,0,Math.PI*2);c.fill();
    polygon([[113,85],[137,84],[146,136],[116,140]],black);
    function limb(width:number,...points:number[][]){
      c.lineWidth=width;
      c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.stroke();
    }
    limb(13,[115,94],[99,119],[75,133]);
    limb(13,[135,91],[161,110],[165,136]);
    limb(18,[126,131],[122,156],[94,188]);
    limb(18,[137,130],[154,155],[164,183]);
    c.fillStyle=yellow;
    c.fillRect(37,274,182,104);
    c.lineWidth=5;
    c.strokeRect(44,281,168,90);
    polygon([[68,352],[86,299],[96,315],[176,293],[187,319],[108,338],[118,355]],black);
  });
}

// A single small transparent sheet per lit lens. Falloff is confined
// to the housing and visor, with individual diodes visible up close.
function amberLens(){
  return canvasMap(128,64,c=>{
    const glow=c.createRadialGradient(64,32,8,64,32,60);
    glow.addColorStop(0,"#ffb10cdd");
    glow.addColorStop(1,"#ff890000");
    c.fillStyle=glow;c.fillRect(0,0,128,64);
    c.fillStyle="#ffab00";c.fillRect(32,18,64,28);
    c.fillStyle="#fff7a2";
    for(let i=0;i<8;i++)for(let j=0;j<3;j++)c.fillRect(34+i*8,21+j*9,4,4);
  });
}

export function markedWalks(city:City) {
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const lenses:{site:number;bit:number;matrix:T.Matrix4}[]=[];
  function sign(node:Junction,dx:number,dz:number,side=1,site=-1){
    // Look back along the approach from the edge of the crossing.
    const x=node.x+dx*crossingCenter,z=node.z+dz*crossingCenter;
    // Keep the post in the grass behind the airfield sidewalk.
    const field=dx>0 && (node===birchJunction || node===depotBirch);
    const right=side*(halfRoad+(field ? 2.68:.5));
    const u=x+dx*2.17+dz*right,poleZ=z+dz*2.17-dx*right;
    const height=site<0 ? 3.646:3.886;
    city.box("#797f79",u,height/2,poleZ,.082,height,.082,true);
    city.box("#485255",u,.174,poleZ,.156,.348,.156,true);
    city.solids.add(u,poleZ,.16,.16,height);
    function panel(bottom:number,top:number,lift:number,mirror=false){
      const i=positions.length/3;
      for(const b of [bottom,top])for(const a of [0,1]){
        const across=(a-.5)*1.08;
        positions.push(u+dz*across+dx*.053,2.11+1.62*b+lift,poleZ-dx*across+dz*.053);
        uv.push(mirror ? 1-a:a,b);
      }
      indices.push(i,i+1,i+2,i+2,i+1,i+3);
    }
    if(site<0)return panel(0,1,0);
    // Separate the plaque from the diamond to fit a hooded beacon.
    // Harbor Drive runs east-west. Only the arrow is handed.
    panel(0,.31,0,side<0);
    panel(.31,1,.24);
    city.box("#242a2d",u+dx*.09,2.73,poleZ,.12,.202,.836,true);
    city.box("#171e24",u+dx*.152,2.838,poleZ,.212,.024,.87,true);
    for(const across of [-.236,.236]){
      const z=poleZ-dx*across;
      city.box("#683f12",u+dx*.156,2.73,z,.03,.112,.25,true);
      const matrix=new T.Matrix4().makeRotationY(dx*Math.PI/2);
      matrix.setPosition(u+dx*.18,2.73,z);
      lenses.push({site,bit:across<0 ? 1:2,matrix});
    }
  }
  for(const node of markedJunctions)for(const {dx,dz} of node.exits){
    if(minorApproach(node,!!dx))continue;
    const site=dx ? pierJunctions.indexOf(node):-1;
    sign(node,dx,dz,1,site);
    if(site>=0)sign(node,dx,dz,-1,site);
  }
  sign(ridgeJunction,0,1);
  const signs=reflectiveSigns(city,crossingSign(),positions,uv,indices);
  signs.name="Pedestrian crossings on priority streets";
  city.world.add(signs);

  const amber=new T.InstancedMesh(new T.PlaneGeometry(.5,.25),
    new T.MeshBasicMaterial({map:amberLens(),toneMapped:false,transparent:true,depthWrite:false}),lenses.length);
  amber.name="Harbor Drive crossing beacons";
  amber.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Bound all positions once so a newly lit crossing cannot be culled
  // using only the previous flash's positions.
  lenses.forEach(({matrix},i)=>amber.setMatrixAt(i,matrix));
  amber.computeBoundingSphere();
  amber.visible=false;
  city.world.add(amber);
  let previous=-1;
  return (people?:Crosswalks)=>{
    const pier=people?.pier;
    const mask=pier ? pier.lamps(0)|(pier.lamps(1)<<2):0;
    if(mask===previous)return;
    previous=mask;
    amber.count=0;
    for(const {site,bit,matrix} of lenses)if(mask & (bit<<(2*site)))amber.setMatrixAt(amber.count++,matrix);
    amber.visible=amber.count>0;
    if(amber.visible)amber.instanceMatrix.needsUpdate=true;
  };
}
