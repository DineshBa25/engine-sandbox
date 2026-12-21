import {model} from "../harbor/model";
import {seeded} from "../plan";
import {lodge} from "./route";
import {surveyCabins,privatePier} from "./landing/quays";

type Batch=ReturnType<typeof model>;
type Vec=[number,number,number];

// A continuous divide rather than intersecting cones. Follow the same
// buttresses down both flanks, letting snow collect in their gullies.
export function divide(m:Batch) {
  const rnd=seeded(1387);
  const stone=["#344551","#546578","#788491","#9d9fa3"];
  const ice=["#91adc6","#b7cddd","#e6ecf2","#fff9eb"];
  const {sin,cos,abs}=Math;
  const steps=11;
  const section=(j:number)=>{
    const z=j*31+lodge.z;
    const u=j*.083;
    const crest=888+154*cos(u)+133*sin(u*2.21)+107*sin(u*4.34)+55*cos(u*7.3)+rnd()*73;
    // Bend the southern ridge behind the runway 36 base turn. Leave the
    // silhouette above Lake Alder intact from the estate and observatory.
    const bend=Math.max(0,Math.min(1,(1460-z)/1010));
    const x=2880+148*sin(u*1.37)+53*cos(u*4.1)+3480*bend*bend*(3-2*bend);
    return Array.from({length:2*steps+1},(_,i):Vec=>{
      const t=(i-steps)/steps,d=abs(t);
      const fold=sin(u*5.7+d*2.2)*86+sin(u*11.2-d*3.1)*34;
      const foot=97+43*cos(u*1.8)+19*sin(j);
      const y=crest*(1-d)**1.38+fold*sin(d*Math.PI)+foot*d+(rnd()-.55)*82;
      return [x+t*875+55*rnd(),d===1 ? -12:y,z+t*112*sin(u*2.8)+rnd()*19];
    });
  };
  let prev=section(-113);
  const groups=new Map<string,Vec[]>();
  function paint(a:Vec,b:Vec,c:Vec) {
    const tilt=(a[1]-b[1])/(b[2]-a[2] || 1);
    const light=Math.max(0,Math.min(3,Math.floor(1.85+tilt*.97+rnd()*.76)));
    const snow=790+94*sin(a[2]/140)+64*sin(b[2]/62)+abs(tilt)*41;
    const color=((a[1]+b[1]+c[1])/3>snow ? ice:stone)[light];
    if(!groups.has(color)) groups.set(color,[]);
    groups.get(color)!.push(a,b,c);
  }
  for(let j=-112;j<=113;j++){
    const next=section(j);
    for(let i=0;i<2*steps;i++) {
      paint(prev[i],next[i],next[i+1]);
      paint(next[i+1],prev[i+1],prev[i]);
    }
    prev=next;
  }
  groups.forEach((points,color)=>m.faces(color,points));
}

export function moorings(m:Batch,lit:Batch) {
  const cabins=surveyCabins();
  const pine="#72533b",trim="#f7dcb0",wood="#905842";
  for(const cabin of cabins){
    const {x,y,z,i,peak}=cabin;
    privatePier(m,lit,cabin);
    const siding=["#d2a66f","#99472e","#42626c","#d2ceb2","#af533b"][i%5];
    const roof=i%3===0 ? "#813c2c":"#283b43";
    const eave=y+3.86;
    m.box(siding,[x,y+1.9,z],7,3.88,8);
    m.faces(siding,[[x-3.5,eave,z-4],[x-3.5,eave,z+4],[x-3.5,peak,z]]);
    m.faces(siding,[[x+3.5,eave,z-4],[x+3.5,eave,z+4],[x+3.5,peak,z]]);
    m.box(trim,[x-3.543,y+1.348,z],.172,2.72,1.265);
    m.box(pine,[x-3.65,y+1.255,z],.093,2.514,1.104);
    lit.box("#ffc472",[x-3.706,y+1.783,z],.061,1.099,.768);
    m.box(wood,[x-3.746,y+1.783,z],.053,1.191,.077);
    m.box(trim,[x-3.754,y+1.162,z-.388],.16,.082,.117);
    m.box(wood,[x-1,y-.14,z],9.88,.3,9.14);
    for(const s of [-1,1]){
      const a:Vec=[x-4,peak,z],b:Vec=[x+4,peak,z];
      const c:Vec=[x-4,eave-.361,z+s*4.67],d:Vec=[x+4,eave-.361,z+s*4.67];
      m.faces(roof,[a,b,c,b,d,c]);
      m.span(trim,a,c,.19);
      m.box(trim,[x-3.58,y+1.9,z+s*3.861],.23,3.84,.21);
      for(const j of [1,3]) {
        const xz=z+s*j;
        m.box(trim,[x-3.55,y+1.89,xz],.16,2.36,1.72);
        if((i+2*j+s)%7)lit.box(i%3 ? "#ffc17a":"#ffdfad",[x-3.663,y+1.89,xz],.13,2.1,1.44);
        else m.box("#344853",[x-3.663,y+1.89,xz],.13,2.1,1.44);
        m.box(trim,[x-3.738,y+1.92,xz],.061,2.07,.069);
        m.box(trim,[x-3.738,y+2.12,xz],.061,.08,1.43);
      }
      m.box(pine,[x-5.84,y+.805,z+s*2.77],.13,.124,3.61);
      for(const k of [1,2.72,4.45]){
        m.box(pine,[x-5.84,y-1.01,z+s*k],.213,3.79,.23);
        m.box(trim,[x-5.84,y+.93,z+s*k],.29,.12,.316);
      }
      for(const u of [-1.713,1.713]){
        m.box(trim,[x+u,y+1.838,z+s*4.011],1.882,1.766,.131);
        lit.box("#ffd49e",[x+u,y+1.838,z+s*4.092],1.659,1.588,.064);
        m.box(trim,[x+u,y+1.838,z+s*4.129],.094,1.678,.072);
      }
    }
    m.box(pine,[x-3.787,eave+.891,z],.189,1.06,1.08);
    lit.box("#ffcc70",[x-3.91,eave+.891,z],.097,.753,.769);
    m.box(wood,[x+1.8,peak-1,z+2.84],.916,3.37,.816);
    m.box(roof,[x+1.8,peak+.7,z+2.84],1.19,.231,.98);
  }
  return (x:number,z:number)=>cabins.some(c=>Math.abs(c.x-x)<11 && Math.abs(c.z-z)<10 ||
    x>c.tip-5 && x<c.x && Math.abs(c.z-z)<5);
}
