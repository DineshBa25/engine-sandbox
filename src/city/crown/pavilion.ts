import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {model} from "../harbor/model";
import type {City} from "../scenery";
import {canopy,crown,entryFloor,forecourt} from "./visit";

const {x,z,length,width,top}=canopy;
const bronze="#b28146",stone="#dfcfb4",steel="#294048",trim="#133239",bulb="#ffdfa1";
const entrance=z+width/2,rear=z-width/2,post=4.19;
const trimY=top-.186,lintel=3.12,poster=rear+.396;

// Both faces of the marquee and the art on the lift surround share one
// sheet. The two prints show landmarks visible through the deck scopes.
function artwork(city:City){
  const w=1280,h=768;
  const map=canvasMap(w,h,c=>{
    c.textAlign="center";
    function label(text:string,u:number,v:number,size:number,width:number,col="#fdf1d7",font="sans-serif"){
      c.fillStyle=col;
      c.font="bold "+size+"px "+font;
      c.fillText(text,u,v,width);
    }
    c.fillStyle="#0b303a";c.fillRect(0,0,w,h);
    for(let i=0;i<2;i++){
      const y=i*140;
      c.fillStyle="#c79f60";
      c.fillRect(5,y+6,w-10,4);c.fillRect(5,y+130,w-10,4);
      for(let j=-1;j<=1;j++){
        c.lineWidth=6;c.strokeStyle=j ? "#fa8752":"#ffdb82";
        c.beginPath();c.arc(107+j*29,y+70,36,0,Math.PI*2);c.stroke();
      }
      label(i ? "WEST PLAZA":"CROWN CENTER",604,y+100,87,804);
      c.fillStyle="#c79f60";c.fillRect(1032,y+22,4,96);
      label(i ? "TAXI":"SKY DECK",1154,y+65,33,191,"#ffd082");
      label(i ? "CROWN AVE":crown.level+" m",1154,y+107,39,197);
    }
    for(let i=0;i<2;i++){
      c.save();
      c.translate(i*344,292);
      c.beginPath();c.rect(0,0,334,466);c.clip();
      const sky=c.createLinearGradient(0,0,0,368);
      sky.addColorStop(0,i ? "#18305d":"#27768c");
      sky.addColorStop(.66,i ? "#d46872":"#f3b669");
      sky.addColorStop(1,"#ffce78");
      c.fillStyle=sky;c.fillRect(0,0,334,466);
      c.fillStyle=i ? "#f9a46f":"#ffe89a";
      c.beginPath();c.arc(i ? 76:242,i ? 156:139,63,0,Math.PI*2);c.fill();
      for(let j=0;j<2;j++){
        c.fillStyle=j ? "#254a60":"#5e7180";
        c.beginPath();c.moveTo(-2,367);
        for(let k=-1;k<=9;k++)c.lineTo(k*45,223+47*j+42*Math.sin(k*2.33+j*2.7+i));
        c.lineTo(352,367);c.fill();
      }
      c.fillStyle="#196678";c.fillRect(0,309,334,157);
      for(let k=0;k<44;k++){
        c.fillStyle=k%3 ? "#2c8990":"#eeab69";c.fillRect(171+183*Math.sin(k*2.15),314+2*k,19+k%7*5,2);
      }
      if(!i){
        c.fillStyle="#a03629";c.strokeStyle="#a03629";
        for(const u of [67,264]){
          c.fillRect(u,134,13,195);
          c.fillRect(u-6,320,25,12);
        }
        c.lineWidth=5;
        c.beginPath();c.moveTo(-8,246);c.lineTo(72,143);
        c.quadraticCurveTo(177,358,271,143);c.lineTo(342,240);c.stroke();
        for(let j=1;j<14;j++){
          const p=j/14,y=144+425*p*(1-p);
          c.fillRect(73+197*p,y,2.4,273-y);
        }
        c.fillRect(0,268,334,13);
      }else{
        for(let k=0;k<14;k++){
          const height=33+32*(1+Math.sin(k*4.22));
          c.fillStyle="#102c42";c.fillRect(k*25,311-height,26,height);
          c.fillStyle="#fda369";
          for(let m=0;m<height/12-1;m++)c.fillRect(k*25+8,316-height+m*12,6,4);
        }
        c.strokeStyle="#ffdf99";c.lineWidth=6;
        c.beginPath();c.moveTo(116,328);c.lineTo(196,194);c.lineTo(258,328);c.stroke();
        c.beginPath();c.arc(196,194,113,0,Math.PI*2);c.stroke();
        for(let k=0;k<18;k++){
          const a=k*Math.PI/9,u=196+Math.cos(a)*113,v=194+Math.sin(a)*113;
          c.lineWidth=1.8;c.beginPath();c.moveTo(196,194);c.lineTo(u,v);c.stroke();
          c.fillStyle="#fa7a51";c.fillRect(u-8,v-5,16,13);
        }
      }
      c.fillStyle="#123342";c.fillRect(0,392,334,74);
      label(i ? "ALDER EYE":"RED BRIDGE",167,441,38,308);
      c.restore();
    }
    label("SKY DECK",983,401,96,544);
    label("EXPRESS   /   "+crown.level+" m",983,457,39,547,"#ffd49b","monospace");
    label("G",800,656,128,108);
    label("PLAZA",986,643,53,223,"#f5d19a");
    c.fillStyle="#bafbb8";c.beginPath();
    c.moveTo(1127,655);c.lineTo(1187,566);c.lineTo(1247,655);c.fill();
  });
  const points:number[]=[],uv:number[]=[],index:number[]=[];
  function panel(u:number,y:number,v:number,l:number,d:number,left:number,t:number,sx:number,sy:number,reverse=false){
    const base=points.length/3;
    for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
      points.push(u+(a-.5)*l*(reverse ? -1:1),y+(b-.5)*d,v);
      uv.push((left+sx*a)/w,1-(t+(1-b)*sy)/h);
    }
    index.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  panel(x,4.35,entrance+.055,8.96,.98,0,0,w,140);
  panel(x,4.35,entrance-.21,8.96,.98,0,140,w,140,true);
  for(const d of [-1,1])panel(x+d*3.21,1.903,poster,1.84,2.58,d>0 ? 344:0,292,334,466);
  panel(x,3.154,rear+.31,2.96,.79,705,332,555,151);
  panel(x+1.197,1.824,rear+.342,.57,.181,728,539,526,164);
  const g=new T.BufferGeometry().setIndex(index);
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const signs=new T.Mesh(g,new T.MeshBasicMaterial({map}));
  signs.name="Crown Center / plaza and lookout signs";
  city.world.add(signs);
}

export function pavilion(city:City){
  const {box,part,solids,shade}=city;
  // The back edge stops just short of the moving glass car. Side
  // entrances between the piers remain open to both fountain walks.
  box(steel,x,top-.122,z,length,.244,width);
  box(trim,x,4.35,entrance-.077,9.18,1.066,.235);
  solids.add(x,z,length,width,top,top-.36);
  solids.add(x,entrance-.077,9.18,.235,4.883,3.81);
  shade.building(x,z,length,width,top);
  for(let i=-18;i<=18;i++)box(i%3 ? "#a96335":"#90522c",x+.249*i,top-.284,z,.218,.08,width-.18,true);
  for(const s of [-1,1]){
    box(bronze,x+s*(length/2-.009),trimY,z,.049,.124,width);
    box(bronze,x,trimY,z+s*(width/2-.01),length,.125,.043);
    for(const d of [-1,1]){
      const u=x+s*post,v=d>0 ? forecourt.z:rear+.382;
      box(steel,u,1.873,v,.419,3.514,.552);
      box(stone,u,.298,v,.515,.34,.62);
      box(bronze,u,.496,v,.529,.057,.637,true);
      for(const f of [-1,1]){
        box(bronze,u,1.995,v+f*.282,.206,2.834,.04,true);
        part("light",bulb,u,2.084,v+f*.308,.062,2.582,.022,true);
      }
      solids.add(u,v,.53,.642,3.66);
      part("light",bulb,x+s*1.77,top-.331,z+d*2.39,.123,.028,4.69,true);
      shade.pool(x+s*1.81,z+d*2.39,5.29,false,.89);
    }

    const mid=x+s*3.21;
    box(steel,mid,1.846,rear+.199,2.09,3.48,.24);
    box(bronze,mid,1.903,poster-.057,1.96,2.697,.096);
    box(stone,mid,.328,poster-.051,2.06,.375,.201,true);
    solids.add(mid,rear+.263,2.09,.484,3.59);
    const jamb=x+s*1.929;
    box(stone,jamb,1.845,rear+.158,.44,3.47,.276);
    box(trim,jamb,1.868,rear+.302,.319,3.24,.057,true);
    part("light",bulb,jamb,1.862,rear+.343,.044,3.01,.032,true);
    solids.add(jamb,rear+.186,.444,.372,3.59);
    box(bronze,x+s*1.57,1.444,rear+.142,.073,2.66,.266);
    // The fluted stone faces stop at the door reveal, keeping the
    // entire 1.52 m sliding opening free.
    box(trim,x+s*1.197,1.438,rear+.135,.689,2.649,.25);
    solids.add(x+s*1.229,rear+.14,.759,.287,2.82);
    for(let i=0;i<6;i++)box(steel,x+s*(.901+i*.112),1.405,rear+.28,.058,2.49,.044,true);
  }
  box(steel,x,lintel,rear+.149,3.47,.907,.285);
  solids.add(x,rear+.15,3.46,.29,3.58,2.67);
  box(trim,x+1.197,1.543,rear+.315,.59,.84,.041,true);
  box(bronze,x+1.197,1.327,rear+.348,.121,.121,.026,true);
  part("light","#f4d47c",x+1.197,1.327,rear+.367,.088,.088,.018,true);
  box("#3a4846",x,entryFloor+.006,rear+1.266,3.33,.015,1.61,true);
  for(let i=-14;i<=14;i++)box("#697572",x+i*.105,entryFloor+.015,rear+1.266,.043,.005,1.51,true);
  artwork(city);
}

// The floor, doors and handles all move as one with the car.
export function cabFittings(cabin:ReturnType<typeof model>){
  cabin.box(steel,[0,2.346,1.217],1.051,.298,.134);
  cabin.box(bronze,[0,2.193,1.221],1.058,.024,.151);
  for(const s of [-1,1]){
    cabin.box(bronze,[s*1.38,.871,0],.058,.045,2.51);
    cabin.box(steel,[s*1.087,.008,0],.024,.012,2.54);
    cabin.box(steel,[0,.008,s*1.21],2.146,.012,.024);
    for(let i=-1;i<=1;i++)cabin.box(bronze,[s*1.466,.911,i*1.1],.08,.125,.046);
    for(const end of [-1,1]){
      cabin.box(bronze,[s*1.32,1.341,end*1.307],.054,2.64,.031);
      cabin.box(steel,[s*.963,1.378,end*1.301],.31,2.61,.057);
    }
  }
}

// One static strip of glyphs. Only the UVs of the five slots change
// during travel, and only as the car reaches a new metre.
export function cabIndicator(group:T.Group){
  const glyphs="0123456789↑↓m ";
  const map=canvasMap(64*glyphs.length,96,c=>{
    c.fillStyle="#102531";c.fillRect(0,0,64*glyphs.length,96);
    c.textAlign="center";
    c.font="bold 76px monospace";
    for(let i=0;i<glyphs.length;i++){
      c.fillStyle=i===10 || i===11 ? "#96f6bf":"#ffcd72";
      c.fillText(glyphs[i],32+64*i,73,59);
    }
  });
  const g=new T.PlaneGeometry(.783,.234,5,1).rotateY(Math.PI);
  // Independent texture coordinates on each side of each digit.
  const face=new T.Mesh(g.toNonIndexed(),new T.MeshBasicMaterial({map}));
  face.name="Express / height";
  face.position.set(0,2.344,1.146);
  group.add(face);
  const uv=face.geometry.attributes.uv;
  const left=Array.from(uv.array).filter((_,i)=>i%2===0)
    .map((u,i)=>Math.round(u*5)-Math.floor(i/6));
  let previous="";
  return (height:number,down:boolean)=>{
    const m=Math.round(height);
    const arrow=m===0 ? "↑":m===crown.level ? "↓":down ? "↓":"↑";
    const text=arrow+String(m).padStart(3)+"m";
    if(text===previous)return;
    previous=text;
    for(let i=0;i<uv.count;i++)
      uv.setX(i,(glyphs.indexOf(text[Math.floor(i/6)])+.03+.94*left[i])/glyphs.length);
    uv.needsUpdate=true;
  };
}
