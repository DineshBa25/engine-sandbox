import * as T from "three";
import {canvasMap,loft} from "../geometry";
import {finish,mint,navy,signal,teal,type V} from "../jet/shape";
import {length,mainDoor,upperDoor} from "./dimensions";

// Station, waterline, vertical radius, half-beam. The radome and the crown
// above the flight deck break at different stations on the double-decker.
const frames=[
  [0,4.74,.02,.02],[.14,4.77,.53,.62],[.48,4.81,.98,1.19],[1.15,4.89,1.39,1.83],
  [1.94,5.07,1.77,2.28],[2.6,5.24,2.05,2.53],[3.48,5.68,2.62,2.78],
  [4.6,6.02,3.16,3.02],[6.1,6.29,3.65,3.26],[7.9,6.46,3.96,3.45],
  [10.2,6.54,4.17,3.56],[12,6.545,4.205,3.57],[54,6.545,4.205,3.57],
  [57,6.65,4.07,3.53],[60,6.94,3.68,3.33],[62,7.27,3.16,3.02],
  [64,7.64,2.61,2.56],[66,8,2.1,2.08],[69,8.28,1.38,1.38],
  [71.6,8.47,.68,.71],[length,8.54,.37,.39]
];
const doors=[[mainDoor.x,19.8,33.7,46.8,58.3],[upperDoor.x,36,54.5]];
const ink="#0b263c";

const windows=doors.map((row,deck)=>{
  const sill=deck ? upperDoor.y:mainDoor.y;
  const points:[number,number][]=[];
  for(let i=0;i<66;i++){
    const x=7.83+i*.81;
    if(x>(deck ? 59.2:57.8) || row.some(a=>Math.abs(a-x)<.91))continue;
    points.push([x,sill+1.08+.002*(x-7)]);
  }
  return points;
});

function markings(side:number){
  return canvasMap(3072,432,c=>{
    c.scale(3072/length,43.2);
    c.translate(0,11);
    c.scale(1,-1);
    const rect=(x:number,y:number,w:number,h:number,r:number,fill:string,stroke="",line=.02)=>{
      c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=fill;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
    };
    const text=(s:string,x:number,y:number,size:number,color:string)=>{
      c.save();c.translate(x,y);c.scale(side,-1);
      c.font="bold "+size+"px sans-serif";c.textAlign="center";c.fillStyle=color;c.fillText(s,0,0);
      c.restore();
    };
    c.fillStyle="#f6fafb";c.fillRect(0,1,length,10);
    for(const [height,col] of [[4.28,mint],[4.09,teal],[3.56,navy]] as const){
      c.fillStyle=col;c.beginPath();c.moveTo(0,2);
      c.bezierCurveTo(9,height+1,19,height,30,height);
      c.bezierCurveTo(58,height-.22,54,height-.5,68,height+9);
      c.lineTo(75,14);c.lineTo(75,0);c.lineTo(0,0);c.fill();
    }
    for(let i=9;i<58;i+=3.28)rect(i,6.55,.014,8.9,0,"#48566726");
    for(const x of [2.1,3.8,5,60.9,64.5,70,72.54])rect(x,6.5,.031,10,0,"#0c1d3960");
    for(let deck=0;deck<2;deck++){
      const sill=deck ? upperDoor.y:mainDoor.y;
      const row=doors[deck];
      for(const [i,[x,y]] of windows[deck].entries()){
        rect(x,y,.40,.53,.18,"#9caeb9","#fff",.043);
        rect(x,y,.328,.458,.158,i%19===0 ? "#697e8a":ink);
        rect(x,y+.105,.263,.17,.08,"#466078");
      }
      for(const x of row){
        const y=sill+.002*(x-7);
        rect(x,y+1.02,1.24,2.07,.19,"#ffffff2b","#667782",.036);
        rect(x,y+1.02,1.14,1.97,.16,"#fafbfa","#becdd5");
        rect(x,y+1.28,.232,.286,.097,ink,"#bfc9d2",.06);
        rect(x+.27,y+.94,.32,.115,.055,"#8d9eaa");
        rect(x+.28,y+.95,.241,.044,.02,"#e4e9ee");
        rect(x,y+1.73,.23,.064,0,signal);
        rect(x,y+.48,.56,.15,.02,"#d5dee5");
        for(const h of [.4,1.61])rect(x-.63,y+h,.17,.07,0,"#70869a");
      }
    }
    if(side<0)for(const x of [15.1,49.1]){
      rect(x,3.83,3.5,1.94,.18,"#ffffff09","#768695",.04);
      rect(x+1.04,3.5,.52,.25,.04,"#96a6aa");
    }
    const pane=(points:number[][])=>{
      c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();c.lineJoin="round";c.strokeStyle="#536679";c.lineWidth=.085;c.stroke();
      c.fillStyle=ink;c.fill();
    };
    pane([[2.32,6.73],[2.95,7.71],[3.73,7.61],[3.43,6.69]]);
    pane([[3.54,6.69],[3.85,7.61],[4.67,7.56],[4.68,6.74]]);
    pane([[4.81,6.76],[4.79,7.54],[5.29,7.42],[5.44,7.06]]);
    for(const x of [3.58,3.81,4.16])rect(x,5.45,.14,.09,.01,"#3d5766");
    text("A L D E R   A I R",12.32,7.095,1.00,navy);
    text("A380",5.02,6.01,.281,ink);
    text("N380PA",55.1,5.13,.49,ink);
    text("G A N N E T   B A Y",12.44,4.90,.29,teal);
    for(const [x,w] of [[16.52,.24],[16.83,.16]])rect(x,7.45,w,.59,.041,signal);
  });
}

export function fuselage(parent:T.Group){
  const emissiveMap=canvasMap(2048,256,c=>{
    c.fillStyle="#000";c.fillRect(0,0,2048,256);
    c.scale(2048/length,25.6);
    for(const [i,[x,y]] of windows.flat().entries()){
      if(i%11===3 || i%19===1)continue;
      c.fillStyle=i%3===1 ? "#ffdfaf":"#fff3df";
      c.beginPath();c.roundRect(x-.147,11-y-.205,.294,.41,.116);c.fill();
    }
  });
  const skins:T.MeshStandardMaterial[]=[];
  for(const side of [-1,1]){
    const rows=frames.map(([x,y,h,r])=>Array.from({length:39},(_,j):V=>{
      const a=j*Math.PI/38;
      return [x,y+h*Math.cos(a),side*r*Math.sin(a)];
    }));
    const g=loft(rows,([x,y])=>[x/length,(y-1)/10],side<0);
    const m=new T.MeshStandardMaterial({map:markings(side),emissiveMap,emissive:0xfff4e5,emissiveIntensity:0,roughness:.35,metalness:.08});
    skins.push(m);
    finish(parent,g,m,"Double deck · "+(side>0 ? "Port":"Starboard"));
  }
  return (intensity:number)=>{for(const m of skins)m.emissiveIntensity=intensity;};
}
