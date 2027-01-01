import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Lighting} from "../lighting";
import type {Encounter} from "../sidewalks";
import type {obstacles,Pose} from "../plan";
import type {Lamp} from "./bayLights";
import type {Batch} from "./bayPavement";
import {visitorMap} from "./farmGround";
import {orchardApple} from "./orchardBoard";
import {paintYard,type Trail} from "./yardMap";

type Canvas=CanvasRenderingContext2D;
const green="#103f33",ivory="#fff8da",gold="#edba62",iron="#243a36";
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
  c.save();c.translate(902,160);
  c.fillStyle=green;c.beginPath();c.arc(0,0,95,0,Math.PI*2);c.fill();
  c.strokeStyle=gold;c.lineWidth=7;c.stroke();
  c.scale(.84,.84);orchardApple(c);c.restore();
  c.fillStyle=ivory;c.font="bold 113px sans-serif";c.fillText("Garden gate",407,444,707);
  c.fillStyle=gold;c.beginPath();c.moveTo(806,387);c.lineTo(887,387);c.lineTo(887,344);
  c.lineTo(975,407);c.lineTo(887,470);c.lineTo(887,427);c.lineTo(806,427);c.fill();
}

function paintLower(c:Canvas,trail:Trail){
  c.save();c.translate(0,512);paintYard(c,trail);c.restore();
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
    b.box(iron,[x+s*.231,y+2.116,z],.026,.067,1.862);
    b.box(brass,[x+s*.108,y+.94,z],.016,.022,2.217);
    for(const h of [.885,2.061])for(const t of [-1,1]){
      b.box(iron,[x+t*.114,y+h,p],.017,.087,.121);
      b.box(brass,[x+t*.113,y+h,p],.023,.049,.049);
    }
    lamp(-z,x+s*.199,y+2.094,"#ffe4ad",.49);
  }
  solids.add(x,z,.577,2.54,y+2.219);
  const map=canvasMap(1024,1024,c=>{
    parking(c);paintLower(c,"all");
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
       diffuseColor.rgb*=mix(vec3(.96),vec3(1.,.86,.63)*(.62+pool*.38),night);`);
  };
  const mesh=new T.Mesh(g,mat);
  mesh.name="Orchard Farm / visitor map";
  // Reuse the lower face of the enamel atlas. No redraws while reading.
  let trail:Trail="all";
  function select(next:Trail){
    if(next===trail)return;
    trail=next;
    paintLower(map.image.getContext("2d")!,trail);
    map.needsUpdate=true;
  }
  function visit(p?:Pose):Encounter|undefined{
    if(p){
      const dx=p.x-x,dz=p.z-z;
      if(dx>.52 && dx<2.85 && Math.abs(dz)<1.2 && Math.abs(p.height-y)<.6 &&
          dx*Math.cos(p.heading)+dz*Math.sin(p.heading)>.87*Math.hypot(dx,dz)){
        return {x,z,pickHeight:y+1.59,readingMap:true,name:"Farm map",line:trail==="all" ? "Show a path":trail==="apples" ? "Apple trees":"Windmill",
          action:trail==="all" ? "Find apples":trail==="apples" ? "Find mill":"All paths",reply:"",
          use(){
            if(trail==="all"){select("apples");return "Through the arch.";}
            if(trail==="apples"){select("mill");return "Cross to the wheat.";}
            select("all");return "All paths shown.";
          }};
      }
    }
    select("all");
  }
  return {mesh,visit};
}
