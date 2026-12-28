import * as T from "three";
import {apronZ,claim,closestDoor,entryX,rank,streetZ} from "../../aircraft/jet/alderArrival";
import {belt,type Passenger} from "../../aircraft/jet/arrivals";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {airStairs} from "./airStairs";
import {surface,type Batch} from "./bayPavement";
import {luminous,windows} from "./boardingBridge";
import {reclaim,sign} from "./concourse";

const teal="#097983",birch="#c58952",navy="#173143",cream="#f0e6d4",steel="#718695";
const hallX=-273,span=27;

function litInterior(root:T.Group,b:Batch){
  const shell=surface(root,b);
  shell.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",
      "totalEmissiveRadiance+=.32*diffuseColor.rgb;");
  };
}

function portals(parent:T.Group,b:Batch,light:Batch){
  const panels:T.Group[]=[];
  for(const z of [apronZ,streetZ]){
    const air=z===apronZ;
    const portal=new T.Group();parent.add(portal);
    portal.position.set(entryX,0,z);
    for(const side of [-1,1]){
      const frame=model(),glass=model();
      const leaf=new T.Group();portal.add(leaf);panels.push(leaf);
      for(const edge of [-.826,.826])frame.box(steel,[edge,1.498,0],.057,2.815,.091);
      for(const h of [.18,2.85])frame.box(navy,[0,h,0],1.71,.16,.105);
      for(const h of [.86,1.322])frame.box(teal,[0,h,0],1.67,.067,.061);
      for(let j=-4;j<=4;j++)frame.box(cream,[j*.175,1.389,0],.128,.034,.059);
      glass.box("#7cc6d7",[0,1.505,0],1.64,2.62,.024);
      litInterior(leaf,frame);
      windows(leaf,glass);
      b.box(steel,[entryX+side*1.77,1.51,z],.131,3,.82);
      b.box(navy,[entryX+side*2.94,1.62,z],2.2,3.22,.75);
      light.box("#f7e6bd",[entryX+side*1.82,1.66,z],.044,2.51,.852);
    }
    b.box(navy,[entryX,3.324,z],5.74,.862,.99);
    b.box(steel,[entryX,.055,z],3.57,.11,.84);
    sign(portal,[0,3.34,.5],5.62,.787,air ? "↑   Arrivals   /   Port Alder":"↑   Exit   /   Airport Road","",0);
    sign(portal,[0,3.34,-.5],5.62,.787,air ? "J1   /   Alder Air   ↑":"↑   Port Alder   /   Terminal","",Math.PI);
  }
  return (p:Passenger)=>{
    for(const [i,leaf] of panels.entries()){
      const open=leaf.parent!.position.z===closestDoor(p.z) ? p.panels:0;
      leaf.position.x=(i%2 ? 1:-1)*(.855+1.7*open);
    }
  };
}

// Contact darkening belongs to the floor, even when the aircraft's
// short-range shadow map is outside the building.
function contacts(root:T.Group){
  const map=canvasMap(span*20,39*20,c=>{
    c.scale(20,20);
    c.translate(span/2-hallX,19.5-claim.z);
    c.fillStyle=c.shadowColor="#102234";
    c.shadowBlur=14;
    c.beginPath();c.roundRect(claim.x-2.17,claim.z-8.17,4.34,16.34,2.17);c.fill();
    c.fillRect(-266,-149.4,1.31,6.8);
    c.fillRect(-262.8,-149.8,.42,7.6);
    for(const s of [-1,1]){
      c.fillRect(-264.94,claim.z+11*s-1.8,.85,3.6);
      c.fillRect(hallX+s*span/2-.47,apronZ-39,.94,39);
      for(const z of [-14,-8,8,14]){
        c.beginPath();c.arc(entryX+s*4.28,claim.z+z,.46,0,2*Math.PI);c.fill();
      }
    }
  });
  const shade=new T.Mesh(new T.PlaneGeometry(span,39),new T.MeshBasicMaterial({
    map,opacity:.49,transparent:true,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.position.set(hallX,.108,claim.z);
  root.add(shade);
}

function fittings(root:T.Group,b:Batch,light:Batch){
  b.box("#c4bdb0",[hallX,.046,claim.z],span,.106,39);
  b.box(cream,[hallX,5.585,claim.z],span,.09,39);
  for(let i=-12;i<=12;i++)b.box("#969794",[hallX+i,.099,claim.z],.013,.003,38.8);
  for(let i=-19;i<=19;i++)b.box("#969794",[hallX,.099,claim.z+i],span,.003,.013);
  for(const side of [-1,1]){
    b.box("#2d4e59",[entryX+side*1.61,.103,claim.z],.172,.004,38.21);
    b.box("#c38b54",[entryX+side*1.46,.103,claim.z],.037,.004,38.21);
    const x=hallX+side*(span/2-.088);
    b.box(cream,[x,2.78,claim.z],.18,5.51,39);
    b.box(teal,[x-side*.128,1.5,claim.z],.11,2.9,38.9);
    for(let i=-54;i<=54;i++)b.box(birch,[x-side*.21,2.828,claim.z+i*.35],.12,5.32,.143);
    for(const dz of [-14,-8,8,14]){
      const z=claim.z+dz;
      b.addOwned(new T.CylinderGeometry(.32,.32,5.49,16),cream,[entryX+side*4.28,2.81,z]);
      for(const y of [.29,5.33])b.addOwned(new T.CylinderGeometry(.34,.34,.35,16),steel,[entryX+side*4.28,y,z]);
    }
  }
  for(let i=-9;i<=9;i++){
    const z=claim.z+2*i;
    b.box(steel,[hallX,5.468,z],span,.157,.081);
    if(i%2)continue;
    for(const x of [-283,-277,-271,-265]){
      light.box("#ffefcf",[x,5.362,z],4.63,.058,.22);
      b.box(cream,[x,5.411,z],4.78,.105,.327);
    }
  }
  for(const s of [-1,1]){
    const z=claim.z+11*s;
    b.box(navy,[entryX,3.68,z],5.4,1.04,.145);
    for(const side of [-1,1])b.box(steel,[entryX+side*2.15,4.84,z],.055,1.4,.055);
    sign(root,[entryX,3.68,z+.081],5.36,1,s>0 ? "←   Baggage claim":"↑   Exit",s>0 ? "Gannet Bay     /     Belt 1":"Airport Road    •    Taxi rank",0);
    sign(root,[entryX,3.68,z-.081],5.36,1,"↑   Stand J1","Alder Air    /    Gannet Bay",Math.PI);
    for(let i=-2;i<=2;i++){
      const at=z+i*.685;
      b.box(navy,[-264.55,.534,at],.548,.121,.617);
      b.box(teal,[-264.286,.877,at],.098,.769,.617);
      b.box(steel,[-264.56,.724,at-.322],.487,.047,.056);
      b.box(steel,[-264.451,.583,at-.322],.058,.307,.054);
      b.box(steel,[-264.55,.28,at],.117,.36,.126);
      b.box(steel,[-264.55,.134,at],.61,.071,.09);
    }
  }
  b.box(navy,[-265.35,.649,-146],1.06,1.12,6.8);
  b.box(cream,[-265.35,1.228,-146],1.23,.083,7);
  for(let i=-22;i<=22;i++)b.box(birch,[-265.9,.67,-146+i*.15],.069,1.026,.102);
  for(const z of [-144.6,-147.4]){
    b.box(steel,[-265.24,1.408,z],.083,.287,.067);
    b.box(navy,[-265.24,1.655,z],.11,.391,.721);
    light.box("#6abdc3",[-265.179,1.655,z],.014,.343,.659);
    b.box(teal,[-265.48,.59,z],1.02,.108,2.42);
  }
  b.box(teal,[-262.54,2.799,-146],.3,5.48,7.5);
  sign(root,[-262.705,2.92,-146],6.12,1.71,"PORT ALDER","Information   /   Ground transport",-Math.PI/2,teal);
}

function walkway(root:T.Group,b:Batch,lights:Batch){
  // Connect to the existing two-metre walkway through the perimeter fence.
  b.box("#bab7ad",[-273.5,.025,-171.75],9,.068,12.56);
  for(const x of [-277.65,-269.35]){
    for(const z of [-173.42,-176.67]){
      b.addOwned(new T.CylinderGeometry(.113,.15,.922,12),steel,[x,.51,z]);
      lights.addOwned(new T.CylinderGeometry(.123,.123,.163,12),"#ffedbd",[x,.836,z]);
    }
  }
  const x=rank.x+2.12;
  b.box(steel,[x,1.455,-204.39],.137,2.91,.135);
  b.box(navy,[x,2.54,-204.39],2.09,.854,.113);
  sign(root,[x,2.54,-204.329],2.03,.811,"TAXI","Airport Road",0);
  sign(root,[x,2.54,-204.451],2.03,.811,"Terminal","J1   ↑",Math.PI);
  for(const z of [-122,-169])for(const side of [-1,1])
    b.box(cream,[entryX+side*1.104,.013,z],.072,.021,6.43);
}

export function alderTerminal(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const b=model(),light=model(),slides=portals(root,b,light);
  fittings(root,b,light);
  contacts(root);
  litInterior(root,b);
  walkway(root,b,light);
  surface(root,b);
  luminous(root,light);
  const carousel=new T.Group();root.add(carousel);
  carousel.rotation.y=Math.PI/2;
  carousel.position.set(claim.x-belt.z,.1,claim.z+belt.x);
  const luggage=reclaim(carousel,b);
  litInterior(carousel,b);
  sign(carousel,[belt.x,2.92,belt.z+.001],5.3,1.38,"01    Gannet Bay","ALDER AIR    •    J1",0);
  const stairs=airStairs(root);
  return (p:Passenger|undefined,seconds:number)=>{
    root.visible=!!p?.alder;
    if(!p?.alder)return;
    stairs(p.alder,p.extension);
    slides(p);
    luggage(p,seconds);
  };
}
