import {canvasMap} from "../../../aircraft/geometry";
import type {Piece} from "./plan";
import {moonPhase} from "./complications";

const tau=2*Math.PI,cream="#ffefd4",navy="#111e2a",vermilion="#f35331";

// Artwork for the enamel only. The machined cases, hands and straps are 3D.
export function dial(piece:Piece){
  return canvasMap(768,768,c=>{
    const race=piece.type==="race",sea=piece.type==="diver";
    const color=race ? navy:cream;
    c.save();
    c.translate(384,384);
    function disc(x:number,y:number,r:number,fill:string){
      c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
    }
    function text(label:string,x:number,y:number,px:number,fill=color){
      c.font="bold "+px+"px "+(piece.type==="moon" ? "serif":"sans-serif");
      c.fillStyle=fill;c.fillText(label,x,y);
    }
    c.textAlign="center";
    disc(0,0,384,piece.dial);
    for(let i=0;i<420;i++){
      c.rotate(tau/420);c.fillStyle=i%2 ? "#ffffff0e":"#0000000b";c.fillRect(-1,0,2,380);
    }
    disc(0,0,383,sea ? "#102836":race ? "#192029":"#b07a50");
    disc(0,0,sea || race ? 326:366,piece.dial);
    disc(0,0,291,"#00000012");
    for(let i=0;i<60;i++){
      c.save();c.rotate(i*tau/60);
      const big=i%5===0;
      c.fillStyle=color;
      const r=race || sea ? 318:357;
      c.fillRect(big ? -4:-2,-r,big ? 8:4,big ? 22:14);
      if(sea && !big && i<15){
        c.fillStyle="#f59a40";c.fillRect(-2,-375,4,21);
      }
      if(big){
        if(sea){
          if(!i) {
            c.fillStyle="#e5f7d2";c.beginPath();c.moveTo(-18,-372);c.lineTo(18,-372);c.lineTo(0,-336);c.fill();
          } else if(i%10===0)text(String(i),0,-340,34);
          else {c.fillStyle=cream;c.fillRect(-5,-371,10,22);}
          if(i%15) {
            disc(0,-265,22,piece.metal);disc(0,-265,16,"#dcffd8");
          } else {
            c.fillStyle=piece.metal;c.fillRect(-19,-295,38,64);
            c.fillStyle="#dcffd8";c.fillRect(-13,-290,26,54);
          }
        }else if(race) {
          const mark=[60,500,350,240,180,144,120,102,90,80,72,66][i/5];
          text(String(mark),0,-339,27,i<15 ? "#ff9e6a":cream);
          c.fillStyle=navy;c.fillRect(-8,-294,16,48);
          c.fillStyle=vermilion;c.fillRect(-5,-288,10,28);
        }else {
          const romans=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
          text(romans[i/5],0,-261,52,"#f6d09a");
        }
      }
      c.restore();
    }
    text("A L D E R",0,-148,42);
    text(piece.title.toUpperCase(),0,-107,23,sea ? "#7bf5f5":race ? "#b13323":piece.metal);
    if(sea){
      text("AUTOMATIC",0,118,22);
      text("200 M",0,152,29,"#ffba68");
      for(let j=0;j<3;j++){
        c.beginPath();
        for(let x=-70;x<=70;x++)c.lineTo(x,178+10*j+5*Math.sin(x*.14));
        c.lineWidth=3;c.strokeStyle="#72c5ce";c.stroke();
      }
    }else if(race){
      for(const [x,y,r] of [[-148,0,81],[148,0,81],[0,147,74]]){
        c.save();c.translate(x,y);
        disc(0,0,r,"#a57b55");disc(0,0,r-5,navy);
        for(let j=0;j<30;j++){
          c.fillStyle=cream;c.fillRect(-1.5,5-r,3,j%5 ? 6:14);c.rotate(tau/30);
        }
        text(x<0 ? "30":x>0 ? "12":"60",0,39,21,cream);
        c.restore();
      }
    }else {
      disc(0,131,94,piece.metal);disc(0,131,89,"#0a1730");
      for(let j=0;j<41;j++){
        const a=j*2.407,r=Math.sqrt((j+1)/41)*78;
        disc(r*Math.cos(a),131+r*Math.sin(a),j%3 ? 2:4,cream);
      }
    }
    c.restore();
  });
}

export function moon(c:CanvasRenderingContext2D,now:number){
  const {lit,waxing}=moonPhase(now);
  c.save();
  c.translate(384,515);
  c.beginPath();c.arc(0,0,61,0,tau);c.fillStyle="#1f2d4c";c.fill();
  c.scale(waxing ? 1:-1,1);
  // The lit face lies between the limb and an elliptical terminator.
  c.beginPath();
  c.arc(0,0,60,-Math.PI/2,Math.PI/2);
  for(let i=0;i<=40;i++){
    const a=Math.PI*(.5-i/40);
    c.lineTo((1-2*lit)*60*Math.cos(a),60*Math.sin(a));
  }
  c.fillStyle="#ffe0a7";c.fill();
  c.restore();
}
