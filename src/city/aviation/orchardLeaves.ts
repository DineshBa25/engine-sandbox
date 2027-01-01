import {seeded} from "../plan";

// The broad crown and the lower fruiting shoots are seen at very different
// scales from the lane. Give the latter their own silhouette and leaf size.
export function* orchardLeaves(c:CanvasRenderingContext2D,fruit:boolean,shoot:boolean){
  const random=seeded((fruit ? 84622:5397)+(shoot ? 117:0));
  const tones=fruit ? ["#1b3526","#2c4b31","#416534","#57803a","#769547","#95ae5c","#bdcb78"]:
    ["#20392c","#314d30","#466339","#597540","#789349","#96aa57","#bdc67a"];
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
      c.fillStyle="#fff5bd38";
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(m+dy*w,n-dx*w,x+dx,y+dy);
      c.lineTo(m,n);c.fill();
    }
    if(shoot && len>21){
      c.lineWidth=.79;
      c.strokeStyle="#e4efad64";
      c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*.85,y+dy*.85);c.stroke();
    }
  }
  function apple(x:number,y:number,r:number){
    twig(x-2,y-r*1.5,x,y,r*.18);
    // Only the small, high clusters use a painted blush. Keep the
    // shoulders and dimple visible through breaks in the canopy.
    c.save();c.translate(x,y);c.scale(r,r);
    const blush=c.createRadialGradient(-.34,-.52,.01,-.26,-.34,1.36);
    blush.addColorStop(0,"#f2b566");blush.addColorStop(.28,random()>.65 ? "#df7127":"#cf3821");
    blush.addColorStop(.72,"#931b1b");blush.addColorStop(1,"#551b15");
    c.fillStyle=blush;
    c.beginPath();c.moveTo(0,-.67);c.bezierCurveTo(.73,-1.08,1.21,-.45,.81,.43);
    c.bezierCurveTo(.53,1.04,.37,.74,0,.83);
    c.bezierCurveTo(-.79,.98,-.84,.37,-.95,-.18);
    c.bezierCurveTo(-1.03,-.74,-.46,-.93,0,-.67);c.fill();
    c.restore();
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
      const size=shoot ? 13:7.8;
      apple(x,y+reach*.58,size);
      if(i%2)apple(x+1.9*size,y+reach*.58+size*.45,size*.88);
    }
    if(i%40===39)yield;
  }
}
