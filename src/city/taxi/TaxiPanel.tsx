import type { StreetSession } from "../walk";
import { useLayoutEffect, useRef, useState } from "react";
import { Icon, RoadPanelTitle } from "../../components/SimulatorUI";
import { TouchButton, useTouchButton } from "../../controls/TouchButton";
import { watchHeldScroll } from "../../controls/heldScroll";
import { roadName } from "../streetNames";
import { turnSign } from "../junctions";
import { fare, type Trip } from "./service";
import "./taxi.css";

const distance=(m:number)=>m>=1000 ? (m/1000).toFixed(1)+" km":Math.round(m)+" m";

function dispatchLine(trip:Trip) {
  const {car,phase}=trip;
  if(phase==="boarding") return "We'll pull out as soon as there's a gap.";
  if(car.blockedByPlayer) return "There's a parked car up ahead.";
  if(car.wait>2) return car.lane.to.signal && car.distance>car.lane.length-17 ?
    "Waiting at the lights." : "Traffic's backed up a little.";
  if(trip.metres-car.odometer<60) return "I'll pull in on the right.";
  if(car.odometer<42) return "Buckle up. Drag to look around.";
  const turn=turnSign(car.lane,car.next);
  if(car.lane.length-car.distance<44 && turn)
    return (turn>0 ? "Right":"Left")+" onto "+roadName(car.next)+".";
  if(car.x<-642 && car.x>-768 && car.z<-228) return "That's the Alder River below us.";
  return "Open the map to see our route.";
}

export function TaxiCall({street}:{street:StreetSession}) {
  const button=useTouchButton();
  const expanded=street.taxiMenu;
  const wasOpen=useRef(false);
  useLayoutEffect(()=>{
    if(wasOpen.current && !expanded)button.current?.focus({preventScroll:true});
    wasOpen.current=expanded;
  },[expanded,button]);
  return <button type="button" className="taxi-call" ref={button} aria-expanded={expanded}
    aria-keyshortcuts="T" onClick={()=>street.taxiMenu=!street.taxiMenu}>Taxi<kbd aria-hidden="true">T</kbd></button>;
}

function Destinations({street,from,routes}:{street:StreetSession;from:string;routes:NonNullable<StreetSession["routes"]>}) {
  const list=useRef<HTMLDivElement>(null);
  const close=useTouchButton();
  useLayoutEffect(()=>{
    close.current?.focus({preventScroll:true});
    return watchHeldScroll(list.current!);
  },[close]);
  return <section className="cab-sheet" aria-label="Taxi destinations">
    <header>
      <div><b>Alder Taxi</b><RoadPanelTitle braking={false}>From {from}</RoadPanelTitle></div>
      <button type="button" className="road-panel-close" ref={close} aria-label="Close taxi destinations"
        onClick={()=>street.taxiMenu=false}><Icon name="close"/></button>
    </header>
    <div className="cab-stops" ref={list}>
      {routes.map(route=><TouchButton className="cab-stop" key={route.to.name}
        onClick={()=>street.destination=route}>
        <span>{route.to.name}</span><small>{distance(route.metres)}</small><em>{fare(route.metres)}</em>
      </TouchButton>)}
      {!routes.length && <p>Lane blocked. Move your car clear of the taxi stand.</p>}
    </div>
  </section>;
}

function Conversation({trip,shop}:{trip:Trip;shop?:string}) {
  const [answer,choose]=useState<string>();
  const toggle=useTouchButton();
  useLayoutEffect(()=>{
    if(answer)toggle.current?.focus({preventScroll:true});
  },[answer,toggle]);
  const questions=[
    ["What's at our stop?",trip.to.tip],
    ["Know a good cafe?",shop ? "You found "+shop+" already! I know that sleeve." :
      "Alder Coffee, right behind the Market Street stand. There's one on the pier, too."],
    ["Where's the best view?","Crown Center. Take the glass lift and try the binoculars facing the bay."],
    ["Why this route?",trip.path.length===2 ? "Just one junction on this one. We can stay in the same lane." :
      "I pick a route that puts you right by the curb. Saves you crossing traffic."],
  ];
  const open=answer!==undefined;
  return <footer onKeyDown={e=>{
    if(open && e.key==="Escape") {
      e.preventDefault();
      choose(undefined);
      toggle.current?.focus({preventScroll:true});
    }
  }}>
    {answer==="" ? <div className="cab-questions">
      {questions.map(([line,reply],i)=><TouchButton key={line} autoFocus={i===0} onClick={()=>choose(reply)}>{line}</TouchButton>)}
    </div> : <span aria-live="polite">{answer || dispatchLine(trip)}</span>}
    <button type="button" ref={toggle} aria-expanded={open} onClick={()=>choose(open ? undefined:"")}>
      {open ? "Done":"Chat"}
    </button>
  </footer>;
}

export function TaxiPanel({street}:{street:StreetSession}) {
  const {trip,rank,routes}=street;
  if(street.taxiMenu && rank && routes)return <Destinations street={street} from={rank.name} routes={routes}/>;
  if(!trip) return null;
  const {phase,car,metres}=trip;
  const arrived=phase==="arrived";
  return <section className="cab-meter" aria-label="Alder Taxi">
    <header>
      <div><b>{arrived ? "Arrived":"Maya · "+roadName(car.lane)}</b><strong>{trip.to.name}</strong></div>
      <div><em>{fare(car.odometer)}</em>
        <small>{arrived ? distance(metres)+" trip" : distance(Math.max(0,metres-car.odometer))+" left"}</small></div>
    </header>
    <progress value={car.odometer} max={metres} aria-label="Trip progress"/>
    {arrived ? <footer><span role="status">{trip.to.tip}</span>
      <TouchButton className="step-out" aria-keyshortcuts="E" onClick={()=>street.skip=true}>Step out</TouchButton>
    </footer> : <Conversation trip={trip} shop={street.carrying ? street.shop:undefined}/>}
  </section>;
}
