import {seaLark} from "./seaLark";
import {soundLanding} from "./soundLanding";
import {lanternPoint} from "./lanternPoint";
import {outerBay} from "./outerBay";
import {widebodyStand} from "./widebodyStand";
import {b3,parkingNose} from "../../aircraft/widebody/dimensions";
import {airportCab} from "../taxi/dashboard";
import {quay,wharf} from "./wharf";
import {buildCauseway,roadLighting} from "./causeway";
import {island} from "../../aircraft/jet/causeway";
import {terminalHall} from "./terminalHall";
import type {Passenger} from "../../aircraft/jet/arrivals";
import {fishingHarbor} from "./inlet";
import * as T from "three";
import {airportIsland,bay} from "../../aircraft/gannet";
import {CityLayer} from "../cityLayer";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {bayBlocks} from "./bayBlocks";
import {bayBuildings,type Solids} from "./bayBuildings";
import {bayRidge} from "./bayRidge";
import {bayFront} from "./bayFront";
import {lenses} from "./bayLights";
import {runwayWind} from "./windsock";
import {bayRunwayLights} from "./bayRunwayLights";
import {bayPavement,surface} from "./bayPavement";
import {airfieldGrass} from "./airfieldGrass";
import {terminal} from "./gannetTerminal";
import {seaPassage} from "./soundIslands";

function islandSurface(){
  const platform=model();
  // Cut out both strips. A second skin 9 cm under the asphalt can
  // clip through it as long triangles cross the cockpit's near plane.
  const north=-airportIsland.side,south=bay.separation+airportIsland.side;
  const west=-airportIsland.end,east=bay.length+airportIsland.end,edge=bay.width/2;
  const grass="#70814e";
  function turf(u:number,end:number,v:number,far:number){
    const w=far-v,l=end-u;
    const g=new T.PlaneGeometry(w,l,Math.ceil(w/96),Math.ceil(l/96)).rotateX(-Math.PI/2);
    platform.addOwned(g,grass,[(v+far)/2,airportIsland.turf,-(u+end)/2]);
  }
  turf(west,0,north,south);
  turf(bay.length,east,north,south);
  turf(0,bay.length,north,-edge);
  turf(0,bay.length,edge,bay.separation-edge);
  turf(0,bay.length,bay.separation+edge,south);
  for(const v of [north,south])platform.addOwned(new T.PlaneGeometry(east-west,3).rotateY(Math.PI/2),
    grass,[v,-1.59,-bay.length/2]);
  for(const u of [west,east])platform.addOwned(new T.PlaneGeometry(south-north,3),grass,[bay.separation/2,-1.59,-u]);
  for(const x of [-388,1988])platform.box("#7e8884",[x,-1.15,-1900],5,2.5,4601);
  return platform;
}

function* international(root:T.Group,light:Lighting,beams:ReturnType<typeof roadLighting>,solids:Solids){
  const {lamp,finish}=lenses(root,light);
  airfieldGrass(surface(root,islandSurface()),light.front);
  yield;
  const field=bayRunwayLights(root,light);
  bayPavement(root,light,0,field.taxi);
  yield;
  bayPavement(root,light,bay.separation,field.taxi);
  field.finish();
  const wind=runwayWind(root,light,lamp);
  yield;
  const shell=terminal(root,lamp);
  yield;
  const ridge=bayRidge();
  root.add(ridge.mesh);
  yield;
  const east=lanternPoint(root,lamp,solids);
  yield;
  const offshore=outerBay(root,lamp,solids);
  yield;
  const city=model(),skyline=bayBuildings(solids);
  const blocks=bayBlocks(root,city,skyline,lamp);
  skyline.finish(root,light);
  yield;
  bayFront(city,lamp,solids);
  surface(root,city);
  yield;
  const transport=new T.Group();
  transport.position.z=-island;
  root.add(transport);
  const detail=buildCauseway(transport,light,beams);
  yield;
  quay(transport);
  const ferry=seaLark(transport,light);
  const landing=soundLanding(transport,light,solids);
  finish();
  return {shell,detail,blocks,offshore,landing,ferry,wind,elevation:(x:number,z:number)=>
    Math.max(ridge.elevation(x,z),east(x,z),offshore.elevation(x,z))};
}

export function coast(parent:T.Group,light:Lighting,solids:Solids){
  const passage=seaPassage(parent,light);
  const farms=new CityLayer();
  const hub=new CityLayer();
  hub.position.set(bay.x,0,bay.z);
  hub.name="Gannet Bay International";
  const beams=roadLighting(light);
  const build=international(hub,light,beams,solids);
  let ready:{
    shell:T.Mesh;
    ferry:ReturnType<typeof seaLark>;
    landing:ReturnType<typeof soundLanding>;
    detail:ReturnType<typeof buildCauseway>;
    blocks:ReturnType<typeof bayBlocks>;
    offshore:ReturnType<typeof outerBay>;
    wind:ReturnType<typeof runwayWind>;
    elevation:ReturnType<typeof bayRidge>["elevation"];
  }|undefined;
  let consoleView:ReturnType<typeof airportCab>|undefined;
  let shoreline:ReturnType<typeof wharf>|undefined;
  let hall:ReturnType<typeof terminalHall>|undefined;
  let stand:ReturnType<typeof widebodyStand>|undefined;
  function update(x:number,z:number,passenger?:Passenger,elapsed=light.front.clock.value,bridge?:number){
    passage(x,z);
    // No extra construction for a local departure or road traffic.
    const south=Math.hypot(x-5200,z+900);
    if(!farms.parent && x>1750 && south<12500){
      farms.name="South Inlet";
      fishingHarbor(farms,light);
      parent.add(farms);
    }
    farms.visible=south<10400 && x>1550;
    const distance=Math.hypot(x-bay.x,z-bay.z);
    if(!ready && distance<26500){
      // Stage the airport in the distance, before it reaches the far plane.
      do {
        const stage=build.next();
        if(stage.done)ready=stage.value;
      } while(!ready && distance<18000);
      if(ready)parent.add(hub);
    }
    hub.visible=distance<19000;
    if(ready){
      ready.offshore.update(x,z,elapsed);
      ready.wind(x-bay.x,z-bay.z,elapsed);
      const near=Math.hypot(x-bay.x-parkingNose,z-bay.z+b3.u)<3250;
      if(near){
        stand??=widebodyStand(hub,bridge===undefined);
        stand.move(bridge??1,light.lamps.value);
      }
      const visiting=!!passenger?.gallery && Math.hypot(passenger.x-364,passenger.z)<365;
      ready.shell.visible=!visiting;
      if(stand)stand.root.visible=near && !visiting;
      beams.update(passenger?.ride);
      ready.detail(x-bay.x,z-bay.z+island);
      ready.ferry(passenger,elapsed);
      ready.landing(x-bay.x,z-bay.z+island,elapsed,passenger?.pod);
      ready.blocks(x-bay.x,z-bay.z);
    }
    if(passenger?.ride?.inside)consoleView??=airportCab(hub,island);
    consoleView?.(passenger?.ride,elapsed);
    if(ready && passenger?.phase==="walking" && passenger.x<0)shoreline??=wharf(hub,light);
    if(shoreline)shoreline(passenger);
    if(ready && distance<12000){
      hall??=terminalHall(hub);
      hall(passenger,elapsed);
    }
  }
  return {update,elevation:(x:number,z:number)=>ready?.elevation(x,z)??-Infinity};
}
