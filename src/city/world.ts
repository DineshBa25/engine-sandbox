import {ruralSigns} from "./visibility";
import {transfers} from "./aviation/groundTransport";
import {apronZ,streetZ} from "../aircraft/jet/alderArrival";
import {indoors as inRoasters} from "../aircraft/jet/pier";
import {visitFloor} from "../aircraft/jet/arrivals";
import { buildNow } from "./entry";
import { CityLayer, companionLayer } from "./cityLayer";
import { buildPackCityShading } from "./packedShading";
import {interiors} from "./inside/render";
import * as T from "three";
import { buildAirfield } from "../aircraft/airfield";
import {fieldRise,inFarmhouse,inPackingHouse,inWorkshop,workshop,packingHouse,orchardGate} from "./aviation/farmGround";
import {bottomland,buildLowlands,coastalView} from "./aviation/lowlands";
import {meadowTracks} from "./aviation/meadowTracks";
import { scenery } from "./scenery";
import { atStreetLevel } from "./paving";
import { edge, groundAt } from "./highlands/route";
import { buildParking } from "./parking";
import { enclosed, siteAt } from "./parking/sites";
import {forestFloor} from "./highlands/forestFloor";
import { buildTerrain } from "./highlands/terrain";
import { buildWilderness } from "./highlands/trail";
import { atTrailhead } from "./highlands/trailhead";
import { estates } from "./highlands/heights";
import { buildGlasshouse } from "./highlands/glasshouse";
import { buildDistricts } from "./districts";
import { streetNetwork } from "./streets";
import { driverBody } from "./fleet/footprint";
import {coast} from "./aviation/gannet";
import { waterfront } from "./waterfront";
import { connect, positions, lastSeen, type Vehicle } from "./traffic";
import { airport } from "./aviation/apron";
import { airTraffic } from "./aviation/traffic";
import { linerTraffic } from "./aviation/liner";
import type { Jet } from "../aircraft/jet/flight";
import { circuit, radar, type Miss,byScope } from "./aviation/pattern";
import type { Pose } from "./plan";
import { cityTraffic, touchesCar, type Motorist } from "./mobility";
import type { Rider } from "./cycling/dispatch";
import { buildFleet } from "./fleet";
import { busBody } from "./fleet/specs";
import { loadRoadCars } from "./fleet/load";
import { buildSidewalks } from "./sidewalks";
import { streetAudio } from "./ambience";
import { bays } from "./taxi/routes";
import { taxiStands } from "./taxi/stands";
import { dashboard } from "./taxi/dashboard";
import { matchday } from "./ballpark/matchday";
import { glassLift } from "./crown/tower";
import { inventory, touchesDisplay } from "./motors/lot";
import { validToss, type Toss } from "./park/fetch";
import { lighting } from "./lighting";
import { streetLamps } from "./streetLamps";
import { timeOfDay } from "./timeOfDay";
import type { RoadFrame } from "./roadFrame";
import type { Locals } from "./conversation";
import { rainfall } from "./weather/rain";
import { reflections } from "./weather/reflections";
import { tireSpray } from "./weather/spray";
import { wetTracks } from "./weather/tracks";
import { garageCover, tireExposure, type WheelStations } from "./weather/shelter";
import type { WeatherFront, SurfaceState } from "./weather/conditions";
import type { Service } from "./coffee";
import { viaduct } from "./rail/viaduct";
import { riverTrain } from "./rail/train";
import { liveLoop, nearestBus } from "./bus/line";
import { buildMotorPool } from "./bus/render";
import { buildShelters } from "./bus/shelters";
import { passage, hitsTrain, timetable } from "./rail/line";
import { hitsFerry } from "./ferry/line";
import { board, clearAt, destination } from "./roadside/dispatch";
import { equipment } from "./roadside/equipment";
import { encore, tracks as songs, validCue, setAt, type Cue } from "./festival/show";

// A drivetrain change remounts the renderer. Carry only the small simulation
// packet across that hand-off, never the old scene or its GPU buffers.
export type CitySnapshot={
  seconds:number; data:Float32Array; surface:SurfaceState; people:Float32Array; service:Float32Array;
  walkDelays?:Uint8Array;
  pierPeople?:Float32Array;
  penalties:ReturnType<typeof matchday>["decisions"];
  lift:ReturnType<typeof glassLift>["run"];
  toss?:Toss;
  cue?:Cue;
  misses?:(Miss|null)[];
};
let handoff:CitySnapshot|undefined;

type RoadEvents={
  axles?:WheelStations;
  basket?:import("./architecture/marketGoods").Basket;
  tires?:import("./tireSound").TireContact;
  wipers?:import("./weather/wiperMotor").WiperMotion;
  jet?:Jet;
  passenger?:import("../aircraft/jet/arrivals").Passenger;
  putting?:import("./hotels/putting/round").Round["sound"];
  mirror?:T.Camera;
  walker?:Pose; capture?:()=>RoadFrame; chat?:Locals;
  firstPerson?:Rider;
  lights?:Pick<RoadFrame,"kind"|"brake"|"velocity"|"beam"|"left"|"right"|"phase"|"reverse">;
  order?:Service; speaker?:number; radio?:boolean;
};

export const createCity=buildNow(buildCity);

export function* buildCity(vehicle: Vehicle, companion: T.Object3D, syncCar?:(road:RoadFrame|undefined,dt:number,front:WeatherFront,ambient:number)=>void, light=lighting()) {
  const resume=vehicle==="truck" ? handoff:undefined;
  yield "Airfield";
  const { world:outside, sky, meadow, mountains } = yield* buildAirfield(light,bottomland,orchardGate);
  const world=new CityLayer();
  world.add(outside);
  yield "Streets";
  const city = scenery(outside,light.lamps,light.front);
  const framePeaks=coastalView(mountains,city.view);
  const rooms=interiors(world,city.cut);
  const spray=tireSpray(outside,light.front,{sky:light.sky.haze,lamps:light.lamps,pools:city.shade.texture});
  const tyrePrints=wetTracks(outside,light.front);
  const signals = streetNetwork(city);
  yield "Downtown";
  const labels = yield* buildDistricts(city);
  const shower=rainfall(outside,light.front,labels.lobbyRoofs);
  yield "Transit";
  taxiStands(city);
  yield;
  viaduct(city);
  yield;
  const shuttle=riverTrain(city);
  let rail=passage(0);
  yield;
  const flow = cityTraffic(city.parking,true);
  yield;
  const buses=yield* buildMotorPool(city,flow.buses);
  yield;
  yield* buildShelters(city);
  const sceneKit=equipment(outside);
  yield;
  const life=yield* buildSidewalks(city,flow.pedestrians,flow.service);
  yield;
  const stadium=matchday(outside,resume?.penalties);
  const lift=glassLift(outside);
  const ferryPosition={x:0,z:0};
  let hornUntil=-1,nextHonk=0;
  let releaseHorn:(()=>void)|undefined;
  yield "Harbor";
  const harbor=waterfront(city);
  const crossing=coast(outside,light,city.solids);
  const wheelMarks=meadowTracks();
  const lowlands=yield* buildLowlands(outside,light,city.solids,meadow,city.view,wheelMarks,city);
  yield;
  const scan=airport(city);
  const flights=circuit();
  const fly=airTraffic(city);
  yield "Highlands";
  const ridgeFloor=forestFloor();
  const ridge=yield* buildTerrain(city,ridgeFloor);
  yield;
  const trail=yield* buildWilderness(city,ridgeFloor);
  yield;
  const mansions=estates(city);
  yield "Estate";
  const house=yield* buildGlasshouse(city);
  yield "Garages";
  const garages=yield* buildParking(city,world,stadium.scoreboard);
  yield "Buildings";
  yield* city.finishSteps();
  const instruments=vehicle==="truck" ? dashboard(outside):undefined;
  yield "Vehicles";
  const drawCars = yield* buildFleet(world,[...city.parking,...bays.map(r=>({...r,cab:true})),...inventory,...garages.terraceCars],light.lamps,city.shade,city.view,light.front);
  const glints=reflections(city,drawCars.signals,drawCars.lenses);
  yield "Lighting";
  yield* buildPackCityShading(world);
  const signs=vehicle==="truck" ? ruralSigns(outside):undefined;
  // Nothing above this point has been uploaded or attached to a live scene.
  // Start the external listeners and downloads only after the last yield.
  const audio=vehicle==="truck" ? streetAudio():undefined;
  const cancelLoading=loadRoadCars(drawCars.register);
  const nearby: Motorist[]=[];
  let seconds=resume?.seconds??0;
  let toss=resume?.toss;
  let cue=resume?.cue;
  let broadcast=setAt(seconds,cue);
  let previous=0;
  let lastDriver: Pose | undefined;
  if(resume) {
    handoff=undefined;
    flow.restore(resume.data);
    flow.pedestrians.restore(resume.people,resume.walkDelays,seconds);
    flow.pedestrians.pier.restore(resume.pierPeople);
    flow.service.restore(resume.service);
    light.front.restore(resume.surface);
    lift.set(resume.lift);
    flights.restore(resume.misses);
  }

  const remote=companionLayer(companion,city.view);
  outside.add(remote.group);
  const traffic = connect(vehicle);
  const tracks=flights.tracks.slice();
  const liners=vehicle==="truck" ? linerTraffic(outside,tracks):undefined;
  const facing=new T.Vector3();
  const peer = vehicle === "plane" ? "truck" : "plane";
  function snapshot():CitySnapshot {
    return {seconds,data:flow.snapshot(),surface:light.front.snapshot(),people:flow.pedestrians.snapshot(),
      walkDelays:flow.pedestrians.timing(),pierPeople:flow.pedestrians.pier.snapshot(),
      penalties:stadium.decisions,lift:lift.run,toss,service:flow.service.snapshot(),cue,misses:flights.snapshot()};
  }
  function dispose() {
    rooms.clear();
    if(liveLoop.buses===flow.buses) liveLoop.buses=[];
    cancelLoading();
    if(vehicle==="truck") handoff=snapshot();
    releaseHorn?.();
    audio?.dispose();
    traffic.dispose();
    city.shade.texture.dispose();
    city.shade.blockers.map.dispose();
  }
  let walkView:Pose|undefined;
  let parkingRow:ReturnType<typeof garages.update>;
  function renderTraffic(eye:Pose) {
    const call=flow.service.call;
    drawCars(flow.cars,eye,seconds,flow.trip,call && call.work<clearAt ? call.site.id:undefined,
      flow.service.seated,parkingRow,outside.visible);
  }
  function update(vehiclePose: Pose, camera: T.Camera, events:RoadEvents={}) {
    const {walker,capture,chat,lights,order,speaker,radio}=events;
    const person=events.passenger;
    const visitor=person?.phase==="walking" ? {x:person.origin.x+person.x,z:person.origin.z+person.z,
      height:visitFloor(person),heading:person.yaw,pitch:person.pitch,bank:0}:undefined;
    const p=visitor??walker??vehiclePose;
    signs?.(p.x,p.z,seconds);
    const alder=!!visitor && !!person?.alder;
    const terminal=!!visitor && !alder;
    surroundings.height=p.height;
    // Both driver cameras are ready. Walking still needs a simulation step
    // to determine the final camera position.
    walkView=walker;
    traffic.publish(vehiclePose,snapshot,capture,events.jet);
    const now=performance.now()/1000;
    // Bound catch-up after a slow frame. Five back-to-back city steps could
    // otherwise keep the next frame late long after a loading stall.
    const dt=previous ? Math.min(.1,now-previous) : 0;
    const road=traffic.road;
    const frame=traffic.takeFrame();
    if (frame && flow.restore(frame.data)) {
      seconds=frame.seconds;
      if(frame.people) flow.pedestrians.restore(frame.people,frame.walkDelays,seconds);
      flow.pedestrians.pier.restore(frame.pierPeople);
      if(frame.service) flow.service.restore(frame.service);
      flights.restore(frame.misses);
      if(frame.surface) light.front.restore(frame.surface);
      if(!frame.toss || validToss(frame.toss)) toss=frame.toss;
      if(!frame.cue || validCue(frame.cue,seconds)) cue=frame.cue;
      if(!frame.lift || (Number.isFinite(frame.lift.started) && typeof frame.lift.down==="boolean")) lift.set(frame.lift);
    }
    const driver=positions.truck;
    const roadUser=driverBody(driver,(lights??road)?.kind);
    const garage=siteAt(p.x,p.z);
    // Simulation and radio keep running, but don't submit the entire city
    // to the camera and shadow passes from inside a windowless basement.
    outside.visible=vehicle!=="truck" || !enclosed(garage,p);
    const covered=garageCover(garage,p.height);
    light.step(timeOfDay(),dt,seconds+dt,p.height,covered);
    // Project both lenses against this frame's weather before testing cells.
    if(vehicle==="truck"){
      light.roadLens(camera,world.scale.x);
      if(events.mirror)light.roadLens(events.mirror,world.scale.x);
    }
    if(walkView)city.view.defer();
    else city.view.prepare(camera,events.mirror);
    syncCar?.(road,dt,light.front,light.lamps.value);
    previous=now;
    if (!lastDriver || Math.hypot(lastDriver.x-driver.x,lastDriver.z-driver.z)>9) flow.clearSpawn(driver);
    lastDriver=driver;
    const onFoot=walker??road?.walker;
    const localWalker=walker && atStreetLevel(walker.height) ? walker:undefined;
    const pedestrian=onFoot && (atStreetLevel(onFoot.height) ||
      onFoot.z>=edge && Math.abs(onFoot.height-groundAt(onFoot.x,onFoot.z))<.2) ? onFoot:undefined;
    city.shopDoor.step(dt,walker??road?.walker);
    city.market.display?.(p,events.basket);
    // Leave the frame interval intact for wheel sweeps after traffic.
    let remaining=dt;
    while (remaining>0) {
      const tick=Math.min(remaining,.05);
      seconds+=tick;
      flow.step(tick,seconds,roadUser,pedestrian,light.front);
      remaining-=tick;
    }
    nearby.length=0;
    let alarm=0;
    for (const car of flow.cars) {
      if (car.duty==="responding") alarm=Math.max(alarm,Math.max(0,1-Math.hypot(car.x-p.x,car.z-p.z,p.height)/62)**2);
      if (Math.abs(car.x-p.x)<16 && Math.abs(car.z-p.z)<16) nearby.push(car);
    }
    const held=flow.signalHolds(seconds);
    signals(seconds,flow.pedestrians,held);
    timetable.seconds=seconds;
    rail=passage(seconds);
    shuttle.update(rail);
    const farm=lowlands(p.x,p.z,seconds,walker,order??road?.order,roadUser);
    const outbuilding=(p.height<packingHouse.level+6 && inPackingHouse(p.x,p.z)) ||
      (p.height<workshop.level+5 && inWorkshop(p.x,p.z));
    // The gables shelter the rooms. Keep rain visible through the glass
    // while attenuating the sound indoors.
    const farmhouse=outbuilding || (!!walker && inFarmhouse(p.x,p.z));
    if(events.jet){
      light.front.wind.x=0;
      light.front.wind.z=events.jet.windZ;
    }
    crossing.update(p.x,p.z,person?.alder ? undefined:person,events.jet?.elapsed);
    scan(seconds,events.jet,person?.alder ? person:undefined);
    flights.update(seconds,driver,positions.plane,vehicle==="plane" || Date.now()-lastSeen.plane<2200,pedestrian);
    fly(flights.tracks,seconds);
    for(const t of flights.tracks)tracks[t.id]=t;
    radar.tracks=tracks;
    liveLoop.buses=flow.buses;
    buses(p,seconds);
    const cafe=!!person?.shore && !person.ride && inRoasters(person);
    shower(p.x,p.z,seconds,p.height,nearestBus(flow.buses,p),rooms.indoor || cafe || outbuilding || !!(person?.pod && person.pod.elapsed>=0) || (alder && p.z<apronZ+6 && p.z>streetZ-6));
    const call=flow.service.call;
    glints(p,seconds,flow.cars,driver,lights??road,held,call && call.work<clearAt ? call.site:undefined);
    spray(p,flow.cars,driver,lights??road,events.axles);
    tyrePrints(events.tires);
    wheelMarks.step(driver,events.axles,events.tires,light.front.wet.value,dt);
    broadcast=setAt(seconds,cue);
    const ferry=harbor(seconds,broadcast,p);
    ferryPosition.x=ferry.x;
    ferryPosition.z=ferry.z;
    lift.update(seconds);
    board.current=call && destination(call);
    sceneKit(call,p,seconds);
    parkingRow=garages.update(p,driver,seconds,!!walker,lights?.velocity??road?.velocity);
    if(terminal && person && (person.x>331 || person.shore || person.ride))parkingRow=transfers(events.jet?.elapsed??seconds,person);
    // Keep the full traffic simulation and collision list during a walk.
    // Only the vehicle instances depend on the final camera direction.
    const lit=lights && (lights.beam!=="auto" || light.lamps.value>0);
    city.shade.blockers.begin(driver,world.scale.x,lit ? lights.kind:undefined,lights?.beam,city.solids);
    if(!walkView)renderTraffic(p);
    instruments?.(flow.trip,seconds);
    if(outside.visible){
      if(!city.view.waitForCamera(framePeaks))framePeaks();
      if(!walkView)city.detail(p.x,p.z,p.height,light.hazeDepth);
      ridge(p.z);
      trail(p.z);
      labels(p.x,p.z,p.height,seconds);
    }
    mansions.visible=Math.abs(p.z-1800)<1410;
    house.update(p,seconds,!!walker);
    if(outside.visible && !walker && house.room.visible)house.view.prepare(events.mirror ? undefined:camera);
    const live=traffic.jet;
    const jet=liners?.(p,seconds,light.lamps.value,live,!!walker && byScope(walker));
    remote.place(p,positions[peer],!!live);
    sky.position.copy(camera.position).sub(world.position).divideScalar(world.scale.x);
    const match=stadium.update(p,seconds,frame?.penalties);
    const encounter=life.update(p,seconds,roadUser,!!walker,{terminal,quay:terminal && !!person && person.x<0,alder,
      horn:seconds<hornUntil,match,toss,remote:road?.walker,chat,
      riders:flow.riders,firstPerson:events.firstPerson,
      order:order??road?.order,speaker:speaker??road?.speaker,broadcast,aircraft:tracks,buses:flow.buses});
    const walkSignal=localWalker ? flow.pedestrians.cue(localWalker,seconds):undefined;
    const drinking=labels.water.update(p,seconds,!!localWalker);
    camera.getWorldDirection(facing);
    audio?.current?.update(p,{jet,heading:Math.atan2(-facing.z,-facing.x),cars:nearby,dogs:life.dogs,walking:!!walker,alarm,ferry,seconds,train:rail,match,
      market:city.shopDoor,drinking:labels.water.sound,tires:events.tires,wipers:events.wipers,wet:light.front.wet.value*
        (events.axles ? tireExposure(driver.x,driver.z,driver.heading,events.axles,driver.height,driver.pitch):1-covered),
      rain:light.front.rain.value*(rooms.indoor || cafe || farmhouse ? .12:1-covered),order,signal:walkSignal,call,broadcast,radio,aircraft:flights.tracks,
      piano:house.music,vinyl:house.vinyl,jazz:garages.jazz,bowling:garages.bowling,film:house.film,birds:house.birds,
      spaJets:house.spaJets,fountain:house.fountain,barbecue:house.barbecue,billiards:house.billiards,
      sizzle:garages.sizzle,hydrophone:garages.hydrophone,meridian:house.meridian,putting:events.putting});
    return walker ? drinking??farm??atTrailhead(walker)??garages.encounter(walker,driver)??labels.hotel(walker)??(walker.height<groundAt(walker.x,walker.z)-.35 ?
      undefined:house.prompt(walker)??encounter):encounter;
  }
  function blocked(x:number,z:number,height=0,radius=1.2) {
    const deck=garages.blocked(x,z,height,radius);
    if(deck!==undefined)return deck;
    return height<groundAt(x,z)-.01 || height<fieldRise(x,z)-.09 || height<crossing.elevation(x,z)-.01 || house.gateBlocked(x,z,height,radius) || house.applianceBlocked(x,z,height,radius) ||
      city.solids.blocked(x,z,height,radius) || touchesDisplay(x,z,height,radius) ||
      hitsTrain(x,z,height,radius,rail) || hitsFerry(x,z,height,radius,seconds) ||
      nearby.some(car=>touchesCar(car,x,z,radius,height)) ||
      (height<busBody.height && ((height<1.6 && life.blocked(x,z,radius)) ||
        bays.some(r=>r!==flow.trip?.from && r!==flow.trip?.to && touchesCar(r,x,z,radius,height))));
  }
  function pause() {
    releaseHorn?.();
    releaseHorn=undefined;
    audio?.current?.quiet();
    traffic.pause();
    previous=0;
    nearby.length=0;
  }
  const cafes=city.storefronts.filter(shop=>shop.kind===0);
  function honk(model:RoadFrame["kind"],cabin:boolean,press:"held"|"tap"|undefined) {
    if(press==="held" && releaseHorn){
      hornUntil=seconds+1;
      return;
    }
    releaseHorn?.();
    releaseHorn=undefined;
    if(!press || seconds<nextHonk)return;
    nextHonk=seconds+.09;
    hornUntil=seconds+1;
    const stop=audio?.current?.honk(0,model,cabin,0,true);
    if(press==="held")releaseHorn=stop;
    else stop?.();
  }
  function greetDog(id:number) { life.greetDog(id,seconds); audio?.current?.woof(); }
  function serve() { audio?.current?.serve(); }
  function scanDrink() { audio?.current?.scan(); }
  function bell() { audio?.current?.bell(); }
  function ding() { audio?.current?.ding(); }
  function throwBall(next:Toss) { toss=next; audio?.current?.woof(); }
  function requestSong() {
    cue=encore(seconds,cue);
    return songs[cue.track].title;
  }
  const surroundings={cars:nearby,people:life.near,dogs:life.dogs,parked:drawCars.parkedNear,height:0};
  function prepareWalkView(camera:T.Camera,launch?:import("./highlands/landing/cruise").Cruise,gondola?:import("./highlands/tram/ride").Gondola,balloon?:import("./highlands/balloons/ride").BalloonTrip) {
    if(house.root.visible)house.moveBoat(seconds,launch);
    if(house.root.visible)house.liftCar(gondola?.elapsed);
    if(balloon)house.flyBalloon(balloon.elapsed);
    if(outside.visible && house.room.visible)house.view.prepare(camera);
    if(walkView) {
      // The suite mirrors see only layer 12. The room keeps reflected
      // furniture in view independently. Always filter the outdoor scene
      // against the walker's final lens, even beside the Glasshouse.
      city.view.prepare(outside.visible ? camera:undefined);
      renderTraffic(walkView);
      const {x,z,height}=walkView;
      if(outside.visible)city.detail(x,z,height,light.hazeDepth,inFarmhouse(x,z));
    }
  }
  return { world, rooms, cameraReach:city.solids.cameraReach, beamReach:city.solids.beamReach, homes:city.homes, addresses:city.addresses, paving:city.pavingTops.height, light, update, blocked, pause, dispose, cafes, honk, greetDog, serve, taxis:flow, stadium, lift, ferryPosition,surroundings,prepareWalkView,garages,officeAt:labels.officeAt,
    meter:city.market.meter,
    nearbyLamps:vehicle==="truck" ? streetLamps(city.shade.posts,city.solids.beamReach):undefined,
    deckBlocked:life.blocked,crossing:flow.pedestrians.cue,ding,bell,scanDrink,throwBall,aircraft:tracks,get toss(){return toss;},
    encore:requestSong,get broadcast(){return broadcast;},get seconds() {return seconds;} };
}
