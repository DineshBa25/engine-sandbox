import * as T from "three";
import {seeded,type obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";
import type {sprays} from "./foliage";
import {pickingTrees,yards} from "./farmGround";

// All stations are relative to the first farmyard, including the two
// end points of the shortcut from the last flag to the first apple.
export const standSite={x:29,z:.15};
export const arbor={x:32.06,z:-2.24,half:1.24,run:.63,top:2.65};
const {x,z,half,run,top}=arbor;
const end=39.82,drop=pickingTrees[0].z-z;
export function pickingPath(u:number){
  return z+drop*T.MathUtils.smoothstep(u,x,end);
}

export const pathSection=`
  float t=clamp((yardPoint.x-${x})/${(end-x).toFixed(4)},0.,1.);
  float slope=${(6*drop/(end-x)).toFixed(4)}*t*(1.-t);
  float line=abs(yardPoint.y- (${z})- (${drop.toFixed(4)})*smoothstep(0.,1.,t));
  float shortcut=max(line*inversesqrt(1.+slope*slope)-.71,abs(yardPoint.x-35.43)-4.71);
`;

const lens={x:x-run-.184,y:1.723};
export const arborLight=`
  float trellisLight(vec3 p){
    vec3 d=vec3(p.x-${lens.x.toFixed(4)},p.y-${lens.y},abs(p.z- (${z}))-${half});
    float r=dot(d,d);
    return (1.-smoothstep(5.,14.,r))*(1.-smoothstep(.02,.7,d.y))*1.39/(r+.47);
  }
`;

// Both side panels support the runners. The player can walk between
// them, and can see the first tree and the gate through the lattice.
export function gardenArbor(b:Batch,solids:ReturnType<typeof obstacles>,lamp:Lamp){
  const yard=yards[0],timber="#89613d",rail="#a87141",iron="#273630";
  const pos=(u:number,h:number,v:number):[number,number,number]=>[u-standSite.x,h,v-standSite.z];
  for(const side of [-1,1]){
    const v=z+side*half;
    solids.add(yard.x+x,yard.z+v,2*run+.18,.2,yard.level+top);
    for(const u of [x-run,x+run]){
      b.box(timber,pos(u,1.233,v),.156,2.76,.156);
      b.box(iron,pos(u,.076,v),.18,.34,.18);
      b.box("#c59151",pos(u,.241,v),.182,.036,.182);
      b.span(timber,pos(u,1.98,v),pos(u,top,v-.51*side),.098);
    }
    for(const h of [.32,1.89,top-.12])
      b.box(rail,pos(x,h,v),h>2 ? 1.98:1.16,h>2 ? .17:.096,.123);
    for(let i=-2;i<=2;i++)b.box(timber,pos(x+.213*i,1.105,v),.037,1.51,.035);
    for(let i=1;i<=6;i++)b.box(rail,pos(x,.32+.225*i,v+side*.035),1.11,.037,.036);
    // Bracket, glazed lantern and pitched cap on the face of each post.
    b.box(iron,pos(lens.x+.081,lens.y-.114,v),.254,.046,.138);
    b.box("#ffd688",pos(lens.x,lens.y,v),.14,.201,.14);
    for(const i of [-1,1])for(const j of [-1,1])
      b.box(iron,pos(lens.x+i*.074,lens.y,v+j*.074),.017,.22,.017);
    b.box(iron,pos(lens.x,lens.y+.114,v),.201,.036,.201);
    b.addOwned(new T.ConeGeometry(.163,.104,4).rotateY(Math.PI/4),iron,pos(lens.x,lens.y+.182,v));
    lamp(-yard.z-v,yard.x+lens.x,yard.level+lens.y,"#ffe4a9",.55);
  }
  for(let i=-2;i<=2;i++){
    b.box("#a87143",pos(x+i*run/2,top+.033,z),.111,.14,3.07);
  }
  solids.add(yard.x+x,yard.z+z,1.38,3.07,yard.level+top+.1,yard.level+top-.04);
}

// One root survey drives the grass, rose canes and their contact shade.
export function pathPlants(plant:(u:number,v:number,h:number,bloom:boolean)=>void){
  const rng=seeded(3909);
  for(const side of [-1,1]){
    for(let i=0;i<98;i++){
      const u=31.12+i*.077;
      const slope=(pickingPath(u+.02)-pickingPath(u-.02))/.04;
      const d=(.974+.52*rng())*side/Math.hypot(1,slope);
      const a=u-d*slope,v=pickingPath(u)+d;
      if(a>38.88 || v< -9.48 || a<30.99)continue;
      const wave=.5+.5*Math.sin(u*2.73+side);
      plant(a,v,.246+.19*rng()+wave*.21,i%6===1 || i%5===3);
    }
  }
}

export function trainRoses(brush:ReturnType<typeof sprays>){
  const rng=seeded(19316);
  pathPlants((u,v,h,flower)=>{
    brush.tuft(flower ? 5:4,u,-.123,v,h*1.43,h,rng()*3,"#f9edcb",2);
  });
  function leaves(u:number,h:number,v:number,w:number,i:number){
    brush.tuft(i%3===1 ? 3:2,u,h,v,w,.77*w,i*.83,i%3 ? "#e4ffed":"#ffcfdf");
    if(i%4===0)brush.tuft(3,u-.083,h+.21*w,v,w*.76,w*.58,i,"#ffbede",2);
  }
  for(const side of [-1,1]){
    const v=z+side*half;
    for(let i=0;i<19;i++){
      const u=x+.43*Math.sin(i*.23+side);
      leaves(u,-.13+.141*i,v+side*.105*Math.cos(i*1.12),.482+.23*rng(),i);
    }
  }
  for(let i=0;i<46;i++){
    const v=z-1.49+2.98*rng();
    const h=top-.15-.32*Math.pow(Math.abs(v-z)/1.5,2)*rng();
    leaves(x+1.68*(rng()-.5),h,v,.45+.35*rng(),i);
  }
}
