import {testDrives} from "../../../components/powertrain/testDrives";
import type {StreetSession} from "../../walk";
import type {KeyFob} from "../keys";
import type {PaintControls} from "./index";
import {models,swatches} from "./plan";
import "./paint.css";

type Props={street:StreetSession;controls:PaintControls;fob:KeyFob};
export function PaintPanel({street,controls,fob}:Props){
  const index=models.indexOf(fob.display);
  const car=testDrives[fob.display];
  const name=swatches.find(([,hex])=>hex===fob.paint)?.[0];
  return <section className="street-chat paint-controls" aria-label="Chroma paint studio">
    <div className="paint-model">
      <button type="button" aria-label="Previous car" onClick={()=>controls.change((index+models.length-1)%models.length)}>&lsaquo;</button>
      <div aria-live="polite"><strong>{car.label}</strong><span>{name} / {index+1} of {models.length}</span></div>
      <button type="button" aria-label="Next car" onClick={()=>controls.change((index+1)%models.length)}>&rsaquo;</button>
    </div>
    <div className="paint-swatches" role="group" aria-label="Body colour">
      {swatches.map(([title,color])=><button type="button" key={color} title={title} aria-label={title}
        aria-pressed={fob.paint===color} onClick={()=>controls.select(color)}><i style={{backgroundColor:color}}/></button>)}
    </div>
    <div className="paint-delivery">
      <button type="button" onClick={()=>controls.spinning=!controls.spinning}>{controls.spinning ? "Pause":"Rotate"}</button>
      <button type="button" aria-keyshortcuts="K" onClick={()=>street.claim=fob} title="Collect at the B4 exit ramp">Drive<kbd>K</kbd></button>
    </div>
  </section>;
}
