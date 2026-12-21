import {engineLabel,testDrives} from "../../components/powertrain/testDrives";
import type {StreetSession} from "../walk";
import type {KeyFob} from "./keys";
import "./keys.css";

export function GalleryKeys({street,action,fob}:{street:StreetSession;action:string;fob:KeyFob}) {
  const car=testDrives[fob.display];
  return <section className="street-chat gallery-keys" aria-label="Glasshouse motor gallery">
    <div>
      <strong><i style={{background:fob.paint}}/>{car.name}</strong>
      <span>{engineLabel(car)}{car.turbo ? " turbo":""} / {car.torque} Nm / {car.gears.length}-speed</span>
    </div>
    <button type="button" onClick={()=>street.action=true}>{action}<kbd>E</kbd></button>
    <button type="button" aria-keyshortcuts="K" onClick={()=>street.claim=fob} title="Collect this car at the foot of the exit ramp">
      Drive this car<kbd>K</kbd>
    </button>
  </section>;
}
