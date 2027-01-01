import {buildCanvasMap} from "../../aircraft/geometry";
import {seeded} from "../plan";

type Brush=CanvasRenderingContext2D;
const tau=2*Math.PI;

// The plants share one mipmapped sheet. Keep a clear gutter inside every
// cutout so that pale petals don't pick up brown flecks from the mulch.
export function* marinaPlants(){
  const r=seeded(72261);
  const sheet=yield* buildCanvasMap(1024,512,function*(c){
    function oval(colour:string,x:number,y:number,w:number,h:number,angle=0){
      c.fillStyle=colour;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill();
    }
    function flower(x:number,y:number,radius:number,n:number,petal:string,centre:string){
      c.save();c.translate(x,y);c.rotate(.63*r()-.315);c.scale(1,.54+.5*r());
      for(let k=0;k<n;k++){
        c.rotate(tau/n);
        oval(petal,0,-radius*.53,radius*1.49/n,radius*.56);
        if(n===6)oval("#daccff",0,-radius*.35,.68,radius*.37);
      }
      oval(centre,0,0,radius*.293,radius*.293);
      oval("#fff7b8",-1,-1,radius*.13,radius*.116);
      c.restore();
    }
    function blade(x:number,y:number,dx:number,dy:number,w:number,colour:string){
      c.fillStyle=colour;c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x,y+dy*.86,x+dx,y+dy);
      c.quadraticCurveTo(x+w*1.34,y+dy*.72,x+w,y);c.fill();
    }
    for(let tile=0;tile<8;tile++){
      c.save();c.translate((tile%4)*256,tile<4 ? 0:256);
      c.beginPath();c.rect(5,5,246,246);c.clip();
      if(tile<2){
        // Six-pointed camas flowers open from the bottom of the stalk.
        for(let j=0;j<4;j++){
          const a=57+j*46+r()*17,x=118+(a-128)*.48,y=21+r()*64;
          c.lineWidth=3;c.strokeStyle="#618248";c.beginPath();c.moveTo(x,249);c.lineTo(a,y);c.stroke();
          for(let i=0;i<11;i++){
            const d=i%2 ? 1:-1;
            const u=a+(x-a)*(i*8)/(249-y)+d*(i+5)*.96,v=y+i*8;
            if(i<3)oval("#8b90cd",u,v,i+2,i+5,.61*d);
            else flower(u,v,8+i*.52,6,tile ? i%3 ? "#ad9bff":"#7856e1":i%3 ? "#6950db":"#6c86fc","#ffd66a");
          }
        }
        for(let i=0;i<49;i++)
          blade(128+r()*99-50,253,r()*134-67,-48-r()*87,3+r()*7,["#375f45","#659c68","#99b963","#48845f"][i%4]);
      }else if(tile===2 || tile===3){
        // Rocky yellow heads over silver foliage and a low, spreading
        // strawberry rosette with dark leaflets and five white petals.
        for(let i=0;i<36;i++){
          const x=27+r()*202,y=(tile===2 ? 92:41)+r()*119;
          const tint=tile===2 ? ["#6d9457","#87a268","#acb97d"]:["#2a6e44","#438748","#699f44"];
          for(const d of [-1,0,1]){
            const a=.91*d;
            const u=x+d*13,v=y+6*Math.abs(d);
            oval(tint[Math.floor(3*r())],u,v,7+(tile===3 ? 9:0),13+r()*11,a);
            oval("#d7e8907a",u,v,1,13,a);
          }
        }
        for(let i=0;i<15;i++){
          const x=28+r()*199,y=29+r()*(tile===2 ? 122:169);
          if(tile===2){
            c.strokeStyle="#709752";c.lineWidth=2.5;c.beginPath();
            c.moveTo(x+(127-x)*.33,210);c.quadraticCurveTo(x,y+47,x,y);c.stroke();
            flower(x,y,11+r()*9,13,i%3 ? "#ffbf16":"#ffde4b","#c3600e");
          }else flower(x,y,13+r()*6,5,"#fffde7","#f6ad15");
        }
      }else if(tile===4){
        for(let i=0;i<117;i++){
          const x=128+r()*101-50,d=r()*162-81,y=-44-r()*157;
          blade(x,252,d,y,1+3*r(),["#628441","#9ca844","#bebc62","#779e4b"][i%4]);
          if(i%5===3)oval("#f2ce85",x+d,252+y,2+r(),13+r()*11,d*.009);
        }
      }else if(tile<7){
        vine(c,r,tile===6);
      }else{
        c.fillStyle="#624330";c.fillRect(0,0,256,256);
        for(let i=0;i<1830;i++)oval(["#36251f","#785039","#976951","#503523"][i%4],
          r()*256,r()*256,r()*6+.66,r()*1.48+.52,r()*Math.PI);
        // Opaque grain for the edges of the fieldstones.
        c.fillStyle="#ecded1";c.fillRect(80,80,96,96);
        for(let i=0;i<530;i++)
          oval(i%2 ? "#95897d66":"#ffffee9d",r()*94+81,r()*94+81,1.1+r(),r()+.65,0);
      }
      c.restore();
      yield;
    }
  });
  // The sprays intersect at right angles. A grazing view of one card
  // always has the other facing the lens. Keep trilinear mip filtering.
  sheet.anisotropy=1;
  return sheet;
}

// Climbing sprays above the rafters and hanging clusters on the outer edge.
function vine(c:Brush,r:()=>number,flowering:boolean){
  for(let j=0;j<16;j++){
    const x=21+r()*211,y=23+r()*134;
    c.strokeStyle="#515a27";c.lineWidth=3;c.beginPath();c.moveTo(128,236);
    c.quadraticCurveTo(108,y+51,x,y);c.stroke();
    for(let i=0;i<9;i++){
      const s=i%2 ? -1:1;
      c.save();c.translate(x+(128-x)*i*.061,y+i*10);c.rotate(.83*s);
      c.fillStyle=["#3f6d37","#85a93f","#569041","#3d7c46"][Math.floor(4*r())];
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-21,-7,0,-28);
      c.quadraticCurveTo(20,-5,0,0);c.fill();c.fillStyle="#bfd36983";c.fillRect(-.8,-20,1.6,20);c.restore();
    }
    if(flowering && j%2)for(let i=0;i<22;i++){
      c.fillStyle=["#a64d72","#f591aa","#ed6682","#ffd8d4"][i%4];
      c.beginPath();c.arc(x+(r()-.5)*(27-i),y+i*2.9,8-.17*i,0,tau);c.fill();
    }
  }
}
