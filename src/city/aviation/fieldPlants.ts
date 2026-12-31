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

// Fescue grows in fans from a narrow crown. Keep bare space between
// the outer shoots and the edge of the frame so it survives mipmapping.
export function meadowGrass(c:Brush,flowers:boolean){
  const rng=seeded(flowers ? 89279:47236);
  const tones=["#344931","#496239","#64833c","#8eac55","#afbe67"];
  for(let i=0;i<19;i++){
    const x=39+178*rng(),fall=1-((x-128)/100)**2;
    const height=(94+rng()*106)*(.37+.63*fall);
    const lean=(rng()-.5)*28;
    for(let j=-5;j<=5;j++){
      const stretch=j/5;
      const y=Math.min(235,height*(.8+.43*rng())*(1-.45*stretch**2));
      const dx=lean+stretch*(21+rng()*42);
      const tip=Math.max(15,Math.min(241,x+dx));
      const root=x+stretch*(3+rng()*8);
      const k=Math.floor(rng()*4);
      const w=2.7+3.1*rng();
      blade(c,root,258,tip-root,y,w,tones[k]);
      blade(c,root+w*.21,258,tip-root-w*.21,y,w*.41,tones[k+1]);
    }
  }
  // Tall open seed heads behind shorter basal leaves. Flowering clumps
  // carry small pale and violet fleabane heads around a warm disc.
  for(let i=0;i<14;i++){
    const x=32+rng()*192,y=44+rng()*105+Math.max(0,Math.abs(x-128)-72)*1.82;
    const dx=(x-128)*.29+15*rng()-5;
    c.strokeStyle=i%3 ? "#839649":"#627d39";c.lineWidth=2.23;
    c.beginPath();c.moveTo(x-dx,255);c.quadraticCurveTo(x-dx,y+37,x,y);c.stroke();
    if(!flowers){
      for(let j=0;j<6;j++){
        const run=j%2 ? -1:1;
        blade(c,x-dx*.26,y+24-3*j,run*(12-j*1.5)+dx*.24,13+rng()*11,
          2.75,j%3 ? "#d8ca86":"#c3b268");
      }
      continue;
    }
    for(const side of [-1,1])blade(c,x-dx*.55,y+51+side*8,side*17,22,5.8,"#82a54d");
    const size=5.8+rng()*4.6,a=rng()*.65-.325;
    c.save();c.translate(x,y);c.rotate(a);c.scale(1,.58+.4*rng());
    for(let j=0;j<19;j++){
      const phi=2*Math.PI*j/19,r=size*(.54+.11*rng());
      c.fillStyle=i%3 ? (j%2 ? "#efdcff":"#b797fa"):(j%2 ? "#fff4ce":"#fffef5");
      c.beginPath();c.ellipse(Math.cos(phi)*r,Math.sin(phi)*r,size*.43,size*.14,phi,0,2*Math.PI);c.fill();
    }
    c.fillStyle="#b76917";c.beginPath();c.arc(0,0,size*.411,0,2*Math.PI);c.fill();
    c.fillStyle="#ffcb32";c.beginPath();c.arc(0,-.85,size*.363,0,2*Math.PI);c.fill();
    c.restore();
  }
}
