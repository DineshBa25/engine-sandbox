import type { DrivetrainTelemetry } from "../engine";
import { gearLabel, shift, sticks } from "./powertrain/manual";
import type { VehicleModel } from "./powertrain/vehicles";

export function Shifter({model,state}:{model:VehicleModel;state:DrivetrainTelemetry}) {
  const box=sticks[model];
  const stopped=state.vehicleSpeed<=.65;
  const gear=state.transmission==="R" ? -1:state.transmission==="N" ? 0:state.gear;
  const canSwap=state.vehicleSpeed<=.15;
  return <div role="group" aria-label="Gear selector" className="gear-buttons">
    {box && <button type="button" className="swap-box" disabled={!canSwap}
      aria-keyshortcuts="M" aria-label={state.manual ? "Switch to automatic":"Switch to manual"}
      title={canSwap ? "Switch transmission (M)":"Stop to switch transmission"}
      onClick={()=>shift("toggle")}>{state.manual ? "Auto":box.gears.length+"MT"}</button>}
    {state.manual && box ? <>
      <button type="button" className="clutch" aria-pressed={!!state.clutchDown}
        aria-keyshortcuts="Q" title="Hold clutch (Q)"
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);shift("press");}}
        onLostPointerCapture={()=>shift("release")}
        onKeyDown={e=>{if(e.key===" " || e.key==="Enter") shift("press");}}
        onKeyUp={e=>{if(e.key===" " || e.key==="Enter") shift("release");}}
        onBlur={()=>shift("release")}>Clutch</button>
      <button type="button" aria-label="Downshift" title="Downshift (comma)" disabled={gear<0 || (gear===0 && !stopped && state.rollingGear==="D")}
        onClick={()=>shift("down")}>−</button>
      <output aria-label="Selected gear">{gearLabel(state)}</output>
      <button type="button" aria-label="Upshift" title="Upshift (period)" disabled={gear===box.gears.length || (gear===0 && !stopped && state.rollingGear==="R")}
        onClick={()=>shift("up")}>+</button>
    </> : (["R","N","D"] as const).map((g,i)=>{
      const label=["Reverse","Neutral","Drive"][i];
      const locked=!stopped && g!==state.rollingGear && g!=="N";
      return <button key={g} type="button" aria-pressed={state.transmission===g}
        aria-keyshortcuts={String(i+1)} aria-label={"Select "+label} title={locked ? "Stop to change direction":label+" ("+(i+1)+")"} disabled={locked}
        onClick={()=>document.querySelector<HTMLButtonElement>('[data-group="trans"] [data-value="'+g+'"]')?.click()}>
        {g}
      </button>;
    })}
  </div>;
}
