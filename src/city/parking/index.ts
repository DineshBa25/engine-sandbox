import { buildNow } from "../entry";
import * as T from "three";
import type {Pose} from "../plan";
import type {City} from "../scenery";
import {structures,local,onDeck,siteAt,rise,progress,inSpa,spaCentre,kiosk,founders} from "./sites";
import {relay} from "./founders";
import {parked,parkingBlocked} from "./layout";
import {vehicleBay} from "./locator";
import {deck} from "./deck";
import {skyline} from "./skyline";
import {portal} from "./entry";
import {exhibits,turntables} from "./exhibits";
import {roadster,carriesKeys,type KeyFob} from "./keys";
import {serviceLift} from "./service";
import {wineRoom} from "./cellar";
import {hillclimbClub} from "./circuit";
import {reserve} from "./reserve";
import {villa,exchange,quay,regent,studio,beacon,orchard,aurora,rialto,ember,tidewater,type Garage} from "./sites";
import {orcaLounge} from "./tidewater";
import {chefCounter} from "./ember";
import type {Encounter} from "../sidewalks";
import {bowling} from "./rialto";
import {planetarium} from "./aurora";
import {winterGarden} from "./verger";
import {paintStudio} from "./atelier";
import {paintWindow} from "./atelier/display";
import {jazzRoom} from "./jazz";
import {aquarium} from "./reef";
import {wellness} from "./spa";
import {spaBlocked} from "./spa/plan";
import {dispenser,liftPrompt,type Pass} from "./access";

// Decks own their shell, lights, sign atlas and local exhibits. The shared
// instanced cars and the entry gate aren't children of a deck.
function release(floor:T.Group) {
  floor.removeFromParent();
  floor.traverse(child=>{
    if(!(child instanceof T.Mesh))return;
    if(child instanceof T.InstancedMesh)child.dispose();
    child.geometry.dispose();
    child.material.map?.dispose();
    child.material.dispose();
  });
}

// The player can only see through one flight of the switchback. Keep
// successive levels around the player; don't build thirty car parks on load.
export const parking=buildNow(buildParking);

export function* buildParking(city:City,interior=city.world,scoreboard?:T.Material) {
  const collection=turntables();
  const workshop=serviceLift();
  const cellar=wineRoom();
  const hillclimb=hillclimbClub();
  const vault=reserve();
  const jazz=jazzRoom(city);
  const lanes=bowling();
  const counter=chefCounter(city);
  const lounge=orcaLounge();
  const paintRoom=paintStudio();
  const streetSamples=city.studio.front && paintWindow(city,city.studio.front,paintRoom);
  // Only a loaded bottom deck owns an attraction. Clear references as
  // soon as the deck is evicted; an absent visitor suspends the show.
  const venues=new Map<Garage,{
    prompt:(p:Pose)=>Encounter|undefined;
    update:(floor:T.Group|undefined,p:Pose|undefined,time:number,dt:number)=>void;
  }>([
    [villa,hillclimb],
    [exchange,vault],[quay,aquarium()],[regent,jazz],[beacon,paintRoom],
    [orchard,winterGarden(city)],[aurora,planetarium()],[rialto,lanes],[ember,counter],[tidewater,lounge],
  ]);
  let spa:ReturnType<typeof wellness>|undefined;
  let last=0;
  const keys:KeyFob[]=[...exhibits,roadster];
  const displays=[...collection.cars,workshop.car];
  let loan:KeyFob|undefined;
  function entrance(g:Garage) {
    const rows=Array.from({length:g.levels},(_,i)=>parked(g,i+1));
    const facade=g.above ? skyline(g,rows):undefined;
    if(facade)city.world.add(facade.root);
    return {g,facade,mouth:portal(city,g),gate:dispenser(g),floors:new Map<number,ReturnType<typeof deck>>(),rows};
  }
  const entries:ReturnType<typeof entrance>[]=[];
  for(const g of structures) {
    entries.push(entrance(g));
    yield;
  }
  const gallery=entries.find(e=>e.g.private)!;
  if(scoreboard)relay(entries.find(e=>e.g===founders)!.mouth.root,scoreboard);
  entries.find(e=>e.g===beacon)!.rows[beacon.levels-1].push(paintRoom.car);
  function checkOut(kind:string,paint:string){
    paintRoom.checkOut(kind,paint);
    loan=keys.find(key=>carriesKeys(key,kind,paint));
    gallery.rows[0]=parked(gallery.g,1).concat(displays.filter((_,i)=>keys[i]!==loan));
  }
  checkOut("","");
  const outdoor:(()=>void)[]=[];
  const screenDecks=()=>{for(const trim of outdoor)trim();};
  // Open decks can be seen from the street and air, even when unoccupied.
  const terraceCars=[];
  for(const {g,rows,floors,facade,mouth} of entries) {
    if(!facade)continue;
    for(let n=1;n<=g.levels;n++){
      const floor=deck(g,n);
      floors.set(n,floor);
      for(const car of rows[n-1])car.outdoorDeck=floor.root;
      city.world.add(floor.root);
      yield;
    }
    terraceCars.push(...rows.flat());
    const roof=floors.get(g.levels)!.root;
    // Measure the real rooftop, ramps, lobby and scoreboard together
    // before the world is scaled to the vehicle. Allow for gate travel.
    const bounds=new T.Box3().setFromObject(roof).expandByObject(facade.root)
      .expandByObject(mouth.root).expandByScalar(4);
    outdoor.push(()=>{
      if(facade.root.visible && !city.view.streetMask(bounds))
        roof.visible=mouth.root.visible=facade.root.visible=false;
    });
  }
  let pass:Pass|undefined;
  function update(p:Pose,car:Pose,time:number,walking:boolean,speed=0) {
    streetSamples?.update(p);
    const dt=Math.min(.15,Math.max(0,time-last));
    last=time;
    let row;
    pass=undefined;
    const bathing=inSpa(p.x,p.z,p.height);
    if(bathing && !spa) {
      spa=wellness();
      interior.add(spa.root);
    }
    if(spa) {
      spa.root.visible=bathing;
      if(bathing)spa.update(time,dt,p);
      else if(Math.hypot(p.x-spaCentre.x,p.z-spaCentre.z)>90) {
        release(spa.root);
        spa=undefined;
      }
    }
    const occupied=vehicleBay(car);
    let prepared=false;
    for(const {g,facade,mouth,gate,floors,rows} of entries){
      const d=Math.hypot(p.x-g.x,p.z-g.z);
      const driver=gate.update(car,time,walking,p);
      if(driver){
        pass=driver;
        if(g.private && pass.plan)pass.plan.loan=loan;
      }
      mouth.root.visible=g.above || d<450;
      mouth.lift?.(p.x,p.z,p.height,dt);
      const parked=occupied?.g===g ? occupied:undefined;
      mouth.show(gate.openness,d,dt,parked?.bay,driver?.receipt,!!driver?.entry);
      const {u,v}=local(g,p.x,p.z);
      const atTerminal=Math.abs(u-kiosk.u)<14 && Math.abs(v-kiosk.v)<14;
      const atLift=(floor:ReturnType<typeof deck>)=>walking && Math.abs(p.height-floor.root.position.y)<.42;
      facade?.update(p);
      for(const [n,floor] of floors){
        if(facade){
          floor.root.visible=n===g.levels || !facade.root.visible;
          if(!floor.root.visible){
            // Paint at most eight tiles across the entire city per update
            // while a nearby facade is still covering the lower decks.
            if(!prepared && d<360 && p.height<g.levels*rise+110)prepared=floor.prepareSigns();
            continue;
          }
        }
        floor.lift.update(atLift(floor),u,v,dt);
        floor.occupy(parked);
        floor.terminal?.(atTerminal && Math.abs(p.height-floor.root.position.y)<2,driver?.receipt,dt);
      }
      if(g.above)continue;
      const inside=d<64 && onDeck(g,p) && siteAt(p.x,p.z)===g;
      const incoming=Math.abs(v)<13 && u<4 && u> -40 && Math.abs(p.height-g.base)<3;
      const depth=inside ? progress(g,p.height)/rise:0;
      const level=Math.max(1,Math.min(g.levels,Math.round(depth)));
      const first=Math.max(1,level-1),last=depth<.42 ? 1:Math.min(g.levels,level+1);
      for(const [n,floor] of floors) {
        if(d>110 || Math.abs(level-n)>2) {
          release(floor.root);
          floors.delete(n);
        } else floor.root.visible=(inside||incoming) && n>=first && n<=last;
      }
      if(!inside && !incoming){
        venues.get(g)?.update(floors.get(g.levels)?.root,undefined,time,dt);
        if(g===studio)floors.get(g.levels)?.wash?.(car,undefined,dt,speed);
        continue;
      }
      if(g.private)collection.animate(time);
      for(let n=first;n<=last;n++){
        if(floors.has(n))continue;
        const floor=deck(g,n);
        floors.set(n,floor);
        floor.lift.update(atLift(floor),u,v,dt);
        if(parked)floor.occupy(parked);
        floor.terminal?.(atTerminal && level===n,driver?.receipt,dt);
        interior.add(floor.root);
      }
      venues.get(g)?.update(floors.get(g.levels)?.root,p,time,dt);
      if(g===studio)floors.get(g.levels)?.wash?.(car,walking ? undefined:driver,dt,speed);
      if(g.private){
        const floor=floors.get(1)!;
        floor.gallery?.tick(time);
        const gallery=floor.root;
        workshop.animate(gallery,dt);
        cellar.update(gallery,p,dt);
      }
      if(inside || incoming && gate.openness>.3 && !row)row=rows[level-1];
    }
    // Use any unused sign budget as a hidden entrance approaches its
    // 450 m visibility boundary. A direct arrival can skip this interval.
    if(!prepared)for(const {g,mouth} of entries){
      if(mouth.root.visible || Math.abs(p.height-g.base)>=110)continue;
      const dx=p.x-g.x,dz=p.z-g.z;
      if(dx*dx+dz*dz<520*520 && mouth.prepareSigns())break;
    }
    if(!city.view.waitForCamera(screenDecks))screenDecks();
    return row;
  }
  function blocked(x:number,z:number,y:number,r:number) {
    if(spa && inSpa(x,z,y) && spa.blocked(x,z,r))return true;
    if(r<=.61){
      const g=siteAt(x,z);
      if(g){
        const n=Math.round(progress(g,y)/rise);
        const floor=entries.find(entry=>entry.g===g)?.floors.get(n);
        if(floor && Math.abs(y-floor.root.position.y)<.42){
          const {u,v}=local(g,x,z);
          if(floor.lift.blocked(u,v,r))return true;
        }
      }
    }
    return spaBlocked(x,z,y,r)??(entries.some(({gate})=>gate.blocked(x,z,y,r)) ||
      cellar.blocked(x,z,y,r) || vault.blocked(x,z,y,r) || parkingBlocked(x,z,y,r));
  }
  function encounter(walker:Pose,driver:Pose) {
    const window=streetSamples?.prompt(walker);
    if(window)return window;
    const g=siteAt(walker.x,walker.z);
    if(!g)return;
    if(inSpa(walker.x,walker.z,walker.height))return liftPrompt(g,walker,driver)??spa?.prompt(walker);
    const prompt=venues.get(g)?.prompt(walker);
    if(prompt)return prompt;
    const lift=liftPrompt(g,walker,driver);
    if(lift)return lift;
    if(!g.private)return entries.find(e=>e.g===g)?.gate.station(walker);
    return cellar.prompt(walker)??workshop.prompt(walker,loan)??collection.prompt(walker,loan)??
      gallery.floors.get(1)?.gallery?.view(walker);
  }
  function hotelTicket(g:Garage) {
    const site=entries.find(e=>e.g===g);
    if(!site || g.private || g.above)throw new Error("Invalid valet garage");
    return site.gate.checkIn();
  }
  return {update,blocked,encounter,checkOut,hotelTicket,terraceCars,get pass(){return pass;},
    get hydrophone(){return lounge.hydrophone;},
    get jazz(){return jazz.music;},get bowling(){return lanes.sound;},get sizzle(){return counter.sizzle;}};
}
