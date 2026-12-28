import {atBay} from "../gannet";
import {feet,strip} from "../flight";
import {crossFuel,cruiseHeight} from "./crossing";
import {activeRoute,routeLock,routeOptions,type Computer,type Route} from "./dispatch";
import type {Jet} from "./flight";
import {baseTurn,circuitHeight,harborTurn,turnRadius} from "./guidance";
import {crossings,routePosition} from "./progress";
import {missedLeg} from "./missed";
import {direction} from "./navigation";

const labels={circuit:"CIRCUIT",outbound:"GANNET",home:"ALDER"};
const white="#eef5ff",cyan="#96d9f2",magenta="#fb99f4",green="#88f3b8",amber="#ffc670";
function legs(route:Route){
  if(route!=="circuit")return crossings[route].fixes;
  return [
    {name:"HARBOR",x:harborTurn,z:0},{name:"CITY",x:harborTurn,z:-turnRadius*2},
    {name:"BASE",x:baseTurn,z:-turnRadius*2},{name:"FINAL",x:baseTurn,z:0},
    {name:"RW36",x:strip.start,z:0}
  ];
}

// The six line keys are 18 mm apart. At the LCD scale of 256 px per
// 150 mm the first line falls 50 px below the upper edge of the screen.
export function drawRoute(c:CanvasRenderingContext2D,s:Jet,computer:Computer){
  const route=computer.draft??activeRoute(s);
  const missed=computer.draft ? undefined:missedLeg(s);
  const home=route==="home",local=route==="circuit" || !!missed;
  const phase=computer.armed ? "MOD":computer.draft ? "SEL":"ACT";
  function text(label:string,x:number,y:number,color=white,size=17){
    c.fillStyle=color;c.textAlign=x===128 ? "center":x>128 ? "right":"left";
    c.font="bold "+size+"px monospace";c.fillText(label,x,y);
  }
  function row(i:number,left:string,right:string,color=white){
    text(left,6,55+i*31,color);text(right,250,55+i*31,color);
  }
  function field(i:number,left:string,right:string){
    text(left,8,39+i*31,cyan,12);text(right,248,39+i*31,cyan,12);
  }
  c.save();c.translate(256*computer.seat,0);
  c.fillStyle="#060e15";c.fillRect(0,0,256,224);
  text(phase+" "+computer.page,128,19,white,18);
  if(computer.page==="LEGS"){
    field(0,"FIX","BRG / DIRECT NM");
    const position=missed??(!computer.draft ? routePosition(s):undefined);
    const points=missed?.fixes??legs(route);
    points.forEach(({name,x,z},i)=>{
      const dx=s.x-x,dz=s.z-z,nm=Math.hypot(dx,dz)/1852;
      const bearing=nm<.001 ? "---":direction(Math.atan2(dz,dx));
      const color=i===(position?.index??4) ? magenta:position && i<position.index ? "#899baa":name==="T/D" ? green:white;
      row(i,name,bearing+"°  "+nm.toFixed(1),color);
    });
    row(5,"<RTE","PROG>",cyan);
  }else{
    field(0,"ORIGIN","DEST");
    row(0,home || (missed && s.gannet) ? "GANNET BAY":"PORT ALDER",route==="outbound" ? "GANNET BAY":"PORT ALDER");
    field(1,"RUNWAY","ARRIVAL");
    row(1,missed && s.gannet ? "09L":home ? "27R":"36",route==="outbound" ? "09L":"36");
    field(2,"CO ROUTE","CRZ ALT");
    row(2,missed ? "GO-AROUND":labels[route],Math.round((local ? circuitHeight:cruiseHeight)*feet/100)*100+" FT",magenta);
    const lock=routeLock(s),options=routeOptions(s);
    if(!lock){
      row(3,options.local ? "<CIRCUIT":"",options.crossing ? (atBay(s) ? "ALDER>":"GANNET>"):"",cyan);
      if(!options.crossing)text("MIN "+crossFuel+" KG",250,148,amber,15);
    }else row(3,"","VIEW ONLY",amber);
    c.fillStyle="#587387";c.fillRect(8,162,240,1);
    row(4,"FUEL",Math.round(s.fuel)+" KG");
    if(computer.draft){
      row(5,"<ERASE","",cyan);
      text(computer.armed ? "PRESS EXEC":"ACTIVATE>",250,210,computer.armed ? white:cyan);
    }else row(5,"<LEGS","PROG>",cyan);
  }
  c.restore();
}
