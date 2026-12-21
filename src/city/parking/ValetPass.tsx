import {useState} from "react";
import type {RoadModel} from "../fleet/specs";
import {vehicles} from "../../components/powertrain/vehicles";
import type {Valet} from "./valet";
import "./valet.css";

export function ValetPass({valet,model}:{valet:Valet;model:RoadModel}) {
  const [expanded,expand]=useState(true);
  const {slip,transfer}=valet;
  if(transfer)return <div className="valet-curtain" role="status">
    <strong>{transfer.hotel.name}</strong>
    <span>{transfer.collect ? "Bringing your car to the door":"Parking at "+transfer.hotel.garage.name}</span>
  </div>;
  if(!slip)return null;
  const {hotel,serial,n,bay}=slip;
  return <div className="valet-claim">
    <button type="button" className="parking-pass" aria-expanded={expanded} onClick={()=>expand(!expanded)}>
      Valet {serial} <span aria-hidden="true">{expanded ? "-" : "+"}</span>
    </button>
    {expanded && <section aria-label="Valet claim ticket">
      <strong>{hotel.name}</strong>
      <span>{vehicles[model].name}</span>
      <b>{hotel.garage.name}<br/>B{n} &middot; Bay {bay}</b>
      <span>Collect at either hotel valet desk. Parking included.</span>
    </section>}
  </div>;
}
