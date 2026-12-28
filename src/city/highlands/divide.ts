import * as T from "three";
import {lodge} from "./route";
import {join,turn} from "../../aircraft/jet/homeCourse";
import {buildNow} from "../entry";

const {abs,cos,sin,max,hypot}=Math;
const {smoothstep}=T.MathUtils;

// Two connected ridgelines wrap around the upper fields. Sample in
// horizontal metres so the steep bend cannot fold one flank over itself.
function elevation(x:number,z:number){
  const s=z-lodge.z;
  const spine=3030+147*sin(s/320)+61*sin(s/141);
  const d=x-spine;
  const fall=abs(d)/1380;
  const ribs=sin(s/160+fall*2.6)+.47*sin(s/67-fall*4.1);
  const crest=1090+127*cos(s/286)+104*sin(s/137)+63*cos(s/71);
  const bowl=max(0,1-fall);
  const high=crest*bowl**1.52+114*ribs*fall*bowl*3;
  // Low saddles facing the threshold, snowfields above the lake.
  const face=high*smoothstep(z,800,1970)*(1-smoothstep(z,4690,5360));

  // A broken spur runs south of the crest, turning away from the
  // runway 36 base leg and tapering down to the inlet on the far side.
  const arm=1660+181*sin(x/455)+73*cos(x/176);
  const width=830+180*cos(x/280);
  const ridge=max(0,1-abs(z-arm)/width);
  const shoulder=(547+157*sin(x/316)+69*sin(x/142))*ridge**1.45*
    smoothstep(x,2970,4000)*(1-smoothstep(x,6330,7470));
  const outer=max(0,1-abs(x-6630-185*sin(s/349))/875);
  const cape=(711+173*sin(s/256)+122*cos(s/157))*outer**1.44*
    smoothstep(z,-1790,-620)*(1-smoothstep(z,1480,2380));
  // Keep a low inlet along the entire quarter-circle back onto 36.
  // Extend its tangent out to sea and along the runway centreline.
  const offset=hypot(max(x-join,0),max(z+turn,0))-turn;
  const crestHeight=max(face,shoulder,cape);
  const mass=(crestHeight+.24*(face+shoulder+cape-crestHeight))*smoothstep(offset,600,1230);

  // Aligned gullies channel down the face. Smaller ridges weather
  // their edges without introducing an independent spike at each vertex.
  const v=s+76*sin(d/200)+16*sin(s/71+d/95);
  const grooves=37*sin(v/54)+17*cos(v/26)+11*sin(x/41+z/29);
  return max(-12,mass+grooves*smoothstep(mass,30,320)-12);
}

export const divide=buildNow(buildDivide);
export function* buildDivide(){
  const xyz:number[]=[],index:number[]=[];
  const columns=130,rows=152,step=48;
  const gridX=(i:number)=>1440+i%columns*step;
  const gridZ=(i:number)=>-1810+Math.floor(i/columns)*step;
  const heights=new Float32Array(columns*rows);
  const map=new Int32Array(heights.length).fill(-1);
  for(let i=0;i<heights.length;i++){
    if(i%2048===0)yield;
    heights[i]=elevation(gridX(i),gridZ(i));
  }
  function point(i:number){
    if(map[i]<0){
      map[i]=xyz.length/3;
      xyz.push(gridX(i),heights[i],gridZ(i));
    }
    return map[i];
  }
  for(let j=1;j<rows;j++){
    for(let i=1;i<columns;i++){
      const d=j*columns+i,c=d-1,b=d-columns,a=b-1;
      if(max(heights[a],heights[b],heights[c],heights[d])<=0)continue;
      const nw=point(a),ne=point(b),sw=point(c),se=point(d);
      // Cross the smaller change in height to avoid a diagonal ridge.
      if(abs(heights[a]-heights[d])<abs(heights[b]-heights[c]))index.push(nw,sw,se,nw,se,ne);
      else index.push(nw,sw,ne,sw,se,ne);
    }
  }
  yield;
  const geo=new T.BufferGeometry().setIndex(index);
  const pos=new T.Float32BufferAttribute(xyz,3);
  geo.setAttribute("position",pos);
  geo.computeVertexNormals();
  yield;
  const normal=geo.getAttribute("normal");
  const colors=new Float32Array(xyz.length);
  const fir=new T.Color("#324f43"),meadow=new T.Color("#76815d");
  const stone=new T.Color("#777971"),shale=new T.Color("#495359");
  const ice=new T.Color("#abc4d5"),snow=new T.Color("#eef3f4"),color=new T.Color();
  for(let i=0;i<pos.count;i++){
    if(i && i%2048===0)yield;
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),up=normal.getY(i);
    const cover=.48+.25*sin(x/96+z/130)+.21*cos(x/50-z/105);
    const bands=cos(y/38-z/131+x/219);
    const timber=smoothstep(y+94*bands+175*(1-up),331,566);
    const bare=max(timber,1-smoothstep(up,.55,.84));
    const snowline=709+188*(1-up)+57*sin(z/110)+41*bands;
    color.copy(fir).lerp(meadow,cover*.68)
      .lerp(stone,bare).lerp(shale,bare*(.32-.24*bands))
      .lerp(ice,smoothstep(y,snowline-96,snowline))
      .lerp(snow,smoothstep(y,snowline-13,snowline+98)*smoothstep(up,.34,.72));
    color.toArray(colors,i*3);
  }
  geo.setAttribute("color",new T.BufferAttribute(colors,3));
  return geo;
}
