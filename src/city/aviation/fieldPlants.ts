import {seeded} from "../plan";

type Brush=CanvasRenderingContext2D;

// The lower half of the leaf atlas. Keep light between the stems and
// shorten the outer shoots so adjoining patches don't form a square edge.
function blade(c:Brush,x:number,y:number,dx:number,dy:number,width:number,colour:string){
  const knee=x+dx*.24;
  c.fillStyle=colour;
  c.beginPath();c.moveTo(x-width*.5,y);
  c.quadraticCurveTo(knee-width*.48,y-dy*.85,x+dx,y-dy);
  c.quadraticCurveTo(knee+width*.93,y-dy*.78,x+width*.5,y);
  c.fill();
}

export function wheat(c:Brush){
  const rng=seeded(82961);
  const stalks=["#a47c3c","#bf8f47","#d9b168","#eac778","#d1b15f"];
  const kernels=["#e5b963","#fcd784","#ffe8a8","#f3c678"];
  // Put the shorter stems in front. The ear hangs over the top of
  // the stem and the last leaf grows just below its neck.
  for(let row=0;row<3;row++)for(let i=0;i<12;i++){
    const x=21+(i+rng())*17.8,dx=(rng()-.46)*49;
    const neck=52+row*27+rng()*29+Math.max(0,Math.abs(x-128)-69)*1.25;
    const shade=Math.floor(rng()*4);
    const top=x+dx,side=rng()<.5 ? -1:1;
    c.beginPath();c.moveTo(x,257);c.quadraticCurveTo(x,neck+60,top,neck);
    c.strokeStyle=stalks[shade];c.lineWidth=1.92+rng()*.66;c.stroke();
    blade(c,x+dx*.18,222,side*(16+rng()*20),36+rng()*54,4.1,stalks[shade]);
    blade(c,x+dx*.57,neck+36,-side*(12+rng()*15),21+rng()*22,3.5,stalks[shade+1]);
    const count=6+Math.floor(3*rng()),angle=dx*.016+side*.13;
    c.save();c.translate(top,neck+1);c.rotate(angle);
    c.fillStyle="#ab773a";c.fillRect(-1.4,-count*3.06,2.8,count*3.06+1);
    for(let j=0;j<count*2;j++){
      const k=j%2===0 ? 1:-1,y=-1.52*j;
      c.fillStyle=kernels[(shade+(k===1 ? 1:0))%4];
      c.beginPath();c.ellipse(1.2*k,y-1.55,1.57,2.86,k*.52,0,Math.PI*2);c.fill();
      if(j>=count*2-6)blade(c,k*1.65,y,k*(1+rng()*2),8+rng()*6,1.23,"#ffedb4");
    }
    c.restore();
  }
}

export function meadowGrass(c:Brush,flowers:boolean){
  const rng=seeded(flowers ? 89279:47236);
  const tones=["#414e23","#56692d","#789040","#97ad53","#b5b864"];
  for(let i=0;i<32;i++){
    const root=28+200*rng(),h=(71+rng()*123)*(1-.63*((root-128)*.01)**2);
    for(let j=0;j<6;j++){
      const tone=tones[Math.floor(rng()*tones.length)];
      blade(c,root+rng()*14-7,258,(j-2.5)*rng()*21,h*(.71+.61*rng()),3.2+rng()*3.1,tone);
    }
  }
  for(let i=0;i<20;i++){
    const x=23+rng()*210,y=29+rng()*126+Math.max(0,Math.abs(x-128)-76)*1.72;
    const dx=(rng()-.5)*33;
    c.beginPath();c.moveTo(x-dx,255);c.quadraticCurveTo(x-dx,y+37,x,y);
    c.strokeStyle=i%3 ? "#96a54a":"#728437";c.lineWidth=2.15;c.stroke();
    if(!flowers){
      blade(c,x,y+5,dx*.34,14+rng()*13,3.4,i%2 ? "#d9bd72":"#b4b859");
      continue;
    }
    const size=3.35+rng()*2.6;
    c.fillStyle=i%3 ? "#fff6e2":"#ffb52a";
    for(let j=0;j<8;j++){
      const a=j*Math.PI*.25;
      c.beginPath();c.ellipse(x+Math.cos(a)*size,y+Math.sin(a)*size*.81,size*.76,size*.41,a,0,Math.PI*2);c.fill();
    }
    c.fillStyle=i%3 ? "#e99c18":"#873f12";
    c.beginPath();c.ellipse(x,y,size*.68,size*.51,0,0,Math.PI*2);c.fill();
  }
}
