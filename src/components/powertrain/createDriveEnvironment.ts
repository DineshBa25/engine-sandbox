import * as T from "three";
import type { TireContact } from "../../city/tireSound";
import type { createCity } from "../../city/world";
import { createCityEntry, waitForCityFiles } from "../../city/entry";
import {garageAction} from "../../city/architecture/homeAccess";
import { fuelSystem } from "../../city/fuel";
import { exposure, garageCover, tireExposure } from "../../city/weather/shelter";
import type { WiperMotion } from "../../city/weather/wiperMotor";
import { forecourtRide } from "../../city/forecourtRide";
import { grateRide } from "../../city/drainage";
import { home, inWater } from "../../city/plan";
import { farmRoad } from "../../city/aviation/farmGround";
import { accessible, groundAt } from "../../city/highlands/route";
import { parkingY, siteAt } from "../../city/parking/sites";
import { unitsPerMetre as scale, vehicleLayout, type RoadLayout } from "./layout";
import type { VehicleModel } from "./vehicles";
import { roadBeams } from "./roadBeams";
import { parkedShadows } from "./parkedShadows";
import { contactShape } from "../../city/fleet/footprint";
import { roadBodies } from "../../city/fleet/specs";
import { bodyOffset } from "../../city/parked";
import { walkingCamera, type StreetSession } from "../../city/walk";
import { roadVelocity, type RoadFrame } from "../../city/roadFrame";
import { service } from "../../city/coffee";
import { railSpeaker } from "../../city/rail/talk";
import { busSpeaker } from "../../city/bus/ride";
import { ferrySpeaker } from "../../city/ferry/ride";
import type { DrivetrainTelemetry } from "../../engine";

export function createDriveEnvironment(scene: T.Scene, model: VehicleModel, camera:T.PerspectiveCamera, canvas:HTMLCanvasElement, session:StreetSession, paint:string,layout:RoadLayout) {
  scene.add(camera);
  const walk=walkingCamera(session,camera,canvas,model);
  const tank=fuelSystem(model,(pump,side,litres,flow)=>city?.meter?.(pump,side,litres,flow));
  const axles={front:layout.frontAxleX/scale,rear:layout.rearAxleX/scale,half:layout.wheelCenterZ/scale,
    rearHalf:(layout.rearTrackHalf??layout.wheelCenterZ)/scale};
  const apron=forecourtRide(axles);
  const grates=grateRide(axles);
  window.addEventListener("pagehide",tank.save);
  let empty=false;
  function checkFuel(driving:boolean) {
    const emptyTank=driving && tank.litres===0;
    if(empty===emptyTank)return;
    empty=emptyTank;
    window.dispatchEvent(new CustomEvent("engine:drive-input",{detail:{emptyTank}}));
  }
  const {samples,radius,waterRadius}=contactShape(model);
  const body={...roadBodies[model],offset:bodyOffset(model)};
  let city: ReturnType<typeof createCity> | undefined;
  const sky = new T.HemisphereLight("#f4f8ff", "#b0bad1", 1.45);
  const sun = new T.DirectionalLight("#fff1da", 2.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera, { left:-32,right:32,top:32,bottom:-32,near:1,far:220 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .035;
  const shadows=parkedShadows(sun);
  const ground = vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  const beams=roadBeams(scene,model);
  scene.add(sky,sun,sun.target);

  const entry=createCityEntry(canvas,function*(){
    const [{buildCity},{buildParkedPlane}] = yield* waitForCityFiles(Promise.all([
      import("../../city/world"), import("../../city/companions")
    ]));
    yield "parked aircraft";
    const plane = yield* buildParkedPlane("grouped");
    city = yield* buildCity("truck",plane);
    city.garages.checkOut(model,paint);
    city.world.scale.setScalar(scale);
    city.world.position.y = ground;
    scene.add(city.world);
  },openingRoad=>{
    // The engine runs in its own animation loop, including during uploads.
    window.dispatchEvent(new CustomEvent("engine:drive-input",{detail:{openingRoad}}));
  });
  function setVisible(driving: boolean) {
    if(!driving)tank.stop();
    checkFuel(driving);
    if (city) {
      city.world.visible = driving;
      if (!driving) city.pause();
      if (!driving)session.garageDoor=undefined;
    }
    sky.visible = sun.visible = beams.root.visible = driving;
    scene.fog = driving ? new T.FogExp2("#c1d9ed",.00034/scale) : null;
  }
  function pose(rig:T.Group) {
    return {...home.truck,x:rig.position.x/scale,z:rig.position.z/scale,heading:-rig.rotation.y,
      height:rig.position.y/scale,pitch:rig.userData.pitch??0,bank:rig.userData.bank??0};
  }
  function update(rig: T.Group,dt:number,bodyVisible:boolean,capture:()=>RoadFrame,state:DrivetrainTelemetry,mirror?:T.Camera,cabin=false,tires?:TireContact,wipers?:WiperMotion) {
    if (!city) return;
    if(session.pose && session.valet.transfer) {
      session.keys.clear();
      session.action=false;
      session.valet.tick(dt,model,city.garages.hotelTicket,city.blocked,session.pose,p=>{
        rig.position.set(p.x*scale,p.height*scale,p.z*scale);
        rig.rotation.set(0,-p.heading,0);
        rig.userData.bank=rig.userData.pitch=0;
        city?.ding();
      });
    }
    const driver=pose(rig);
    const walker=session.pose;
    city.homes.step(dt,driver,model,walker);
    const bay=!session.explore.room && !session.chat && !session.bus && !session.sailing &&
      !session.trip && !session.cycle && !session.seat && !session.carrying && city.homes.nearby(walker??driver,!!walker);
    session.garageDoor=bay ? garageAction(bay,driver,model,walker):undefined;
    if(!session.pose && session.guidance) {
      if(session.guidance.state.instruction==="Arrived") {
        if(city.seconds>=arrivedUntil) session.guidance=undefined;
      } else {
        session.guidance.update({...driver,body,speed:state.vehicleSpeed});
        arrivedUntil=city.seconds+6;
      }
    }
    city.honk(model,cabin,session.pose ? undefined:session.drivePad.readHorn());
    const beam=session.headlights.mode(model,state.running);
    const {left,right,phase}=session.indicators;
    const brake=!walker && state.brake>2,reverse=!walker && state.transmission==="R";
    if(tires){
      const speed=walker ? 0:Math.abs(tires.speed);
      tires.apron=apron(driver,dt,speed);
      tires.grates=grates(driver,dt,speed);
    }
    session.encounter=city.update(driver,camera,{
      basket:session.market.basket,
      mirror,axles,tires:walker ? undefined:tires,wipers:walker ? undefined:wipers,
      firstPerson:session.cycle?.bars ? session.cycle.rider:undefined,
      walker:session.pose,capture,chat:session.chat?.from,putting:session.seat?.golf?.sound,
      lights:bodyVisible ? {kind:model,beam,brake,reverse,left,right,phase,velocity:walker ? 0:roadVelocity(state)}:undefined,
      order:service(session.pending),speaker:railSpeaker(session.transit)??busSpeaker(session.bus)??ferrySpeaker(session.sailing),radio:session.radio,
    });
    session.song=session.radio ? city.broadcast.track.title:undefined;
    const fuel=tank.step(driver,state,dt,!!walker);
    checkFuel(true);
    session.parking=city.garages.pass??fuel??(!walker ? session.valet.offer(driver,state.vehicleSpeed):undefined);
    if (session.pose) {
      session.encounter=session.valet.prompt(session.pose)??session.encounter;
      walk.update(city,driver,dt,bodyVisible);
      city.prepareWalkView(camera,session.launch,session.gondola,session.balloon);
    }
    const target=session.pose ?? driver;
    sun.target.position.set(target.x*scale,ground+target.height*scale,target.z*scale);
    city.light.illuminate(scene,sky,sun,scale);
    beams.update(rig,city.light.lamps.value,brake,reverse,city.beamReach,beam,session.indicators);
  }
  let arrivedUntil=0;
  function blocked(position:T.Vector3,yaw:number) {
    if (!city) return false;
    for (const d of samples) {
      const x = position.x/scale + Math.cos(yaw)*d;
      const z = position.z/scale - Math.sin(yaw)*d;
      const previous=position.y/scale;
      const floor=parkingY(x,z,previous);
      if (floor!==undefined && Math.abs(floor-previous)>1.6) return true;
      const farm=farmRoad(x,z,radius);
      if ((farm===undefined && !accessible(x,z)) || inWater(x,z,waterRadius) ||
        city.blocked(x,z,floor??farm??groundAt(x,z),radius)) return true;
    }
    return false;
  }
  const enter=(rig:T.Group)=>city && walk.enter(city,pose(rig));
  function handOver(rig:T.Group,speed:number) {
    if(!city || !session.valet.begin(pose(rig),speed))return false;
    if(enter(rig))return true;
    session.valet.clear();
    return false;
  }
  function render(renderer:T.WebGLRenderer,rig:T.Group){
    if(!session.pose || !sun.visible)return entry.render(renderer,scene,camera);
    try {
      shadows.limit(rig,camera);
      entry.render(renderer,scene,camera);
    } finally {
      shadows.restore();
    }
  }
  return { prepare:entry.prepare, render, setVisible, update, blocked, enter, handOver, exit:walk.exit,
    get cameraReach(){return city?.cameraReach;},
    bay:(rig:T.Group)=>city?.homes.nearby(pose(rig))?.entrance,
    paving:(x:number,z:number,r:number)=>city?.world.visible ? city.paving(x,z,r):undefined,
    get lampLevel() { return city?.light.lamps.value??0; },
    get daylight() { return city?.light.daylight??0; },
    get nearbyLamps() { return city?.nearbyLamps; },
    get front() { return city?.world.visible ? city.light.front:undefined; },
    glassRain(rig:T.Group) {
      if(!city?.world.visible || !city.light.front.rain.value)return 0;
      // Sample at the windscreen, not the rear axle. An underground
      // deck can also be dry while the surface above it is wet.
      const u=axles.front+(model==="sierra" ? .89:.68);
      const x=rig.position.x/scale+u*Math.cos(rig.rotation.y);
      const z=rig.position.z/scale-u*Math.sin(rig.rotation.y);
      const covered=garageCover(siteAt(x,z),rig.position.y/scale-u*Math.sin(rig.userData.pitch??0));
      return city.light.front.rain.value*exposure(x,z)*(1-covered);
    },
    wetAt(rig:T.Group) {
      const wet=city?.light.front.wet.value??0;
      return wet ? wet*tireExposure(rig.position.x/scale,rig.position.z/scale,-rig.rotation.y,axles,
        rig.position.y/scale,rig.userData.pitch):0;
    },
    get surroundings() { return city?.surroundings; },
    get sightLine() { return city?.beamReach; },
    get station() { return session.radio ? city?.broadcast:undefined; },
    dispose() {
      tank.stop();
      window.removeEventListener("pagehide",tank.save);
      checkFuel(false);
      beams.dispose();
      entry.dispose(); walk.dispose(); city?.dispose(); sun.shadow.dispose();
    } };
}
