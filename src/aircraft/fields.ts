import { seeded } from "../city/plan";

type Point = { x:number; y:number };
const size=1024, cells=8, span=size/cells;
const crops=["#748948","#7e9459","#a29d65","#8d9958","#697f4c","#9b9e61","#829354","#ab9b62","#748954"];

function along(a:Point,b:Point,t:number) {
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
}

// Reuse corners on adjacent parcels, including the last and first row.
// Every offset stays inside one cell so one extra row and column suffice.
function corner(col:number,row:number) {
  const u=2*Math.PI*(col%cells)/cells,v=2*Math.PI*(row%cells)/cells;
  return {
    x:(col+.5)*span+37*Math.sin(v)+15*Math.cos(2*u+v),
    y:(row+.5)*span+31*Math.sin(u+.8)+18*Math.cos(u-2*v),
  };
}

function parcel(ctx:CanvasRenderingContext2D,a:Point,b:Point,c:Point,d:Point,rng:()=>number) {
  ctx.fillStyle=crops[Math.floor(rng()*crops.length)];
  ctx.beginPath();
  ctx.moveTo(a.x,a.y);
  ctx.lineTo(b.x,b.y);
  ctx.lineTo(c.x,c.y);
  ctx.lineTo(d.x,d.y);
  ctx.closePath();
  ctx.fill();
  // Narrow grassy margins between plots. Some fields lie fallow,
  // others have furrows running along the edges of each plot.
  ctx.strokeStyle=rng()<.72 ? "#526533ab":"#c1b17aa8";
  ctx.lineWidth=.8+rng()*1.6;
  ctx.stroke();
  if(rng()<.26)return;
  const rows=Math.max(4,Math.round(Math.hypot(b.x-a.x,b.y-a.y)/(5+rng()*4)));
  ctx.beginPath();
  for(let i=1;i<rows;i++){
    const p=along(a,b,i/rows),q=along(d,c,i/rows);
    ctx.moveTo(p.x,p.y);
    ctx.lineTo(q.x,q.y);
  }
  ctx.strokeStyle=rng()<.5 ? "#32451c1a":"#fff6c41a";
  ctx.lineWidth=1+rng()*2;
  ctx.stroke();
}

/** One continuous tile for the fields under the Port Alder approaches. */
export function* paintFields(ctx:CanvasRenderingContext2D) {
  ctx.fillStyle="#697c47";
  ctx.fillRect(0,0,size,size);
  for(let row=-1;row<cells;row++){
    for(let col=-1;col<cells;col++){
      // Regenerate the same plots on both sides of a texture boundary.
      const i=(col+cells)%cells,j=(row+cells)%cells;
      const rng=seeded(732+(i+j*cells)*18397);
      const a=corner(col,row),b=corner(col+1,row),c=corner(col+1,row+1),d=corner(col,row+1);
      const [p,q,r,s]=rng()<.5 ? [a,b,c,d]:[b,c,d,a];
      const plots=rng()<.48 ? 1:rng()<.7 ? 2:3;
      for(let n=0;n<plots;n++){
        const start=n/plots,end=(n+1)/plots;
        parcel(ctx,along(p,q,start),along(p,q,end),along(s,r,end),along(s,r,start),rng);
      }
    }
    yield;
  }

  // Stamp a small, transparent grain layer across the plots. The temporary
  // canvas stays local to this build and is never uploaded as a texture.
  const noise=seeded(2739);
  const tile=document.createElement("canvas");
  tile.width=tile.height=size/4;
  const grain=tile.getContext("2d")!;
  for(let i=0;i<1563;i++){
    if(i%800===0){
      yield;
      grain.fillStyle=i ? "#fffad318":"#202c151d";
    }
    grain.fillRect(Math.floor(noise()*tile.width),Math.floor(noise()*tile.height),i%3===0 ? 2:1,i&2 ? 2:1);
  }
  yield;
  for(let y=0;y<size;y+=tile.height){
    for(let x=0;x<size;x+=tile.width)ctx.drawImage(tile,x,y);
  }
}
