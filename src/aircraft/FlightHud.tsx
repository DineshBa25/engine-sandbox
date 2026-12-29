import { TouchButton } from "../controls/TouchButton";
import { watchHeldScroll } from "../controls/heldScroll";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon, PowerSlider } from "../components/SimulatorUI";
import { TouchTakeover, useControllerStatus } from "../controls/ControllerPanel";
import { FlightPedals, FlightStick, type PedalReadings, type useFlightControls } from "../controls/FlightPad";
import { crosswindLabel, windLabel } from "../controls/flight";
import { feet, degrees } from "./flight";
import "./flightHud.css";
import "./touchFlight.css";

type Controls = ReturnType<typeof useFlightControls>;
export type FlightAdjustmentProps = {
  flaps:number; flapLabel?:string; flapAngle:number; trim:number; flapLimit:number; trimLimits:[number,number];
  moveFlaps:(direction:-1|1)=>void; moveTrim:(direction:-1|1)=>void;
};
type HudProps = {
  controls: Controls;
  data: {ias:number; taxiKnots?:number; height:number; heading:number; climb:number; windZ:number; windSouthKt?:number};
  guided: boolean;
  paused: boolean;
  pause?: ()=>void;
  warning?: string;
  advisory?: ReactNode;
  nav: ReactNode;
  menu: ReactNode;
  cameras: ReactNode;
  adjustments?: FlightAdjustmentProps | false;
  approach?: ReactNode;
  mixture?: {value:number; rpm:number; flow:number; change:(value:number)=>void};
  children?: ReactNode;
};

export function FlightHud({controls, data, guided, paused, pause, warning, advisory, nav, menu, cameras, adjustments, approach, mixture, children}: HudProps) {
  const [open, setOpen] = useState<"tools" | "views" | "adjust" | "mixture" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const options = useRef<HTMLElement>(null);
  useEffect(()=>{
    if (open!=="tools" || controls.focus) return;
    const panel = options.current!;
    panel.scrollTop = 0;
    return watchHeldScroll(panel);
  },[open,controls.focus]);
  const adjustable = !!adjustments && !paused;
  const adjusting = adjustable && open === "adjust";
  const canMix = !!mixture && !paused;
  useEffect(()=>{
    if ((!adjustable && open==="adjust") || (!canMix && open==="mixture")) setOpen(null);
  },[adjustable,canMix,open]);
  useEffect(()=>{
    if (!open) return;
    const dismiss = (e:PointerEvent) => {
      // Regripping the flight controls should keep open views and adjustments in reach.
      if (open==="mixture" && e.target instanceof Element && e.target.closest(".hud-inputs")) return;
      if ((open==="adjust" || open==="views") && e.target instanceof Element && e.target.closest(".flight-stick,.tilt-tools,.flight-pedals,.hud-power .sim-slider")) return;
      if (!(e.target instanceof Element) || !root.current?.contains(e.target) ||
          !e.target.closest(".hud-button,.hud-sheet,button.hud-tape")) setOpen(null);
    };
    const escape = (e:KeyboardEvent) => { if(e.key==="Escape") setOpen(null); };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("keydown", escape);
    return ()=>{
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("keydown", escape);
    };
  },[open]);
  const message=paused ? "Paused" : warning || (!open && advisory);
  const course = (Math.round(data.heading*degrees)%360+360)%360;
  const wind = guided && !data.windZ ? 0 : controls.options.windEastKt;
  const south=data.windSouthKt??0;
  const readings = <>
    {data.taxiKnots!==undefined
      ? <span aria-label="Ground speed" title="Ground speed in knots">{Math.round(data.taxiKnots)}<small>GS</small></span>
      : <span aria-label="Airspeed">{Math.round(data.ias)}<small>KT</small></span>}
    <span aria-label="Heading">{String(course).padStart(3,"0")}°
      {south!==0 ? <small className="hud-wind" title={"Wind from the "+(south>0 ? "north":"south")}>{crosswindLabel(south)}</small>:
        wind!==0 && <small className="hud-wind" title={"Wind from the "+(wind>0 ? "west":"east")}>{windLabel(wind)}</small>}
    </span>
    <span aria-label="Altitude">{Math.round(data.height*feet)}<small>FT</small></span>
    <span aria-label="Vertical speed">{Math.round(data.climb*feet*60)}<small>FPM</small></span>
  </>;
  return <div ref={root} className="flight-hud" data-large={controls.options.large} data-translucent={controls.options.translucent}>
    <div className="hud-bar">
      {controls.focus ? <TouchButton className="hud-button" aria-label="Show tools" title="Show tools"
        onClick={()=>{setOpen(null);controls.showTools();}}><Icon name="show"/></TouchButton> :
        <TouchButton className="hud-button" aria-label="Flight menu" aria-expanded={open==="tools"}
          onClick={()=>setOpen(open==="tools" ? null : "tools")}><Icon name={open==="tools" ? "close" : "menu"}/></TouchButton>}
      {adjustable ? <TouchButton className="hud-tape" aria-expanded={adjusting}
        aria-label="Flaps and trim" aria-describedby="flight-readings" title="Flaps and trim"
        onClick={()=>setOpen(adjusting ? null : "adjust")}>
        <b id="flight-readings">{readings}</b><Icon name="down"/>
      </TouchButton> : <div className="hud-tape" aria-label="Flight instruments">{readings}</div>}
      {!controls.focus && <TouchButton className="hud-button" aria-label="Camera views" aria-expanded={open==="views"}
        onClick={()=>setOpen(open==="views" ? null : "views")}><Icon name={open==="views" ? "close" : "camera"}/></TouchButton>}
      {pause && <TouchButton className="hud-button" aria-label={paused ? "Resume" : "Pause"} data-paused={paused}
        aria-keyshortcuts="Space" onClick={()=>{setOpen(null);pause();}}><Icon name={paused ? "play" : "pause"}/></TouchButton>}
    </div>
    {adjustments && !paused && (!open || adjusting) &&
      <section className={adjusting ? "hud-surfaces hud-sheet hud-adjust" : "hud-surfaces"}
        aria-label="Landing controls">
        <FlightAdjustments {...adjustments} approach={approach} openTrim={adjusting ? undefined : ()=>setOpen("adjust")}/>
      </section>}
    {open==="mixture" && !paused && mixture && <section className="hud-sheet hud-mixture" aria-label="Engine mixture">
      <PowerSlider name="Mixture" value={Math.round(mixture.value)} change={mixture.change} fine={controls.options.fineLevers}/>
      <div className="mixture-readings">
        <span>{Math.round(mixture.rpm)} RPM</span>
        <span>{mixture.flow.toFixed(1)} GPH</span>
      </div>
      <TouchButton className="hud-button" aria-label="Close mixture" onClick={()=>setOpen(null)}><Icon name="close"/></TouchButton>
    </section>}
    {message && <strong className="hud-message" role="status" data-advisory={!paused && !warning}>{message}</strong>}
    <section ref={options} hidden={controls.focus || open!=="tools"} aria-label="Flight options" className="hud-sheet hud-menu">
      {!controls.focus && nav}
      <div className="hud-options" onClick={e=>{if(e.target instanceof Element && e.target.closest("button")) setOpen(null);}}>
        <TouchButton onClick={()=>controls.expand(true)}><Icon name="layers"/>Full panel</TouchButton>
        {canMix && mixture && <TouchButton aria-label="Adjust mixture" onClick={event=>{
          event.stopPropagation();
          setOpen("mixture");
        }}>Mixture {Math.round(mixture.value)}%</TouchButton>}
        {menu}
      </div>
    </section>
    <section hidden={open!=="views"} aria-label="View options" className="hud-sheet hud-views"
      onClick={e=>{if(e.target instanceof Element && e.target.closest("button")) setOpen(null);}}>
      {cameras}
    </section>
    {children}
  </div>;
}

export function FlightAdjustments({flaps,flapLabel=String(flaps),flapAngle,trim,flapLimit,trimLimits,moveFlaps,moveTrim,openTrim,approach}:
  FlightAdjustmentProps & {openTrim?:()=>void;approach?:ReactNode}) {
  const trimLabel = "Trim "+Number(trim.toFixed(2));
  return <>
    <div className="step flap-step" role="group" aria-label={"Flaps "+flapLabel}>
      <TouchButton aria-label="Retract flaps" disabled={flaps<=0} onClick={()=>moveFlaps(-1)}>−</TouchButton>
      <span>Flaps {flapLabel}
        <i role="meter" aria-label="Flap position" aria-valuemin={0} aria-valuemax={flapLimit}
          aria-valuenow={Number(flapAngle.toFixed(1))} data-moving={flapAngle!==flaps}>
          <i style={{transform:`scaleX(${flapAngle/flapLimit})`}}/>
        </i>
      </span>
      <TouchButton aria-label="Extend flaps" disabled={flaps>=flapLimit} onClick={()=>moveFlaps(1)}>+</TouchButton>
    </div>
    {openTrim && approach}
    {openTrim ? <TouchButton className="hud-trim" aria-label="Adjust trim" aria-description={trimLabel} onClick={openTrim}>
      {trimLabel}<Icon name="down"/>
    </TouchButton> : <div className="step">
      <TouchButton aria-label="Nose down trim" disabled={trim<=trimLimits[0]} onClick={()=>moveTrim(-1)}>−</TouchButton>
      {trimLabel}
      <TouchButton aria-label="Nose up trim" disabled={trim>=trimLimits[1]} onClick={()=>moveTrim(1)}>+</TouchButton>
    </div>}
  </>;
}

type Inputs = {
  controls: Controls;
  roll:number; pitch:number; pedals:PedalReadings;
  yoke:(roll:number,pitch:number)=>void;
  rudder:(n:number,held:boolean)=>void;
  stop:(n:number)=>void;
  inset:number;
  lift:number;
  children: ReactNode;
};

/** Only primary controls share the viewport with the runway. Keep the
 * simulator's existing axis mapping, calibration and input ownership. */
export function HudInputs({controls, roll,pitch,pedals,yoke,rudder,stop,inset,lift,children}:Inputs) {
  const {options,controller,tilt} = controls;
  const compact = useControllerStatus(controller)==="active" && options.compactGamepad;
  return <div className="hud-inputs" data-swap={options.swap} data-large={options.large}
    data-compact={compact} data-translucent={options.translucent}
    style={{"--inset":inset+"px","--lift":lift+"px"} as CSSProperties}>
    {compact ? <TouchTakeover controller={controller}/> :
      <FlightStick hud controller={controller} tilt={tilt} options={options} roll={roll} pitch={pitch} change={yoke}/>}
    <div className="hud-power">{children}</div>
    {!compact && <FlightPedals options={options} takeover={controller.stop} pedals={pedals}
      setYaw={rudder} setBrake={stop}/>}
  </div>;
}
