import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import type {obstacles} from "../plan";
import type {Lamp} from "./bayLights";
import type {Batch} from "./bayPavement";
import {farmLoop,homesteads,packingHouse,pickingTrees,serviceLoop,visitorMap,windmill,workshop,yards,yardSpurs} from "./farmGround";
import {arbor,standSite} from "./orchardArbor";
import {orchardApple} from "./orchardBoard";
import {gate} from "./sunflowerPlot";

type Canvas=CanvasRenderingContext2D;
const green="#103f33",ivory="#fff8da",gold="#edba62",iron="#243a36",red="#b53123";
const {x,z,level:y,post}=visitorMap;

function parking(c:Canvas){
  c.fillStyle=green;c.fillRect(0,0,1024,512);
  c.fillStyle=ivory;c.fillRect(18,18,988,294);
  c.fillStyle=gold;c.fillRect(18,312,988,9);
  c.lineWidth=6;c.strokeStyle=gold;c.strokeRect(12,12,1000,488);
  c.fillStyle=green;c.fillRect(45,45,234,237);
  c.textAlign="center";c.font="bold 238px sans-serif";c.fillStyle=ivory;c.fillText("P",162,251);
  c.fillStyle=green;c.font="bold 62px serif";c.fillText("Orchard Farm",560,113,475);
  c.font="bold 145px sans-serif";c.fillText("Visitors",560,258,495);
  c.save();c.translate(902,160);c.scale(.95,.95);orchardApple(c);c.restore();
  c.fillStyle=ivory;c.font="bold 113px sans-serif";c.fillText("Garden gate",407,444,707);
  c.fillStyle=gold;c.beginPath();c.moveTo(806,387);c.lineTo(887,387);c.lineTo(887,344);
  c.lineTo(975,407);c.lineTo(887,470);c.lineTo(887,427);c.lineTo(806,427);c.fill();
}

// Facing the back board from the parking bay, smaller X is straight
// ahead and smaller Z is to the right. Stretch the cross aisles to fit
// the wide panel, keeping every junction and stop on its actual route.
function itinerary(c:Canvas){
  const yard=yards[0],u=(v:number)=>382-13*v,v=(a:number)=>231+4.72*a;
  const local=(site:{x:number;z:number})=>[site.x-yard.x,site.z-yard.z] as const;
  const dot=(x:number,y:number,r:number,colour:string)=>{
    c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  function road(points:readonly (readonly [number,number])[],width:number,color:string){
    c.beginPath();
    for(const [i,[x,z]] of points.entries())if(i)c.lineTo(u(z),v(x));else c.moveTo(u(z),v(x));
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  c.fillStyle="#eae8bf";c.fillRect(0,0,1024,512);
  c.fillStyle="#d4dca4";c.fillRect(0,252,348,260);
  c.fillStyle="#b4c890";c.fillRect(673,72,351,134);
  c.fillStyle="#eed27c";c.fillRect(746,260,278,252);
  c.save();c.beginPath();c.rect(0,74,1024,438);c.clip();
  // Rows of fruit trees and the headland on the approach to the mill.
  for(let j=0;j<3;j++)for(let k=0;k<7;k++){
    dot(691+k*40,94+j*42,11,"#8faa68");
    dot(683+k*40,88+j*42,10,"#678c56");
  }
  for(let j=0;j<12;j++){
    c.fillStyle="#d8aa51";c.fillRect(757+j*23,268,8,224);
  }
  c.lineJoin="round";c.lineCap="round";
  for(const [width,colour] of [[34,"#ac9b71"],[25,"#fff9dc"]] as const){
    for(const line of [farmLoop,serviceLoop,yardSpurs[0],yardSpurs[1]])road(line,width,colour);
  }
  const house=local(homesteads[0]),flower=local(gate),mill=local(windmill);
  const apple=[pickingTrees[0].x,pickingTrees[0].z] as const;
  const cider=[standSite.x,standSite.z] as const;
  c.setLineDash([4,12]);
  road([house,[23,arbor.z],[arbor.x,arbor.z],apple,flower],8,green);
  road([[31,-23],mill],8,green);
  c.restore();
  function stop([a,b]:readonly [number,number],text:string,dx:number,dy:number,max:number){
    const i=u(b),j=v(a);
    dot(i,j,16,ivory);dot(i,j,11,green);dot(i,j,4,gold);
    c.lineJoin="round";c.strokeStyle=ivory;c.lineWidth=9;c.fillStyle=green;
    c.font="bold 39px sans-serif";c.textAlign=dx<0 ? "right":"left";
    c.strokeText(text,i+dx,j+dy,max);c.fillText(text,i+dx,j+dy,max);
  }
  stop(local(workshop),"Workshop",23,13,189);
  stop(local(packingHouse),"Barn",23,13,128);
  stop(house,"House",-23,13,142);
  stop(cider,"Cider",-23,13,122);
  stop(apple,"Apples",-23,38,151);
  stop(flower,"Sunflowers",23,14,245);
  stop(mill,"Mill",23,14,105);
  c.textAlign="center";c.fillStyle=green;c.font="bold 36px sans-serif";
  c.strokeStyle=ivory;c.lineWidth=9;c.strokeText("Orchard Walk",841,185,260);
  c.fillText("Orchard Walk",841,185,260);
  const [a,b]=local(visitorMap),i=u(b),j=v(a);
  dot(i,j,23,ivory);dot(i,j,17,red);
  c.fillStyle=green;c.fillRect(0,0,1024,76);c.fillStyle=ivory;
  c.font="bold 54px serif";c.fillText("Orchard Farm",258,58);
  c.font="bold 44px sans-serif";c.fillText("You are here",829,56,303);
  dot(637,40,23,ivory);dot(637,40,17,red);
  c.strokeStyle=gold;c.lineWidth=6;c.strokeRect(8,8,1008,496);
}

export function visitorBoard(b:Batch,solids:ReturnType<typeof obstacles>,lamp:Lamp,light:Lighting){
  const wood="#825032",cedar="#b37a49",brass="#d8ab62";
  b.box(iron,[x,y+1.49,z],.148,1.13,2.23);
  b.box(wood,[x,y+.897,z],.207,.106,2.33);
  b.box(cedar,[x,y+2.09,z],.269,.112,2.56);
  b.box(iron,[x,y+2.18,z],.487,.078,2.79);
  b.box(brass,[x,y+2.15,z],.493,.02,2.807);
  b.box("#483124",[x,y+.094,z],.52,.276,2.174);
  for(const s of [-1,1]){
    const p=z+s*post;
    b.box(wood,[x,y+.96,p],.211,2.36,.174);
    b.box(iron,[x,y+.109,p],.235,.298,.198);
    b.box(cedar,[x,y+.127,z+1.062*s],.583,.31,.067);
    b.span(cedar,[x,y+.387,p],[x,y+.856,p-s*.524],.109);
    for(let i=0;i<3;i++)b.box(i===1 ? wood:cedar,[x+s*.262,y+.012+i*.104,z],.05,.097,2.049);
    b.box(iron,[x+s*.261,y+.279,z],.087,.032,2.097);
    b.box("#fff4cc",[x+s*.184,y+2.126,z],.072,.038,1.784);
    for(const h of [.885,2.061])for(const t of [-1,1])
      b.box(brass,[x+t*.113,y+h,p],.023,.049,.049);
    lamp(-z,x+s*.199,y+2.094,"#ffe4ad",.49);
  }
  solids.add(x,z,.577,2.54,y+2.219);
  const map=canvasMap(1024,1024,c=>{
    parking(c);c.translate(0,512);itinerary(c);
  });
  map.anisotropy=8;
  const positions:number[]=[],uv:number[]=[];
  for(const s of [-1,1])for(const j of [-1,1])for(const k of [-1,1]){
    positions.push(x+s*.083,y+1.49+j*.541,z-s*k*1.082);
    uv.push(.5+k*.497,.5-s*.25+j*.247);
  }
  const g=new T.BufferGeometry().setIndex([0,1,2,2,1,3,4,5,6,6,5,7]);
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});
  mat.onBeforeCompile=s=>{
    s.uniforms.night=light.lamps;
    s.fragmentShader="uniform float night;\n"+s.fragmentShader.replace("#include <map_fragment>",
      `#include <map_fragment>
       float pool=smoothstep(0.,1.,fract(2.*vMapUv.y))*(1.-pow(abs(vMapUv.x-.5)*2.,4.)*.46);
       diffuseColor.rgb*=mix(vec3(.94),vec3(1.,.81,.54)*(.32+pool*.67),night);`);
  };
  const mesh=new T.Mesh(g,mat);
  mesh.name="Orchard Farm / visitor map";
  return mesh;
}
