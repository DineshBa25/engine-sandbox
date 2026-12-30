import { canTogglePark } from "./groundCue";
import { TouchButton } from "../controls/TouchButton";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { PilotController } from "../controls/pilotController";
import { TouchTakeover, useControllerStatus } from "../controls/ControllerPanel";
import type { Tilt } from "../controls/tilt";
import { FlightStick, FlightPedals } from "../controls/FlightPad";
import { leverPercent } from "../controls/analog";
import { LeverLabel } from "../controls/LeverLabel";
import type { FlightOptions } from "../controls/flight";
import { Instruments, Tachometer } from "./Instruments";
import { engineAction, skyhawkPedals, type Flight } from "./flight";

type Edit = (values: Partial<Flight>) => void;
type Props = { locked:boolean; controller:PilotController; moveYoke:(roll:number,pitch:number)=>void; tilt?:Tilt; data: Flight; edit: Edit; options: FlightOptions };

function Slider({ name, value, set, trim, keys, fine }: {
  fine:boolean;
  name: string; value: number; set: (n: number) => void; trim?: boolean; keys?: string;
}) {
  const reading=trim ? value : leverPercent(value);
  const position=reading==="<1" ? 1 : value;
  return (
    <LeverLabel className="flight-slider" fine={fine} value={position} change={set} trim={trim}>
      <span>{trim ? <><span className="trim-prefix">Pitch </span>trim</> : name} {keys && <kbd>{keys}</kbd>}</span>
      <output>{trim && value > 0 ? "+" : ""}{reading}{trim ? "°" : "%"}</output>
      <input type="range" aria-label={name} min={trim ? -10 : 0} max={trim ? 10 : 100} step={trim ? 0.25 : 1}
        value={position} aria-valuetext={reading==="<1" ? "Less than 1%" : undefined}
        style={{ backgroundSize: `${trim ? 50 + value * 5 : value}% 100%` }}
        onChange={(e) => set(Number(e.target.value))} onPointerUp={(e) => e.currentTarget.blur()} />
    </LeverLabel>
  );
}

export function EngineSwitch({ data, edit, deck }: Pick<Props,"data"|"edit"> & {deck?:boolean}) {
  const {label,change}=engineAction(data);
  const ignition = change && "ignition" in change;
  return <TouchButton className={deck ? "ignition" : undefined} disabled={!change}
    aria-keyshortcuts={ignition ? "I" : undefined}
    title={change && !ignition ? "Restore a full rich mixture before starting the engine" : undefined}
    onClick={()=>{ if(change) edit(change); }}>
    {deck && <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v10M6 5a9 9 0 1 0 12 0" /></svg>}
    {label}{deck && ignition && <kbd aria-hidden="true">I</kbd>}
  </TouchButton>;
}

export default function FlightDeck({ data, edit, options, tilt, moveYoke, controller, locked }: Props) {
  const deck = useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    if (deck.current) deck.current.inert = locked;
  },[locked]);
  const { ignition, brake } = data;
  const compact = useControllerStatus(controller)==="active" && options.compactGamepad;
  return (
    <section ref={deck} id="skyhawk-deck" className="flight-deck sim-console" aria-label="Aircraft controls"
      style={{"--deck-inset":(compact ? 0 : options.skyhawkInset)+"px"} as CSSProperties}
      data-swap={options.swap} data-translucent={options.translucent} data-compact={compact} data-large={options.large && !compact}>
      <div className="engine-block">
        <Tachometer rpm={data.rpm} />
        <div className="engine-info">
          <div className="section-label"><i className={ignition ? "on" : ""} />{ignition ? "Running" : "Engine off"}</div>
          <div className="engine-stats">
            <span className="digital-rpm">{Math.round(data.rpm)} RPM</span>
            <span>{Math.round(data.power)} HP</span>
            <span>{data.fuel.toFixed(1)} GAL</span>
            <span>{data.flow.toFixed(1)} GPH</span>
          </div>
        </div>
        <EngineSwitch data={data} edit={edit} deck/>
        <TouchButton className="brake" aria-label="Parking brake" disabled={!canTogglePark(data)}
          title="Set below 3 kt on the ground (B)"
          aria-keyshortcuts="B" aria-pressed={brake} onClick={() => edit({ brake: !brake })}>
          Park <kbd>B</kbd><span>{brake ? "On" : "Off"}</span>
        </TouchButton>
      </div>
      <div className="levers">
        <Slider fine={options.fineLevers} name="Throttle" value={data.throttle} set={(throttle) => edit({ throttle })} keys="W / S" />
        <Slider fine={options.fineLevers} name="Mixture" value={data.mixture} set={(mixture) => edit({ mixture })} />
        <Slider fine={options.fineLevers} name="Pitch trim" value={data.trim} set={(trim) => edit({ trim })} trim keys="[ / ]" />
      </div>
      <Instruments data={data} />
      <div className="switches">
        <div className="section-label" title="F extends one notch. Shift+F retracts one notch.">Flaps <kbd>F / ⇧F</kbd><output>{Math.round(data.flapAngle)}°</output></div>
        <div className="flaps" role="group" aria-label="Flaps">
          {[0, 10, 20, 30].map((flaps) =>
            <TouchButton key={flaps} aria-pressed={flaps === data.flaps} onClick={() => edit({ flaps })}>{flaps}°</TouchButton>)}
        </div>
        {compact ? <TouchTakeover controller={controller}/> :
          <FlightPedals options={options} takeover={controller.stop} pedals={skyhawkPedals(data)}
            setYaw={(yawInput,rudderHeld)=>edit({yawInput,rudderHeld})} setBrake={brakeInput=>edit({brakeInput})}/>}
      </div>
      {!compact && <FlightStick controller={controller} tilt={tilt} options={options} roll={data.aileron}
        pitch={data.elevator} change={moveYoke}/>}
    </section>
  );
}
