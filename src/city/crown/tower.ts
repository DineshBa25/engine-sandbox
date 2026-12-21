import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { model } from "../harbor/model";
import type { City } from "../scenery";
import { crown, coffeeBar, forecourt, liftAt, overlook, stations, type Run } from "./visit";

const {x,z,level:y,rail,core,lift}=crown;
const stone="#ebdfc7",gold="#ebab50",vermilion="#b73322",slate="#213943",wood="#9a552e";
const up=new T.Vector3(0,1,0);
const yaw=(a:number)=>new T.Quaternion().setFromAxisAngle(up,-a);

function sign(city:City,title:string,sub:string,width:number,at:[number,number,number],rotation=0) {
  const map=canvasMap(1024,240,c=>{
    c.fillStyle=slate;
    c.fillRect(0,0,1024,240);
    c.fillStyle=gold;
    c.fillRect(15,14,994,5);
    c.textAlign="center";
    c.font="800 112px sans-serif";
    c.fillStyle=stone;
    c.fillText(title,512,136,950);
    c.fillStyle="#ffbb65";
    c.font="bold 50px monospace";
    c.fillText(sub,512,205,951);
  });
  const panel=new T.Mesh(new T.PlaneGeometry(width,width*240/1024),new T.MeshBasicMaterial({map}));
  panel.position.set(...at);
  panel.rotation.y=rotation;
  city.world.add(panel);
}

function square(city:City) {
  const {box,part,solids}=city;
  const gate=forecourt.z;
  box("#9a8d79",x,.128,z+23,10.2,.028,32);
  for(let i=0;i<8;i++) box(stone,x,.145,z+24+2*i,8.7,.016,.07,true);
  box(slate,x,3.76,gate,8.8,1.95,.58);
  sign(city,"CROWN CENTER","SKY DECK   /   "+y+" M",8.63,[x,3.77,gate+.30]);
  sign(city,"PORT ALDER","TAXI   /   WEST PLAZA",8.63,[x,3.77,gate-.30],Math.PI);
  for(const s of [-1,1]) {
    const u=x+s*4.19;
    box(slate,u,1.54,gate,.42,3,.55);
    part("light",gold,u,1.54,gate+.29,.1,2.23,.04,true);
    solids.add(u,gate,.47,.6,4.75);
    box(gold,x+4.85*s,.149,z+23,.14,.02,32);
    // Sunken reflecting basins and bronze ring sculptures flank the approach.
    const a=x+15*s,b=z+30;
    box(stone,a,.36,b,16,.59,8);
    box("#348894",a,.61,b,15.58,.13,7.58);
    solids.add(a,b,16,8,5);
    for(let i=0;i<3;i++) {
      const mesh=new T.Mesh(new T.TorusGeometry(2.36,.117,8,48),
        new T.MeshStandardMaterial({color:i===1 ? gold:vermilion,metalness:.23,roughness:.38}));
      mesh.position.set(a+(i-1)*2,2.83,b);
      mesh.rotation.y=.38*s*(i-1);
      city.world.add(mesh);
    }
    for(const d of [-1,1]) {
      const tx=x+31*s,tz=z+24*d;
      box(stone,tx,.44,tz,13,.63,16);
      solids.add(tx,tz,13,16,.8);
      for(let j=-1;j<=1;j++) {
        part("column",wood,tx,2.56,tz+j*4.6,.38,4.5,.38);
        part("leaf",j ? "#579374":"#b3763b",tx,5.1,tz+j*4.6,5,5.2,4.8);
      }
    }
  }
}

function viewers(city:City) {
  const {box,part,world}=city;
  const railing=new T.Mesh(new T.CylinderGeometry(rail,rail,1.07,96,1,true,.131,2*Math.PI-.262),
    new T.MeshPhysicalMaterial({color:"#6eb5cd",roughness:.24,opacity:.19,transparent:true,side:T.DoubleSide,depthWrite:false}));
  railing.position.set(x,y+.6,z);
  world.add(railing);
  for(let i=0;i<48;i++) {
    const a=Math.PI*2*i/48;
    const p=overlook(a,rail);
    if(i!==12) box(slate,p.x,y+.59,p.z,.068,1.18,.068,true);
    if(i!==12 && i!==11) {
      const mid=a+Math.PI/48, r=rail*Math.cos(Math.PI/48);
      const at=overlook(mid,r);
      part("box",gold,at.x,y+1.16,at.z,.095,.08,2.94,true,yaw(mid));
      part("box",slate,at.x,y+.055,at.z,.15,.11,2.94,true,yaw(mid));
    }
  }
  for(const {title,angle:a} of stations) {
    const at=overlook(a,21.41);
    part("column",slate,at.x,y+.65,at.z,.16,1.3,.16,true);
    part("column",gold,at.x,y+.06,at.z,.62,.12,.62,true);
    part("column",gold,at.x,y+1.22,at.z,.27,.12,.27,true);
    part("box",slate,at.x,y+1.42,at.z,.53,.32,.62,true,yaw(a));
    for(const s of [-1,1]) {
      const vx=at.x-s*.152*Math.sin(a),vz=at.z+s*.152*Math.cos(a);
      for(const [radius,d,color] of [[.185,.31,gold],[.159,.351,"#166682"],[.135,-.303,"#111c25"]] as const) {
        part("column",color,vx+d*Math.cos(a),y+1.44,vz+d*Math.sin(a),radius,.098,radius,true,
          new T.Quaternion().setFromUnitVectors(up,new T.Vector3(Math.cos(a),0,Math.sin(a))));
      }
    }
    const p=overlook(a,21.29);
    sign(city,title.toUpperCase(),"VIEWPOINT",.92,[p.x,y+1.02,p.z],-Math.PI/2-a);
  }
  const u=coffeeBar.x;
  box(wood,u,y+.54,z,1.16,1.08,6.23,true);
  box(stone,u,y+1.12,z,1.3,.13,6.4,true);
  box(vermilion,u,y+1.45,z+1.7,.78,.59,1.33,true);
  box(slate,u-.41,y+1.53,z+1.7,.07,.22,1.07,true);
  for(let i=0;i<5;i++) part("column",stone,u,y+1.32,z-.62-i*.23,.15,.35,.15,true);
  for(const s of [-1,1]) box(slate,u+.28,y+1.5,z+s*3.14,.13,3,.13,true);
  box(slate,u+.28,y+3,z,.26,1.1,6.54,true);
  sign(city,"ALDER COFFEE","SKY BAR   /   "+y+" M",5.2,[u+.14,y+3,z],-Math.PI/2);
}

export function tower(city:City) {
  const {part,box,beam,solids}=city;
  const disc=(colour:string,height:number,r:number,h:number)=>
    part("column",colour,x,height,z,r*2,h,r*2);
  disc(stone,(y-4)/2,6,y-4);
  for(const s of [-1,1]) for(const d of [-1,1]) {
    beam(stone,[x+s*19,0,z+d*19],[x,y-3,z],3.8);
    solids.add(x+19*s,z+19*d,5.6,5.6,10);
  }
  solids.add(x,z,14,14,y+12);
  for(let i=0;i<4;i++) disc(i===1 ? vermilion:stone,y-10+i*2.6,12+i*3.63,2.6);
  // A true circular walking surface above the coarser structural rings.
  const floor=new T.Mesh(new T.CylinderGeometry(22.72,22.72,1.2,96),
    new T.MeshStandardMaterial({color:"#ceb59a",roughness:.85}));
  floor.position.set(x,y-.6,z);
  city.floodlight(floor.material,.36);
  for(const [dy,r,color] of [[-.78,22.72,"#ffc270"],[7.8,16,"#c0f2ff"],[13,8,"#ff7557"]] as const) {
    const ring=new T.Mesh(new T.TorusGeometry(r,.14,6,80),new T.MeshBasicMaterial({color}));
    ring.position.set(x,y+dy,z);
    ring.rotation.x=Math.PI/2;
    city.world.add(ring);
  }
  city.world.add(floor);
  for(const r of [9.8,15.9,20.6]) {
    const inlay=new T.Mesh(new T.RingGeometry(r,r+.12,96),new T.MeshLambertMaterial({color:wood}));
    inlay.position.set(x,y+.008,z);
    inlay.rotation.x=-Math.PI/2;
    city.world.add(inlay);
  }
  disc("#234455",y+4,core,8);
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/16;
    const p=overlook(a,core);
    part("box",i%4 ? stone:gold,p.x,y+4,p.z,.19,8,.14,true,yaw(a));
  }
  for(const [h,r,l,colour] of [[7.5,16,.84,slate],[8.2,15,1.5,stone],[10.4,11,3.2,vermilion],
    [13,8,2,stone],[16,5,4,slate],[38,1,44,stone]] as const) disc(colour,y+h,r,l);
  for(let i=0;i<6;i++) disc(vermilion,y+19+i*7,1.015,3.5);
  part("light","#ff3525",x,y+60,z,1.16,1.21,1.16);
  solids.add(x,z,46,46,y+2,y-12);
  solids.add(x,z,32,32,y+12,y+7);
  solids.add(x,z,16,16,y+18,y+12);
  solids.add(x,z,2.1,2.1,y+60,y+18);
  // The external lift runs on independent guide rails, clear of every floor.
  for(const s of [-1,1]) {
    const px=x+s*1.93;
    box(stone,px,y/2+2,z+lift,.39,y+4,.57);
    box(slate,px-s*.25,y/2+2,z+lift,.13,y+4,.19);
    solids.add(px,z+lift,.61,.61,y+4);
    for(let h=18;h<y-12;h+=18) {
      box(slate,px,h,z+14.94,.32,.52,18.62);
      beam(stone,[px,h-7,z+5],[px,h,z+lift],.37);
    }
  }
  box(slate,x,y+3.8,z+lift,4.6,1.4,3.7);
  box(wood,x,y-.15,z+22.1,3.15,.3,1.58);
  solids.add(x,z+lift,4,3,y+4);
  city.shade.building(x,z,13,13,y-2);
  square(city);
  viewers(city);
}

export function glassLift(world:T.Group) {
  const group=new T.Group();
  group.name="Crown express";
  world.add(group);
  const cabin=model(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.22});
  cabin.box(slate,[0,-.17,0],3.23,.34,2.94);
  cabin.box(wood,[0,-.019,0],3.16,.04,2.89);
  cabin.box(slate,[0,2.89,0],3.23,.3,2.94);
  cabin.box(stone,[0,2.739,0],2.96,.025,2.67);
  const glass=new T.MeshBasicMaterial({color:"#83cadd",transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide});
  function window(parent:T.Group,px:number,pz:number,angle:number,width:number) {
    const pane=new T.Mesh(new T.PlaneGeometry(width,2.57),glass);
    pane.position.set(px,1.38,pz);
    pane.rotation.y=angle;
    parent.add(pane);
  }
  for(const s of [-1,1]) {
    for(const d of [-1,1]) cabin.box(slate,[s*1.51,1.37,d*1.38],.128,2.74,.135);
    cabin.box(gold,[s*1.44,.96,0],.09,.074,2.8);
    window(group,s*1.51,0,Math.PI/2,2.76);
    for(const end of [-1,1]) {
      const u=s*1.118;
      cabin.box(slate,[u,1.36,end*1.38],.69,2.72,.12);
      cabin.box(gold,[u,1.66,end*1.451],.078,1.7,.046);
    }
  }
  group.add(new T.Mesh(cabin.finish(),material));
  const door=model();
  door.box(slate,[0,.186,0],.795,.372,.069);
  door.box(slate,[0,2.63,0],.795,.225,.069);
  door.box(gold,[0,.95,0],.796,.079,.063);
  for(const s of [-1,1]) door.box(slate,[s*.388,1.36,0],.032,2.71,.068);
  const frame=door.finish();
  const doors=[-1,1].flatMap(s=>[-1,1].map(end=>{
    const leaf=new T.Group();
    leaf.add(new T.Mesh(frame,material));
    window(leaf,0,0,0,.774);
    group.add(leaf);
    return {s,end,leaf};
  }));
  let run:Run|undefined;
  function update(time:number) {
    const {height,open}=liftAt(run,time);
    group.position.set(x,height,z+lift);
    for(const {s,end,leaf} of doors) {
      const opening=height>y/2 ? -1:1;
      leaf.position.set(s*(.398+(opening===end ? .76*open:0)),0,end*1.31);
    }
  }
  update(0);
  return {update,set:(next?:Run)=>{run=next;},get run(){return run;}};
}
