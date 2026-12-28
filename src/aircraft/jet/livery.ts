import {canvasMap} from "../geometry";
import {aftDoor,arcs,cabinRows,forwardDoor,mint,navy,nose,paint,tail,teal,windowArc} from "./shape";
import {cutWindow} from "../glazing";

function badge(c:CanvasRenderingContext2D,x:number,y:number,size:number){
  c.save();c.translate(x,y);c.scale(size,size);
  for(let j=0;j<3;j++){
    c.fillStyle=[mint,"#ffffff","#ff7952"][j];
    c.beginPath();c.moveTo(-.59+j*.237,.34);
    c.lineTo(.28+j*.186,-.43+j*.182);
    c.lineTo(.096+j*.169,.326);
    c.lineTo(-.049+j*.129,.326);
    c.lineTo(.032+j*.167,-.024+j*.129);
    c.closePath();c.fill();
  }
  c.restore();
}

export function tailArt(){
  return canvasMap(1024,1024,c=>{
    c.scale(128,128);
    c.fillStyle=navy;c.fillRect(0,0,8,8);
    for(let i=0;i<3;i++){
      c.fillStyle=[teal,mint,"#ebfaf3"][i];c.beginPath();
      c.moveTo(0,3.39+i*.42);c.quadraticCurveTo(2,6.48+i*.4,8,1.9+i*.37);
      c.lineTo(8,8);c.lineTo(0,8);c.closePath();c.fill();
    }
    badge(c,4.93,2.937,3.27);
    c.fillStyle="#143956";c.fillRect(0,0,8,.089);
    c.fillStyle="#f7704c";c.fillRect(0,.089,8,.099);
    c.strokeStyle="#0518227c";c.lineWidth=.021;
    c.beginPath();c.moveTo(6.09,0);c.lineTo(5.373,7.16);c.stroke();
    for(let i=0;i<8;i++)c.fillRect(6.01-.079*i,.62+i*.784,.125,.045);
  });
}

function pane(c:CanvasRenderingContext2D,points:readonly (readonly [number,number])[]){
  const path=new Path2D();
  points.forEach(([x,y],i)=>i ? path.lineTo(x,y):path.moveTo(x,y));path.closePath();
  c.lineJoin="round";c.strokeStyle="#8494a1";c.lineWidth=.085;c.stroke(path);
  cutWindow(c,path);
}
// Longitudinal station and arc distance down from the crown of the fuselage.
export const flightDeckWindows=[
  [[-16.676,.031],[-15.801,.036],[-15.715,.584],[-15.57,.973],[-15.46,1.175],[-15.262,1.426],[-15.994,1.315],[-16.411,.784]],
  // Follow the cockpit sill at 3.8–3.9 m as the nose flares into the cabin.
  [[-15.92,1.371],[-15.181,1.481],[-14.527,1.69],[-14.527,2.645],
   [-15.30,2.435],[-15.54,2.295],[-15.86,1.987]],
  [[-14.435,1.721],[-13.737,1.831],[-13.737,2.70],[-14.435,2.677]],
] as const;

export function skinMap(side:number,inside=false,lite=false){
  return canvasMap(lite ? 2048:4096,lite ? 384:768,c=>{
    c.scale((lite ? 2048:4096)/(tail-nose),(lite ? 384:768)/arcs);
    c.translate(-nose,0);
    c.fillStyle=inside ? "#d4d1c8":paint;c.fillRect(nose,0,tail-nose,arcs);
    function label(text:string,x:number,t:number,size:number,colour:string,w:number){
      c.save();c.translate(x,t);c.scale(side,1);c.fillStyle=colour;
      c.textAlign="center";c.font="bold "+size+"px Arial, sans-serif";
      c.fillText(text,0,0,w);c.restore();
    }
    if(!inside){
      for(const [i,colour] of [mint,teal,navy].entries()){
        c.fillStyle=colour;
        c.beginPath();c.moveTo(nose-1,4.55+.086*i);
        c.bezierCurveTo(-8,3.74+.135*i,5,5.23+.126*i,11,3.46+.13*i);
        c.bezierCurveTo(15,2.48+.11*i,14,-.24+.53*i,21,-.49+.38*i);
        c.lineTo(21,6.3);c.lineTo(-20,6.3);c.fill();
      }
      for(let i=0;i<46;i++){
        const x=-15.612+.729*i;
        c.fillStyle="#1a2f450d";c.fillRect(x,0,.01,arcs);
      }
      c.fillStyle="#4b5b715e";c.fillRect(-17.245,0,.022,arcs);
      c.fillStyle="#77818a";c.fillRect(-17.159,2.327,.238,.027);
      c.strokeStyle="#a7b1be";c.lineWidth=.018;
      for(const x of [-9.56,7.33,11.582]){
        const path=new Path2D();path.roundRect(x,3.673,1.35,1.531,.117);c.stroke(path);
        c.fillStyle="#233e54";c.fillRect(x+.18,4.118,.182,.058);
      }
      label("A L D E R",-8.224,1.964,1.082,navy,6.739);
      label("A I R",-3.685,1.938,.513,teal,1.682);
      label("N738PA",11.827,3.126,.361,navy,1.874);
      label("737 - 800",-14.909,3.089,.197,navy,1.457);
      label("PORT ALDER",8.686,2.989,.156,teal,2.146);
      badge(c,-11.972,1.516,.937);
    }
    for(const x of [forwardDoor,-.085,.724,aftDoor]){
      const exit=Math.abs(x)<1;
      const a=exit ? .657:.875,h=exit ? 1.282:2.065;
      const p=new Path2D();
      p.roundRect(x-a/2,exit ? 1.857:1.617,a,h,.139);
      c.fillStyle=inside ? "#d3cdbc":paint;c.fill(p);
      c.strokeStyle="#536275";c.lineWidth=.027;c.stroke(p);
      label("EXIT",x,exit ? 1.78:x===forwardDoor ? 1.428:1.535,.106,"#c23a2a",.29);
      c.fillStyle="#6f8396";c.fillRect(x-.151,2.88,.302,.05);
      c.fillStyle="#ce463e";c.fillRect(x-.154,2.806,.151,.035);
      if(!exit){
        for(let i=0;i<2;i++)c.fillRect(x-.418,1.942+i*.92,.084,.118);
        const w=new Path2D();w.roundRect(x-.102,2.296,.204,.254,.075);cutWindow(c,w);
      }
    }
    for(const x of cabinRows){
      const win=new Path2D();
      win.roundRect(x-.167,windowArc-.247,.334,.494,.156);
      if(inside){
        c.strokeStyle="#aaa796";c.lineWidth=.107;c.stroke(win);
        c.strokeStyle="#fff6e0";c.lineWidth=.066;c.stroke(win);
      }
      cutWindow(c,win);
    }
    for(const window of flightDeckWindows)pane(c,window);
  });
}
