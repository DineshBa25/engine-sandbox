import type {House} from "../houseKit";
import type {Picture} from "../interiors/artwork";
import {seeded} from "../../plan";

const lake="#98b6af",forest="#23434a",sun="#cd673c",pen="#55482d",sand="#eedebd";
type Paper=CanvasRenderingContext2D;

function elevation(c:Paper) {
  const rand=seeded(7803);
  c.fillStyle=sun;
  c.beginPath();c.arc(1013,232,102,0,Math.PI*2);c.fill();
  for(let k=0;k<4;k++){
    c.fillStyle=["#d8c4a3","#c2bba2",lake,"#527470"][k];
    c.beginPath();c.moveTo(0,602);
    for(let j=0;j<68;j++){
      const x=22*j,y=170+k*65+54*Math.cos(j*.31+k)+44*rand()+63*Math.sin(j*.12);
      c.lineTo(x,y);
    }
    c.lineTo(1430,601);c.fill();
  }
  c.fillStyle=forest;
  for(let i=0;i<172;i++){
    const x=rand()*1420,h=66+rand()*207;
    c.beginPath();c.moveTo(x-20,601);c.lineTo(x,607-h);c.lineTo(x+20,601);c.fill();
  }
  function frame(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h);c.strokeStyle=pen;c.strokeRect(x,y,w,h);
  }
  c.lineWidth=2;
  frame(214,444,974,156,sand);
  frame(189,434,1016,14,forest);
  frame(301,278,800,156,sand);
  frame(274,265,861,14,forest);
  for(const [x,y,n] of [[222,455,9],[799,455,9],[316,285,5],[687,285,10]]){
    for(let i=0;i<n;i++){
      const u=x+i*42;
      frame(u,y,39,140,"#75a4a0");
      frame(u,y,39,21,forest);
      c.fillStyle="#fae4ac7e";c.fillRect(u+6,y+26,6,108);
    }
  }
  for(const x of [535,616])for(let i=0;i<9;i++)frame(x+i*8,279,4,155,"#c38951");
  for(let i=0;i<2;i++){
    frame(648+i*54,475,52,125,pen);
    frame(690+i*18,517,4,53,sand);
  }
  frame(592,457,210,8,forest);
  frame(370,201,279,8,forest);
  for(let i=0;i<4;i++)frame(378+i*85,209,7,56,forest);
  for(let i=0;i<=4;i++)frame(185-10*i,601+i*7,1028+i*20,7,sand);
  for(let i=0;i<53;i++)frame(674+i*7,245,4,19,forest);
}

function iris(c:Paper,flip:boolean){
  c.translate(360,611);c.scale(flip ? -1:1,1);
  const random=seeded(flip ? 31:14);
  for(let j=-4;j<5;j++){
    c.save();
    c.rotate(j*.152);
    const r=130+random()*239;
    c.fillStyle=j%2 ? lake:"#446b62";
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(44,-72,77,-r+45,15,-r);
    c.quadraticCurveTo(-42,-r+91,0,0);c.fill();
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(25,-.5*r,15,-r);
    c.strokeStyle=sand;c.stroke();
    c.restore();
  }
  for(let j=0;j<3;j++){
    c.save();
    c.rotate([-.39,.033,.421][j]);
    const r=357+(j===1 ? 76:0);
    c.fillStyle=forest;c.fillRect(-3,-r,6,r);
    c.translate(0,-r);c.scale(j===1 ? 1:.72,j===1 ? 1:.72);
    for(let k=0;k<9;k++){
      c.rotate(2.4);c.fillStyle=k%3===0 ? "#a94f36":k%2 ? "#eda65b":sun;
      c.beginPath();c.ellipse(0,-53,34,61,0,0,Math.PI*2);c.fill();
      c.strokeStyle="#f7bf78";c.stroke();
    }
    c.beginPath();c.arc(0,0,30,0,7);c.fillStyle=forest;c.fill();
    for(let n=0;n<33;n++){
      const a=n*2.4,r=Math.sqrt(n)*4;
      c.fillStyle=sand;c.fillRect(Math.sin(a)*r,Math.cos(a)*r,4,5);
    }
    c.restore();
  }
}

export function print(h:House,art:Picture,side:number){
  const width=side===0 ? 1420:720;
  h.artwork.add(art,width,830,function* (c){
    c.fillStyle=sand;c.fillRect(0,0,width,830);
    c.save();c.beginPath();c.rect(38,39,width-76,620);c.clip();
    if(side===0)elevation(c);
    else iris(c,side<0);
    c.restore();
    const rand=seeded(64);
    for(let i=0;i<21000;i++){
      if(i%4096===0)yield;
      c.fillStyle=i%2 ? "#51331d19":"#fff9c339";
      c.fillRect(rand()*width,rand()*830,1+rand()*3,1+rand()*3);
    }
    c.strokeStyle=pen;c.strokeRect(31,32,width-62,635);
    c.fillStyle=forest;c.font="italic 53px Georgia,serif";
    c.fillText(["Iris aurea","The Glasshouse","Iris fulva"][side+1],32,733);
    c.font="bold 19px sans-serif";
    c.fillText(side ? "L A K E   A L D E R    /    H E R B A R I U M":"A L D E R   H E I G H T S    /    W E S T   E L E V A T I O N",34,784);
    c.fillStyle=sun;c.font="40px Georgia,serif";c.textAlign="right";c.fillText("0"+(side+2),width-32,731);
  });
}
