import {atBay} from "../gannet";
import {BayChart} from "./BayChart";
import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {TouchButton} from "../../controls/TouchButton";
import type {Session} from "./session";
import type {CityMap} from "../../city/CityMap";

type Props = {sim:Session; pause:(open:boolean)=>void; runway:()=>void};

/** Mount the shared chart only on request. A modal keeps both instrument
 * layouts and the aircraft shortcuts inactive while the pilot reads it. */
export function JetMap({sim,pause,runway}:Props) {
  const bay=sim.state.gannet || atBay(sim.state) || (sim.state.returning && sim.state.height>0);
  const dialog=useRef<HTMLDialogElement>(null);
  const [Chart,setChart]=useState<typeof CityMap>();
  const [failed,setFailed]=useState(false);
  useLayoutEffect(()=>{
    const panel=dialog.current!;
    panel.showModal();
    return ()=>panel.close();
  },[]);
  useEffect(()=>{
    if(bay)return;
    let live=true;
    import("../../city/CityMap").then(module=>{
      if(live)setChart(()=>module.CityMap);
    },()=>{ if(live)setFailed(true); });
    return ()=>{ live=false; };
  },[bay]);
  return <dialog ref={dialog} className="flight-stage jet-map" aria-label={bay ? "Gannet Bay flight map":"Port Alder flight map"}
    onCancel={()=>pause(false)}>
    {bay ? <BayChart s={sim.state} close={()=>pause(false)}/> : Chart ? <Chart vehicle="plane" jet={sim.state} onFlightPause={pause}
      approach={()=>sim.start("final","Nose")}
      travel={place=>place.name==="Airfield" ? runway() : sim.start(place,"Chase")}/>
      : <div className="jet-map-loading">
          <span role="status">{failed ? "Map unavailable" : "Opening Port Alder…"}</span>
          <TouchButton onClick={()=>pause(false)}>Close map</TouchButton>
        </div>}
  </dialog>;
}
