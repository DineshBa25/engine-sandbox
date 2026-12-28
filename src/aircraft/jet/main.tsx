import {DimmerControls} from "./DimmerControls";
import {trackBay,wingSide,type Track} from "./flapStations";
import {FlightComputer} from "./FlightComputer";
import type {Computer} from "./dispatch";
import {OverheadControls} from "./OverheadControls";
import type {DeckPanel} from "./lightBoard";
import {canArmSpeedBrake} from "./spoilerMix";
import {TerminalWalk} from "./TerminalWalk";
import {canVisit} from "./arrivals";
import { TouchButton, TouchCheckboxLabel } from "../../controls/TouchButton";
import { jetRunwayView } from "../runwayView";
import { CityOpening } from "../../components/CityOpening";
import { GraphicsGuard } from "../../components/GraphicsGuard";
import { FlightSetup, useFlightControls } from "../../controls/FlightPad";
import {useEffect,useLayoutEffect,useReducer,useRef,useState,useSyncExternalStore} from "react";
import {createRoot} from "react-dom/client";
import {CameraBar,Icon,SceneHeading,SoundTool,Tool} from "../../components/SimulatorUI";
import SimulatorNav from "../../components/SimulatorNav";
import {setTimeOfDay,timeOfDay,times,watchTime} from "../../city/timeOfDay";
import {conditions,setWeather,watchWeather,weather} from "../../city/weather/conditions";
import {mapRange,ranges} from "./ranges";
import {session} from "./session";
import {JetMap} from "./JetMap";
import {canGoAround,jetAlert,jetLandingCue} from "./flight";
import {canCallTug,towCue,towing} from "./pushback";
import {atBay} from "../gannet";
import {crossFuel} from "./crossing";
import {canLineup,canTaxiIn,canTaxiOut} from "./taxiGuide";
import {atGate,standPosition,taxiCue} from "./taxi";
import type {FlapView,View} from "./views";
import {ApproachScale} from "./ApproachScale";
import {FlightControls,jetAdjustments,JetHudControls,Glances,EngineDeck,WheelBench,StandbyBench,FlapBench,Hands,Workshop} from "./Controls";
import "./jet.css";
import {JetGuide} from "./FlightGuide";
import {FlightHud} from "../FlightHud";

function Weather(){
  const time=useSyncExternalStore(watchTime,timeOfDay);
  const sky=useSyncExternalStore(watchWeather,weather);
  return <div className="weather">
    <TouchButton onClick={()=>setTimeOfDay(times[(times.indexOf(time)+1)%times.length])}>{time}</TouchButton>
    <TouchButton onClick={()=>setWeather(conditions[(conditions.indexOf(sky)+1)%conditions.length])}>{sky}</TouchButton>
  </div>;
}

function flapCaption(view:FlapView,leading:number,station:Track){
  const left=wingSide(station)>0,wing=left ? "Left wing":"Right wing";
  switch(view){
    case "Gear":return [wing+"  /  Main gear","Main gear doors","Strut, side brace and door linkages"];
    case "Root":return [wing+"  /  Wheel well","Inboard drive","Flap transmission "+(left ? 4:5)+"  ·  Cutaway"];
    case "Dial":return ["Cockpit  /  Centre panel","Flap indicator","Trailing edge gauge and leading edge lights"];
    case "Slats":return [wing+"  /  Outboard","Leading edge",
      leading===2 ? "Slats  ·  Slot open":leading>1 ? "Slats  ·  In transit":"Slats  ·  Select Flaps 10 to open the slot"];
    case "Krueger":return [wing+"  /  Inboard","Krueger flap",
      leading>=1 ? "Folding nose  ·  Extended":leading>0 ? "Folding nose  ·  In transit":"Folding nose  ·  Select Flaps 1 to extend"];
    case "Nut":return [wing+"  /  Transmission "+station,"Ball nut","Section  ·  Orange ball shows circulation"];
    case "Track":
    case "Drive":return [wing+"  /  Transmission "+station,view==="Drive" ? "Ball screw":"Fowler flap",
      (trackBay(station) ? "Outboard":"Inboard")+" flap  ·  "+(view==="Drive" ? "Fairing off":"Track and fairing")];
    default:return [wing+"  /  Inboard","Fowler flap","Double-slotted trailing edge"];
  }
}

function App(){
  const host=useRef<HTMLDivElement>(null);
  const [,redraw]=useReducer(n=>n+1,0);
  const controls=useFlightControls();
  const {tilt,controller,clean}=controls;
  const [computer,showComputer]=useState<Computer>();
  const [panel,showPanel]=useState<DeckPanel>();
  const [sim]=useState(()=>session(redraw,controller,showComputer,showPanel));
  const [guide,showGuide]=useState(false);
  const [chart,showChart]=useState(false);
  const [gauges,showGauges]=useState(false);
  const fly=()=>sim.start("runway",jetRunwayView(controls.options.runwayCamera));
  useLayoutEffect(()=>{sim.windEastKt=controls.options.windEastKt;},[sim,controls.options.windEastKt]);
  useLayoutEffect(()=>sim.assistFlare(controls.options.jetFlareAssist),[sim,controls.options.jetFlareAssist]);
  useEffect(()=>sim.mount(host.current!),[sim]);
  useLayoutEffect(()=>{
    const {roll,pitch,yaw,brakes,rudderHeld}=sim.command();
    sim.release();
    controller.rearm();
    // Refresh the new panel before paint, even if the HUD clock is stopped.
    if(roll || pitch || yaw || brakes || rudderHeld)sim.redraw();
  },[sim,controller,controls.expanded]);
  useLayoutEffect(()=>{
    sim.editing=controls.editing || guide || chart || !!panel || !!computer;
    if(sim.editing || clean) sim.release();
  },[sim,controls.editing,guide,chart,clean,panel,computer]);
  const s=sim.state,hangar=s.start==="hangar",cut=sim.view==="Engine";
  const inspectMap=hangar ? sim.mapSeat():undefined;
  const seated=hangar && !!sim.cabinFocus();
  const inspectWheel=hangar && sim.wheelSeat()!==undefined;
  const inspectStandby=hangar && sim.standbyFocused();
  const flaps=sim.view==="Flaps";
  const [flapLocation,flapTitle,flapSpec]=flaps ? flapCaption(sim.flapView,s.leading,sim.flapStation):[];
  const items:View[]=hangar ? ["Exterior","Engine","Flaps","Pilot","Cabin"]:["Chase","Exterior","Pilot","Nose","Cabin","Flyby"];
  const passenger=sim.passenger;
  const piloting=!hangar && !s.auto && !s.failed && !clean;
  const suspended=sim.paused || guide || chart || !!panel || !!computer;
  const manual=piloting && !passenger && !suspended;
  useEffect(()=>{
    if(passenger)tilt.stop();
    if(!piloting) {
      tilt.stop();
      controller.stop();
    }
  },[tilt,piloting,controller,passenger]);
  // Keep the pilot's device through a temporary pause. Reset it before the
  // yoke subscribes or the first resumed frame can sample held controls.
  useLayoutEffect(()=>{
    if(suspended)return;
    tilt.recenter();
    controller.rearm();
  },[sim.generation,tilt,controller,suspended]);
  const inside=sim.view==="Pilot" || sim.view==="Cabin";
  const volume=sim.muted ? 0:Math.round(sim.volume*100);
  const hud=!hangar && controls.hud;
  const landing=jetLandingCue(s);
  const ground=s.tug && towCue(s.tug) || taxiCue(s);
  const terminal=!hangar && canVisit(s) && !sim.paused;
  const service=terminal && sim.view==="Cabin" && sim.seat==="Galley";
  const visit=terminal && <TouchButton onClick={e=>{sim.disembark();e.currentTarget.closest("dialog")?.close();}}>Enter terminal</TouchButton>;
  const stand=<TouchButton title="Cold start with tug attached" onClick={()=>sim.start("stand","Exterior")}>Stand J1</TouchButton>;
  const b2=<TouchButton title="Cold start at Gannet Bay with tug attached" onClick={()=>sim.start("b2","Exterior")}>Stand B2</TouchButton>;
  const map=<TouchButton aria-label="Open city map" aria-haspopup="dialog" onClick={()=>showChart(true)}>Map</TouchButton>;
  const fineLevers=controls.options.fineLevers && !suspended && !controls.editing && !clean;
  const bayFlight=s.leg==="Hold short" && s.auto ? atBay(s) || s.gannet ? null :
    <TouchButton disabled={sim.paused || !canLineup(s) || s.fuel<crossFuel}
      onClick={e=>{if(sim.lineUpEast())e.currentTarget.closest("dialog")?.close();}}>
      {s.fuel<crossFuel ? "Need 1800 kg":"Depart for Gannet Bay"}
    </TouchButton> :
    <TouchButton title="New flight from runway 36 to Gannet Bay 09L" onClick={()=>sim.start("gannet","Chase")}>{hangar ? "Gannet Bay":"New Gannet flight"}</TouchButton>;
  const available=canGoAround(s);
  const goAround=(available || (s.leg==="Final" && s.height>0 && !s.failed)) &&
    <TouchButton aria-keyshortcuts="O" disabled={!available || sim.paused}
      title="Runway 36 or 09L up to 600 ft. Minimum 75 ft on a guided final or 200 ft when flying manually."
      onClick={e=>{if(sim.goAround())e.currentTarget.closest("dialog")?.close();}}>Go around</TouchButton>;
  const groundAction=!s.auto && !s.failed && (canTaxiOut(s) ?
    <TouchButton disabled={sim.paused} onClick={e=>{if(sim.taxiOut())e.currentTarget.closest("dialog")?.close();}}>{atBay(s) ? "Taxi E4":"Taxi A"}</TouchButton>
    : canTaxiIn(s) ?
    <TouchButton disabled={sim.paused} onClick={e=>{if(sim.taxiIn())e.currentTarget.closest("dialog")?.close();}}>{atBay(s) ? "Taxi to B2":"Taxi to J1"}</TouchButton>
    : canCallTug(s) ?
    <TouchButton disabled={sim.paused} onClick={e=>{if(sim.requestTug())e.currentTarget.closest("dialog")?.close();}}>Call tug</TouchButton>
    : (standPosition(s)?.parked || atGate(s)) && s.engines.some(e=>e.enabled) &&
    <TouchButton disabled={sim.paused} onClick={e=>{
      if(sim.paused || (!standPosition(s)?.parked && !atGate(s)) || s.auto || s.failed)return;
      for(const engine of s.engines)engine.enabled=false;
      sim.redraw();
      e.currentTarget.closest("dialog")?.close();
    }}>Stop engines</TouchButton>);
  const overheadPanels=!hangar && !s.failed && (["Lights","Wipers"] as const).map(name=>
    <TouchButton key={name} aria-haspopup="dialog" onClick={e=>{
      e.currentTarget.closest("dialog")?.close();
      showPanel(name);
    }}>{name}</TouchButton>);
  const dimmers=!s.failed && <TouchButton aria-haspopup="dialog" onClick={e=>{
    e.currentTarget.closest("dialog")?.close();
    showPanel("main");
  }}>Dimmers</TouchButton>;
  const cdu=!hangar && !s.failed && <TouchButton aria-haspopup="dialog" aria-keyshortcuts="U" onClick={e=>{
    e.currentTarget.closest("dialog")?.close();
    sim.readComputer();
  }}>Flight computer</TouchButton>;
  const arm=manual && canArmSpeedBrake(s) &&
    <TouchButton aria-keyshortcuts="Shift+Z" onClick={()=>sim.toggle("KeyZ",true)}>
      {s.speedBrakeMode==="armed" ? "Disarm speed brake":"Arm speed brake"}
    </TouchButton>;
  const setup=<FlightSetup controls={controls} manual={manual} jet>
            {!hud && !hangar && <div className="engine-toggles">{bayFlight}{b2}</div>}
            {!hud && overheadPanels}
            {!hud && dimmers}
            {!hud && cdu}
            {!hud && arm}
            {!hud && groundAction && <div className="engine-toggles">{groundAction}</div>}
            {!hud && visit && <div className="engine-toggles">{visit}</div>}
            {!hud && goAround && <div className="engine-toggles">{goAround}</div>}
            {!s.auto && <div className="engine-toggles">
              {s.engines.map((engine,i)=><TouchButton key={i} aria-pressed={engine.enabled} disabled={sim.paused || !!s.failed || towing(s)}
                onClick={()=>sim.toggle(i ? "Digit2":"Digit1")}>
                {engine.enabled ? "Stop" : "Start"} {i ? "right" : "left"} engine
              </TouchButton>)}
            </div>}
            <div className="engine-toggles">
              {s.fd.on.map((on,i)=><TouchButton key={i} aria-pressed={on} disabled={sim.paused || !!s.failed}
                aria-keyshortcuts={i ? "Shift+J":"J"} onClick={()=>sim.toggle("KeyJ",!!i)}>
                {i ? "Right F/D":"Left F/D"}
              </TouchButton>)}
            </div>
            {!hangar && <TouchCheckboxLabel className="touch-center" data-setting="Flight path vector">
              <span>Flight path vector
                <small>Show the actual flight path on both primary displays. In a crosswind, the white circle moves to the side of the nose.</small>
              </span>
              <input type="checkbox" aria-label="Flight path vector" aria-keyshortcuts="P"
                disabled={sim.paused || !!s.failed} checked={s.flightPathVector} onChange={()=>sim.toggle("KeyP")}/>
            </TouchCheckboxLabel>}
            <TouchCheckboxLabel className="touch-center" data-setting="Flare assist">
              <span>Flare assist
                <small>On manual final, set thrust to idle and center the yoke. Below 39 ft the jet eases its nose up. Move the yoke or add power to take over.</small>
              </span>
              <input type="checkbox" aria-label="Flare assist" checked={controls.options.jetFlareAssist}
                onChange={e=>controls.change({...controls.options,jetFlareAssist:e.target.checked})}/>
            </TouchCheckboxLabel>
          </FlightSetup>;
  const cameras=<CameraBar items={items} labels={{Exterior:"Orbit",Pilot:"Cockpit"}} view={sim.view} select={v=>sim.viewAs(v)} hint={hangar && !inside && !cut}
        symbols={{Exterior:"orbit",Engine:"turbine",Flaps:"layers",Pilot:"cockpit",Nose:"camera",Cabin:"cabin",Chase:"chase",Flyby:"side"}}/>;
  const nav=<SimulatorNav active="jet" returnToView={!hangar && controls.expanded ? ()=>controls.expand(false) : undefined} city={!hangar} {...controls.navigation(manual)}>
      <Tool label="Guide" icon="help" action={()=>showGuide(true)}/>
      <input className="jet-volume" type="range" aria-label="Volume" value={volume}
        style={{backgroundSize:volume+"% 100%"}}
        onPointerUp={e=>e.currentTarget.blur()}
        onChange={e=>{sim.volume=+e.target.value/100;sim.audio(sim.volume>0);}}/>
      <SoundTool unavailable={sim.audioUnavailable} muted={sim.muted} action={()=>sim.audio(sim.muted)}/>
      <Tool label="Reset view" icon="reset" action={sim.resetView}/>
    </SimulatorNav>;
  return <main className={controls.shell+(hud || passenger ? " flying-hud":"")} data-large={controls.options.large} data-overhead={!!panel || !!computer}>
    {!hud && !passenger && nav}
    <div data-seated={seated} className={cut ? "viewport sim-stage cutaway" : "viewport sim-stage"}>
      <CityOpening backTo="hangar" leave={()=>sim.start("hangar","Exterior")}/>
      <div className="canvas" ref={host}/>
      {passenger ? <TerminalWalk sim={sim} p={passenger}/> : hud ? <FlightHud controls={controls} data={s} guided={s.auto} paused={sim.paused} pause={s.failed ? undefined : ()=>sim.toggle("Space")}
        approach={manual && sim.forwardView() && <ApproachScale s={s}/>}
        adjustments={!s.failed && !suspended && !controls.editing && jetAdjustments(sim)}
        warning={jetAlert(s)} advisory={service ? null:terminal ? <TouchButton className="enter-terminal" aria-label="Enter terminal" onClick={sim.disembark}>
          {ground}<span>Enter terminal ›</span></TouchButton> : landing && !s.height ? "Touchdown · "+landing : landing ?? ground}
        nav={nav} cameras={<>{cameras}<Glances sim={sim}/></>}
        menu={<>
          {setup}
          {map}
          {overheadPanels}
          {dimmers}
          {cdu}
          <TouchButton onClick={()=>{sim.viewAs("Pilot");sim.glance("nd");}}>Navigation display</TouchButton>
          <TouchButton onClick={()=>{sim.viewAs("Pilot");sim.glance("dial");}}>Flap indicator</TouchButton>
          {arm}
          {groundAction}
          {visit}
          {bayFlight}
          <TouchButton onClick={()=>sim.start("city","Chase")}>City</TouchButton>
          <TouchButton onClick={()=>sim.start("final",sim.view)}>Final</TouchButton>
          <TouchButton onClick={fly}>Runway</TouchButton>
          {stand}
          {b2}
          <TouchButton onClick={()=>sim.start("departure","Cabin")}>Board flight</TouchButton>
          <TouchButton onClick={()=>sim.start("hangar","Exterior")}>Hangar</TouchButton>
          <Weather/>
          {goAround}
          {manual && s.height>0 && !s.spoiler &&
            <TouchButton onClick={()=>sim.toggle("KeyZ")}>Deploy spoilers</TouchButton>}
        </>}>
        {!controls.editing && !suspended && <JetHudControls key={sim.generation} sim={sim} controls={controls} service={service}/>}
      </FlightHud> : <>
      {!seated && !inspectWheel && !inspectStandby && inspectMap===undefined && <SceneHeading context={flaps ? flapLocation:cut ? "Turbofan  /  01":"Hangar 07  /  N738PA"}
        title={hangar && !inside && (flaps ? flapTitle:cut ? "CFM56-7B" : "Alder Air 738")}
        spec={flaps ? flapSpec:
          cut ? "High-bypass turbofan  ·  Left engine" : "Twin turbofan  ·  35.8 m span"}>
        {hangar ? <>
          {!cut && !flaps && setup}
          {!cut && !flaps && <>
            <TouchButton className="jet-cutaway" onClick={()=>sim.viewAs("Engine")}><Icon name="turbine"/>Engine cutaway</TouchButton>
            <TouchButton className="jet-gauges" aria-expanded={gauges} aria-controls="jet-engines"
              onClick={()=>showGauges(open=>!open)}>Gauges</TouchButton>
          </>}
          {!cut && !flaps && stand}
          {!cut && !flaps && b2}
          {!cut && !flaps && bayFlight}
          <TouchButton onClick={fly}>Fly manually</TouchButton>
          <TouchButton className="sim-launch" onClick={()=>sim.start("departure","Cabin")}><Icon name="fly"/>Board flight</TouchButton>
        </>:<>
          {setup}
          {!s.failed && <TouchButton aria-keyshortcuts="Space" className={sim.paused ? "resume-flight":undefined}
            onClick={()=>sim.toggle("Space")}>{sim.paused ? "Resume":"Pause"}</TouchButton>}
          <TouchButton className="sim-launch" onClick={()=>sim.start("hangar","Exterior")}><Icon name="hangar"/>Hangar</TouchButton>
        </>}
      </SceneHeading>}
      {!hangar && <div className="routes">
        <TouchButton aria-label="Board flight" onClick={()=>sim.start("departure","Cabin")}>Board<span className="board-label"> flight</span></TouchButton>
        {map}
        <TouchButton onClick={()=>sim.start("city","Chase")}>City</TouchButton>
        <TouchButton onClick={()=>sim.start("final",sim.view)}>Final</TouchButton>
        <TouchButton onClick={fly}>Runway</TouchButton>
        <Weather/>
      </div>}
      {inspectWheel || inspectStandby ? null:inspectMap===undefined ? <><Glances sim={sim}/>{cameras}</> :
        <div className="sim-camera-row">
          <div className="sim-cameras" role="group" aria-label="Navigation display">
            <TouchButton disabled={mapRange(s,inspectMap)===ranges[0]} onClick={()=>sim.stepMap(inspectMap,-1)}>− Nearer</TouchButton>
            <TouchButton onClick={()=>sim.glance("panel")}>Panel</TouchButton>
            <TouchButton disabled={mapRange(s,inspectMap)===ranges[ranges.length-1]} onClick={()=>sim.stepMap(inspectMap,1)}>Farther +</TouchButton>
          </div>
        </div>}
      {manual && !controls.editing && <Hands controller={controller} tilt={tilt} key={sim.generation} sim={sim} options={controls.options}/>}
      {clean && s.failed && <strong className="failure">{s.failed}</strong>}
      </>}
    </div>
    {/* Remove a hidden range so an old finger cannot resume thrust on return. */}
    {!hud && !passenger && !seated && !clean && <footer className="sim-console">
      {!hangar ? <FlightControls sim={sim} tilt={tilt} inverted={controls.options.inverted} fineLevers={fineLevers}/>
        : inspectWheel ? <WheelBench sim={sim} controller={controller} options={controls.options}/>
        : inspectStandby ? <StandbyBench sim={sim}/>
        : flaps ? <FlapBench sim={sim}/>
        : cut ? <Workshop sim={sim} fineLevers={fineLevers}/>
        : <EngineDeck sim={sim} gauges={gauges} fineLevers={fineLevers}/>}
    </footer>}
    {computer && <FlightComputer sim={sim} computer={computer} close={()=>showComputer(undefined)}/>}
    {panel && (panel==="Lights" || panel==="Wipers" ?
      <OverheadControls sim={sim} panel={panel} close={()=>showPanel(undefined)}/> :
      <DimmerControls sim={sim} initial={panel} close={()=>showPanel(undefined)}/>)}
    {chart && <JetMap sim={sim} pause={showChart} runway={fly}/>}
    {guide && <JetGuide sim={sim} fly={fly} inverted={controls.options.inverted} close={()=>showGuide(false)}/>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<GraphicsGuard><App/></GraphicsGuard>);
