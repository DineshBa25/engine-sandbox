import { canvasMap } from "../aircraft/geometry";
import { crossingCenter, crossingDepth, vistaJunction } from "./junctions";
import { halfRoad, localOffset } from "./plan";
import { reflectiveSigns } from "./routeSigns";
import type { City } from "./scenery";

// W11-2 with a W16-7P plaque on the right of each approach. The arrow
// points down toward the crossing from the driver's point of view.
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

export function vistaWalk(city:City) {
  const {x,z}=vistaJunction;
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const side of [-1,1]){
    // Keep the stripes between wheel tracks and short of the gutter.
    const v=z+side*crossingCenter;
    for(const d of [0,localOffset,3.69,5.42,7]){
      for(const t of d ? [-1,1]:[1])city.box("#efeee5",x+t*d,.013,v,.59,.022,crossingDepth,true);
    }
    const u=x+side*(halfRoad+.5),poleZ=v+side*2.17;
    city.box("#797f79",u,1.823,poleZ,.082,3.646,.082,true);
    city.box("#485255",u,.174,poleZ,.156,.348,.156,true);
    city.solids.add(u,poleZ,.16,.16,3.646);
    const i=positions.length/3;
    for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
      positions.push(u+(a-.5)*side*1.08,2.11+1.62*b,poleZ+side*.053);
      uv.push(a,b);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const pair=reflectiveSigns(city,crossingSign(),positions,uv,indices);
  pair.name="Vista Road / pedestrian crossing";
  city.world.add(pair);
}
