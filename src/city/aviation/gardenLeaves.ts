import {seeded} from "../plan";

// These two 256 px tiles span roughly half a metre on a climbing rose.
// Keep the folded leaves and flowers large enough to read at the first mip.
export function* gardenLeaves(c:CanvasRenderingContext2D,roses:boolean){
  const rand=seeded(roses ? 58106:18472);
  const green=["#172e24","#25432b","#35582e","#487134","#639341","#8fb64c","#b7c964"];
  function leaf(x:number,y:number,a:number,len:number,light:number){
    const u=Math.cos(a)*len,v=Math.sin(a)*len;
    const tone=Math.max(0,Math.min(5,Math.floor(light-v*.057)));
    const w=.44+.22*rand(),mx=x+.47*u,my=y+.47*v;
    c.fillStyle=green[tone];
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(mx-v*w,my+u*w,x+u,y+v);
    c.quadraticCurveTo(mx+v*w,my-u*w,x,y);c.fill();
    // A ridge down the centre separates sunlit and shaded faces.
    if(tone>1){
      const side=u>0 ? w:-w;
      c.fillStyle=green[tone+1];
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(mx+v*side,my-u*side,x+u,y+v);
      c.lineTo(mx,my);c.fill();
    }
  }
  function flower(x:number,y:number,r:number){
    const a=rand()*Math.PI,full=rand()>.3;
    const petals=full ? ["#ca4560","#ff90a1","#ffccc4"]:["#a5284a","#ed536b","#ff9fa2"];
    c.save();c.translate(x,y);c.scale(r,r*(.68+.33*rand()));c.rotate(a);
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*.4);
      c.fillStyle=petals[0];c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(-.94,-.64,-.27,-1.2,0,-.96);
      c.bezierCurveTo(.38,-1.19,.82,-.55,0,0);c.fill();
      c.fillStyle=petals[i%3 ? 1:2];c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(-.77,-.57,-.33,-1.17,.01,-.86);
      c.bezierCurveTo(.39,-1.05,.55,-.6,0,0);c.fill();
      c.fillStyle="#ffdfbc";
      c.beginPath();c.ellipse(0,-.23,.13,.25,0,0,Math.PI*2);c.fill();
    }
    c.fillStyle="#aa4820";c.beginPath();c.arc(0,0,.27,0,Math.PI*2);c.fill();
    c.fillStyle="#ffcf47";c.beginPath();c.arc(.02,-.045,.19,0,Math.PI*2);c.fill();
    c.restore();
  }
  // Bend each cane from the shaded centre out to several short shoots.
  // Thin out the perimeter so trellis, fence and sky show through the tips.
  c.lineCap="round";
  for(let i=0;i<72;i++){
    const a=i*2.4,r=84*Math.sqrt(rand()),x=128+r*Math.cos(a),y=129+r*Math.sin(a);
    const light=.86+i*.037+rand()*1.23+(125-y)*.011;
    c.strokeStyle=i%2 ? "#49532b":"#695034";c.lineWidth=1.65;
    c.beginPath();c.moveTo(.6*x+51,.6*y+63);c.quadraticCurveTo(x-7,y+16,x,y);c.stroke();
    for(let j=0;j<7;j++){
      const t=2.4*j+a,d=rand()*17,dx=Math.cos(t),dy=Math.sin(t);
      const u=x+d*dx,v=y+d*dy,len=12+rand()*10;
      leaf(u,v,t-1.06,len*.8,light-.42);
      leaf(u,v,t+1.06,len*.84,light-.12);
      leaf(u,v,t,len,light+.36);
    }
    if(roses && i>26 && i%4===2){
      const side=rand()<.5 ? 1:-1;
      flower(x+side*14,y-15,8+rand()*3.6);
      flower(x-4*side,y+1,13.5+rand()*4.2);
    }
    if(i===35)yield;
  }
}
