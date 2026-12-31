import {seeded} from "../plan";

// The broad crown and the lower fruiting shoots are seen at very different
// scales from the lane. Give the latter their own silhouette and leaf size.
export function* orchardLeaves(c:CanvasRenderingContext2D,fruit:boolean,shoot:boolean){
  const random=seeded((fruit ? 84622:5397)+(shoot ? 117:0));
  const tones=fruit ? ["#243c26","#315130","#476c35","#648536","#819d41","#a6b852","#ccd579"]:
    ["#223d30","#314d30","#466339","#597540","#789349","#9aa956","#c2ca79"];
  function twig(x:number,y:number,u:number,v:number,w:number){
    c.strokeStyle=w>3 ? "#644230":"#705732";c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x*.62+u*.38,y*.5+v*.5+6,u,v);c.stroke();
  }
  function leaf(x:number,y:number,a:number,len:number,tone:number){
    const dx=Math.cos(a)*len,dy=Math.sin(a)*len;
    const m=x+.46*dx,n=y+.46*dy,w=.21+.22*random();
    c.fillStyle=tones[tone];
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(m-dy*w,n+dx*w,x+dx,y+dy);
    c.quadraticCurveTo(m+dy*w,n-dx*w,x,y);c.fill();
    if(tone>2){
      c.fillStyle="#fff5bd48";
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(m+dy*w,n-dx*w,x+dx,y+dy);
      c.lineTo(m,n);c.fill();
    }
  }
  function apple(x:number,y:number,r:number){
    twig(x-2,y-r*1.5,x,y,r*.18);
    c.fillStyle="#83272a";
    c.beginPath();c.ellipse(x,y,r,r*.96,.14,0,Math.PI*2);c.fill();
    c.fillStyle=random()>.65 ? "#f26d36":"#e73c29";
    c.beginPath();c.ellipse(x-r*.12,y-r*.15,r*.82,r*.76,-.27,0,Math.PI*2);c.fill();
    c.fillStyle="#ffcf8a";
    c.beginPath();c.ellipse(x-r*.48,y-r*.46,r*.26,r*.13,-.62,0,Math.PI*2);c.fill();
    leaf(x-2,y-r*1.22,-.43,r*1.43,3);
  }
  c.lineCap="round";
  // Keep breaks of sky between the tips. Dark interior sprays go down
  // first, then sunlit shoots with a short spur carrying one or two apples.
  const count=shoot ? 18:111;
  const clusters=Array.from({length:count},(_,i)=>{
    const a=i*2.4,r=(shoot ? 147:177)*Math.sqrt(random());
    const x=256+Math.cos(a)*r,y=256+Math.sin(a)*r;
    const u=256+(x-256)*.55,v=256+(y-256)*.53;
    if(i%4===0)twig(251,shoot ? 116:363,u,v,shoot ? 7:5);
    if(i%2===0)twig(u,v,x,y,shoot ? 4:2.2);
    return {x,y};
  });
  for(const [i,{x,y}] of clusters.entries()){
    const reach=shoot ? 63:43;
    const light=i/count*2.8+random()*1.6+(256-y)/171;
    for(let j=0;j<(shoot ? 19:34);j++){
      const angle=j*2.4+i,d=reach*Math.sqrt(random());
      const dx=d*Math.cos(angle),dy=d*Math.sin(angle);
      const len=(shoot ? 32:14)*(.57+.74*random());
      const tilt=angle+(random()-.5)*3.5;
      const tone=Math.max(0,Math.min(6,Math.floor(light+random()*2.8-dy/reach)));
      leaf(x+dx,y+dy,tilt,len,tone);
    }
    if(fruit && i>count*.42 && i%3===1){
      const size=shoot ? 17:7.8;
      apple(x,y+reach*.58,size);
      if(i%2)apple(x+1.9*size,y+reach*.58+size*.45,size*.88);
    }
    if(i%40===39)yield;
  }
}
