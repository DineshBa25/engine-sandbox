import {seeded} from "../plan";

type Brush=CanvasRenderingContext2D;
type Point=[number,number];

// Eight 120 px leaves fit under the fruiting wire in the unused strip of
// the vineyard sheet. The same specimens paint the distant shoots and
// wrap the individually folded leaves that project out into the aisle.
const tile=60,start=16,top=190;
export function bladeUV(i:number,x:number,y:number):Point{
  return [(start+tile*(i+x))/1024,1-(top+tile*y)/512];
}
export const stemUV:Point=[32/1024,1-472/512];

const greens=[
  ["#243c20","#49712b"],["#314922","#537e39"],["#3d602b","#799533"],["#456924","#92aa42"],
  ["#405e28","#729443"],["#607c2c","#b1c457"],["#345e33","#7caa49"],["#517325","#a4bb48"]
];

export function leaves(c:Brush){
  const page=document.createElement("canvas");
  page.width=128*greens.length;page.height=128;
  const pen=page.getContext("2d")!;
  const rng=seeded(71533);
  for(const [index,[shadow,sun]] of greens.entries()){
    pen.save();pen.translate(index*128,0);
    pen.lineCap="round";
    const base:Point=[64,31];
    // A narrow notch at the stalk. Five principal veins fan out from it,
    // with a sinus between lobes and short teeth around each margin.
    const side:Point[]=[[58,13],[48,9],[31,11],[14,22],[10,34],[29,44],[14,47],
      [7,57],[11,80],[26,85],[42,72],[36,87],[45,104],[55,109]];
    const rim:Point[]=[base];
    for(const s of [-1,1]){
      for(const [x,y] of s<0 ? side:[...side].reverse())
        rim.push([64+s*(64-x)+4*rng()-2,y+6*rng()-3]);
      if(s<0)rim.push([62+5*rng(),123]);
    }
    pen.beginPath();pen.moveTo(...base);
    for(let j=0;j<rim.length;j++){
      const [x,y]=rim[j],[u,v]=rim[(j+1)%rim.length];
      const a=u-x,b=v-y,n=Math.max(1,Math.round(Math.hypot(a,b)/7));
      for(let i=0;i<n;i++){
        pen.lineTo(x+(a*(i+.64)+b*.32)/n,y+(b*(i+.64)-a*.32)/n);
        pen.lineTo(x+(i+1)*a/n,y+(i+1)*b/n);
      }
    }
    pen.closePath();pen.clip();
    const grad=pen.createLinearGradient(index%2 ? 14:114,2,index%2 ? 94:34,121);
    grad.addColorStop(0,sun);grad.addColorStop(1,shadow);
    pen.fillStyle=grad;pen.fillRect(0,0,128,128);
    for(let i=0;i<360;i++){
      pen.fillStyle=i%2 ? "#ffed9817":"#0a1d1714";
      pen.beginPath();pen.ellipse(128*rng(),128*rng(),.3+rng()*3,.6+rng(),rng()*6,0,Math.PI*2);pen.fill();
    }
    function stroke(x:number,y:number,u:number,v:number,w:number,colour:string){
      pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(.48*x+.52*u+1,(y+v)/2,u,v);
      pen.lineWidth=w;pen.strokeStyle=colour;pen.stroke();
    }
    for(const k of [4,9,15,21,26]){
      const [x,y]=rim[k],a=x-base[0],b=y-base[1];
      pen.fillStyle="#17241121";pen.beginPath();pen.moveTo(...base);
      pen.lineTo(x,y);pen.lineTo(...rim[k-2]);pen.fill();
      for(const sign of [-1,1])for(let i=1;i<6;i++){
        const t=.15*i+.035*rng(),l=(1.-t*.5)*sign*.35;
        const h=64+a*t,g=31+b*t;
        stroke(h,g,h+.23*a+l*b,g+.23*b-l*a,.85,"#e3da805e");
      }
      stroke(65,33,x+1,y+2,2.8,"#19281738");
      stroke(...base,x,y,1.26,"#e3e68b9e");
      stroke(...base,64+a*.37,31+b*.37,2.18,"#d1cc79a0");
    }
    pen.restore();
  }
  c.drawImage(page,start,top,tile*greens.length,tile);
  c.fillStyle="#ffffff";c.fillRect(15,455,34,34);
  return (p:Brush,i:number,x:number,y:number,width:number,a:number)=>{
    p.save();p.translate(x,y);p.rotate(a);
    p.drawImage(page,i*128,0,128,128,-width/2,-width*31/128,width,width);
    p.restore();
  };
}
