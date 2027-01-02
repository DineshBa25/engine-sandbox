import { useEffect, useState, type ReactNode } from "react";
import type { StreetSession } from "./walk";
import "./street.css";
import { TaxiPanel } from "./taxi/TaxiPanel";
import { Scorebar } from "./ballpark/Scorebar";
import { DeckControls } from "./crown/DeckControls";
import { atMotors, entrance, insideHall } from "./motors/lot";
import { FetchControls } from "./park/FetchControls";
import { atPark, gate } from "./park/fetch";
import { menu } from "./coffee";
import { isCan } from "./architecture/marketGoods";
import { greenHint, insideMarket } from "./fuel";
import { door, insideCafe, seatAt } from "./cafe/plan";
import { ask, leaveChat } from "./conversation";
import { latchLabels } from "../components/powertrain/integra/latches";
import { vehicles } from "../components/powertrain/vehicles";
import { TransitControls } from "./rail/TransitControls";
import { BusControls } from "./bus/BusControls";
import { WalkPad } from "./WalkPad";
import { TouchButton } from "../controls/TouchButton";
import {Buildings,IndoorControls} from "./inside/BuildingControls";
import {shortcut as buildingKey} from "./inside/visit";
import { parkingGuide,shortcutFloor } from "./parking/access";
import { liftLevels } from "./parking/sites";
import {hotelGuide} from "./parking/hotels";
import {officeGuide} from "./offices/plan";
import { LiftPanel } from "./parking/LiftPanel";
import { ParkingPass } from "./parking/ParkingPass";
import { ScopePanel } from "./highlands/observatory/ScopePanel";
import { ValetPass } from "./parking/ValetPass";
import type { RoadModel } from "./fleet/specs";
import { GalleryKeys } from "./parking/GalleryKeys";
import { PaintPanel } from "./parking/atelier/PaintPanel";
import { FerryControls } from "./ferry/FerryControls";
import { CycleControls } from "./cycling/CycleControls";
import { steer } from "./cycling/dispatch";
import { stops } from "./rail/line";
import { onSoundPier } from "./plan";
import { audience } from "./festival/show";
import { callsigns } from "./aviation/pattern";
import { feet, knots } from "../aircraft/flight";
import { canRead, loanHint } from "./books/club";
import { ReadingControls } from "./books/ReadingControls";
import { AlbumViewer, PhotoWalk } from "./architecture/PhotoWalk";
import { photoWalk } from "./architecture/album";
import {farmHint} from "./aviation/farmGround";
import { edge, walkingHint } from "./highlands/route";
import {estateFloor} from "./highlands/guide/places";
import {EstateGuide} from "./highlands/guide/EstateGuide";
import {FilmControls} from "./highlands/cinema/FilmControls";
import {DeskControls} from "./highlands/desk/DeskControls";
import {PoolControls} from "./highlands/billiards/PoolControls";
import {PuttingPanel} from "./hotels/putting/PuttingPanel";
import {WatchControls} from "./highlands/timepieces/WatchControls";

function LocalChat({street}:{street:StreetSession}) {
  const chat=street.chat!;
  const other=chat.place===chat.options[0].place ? 1:0;
  const {place,routed}=chat;
  const active=()=>street.chat===chat && chat.place===place && chat.routed===routed;
  return <section className="street-chat local-chat" aria-label={"Talking with "+chat.name}>
    <div aria-live="polite"><strong>{chat.name}</strong><span>{chat.line}</span></div>
    <TouchButton className="end-chat" aria-label="Leave conversation" onClick={()=>{if(street.chat===chat)leaveChat(street);}}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </TouchButton>
    <div className="chat-options">
      {chat.place ? <>
        <TouchButton key={routed ? "thanks":"route-"+place} onClick={()=>{if(active())street.action=true;}}>
          {chat.routed ? "Thanks" : "Set GPS"}<kbd>E</kbd>
        </TouchButton>
        <TouchButton key={chat.options[other].place} onClick={()=>{if(active())ask(street,other);}}>
          {chat.options[other].ask}<kbd>{other+1}</kbd>
        </TouchButton>
      </> : chat.options.map((option,i)=>
        <TouchButton key={option.place} onClick={()=>{if(active())ask(street,i===0 ? 0:1);}}>
          {option.ask}<kbd>{i+1}</kbd>
        </TouchButton>)}
    </div>
  </section>;
}

export function StreetControls({street,speed,model,parkingBrake}:{
  street:StreetSession;speed:number;model:RoadModel;parkingBrake?:ReactNode
}) {
  const [,refresh]=useState(0);
  const moving=Math.abs(speed)>=.65;
  useEffect(()=>{
    const handle=window.setInterval(()=>refresh(n=>n+1),140);
    function shortcut(e:KeyboardEvent) {
      if(street.walkBlocked || street.valet.transfer)return;
      if(street.album.reviewing!==undefined) return;
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey ||
          e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if(e.key==="Escape" && e.defaultPrevented) return;
      if(!e.defaultPrevented && buildingKey(street,e))return;
      if(e.code==="KeyG" && street.garageDoor){
        street.garageDoor.use();
        return;
      }
      const scope=street.encounter?.scope;
      if(scope){
        if(e.code==="KeyE" || e.key==="Escape")street.action=true;
        if(e.code==="KeyV")scope.magnify();
        if(e.code==="BracketLeft" || e.code==="BracketRight")scope.choose(scope.index+(e.code==="BracketLeft" ? -1:1));
        return;
      }
      const desk=street.seat?.desk;
      if(desk && !street.loan.reading){
        if(e.code==="KeyC" || desk.viewing && e.key==="Escape"){
          desk.viewing=!desk.viewing;
          return;
        }
        if(e.code==="BracketRight" || e.code==="BracketLeft"){
          desk.select(desk.index+(e.code==="BracketRight" ? 1:-1));
          return;
        }
        if(e.code==="KeyE"){
          desk.toggle();
          return;
        }
      }
      const lift=street.encounter?.lift;
      const floor=lift && shortcutFloor(e.key,e.code,e.shiftKey);
      if(street.pose && lift && !street.carrying && !street.brewing && !street.chat && !street.loan.reading &&
        !street.loan.quiz && !street.inspection.reach && floor!==undefined) {
        if(floor<=liftLevels(lift.g) && floor!==lift.level){
          street.liftFloor=floor;
          street.action=true;
        }
        return;
      }
      if(street.pose && e.code==="KeyK" && street.encounter?.fob && !street.carrying && !street.brewing &&
        !street.inspection.reach) {
        street.claim=street.encounter.fob;
        return;
      }
      if(!street.pose && e.code==="KeyE" && street.parking?.take) {
        street.parking.take();
        return;
      }
      if(street.cycle) {
        const rider=street.cycle.rider;
        if(e.code==="KeyA" || e.code==="ArrowLeft") steer(rider,-1);
        if(e.code==="KeyD" || e.code==="ArrowRight") steer(rider,1);
        if(e.code==="KeyW" || e.code==="ArrowUp") steer(rider,0);
        if(e.key==="Shift") rider.bike.sprint=!rider.bike.sprint;
        if(e.code==="KeyC") street.changeSeat=true;
        if(e.code==="KeyE") street.action=true;
        if(e.code==="KeyF" || e.key==="Escape") street.toggle=true;
        return;
      }
      const {loan}=street;
      if(loan.quiz) {
        if(e.key==="1" || e.key==="2") loan.answer=e.key==="1" ? 0:1;
        if(e.key==="Escape") loan.quiz=false;
        if(e.code!=="KeyF") return;
      }
      if(e.code==="KeyL" && canRead(street)) {
        loan.reading=!loan.reading;
        return;
      }
      if(loan.reading && e.key==="Escape") {loan.reading=false;return;}
      if(loan.reading && !street.bus && e.code!=="KeyF" && e.code!=="KeyE") return;
      if(e.code==="KeyP" && photoWalk(street)?.v?.framed) {
        street.album.shutter=true;
        return;
      }
      if(street.sailing && e.code==="KeyG") {street.sailing.talk=true;return;}
      if(street.waitFerry && e.key==="Escape") {street.action=true;return;}
      if(street.bus && e.code==="KeyG") {street.bus.talk=true;return;}
      if(street.waitBus && e.key==="Escape") {street.action=true;return;}
      if(street.transit && e.key==="Escape" && ["arrived","platform"].includes(street.transit.phase)) {
        street.transit.leave=true;
        return;
      }
      if(street.chat) {
        if(e.key==="Escape") { leaveChat(street); return; }
        if(e.key==="1" || e.key==="2") { ask(street,e.key==="1" ? 0:1); return; }
      }
      if(street.fetch && e.key==="Escape") {
        street.fetch.leave=true;
        return;
      }
      if(street.pose && !street.chat && (e.code==="KeyB" || (street.seat && e.key==="Escape")) &&
          (street.seat || street.encounter?.place || seatAt(street.pose))) {
        street.toggleStool=true;
        return;
      }
      if((street.tower?.lens!==undefined || street.spectator || street.spotter) && e.key==="Escape") {
        street.action=true;
        return;
      }
      if(street.rank && (e.code==="KeyT" || (street.taxiMenu && e.key==="Escape"))) {
        street.taxiMenu=!street.taxiMenu;
        return;
      }
      if (e.code==="KeyF" || (street.pose && e.key==="Escape")) street.toggle=true;
      if (e.code==="KeyE" && (street.pose || street.carrying)) street.action=true;
      if (e.code==="KeyG" && street.pose && street.carrying && street.encounter?.acceptsCoffee)
        street.offer=street.encounter.aid;
      if (e.code==="KeyC" && (street.balloon || street.gondola || street.launch || street.sailing || street.bus || street.transit || street.trip || street.match || street.spectator || street.spotter || street.tower?.lens!==undefined)) street.changeSeat=true;
      if(street.spotter && e.code==="KeyV") street.spotter.scope=!street.spotter.scope;
      if(street.match) {
        if(e.code==="KeyA") street.match.choice=-1;
        if(e.code==="KeyS") street.match.choice=0;
        if(e.code==="KeyD") street.match.choice=1;
      }
      if (e.code==="KeyH" && !street.pose) street.drivePad.horn("key",true);
      if(!street.pose) {
        if(e.code==="KeyL") street.headlights.toggleHigh();
        if(e.code==="KeyJ") street.radio=!street.radio;
        if(e.code==="KeyZ") street.indicators.select("left");
        if(e.code==="KeyX") street.indicators.select("hazards");
        if(e.code==="KeyV") street.indicators.select("right");
      }
    }
    function releaseHorn(e:KeyboardEvent) {
      if(e.code==="KeyH")street.drivePad.horn("key",false);
    }
    window.addEventListener("keydown",shortcut);
    window.addEventListener("keyup",releaseHorn);
    return ()=>{
      window.clearInterval(handle);
      window.removeEventListener("keydown",shortcut);
      window.removeEventListener("keyup",releaseHorn);
      street.drivePad.horn("key",false);
    };
  },[street]);
  const {pose,encounter,reply,carrying,ride,match,tower,crossing,loan,garageDoor}=street;
  if(pose && (street.explore.room || street.explore.shore || street.explore.stands))
    return <IndoorControls street={street}/>;
  if(pose && street.seat?.golf)return <div className="on-foot">
    <PuttingPanel game={street.seat.golf} leave={()=>street.toggleStool=true}/>
  </div>;
  if(pose && encounter?.scope)return <div className="on-foot">
    <ScopePanel scope={encounter.scope} leave={()=>street.action=true}/>
  </div>;
  const watch=street.seat?.watch;
  const aerial=street.balloon??(street.gondola?.deck ? undefined:street.gondola);
  const books=pose && loanHint(pose,loan);
  const busy=loan.quiz || loan.reading;
  const roastery=pose && Math.hypot(pose.x-door.x,pose.z-door.z);
  const visit=street.spotter,track=visit?.track;
  const exploring=!street.sailing && !visit && !street.cycle && !street.bus && !street.spectator && !street.transit && (!tower || tower.deck && tower.lens===undefined);
  const drinkFirst=carrying && !encounter?.rail && !encounter?.busStop && !encounter?.port;
  const sip=street.drink==="cider" ? "Sip cider":isCan(street.drink) ? "Drink":"Sip coffee";
  const crew=street.spectator?.crews[street.spectator.index];
  const station=pose && Math.min(...stops.map(s=>Math.hypot(s.x-pose.x,s.z-pose.z)));
  const {reach,open,blocked}=street.inspection;
  const trail=photoWalk(street);
  const parking=pose && parkingGuide(pose);
  const hotel=pose && (street.office ? officeGuide(street.office,pose):hotelGuide(pose));
  if(pose && street.valet.transfer)return <ValetPass valet={street.valet} model={model}/>;
  let button=encounter?.action;
  if(street.brewing) button=undefined;
  else if(drinkFirst) button=sip;
  else if(encounter?.book && loan.borrowed) button=encounter.book==="desk" ? "Ask Nell":"Return book";
  else if(reach) {
    const part=reach.endsWith("Door") ? "door":reach.toLowerCase();
    button=blocked ? undefined:(open===reach ? "Close ":"Open ")+part;
  }
  return <>
    <AlbumViewer album={street.album}/>
    <div className={street.seat?.race ? "street-actions racing":"street-actions"}>
      <TouchButton className="street-switch" aria-keyshortcuts="F" disabled={moving && !pose} onClick={()=>street.toggle=true}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {pose ? <path d="M2 18v-7l3-6h14l3 6v7h-3v-2H5v2zM2 11h20M5 13h3m8 0h3"/> :
            <><circle cx="14" cy="4" r="2"/><path d="m4 12 2-3 6-2 4 5h4M12 7l-2 7 5 3 1 5M10 14l-2 5-4 3"/></>}
        </svg>
        {pose ? "Back to car" : moving ? "Stop to walk":"Walk"}<kbd aria-hidden="true">F</kbd>
      </TouchButton>
      {!pose && parkingBrake}
      {pose && <Buildings street={street}/>}
      {garageDoor && <TouchButton key={garageDoor.address} className="house-action" aria-keyshortcuts="G"
        aria-label={garageDoor.title} title={garageDoor.address} disabled={garageDoor.blocked}
        onClick={()=>{
          // The nearest garage can change between UI updates.
          const current=street.garageDoor;
          if(current?.address===garageDoor.address && current.title===garageDoor.title)current.use();
        }}>
        {garageDoor.title}<kbd>G</kbd>
      </TouchButton>}
      {pose && exploring && !street.chat && !busy && !street.seat?.pool && !street.seat?.race && !watch && !street.swimming && !street.launch && !street.gondola && !street.balloon && estateFloor(pose)!==undefined &&
        <EstateGuide pose={pose} street={street}/>}
      {street.parking && !street.seat && !encounter?.throughScope && (!pose || street.parking.plan) && <ParkingPass key={street.parking.name} pass={street.parking} model={model}/>}
      {pose && street.valet.slip && !parking && exploring && !busy &&
        <ValetPass valet={street.valet} model={model}/>}
      {canRead(street) && !loan.quiz && (!loan.reading || street.bus) &&
        <button type="button" onClick={()=>loan.reading=!loan.reading}>
          {loan.reading ? "Close book":"Read book"}<kbd>L</kbd>
        </button>}
      {!pose && <TouchButton className="live-radio" aria-pressed={street.radio}
          aria-keyshortcuts="J" aria-label="Sound Pier radio" title="Sound Pier live / 94.7 FM (J)"
          onClick={()=>street.radio=!street.radio}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 8 20 2M3 8h18v13H3zM6 11h5m-5 3h5m-5 3h5"/>
          <circle cx="16.5" cy="14.5" r="2.5"/>
        </svg>
        {street.radio ? street.song??"94.7 FM":"Radio"}<kbd>J</kbd>
      </TouchButton>}
      {!pose && carrying && <button type="button" className="to-go" disabled={moving}
        title={street.shop} onClick={()=>street.action=true}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M6 7l2 14h8l2-14M5 7l1-4h12l1 4M7 11h10M8 16h8"/>
        </svg>
        {moving ? menu[street.drink??"house"].name : sip}{!moving && <kbd>E</kbd>}
      </button>}
      {pose && carrying && encounter?.acceptsCoffee && !street.chat && !street.taxiMenu &&
        <button type="button" className="to-go" onClick={()=>street.offer=encounter.aid}>
          Offer {street.drink==="cider" ? "cider":isCan(street.drink) ? "drink":"coffee"} to {encounter.name}<kbd>G</kbd>
        </button>}
      {pose && !busy && !reach && !street.chat && street.rank && <button type="button" className="taxi-call" aria-expanded={street.taxiMenu}
        aria-keyshortcuts="T" onClick={()=>street.taxiMenu=!street.taxiMenu}>Taxi<kbd aria-hidden="true">T</kbd></button>}
      {pose && street.trip && <button type="button" onClick={()=>street.changeSeat=true}>
        {street.passenger ? "Chase view":"Passenger seat"}<kbd>C</kbd></button>}
      {pose && aerial && <>
        <button type="button" onClick={()=>street.changeSeat=true}>
          {aerial.outside ? street.balloon ? "Basket":"Cabin":"Outside"}<kbd>C</kbd></button>
        <button type="button" onClick={()=>{aerial.paused=!aerial.paused;}}>
          {aerial.paused ? "Resume trip":"Pause trip"}</button>
      </>}
      {pose && street.launch && <>
        <button type="button" onClick={()=>street.changeSeat=true}>
          {street.launch.chase ? "Helm":"Chase view"}<kbd>C</kbd></button>
        <button type="button" onClick={()=>{if(street.launch)street.launch.paused=!street.launch.paused;}}>
          {street.launch.paused ? "Resume tour":"Pause tour"}</button>
      </>}
      {pose && street.trip && street.trip.phase!=="arrived" &&
        <button type="button" onClick={()=>street.skip=true}>Skip ride</button>}
      {tower?.deck && exploring && <button type="button" disabled={street.brewing}
        onClick={()=>tower.descend=true}>Ride down</button>}
      {pose && !busy && !street.chat && (street.seat || encounter?.place && carrying || seatAt(pose)) &&
        <button type="button" className="to-go" onClick={()=>street.toggleStool=true}>
          {street.seat?.pool ? "Leave table":street.seat ? "Stand up":encounter?.place ? "Take a seat":"Window seat"}<kbd>B</kbd>
        </button>}
      {pose && !street.explore.near && !busy && !reach && !street.chat && exploring && !ride && !street.trip && !match && !street.fetch && !street.taxiMenu && !encounter?.demo && encounter?.throughScope===undefined && !street.seat?.remote && !street.seat?.desk && !street.seat?.service && !street.seat?.pool && !watch && !street.balloon && <small>{crossing ?
        <span className={"walk-cue "+crossing.phase}>
          {crossing.street}<strong>{crossing.phase==="walk" ? "Walk":crossing.phase==="wait" ? "Wait":"Finish crossing"}</strong>
          {crossing.phase==="finish" && crossing.remaining>0 && crossing.remaining+" s"}
        </span> : street.gondola || street.launch ? "Lake Alder" : encounter?.lift ? "Select floor" : street.seat?.name || hotel || greenHint(pose) || farmHint(pose.x,pose.z,pose.height) || (parking ? parking.text : pose.z>=edge ? walkingHint(pose) : trail ? <>Exchange St</> : tower ?
        <>Sky Bar &middot; {street.cafeDistance} m</> : books ? books : street.towerDistance!==undefined ?
        <>Sky lift &middot; {street.towerDistance} m</> : street.stadiumDistance!==undefined ?
        <>Gate 04 &middot; {street.stadiumDistance} m</> : street.gateDistance!==undefined ? <>Alder Eye &middot; {street.gateDistance} m</>:
        street.waitFerry ? <>F1 &middot; Bay ferry</> :
        atPark(pose) ? <>Fetch &middot; {Math.round(Math.hypot(pose.x-gate.x,pose.z-gate.z))} m</> :
        insideMarket(pose) ? street.market.held ? "Self checkout":carrying ? "Alder Market":"Cold drinks · Centre bays" :
        insideCafe(pose) ? <>Espresso bar &middot; {street.cafeDistance} m</> :
        roastery!==undefined && roastery<11 ? <>Roastery &middot; {Math.ceil(roastery)} m</> :
        encounter?.rowing ? <>River walk</> :
        encounter?.spotting ? <>Flight school</> :
        onSoundPier(pose.x,pose.z) ? <>Mixing desk &middot; {Math.round(Math.hypot(pose.x-audience.x,pose.z-audience.z))} m</> :
        station!==undefined && station<22 ? <>River Line &middot; {Math.round(station)} m</> :
        atMotors(pose) && pose.z>entrance.z-24 ?
        !insideHall(pose) ? <>Test drives &middot; {Math.ceil(Math.hypot(entrance.x-pose.x,entrance.z-pose.z))} m</> :
          <>Look toward a car</> :
        <>Alder Coffee &middot; {street.cafeDistance} m</>)}</small>}
    </div>
    {pose && ride && <div className="on-foot on-wheel">
      <div className="street-chat">
        <div>
          <strong>Alder Eye &middot; {ride.boarded ? Math.round(pose.height)+" m" : "Boarding"}</strong>
          <span>{ride.boarded ? "Drag to look around" : "Next cabin in "+street.rideSeconds+" s"}</span>
        </div>
        <button type="button" onClick={()=>street.action=true}>{ride.boarded ? "Exit ride":"Cancel"}<kbd>E</kbd></button>
      </div>
    </div>}
    {pose && <TaxiPanel street={street}/>}
    {pose && street.transit && <TransitControls street={street} trip={street.transit}/>}
    {pose && street.sailing && <FerryControls street={street} trip={street.sailing}/>}
    {pose && street.bus && <BusControls street={street} trip={street.bus}/>}
    {pose && street.cycle && <CycleControls street={street}/>}
    {pose && visit && track && <div className="on-foot on-wheel">
      <section className="street-chat transit-card" aria-label="Runway 36">
        <div>
          <strong>{callsigns[track.id].tail} &middot; {callsigns[track.id].name}</strong>
          <span>{track.phase} &middot; {Math.round(track.speed*knots)} kt &middot; {Math.round(track.height*feet)} ft AGL</span>
        </div>
        <button type="button" onClick={()=>street.changeSeat=true}>Next plane<kbd>C</kbd></button>
        <button type="button" onClick={()=>visit.scope=!visit.scope}>{visit.scope ? "Chase":"Scope"}<kbd>V</kbd></button>
        <button type="button" onClick={()=>street.action=true}>Leave<kbd>E</kbd></button>
      </section>
    </div>}
    {pose && crew && <div className="on-foot on-wheel">
      <section className="street-chat transit-card" aria-label="Alder Rowing Club">
        <div aria-live="polite">
          <strong>{crew.name} &middot; {crew.seats===2 ? "Double":"Quad"} scull</strong>
          <span>{crew.rate} strokes/min &middot; {(crew.speed*3.6).toFixed(1)} km/h</span>
        </div>
        <button type="button" onClick={()=>street.changeSeat=true}>Next crew<kbd>C</kbd></button>
        <button type="button" onClick={()=>street.action=true}>Leave<kbd>E</kbd></button>
      </section>
    </div>}
    {pose && match && <Scorebar street={street} visit={match}/>}
    {pose && street.fetch && <FetchControls street={street} visit={street.fetch}/>}
    {pose && tower && <DeckControls street={street} visit={tower}/>}
    {pose && exploring && !ride && !street.trip && !match && !street.fetch && !street.taxiMenu && <div className={street.launch ? "on-foot on-launch":"on-foot"}>
      {trail && <PhotoWalk street={street}/>}
      {busy ? <ReadingControls street={street}/> : street.chat ? <LocalChat street={street}/> :
        street.seat?.remote ? <FilmControls remote={street.seat.remote}/> :
        street.seat?.desk ? <DeskControls desk={street.seat.desk}/> :
        street.seat?.pool ? <PoolControls game={street.seat.pool}/> :
        watch ? <WatchControls watch={watch}/> :
        !drinkFirst && !street.brewing && !reach && encounter?.lift ?
        <LiftPanel lift={encounter.lift} street={street} action={encounter.action}/> :
        !drinkFirst && !street.brewing && !reach && encounter?.fob ?
        encounter.atelier ? <PaintPanel fob={encounter.fob} controls={encounter.atelier} street={street}/> :
        <GalleryKeys fob={encounter.fob} action={encounter.action} street={street}/> :
        (encounter || reply || carrying || reach) && <div className="street-chat walk-prompt"
          data-reading-map={encounter?.readingMap} data-brake={street.seat?.race && button==="Brake now" || undefined}>
        <div>
          <strong>{reach ? latchLabels[reach]:reply ? street.speaker : drinkFirst ? street.shop : encounter?.name}</strong>
          <span>{reach ? blocked ?? vehicles[model].name:
            reply ?? (drinkFirst ? menu[street.drink??"house"].name+" to go" : encounter?.line)}</span>
        </div>
        {button && <TouchButton key={button+(reach??"")} onClick={()=>{if(!street.chat)street.action=true;}}>
          {button}<kbd>E</kbd>
        </TouchButton>}
      </div>}
      {!busy && !encounter?.throughScope && !street.seat?.remote && !street.seat?.desk && !street.seat?.pool && !street.seat?.race && !watch && <div className="walk-guide">{street.gondola && !street.gondola.deck ? <>W faster &middot; </> : street.launch || street.balloon ? <>W faster &middot; S slow &middot; </> : street.swimming ? <>W A S D to swim &middot; Shift for faster strokes &middot; </> :
        street.waitBus || street.waitFerry ? "Boarding automatically / ":!street.seat && <>W A S D to walk &middot; Shift to run &middot; </>}Drag to look</div>}
      {!busy && !street.launch && !aerial && !street.seat && !street.waitBus && !street.waitFerry && <WalkPad street={street}/>}
    </div>}
  </>;
}
