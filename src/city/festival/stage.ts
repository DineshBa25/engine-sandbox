import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { lights, platform, sign, stall } from "../harbor/boardwalk";
import { harbor, pier, soundPier } from "../plan";
import type { City } from "../scenery";
import { desk, stage, stands, type SetTime } from "./show";
import { fireworks } from "./fireworks";
import { footlights } from "./lights";

const ink="#18182b",gold="#ffc25a",teal="#38e8cd",steel="#6f7284",cherry="#fb4960";
const {x,z,floor}=stage;

function screen(city:City) {
  const map=canvasMap(1536,624,c=>{
    c.fillStyle="#201732"; c.fillRect(0,0,1536,624);
    const sun=c.createLinearGradient(0,50,0,515);
    sun.addColorStop(0,"#ffe791"); sun.addColorStop(1,"#fc436e");
    c.fillStyle=sun;
    c.beginPath(); c.arc(768,327,272,0,Math.PI*2); c.fill();
    c.fillStyle="#201732";
    for(let i=0;i<20;i++) c.fillRect(0,337+i*15,1536,i+1);
    for(let i=0;i<6;i++) {
      c.beginPath();
      for(let k=0;k<=1536;k+=4) c.lineTo(k,440+i*23+18*Math.sin(i+k*.012)+11*Math.sin(k*.017));
      c.strokeStyle=["#fc4968","#b74568","#814377","#654883","#465c94","#3e85a5"][i];
      c.lineWidth=9; c.stroke();
    }
    c.textAlign="center"; c.lineWidth=25; c.strokeStyle="#201732"; c.fillStyle="#fff6db";
    c.font="italic 900 190px Georgia,serif";
    c.strokeText("Low Water",768,328,1170); c.fillText("Low Water",768,328,1170);
    c.fillStyle="#201732"; c.fillRect(360,354,816,63);
    c.fillStyle="#ffe699"; c.font="bold 36px monospace"; c.fillText("S O U N D   P I E R    /    L I V E",768,399);
  });
  const display=new T.Mesh(new T.PlaneGeometry(16,6.5),new T.MeshBasicMaterial({map,toneMapped:false}));
  display.position.set(x,5.3,z-4.24);
  city.world.add(display);
}

function truss(city:City,u:number,v:number) {
  for(const dx of [-.26,.26]) for(const dz of [-.26,.26]) city.box(steel,u+dx,5,v+dz,.093,10,.093);
  for(let k=0;k<12;k++) {
    const y=.35+k*.8,s=k%2 ? -.26:.26;
    city.beam(steel,[u-s,y,v+.26],[u+s,y+.8,v+.26],.068);
    city.beam(steel,[u+.26,y,v-s],[u+.26,y+.8,v+s],.068);
  }
}

function soundDesk(city:City) {
  const {box,part,solids}=city;
  const {x,z}=desk;
  box(ink,x,.774,z,3.76,1.1,1.1);
  box(steel,x,1.333,z,3.64,.065,1.045,true);
  for(let i=-10;i<=10;i++) {
    const u=x+i*.162;
    box(ink,u,1.375,z+.125,.019,.012,.47,true);
    box("#f6eac7",u,1.412,z+.146+.16*Math.sin(i*3.45),.11,.08,.062,true);
    for(let j=0;j<3;j++) part("column",j===0 ? ink:"#3b3c4b",u,1.409,z-.43+j*.113,.074,.081,.074,true);
    part("light",i%3 ? teal:cherry,u,1.387,z+.44,.108,.04,.071,true);
  }
  solids.add(x,z,3.76,1.1,1.45);
  city.shade.pool(x,z,7);
}

function market(city:City) {
  platform(city,soundPier.x);
  for(const p of stands) {
    stall(city,p.x,p.z,p.title,p.sub,p.color);
    city.shade.pool(p.x,p.z+1,11);
    for(const s of [-1,1]) {
      const u=p.x+s*2.44;
      city.part("column","#543539",u,2.86,p.z+1.51,.066,1.03,.066,true);
      city.part("light",gold,u,2.3,p.z+1.51,.34,.36,.34,true);
    }
  }
  for(const side of [-1,1]) {
    for(let k=0;k<4;k++) {
      const u=x+side*12.9,v=harbor-8-8*k;
      city.part("column",ink,u,.79,v,.136,1.1,.136,true);
      city.part("column","#ca8853",u,1.322,v,1.14,.072,1.14,true);
      city.part("column",ink,u,.295,v,.66,.105,.66,true);
      city.solids.add(u,v,1.14,1.14,1.39);
    }
    for(const d of [5,21,35,89]) {
      const u=x+side*(d===5 ? 6:21),v=harbor-d;
      city.box(ink,u,3.66,v,.27,7.32,.27);
      city.part("light",gold,u,7.45,v,.39,.31,.39,true);
      city.solids.add(u,v,.28,.28,7.64);
      if(side>0 && d!==5) lights(city,x,v,42,7.2);
    }
    // Aurora-striped windbreaks and lanterns along both edges of the dance floor.
    for(let i=0;i<9;i++) {
      const u=x+side*13.6,v=harbor-42-i*2.5;
      city.box(ink,u,.87,v,.128,1.29,.128,true);
      city.part("light",i%2 ? gold:teal,u,1.59,v,.22,.23,.22,true);
      if(i!==8) for(let k=0;k<3;k++) city.box([ink,"#935174","#119898"][k],u,.635+.3*k,v-1.25,.091,.16,2.5,true);
    }
    city.solids.add(x+side*13.6,harbor-52,.14,20.28,1.7);
  }
  sign(city,"SOUND PIER","LIVE MUSIC    /    STREET FOOD    /    FIREWORKS",ink,x,5.5,harbor-4.74,12.3,2.56);
  for(let i=-13;i<=13;i++) for(const s of [-1,1])
    city.part("light",i%2 ? gold:cherry,x+i*.456,5.5+1.39*s,harbor-4.69,.156,.16,.156,true);
  city.shade.pool(x,harbor-4,15);
}

export function concert(city:City) {
  const {box,part,solids,world}=city;
  market(city);
  soundDesk(city);
  box(ink,x,(floor+pier.deck)/2,z,23,floor-pier.deck,11);
  box("#38354b",x,9.96,z,23.5,.35,11.46);
  box(ink,x,5.6,z-4.44,21.8,8.43,.34);
  screen(city);
  for(const s of [-1,1]) {
    const u=x+s*10.8;
    for(const v of [z+5,z-5]) truss(city,u,v);
    for(const j of [-1,1]) part("light",j===1 ? teal:cherry,u+j*.22,5.62,z+5.33,.104,8.08,.08);
    for(let k=0;k<5;k++) {
      const y=floor+.707+1.45*k;
      box(ink,x+s*9.1,y,z+3.8,1.57,1.42,1.4);
      for(const r of [.58,.47,.16]) part("column",r===.47 ? ink:steel,x+s*9.1,y,z+4.58-r*.09,
        r*2,.095,r*2,true,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));
    }
    for(const dx of [1.65,4.9,7.34]) {
      const u=x+s*dx;
      box(ink,u,floor+.228,z+4.72,1.24,.46,.76,true);
      box(steel,u,floor+.223,z+5.108,1.08,.328,.027,true);
    }
    for(const v of [z+3,z+12,z+20]) city.shade.pool(x+s*5,v,16);
    city.shade.pool(x+s*2,z+2,12);
  }
  solids.add(x,z,23.03,11.04,10.15);
  part("light",gold,x,1.28,z+5.53,22.9,.064,.074);
  part("light",cherry,x,9.93,z+5.76,23.4,.12,.11);

  // A single draw for all spectrum bars; no per-bulb point lights.
  const bars=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),54);
  bars.name="Low Water / LED meters";
  bars.position.set(x,.76,z+5.55);
  bars.boundingSphere=new T.Sphere(new T.Vector3(),12);
  world.add(bars);
  const m=new T.Matrix4(),tint=new T.Color();
  const sky=fireworks(world);
  const light=footlights(city);
  return (set:SetTime)=>{
    for(let i=0;i<bars.count;i++) {
      const h=.068+.684*Math.abs(Math.sin(i*.45+set.beat*.86)*Math.cos(set.beat*Math.PI+i*.36));
      bars.setMatrixAt(i,m.makeScale(.32,h,.066).setPosition((i-26.5)*.41,h*.5-.36,0));
      bars.setColorAt(i,tint.set(h>.63 ? gold:set.track.color));
    }
    bars.instanceMatrix.needsUpdate=bars.instanceColor!.needsUpdate=true;
    sky(set);
    light(set);
  };
}
