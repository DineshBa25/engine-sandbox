import * as T from "three";
import {center,type Address} from "./addresses";
import {furnish} from "./furniture";
import {artwork,flooring} from "./finishes";
import {entrance} from "./entrance";
import {kit,type Kit} from "./kit";
import {layout,type Layout} from "./layout";
import type {RoomCut} from "./cut";
import {houseWall,shades} from "./windows";
import {slabs,staircase} from "./stairs";
import {display} from "./showcase";
import {roomFittings} from "./roomFittings";
import {produceVisit} from "./shopping";

function enclose(k:Kit,a:Address,l:Layout){
  const {w,d,palette:{ink,wood,gold,stone,rust},floor,walls,seed}=l;
  const {box,glass}=k;
  const h=floor.height;
  const industrial=["garage","warehouse","hangar","shed","booth"].includes(floor.use);
  const solid=floor.attic||industrial;
  const garden=["house","villa","winter","garden","restaurant","loft","control","terminal"].includes(floor.use) && !solid;
  for(let side=0;side<4;side++){
    // The window wall and the street doors are present from both sides.
    if(!side && floor.frontage)continue;
    const half=side%2 ? d:w,back=side%2 ? w:d;
    k.local(0,0,side*Math.PI/2);
    // Work in the local positive-Z wall plane, then rotate around room centre.
    const panel=(c:string,x:number,y:number,length:number,rise:number,thickness=.11,inset=0)=>{
      const v=back-inset;
      box(c,x,y,v,length,rise,thickness);
    };
    if(floor.roof){
      panel(ink,0,.107,2*half,.214);
      panel(wood,0,1.19,2*half,.079,.142);
      glass("#98c9cf",0,.677,back,2*half,.948,.021);
      const n=Math.ceil(half/1.65);
      for(let i=-n;i<=n;i++)panel(ink,i*half/n,.593,.065,1.18);
      continue;
    }
    const facade=side===0;
    const partyWall=side%2 && (l.market || a.levels[0].use==="villa" && floor.use!=="winter");
    if(floor.use==="house"){
      houseWall(k,a,l,side,half,back);
    }else if((facade && floor.use!=="cabin") || side===2 && !garden || solid || partyWall){
      if(!facade)panel(side===2 ? ink:stone,0,h*.5,2*half,h);
      if(partyWall && l.market){
        // The outside has solid masonry returns along these two walls.
        panel(wood,0,.53,2*half,1.06,.065,.067);
        panel(ink,0,1.068,2*half,.118,.102,.096);
        panel(gold,0,1.134,2*half,.022,.122,.104);
        panel(ink,0,h-.427,2*half,.501,.056,.074);
        const count=Math.ceil(half/1.82);
        for(let i=1;i<count;i++)panel(wood,-half+2*i*half/count,h/2,.148,h,.119,.092);
      }else{
        const count=Math.floor(half/.64);
        if(half>2.6)for(let i=-count;i<=count;i++){
          if(Math.abs(i*.64)<1.23)continue;
          panel(side===2 ? wood:gold,i*.64,h*.5,.039,h,.06,.072);
        }
      }
    }else{
      const sill=Math.min(.81,h*.218);
      const top=h-Math.min(.37,.143*h);
      const columns=Math.ceil(half/(1.44+seed%4*.22));
      panel(stone,0,sill/2,2*half,sill);
      panel(stone,0,(h+top)/2,2*half,h-top);
      panel(wood,0,sill,2*half,.074,.205);
      glass("#84aec1",0,(sill+top)/2,back,2*half,top-sill,.015);
      shades(k,l,side,half,back,columns,sill,top);
      panel(ink,0,top-.308,2*half,.05,.069,.027);
      for(let i=-columns;i<=columns;i++){
        const x=i*half/columns;
        panel(ink,x,h/2,.091,h,.125);
        if(i%2===0){
          panel(wood,x,h/2,.18,h,.164,.034);
          panel(gold,x,h/2,.026,h,.026,.125);
        }
      }
    }
    const opening=floor.use==="house" ? (!side || side===2) && floor===a.levels[0]:facade;
    if(!opening){
      panel(wood,0,.098,half*2,.196,.138,.035);
      panel(gold,0,.191,half*2,.016,.141,.036);
    }
    panel(wood,0,h-.091,half*2,.182,.174,.035);
  }
  k.local();
  if(floor.roof)return;
  if(floor.use!=="house")entrance(k,l,a);
  const opening=l.stair?.upper===false ? l.stair:undefined;
  if(opening){
    const depth=opening.high-opening.low-h;
    for(const b of slabs(l))box(stone,b.x,h+depth/2-.01,b.z,b.w,depth,b.d);
    staircase(k,l);
  }else box(stone,0,h+.023,0,w*2,.079,d*2);
  for(const r of walls){
    const rail=(c:string,y:number,t:number)=>
      box(c,r.x,y,r.z,r.w,t,r.d);
    if(r.glass){
      rail(wood,.407,.814);rail(gold,.827,.028);
      glass("#80a9b5",r.x,(h+.79)/2,r.z,r.w,h-.828,r.d);
      for(const s of [-1,1])box(wood,r.x+s*(r.w-.089)/2,h/2,r.z+s*(r.d-.089)/2,.173,h,.173);
    }else{
      rail(r.d>r.w || seed%3 ? stone:rust,h/2,h);
      if(r.d>4 && r.w<.25){
        const count=Math.ceil(r.d/1.22);
        rail(wood,.492,.932);
        box(ink,r.x,.512,r.z,r.w+.055,.827,r.d);
        box(gold,r.x,.947,r.z,r.w+.102,.037,r.d);
        for(let j=0;j<count;j++)box(wood,r.x,.527,r.z+((j+.5)/count-.5)*r.d,r.w+.082,.707,r.d/count-.116);
      }
      for(const s of [-1,1])box(wood,r.x+s*(r.w-.094)/2,h/2,r.z+s*(r.d-.094)/2,.172,h,.172);
    }
    box(ink,r.x,h-.137,r.z,r.w+.013,.255,r.d+.013);
    box(wood,r.x,.084,r.z,r.w+.035,.168,r.d+.035);
  }
  aisle(k,l,industrial,garden);
  if(floor.frontage)display(k,l);
  if(!garden && !industrial && !walls.some(r=>r.z-r.d/2< -d+.05 && Math.abs(r.x)<2.4))artwork(k,l,a);
}

// The runner and overheads are visible down the full length of the aisle
// from outside. Keep their spacing fixed when the rest of the floor loads.
function aisle(k:Kit,l:Layout,industrial:boolean,garden:boolean,windowView=false){
  const {w,d,palette:{ink,wood,gold},floor,walls,seed}=l;
  const {box,lit,round}=k;
  const h=floor.height,opening=l.stair?.upper===false ? l.stair:undefined;
  const n=Math.max(1,Math.round(d/1.95));
  const height=Math.max(2.28,h-Math.min(1.6,h*.169));
  for(let i=0;i<n;i++){
    const z=(2*i+1-n)*d/n;
    if(windowView && z<0)continue;
    const shortened=opening && z>opening.top && z<opening.foot;
    box(wood,shortened ? -opening.sign:0,h-.063,z,w*2-(shortened ? 2:0),.129,.129);
    for(const s of [-1,1])if(!shortened || opening.sign!==s)lit("#ffebbc",s*w*.64,h-.133,z,w*.56,.021,.068);
    if(floor.use==="house" && z<0 && walls.some(r=>r.x===0 && r.d>1))continue;
    round(ink,0,(height+h)/2,z,.023,h-height,.023);
    if(industrial){
      box(ink,0,height,z,1.69,.107,.494);
      lit("#fff2d7",0,height-.063,z,1.522,.03,.407);
    }else{
      round(ink,0,height,z,.623,.143,.623);
      round(gold,0,height-.066,z,.632,.023,.632);
      lit("#ffe4ae",0,height-.087,z,.328,.037,.328);
      if(h>2.96)k.ring(gold,0,height,z,.89,.89,.52,0,Math.PI/2);
    }
  }
  if(l.market){
    // Recessed entry mat between the sliding doors and the first displays.
    box(ink,0,.011,d-.916,2.48,.011,1.58);
    for(const x of [-1.16,1.16])box(gold,x,.019,d-.916,.024,.006,1.49);
  }else if(d>3.1 && !industrial && !garden && (floor.use==="hotel"||floor.use==="library"||seed%4===0)){
    const z=d-.624;
    box(ink,0,.012,0,1.328,.015,z*2);
    for(const s of [-1,1])for(const x of [.56,.588])box(gold,s*x,.022,0,.013,.009,z*2);
    for(let j=-Math.floor(z/.57)+1;j<z/.57-1;j++){
      box(gold,0,.024,j*.57,.202,.013,.202,0,0,Math.PI/4);
      box(ink,0,.031,j*.57,.146,.008,.146,0,0,Math.PI/4);
    }
  }
}

// Use the same seeds, positions, furnishings and light switch as the
// visitable floor. Only the first row is needed behind the display glass.
export function windowRoom(a:Address,l:Layout){
  const room=new T.Group();
  room.name=a.name+" window bays";
  room.position.set(a.x,l.floor.y,a.z);
  room.rotation.y=a.yaw;
  const k=kit(room),{w,d,palette:{stone,wood,ink}}=l;
  for(const bay of l.bays){
    if(bay.z>d-6 || bay.z>d-10 && bay.kind==="stacks" && Math.abs(bay.x)<w*.5)furnish(k,l,bay);
  }
  k.local();
  const h=l.floor.height;
  k.box(wood,0,-.032,0,w*2,.064,d*2);
  k.box(stone,0,h,0,w*2,.072,d*2);
  k.box(ink,0,h/2,-d,w*2,h,.15);
  for(const s of [-1,1])k.box(wood,s*w,h/2,0,.14,h,d*2);
  aisle(k,l,false,false,true);
  display(k,l);
  k.finish();
  const lights=room.children.find(n=>n.name==="Interior / lit") as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  let lit=true;
  return {room,update(near:boolean){
    room.visible=near && !l.floor.frontage!.occupied;
    if(room.visible && lit!==l.controls!.lit){
      lit=l.controls!.lit;
      room.userData.dimmer.value=lit ? 1:.12;
      lights.material.color.setScalar(lit ? 1:.062);
    }
  }};
}

export function buildFloor(a:Address,l:Layout){
  const root=new T.Group();
  root.name=a.name+" / "+l.floor.title;
  const c=center(a,l.floor);
  root.position.set(c.x,l.floor.y+(l.floor.roof ? .025:0),c.z);
  root.rotation.y=a.yaw;
  const k=kit(root);
  flooring(k,l);
  enclose(k,a,l);
  const back=l.market ? l.walls.find(r=>r.w>r.d && r.z<0):undefined;
  for(const bay of l.bays)if(!back || bay.z>=back.z)furnish(k,l,bay);
  const update=l.controls && roomFittings(root,k,l,l.controls);
  if(back && l.controls){
    const eye=new T.Vector3(),inverse=new T.Matrix4(),doors=l.controls.panels;
    k.finish({
      furnish(){for(const bay of l.bays)if(bay.z<back.z)furnish(k,l,bay);},
      hidden(camera){
        if(doors.some(p=>p.open || p.travel>0))return false;
        eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(root.matrixWorld).invert());
        return eye.z>back.z+.3;
      }
    });
  }else k.finish();
  if(update){
    root.userData.update=update;
    update(0);
  }
  return root;
}

export function interiors(world:T.Group,cut?:RoomCut){
  let active:T.Group|undefined,indoor=false;
  let shop:ReturnType<typeof produceVisit>|undefined;
  let frontage:Layout["floor"]["frontage"];
  function clear(){
    if(!active)return;
    shop=undefined;
    if(frontage)frontage.occupied=false;
    frontage=undefined;
    cut?.close();
    active.removeFromParent();
    const materials=new Set<T.MeshBasicMaterial|T.MeshLambertMaterial>();
    active.traverse(node=>{
      if(!(node instanceof T.Mesh))return;
      if(node instanceof T.InstancedMesh)node.dispose();
      node.geometry.dispose();
      materials.add(node.material);
    });
    for(const m of materials){m.map?.dispose();m.lightMap?.dispose();m.dispose();}
    active=undefined;
    indoor=false;
  }
  function show(a:Address,l:Layout,preview=false){
    clear();
    if(l.stair){
      active=new T.Group();
      active.add(buildFloor(a,l),buildFloor(a,layout(a,l.stair.upper ? 0:1)));
    }else active=buildFloor(a,l);
    if(l.market)shop=produceVisit(active,l);
    frontage=l.floor.frontage;
    if(frontage)frontage.occupied=true;
    cut?.open(a,l.floor);
    indoor=!preview && !l.floor.roof;
    world.add(active);
  }
  function setInside(inside:boolean){
    // Keep the same furnishings on both sides of a glass door. Only
    // the walker's weather cover changes when crossing the threshold.
    indoor=!!active && inside;
    if(!inside)shop?.clear();
  }
  function tick(dt:number){
    if(active?.userData.update)active.userData.update(dt);
    else for(const child of active?.children??[])child.userData.update?.(dt);
  }
  return {show,setInside,clear,tick,get indoor(){return indoor;},get shop(){return indoor ? shop:undefined;}};
}
