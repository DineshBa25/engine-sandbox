import * as T from "three";
import type { City } from "../scenery";
import { model } from "../harbor/model";
import { canvasMap } from "../../aircraft/geometry";
import { shopGlass } from "../weather/shopGlass";
import { line, stops, type Passage } from "./line";

const teal="#00716c",aqua="#22c8b0",ink="#132c3d",steel="#586472",ivory="#f0efe2",amber="#ffbb3d";
const offsets=[-11.17,0,11.17];
const bay=[-4.27,-2.05,2.05,4.27];

function signs(train:T.Group) {
  const displays=stops.map(stop=>new T.MeshBasicMaterial({
    map:canvasMap(1024,128,c=>{
      c.fillStyle="#0d1d29";
      c.fillRect(0,0,1024,128);
      c.fillStyle="#4dfada";
      c.beginPath(); c.arc(70,64,52,0,Math.PI*2); c.fill();
      c.font="bold 81px sans-serif";
      c.fillStyle="#0d1d29"; c.fillText("R",40,92);
      c.fillStyle="#ffd478";
      c.font="bold 86px monospace";
      c.fillText(stop.name.toUpperCase(),160,94,830);
    }),toneMapped:false,
  }));
  const boards:T.Mesh[]=[];
  const sign=new T.PlaneGeometry(2.32,.29);
  function panel(x:number,y:number,z:number,angle:number) {
    const face=new T.Mesh(sign,displays[0]);
    face.rotation.y=angle;
    face.position.set(x,y,z);
    train.add(face);
    boards.push(face);
  }
  for(const side of [-1,1]) {
    panel(side*16.636,2.36,0,side*Math.PI/2);
    panel(side*5.86,2.137,0,side*Math.PI/2);
  }
  for(const x of offsets) panel(x,2.267,-1.592,Math.PI);
  return (trip:Passage)=>{
    for(const board of boards) board.material=displays[stops.indexOf(trip.to)];
  };
}

function carriage() {
  const coach=model(),glass=model(),lights=model();
  coach.box(ink,[0,-.347,0],10.77,.48,2.67);
  coach.box("#556778",[0,-.076,0],10.84,.15,3.07);
  for(let i=-8;i<=8;i++) coach.box("#48545f",[i*.61,.001,0],.018,.01,2.92);
  coach.box(ivory,[0,2.598,0],10.906,.221,3.108);
  coach.box(steel,[0,2.758,0],10.677,.118,2.739);
  for(const s of [-1,1]) {
    coach.box(steel,[s*2.99,2.887,0],2.14,.21,1.83);
    for(let i=-3;i<=3;i++) coach.box(ink,[s*2.99+.24*i,3,0],.106,.019,1.42);
    coach.box(ink,[s*3.341,-.631,0],2.79,.247,2.124);
    for(const t of [-1,1]) {
      coach.box(ivory,[s*5.348,.426,t*.75],.14,.853,1.48);
      coach.box(teal,[s*5.371,.384,t*.75],.139,.456,1.48);
      coach.box(ink,[s*5.37,1.633,t*1.397],.151,1.644,.222);
      coach.box(amber,[s*5.37,1.606,t*1.259],.063,1.593,.05);
      for(const d of [-.77,.77]) coach.add(new T.CylinderGeometry(.335,.335,.16,24),steel,
        [s*3.341+d,-.635,.72*t],new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));
    }
    glass.box(ivory,[s*5.34,1.602,0],.014,1.561,2.612);
    coach.box(ink,[s*5.362,2.429,0],.156,.182,2.99);
    coach.box(ink,[0,2.289,s*1.467],10.89,.441,.126);
    coach.box(amber,[0,.006,s*1.364],1.62,.018,.152);
    coach.box(steel,[0,.006,s*.107],10.66,.012,.016);
    coach.box(teal,[0,2.359,s*1.536],10.871,.194,.041);
    lights.box("#ffefd2",[0,2.469,s*.69],10.01,.064,.13);
    for(const end of [-1,1]) {
      coach.box(ivory,[end*3.116,.391,s*1.462],4.589,.781,.138);
      coach.box(teal,[end*3.116,.399,s*1.537],4.59,.645,.042);
      coach.box(aqua,[end*3.116,.733,s*1.54],4.59,.042,.047);
      coach.box(ink,[end*3.12,.811,s*1.468],4.59,.12,.117);
      for(const u of [.91,3.15,5.314]) coach.box(ink,[end*u,1.442,s*1.472],.164,1.293,.118);
      coach.box(amber,[end*.855,1.14,s*1.396],.039,2.266,.047);
      coach.box(ink,[end*2.87,.279,s*1.157],3.32,.288,.496);
      for(let i=0;i<6;i++) {
        const u=end*(1.433+i*.572);
        const padding=i===5 ? "#12597a":i%2 ? "#007570":"#087069";
        coach.box(padding,[u,.445,s*1.136],.557,.113,.524);
        coach.box(padding,[u,.762,s*1.357],.557,.588,.115);
        coach.box(i===5 ? "#92ddee":aqua,[u,1.05,s*1.357],.558,.033,.113);
        coach.box(steel,[u,.422,s*.848],.554,.036,.066);
      }
      coach.box(amber,[end*2.87,2.098,s*.881],3.94,.056,.059);
      for(const u of [1.11,4.65]) {
        coach.span(amber,[end*u,.02,s*.85],[end*u,2.467,s*.85],.047);
        coach.box(amber,[end*u,2.202,s*1.147],.047,.047,.659);
      }
      for(let i=0;i<4;i++) {
        const u=end*(2+.54*i);
        coach.box(ink,[u,2.011,s*.89],.032,.176,.041);
        for(const t of [-1,1]) coach.span(amber,[u,1.944,s*.89],[u+t*.081,1.822,s*.89],.025);
        coach.box(amber,[u,1.819,s*.89],.178,.03,.033);
      }
    }
    for(const u of bay) glass.box(ivory,[u,1.461,s*1.469],2.105,1.247,.012);
  }
  return {coach:coach.finish(),glass:glass.finish(),lights:lights.finish()};
}

export function riverTrain({world,front}:City) {
  const train=new T.Group();
  train.name="River Line / electric shuttle";
  const base=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,emissive:"#171c1e"});
  const bright=new T.MeshBasicMaterial({vertexColors:true});
  const window=shopGlass(new T.MeshPhysicalMaterial({color:"#aacadb",opacity:.136,transparent:true,depthWrite:false}),front);
  const destination=signs(train);
  const {coach,glass,lights}=carriage();
  const doors=[new T.Group(),new T.Group()];
  const leaf=model();
  leaf.box(aqua,[0,1.035,0],.831,2.07,.059);
  leaf.box(ink,[0,1.388,0],.681,1.04,.066);
  leaf.box("#3b6578",[0,1.39,0],.595,.957,.069);
  leaf.box(amber,[0,.661,0],.83,.095,.067);
  const panel=leaf.finish();
  const link=model();
  for(let i=-3;i<=3;i++) link.box(i%2 ? steel:ink,[i*.052,1.217,0],.053,2.52,i%2 ? 2.677:2.624);
  const joint=link.finish();
  const red=new T.MeshBasicMaterial({color:"#ff3022"}),white=new T.MeshBasicMaterial({color:"#fffada"});
  const head=new T.BoxGeometry(.062,.158,.48);
  const ends:{s:number;lamp:T.Mesh}[]=[];
  for(const u of offsets) {
    for(const mesh of [new T.Mesh(coach,base),new T.Mesh(glass,window),new T.Mesh(lights,bright)]) {
      mesh.position.x=u;
      train.add(mesh);
    }
    for(const [i,group] of doors.entries()) {
      const leaf=new T.Mesh(panel,base);
      leaf.position.set(u+(i ? .415:-.415),0,-1.544);
      group.add(leaf);
      const fixed=leaf.clone();
      fixed.position.z=1.544;
      train.add(fixed);
    }
  }
  for(const s of [-1,1]) {
    const bridge=new T.Mesh(joint,base);
    bridge.position.x=s*5.585;
    train.add(bridge);
    for(const t of [-1,1]) {
      const lamp=new T.Mesh(head,white);
      lamp.position.set(16.638*s,.685,t*1.025);
      ends.push({s,lamp});
      train.add(lamp);
    }
  }
  for(const s of [-1,1]) {
    const nose=model();
    nose.box(ink,[16.611*s,2.36,0],.043,.346,2.41);
    nose.box(steel,[16.524*s,-.207,0],.19,.375,2.815);
    nose.box(ink,[16.592*s,-.325,0],.095,.148,2.725);
    nose.box(steel,[16.638*s,-.265,0],.157,.132,.409);
    for(const side of [-1,1]) {
      nose.box(ink,[16.604*s,.677,.995*side],.023,.218,.598);
      for(let i=0;i<4;i++) nose.box(ink,[16.617*s,.26+.045*i,.878*side],.02,.029,.672);
      nose.span(ink,[16.54*s,.848,side*.23],[16.54*s,1.146,side*.65],.025);
      nose.span(steel,[16.54*s,1.028,side*.23],[16.54*s,1.246,side*1.12],.023);
    }
    train.add(new T.Mesh(nose.finish(),base));
  }
  train.add(...doors);
  world.add(train);
  function update(p:Passage) {
    train.position.set(p.x,line.deck,p.z);
    destination(p);
    for(const {lamp,s} of ends) lamp.material=s===p.dir ? white:red;
    doors[0].position.x=-.81*p.open;
    doors[1].position.x=.81*p.open;
  }
  return {update,train,doors};
}
