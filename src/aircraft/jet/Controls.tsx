import {lampBit,letters,seatBank} from "./readingLights";
import {canServe} from "./galleyCart";
import {tracks,trackLabel,wingSide,type Track} from "./flapStations";
import {spoilerMix,speedBrakeCaution} from "./spoilerMix";
import { TouchButton } from "../../controls/TouchButton";
import { useLayoutEffect, useRef } from "react";
import { placeJetPads } from "./reach";
import type { PilotController } from "../../controls/pilotController";
import { TouchTakeover, useControllerStatus } from "../../controls/ControllerPanel";
import { useTiltActive } from "../../controls/TiltPanel";
import type { Tilt } from "../../controls/tilt";
import { FlightAdjustments, HudInputs, type FlightAdjustmentProps } from "../FlightHud";
import { FlightStick, FlightPedals, type useFlightControls } from "../../controls/FlightPad";
import type { FlightOptions } from "../../controls/flight";
import {Dial, Icon, PowerSlider} from "../../components/SimulatorUI";
import {missedLeg} from "./missed";
import {routePosition} from "./progress";
import {atBay,bayRange} from "../gannet";
import {feet,degrees,strip} from "../flight";
import {brakingOnRoll,canTogglePark,groundCue} from "../groundCue";
import {stations} from "./engine/section";
import type {Session} from "./session";
import {seats,flapViews,gearCamera,type FlapView} from "./views";
import {kruegerAngle,slatAngle} from "./highLift";
import {canCallTug,towAction,towCue,towing,tugBusy} from "./pushback";
import {canTaxiIn,canTaxiOut,canLineup} from "./taxiGuide";
import {taxiCue} from "./taxi";
import {detents,leadingTarget,showRolloutControls,jetAlert,jetLandingCue,enginePrompt,startParkedEngines,vRotate} from "./flight";

type Props={sim:Session};
export function Glances({sim}:Props){
  if(sim.view==="Pilot")return <div className="glances strip pilot-look" role="group" aria-label="Cockpit look direction">
    {(["left","forward","panel","pfd","standby","levers","yoke","right"] as const).map(g=>
      <TouchButton key={g} onClick={()=>sim.glance(g)}>{g==="pfd" ? "PFD":g}</TouchButton>)}
  </div>;
  const focus=sim.cabinFocus();
  if(focus==="reading"){
    const bank=seatBank(sim.seat);
    return <div className="glances strip cabin-look" role="group" aria-label="Reading lights">
      {Array.from(letters(sim.seat.endsWith("A") ? 1:-1),(letter,column)=>{
        const label=parseInt(sim.seat)+letter;
        return <TouchButton key={letter} aria-label={"Reading light "+label} aria-pressed={!!(sim.state.reading&lampBit(bank,column))}
          onClick={()=>sim.lamp(column)}>{label}</TouchButton>;
      })}
      <TouchButton onClick={()=>sim.glance("forward")}>Window</TouchButton>
      <TouchButton onClick={()=>sim.glance("seatback")}>Screen</TouchButton>
      <TouchButton onClick={()=>sim.glance("rear")}>Look in</TouchButton>
    </div>;
  }
  if(sim.view==="Cabin")return <div className="glances strip cabin-look" role="group" aria-label="Cabin seats and view">
    {seats.map(seat=>seat==="Aisle" && sim.seat==="Aisle" ?
      <TouchButton key={seat} onClick={()=>sim.viewAs("Cabin","Galley")}>Galley</TouchButton>:
      <TouchButton key={seat} aria-pressed={seat===sim.seat}
        onClick={()=>sim.viewAs("Cabin",seat)}>{seat}</TouchButton>)}
    {sim.seat==="Galley" ?
      <TouchButton disabled={!canServe(sim.state)} onClick={()=>sim.toggle("KeyM")}>
        {!canServe(sim.state) ? "Secured":sim.state.cart.out ? "Stow":"Roll out"}
      </TouchButton>:
      <TouchButton onClick={()=>sim.glance(focus==="rear" ? "seatback":focus==="seatback" ? "reading":"rear")}>
        {sim.seat==="Aisle" ? "Forward":focus==="rear" ? "Screen":focus==="seatback" ? "Lights":"Look in"}
      </TouchButton>}
  </div>;
  return null;
}

function Power({sim,fine}:Props & {fine?:boolean}){
  const s=sim.state;
  return <PowerSlider name="Thrust" fine={fine} value={s.throttle*100} disabled={s.reverse || towing(s)}
    change={level=>sim.power(level/100)}/>;
}

type PowerProps=Props & {fineLevers:boolean};

export function WheelBench({sim,controller,options}:Props & {controller:PilotController;options:FlightOptions}){
  const {roll,pitch}=sim.command();
  const right=sim.wheelSeat()===1;
  const trim=sim.state.trim;
  // Never carry a held inspection drag through a view change or launch.
  useLayoutEffect(()=>()=>{sim.input.roll=sim.input.pitch=0;},[sim]);
  return <div className="wheel-bench" role="group" aria-label="Control wheel">
    <TouchButton className="primary" onClick={()=>sim.glance("panel")}>Panel</TouchButton>
    <TouchButton aria-label="Yoke" title="Change seats" onClick={()=>sim.glance("yoke")}>
      <span>Yoke<small>{right ? "F/O":"CPT"}</small></span>
    </TouchButton>
    <div className="wheel-trim">
      <TouchButton aria-label="Trim nose down" disabled={trim<=-6} onClick={()=>sim.toggle("BracketLeft")}>−</TouchButton>
      <span><small>Trim</small>{trim.toFixed(1)}°</span>
      <TouchButton aria-label="Trim nose up" disabled={trim>=8} onClick={()=>sim.toggle("BracketRight")}>+</TouchButton>
    </div>
    <FlightStick controller={controller} pitch={pitch} roll={roll} options={options}
      change={(roll,pitch)=>{sim.input.roll=roll;sim.input.pitch=pitch;sim.redraw();}}/>
  </div>;
}

export function StandbyBench({sim}:Props){
  const a=sim.state.standby;
  return <div className="standby-bench" role="group" aria-label="Standby instruments">
    <TouchButton aria-label="Approach mode" aria-pressed={!!a.mode}
      onClick={()=>sim.operateStandby("approach")}>{a.mode || "APP"}</TouchButton>
    <TouchButton aria-label="Pressure units" onClick={()=>sim.operateStandby("units")}>{a.inches ? "IN":"HPA"}</TouchButton>
    <TouchButton aria-label="Decrease pressure" onClick={()=>sim.operateStandby("decrease")}>−</TouchButton>
    <TouchButton aria-pressed={a.std} aria-label="Standard pressure" onClick={()=>sim.operateStandby("standard")}>STD</TouchButton>
    <TouchButton aria-label="Increase pressure" onClick={()=>sim.operateStandby("increase")}>+</TouchButton>
    <TouchButton className="primary" onClick={()=>sim.glance("panel")}>Panel</TouchButton>
  </div>;
}

export function FlapBench({sim}:Props){
  const s=sim.state;
  const byTrack=sim.flapView==="Nut" || sim.flapView==="Drive" || sim.flapView==="Track";
  const left=wingSide(sim.flapStation)>0;
  const slats=sim.flapView==="Slats",inboard=sim.flapView==="Krueger";
  const position=slats ? slatAngle:inboard ? kruegerAngle:undefined;
  const angle=position ? position(s.leading):s.flapAngle,limit=position ? position(2):40;
  const moving=position ? angle!==position(leadingTarget(s.flapAngle)):s.flapAngle!==s.flaps;
  function aim(view:FlapView){
    sim.flapView=view;
    sim.resetView();
  }
  function command(target:number){
    s.flaps=target;
    sim.redraw();
  }
  return <section className="flap-bench" aria-label="Flap inspection">
    <div className="flap-angles">
      {flapViews.map(v=><TouchButton key={v} aria-pressed={v===sim.flapView}
        onClick={()=>aim(v)}>{v}</TouchButton>)}
    </div>
    <select aria-label="Flap camera" value={sim.flapView}
      onChange={e=>aim(e.target.value as FlapView)}>
      {flapViews.map(v=><option key={v}>{v}</option>)}
    </select>
    {sim.flapView!=="Dial" && (byTrack ?
      <select aria-label="Flap station" value={sim.flapStation}
        onChange={e=>{sim.flapStation=Number(e.target.value) as Track;sim.resetView();}}>
        {tracks.map(t=><option key={t} value={t}>{trackLabel(t)}</option>)}
      </select> :
      <select aria-label="Wing side" value={left ? "Left":"Right"}
        onChange={()=>{sim.flapStation=(9-sim.flapStation) as Track;sim.resetView();}}>
        <option>Left</option><option>Right</option>
      </select>)}
    <select aria-label="Flap setting" value={s.flaps} onChange={e=>command(Number(e.target.value))}>
      {detents.map(v=><option key={v} value={v}>Flaps {v}</option>)}
    </select>
    <span className="flap-reading" role="meter" aria-label={slats ? "Slat angle":inboard ? "Krueger angle":"Flap position"}
      aria-valuemin={0} aria-valuemax={limit} aria-valuenow={+angle.toFixed(1)}
      data-moving={moving}>
      {angle.toFixed(1)}°
      <i><i style={{transform:`scaleX(${angle/limit})`}}/></i>
    </span>
    {gearCamera(sim.flapView) ? <GearButton sim={sim}/> :
    <TouchButton className="primary" onClick={()=>command(s.flaps===40 ? 0:40)}>
      {s.flaps===40 ? "Retract":"Full flaps"}
    </TouchButton>}
  </section>;
}

export function EngineDeck({sim,gauges,fineLevers}:PowerProps & {gauges:boolean}){
  const engines=sim.state.engines;
  return <section className="jet-deck" id="jet-engines" data-gauges={gauges} aria-label="Engine controls">
    <Power sim={sim} fine={fineLevers}/>
    {engines.map((e,i)=>{
      const side=i ? "Right":"Left";
      return <div className="jet-engine" key={side}>
        <Dial label={side+" fan speed"} value={+e.n1.toFixed(1)} max={100} unit="N1 %"/>
        <TouchButton aria-pressed={e.enabled} aria-label={(e.enabled ? "Stop ":"Start ")+side.toLowerCase()+" engine"}
          onClick={()=>sim.toggle("Digit"+(i+1))}>
          <Icon name="ignition"/>{side} {e.enabled ? e.lit ? "on":"starting":"off"}
        </TouchButton>
        <div className="instruments">
          <div><small>Core</small><b>{e.n2.toFixed(1)}<em>%</em></b></div>
          <div><small>EGT</small><b>{Math.round(e.egt)}<em>°C</em></b></div>
          <div><small>Fuel flow</small><b>{Math.round(e.flow)}<em>kg/h</em></b></div>
          <div><small>Thrust</small><b>{(e.thrust / 1000).toFixed(1)}<em>kN</em></b></div>
        </div>
      </div>;
    })}
  </section>;
}
export function Workshop({sim,fineLevers}:PowerProps){
  const opts=sim.opts,active=stations[opts.selected];
  const e=sim.state.engines[0];
  const measures=[
    ["N1 / Fan",e.n1.toFixed(1),"%"],["N2 / Core",e.n2.toFixed(1),"%"],
    ["EGT",Math.round(e.egt),"C"],["Fuel",Math.round(e.flow),"kg/h"],["Net thrust",(e.thrust/1000).toFixed(1),"kN"]
  ];
  const details=useRef<HTMLDialogElement>(null);
  function selectStage(index:number) {
    opts.selected=index;
    sim.redraw();
  }
  const lesson=<div className="lesson">
      <div>
        <strong style={{color:"color-mix(in srgb, "+active.tone+" 66%, white)"}}>0{opts.selected+1} &nbsp; {active.title}</strong>
        <p>{active.text}</p>
      </div>
      <div className="instruments">
        {measures.map(([name,value,unit])=><div key={name}><small>{name}</small>
          <b>{value}<em>{unit}</em></b></div>)}
      </div>
    </div>;
  return <section className="workshop">
    <div className="stages">
      {stations.map((st,i)=><TouchButton key={st.name} aria-pressed={i===opts.selected}
        onClick={()=>selectStage(i)}>
        <i style={{background:st.tone}}/>{st.name}</TouchButton>)}
    </div>
    {lesson}
    <div className="stage-picker">
      <select aria-label="Engine stage" value={opts.selected} onChange={event=>selectStage(+event.target.value)}
        style={{borderLeftColor:active.tone}}>
        {stations.map((st,i)=><option key={st.name} value={i}>{st.name}</option>)}
      </select>
      <TouchButton aria-haspopup="dialog" onClick={event=>{
        sim.release();
        // A synthetic touch click leaves focus on the page. Give the
        // native dialog its return target before it takes focus.
        event.currentTarget.focus({preventScroll:true});
        details.current?.showModal();
      }}>Details</TouchButton>
    </div>
    <dialog ref={details} aria-label="Engine details" className="engine-details">
      <div className="line"><h2>{active.name}</h2>
        <TouchButton onClick={()=>details.current?.close()}>Close</TouchButton></div>
      {lesson}
    </dialog>
    <div className="tools">
      <Power sim={sim} fine={fineLevers}/>
      <TouchButton aria-pressed={e.enabled} onClick={()=>sim.toggle("Digit1")}>
        {e.enabled ? e.lit ? "Cut fuel":"Starting":"Start L"}</TouchButton>
      <TouchButton aria-pressed={opts.flow} onClick={()=>{opts.flow=!opts.flow;sim.redraw();}}>Airflow</TouchButton>
      <TouchButton aria-pressed={opts.slow} onClick={()=>{opts.slow=!opts.slow;sim.redraw();}}>Slow motion</TouchButton>
      <TouchButton aria-pressed={opts.paused} onClick={()=>{opts.paused=!opts.paused;sim.redraw();}}>
        {opts.paused ? "Spin":"Freeze"}</TouchButton>
      <TouchButton onClick={()=>{opts.mounted=!opts.mounted;sim.resetView();}}>{opts.mounted ? "Isolate":"On wing"}</TouchButton>
    </div>
  </section>;
}
export function jetAdjustments(sim:Session):FlightAdjustmentProps {
  const {flaps,flapAngle,trim}=sim.state;
  return {flaps,flapAngle,trim,flapLimit:detents[detents.length-1],trimLimits:[-6,8],
    moveFlaps:dir=>sim.toggle("KeyF",dir<0),
    moveTrim:dir=>sim.toggle(dir<0 ? "BracketLeft" : "BracketRight")};
}

function GuidedActions({sim}:Props) {
  const s=sim.state;
  if(s.failed)return <TouchButton onClick={()=>sim.start(s.start,sim.view)}>Try again</TouchButton>;
  return <>
    {s.leg==="Hold short" ?
      <TouchButton key="depart" disabled={!canLineup(s)} onClick={sim.lineUp}
        title={atBay(s) ? "Line up on 27R for Port Alder":s.gannet ? "Line up on 36 for Gannet Bay":"Line up and fly the guided circuit"}>{atBay(s) ? "Depart 27R":"Depart 36"}</TouchButton> :
      canTaxiIn(s) ?
      <TouchButton key="taxi" onClick={sim.taxiIn}>{atBay(s) ? "Taxi to B2":"Taxi to J1"}</TouchButton> :
      <TouchButton key="speed" onClick={()=>{
        sim.rate=sim.rate===1 ? 2:sim.rate===2 ? 4:1;
        sim.redraw();
      }}>{sim.rate}x speed</TouchButton>}
    <TouchButton className="primary" onClick={sim.takeControls}>Take controls</TouchButton>
  </>;
}

function SpoilerButton({sim}:Props) {
  const s=sim.state;
  const {left,right}=spoilerMix(s);
  const travel=`Left ${Math.round(left*100)}%, right ${Math.round(right*100)}%`;
  const armed=s.speedBrakeMode==="armed";
  return <TouchButton className="jet-spoilers" aria-pressed={s.spoiler} aria-label="Spoilers"
    aria-description={armed ? "Armed for landing. "+travel:travel}
    data-caution={speedBrakeCaution(s)} onClick={()=>sim.toggle("KeyZ")}>
    Spoilers
    {armed && <small>ARMED</small>}
    {Math.max(left,right)>.025 && <span aria-hidden="true">
      <i style={{transform:`scaleX(${left})`}}/><i style={{transform:`scaleX(${right})`}}/>
    </span>}
  </TouchButton>;
}

function GearButton({sim}:Props) {
  const {gear,gearDown,height}=sim.state;
  const label=gearDown ? "Gear DN" : "Gear UP";
  const moving=gearDown ? gear<1 : gear>0;
  const position=moving ? gearDown ? "Lowering" : "Retracting" : gearDown ? "Down" : "Up";
  return <TouchButton className="jet-gear" disabled={!height && sim.state.start!=="hangar"} aria-pressed={gearDown}
    aria-label={label} aria-description={position} onClick={()=>sim.toggle("KeyG")}>
    {label}
    {moving && <span aria-hidden="true" style={{transform:`scaleX(${gear})`}}/>}
  </TouchButton>;
}

export function FlightControls({sim,inverted,tilt,fineLevers}:PowerProps & {inverted:boolean; tilt:Tilt}){
  const tilting = useTiltActive(tilt);
  const pull = tilting ? (inverted ? "Lower top edge" : "Raise top edge")
    : (inverted ? "Rotate / push up" : "Rotate / pull down");
  const s=sim.state;
  const prompt=enginePrompt(s);
  const alert=jetAlert(s);
  const landing=jetLandingCue(s);
  const info=alert || landing || prompt?.text || (s.tug && towCue(s.tug)) || taxiCue(s) || (s.auto ? s.leg==="Arrived" ? "Landed / "+Math.round(s.touchdown)+" fpm":s.leg:
    s.brake ? "Release Park":
    s.height===0 ? groundCue(s,s.throttle,vRotate,pull):"Hand flying");
  const measures=[
    ["IAS",Math.round(s.ias),"kt"],["Height",Math.round(s.height*feet),"ft"],
    ["V/S",Math.round(s.climb*196.85),"fpm"],["HDG",String((Math.round(s.heading*degrees)%360+360)%360).padStart(3,"0"),"°"],
    ["Bank",Math.round(s.bank*degrees),"°"],["N1",s.engines.map(e=>Math.round(e.n1)).join("/"),"%"],
    ["Fuel",Math.round(s.fuel),"kg"],
  ];
  return <section className="flight">
    <div className="instruments">
      {measures.map(([name,value,unit])=><div key={name}><small>{name}</small>
        <b>{value}<em>{unit}</em></b></div>)}
    </div>
    {/* Separate the two control sets so that Park cannot inherit focus
        from Take controls and consume the next Space press. */}
    <fieldset key={s.auto ? "guided":"manual"} className="tools" disabled={sim.paused && !s.failed} aria-label="Flight controls">
      <div className="status">
        {prompt?.start ? <TouchButton className="primary" disabled={sim.paused}
          onClick={()=>{startParkedEngines(s);sim.redraw();}}>{prompt.text}</TouchButton> : <>
          <small>{s.auto ? "± ends auto flight":landing && !s.height && !alert && !sim.paused ? "Touchdown":"Manual"}</small>
          <strong className={alert ? "alarm":""}>{sim.paused && !s.failed ? "Paused":info}</strong>
        </>}
      </div>
      {s.failed || s.auto ?
        <>
          <GuidedActions key={sim.generation+"-"+sim.paused} sim={sim}/>
          {!s.failed && <FlightAdjustments {...jetAdjustments(sim)}/>}
        </>:<>
          <Power key={sim.generation + "-" + sim.paused} sim={sim} fine={fineLevers}/>
          {towing(s) ? <TugControl sim={sim}/> :
            <TouchButton aria-pressed={s.brake} disabled={!canTogglePark(s)}
              title="Set below 3 kt on the ground (B)" onClick={()=>sim.toggle("KeyB")}>Park</TouchButton>}
          <GearButton sim={sim}/>
          <FlightAdjustments {...jetAdjustments(sim)}/>
          <SpoilerButton sim={sim}/>
          <TouchButton disabled={s.height>0 || towing(s)} aria-pressed={s.reverse} onClick={()=>sim.toggle("KeyV")}>Rev</TouchButton>
        </>}
    </fieldset>
  </section>;
}

function pilotInputs(sim:Session) {
  const {roll,pitch,yaw,brakes,rudderHeld}=sim.command();
  return {roll,pitch,pedals:{yaw,brake:brakes,held:rudderHeld,
    yawInput:sim.input.yaw,brakeInput:sim.input.brakes}};
}

export function Hands({sim,options,tilt,controller}:Props & {options:FlightOptions; tilt:Tilt; controller:PilotController}){
  const axes = sim.input;
  const {roll,pitch,pedals}=pilotInputs(sim);
  const compact = useControllerStatus(controller)==="active" && options.compactGamepad;
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    if (row.current) return placeJetPads(row.current,options.jetInset);
  },[sim.view,options.jetInset,compact]);
  if (compact) return <div className="hands" data-swap={options.swap}><TouchTakeover controller={controller}/></div>;
  return <div ref={row} className="hands" data-swap={options.swap}>
    <FlightStick controller={controller} tilt={tilt} pitch={pitch} roll={roll} options={options}
      change={(roll,pitch)=>{ axes.roll=roll; axes.pitch=pitch; }}/>
    <FlightPedals options={options} takeover={controller.stop} pedals={pedals}
      setYaw={(yaw,held)=>{ axes.yaw=yaw; axes.rudderHeld=held; sim.redraw(); }}
      setBrake={brake=>{ axes.brakes=brake; sim.redraw(); }}/>
  </div>;
}

function TugControl({sim}:Props) {
  const t=sim.state.tug;
  if(!t)return null;
  return <TouchButton key={t.phase} disabled={tugBusy(t)} aria-keyshortcuts="B"
    onClick={()=>sim.toggle("KeyB")}>{towAction(t)}</TouchButton>;
}

function GroundControls({sim}:Props) {
  const s=sim.state;
  if(towing(s))return <TugControl sim={sim}/>;
  const deployed=s.spoiler || s.reverse;
  const park=<TouchButton aria-pressed={s.brake} onClick={()=>sim.toggle("KeyB")}>{s.brake ? "Release park":"Park"}</TouchButton>;
  if (s.ias<3) {
    if (deployed) return <div className="jet-rollout stopped">
      <TouchButton aria-label="Stow spoilers and reverse thrust" onClick={()=>{
        if(s.reverse) sim.toggle("KeyV");
        if(s.spoiler) sim.toggle("KeyZ");
      }}>Stow</TouchButton>
      {park}
    </div>;
    if(canTaxiOut(s))return <div className="jet-rollout stopped">
      <TouchButton onClick={sim.taxiOut} title="Guided taxi to the runway hold line">{atBay(s) ? "Taxi E4":"Taxi A"}</TouchButton>
      {park}
    </div>;
    const prompt=enginePrompt(s);
    if(!prompt || !s.brake)return park;
    if(prompt.start){
      const start=<TouchButton onClick={()=>{startParkedEngines(s);sim.redraw();}}>{prompt.text}</TouchButton>;
      return canCallTug(s) ? <div className="jet-rollout stopped">
        <TouchButton onClick={sim.requestTug}>Call tug</TouchButton>{start}
      </div> : start;
    }
    if(!prompt.spool)return <span>{prompt.text}</span>;
    const shaft=prompt.spool;
    const [left,right]=s.engines.map(engine=>Math.round(engine[shaft]));
    const label=shaft==="n2" ? "core" : "fan";
    return <span className="jet-start" role="group"
      aria-label={`Starting engines. Left ${label} ${left}%, right ${label} ${right}%`}>
      {prompt.text}<b>{shaft.toUpperCase()} {left}/{right}%</b>
    </span>;
  }
  if (showRolloutControls(s)) {
    return <div className="jet-rollout">
      <SpoilerButton sim={sim}/>
      <TouchButton aria-pressed={s.reverse} aria-label="Reverse thrust" onClick={()=>sim.toggle("KeyV")}>Rev</TouchButton>
    </div>;
  }
  // The alert above the runway already identifies the unavailable engine.
  if (jetAlert(s) && !brakingOnRoll(s)) return null;
  return <span>{groundCue(s,s.throttle,vRotate)}</span>;
}

export function JetHudControls({sim,controls,service}:Props & {service:boolean;controls:ReturnType<typeof useFlightControls>}) {
  const s=sim.state, axes=sim.input;
  // The parked service view needs the terminal and ground actions.
  // Restore the flight pads immediately on a tug or starter command.
  if(service)return <div className="hud-auto galley-actions">
    <TouchButton onClick={sim.disembark}>Enter terminal</TouchButton>
    <GroundControls sim={sim}/>
  </div>;
  const missed=s.auto && missedLeg(s);
  const route=s.auto && routePosition(s);
  if(s.failed || s.auto) return <div className="hud-auto">
    {!s.failed && <span>{s.leg==="Arrived" ? "Landed / "+Math.round(s.touchdown)+" fpm" : s.leg}
      <small>{s.leg==="Hold short" ? atBay(s) ? "Port Alder":s.gannet ? "Gannet 09L":"Routes in menu":
        missed ? missed.to.name+" · "+(missed.distance/1852).toFixed(1)+" NM":
        route ? (s.returning ? "36":"09L")+" · "+(route.remaining/1852).toFixed(1)+" NM":
        s.returning && s.height>0 ?
        "36 · "+(Math.hypot(s.x-strip.start,s.z)/1852).toFixed(1)+" NM":s.gannet && s.height>0 ?
        "09L · "+bayRange(s).toFixed(1)+" NM":"± ends auto flight"}</small>
    </span>}
    <GuidedActions sim={sim}/>
  </div>;
  return <HudInputs controls={controls} {...pilotInputs(sim)} inset={controls.options.jetInset} lift={controls.options.jetLift}
    yoke={(roll,pitch)=>{axes.roll=roll;axes.pitch=pitch;}}
    rudder={(yaw,held)=>{axes.yaw=yaw;axes.rudderHeld=held;sim.redraw();}}
    stop={brake=>{axes.brakes=brake;sim.redraw();}}>
    {/* Spoilers stay on the left through touchdown. A fresh set of
        buttons prevents a held gear touch from engaging reverse. */}
    {s.height===0 ? <GroundControls sim={sim}/> :
      <div className="jet-rollout airborne">
        <SpoilerButton sim={sim}/>
        <GearButton sim={sim}/>
      </div>}
    <Power sim={sim} fine={controls.options.fineLevers}/>
  </HudInputs>;
}
