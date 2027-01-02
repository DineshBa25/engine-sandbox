import { WalkKeys } from "./walkKeys";
import { atStreetLevel } from "./paving";
import { depotWalk, fieldCurbs, walkCenter } from "./aviation/fieldWalks";
import { rampLanding } from "./curbRamps";
import { watchOrientation } from "../controls/pageFocus";
import { roadPad } from "../controls/road";
import * as T from "three";
import {explore,type Explorer} from "./inside/visit";
import {farmFloor,visitorLens,visitorMap} from "./aviation/farmGround";
import { accessible, edge, groundAt, lodge } from "./highlands/route";
import { guideLens, guidePanel } from "./highlands/highway";
import { onLanding } from "./highlands/landing/plan";
import { cruise,type Cruise } from "./highlands/landing/cruise";
import { aerialTour,type Gondola } from "./highlands/tram/ride";
import { balloonTour,type BalloonTrip } from "./highlands/balloons/ride";
import { upper, walkingSurface } from "./highlands/floors";
import {lens as poolLens,lookDown,pointCue} from "./highlands/billiards/lens";
import {puttingLens,overGreen,aimPutt} from "./hotels/putting/lens";
import {lens as watchLens,inspect} from "./highlands/timepieces/plan";
import { parkingY } from "./parking/sites";
import {hotelAt,hotelFloor} from "./parking/hotels";
import type {Tower} from "./offices/plan";
import {valet} from "./parking/valet";
import {parkingGuide} from "./parking/access";
import { terraceLens } from "./highlands/telescope";
import { swim, type Swim } from "./highlands/swim";
import { airfieldParking, airportAxis, airportBay, halfRoad, blocks, home, inWater, harbor, pier, pierWalk, onBoardwalk, soundPier, onSoundPier, deckHeight, walkableShore, type Point, type Pose } from "./plan";
import { visitorRows } from "./architecture/pineLayout";
import { passengerWalk, recessed } from "./airportBays";
import { audience, counter as brewBar } from "./festival/show";
import { atGate, boarding, nextCabin, rideStatus, type Ride } from "./harbor/ride";
import { coffeeStand } from "./harbor/boardwalk";
import { visit } from "./roadside/crew";
import { atClub, club } from "./harbor/course";
import { watch, type Spectator } from "./harbor/spectator";
import { followFlight, type Spotter } from "./aviation/spotter";
import { lookout, byScope, kiosk } from "./aviation/pattern";
import { menu, orderAt, paperCup, sameCounter, type Drink, type Order } from "./coffee";
import type { Encounter } from "./sidewalks";
import type { Purchase } from "./inside/shopping";
import { picnic } from "./inside/picnic";
import type { WalkCue } from "./crosswalks";
import { nearbyRank, type Itinerary, type Rank } from "./taxi/routes";
import type { Trip } from "./taxi/service";
import { unitsPerMetre as scale, vehicleLayout } from "../components/powertrain/layout";
import type { createCity } from "./world";
import { lampSwitch } from "./fleet/lamps";
import { indicatorState } from "../components/powertrain/roadLights";
import { atStadium, coffee, gate, gateHeading, pitch, type Visit } from "./ballpark/shootout";
import { atCrown, forecourt, insideDeck, coffeeBar, type Visit as TowerVisit } from "./crown/visit";
import { towerCamera } from "./crown/camera";
import { railCamera } from "./rail/camera";
import { rideBus, type Journey } from "./bus/ride";
import { followBike, type CycleTrip } from "./cycling/ride";
import { rideFerry, type Sailing } from "./ferry/ride";
import type { Port } from "./ferry/line";
import type { BusStop } from "./bus/line";
import { entry, stops, type Transit } from "./rail/line";
import { fetchCamera } from "./park/camera";
import { atPark, towardGate, windowSeat, type FetchVisit } from "./park/fetch";
import { atMotors, bar, insideHall, testDriveAt, toDoors } from "./motors/lot";
import type { RoadModel } from "./fleet/specs";
import { frontDoorExit, operateLatch, overlapsBody, walkaround, type Walkaround } from "./parked";
import { insideMarket, onForecourt } from "./fuel";
import { cost, isCan, marketVisit } from "./architecture/marketGoods";
import { join, talk, type Conversation } from "./conversation";
import type { directions } from "./navigation";
import { door, counter, insideCafe, isFlagship, sit, type Seat } from "./cafe/plan";
import { byShop, entryAim, insideBooks } from "./books/plan";
import { atReader, canRead, handoff, newLoan, submit } from "./books/club";
import { paperback } from "./books/paperback";
import { byMural } from "./architecture/trail";
import { newAlbum, streetLens } from "./architecture/album";
import {raceCamera,raceLens} from "./parking/circuit/lens";

type World=ReturnType<typeof createCity>;
type State={
  lookDrag?:{x:number;y:number;id:number};
  garageDoor?:import("./architecture/homeAccess").GarageAction;
  parking?:import("./parking/access").Pass;
  office?:Tower;
  liftFloor?:number;
  radio:boolean; song?:string;
  swimming?:Swim;
  launch?:Cruise;
  gondola?:Gondola;
  balloon?:BalloonTrip;
  pose?:Pose; encounter?:Encounter; carrying:boolean; reply?:string; speaker?:string;
  drink?:Drink; shop?:string; pending?:Order; offer?:number;
  cafeDistance?:number; brewing?:boolean;
  ride?:Ride; rideSeconds?:number; gateDistance?:number;
  match?:Visit; stadiumDistance?:number;
  fetch?:FetchVisit;
  demo?:RoadModel;
  claim?:import("./parking/keys").KeyFob;
  pickup?:import("./parking/keys").KeyFob;
  inspection:Walkaround;
  guidance?:ReturnType<typeof directions>;
  chat?:Conversation;
  seat?:Seat;
  transit?:Transit;
  bus?:Journey; waitBus?:BusStop; boardLoop?:boolean;
  cycle?:CycleTrip; joinRide?:boolean;
  sailing?:Sailing; joinFerry?:boolean; waitFerry?:Port;
  spectator?:Spectator;
  spotter?:Spotter;
  crossing?:WalkCue;
  tower?:TowerVisit; towerDistance?:number;
  rank?:Rank; routes?:Itinerary[]; destination?:Itinerary; trip?:Trip;
};
export function streetSession() {
  const state:State={carrying:false,inspection:{},radio:false};
  const market=marketVisit();
  const purchases:Purchase[]=[];
  type WalkHold="map"|"picker"|"estate"|"directory";
  const holds=new Set<WalkHold>();
  // Parking-brake resets must not release a held walking key or walk pad.
  return {...state,market,purchases,explore:{} as Explorer,valet:valet(),album:newAlbum(),loan:newLoan(),keys:new WalkKeys(),drivePad:roadPad(),toggle:false,action:false,indicators:indicatorState(),headlights:lampSwitch(),roofOpen:false,
    taxiMenu:false,skip:false,passenger:false,changeSeat:false,toggleStool:false,
    get walkBlocked() { return holds.size>0; },
    resetWalkInput() {
      this.keys.clear();
      this.lookDrag=undefined;
    },
    holdWalking(reason:WalkHold) {
      holds.add(reason);
      this.resetWalkInput();
      return ()=>{
        holds.delete(reason);
        this.resetWalkInput();
      };
    }};
}
export type StreetSession=ReturnType<typeof streetSession>;

export function curbside(driver:Pose,blocked:World["blocked"]) {
  const {x,z}=driver;
  const deck=parkingY(x,z,driver.height);
  const lobby=hotelAt(x,z);
  if(z>=edge || deck!==undefined || lobby || farmFloor(x,z)!==undefined) {
    for(const offset of [2,-2,1.56,-1.56,3,-3]) {
      const px=x-offset*Math.sin(driver.heading),pz=z+offset*Math.cos(driver.heading);
      const farm=farmFloor(px,pz,driver.height);
      const y=farm??parkingY(px,pz,driver.height)??groundAt(px,pz);
      if(Math.abs(y-driver.height)<.8 && (farm!==undefined || accessible(px,pz)) && !blocked(px,pz,y,.39)) return {x:px,z:pz};
    }
    return;
  }
  const stop=byMural(driver,blocked)??byShop(driver,blocked);
  if(stop) return stop;
  // The airfield has no building lots. Follow the actual recess, even
  // between the parking lines and the taxi, before looking across the road.
  const airportSide=Math.sign(z-airportAxis);
  if(Math.abs(Math.abs(z-airportAxis)-airportBay)<1 && recessed(x,airportSide)){
    const foot=airportAxis+airportSide*passengerWalk;
    for(const dx of [0,-.9,.9,-1.8,1.8]){
      if(!blocked(x+dx,foot,0,.45))return {x:x+dx,z:foot};
    }
    return;
  }
  // On other streets, step a little farther onto the same sidewalk.
  for(const {lane,stalls,side} of visitorRows){
    if(!stalls.some(s=>x>=s.left && x<=s.right && Math.abs(z-s.z)<1))continue;
    const foot=lane.from.z+side*Math.max(halfRoad+1.28,side*(z-lane.from.z)+2.54);
    for(const dx of [0,-.9,.9,-1.8,1.8]){
      if(!blocked(x+dx,foot,0,.45))return {x:x+dx,z:foot};
    }
  }
  if(Math.hypot(x-airfieldParking.x,z-airfieldParking.z)<6 && !blocked(lookout.x,lookout.z,0,.39)) return {...lookout};
  if(Math.abs(x-club.x)<10 && Math.abs(z-club.z)<6 && !blocked(club.x-6.4,z,0,.39))
    return {x:club.x-6.4,z};
  // Step beside the station doors, not into the two streams of commuters.
  for(const s of stops) {
    if(Math.abs(x-s.x)>3.18 || z<s.z+5 || z>s.z+12) continue;
    for(const dz of [4.32,3.54,1.84]) for(const dx of [0,1,-1,2,-2]) {
      if(!blocked(s.x+dx,s.z+dz,0,.39)) return {x:s.x+dx,z:s.z+dz};
    }
  }
  if(Math.abs(x-soundPier.x)<10 && z<harbor+17 && !blocked(soundPier.x,harbor+3,0,.45))
    return {x:soundPier.x,z:harbor+3};
  if(Math.abs(x-soundPier.x)<pier.width/2 && z<harbor+17 && !blocked(x,harbor+3,0,.45))
    return {x,z:harbor+3};
  // Only the west side has building lots. A blanket pier override used
  // to put drivers across two traffic lanes. Follow the actual parking
  // curb even outside the width of the pier itself.
  if(x>=pierWalk.start && x<pierWalk.end && z<=pierWalk.curb+halfRoad && z>=harbor) {
    const foot=pierWalk.curb-1.45;
    for(const delta of [0,-.9,.9,-1.8,1.8,-2.7,2.7]){
      const u=x+delta;
      if(u<pierWalk.start+.45 || u>pierWalk.end-.45 || Math.hypot(delta,foot-z)<2.5)continue;
      if(!blocked(u,foot,0,.45))return {x:u,z:foot};
    }
    return;
  }
  // The lot search only sees the opposite sidewalk here. Step onto
  // the public path on this side, without crossing the travel lanes.
  for(const curb of fieldCurbs){
    const {side,edge,spans}=curb;
    const alongX=curb!==depotWalk;
    const u=alongX ? x:z,v=alongX ? z:x;
    const d=(v-edge)*side;
    if(d<=0 || d>halfRoad)continue;
    for(const [a,b] of spans){
      if(u<a || u>b)continue;
      const across=edge+side*walkCenter;
      for(const delta of [0,-.9,.9,-1.8,1.8,-2.7,2.7]){
        const along=u+delta;
        if(along<a+.45 || along>b-.45 || Math.hypot(delta,across-v)<2.5)continue;
        const px=alongX ? along:across,pz=alongX ? across:along;
        if(!blocked(px,pz,0,.45))return {x:px,z:pz};
      }
      return;
    }
  }
  let best=18;
  let spot:Point|undefined;
  for (const b of blocks) {
    const l=b.length/2-1.28,w=b.width/2-1.28;
    const dx=x-b.x, dz=z-b.z;
    if (Math.abs(dx)>l+best || Math.abs(dz)>w+best) continue;
    for (const s of [-1,1]) {
      for (const [u,v] of [[T.MathUtils.clamp(dx,-l,l),s*w],[s*l,T.MathUtils.clamp(dz,-w,w)]]) {
        const px=b.x+u,pz=b.z+v;
        const d=Math.hypot(px-x,pz-z);
        if (d>2.5 && d<best && !blocked(px,pz,0,.45)) {
          spot={x:px,z:pz};
          best=d;
        }
      }
    }
  }
  const landing=spot && rampLanding(spot);
  if(landing && !blocked(landing.x,landing.z,0,.45))return landing;
  for(const side of [-1,1]) {
    if (spot) break;
    const px=x-Math.sin(driver.heading)*side*2.4,pz=z+Math.cos(driver.heading)*side*2.4;
    if (!blocked(px,pz,0,.45) && !inWater(px,pz,.4)) spot={x:px,z:pz};
  }
  return spot;
}

export function walkingCamera(session:StreetSession,camera:T.PerspectiveCamera,canvas:HTMLCanvasElement,kind:RoadModel="sierra") {
  const cup=paperCup(camera);
  const food=picnic(camera,session.purchases);
  const book=paperback(camera);
  const loan=session.loan;
  const tower=towerCamera(session,camera);
  const terrace=terraceLens(session,camera);
  const rail=railCamera(session,camera);
  const park=fetchCamera(session,camera);
  let lookPitch=0,lookYaw=0,manualLook=false,still=0,readingMap=0;
  let replyUntil=0, bob=0;
  let dropOff:(()=>void)|undefined, lastHeading=0;
  let rooms:World["rooms"]|undefined;
  function aimCue(e:PointerEvent){
    const game=session.seat?.pool;
    const golf=session.seat?.golf;
    if(!game && !golf)return false;
    const rect=canvas.getBoundingClientRect();
    const x=2*(e.clientX-rect.left)/rect.width-1,y=2*(e.clientY-rect.top)/rect.height-1;
    if(game)pointCue(game,camera.aspect,x,y);
    if(golf)aimPutt(golf,camera.aspect,x,y);
    return true;
  }
  function start(e:PointerEvent) {
    if (!session.pose || session.walkBlocked || session.fetch || session.seat?.desk?.viewing || session.seat?.watch) return;
    if(session.encounter?.pickHeight!==undefined){
      // Hand the current view to the drag without springing back up.
      session.pose.pitch+=lookPitch;
      session.pose.heading+=lookYaw;
      manualLook=true;
      lookPitch=lookYaw=0;
    }
    session.lookDrag={x:e.clientX,y:e.clientY,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
    aimCue(e);
  }
  function drag(e:PointerEvent) {
    const grab=session.lookDrag;
    if (!session.pose || session.fetch || session.seat?.desk?.viewing || !grab || grab.id!==e.pointerId) return;
    if(aimCue(e))return;
    const aim=session.tower?.pan??terrace.pan??session.pose;
    const factor=session.tower?.pan || terrace.pan ? camera.fov/72:1;
    aim.heading-=(e.clientX-grab.x)*.005*factor;
    aim.pitch=T.MathUtils.clamp(aim.pitch+(e.clientY-grab.y)*.004*factor,-1.15,1.1);
    grab.x=e.clientX; grab.y=e.clientY;
  }
  function release(e?:PointerEvent) {
    if (!e || session.lookDrag?.id===e.pointerId) session.lookDrag=undefined;
  }
  function key(e:KeyboardEvent) {
    const k=e.key.toLowerCase(), source=e.code || k;
    // The modifier state can change between keydown and keyup.
    if (e.type==="keyup") return session.keys.release(source);
    if (!session.pose || e.metaKey || e.ctrlKey || e.altKey || session.walkBlocked ||
        session.explore.menu || session.album.reviewing!==undefined ||
        e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
    if (["w","s","a","d","arrowleft","arrowright","arrowup","arrowdown","shift"].includes(k)) {
      e.preventDefault();
      if (!e.repeat) session.keys.press(source,k);
    }
  }
  function reset() { session.resetWalkInput(); }
  const stopWatching=watchOrientation(reset);
  canvas.addEventListener("pointerdown",start);
  canvas.addEventListener("pointermove",drag);
  canvas.addEventListener("lostpointercapture",release);
  window.addEventListener("keydown",key);
  window.addEventListener("keyup",key);
  window.addEventListener("blur",reset);
  window.addEventListener("pagehide",reset);
  function enter(city:World,driver:Pose) {
    const bay=city.homes?.nearby(driver);
    const beside=bay && [1.67,-1.67,1.52,-1.52].map(offset=>({
      x:driver.x-offset*Math.sin(driver.heading),z:driver.z+offset*Math.cos(driver.heading)
    })).find(p=>!city.blocked(p.x,p.z,driver.height,.34) && !overlapsBody(kind,driver,p.x,p.z));
    const apron=onForecourt(driver);
    const atDoor=apron ? frontDoorExit(driver,kind,city.blocked):undefined;
    const point=apron ? atDoor:beside || curbside(driver,city.blocked);
    if (!point) return false;
    const nearest=city.cafes.reduce((closest,c)=>Math.hypot(point.x-c.x,point.z-c.z)<Math.hypot(point.x-closest.x,point.z-closest.z) ? c:closest);
    const heading=entry(point) ? Math.PI/2:atPark(point) ? towardGate(point):atMotors(point) ? toDoors(point):atStadium(point) ? gateHeading(point) :
      atCrown(point) ? Math.atan2(point.z-forecourt.z,point.x-forecourt.x):
      onBoardwalk(point.x,point.z) ? Math.atan2(point.z-boarding.z,point.x-boarding.x):
      isFlagship(nearest) && Math.hypot(point.z-door.z,point.x-door.x)<12 ?
      Math.atan2(point.z-door.z,point.x-door.x):
      Math.hypot(nearest.x-point.x,nearest.z-point.z)<28 ?
      Math.atan2(point.z-nearest.z-nearest.side*4,point.x-nearest.x):driver.heading;
    session.pose={...home.truck,...point,height:farmFloor(point.x,point.z,driver.height)??groundAt(point.x,point.z),heading,pitch:entry(point) ? .22:atStadium(point) ? .259:atCrown(point) ? .22:0};
    const floor=parkingY(point.x,point.z,driver.height);
    // Broadcast the same pavement height on exit as on the first
    // walking tick, even on a field sidewalk outside the lot grid.
    session.pose.height=city.paving?.(point.x,point.z)??(bay || atDoor ? 0:session.pose.height);
    if(atDoor)Object.assign(session.pose,atDoor);
    const aim=entryAim(point);
    if(aim) session.pose.heading=Math.atan2(point.z-aim.z,point.x-aim.x);
    if(atClub(point)) Object.assign(session.pose,{heading:0,pitch:-.14});
    if(byScope(point)) Object.assign(session.pose,{heading:Math.PI*.25,pitch:.038});
    if(onSoundPier(point.x,point.z)) Object.assign(session.pose,{heading:Math.PI/2,pitch:.18});
    const call=city.taxis?.service?.call;
    if(call) Object.assign(session.pose,visit(call,driver,city.blocked));
    if(byMural(driver,city.blocked)) session.pose.heading=Math.PI;
    if(hotelAt(driver.x,driver.z))session.pose.heading=0;
    if(floor!==undefined) {
      Object.assign(session.pose,{...point,height:floor,pitch:0});
      session.pose.heading=parkingGuide(session.pose,driver,kind)?.heading??driver.heading;
    }
    camera.near=.09;
    camera.fov=72;
    camera.updateProjectionMatrix();
    return true;
  }
  function exit() {
    lookPitch=lookYaw=still=readingMap=0;
    manualLook=false;
    (session.explore.room?.address??session.explore.preview)?.entrance?.set(false);
    (session.explore.room?.address??session.explore.preview)?.patio?.set(false);
    rooms?.clear();
    rooms=undefined;
    session.explore={};
    session.valet.clear();
    terrace.exit();
    session.swimming=undefined;
    session.launch=undefined;
    session.gondola=undefined;
    session.balloon=undefined;
    park.exit();
    session.album.reviewing=undefined;
    session.album.start=session.album.shutter=false;
    loan.reading=loan.quiz=false;
    loan.answer=undefined;
    book.update(loan,false);
    tower.exit();
    session.towerDistance=undefined;
    dropOff?.();
    dropOff=undefined;
    session.trip=session.rank=session.destination=session.routes=undefined;
    session.skip=session.taxiMenu=false;
    session.passenger=session.changeSeat=false;
    session.pose=undefined;
    session.office=undefined;
    session.liftFloor=undefined;
    if(session.seat?.desk)session.seat.desk.viewing=false;
    if(session.seat?.pool)session.seat.pool.playing=false;
    if(session.seat?.golf)session.seat.golf.playing=false;
    if(session.seat?.watch)session.seat.watch.index=-1;
    session.seat=undefined;
    session.transit=undefined;
    session.bus=session.waitBus=undefined;
    session.boardLoop=false;
    session.sailing=session.waitFerry=undefined;
    session.joinFerry=false;
    if(session.cycle) {
      session.cycle.rider.bike.sprint=false;
      session.cycle.rider.bike.chosen=false;
    }
    session.cycle=undefined;
    session.joinRide=false;
    session.spectator=undefined;
    session.spotter=undefined;
    session.crossing=undefined;
    session.toggleStool=false;
    session.demo=undefined;
    session.claim=session.pickup=undefined;
    session.chat=undefined;
    session.inspection={};
    session.encounter=undefined;
    session.ride=session.gateDistance=session.rideSeconds=undefined;
    session.match=session.stadiumDistance=undefined;
    session.reply=undefined;
    session.action=session.toggle=false;
    session.offer=undefined;
    // The order stays at its counter; a collected drink goes in the car.
    session.market.clear();
    if(!session.carrying) session.drink=session.shop=undefined;
    food.hide();
    food.finish();
    cup.hide();
    camera.near=.55;
    reset();
  }
  function update(city:World,driver:Pose,dt:number,visible=true) {
    if(session.album.reviewing!==undefined) { reset(); return; }
    step(city,driver,dt,visible);
    book.update(loan,!!session.bus);
  }
  function step(city:World,driver:Pose,dt:number,visible:boolean) {
    const p=session.pose!;
    food.hide();
    if(session.market.basket && !insideMarket(p))session.market.clear();
    rooms=city.rooms;
    if(explore(session,city,camera,dt)){
      cup.hide();
      const room=session.explore.room;
      if(room?.plan.market && !session.explore.menu && !city.rooms.shop?.busy)
        food.show(performance.now()/1000,bob,undefined,0,room.plan.controls?.lit);
      return;
    }
    if(followBike(session,camera,city)) {
      cup.hide();
      return;
    }
    if(!canRead(session)) loan.reading=false;
    if(loan.quiz && !atReader(p)) {loan.quiz=false;loan.answer=undefined;}
    if(loan.quiz && loan.answer!==undefined) {
      session.speaker="Tess / Little Library";
      session.reply=submit(loan);
      session.action=false;
      replyUntil=performance.now()/1000+5.5;
      city.ding();
    }
    if(loan.reading || loan.quiz) {
      session.keys.clear();
      if(!session.bus && session.action) {
        loan.reading=loan.quiz=false;
        session.action=false;
      }
    }
    session.crossing=undefined;
    if(session.chat) talk(session,p);
    const canInspect=Math.abs(p.height-driver.height)<2.4 && (kind==="integra" || kind==="sierra") && visible && !session.chat && !session.tower && !session.fetch && !session.trip &&
      !session.match && !session.ride && !session.taxiMenu && !session.transit && !session.spectator && !session.spotter &&
      !session.bus && !session.waitBus && !session.boardLoop && !session.sailing && !session.joinFerry && !session.waitFerry;
    const panels=session.inspection;
    if(!canInspect) panels.reach=panels.open=undefined;
    const now=performance.now()/1000;
    const keys=session.keys, down=(k:string)=>Number(keys.has(k));
    const pan=session.tower?.pan??terrace.pan;
    if(pan) {
      const rate=camera.fov*dt*.012;
      pan.heading+=rate*(down("arrowright")+down("d")-down("arrowleft")-down("a"));
      pan.pitch=T.MathUtils.clamp(pan.pitch+rate*(down("arrowup")+down("w")-down("arrowdown")-down("s")),-1.15,1.1);
    } else if(session.seat?.pool || session.seat?.golf){
      const turn=down("arrowright")+down("d")-down("arrowleft")-down("a");
      const strength=down("arrowup")+down("w")-down("arrowdown")-down("s");
      const game=session.seat.pool??session.seat.golf!;
      game.adjust(turn*dt*(down("shift") ? .104:1.14),strength*dt*54);
    } else if(!session.fetch && !session.seat?.desk?.viewing && !session.seat?.watch) p.heading+=dt*1.8*(down("arrowright")-down("arrowleft"));
    if(terrace.update(p,city.stadium?.state)) {
      cup.hide();
      return;
    }
    if(balloonTour(session,camera,p,dt) || aerialTour(session,camera,p,dt) || cruise(session,camera,p,dt) || swim(session,camera,p,dt)) {
      cup.hide();
      return;
    }
    if(rideFerry(session,camera,city,dt)) {
      cup.update(session.carrying && !session.sailing?.view,session.drink??"house",now,0);
      return;
    }
    if(rideBus(session,camera,city)) {
      cup.hide();
      return;
    }
    if(session.taxiMenu && session.destination && session.routes?.includes(session.destination)) {
      session.trip=city.taxis.board(session.destination);
      dropOff=city.taxis.endTrip;
      lastHeading=session.trip.car.heading;
      p.heading=lastHeading+Math.PI;
      p.pitch=.28;
      session.reply=session.rank=session.routes=undefined;
      session.action=session.taxiMenu=false;
      cup.hide();
      session.passenger=session.changeSeat=false;
    }
    session.destination=undefined;
    if(session.trip) {
      const {car,phase,to}=session.trip;
      if(session.skip || (phase==="arrived" && session.action)) {
        dropOff?.();
        dropOff=undefined;
        session.trip=session.encounter=undefined;
        session.passenger=session.changeSeat=false;
        session.action=session.skip=false;
        // Look away from the road, toward the shops or the pier entrance.
        const curb=[0,1,-1,2,-2,3,-3,4,-4].map(dx=>({...to.curb,x:to.curb.x+dx}))
          .find(s=>!city.blocked(s.x,s.z,0,.36)) ?? to.curb;
        Object.assign(p,curb,{height:0,heading:atPark(curb) ? towardGate(curb):atMotors(curb) ? toDoors(curb):atStadium(curb) ? gateHeading(curb):-to.lane.dx*Math.PI/2,
          pitch:atStadium(curb) ? .259:0});
        session.reply=to.tip;
        session.speaker="Maya / Alder Taxi";
        replyUntil=now+4;
        reset();
      } else {
        p.x=car.x; p.z=car.z; p.height=1.2;
        p.heading+=car.heading-lastHeading;
        lastHeading=car.heading;
        const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
        if(session.changeSeat) {
          session.changeSeat=false;
          session.passenger=!session.passenger;
          p.heading=car.heading+Math.PI;
          p.pitch=session.passenger ? -.045:.28;
        }
        session.action=false;
        if(session.passenger) {
          // Eye point in the Prius front passenger seat (+Z is the driver's side).
          const s=Math.sin(car.heading),c=Math.cos(car.heading);
          camera.position.set((p.x-.031*c-.369*s)*scale,ground+1.165*scale,(p.z-.031*s+.369*c)*scale);
          camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
          return;
        }
        p.pitch=T.MathUtils.clamp(p.pitch,.09,1.22);
        const radius=Math.max(6.3,4.6/camera.aspect);
        const horizontal=radius*Math.cos(p.pitch);
        camera.position.set((p.x+horizontal*Math.cos(p.heading))*scale,
          ground+(1.14+radius*Math.sin(p.pitch))*scale,(p.z+horizontal*Math.sin(p.heading))*scale);
        camera.lookAt(p.x*scale,ground+1.14*scale,p.z*scale);
        return;
      }
    }
    session.rank=!session.fetch && !session.ride && !session.tower && !session.transit && !session.brewing && !insideHall(p) && !insideCafe(p) && !insideBooks(p) && !session.encounter?.demo ?
      nearbyRank(p):undefined;
    if(!session.rank) session.taxiMenu=false;
    if(session.taxiMenu && session.rank) {
      session.routes??=city.taxis.options(session.rank);
      session.action=false;
      return;
    }
    session.routes=undefined;
    if(followFlight(session,camera,city.aircraft)) {cup.hide();return;}
    if(park.update(city,dt)) {cup.hide();return;}
    if(watch(session,camera,city.seconds)) {cup.hide();return;}
    if(rail(city,dt)) {
      cup.update(session.carrying,session.drink??"house",now,0);
      return;
    }
    if(tower.update(city)) {
      cup.hide();
      return;
    }
    if(session.action && session.encounter?.stadium && !session.carrying && !session.brewing &&
        !session.match && atStadium(p)) {
      cup.hide();
      session.match={returnTo:{x:p.x,z:p.z},stands:false,state:city.stadium.state};
      session.rank=session.encounter=session.reply=undefined;
      session.action=false;
      session.changeSeat=true;
      reset();
    }
    if(session.match) {
      const visit=session.match;
      session.rank=undefined;
      if(session.action) {
        Object.assign(p,visit.returnTo,{height:0,pitch:.259,heading:gateHeading(visit.returnTo)});
        session.match=undefined;
        session.action=session.changeSeat=false;
        camera.fov=72;
        camera.updateProjectionMatrix();
        reset();
      } else {
        if(visit.choice!==undefined) {
          city.stadium.shoot(city.seconds,visit.choice);
          visit.choice=undefined;
        }
        visit.state=city.stadium.state;
        if(session.changeSeat) {
          session.changeSeat=false;
          visit.stands=!visit.stands;
          const [x,y,z]=visit.stands ? [41,7.9,31.3]:[26.7,2.54,.81];
          Object.assign(p,{x:pitch.x+x,z:pitch.z+z,height:y,
            heading:Math.atan2(z,x-(visit.stands ? 41:44)),pitch:visit.stands ? -.18:-.157});
        }
        const fov=Math.max(visit.stands ? 44:32,2*Math.atan(.33/camera.aspect)*180/Math.PI);
        if(fov!==camera.fov) {
          camera.fov=fov;
          camera.updateProjectionMatrix();
        }
        const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
        camera.position.set(p.x*scale,ground+p.height*scale,p.z*scale);
        camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
        return;
      }
    }
    if (session.action && session.encounter?.ride && !session.carrying && !session.brewing &&
        !session.ride && atGate(p)) {
      cup.hide();
      session.ride={...nextCabin(city.seconds),returnTo:{x:p.x,z:p.z},boarded:false};
      session.rank=undefined;
      session.action=false;
      session.reply=undefined;
    }
    if (session.ride) {
      const ride=session.ride;
      const status=rideStatus(ride,city.seconds);
      if (session.action || status.phase==="done") {
        Object.assign(p,ride.returnTo,{height:0,heading:-Math.PI/2,pitch:0});
        session.ride=undefined;
        session.action=false;
        reset();
      } else {
        session.rideSeconds=status.seconds;
        if (status.phase==="riding") {
          if (!ride.boarded) {
            p.heading=-Math.PI/2;
            p.pitch=-.14;
            ride.boarded=true;
          }
          p.x=status.x; p.z=status.z; p.height=status.height;
        }
        camera.position.set(p.x*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+
          scale*(1.77+(ride.boarded ? p.height:pier.deck)),p.z*scale);
        camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
        return;
      }
    }
    if(session.toggleStool || !session.seat && session.action && session.encounter?.place && !session.carrying && !session.brewing) {
      if(session.seat) {
        if(session.seat.remote || session.seat.desk || session.seat.service || session.seat.picnic)session.reply=undefined;
        food.finish();
        if(session.seat.desk)session.seat.desk.viewing=false;
        if(session.seat.pool)session.seat.pool.playing=false;
        if(session.seat.golf)session.seat.golf.playing=false;
        if(session.seat.watch)session.seat.watch.index=-1;
        Object.assign(p,session.seat.returnTo);
        session.seat=undefined;
      } else if(!session.chat) {
        session.seat=sit(p,session.encounter?.place);
        if(session.seat?.service || session.seat?.pool || session.seat?.golf || session.seat?.watch)session.reply=undefined;
        if(session.seat?.pool)session.seat.pool.playing=true;
        if(session.seat?.golf)session.seat.golf.playing=true;
      }
      session.action=session.toggleStool=false;
      reset();
    }
    if(session.seat) {
      if(session.seat.race && session.action){
        session.seat.service!().use();
        session.action=false;
      }
      const game=session.seat.pool??session.seat.golf;
      if(game && session.action){
        game.shoot();
        session.action=false;
      }
      if(session.seat.watch && session.action) {
        session.seat.watch.next();
        session.action=false;
      }
      const {stool,name,service}=session.seat;
      session.encounter=service ? {...stool,name,reply:"",...service()}:food.offer(session.seat,now);
    }
    const f=down("w")+down("arrowup")-down("s")-down("arrowdown"),r=down("d")-down("a");
    const speed=(keys.has("shift") ? 4.6 : 2.35)/Math.max(1,Math.hypot(f,r));
    const ux=Math.cos(p.heading),uz=Math.sin(p.heading);
    function clear(x:number,z:number) {
      if(session.tower?.deck) return insideDeck(x,z) && !city.deckBlocked(x,z,.29);
      if (Math.abs(p.height-driver.height)<2.4 && overlapsBody(kind,driver,x,z,panels.open)) return false;
      const farm=farmFloor(x,z,p.height);
      const floor=farm??city.officeAt?.(x,z,p.height)?.floor??hotelFloor(x,z,p.height)??parkingY(x,z,p.height)??walkingSurface(x,z,p.height);
      if(Math.abs(floor-p.height)>.39) return false;
      return (farm!==undefined || accessible(x,z) || onLanding(x-lodge.x,z-lodge.z)) && walkableShore(x,z) && !city.blocked(x,z,floor,.29);
    }
    const x=p.x+dt*speed*(-f*ux+r*uz),z=p.z+dt*speed*(-f*uz-r*ux);
    if(!session.seat) {
      if (clear(x,p.z)) p.x=x;
      if (clear(p.x,z)) p.z=z;
      bob+=dt*speed*Math.hypot(f,r)*4.5;
    }
    if(canInspect) {
      walkaround(panels,driver,p,city.blocked,kind);
      if(session.carrying || session.brewing) panels.reach=undefined;
      if(panels.reach) {
        session.reply=session.encounter=undefined;
        if(session.action) {
          operateLatch(panels,p,driver,kind);
          session.action=false;
        }
      }
    }
    session.office=city.officeAt?.(p.x,p.z,p.height);
    if(!session.tower?.deck){
      // The two Southport landings sit on the farm inset. Match the
      // wheel sampler where a curb rises above the underlying field.
      const farm=farmFloor(p.x,p.z,p.height);
      const slab=p.height<.5 ? city.paving?.(p.x,p.z):undefined;
      p.height=farm!==undefined ? Math.max(farm,slab??farm):
        session.office?.floor??hotelFloor(p.x,p.z,p.height)??parkingY(p.x,p.z,p.height)??
        slab??walkingSurface(p.x,p.z,p.height);
    }
    const deck=p.height || deckHeight(p.x,p.z);
    if(atStreetLevel(deck) && !session.seat) session.crossing=city.crossing?.(p,city.seconds);
    const eyeLevel=session.seat ? (session.seat.eyeHeight??1.424)+p.height:1.77+deck+.023*Math.sin(bob);
    const desk=session.seat?.desk;
    const timepiece=session.seat?.watch;
    const horizontal=session.seat?.minHorizontalFov;
    const byMap=Math.abs(p.x-visitorMap.x)<4 && Math.abs(p.z-visitorMap.z)<1.7;
    const reading=byMap && session.encounter?.readingMap &&
      still>.2 && !manualLook && !session.lookDrag && Math.abs(p.pitch)<.11;
    readingMap=byMap ? T.MathUtils.damp(readingMap,reading ? 1:0,8,dt):0;
    const fov=session.seat?.pool ? poolLens(camera.aspect):
      session.seat?.golf ? puttingLens(camera.aspect):
      session.seat?.race ? raceLens(camera.aspect):
      timepiece ? watchLens(timepiece.index,camera.aspect):
      horizontal ? Math.min(125,Math.max(72,2*Math.atan(Math.tan(horizontal*Math.PI/360)/camera.aspect)*180/Math.PI)):
      desk ? Math.max(desk.viewing ? 64:43,2*Math.atan(.505/camera.aspect)*180/Math.PI):
      session.seat?.remote ? Math.min(132,Math.max(51,2*Math.atan(.77/camera.aspect)*180/Math.PI)):
      Math.abs(p.z-guidePanel.z)<2 ? guideLens(p,camera.aspect):
      byMap ? visitorLens(p,camera.aspect,readingMap):
      streetLens(p,camera.aspect);
    if (Math.abs(camera.fov-fov)>.01) {
      camera.fov=fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(p.x*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+scale*eyeLevel,p.z*scale);
    // Glance down only after stopping in front of a low target such as
    // a bunch of grapes or a mailbox. Walking by or dragging stays free.
    const crop=session.encounter?.pickHeight;
    const moving=f || r || down("arrowleft") || down("arrowright");
    still=crop===undefined || moving || session.lookDrag ? 0:still+dt;
    const tray=session.encounter?.tray;
    if(!tray && crop===undefined)manualLook=false;
    else if(session.lookDrag || tray && moving)manualLook=true;
    if(tray || still>.2 || lookPitch || lookYaw) {
      let pitch=0,yaw=0;
      if(tray && !manualLook) {
        const dx=p.x-tray.x,dz=p.z-tray.z;
        const angle=Math.atan2(dz,dx)-p.heading;
        yaw=Math.atan2(Math.sin(angle),Math.cos(angle));
        // Frame the food just below centre. Leave the cook's face below
        // the taller toolbar on narrow screens, with space to lift the spoon.
        const below=.105-.052*T.MathUtils.smoothstep(camera.aspect,.77,1.6);
        const offset=Math.atan(2*below*Math.tan(fov*Math.PI/360));
        pitch=Math.atan2(tray.height-eyeLevel,Math.hypot(dx,dz))+offset-p.pitch;
      } else if(still>.2 && !manualLook && Math.abs(p.pitch)<.11 && crop!==undefined){
        const dx=p.x-session.encounter!.x,dz=p.z-session.encounter!.z;
        const angle=Math.atan2(dz,dx)-p.heading;
        const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
        if(Math.abs(turn)<.52){
          yaw=turn;
          pitch=Math.max(-1.1,Math.atan2(crop-eyeLevel,Math.hypot(dx,dz))+.061)-p.pitch;
        }
      }
      lookPitch=T.MathUtils.damp(lookPitch,pitch,9,dt);
      lookYaw=T.MathUtils.damp(lookYaw,yaw,9,dt);
      if(Math.abs(lookPitch)+Math.abs(lookYaw)<.001)lookPitch=lookYaw=0;
    }
    camera.rotation.set(p.pitch+lookPitch,Math.PI/2-p.heading-lookYaw,0,"YXZ");
    if(session.seat?.pool)lookDown(camera,p.height);
    if(session.seat?.golf)overGreen(camera);
    if(session.seat?.race)raceCamera(camera,p.height);
    if(timepiece && timepiece.index>=0)inspect(camera,p.height,timepiece.index);
    if(desk?.viewing){
      const [x,y,z,u,v,w]=desk.channel.view;
      const floor=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+(p.height-upper)*scale;
      camera.position.set((lodge.x+x)*scale,floor+y*scale,(lodge.z+z)*scale);
      camera.lookAt((lodge.x+u)*scale,floor+v*scale,(lodge.z+w)*scale);
    }
    session.gateDistance=onBoardwalk(p.x,p.z) ? Math.round(Math.hypot(boarding.x-p.x,boarding.z-p.z)):undefined;
    const stadiumDistance=Math.hypot(p.x-gate.x,p.z-gate.z);
    const towerDistance=Math.hypot(p.x-forecourt.x,p.z-forecourt.z);
    session.towerDistance=towerDistance<65 ? Math.round(towerDistance):undefined;
    session.stadiumDistance=stadiumDistance<82 ? Math.round(stadiumDistance):undefined;
    session.cafeDistance=insideCafe(p) ? Math.round(Math.hypot(counter.x-p.x,counter.z-p.z)):
      session.tower ? Math.round(Math.hypot(coffeeBar.x-p.x,coffeeBar.z-p.z)):
      Math.min(Math.round(Math.hypot(coffee.x-p.x,coffee.z+2.66-p.z)),
      Math.round(Math.hypot(windowSeat.x-p.x,windowSeat.z+1-p.z)),
      Math.round(Math.hypot(bar.x-p.x,bar.z+.87-p.z)),
      Math.round(Math.hypot(coffeeStand.x-p.x,coffeeStand.z+1.75-p.z)),
      Math.round(Math.hypot(brewBar.x-p.x,brewBar.z-p.z)),
      Math.round(Math.hypot(kiosk.x-p.x,kiosk.z+1.62-p.z)),
      ...city.cafes.map(c=>Math.round(Math.hypot(c.x-p.x,c.z+c.side*2.72-p.z))));
    if (now>replyUntil || session.encounter?.demo) session.reply=undefined;
    if(insideMarket(p) && !session.carrying && !session.pending && !session.chat && !loan.reading) {
      const {choice,purchase,scan}=session.market.update(p,session.action,now);
      session.action=false;
      session.encounter=choice ? {x:p.x,z:p.z,...choice,reply:""}:undefined;
      if(scan)city.scanDrink();
      if(purchase) {
        session.carrying=true;
        session.drink=purchase;
        session.shop=session.speaker="Alder Market";
        session.reply="Paid "+cost(purchase)+" · "+menu[purchase].name;
        replyUntil=now+3;
      } else if(choice)session.reply=undefined;
    }
    const e=session.encounter,order=session.pending;
    const claim=session.claim;
    session.claim=undefined;
    const floorChoice=session.liftFloor;
    session.liftFloor=undefined;
    const offer=session.offer;
    session.offer=undefined;
    if (order && now>=order.ready && session.brewing) {
      session.brewing=false;
      session.speaker=order.shop;
      session.reply="Your "+menu[order.drink].name.toLowerCase()+" is at the counter.";
      replyUntil=now+3;
    }
    if (order && !session.brewing && sameCounter(order,e)) {
      city.serve();
      session.pending=undefined;
      session.carrying=true;
      session.drink=order.drink;
      session.speaker=session.shop=order.shop;
      session.reply=order.reply;
      replyUntil=now+3;
    } else if (offer!==undefined && offer===e?.aid && session.carrying && session.drink) {
      const reply=city.taxis.service.share(offer,session.drink);
      if(reply) {
        session.carrying=false;
        session.speaker=e.name;
        session.reply=reply;
        replyUntil=now+4;
      }
    } else if(claim && claim===e?.fob && !session.brewing && !session.carrying) {
      session.pickup=claim;
    } else if (session.action && !session.brewing) {
      session.speaker=session.carrying ? session.shop:e?.replyName??e?.name;
      if (session.carrying) {
        session.carrying=false;
        session.market.clear();
        cup.sip(now);
        session.reply=menu[session.drink??"house"].taste;
      } else if(e?.fruit){
        if(!e.pick || e.pick()){
          food.collect(e.fruit,now);
          if(!e.pick)city.scanDrink();
          session.reply=e.reply;
        }
      } else if (e?.lift || e?.hotelLift) {
        session.reply=floorChoice===undefined || !e.lift ? e.use?.():e.lift.select(floorChoice);
        session.keys.clear();
        city.ding();
      } else if (e?.demo && testDriveAt(p)?.display===e.demo) {
        session.demo=e.demo;
      } else if(e?.show) {
        Object.assign(p,audience);
        if(e.show==="cue") {
          session.speaker="Sound Pier / Live";
          session.reply=city.encore()+" starts now!";
        } else session.reply=undefined;
        reset();
      } else if (e?.aid!==undefined) {
        session.reply=city.taxis.service.help(e.aid);
      } else if (e?.book) {
        session.speaker=e.name;
        session.reply=handoff(loan,p);
        replyUntil=now+5;
        session.action=false;
        city.ding();
        cup.hide();
        return;
      } else if (e?.locals) {
        join(session,kind,city.seconds,city.stadium.decisions);
      } else if (e?.cafe && !isCan(e.cafe)) {
        session.pending=orderAt(e,now);
        session.brewing=true;
        session.reply=menu[e.cafe].brew;
      } else {
        if (e?.dog!==undefined) city.greetDog(e.dog);
        session.reply=e?.use ? e.use():e?.reply;
      }
      replyUntil=now+3;
    }
    session.action=false;
    if(loan.reading || desk?.viewing || session.seat?.pool || session.seat?.golf || timepiece) cup.hide();
    else {
      const held=session.market.held;
      cup.update(session.carrying || !!held,held??session.drink??"house",now,bob,session.seat,session.market.basket);
      if(!session.carrying && !held && !session.brewing && !session.chat && !session.inspection.reach &&
        (session.seat ? session.seat.picnic:atStreetLevel(p.height) || farmFloor(p.x,p.z,p.height)!==undefined))
        food.show(now,bob,session.seat,city.light?.lamps.value);
    }
  }
  function dispose() {
    exit();
    book.dispose();
    food.dispose();
    canvas.removeEventListener("pointerdown",start);
    canvas.removeEventListener("pointermove",drag);
    canvas.removeEventListener("lostpointercapture",release);
    window.removeEventListener("keydown",key);
    window.removeEventListener("keyup",key);
    window.removeEventListener("blur",reset);
    window.removeEventListener("pagehide",reset);
    stopWatching();
  }
  return {enter,exit,update,dispose};
}
