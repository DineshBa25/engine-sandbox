import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { seeded } from "../plan";
import type { City } from "../scenery";
import { baseline, gate, ringRadius, rings, windowSeat } from "./fetch";

const {x,z}=gate;
const cream="#fff1cd",green="#115659",gold="#f6ae34",iron="#25353c",wood="#ac6743";
export const colors=["#ffe146","#5de8f4","#ff7940"];

// Keep the old planting count and RNG sequence, but flank the field rather
// than seeding trees in the running lanes or through the espresso van.
export function planting(i:number) {
  if(i<12) return {x:x+(i%2 ? 1:-1)*(25+(i%3)*10),z:z-10-11*Math.floor(i/2)};
  return {x:x-48+(i-12)*9,z:z-73};
}

function sign(city:City,cx:number,y:number,cz:number,w:number,h:number,name:string,subtitle:string) {
  const map=canvasMap(1024,256,c=>{
    c.fillStyle=green;
    c.fillRect(0,0,1024,256);
    c.strokeStyle=gold;
    c.lineWidth=6;
    c.strokeRect(11,11,1002,234);
    c.fillStyle=cream;
    c.textAlign="center";
    c.font="900 128px sans-serif";
    c.fillText(name,512,145,900);
    c.font="bold 45px monospace";
    c.fillStyle=gold;
    c.fillText(subtitle,512,211,941);
  });
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  panel.position.set(cx,y,cz);
  city.world.add(panel);
}

function espresso(city:City) {
  const {x,z}=windowSeat;
  const box=(c:string,u:number,y:number,v:number,w:number,h:number,d:number)=>
    city.box(c,x+u,y,z+v,w,h,d,true);
  const axle=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
  for(const s of [-1,1]) for(const a of [-1.62,1.91]) {
    for(const [d,w,color] of [[.78,.29,iron],[.447,.31,"#b5c5bc"],[.239,.33,cream]] as const)
      city.part("column",color,x+a,.527,z-1.62+.99*s,d,w,d,true,axle);
  }
  box(green,.62,1.031,-1.62,6.7,.86,2.39);
  box(iron,.62,.489,-1.62,6.47,.256,1.87);
  box(iron,.62,.349,-1.62,6.19,.067,1.81);
  for(const s of [-1,1]) {
    box(iron,.18,.648,-1.62+s*1.148,2.28,.101,.18);
    box(cream,3.555,1.809,-1.62+s*1.106,.045,.68,.046);
    box(iron,2.96,1.207,-1.62+s*1.234,.187,.048,.052);
    box(iron,3.73,1.73,-1.62+s*1.365,.178,.271,.113);
    box(iron,3.73,1.595,-1.62+s*1.226,.044,.041,.28);
  }
  box(cream,0,2.535,-1.62,5.62,.68,2.49);
  box(cream,0,1.33,-1.62,5.54,.104,2.44);
  box("#4c392a",0,1.83,-2.74,5.43,.88,.12);
  box("#2e5663",3.324,1.894,-1.62,1.29,.859,2.18);
  box(cream,3.34,2.37,-1.62,1.42,.13,2.39);
  box(iron,3.95,.73,-1.62,.22,.19,2.57);
  for(const s of [-1,1]) {
    box(cream,s*2.296,1.82,-1.62,.962,.95,2.39);
    box(iron,3.86,1.89,-1.62+s*1.103,.095,.88,.055);
    box(gold,3.31,1.23,-1.62+s*1.202,.31,.123,.04);
    box(cream,.577,1.42,-1.62+s*1.19,6.776,.108,.05);
    for(let i=0;i<4;i++) box(iron,-2.29,1.6+i*.13,-.42,.68,.056,.029);
  }
  box(wood,0,1.305,-.288,3.75,.119,.72);
  for(let i=-7;i<=7;i++) {
    const hue=i%2 ? gold:cream;
    box(hue,i*.28,2.196,.03,.28,.075,1.11);
    box(hue,i*.28,2.105,.55,.28,.147,.085);
  }
  box("#b1362e",1.191,1.582,-.45,.96,.459,.55);
  box("#d4bfa4",1.191,1.699,-.18,.92,.067,.07);
  for(let i=0;i<4;i++) city.part("column",cream,x-1.44+i*.19,1.512,z-.362,.133,.31,.133,true);
  sign(city,x,2.541,z-.364,2.78,.654,"DOG DAYS","ESPRESSO  +  PUP CUPS");
  city.solids.add(x+.63,z-1.62,6.86,2.54,2.89);
  city.solids.add(x,z-.29,3.77,.72,1.36);
  city.shade.building(x+.63,z-1.62,6.86,2.54,2.89);
  city.shade.pool(x,z,7);
}

export function dogPark(city:City) {
  const {box,solids,part}=city;
  espresso(city);
  box("#dcbf90",x-6,.128,z+1.75,12,.073,3.31);
  const turf=canvasMap(1536,1536,c=>{
    const rand=seeded(3121);
    c.scale(48,48);
    for(let i=0;i<16;i++) {
      c.fillStyle=i%2 ? "#88ad57":"#7fa752";
      c.fillRect(0,2*i,32,2);
    }
    for(let i=0;i<15500;i++) {
      c.fillStyle=i%2 ? "#37693459":"#e9ea843d";
      c.fillRect(rand()*32,rand()*32,.024,.06);
    }
    c.translate(16,29.7);
    c.scale(1,-1);
    c.strokeStyle="#f2f2ce";
    c.lineWidth=.084;
    c.strokeRect(-15,-1.7,30,30.6);
    for(const [i,p] of rings.entries()) {
      c.beginPath();
      c.arc(p.x,-p.z,ringRadius,0,Math.PI*2);
      c.fillStyle=colors[i];
      c.fill();
      c.stroke();
      c.fillStyle=green;
      c.font="bold 1.7px sans-serif";
      c.textAlign="center";
      c.save();
      c.translate(p.x,-p.z);
      c.scale(1,-1);
      c.fillText(String(i+1),0,.6);
      c.restore();
    }
    c.fillStyle=cream;
    c.fillRect(-1.4,.4,2.8,.16);
  });
  const grass=new T.Mesh(new T.PlaneGeometry(32,32),new T.MeshLambertMaterial({map:turf}));
  city.floodlight(grass.material,.42);
  city.shade.pool(x,z-16,26,true,.51);
  grass.rotation.x=-Math.PI/2;
  grass.position.set(x,.166,z-16);
  grass.receiveShadow=true;
  city.world.add(grass);

  // Stop the front fence at the sides of the van, not through its wheels.
  function fence(u:number,v:number,length:number,across:boolean) {
    const l=across ? length:.13, w=across ? .13:length;
    for(const h of [.45,1.054]) box(h<1 ? iron:wood,x+u,h,z+v,l,.092,w,true);
    const n=Math.ceil(length/2.5);
    for(let j=0;j<=n;j++) {
      const d=length*(j/n-.5);
      const cx=x+u+(across ? d:0),cz=z+v+(across ? 0:d);
      box(iron,cx,.657,cz,.136,1.066,.136,true);
      box(gold,cx,1.16,cz,.144,.068,.144,true);
    }
    solids.add(x+u,z+v,l,w,1.19);
  }
  for(const s of [-1,1]) {
    part("column",gold,x+s*2.43,.241,z+1.027,.531,.153,.53,true);
    part("column","#70b2b8",x+s*2.43,.317,z+1.027,.475,.028,.475,true);
    fence(16*s,-16,32,false);
    for(const d of [-1,-31]) {
      part("column",iron,x+16*s,3.85,z+d,.144,7.4,.144);
      box(iron,x+s*15.55,7.55,z+d,1.1,.15,.32);
      part("light","#fff4ce",x+s*15.28,7.44,z+d,.56,.066,.31);
      city.shade.pool(x+s*15.28,z+d,16);
    }
    fence(s*8.88,-32,14.24,true);
    if(s>0) fence(8.88,0,14.24,true);
    else {
      fence(-13.48,0,5.04,true);
      fence(-2.81,0,2.1,true);
    }
    box(green,x+s*1.76,1.869,z,.211,3.47,.202);
    solids.add(x+s*1.76,z,.211,.203,3.61);
    box(gold,x+s*1.76,2.284,z,.224,.25,.226,true);
    for(const v of [-6,-15,-24]) {
      const cz=z+v,cx=x+s*17.44;
      box(wood,cx,.538,cz,.62,.098,2.52,true);
      box(wood,cx+s*.29,.964,cz,.07,.37,2.52,true);
      for(const d of [-1,1]) box(iron,cx,.33,cz+d,.51,.42,.075,true);
      solids.add(cx,cz,.68,2.54,1.15);
    }
  }
  box(green,x,3.22,z,4.1,1.07,.211);
  solids.add(x,z,4.12,.22,3.756,2.68);
  sign(city,x,3.22,z+.109,4.05,1.035,"PAWS PARK","PORT ALDER  /  FETCH FIELD");
  for(const [i,p] of rings.entries()) {
    const cx=baseline.x+[2.38,-8.52,8.52][i],cz=baseline.z+p.z;
    part("column",iron,cx,.788,cz,.047,1.26,.047,true);
    box(colors[i],cx+.29,1.299,cz,.61,.32,.035,true);
    solids.add(cx,cz,.063,.064,1.42);
  }
  // Weave poles, jumps and A-frames in the two agility runs.
  for(const s of [-1,1]) {
    const cx=x+s*10.65;
    for(let i=0;i<6;i++) {
      part("column",cream,cx,.796,z-14-i*1.6,.082,1.26,.082,true);
      part("column",green,cx,.92,z-14-i*1.6,.086,.415,.086,true);
      solids.add(cx,z-14-i*1.6,.088,.088,1.43);
    }
    for(const d of [-1,1]) {
      box(green,cx+d,.76,z-9,.114,1.2,.114,true);
      box(gold,cx+d,.239,z-9,.31,.147,.594,true);
      solids.add(cx+d,z-9,.114,.114,1.36);
      part("box",d===s ? gold:green,cx,.79,z-27+d*1.2,1.55,.112,2.676,true,
        new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),d*.459));
    }
    box(cream,cx,.643,z-9,2.06,.08,.085,true);
    solids.add(cx,z-9,2.13,.12,.688);
    solids.add(cx,z-27,1.6,4.88,1.442);
  }
}
