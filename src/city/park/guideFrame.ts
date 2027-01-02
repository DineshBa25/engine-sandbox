import {seeded} from "../plan";

// The two illustrations use the first 976 rows. Paint the grain along
// the long axis of the remaining strip so it stays sharp on a narrow post.
export const sheetSize=1024,strip=976;
const cedar=376,stone=768;
export function frameArt(c:CanvasRenderingContext2D){
  const random=seeded(3103);
  c.save();
  c.translate(0,strip);
  c.fillStyle="#a56639";
  c.fillRect(0,0,stone,48);
  for(let side=0;side<2;side++){
    const left=side*cedar,knot=left+(side ? 133:248),eye=side ? 27:17;
    for(let i=-3;i<65;i++){
      const level=i*.8,frequency=.024+.009*random(),phase=6*random();
      c.lineWidth=.4+1.6*random();
      c.strokeStyle=i%4 ? "rgba(76,30,7,.24)":"rgba(255,205,119,.55)";
      c.beginPath();
      for(let x=left;x<=left+cedar;x+=4){
        const d=(x-knot)/25,bend=(level-eye)/7;
        const y=level+Math.sin(x*frequency+phase)+.48*random()+
          11*bend*Math.exp(-d*d-bend*bend);
        c.lineTo(x,y);
      }
      c.stroke();
    }
    for(let i=4;i>0;i--){
      c.fillStyle=i%2 ? "#693419":"#b6753d";
      c.beginPath();c.ellipse(knot,eye,i*3.2,i*.96,-.03,0,Math.PI*2);c.fill();
    }
    // Shade the join below the iron band and the foot above the cap.
    for(let i=0;i<44;i++){
      c.fillStyle="rgba(56,24,12,"+(.55*(1-i/44)**2)+")";
      c.fillRect(left+cedar-1-i,0,1,48);
      c.fillRect(left+i,0,1,48);
    }
  }
  c.fillStyle="#615349";c.fillRect(stone,0,256,48);
  const paints=["#ab967d","#b4a38a","#95826b","#c1ad96"];
  for(let i=0;i<8;i++){
    const x=stone+i*32;
    c.fillStyle=paints[i%4];c.fillRect(x+1,0,30,48);
    c.fillStyle="#dcc4a0";c.fillRect(x+29,0,2,48);
    c.fillStyle="#7c6a58";c.fillRect(x+1,0,2,48);
    for(let j=0;j<360;j++){
      c.fillStyle=j%2 ? "rgba(51,31,19,.22)":"rgba(255,249,214,.31)";
      c.fillRect(x+1+28*random(),48*random(),1+1.5*random(),1);
    }
  }
  c.restore();
}

type Part={positions:number[];indices:number[];uv:number[]};

// Eight flat faces with narrow bevels. The ends sit inside the cap,
// footing and roof, so there are no coincident end faces. Keep each
// frame and its artwork together in the same visible index range.
export function guidePosts(part:Part,x:number,z:number,trail:boolean){
  const {indices,positions,uv}=part;
  function column(u:number,y:number,top:number,w:number,d:number,bevel:number,variant:number){
    const a=w/2,b=d/2,r=bevel;
    const edge=[[a-r,-b],[r-a,-b],[-a,r-b],[-a,b-r],[r-a,b],[a-r,b],[a,b-r],[a,r-b]];
    for(let i=0;i<8;i++){
      const n=positions.length/3;
      const left=variant<0 ? stone+(i%4)*32:cedar*((variant+(i>>1))%2);
      const start=variant<0 ? left+2:left+5;
      const end=variant<0 ? left+(trail ? 125:93):left+cedar-5;
      for(const up of [0,1])for(const j of [0,1]){
        const [dx,dz]=edge[(i+j)%8];
        positions.push(u+dx,up ? top:y,z+dz);
        const v=(i%2 ? 21+5*j : 4+40*j);
        uv.push((up ? end:start)/sheetSize,v/sheetSize);
      }
      indices.push(n,n+1,n+2,n+2,n+1,n+3);
    }
  }
  for(const side of [-1,1]){
    const u=x+side*(trail ? 1.304:1.29);
    column(u,trail ? .055:.13,trail ? .749:.61,trail ? .306:.409,trail ? .318:.432,.022,-1);
    column(u,trail ? .733:.638,trail ? 2.513:2.004,.197,trail ? .236:.221,.013,side>0 ? 1:0);
  }
}
