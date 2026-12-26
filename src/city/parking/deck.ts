import * as T from "three";
import {apron,turn,lane,near,run,rise,rampFall,endWall,kiosk,floorName,privateWings,type Garage} from "./sites";
import {spaces,type Occupant} from "./locator";
import {wayfinding} from "./wayfinding";
import {annex,hasWash} from "./sites";
import {gardenFront} from "./verger/architecture";
import {starPortal} from "./aurora/hall";
import {alleyFront} from "./rialto/hall";
import {grillFront} from "./ember/hall";
import {diveFront} from "./tidewater/salon";
import {atelierFront} from "./atelier/architecture";
import {jazzFront} from "./jazz/architecture";
import {autoWash} from "./wash";
import {reefFront} from "./reef/tunnel";
import {vaultFront} from "./reserve/portal";
import {vacancyBoard} from "./occupancy";
import {paymentTerminal} from "./terminal";
import {liftCab} from "./liftCab";
import {collection} from "./collection";
import {stone} from "./court/inlay";
import {guides} from "./guides";
import {openDeck} from "./terrace";
import {services,chargePost} from "./equipment";
import {kit,sand,charcoal,ivory,cedar,gold,type Kit} from "./kit";

function ramp({b,lit,g,level,sign}:Kit) {
  const direction=level%2 ? 1:-1;
  const v=direction>0 ? 0:turn;
  const road=direction>0 ? 0:run;
  const at=(s:number,y:number,d:number):[number,number,number]=>[road+direction*s,(g.above ? -1:1)*(rise-rampFall(s))+y,v+d];
  for(let i=0;i<run;i++){
    const strip=(color:string,y:number,d:number,w:number)=>{
      const a=at(i,y,d-w/2),c=at(i,y,d+w/2),e=at(i+1,y,d-w/2),f=at(i+1,y,d+w/2);
      b.faces(color,[a,c,e,e,c,f]);
    };
    strip("#484f55",0,0,lane*2);
    strip("#303840",-.21,0,lane*2);
    if(i%3!==2)strip("#ffbf5c",.012,0,.088);
    for(const s of [-1,1]) {
      strip(sand,.013,s*(lane-.34),.084);
      b.span(charcoal,at(i,.29,s*(lane-.08)),at(i+1,.29,s*(lane-.08)),.162);
      lit.span(ivory,at(i,.407,s*(lane-.079)),at(i+1,.407,s*(lane-.079)),.034);
      if(i%2===0)b.box(g.accent,at(i,.154,s*(lane-.09)),.144,.32,.15);
      if(g.above){
        b.span(g.accent,at(i,1.1,s*lane),at(i+1,1.1,s*lane),.083);
        if(i%2===0)b.box(charcoal,at(i,.51,s*lane),.101,1.207,.096);
        b.faces(charcoal,[at(i,0,s*lane),at(i,-.21,s*lane),at(i+1,0,s*lane),
          at(i+1,0,s*lane),at(i,-.21,s*lane),at(i+1,-.21,s*lane)]);
      }
    }
  }
  if(g.above)return;
  for(const side of [-1,1]) {
    const z=v+side*(lane+.089);
    b.box(g.private ? "#514439":"#535f68",[run/2,rise/2,z],run,rise,.18);
    if(level>1)b.box("#495562",[run/2,rise*1.5,z],run,rise,.18);
  }
  // Close the end below the crest and the drop beyond the landing.
  b.box(charcoal,[road,rise/2,v],.23,rise,lane*2);
  sign(road-direction*.131,2.19,v,4.6,1.15,-direction*Math.PI/2,
    g.private ? "GALLERY":"B"+level,g.private ? g.name.toUpperCase():"LIFT   /   PAY STATION");
  if(level>1) {
    b.box(charcoal,[run-road,rise*1.5,v],.26,rise,lane*2);
    for(let i=-7;i<=7;i++)b.span(gold,[run-road+direction*.14,.26+rise,v+i*.49],[run-road+direction*.14,.93+rise,v+i*.49+.28],.13);
  }
}

function slabs({b,g,level}:Kit) {
  const far=endWall(g);
  const paint=g.private ? "#423b38":"#59636b";
  const ceiling=rise-(level===1 ? .528:.24);
  const slab=(u:number,v:number,l:number,w:number)=>{
    b.box(paint,[u,-.107,v],l,.214,w);
    if(!g.above && level===1)b.box("#303a40",[u,ceiling+.083,v],l,.166,w);
  };
  for(const side of [-1,1]) {
    const u=side<0 ? -apron:run+apron;
    slab(u-side*apron/2,(near+far)/2,apron,far-near);
  }
  const centre=run/2;
  slab(centre,(near-lane)/2,run,-lane-near);
  slab(centre,turn/2,run,turn-2*lane);
  slab(centre,(far+turn+lane)/2,run,far-turn-lane);
  // The last deck has no outgoing ramp: fill the unused opening.
  if(!g.above && level===1)b.box("#303a40",[centre,ceiling+.083,turn],run,.166,lane*2);
  if(level===g.levels)b.box(paint,[centre,-.107,level%2 ? turn:0],run,.214,lane*2);
}

function showroom({b,lit,g,level,sign}:Kit) {
  const far=endWall(g),centre=run/2;
  const ceiling=rise-(level===1 ? .528:.24);
  for(const side of [-1,1]) {
    const u=side<0 ? -apron:run+apron;
    const room=annex(g,level);
    const portals=side<0 ? []:g.private ? privateWings:room ? [room]:[];
    function wall(a:number,c:number) {
      b.box(g.private ? "#6d5444":"#c1c3bf",[u,rise/2,(a+c)/2],.32,rise,c-a);
      b.box(charcoal,[u-side*.184,.418,(a+c)/2],.06,.836,c-a);
      b.box(g.accent,[u-side*.207,1.23,(a+c)/2],.046,.372,c-a);
    }
    let start=near;
    for(const portal of portals){
      wall(start,portal.centre-portal.door);
      start=portal.centre+portal.door;
    }
    wall(start,far);
    for(let j=near+1;j<far;j+=2.2) {
      if(portals.some(portal=>Math.abs(j-portal.centre)<portal.door+1.12))continue;
      if(g.private && side>0 && Math.abs(j)<5.31)continue;
      if(g.private)for(let n=0;n<7;n++)
        b.box(cedar,[u-side*.213,2.888,j+.306*n-.88],.21,2.67,.141);
      lit.box(ivory,[u-side*.274,2.053,j],.074,3.42,.055);
    }
    if(g.private && side<0)for(const v of [0,turn]){
      b.box(charcoal,[u+.32,2.374,v],.21,1.821,7.12);
      sign(u+.435,2.374,v,6.94,1.73,Math.PI/2,v===0 ? "EXIT":"COLLECTION   /   08",
        v===0 ? "RIDGE ROAD":"EXHIBITIONS    01  -  03");
    }
    const z=side<0 ? near:far;
    b.box(charcoal,[run/2,rise/2,z],run+2*apron,rise,.348);
    b.box(g.accent,[run/2,1.613,z-side*.186],run+2*apron,.47,.104);
    lit.box(ivory,[run/2,3.83,z-side*.234],run+2*apron,.069,.081);
  }
  for(let j=-3;j<=3;j++){
    const x=centre+7.26*j;
    for(const v of [-8,8,24]) {
      if(g.private && v>0 && j<=2)continue;
      b.box(charcoal,[x,ceiling-.17,v],.6,.28,6.16);
      for(const d of [-1,1])lit.box(ivory,[x+d*.181,ceiling-.318,v],.087,.046,5.84);
    }
    for(const z of [0,turn]){
      if(g.private && z===turn && j<=2)continue;
      if(g.private && j===3)continue;
      if(Math.abs(j)<2 && level>1)continue;
      if(level===1 && z===0 && Math.abs(j)<2)continue;
      lit.box(ivory,[x,ceiling-.16,z],.183,.061,5.8);
    }
  }
  if(!g.private)for(const z of [-6.16,6.16,22.16]){
    for(const k of [-1,1]) {
      b.add(new T.CylinderGeometry(.071,.071,run+apron*2,8).rotateZ(Math.PI/2),
        k<0 ? "#ab3c2e":"#6a7880",[centre,ceiling-.131,z+.268*k]);
    }
  }
}

function bays(k:Kit) {
  const {b,lit,g,level}=k;
  const row=spaces(g,level);
  for(const {u,v,side,charging} of row) {
    b.box(charging ? "#376860":g.private ? "#665a50":"#707780",[u,.002,v],3.48,.012,6.994);
    if(charging)chargePost(k,u);
    for(const s of [-1,1]){
      b.box(g.private ? gold:sand,[u+s*1.738,.016,v],.068,.014,6.964);
      b.box(charcoal,[u+s*.631,.084,v+side*2.471],.683,.158,.236);
      b.box("#edb747",[u+s*.631,.171,v+side*2.471],.547,.027,.24);
    }
    const back=v+side*3.31;
    if(g.above){
      b.box(charcoal,[u,.754,back],2.33,.617,.14);
      continue;
    }
    b.box(g.private ? cedar:"#84939b",[u,2.005,back],3.49,3.797,.177);
    b.box(charcoal,[u,2.963,back-side*.119],2.62,.61,.09);
    for(const d of [-1.59,1.59]) lit.box(ivory,[u+d,2.229,back-side*.124],.055,2.875,.079);
    b.box(charcoal,[u,4.112,v],3.42,.208,5.908);
    for(const d of [-1,1]) {
      lit.box(ivory,[u+d*1.433,3.999,v],.071,.043,5.689);
      lit.box(ivory,[u,3.999,v+d*2.811],2.931,.043,.071);
    }
  }
  return vacancyBoard(k,row);
}

function payStation(k:Kit) {
  const {b,g,level,sign}=k;
  const {v}=kiosk;
  b.box(charcoal,[13,3.13,v-1.866],3.42,.73,.196);
  if(g.above && level===g.levels)b.box(charcoal,[13,3.488,v+.711],.169,.206,5.415);
  else for(const s of [-1,1])b.box(charcoal,[13+s*1.188,3.885,v-1.866],.058,.859,.06);
  sign(13,3.13,v-1.974,3.335,.691,Math.PI,floorName(g,level)+"   /   LIFT",g.above ? "PAY STATION    /    STREET":"PAY STATION    /    LOBBY");
  sign(13,3.13,v-1.759,3.335,.691,0,floorName(g,level)+"   /   PARKING",g.above && level===g.levels ? "CITY    /    LOOKOUT":"EXIT    /    FOLLOW RAMP");
  for(let i=0;i<8;i++)b.box(sand,[13,.009,21.672+.853*i],2.994,.016,.39);
  for(const x of [11.294,14.706])b.box(g.accent,[x,.009,26.897],.086,.017,11.633);
  return paymentTerminal(k);
}

export function deck(g:Garage,level:number) {
  const k=kit(g,level);
  slabs(k);
  const indicators=bays(k);
  const directory=wayfinding(k);
  function occupy(parked?:Occupant){
    indicators(parked?.n===level ? parked.bay:undefined);
    directory?.(parked);
  }
  ramp(k);
  if(g.above)openDeck(k);
  else {
    showroom(k);
    guides(k);
    const room=annex(g,level);
    if(room)({Tea:gardenFront,Paint:atelierFront,Jazz:jazzFront,Reef:reefFront,Vault:vaultFront,
      Stars:starPortal,Bowl:alleyFront,Grill:grillFront,Dive:diveFront})[room.stop](k);
    if(!g.private)services(k);
  }
  const gallery=g.private ? collection(k):undefined;
  const wash=hasWash(g,level) ? autoWash(k):undefined;
  const terminal=g.private ? undefined:payStation(k);
  const lift=liftCab(k);
  return {root:k.finish(g.private ? stone:undefined),occupy,terminal,gallery,wash,lift,prepareSigns:k.prepareSigns};
}
