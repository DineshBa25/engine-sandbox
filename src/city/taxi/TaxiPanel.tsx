import type { StreetSession } from "../walk";
import { useState } from "react";
import { fare, type Trip } from "./service";
import "./taxi.css";

const distance=(m:number)=>m>=1000 ? (m/1000).toFixed(1)+" km":Math.round(m)+" m";

function dispatchLine(trip:Trip) {
  const {car,phase}=trip;
  if(phase==="arrived") return trip.to.tip;
  if(phase==="boarding") return "We'll pull out as soon as there's a gap.";
  if(car.blockedByPlayer) return "There's a parked car up ahead.";
  if(car.wait>2) return car.lane.to.signal && car.distance>car.lane.length-17 ?
    "Waiting for the green." : "Traffic's backed up a little.";
  if(trip.metres-car.odometer<60) return "I'll pull in on the right.";
  if(car.odometer<42) return "Buckle up. Drag to look around.";
  if(car.lane.length-car.distance<44 && car.next.dx!==car.lane.dx)
    return car.lane.dx*car.next.dz-car.lane.dz*car.next.dx>0 ? "Turning right here." : "Left at the junction.";
  if(car.x<-642 && car.x>-768 && car.z<-228) return "That's the Alder River below us.";
  return "Open the map to see our route.";
}

function Conversation({trip,shop}:{trip:Trip;shop?:string}) {
  const [answer,choose]=useState<string>();
  const questions=[
    ["What's at our stop?",trip.to.tip],
    ["Know a good cafe?",shop ? "You found "+shop+" already! I know that sleeve." :
      "Alder Coffee, right behind the Market Street stand. There's one on the pier, too."],
    ["Where's the best view?","Crown Center. Take the glass lift and try the binoculars facing the bay."],
    ["Why this route?",trip.path.length===2 ? "Just one junction on this one. We can stay in the same lane." :
      "I pick a route that puts you right by the curb. Saves you crossing traffic."],
  ];
  const arrived=trip.phase==="arrived";
  return <>
    {answer==="" && !arrived && <div className="cab-questions">
      {questions.map(([line,reply])=><button type="button" key={line} onClick={()=>choose(reply)}>{line}</button>)}
    </div>}
    <footer><span aria-live="polite">{!arrived && answer ? answer:dispatchLine(trip)}</span>
      {!arrived && <button type="button" onClick={()=>choose(answer===undefined ? "":undefined)}>
        {answer===undefined ? "Chat":"Done"}
      </button>}
    </footer>
  </>;
}

export function TaxiPanel({street}:{street:StreetSession}) {
  const {trip,rank,routes}=street;
  if(street.taxiMenu && rank && routes) return <div className="cab-sheet" aria-label="Taxi destinations" role="region">
    <header><div><b>Alder Taxi</b><strong>From {rank.name}</strong></div>
      <button type="button" onClick={()=>street.taxiMenu=false}>Close</button></header>
    {routes.map(route=><button className="cab-stop" type="button" key={route.to.name}
      onClick={()=>street.destination=route}>
      <span>{route.to.name}</span><small>{distance(route.metres)}</small><em>{fare(route.metres)}</em>
    </button>)}
    {!routes.length && <p>Lane blocked. Move your car clear of the taxi stand.</p>}
  </div>;
  if(!trip) return null;
  const {phase,car,metres}=trip;
  const arrived=phase==="arrived";
  return <div className="cab-meter">
    <header>
      <div><b>{arrived?"Arrived":"Maya / Alder Taxi"}</b><strong>{trip.to.name}</strong></div>
      <div><em>{fare(car.odometer)}</em>
        <small>{arrived ? distance(metres)+" trip" : distance(metres-car.odometer)+" left"}</small></div>
    </header>
    <progress value={car.odometer} max={metres} aria-label="Trip progress"/>
    <Conversation trip={trip} shop={street.carrying ? street.shop:undefined}/>
    {arrived && <button type="button" className="step-out" onClick={()=>street.skip=true}>Step out</button>}
  </div>;
}
