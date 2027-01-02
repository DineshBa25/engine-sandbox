import * as T from "three";
import {airfieldSurface} from "../../aircraft/airfieldSurface";
import { canvasMap } from "../../aircraft/geometry";
import type {Jet} from "../../aircraft/jet/flight";
import type {Passenger} from "../../aircraft/jet/arrivals";
import {entryX} from "../../aircraft/jet/alderArrival";
import {alderTerminal} from "./alderTerminal";
import {model} from "../harbor/model";
import {surface} from "./bayPavement";
import {standDisplay} from "./docking";
import {arrivalExit,exits,jetStand,taxi,tugBay} from "../../aircraft/taxiways";
import type { City } from "../scenery";
import { fieldEdges } from "./fieldEdges";
import { stands } from "./traffic";
import { kiosk, lookout } from "./pattern";
import {airfieldParking} from "../plan";
import {wideStand} from "../../aircraft/alderStand";
import {approach,level} from "../inside/addresses";

const steel="#415166",pale="#eeeeea",amber="#ffbf33",teal="#137d87";

function sign(city:City,x:number,y:number,z:number,text:string,w:number,h:number,bg=steel,reverse=false) {
  const map=canvasMap(768,128,c=>{
    c.fillStyle=bg;
    c.fillRect(0,0,768,128);
    c.fillStyle="#ffffff";
    c.textAlign="center";
    c.font="bold 85px sans-serif";
    c.fillText(text,384,94,694);
    c.fillStyle=amber;
    c.fillRect(0,117,768,11);
  });
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  plate.position.set(x,y,z);
  if(reverse) plate.rotation.y=Math.PI;
  city.world.add(plate);
}

// Backlit faces need to stay readable at night even with the taxi lamp
// off. The runway exit boards face traffic landing on 36. The longer
// destination board faces pilots looking down C, over the nose of a jet.
function directions(city:City){
  function board(text:string,x:number,z:number,across:boolean){
    const w=across ? 5.6:3.7,h=across ? 1.18:.91,y=h/2+.36;
    const map=canvasMap(512,128,c=>{
      c.fillStyle="#ffca32";c.fillRect(0,0,512,128);
      c.fillStyle="#101717";c.font="bold 92px sans-serif";
      c.textAlign="center";
      c.fillText(text,across ? 169:83,97,302);
      const start=across ? 344:159;
      c.fillRect(start,54,456-start,20);
      c.beginPath();
      for(const [a,b] of [[433,14],[488,64],[433,114],[418,98],[455,64],[418,30]])c.lineTo(a,b);
      c.fill();
    });
    const plate=new T.Mesh(new T.PlaneGeometry(w-.08,h-.08),new T.MeshBasicMaterial({map,toneMapped:false}));
    plate.position.set(x+(across ? 0:.12),y,z+(across ? .12:0));
    if(!across)plate.rotation.y=Math.PI/2;
    city.world.add(plate);
    const dx=across ? w:.22,dz=across ? .22:w;
    city.box("#202834",x,y,z,dx,h,dz);
    city.solids.add(x,z,dx,dz,y+h/2);
    for(const side of [-.36,.36]){
      const px=x+side*(across ? w:0),pz=z+side*(across ? 0:w);
      city.box(steel,px,.19,pz,.12,.38,.12,true);
      city.box("#879297",px,.045,pz,.45,.09,.45,true);
    }
  }
  // Clear the widebody wing envelope on 36 and the 738 on the parallel.
  for(const {name,x} of exits)board(name,x+34,taxi.hold-3,false);
  board("D",wideStand.x+wideStand.radius+16,taxi.hold-3,false);
  board("APRON",arrivalExit.x+2,taxi.parallel-24,true);
}

function ramp(city:City) {
  const map=canvasMap(4096,1024,c=>{
    c.scale(4096/580,1024/132);
    c.translate(588,178);
    c.fillStyle="#4c515a";
    c.fillRect(-588,-178,580,132);
    c.fillStyle="#747b80";
    c.fillRect(-588,-178,549,96);
    for(let i=0;i<75;i++) {
      c.fillStyle="#24283459";
      c.fillRect(-588+i*8,-178,.087,132);
      c.fillRect(-588,-178+i*8,580,.09);
    }
    c.strokeStyle=amber;
    c.lineWidth=.28;
    c.beginPath();
    const [a,b]=exits;
    c.moveTo(b.x,taxi.apron);
    c.arcTo(b.x,taxi.parallel,a.x,taxi.parallel,taxi.radius);
    c.arcTo(a.x,taxi.parallel,a.x,taxi.apron,taxi.radius);
    c.lineTo(a.x,taxi.apron);
    c.stroke();
    // Carry the return lane straight past B, with a second lead-in for
    // southbound pilots turning onto B from the north.
    c.beginPath();
    c.moveTo(taxi.minX,taxi.parallel);
    c.lineTo(b.x+taxi.radius,taxi.parallel);
    c.moveTo(b.x-taxi.radius,taxi.parallel);
    c.arcTo(b.x,taxi.parallel,b.x,taxi.apron,taxi.radius);
    c.lineTo(b.x,taxi.apron);
    c.stroke();
    // J1 sits between S05 and S06. The stop mark is for the nose wheels.
    c.save();
    c.translate(jetStand.x,0);
    for(const side of [-1,1]){
      c.beginPath();
      c.moveTo(side*taxi.radius,taxi.parallel);
      c.arcTo(0,taxi.parallel,0,jetStand.stop,taxi.radius);
      c.lineTo(0,jetStand.stop);
      c.stroke();
      c.strokeStyle="#ffedd3";c.lineWidth=.18;
      c.beginPath();c.moveTo(side*jetStand.halfWidth,-84);
      c.lineTo(side*jetStand.halfWidth,-113);c.lineTo(0,-113);c.stroke();
      c.strokeStyle=amber;c.lineWidth=.28;
    }
    c.fillStyle=amber;
    c.fillRect(-3,jetStand.stop-.2,6,.4);
    c.fillRect(-5,-104,10,5);
    c.fillStyle="#17222b";c.font="bold 4px sans-serif";c.textAlign="center";
    c.fillText("J1",-0.06,-100);
    c.restore();
    // Equipment bay on the right of the J1 lead-in.
    c.save();
    c.translate(tugBay.x,tugBay.z);
    c.strokeStyle="#fcf5de";c.lineWidth=.18;
    c.strokeRect(-2.05,-10.1,4.1,10.65);
    c.fillStyle=amber;
    for(const edge of [-2.65,2.65]){
      for(let i=0;i<13;i++)c.fillRect(edge-.28,-9.9+i*.8,.56,.41);
    }
    c.font="bold 1.85px sans-serif";
    c.fillText("TUG",0,2.74);
    c.restore();
    for(const [i,x] of stands.entries()) {
      c.fillStyle="#ffe6ab";
      c.fillRect(x-.124,-108,.248,42);
      c.fillRect(x-2.1,-100.09,4.2,.18);
      c.lineWidth=.152;
      c.strokeStyle="#e8e3ca";
      c.strokeRect(x-7.8,-107,15.6,13.7);
      c.font="bold 2.7px sans-serif";
      c.textAlign="center";
      c.fillText("S"+(i+1).toString().padStart(2,"0"),x+3.62,-90);
    }
    c.fillStyle="#eceade";
    for(let i=0;i<89;i++) c.fillRect(-575+6*i,-116,2.93,.22);
    // Break the old right edge at the parking entrance. Leave the bay
    // markings, stop ends and sign clear all the way to the lookout.
    c.fillRect(-39,-178,.24,106);
    const gate=airfieldParking.z-8,resume=airfieldParking.z+8;
    c.fillRect(-15,-178,.24,gate+178);
    c.fillRect(-15,resume,.24,-72-resume);
    for(let i=0;i<22;i++) c.fillRect(-27,-178+i*5,.19,2);
    // Two visitor bays beside the scope, open toward the vehicle gate.
    c.save();
    c.translate(airfieldParking.x,airfieldParking.z);
    c.lineWidth=.16;c.strokeStyle="#fff9e4";
    c.beginPath();
    for(const x of [-1.7,1.7,5.1]){
      c.moveTo(x,-3.55);c.lineTo(x,3.55);
    }
    c.moveTo(-1.7,3.55);c.lineTo(5.1,3.55);
    c.stroke();
    c.fillStyle="#1b567f";c.fillRect(-1.7,3.8,6.8,1.78);
    c.fillStyle="#ffffff";c.font="bold 1.4px sans-serif";c.textAlign="center";
    c.translate(1.7,4.69);c.rotate(Math.PI);c.fillText("VISITOR",0,.46,6.3);
    c.restore();
  });
  const material=new T.MeshStandardMaterial({map,roughness:.92,side:T.DoubleSide});
  city.shade.receive(material,1,true);
  airfieldSurface(material,city.front,"apron");
  const ground=new T.PlaneGeometry(580,132).rotateX(-Math.PI/2).translate(-298,-.003,-112);
  const tarmac=new T.Mesh(ground,material);
  tarmac.receiveShadow=true;
  city.world.add(tarmac);
  for(const {x} of exits) {
    for(const z of [taxi.hold,taxi.hold+1]) {
      city.box(amber,x,.006,z,19.8,.009,.225);
      for(let j=-6;j<=6;j++) city.box(amber,x+j*1.48,.013,z+2,1,.009,.236,true);
    }
  }
}

function hangar(city:City,x:number,index:number) {
  const {box,part,solids}=city;
  const h=index%2 ? 8.7:10.3;
  const color=[teal,"#af4b31",steel,"",steel,"#a52f35",teal][index];
  const name=["FLIGHT SCHOOL","02   /   MAINTENANCE","03   /   CHARTER","","04   /   AIR TAXI","05   /   RESCUE","AERO CLUB"][index];
  solids.add(x,-146,46,42,h+2.67);
  const doors=[0,20.57,-20.57].map(dx=>approach(x+dx,-123.6,0));
  city.addresses.add({x,z:-146,name,yaw:0,accent:color,entry:doors[0],doors,levels:[level("hangar",.08,h-.8,46,42)]});
  city.shade.building(x,-146,46,42,h+2);
  box("#acbbc2",x,h/2,-146,46,h,42);
  part("roof",steel,x,h+1.37,-146,46.8,2.78,42.84);
  box(color,x,h-.43,-146,46.38,.88,42.46);
  for(const s of [-1,1]) {
    box(steel,x+s*9.05,h*.43,-124.82,17.97,h*.84,.34);
    for(let j=0;j<9;j++) {
      const px=x+s*(j*2+1);
      box("#708596",px,h*.434,-124.58,1.923,h*.811,.17,true);
      box("#223e50",px,h*.602,-124.47,1.73,1.22,.078,true);
      box("#b0dbe5",px,h*.648,-124.422,1.7,.079,.03,true);
    }
    box(pale,x+s*20.57,1.22,-124.83,1.75,2.5,.37,true);
    box(color,x+s*20.57,1.172,-124.62,1.55,2.39,.21,true);
    for(let j=0;j<11;j++) box("#88979f",x+s*23,h*.454,-166+j*4,.34,h*.912,.22,true);
    city.part("light","#fff3c3",x+s*14,h*.936,-124.51,2,.17,.48,true);
    city.shade.pool(x+s*14,-120,16,true);
  }
  sign(city,x,h-.155,-124.39,name,12,1.65,color);
}

function terminal(city:City) {
  const {box,part,solids,shade}=city;
  const x=-276;
  solids.add(x,-146,59,39,11);
  const doors=[1,-1].flatMap(s=>[-4.5,4.5].map(u=>approach(x+u,-146+s*21,s>0 ? 0:Math.PI)));
  city.addresses.add({x,z:-146,name:"Port Alder Terminal",yaw:0,accent:teal,entry:doors[0],doors,
    levels:[level("terminal",.1,5.54,59,39,"Arrivals"),level("terminal",6.21,4.57,59,39)]});
  shade.building(x,-146,59,39,12);
  // Leave a 27 m arrivals bay between the service rooms. The driver's
  // address and solid footprint stay intact. The passenger can see from
  // the apron through the same openings to the Airport Road side.
  const blue="#27516a",closed=model();
  box(blue,x,8.29,-146,59,5.42,39);
  box(blue,-296,2.79,-146,19,5.58,39);
  box(blue,-253,2.79,-146,13,5.58,39);
  for(const s of [-1,1]) {
    const z=-146+s*19.5;
    box(blue,-279.9,2.79,z-.11*s,13.2,5.58,.22);
    box(blue,-264.65,2.79,z-.11*s,10.3,5.58,.22);
    box(blue,entryX,4.27,z-.11*s,3.6,2.62,.22);
    closed.box("#0d2534",[entryX,1.78,z],4.74,3.56,.6);
    for(let i=-11;i<=11;i++) {
      const h=Math.abs(x+i*2.58-entryX)<2 ? 7.44:11;
      box(steel,x+i*2.58,11-h/2,z,.18,h,.28,true);
      box(i%4 ? "#44788c":"#396378",x+i*2.58+1.285,8.31,z,2.35,3.93,.09,true);
      box("#ffefc5",x+i*2.58+1.286,6.5,z+s*.058,2.31,.083,.057,true);
    }
    box(steel,x,5.95,z,59.5,.4,.83);
    box("#e7d2a8",x,4.57,z+s*2.9,60,.42,6.27);
    for(let i=-4;i<=4;i++) {
      part("column",steel,x+7*i,2.26,z+s*5.42,.285,4.54,.285);
      solids.add(x+7*i,z+s*5.42,.34,.34,4.57);
      part("light","#fff3c3",x+7*i,4.26,z+s*4,2.82,.14,.21,true);
      shade.pool(x+7*i,z+s*5,12);
    }
    sign(city,x,9.18,z+s*.31,"PORT ALDER   /   TERMINAL",25.9,2.47,teal,s<0);
    box("#0d2534",x-4.5,1.78,z,4.74,3.56,.6);
  }
  const shutters=surface(city.world,closed);
  box(pale,x,11.24,-146,62.6,.52,41.63);
  for(let i=-3;i<=3;i++) box(steel,x+7.68*i,11.63,-146,6.78,.33,22,true);
  let visit:ReturnType<typeof alderTerminal>|undefined;
  return (p?:Passenger,time=0)=>{
    shutters.visible=!p;
    if(p)visit??=alderTerminal(city.world);
    visit?.(p,time);
  };
}

function tower(city:City) {
  const {part,box,solids,world}=city,x=-538,z=-130;
  solids.add(x,z,9.4,9.4,22);
  city.addresses.add({x,z,name:"Alder Tower",yaw:0,accent:teal,entry:approach(x,z+6,0),
    levels:["Flight dispatch","Weather office","Operations","Chart archive","Briefing","Radar room","Tower cab"].map((title,j)=>
      level(j===6 ? "control":j%2 ? "studio":"library",j===6 ? 23:.18+3.73*j,3.15,j===6 ? 9:6.35,j===6 ? 9:6.35,title))});
  box(teal,x,1.36,z+4.97,1.72,2.72,.14,true);
  box(pale,x+.59,1.21,z+5.06,.06,.58,.094,true);
  solids.add(x,z,15,15,29,22);
  city.shade.building(x,z,10,10,31);
  part("column","#cec9b5",x,11.5,z,9.48,23,9.48);
  box(steel,x,11,z+4.54,3.4,22,.79);
  // Keep the solid collars in the gaps between tower floors.
  for(const y of [3.61,11.07,18.53,22.6,27.24]) {
    const w=y<22 ? 9.73:15;
    part("column",y===18.53 ? amber:steel,x,y,z,w,.46,w);
  }
  part("column","#284d5d",x,24.88,z,13.4,4.12,13.4);
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8;
    box("#dfdfd3",x+6.7*Math.cos(a),25,z+6.7*Math.sin(a),.2,4.13,.2);
  }
  part("column",pale,x,27.71,z,15.51,.58,15.51);
  part("column",steel,x,29.78,z,.45,3.61,.45);
  const scanner=new T.Group();
  for(const [y,h,w,d,color] of [[0,.98,5,.28,pale],[.49,.15,5.05,.34,"#e44b32"],[-.65,.48,.78,.78,steel]] as const) {
    const piece=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    piece.position.y=y;
    scanner.add(piece);
  }
  scanner.position.set(x,31.59,z);
  world.add(scanner);
  for(const d of [-1,1]) {
    part("column",steel,x+d*5,30,z,.136,5,.136);
    part("light","#ff2839",x+d*5,32.55,z,.24,.26,.24);
  }
  return (time:number)=>{scanner.rotation.y=time*1.12;};
}

function groundCrew(city:City) {
  const {box,part,solids}=city;
  for(const [i,x] of stands.entries()) {
    const sx=x-9.73;
    for(const s of [-1,1]) {
      const dx=x+s*6.48;
      box("#242f38",dx,.05,-95,.41,.08,.41,true);
      part("pine","#fa5a25",dx,.316,-95,.35,.632,.35,true);
      part("column",pale,dx,.341,-95,.185,.101,.185,true);
    }
    if(i%3===1) continue;
    box(steel,sx,.362,-101,1.26,.215,2.21,true);
    box(i%2 ? amber:teal,sx,.847,-101,1.147,.81,1.89,true);
    for(const s of [-1,1]) for(const d of [-1,1]) {
      box("#20232a",sx+.599*s,.234,-101+d*.8,.19,.387,.413,true);
      box(steel,sx+.571*s,.951,-101+d*.39,.036,.34,.52,true);
    }
    city.beam(steel,[sx,.332,-100],[sx,.284,-98.74],.059);
    solids.add(sx,-101,1.45,2.24,1.27);
  }
  const {x,z}=kiosk;
  box(teal,x,1.31,z-1.13,6,2.62,.24);
  box(steel,x,.466,z+.686,6,.93,.725);
  box("#bf8550",x,.96,z+.686,6.09,.11,.754);
  for(const s of [-1,1]) {
    box(steel,x+2.91*s,1.48,z+.721,.13,3,.13);
    box(teal,x+2.85*s,.46,z+.611,.3,.91,.79);
  }
  box(teal,x,2.784,z,6.49,.237,3.06);
  box("#f6d2a4",x+1.84,1.33,z+.74,1.23,.62,.56,true);
  part("light","#fff4ba",x,2.61,z+1.08,4.89,.099,.133,true);
  city.shade.pool(x,z+1.46,9);
  sign(city,x,2.81,z+1.544,"PROPELLER COFFEE",5.87,.738,teal);
  solids.add(x,z-1.13,6,.24,2.62);
  solids.add(x,z+.64,6.09,.85,2.92);
  const scope=lookout.x-1.6;
  part("column",steel,scope,.717,lookout.z,.182,1.43,.182);
  box(amber,scope,1.486,lookout.z,.41,.29,.53);
  box(steel,scope,1.467,lookout.z+.219,.454,.319,.143);
  for(const x of [scope-.118,scope+.118]) box("#2a596b",x,1.498,lookout.z+.31,.164,.167,.058,true);
  solids.add(scope,lookout.z,.45,.65,1.62);
}

export function airport(city:City) {
  fieldEdges(city);
  ramp(city);
  directions(city);
  for(let i=0;i<3;i++)hangar(city,-60-i*72,i);
  const arrivals=terminal(city);
  for(let i=4;i<7;i++)hangar(city,-60-i*72,i);
  groundCrew(city);
  const radar=tower(city),display=standDisplay(city);
  return (seconds:number,jet?:Jet,passenger?:Passenger)=>{
    arrivals(passenger,jet?.elapsed);
    radar(seconds);
    display(jet);
  };
}
