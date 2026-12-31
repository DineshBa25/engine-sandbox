import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {model} from "../harbor/model";
import type {City} from "../scenery";
import {reflectiveSigns} from "../routeSigns";
import {center,groundAt,heightsSign,roadWidth,trailStart} from "./route";
import {highwayOffset,highwaySlope,passTurn,speedChange} from "./highway";

const black="#101319",paper="#fffff4",gold="#ffbf08";
const green="#075044",cream="#fff3cd";

function atlas() {
  return canvasMap(512,512,c=>{
    function border(x:number,y:number,w:number,h:number,bg:string,ink:string,r=6) {
      c.fillStyle=bg;
      c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
      c.strokeStyle=c.fillStyle=ink;c.lineWidth=3;
      c.beginPath();c.roundRect(x+4,y+4,w-8,h-8,r*.68);c.stroke();
    }
    c.textAlign="center";
    // The returning driver sees the inlet and the mountain on the city seal.
    border(4,4,504,168,green,cream,12);
    c.save();
    c.translate(95,88);
    c.beginPath();c.arc(0,0,60,0,Math.PI*2);c.stroke();c.clip();
    c.fillStyle="#ffd068";c.beginPath();c.arc(23,-24,18,0,Math.PI*2);c.fill();
    c.fillStyle=cream;
    c.beginPath();c.moveTo(-55,14);c.lineTo(-7,-42);c.lineTo(16,-7);c.lineTo(32,-22);c.lineTo(60,14);c.fill();
    c.fillStyle=green;
    c.beginPath();c.moveTo(-38,14);c.lineTo(-6,-22);c.lineTo(15,14);c.fill();
    c.fillStyle="#8ddacd";
    for(let i=0;i<3;i++)c.fillRect(-58+i*9,22+i*9,103-i*13,4);
    c.restore();
    c.fillStyle="#f7d77a";c.font="bold 20px sans-serif";
    c.fillText("W E L C O M E   T O",323,59,267);
    c.fillStyle=cream;c.font="bold 61px Georgia, serif";c.fillText("Port Alder",323,123,304);

    function diamond(column:number,draw:()=>void) {
      c.save();c.translate(64+128*column,240);
      c.rotate(Math.PI/4);border(-44,-44,88,88,gold,black,4);
      c.rotate(-Math.PI/4);draw();c.restore();
    }
    diamond(0,()=>{
      c.fillRect(-5,-36,10,72);c.fillRect(-30,-6,60,12);
    });
    diamond(1,()=>{
      c.beginPath();c.moveTo(-37,-10);c.lineTo(20,20);c.lineTo(-19,20);c.lineTo(-37,2);c.fill();
      c.translate(0,-8);c.rotate(.48);
      c.fillRect(-25,-14,30,17);c.fillRect(8,-9,11,12);c.fillRect(15,-3,8,6);
      for(const x of [-18,-9,15]){c.beginPath();c.arc(x,5,4,0,Math.PI*2);c.fill();}
    });
    diamond(2,()=>{
      c.beginPath();c.moveTo(-28,-11);c.lineTo(-15,-28);c.lineTo(-2,-11);c.fill();
      c.fillRect(-19,-12,8,30);
      c.fillStyle=paper;c.fillRect(-2,-21,30,40);
      c.lineWidth=2;c.strokeRect(-2,-21,30,40);
      c.fillStyle=black;c.font="bold 7px sans-serif";c.fillText("SPEED",13,-13,24);c.fillText("LIMIT",13,-6,23);
      c.font="bold 22px sans-serif";c.fillText("25",13,14,26);
    });
    diamond(3,()=>{
      c.lineWidth=10;
      c.beginPath();c.moveTo(0,34);c.lineTo(0,23);
      c.bezierCurveTo(0,11,-18,15,-18,3);c.bezierCurveTo(-18,-10,9,0,9,-21);c.stroke();
      c.beginPath();c.moveTo(-5,-16);c.lineTo(9,-39);c.lineTo(23,-16);c.fill();
    });
    for(const [i,label] of ["25","35"].entries()){
      const x=16+i*128;
      border(x,310,96,120,paper,black);
      c.font="bold 21px sans-serif";c.fillText("SPEED",x+48,336,74);c.fillText("LIMIT",x+48,357,62);
      c.font="bold 76px sans-serif";c.fillText(label,x+48,414,76);
    }
    border(264,311,112,70,gold,black);
    c.font="bold 44px sans-serif";c.fillText("12%",320,362,91);
    c.save();c.translate(448,368);c.rotate(Math.PI/4);
    border(-44,-44,88,88,gold,black,4);
    c.rotate(-Math.PI/4);c.font="bold 14px sans-serif";
    c.fillText("PAVEMENT",0,-2,78);c.fillText("ENDS",0,15,54);c.restore();
    border(4,443,248,61,gold,black);
    c.font="bold 31px sans-serif";c.fillText("WESTVIEW DR",128,485,221);
    c.fillStyle=paper;c.fillRect(276,443,60,60);
    // Use the last rectangle on the warning atlas for the fork at the pass.
    border(344,442,166,68,green,paper,6);
    c.lineWidth=3;
    c.beginPath();c.moveTo(349,476);c.lineTo(505,476);c.stroke();
    c.fillRect(364,456,4,14);
    c.beginPath();c.moveTo(358,460);c.lineTo(366,450);c.lineTo(374,460);c.fill();
    c.lineWidth=4;
    c.beginPath();c.moveTo(374,501);c.lineTo(374,489);
    c.arc(366,489,8,0,-Math.PI,true);c.lineTo(358,494);c.stroke();
    c.beginPath();c.moveTo(352,492);c.lineTo(358,502);c.lineTo(364,492);c.fill();
    c.font="bold 20px sans-serif";
    c.fillText("Forest Rd 8",440,469,118);
    c.fillText("Port Alder",440,499,118);
  });
}

type Region=[number,number,number,number];
const signs={
  hill:[128,176,128,128],slower:[256,176,128,128],cross:[0,176,128,128],
  winding:[384,176,128,128],ends:[384,304,128,128],
  limit25:[16,310,96,120],limit35:[144,310,96,120],
} satisfies Record<string,Region>;

// Positive side is the right shoulder heading down to Westview.
// Place a warning in advance of the crest, never in the estate driveway.
export const warnings=[
  [1651,1,"hill"],[1457,1,"slower"],[speedChange,1,"limit25"],[1338,1,"cross"],
  [speedChange,-1,"limit35"],[2048,1,"limit35"],[2119,-1,"winding"],[4417,-1,"ends"],
] as const;
const welcome=1393,fork=passTurn.z+9;
export const trailBoards=[
  [1306,"RIDGE HIGHWAY","Alder Heights  /  Cedar Pass"],
  [1662,"GLASSHOUSE","Left drive in 50 m"],
  [2280,"CEDAR PASS","Highway 8  /  2.4 km"],
  [4448,"CEDAR PASS","Turnaround ahead"],
  [4557,"FOREST ROAD 8","Steep grades  /  20 km/h"],
  [4530,"CROSS-AXLE RUTS","Crawl straight ahead  /  8 km/h"],
  [4648,"AXLE TWIST","Cross ruts  /  Crawl in low gear"],
  [4788,"THE CHUTE","18% descent  /  Slow now"],
  [5212,"ALDER CREEK","Single lane bridge"],
  [5501,"ROCK GARDEN","Exposed ledges  /  Slow crawl"],
  [5670,"PINE CAMP","Rest area ahead"],
  [6116,"EAGLE LOOKOUT","Summit  /  307 m"],
] as const;

type Builder=ReturnType<typeof model>;

// Trace the outer edge of each board back to successive driver positions.
// A straight line from a single point misses the inside of a winding bend.
function sightlines() {
  function approach(z:number,side:number,outer:number) {
    const end=center(z)+side*(roadWidth(z)+outer);
    const length=z<trailStart ? 60:26;
    const rays=[];
    for(let d=2;d<=length;d+=2) {
      const sample=z+side*d;
      const start=center(sample)+side*(sample<trailStart ? highwayOffset(sample)+.6:1);
      const slope=(start-end)*side/d;
      rays.push({d,slope,scale:Math.hypot(1,slope)});
    }
    return {z,side,end,length,rays};
  }
  const views=[
    ...trailBoards.map(([z])=>approach(z,-1,3.22+2.19)),
    ...warnings.map(([z,side])=>approach(z,side,1.04+.76)),
    approach(heightsSign.z,-1,heightsSign.offset+heightsSign.half-roadWidth(heightsSign.z)),
    approach(welcome,1,3.74+2.75),approach(fork,-1,3.35+2.44),
  ];
  return (offset:number,z:number,side:number,radius:number)=>{
    let limit=offset;
    for(const view of views) {
      const ahead=side*(z-view.z);
      if(side!==view.side || ahead< -radius-.25 || ahead>view.length+radius)continue;
      const outside=(view.end-center(z))*side;
      for(const ray of view.rays)if(ahead<=ray.d+radius) {
        const gap=outside+ray.slope*Math.max(0,ahead)+radius*ray.scale;
        limit=Math.max(limit,gap+.25);
      }
    }
    return limit;
  };
}

export function highwaySigns(city:City) {
  const map=atlas();
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function panel(x:number,y:number,z:number,side:number,w:number,h:number,rect:Region,depth=.057) {
    const m=highwaySlope(z),az=side/Math.hypot(m,1),ax=m*az;
    const [u,v,width,height]=rect,start=positions.length/3;
    for(const t of [0,1])for(const s of [0,1]){
      const offset=(s-.5)*w;
      positions.push(x+az*offset+ax*depth,y+t*h,z-ax*offset+az*depth);
      uv.push((u+s*width)/512,1-(v+(1-t)*height)/512);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  function install(posts:Builder,start:number,end:number) {
    for(const [z,side,kind] of warnings) {
      if(z<start || z>=end)continue;
      const x=center(z)+side*(roadWidth(z)+1.04),y=groundAt(x,z);
      const limit=kind==="limit25" || kind==="limit35";
      const w=limit ? .762:1.508,h=limit ? .953:w;
      const base=y+(kind==="hill" || kind==="cross" ? 2.06:1.57);
      const top=base+h*.77;
      posts.box("#98a5ad",[x,(top+y-.1)/2,z],.081,top-y+.1,.07);
      posts.box("#46535f",[x,y+.14,z],.119,.37,.116);
      city.solids.add(x,z,.13,.13,top);
      panel(x,base,z,side,w,h,signs[kind]);
      if(kind==="hill")panel(x,base-.546,z,side,.762,.477,[264,311,112,70]);
      if(kind==="cross")panel(x,base-.408,z,side,1.372,.337,[4,443,248,61]);
    }
    if(start<=welcome && end>welcome)gateway(posts);
    if(start<=fork && end>fork) {
      const x=center(fork)-roadWidth(fork)-3.35,y=groundAt(x,fork);
      for(const px of [x-1.57,x+1.57]) {
        const base=groundAt(px,fork);
        posts.box("#79898e",[px,(y+base+3.16)/2,fork],.125,y-base+3.32,.12);
        posts.box("#505c61",[px,base+.17,fork],.22,.48,.21);
        city.solids.add(px,fork,.22,.21,y+3.22);
      }
      posts.box("#657377",[x,y+2.48,fork],4.87,1.99,.15);
      city.solids.add(x,fork,4.87,.15,y+3.48,y+1.48);
      panel(x,y+1.48,fork,-1,4.88,2,[344,442,166,68],.087);
    }
  }
  function gateway(posts:Builder) {
    const z=welcome,x=center(z)+roadWidth(z)+3.74,y=groundAt(x,z);
    for(const sign of [-1,1]) {
      const px=x+sign*2.23,base=groundAt(px,z);
      posts.box("#593d2c",[px,y+1.39,z],.235,2.96,.251);
      posts.box("#766c60",[px,base+.24,z],.56,.65,.57);
      posts.box("#b4ab96",[px,base+.597,z],.62,.084,.62);
      posts.box("#213934",[px,y+2.916,z],.32,.107,.32);
      city.solids.add(px,z,.56,.57,y+2.97);
    }
    posts.box("#79533b",[x,y+1.88,z],5.3,1.85,.21);
    posts.box("#203c39",[x,y+2.845,z],5.49,.104,.43);
    posts.box("#c9a371",[x,y+.951,z],5.41,.12,.29);
    city.solids.add(x,z,5.3,.21,y+2.84,y+.9);
    panel(x,y+1.04,z,1,5.04,1.68,[4,4,504,168],.139);
  }
  function marker(x:number,y:number,z:number,side:number) {
    panel(x,y+.89,z,side,.096,.13,[286,453,40,40],.078);
  }
  function finish(group:T.Group) {
    if(!indices.length)return;
    const panels=reflectiveSigns(city,map,positions,uv,indices);
    panels.name="Highway 8 signs and delineators";
    group.add(panels);
    positions.length=uv.length=indices.length=0;
  }
  return {marker,install,finish,clearance:sightlines()};
}
