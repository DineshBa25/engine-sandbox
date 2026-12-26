import { TouchButton } from "../controls/TouchButton";
import { CityOpening } from "../components/CityOpening";
import { CityMap } from "../city/CityMap";
import { destinations } from "../city/plan";
import { useEffect, useState } from "react";
import { FlightAdjustments, FlightHud, HudInputs } from "./FlightHud";
import { SkyhawkGuide } from "./SkyhawkGuide";
import { PowerSlider, CameraBar, Icon, SceneHeading, SoundTool, Tool } from "../components/SimulatorUI";
import SimulatorNav from "../components/SimulatorNav";
import { useControllerStatus } from "../controls/ControllerPanel";
import { useTiltActive } from "../controls/TiltPanel";
import { FlightSetup, useFlightControls } from "../controls/FlightPad";
import FlightDeck, { EngineSwitch } from "./FlightDeck";
import { EngineTools, PilotTools } from "./Inspection";
import { useSimulator } from "./useSimulator";
import { tailNumber } from "./fuselage";
import { mixtureCutoff, showParkingBrake, skyhawkPedals, type Flight, type View } from "./flight";
import { landingWarning, practiceCall, touchdownReport } from "./landing";
import { brakingOnRoll, groundCue } from "./groundCue";

const cameras: Record<View, string> = {
  exterior: "Orbit", side: "Side", engine: "Engine", chase: "Chase", cockpit: "Cockpit", nose: "Nose",
};

function flightWarning(s: Flight) {
  if (s.stalled) return "Stall · Lower nose, add power";
  if (s.ias > 163) return "Overspeed · Reduce power";
  if (s.flapAngle > 0 && s.ias > (s.flapAngle > 10 ? 85 : 110)) return "Flap overspeed · Slow down";
  if (s.stallWarning) return "High angle of attack · Lower nose";
  return landingWarning(s);
}

function flightHint(s: Flight, inverted:boolean, keyboard:boolean, tilt:boolean) {
  if (!s.height && s.elapsed - s.landingTime < 6) {
    return touchdownReport(s);
  }
  if (s.autoClimb) return "Assisted takeoff · Pitch to take control";
  if (s.landingPractice && !s.height) {
    if (s.ias>1) return "Hold wheel brake to stop";
    if (!s.brake) return "Set Park";
    return s.ignition ? "Park set · Stop engine" : "Parked · Engine off";
  }
  if (!s.fuel) return "Fuel exhausted · Glide at 68 kt";
  if (s.mixture <= mixtureCutoff) return "Mixture cutoff · Increase to restart";
  if (!s.ignition) return s.height ? "Engine off · Glide at 68 kt" : keyboard ? "Start engine · I" : "Start engine";
  const call=practiceCall(s);
  if (call==="flare") return "Idle · Ease nose up";
  if (call==="approach") return "RWY 36 · Flare at 10 ft";
  if (!s.height && s.brake) return keyboard ? "B release parking brake · Hold X to brake" : "Release Park to taxi";
  const pull = inverted ? "Lower" : "Raise";
  if (s.height && tilt) return pull+" top edge to climb · Tilt to bank";
  if (s.height && keyboard) return "A/D bank · Q/E rudder · ↓/↑ pitch · Shift fine";
  if (s.height) return inverted ? "Push up to climb · Drag sideways to bank" : "Pull down to climb · Drag sideways to bank";
  if (brakingOnRoll(s)) return "Braking";
  if (s.throttle<75 && s.landingTime>=0) return s.ias>20 ? "Rollout · Brake to slow" : "Taxi or stop to park";
  if (s.throttle<75 && s.ias>20) return "Ground roll · Brake to slow";
  if (s.ias <= 54) return "Full throttle · Rotate at 55 kt";
  if (tilt) return pull+" top edge to lift off";
  if (keyboard) return "Pull back to lift off · ↓";
  return inverted ? "Push up to lift off" : "Pull down to lift off";
}

function compactCue(s:Flight) {
  if (s.autoClimb) return "Auto climb";
  if (s.landingPractice && !s.height) return "Hold brake";
  const call=practiceCall(s);
  if (call==="flare") return "Idle · Flare";
  if (call==="approach") return "Flare at 10 ft";
  return s.height ? Math.round(s.rpm)+" RPM" : groundCue(s,s.throttle/100,55);
}

function FlightAction({data,edit}:{data:Flight;edit:(patch:Partial<Flight>)=>void}) {
  const starter=!data.ignition && <EngineSwitch data={data} edit={edit}/>;
  const park=showParkingBrake(data) && <TouchButton aria-pressed={data.brake} onClick={()=>edit({brake:!data.brake})}>
    {data.brake ? "Release park" : "Park"}
  </TouchButton>;
  if(starter && park)return <div className="engine-park">{starter}{park}</div>;
  return starter || park || <span>{compactCue(data)}</span>;
}

function landingResult(s:Flight) {
  if (s.height || (s.landingTime<0 && !s.landingPractice)) return;
  if (s.ias<1 && s.brake) return s.ignition ? "Parked · Stop engine in menu" : "Parked · Engine off";
  if (s.elapsed-s.landingTime<6) return touchdownReport(s);
}

export default function AircraftPage() {
  const controls = useFlightControls();
  const [panel,showPanel] = useState(false);
  const [enginePanel,showEnginePanel] = useState(false);
  const [keyboard] = useState(() => matchMedia("(pointer: fine)").matches);
  const {clean,focus}=controls;
  const [mapOpen, setMapOpen] = useState(false);
  const [guide, showGuide] = useState(false);
  const covered = controls.editing || mapOpen || guide;
  const { generation, mount, moveYoke, travel, approach, data, view, frozen, togglePause, audible, audioUnavailable, toggleSound, camera, changeMode, edit,
    glance, inspection, inspect, labels } = useSimulator(covered, clean, controls.controller, controls.expanded, controls.options);
  const paused = covered || frozen;
  const { runway } = data;
  const warning=flightWarning(data);
  const { tilt,controller } = controls;
  const tiltActive = useTiltActive(tilt);
  const gamepad = useControllerStatus(controller);
  useEffect(()=>{
    // Expose the yoke and touch takeover as soon as a pilot enables another input.
    if (!runway && (tiltActive || gamepad==="centering" || gamepad==="active")) showPanel(true);
  },[tiltActive,gamepad,runway]);
  useEffect(()=>{
    if (clean || view==="engine") {
      tilt.stop();
      controller.stop();
    }
  },[clean,view,tilt,controller]);
  useEffect(()=>{
    tilt.recenter();
    controller.rearm();
  },[generation,tilt,controller,mapOpen,frozen,guide]);
  const outside = view !== "engine" && view !== "cockpit";
  const items: View[] = runway ? ["chase","exterior","side","cockpit","nose"] : ["exterior","side","engine","cockpit"];
  const hud=runway && controls.hud;
  const camerasBar=<CameraBar items={items} view={view} select={camera} labels={cameras} hint={!runway && outside}
            symbols={{exterior:"orbit", side:"side", engine:"engine", chase:"chase", cockpit:"cockpit", nose:"camera"}}/>;
  const nav=<SimulatorNav active="aircraft" returnToView={runway && controls.expanded ? ()=>controls.expand(false) : undefined} city={runway} {...controls.navigation(runway)}>
        {(!runway || hud) && <Tool label="Guide" icon="help" action={()=>showGuide(true)}/>}
        {runway ? hud ? null : <TouchButton className="pause-flight" onClick={togglePause} aria-keyshortcuts="Space"
          title={frozen ? "Resume flight (Space)" : "Pause flight (Space)"} aria-label={frozen ? "Resume" : "Pause"}>
          <Icon name={frozen ? "play" : "pause"}/>
        </TouchButton> : <TouchButton className="reset-flight" onClick={() => changeMode(false)} title="Reset simulation" aria-label="Reset simulation">
          <Icon name="hangar"/>
        </TouchButton>}
        <SoundTool unavailable={audioUnavailable} muted={!audible} action={toggleSound}/>
        <Tool label="Reset view" icon="reset" action={() => camera(view)}/>
      </SimulatorNav>;
  return (
    <div className={"aircraft-app "+controls.shell+(hud ? " flying-hud" : "")}>
      {!hud && nav}
      <main className="flight-workspace" data-hangar-panel={runway ? undefined : view==="engine" ? enginePanel : panel}>
        <section className={`flight-stage sim-stage ${runway ? "in-flight" : ""} ${view === "cockpit" ? "pilot" : view}`} aria-label="Aircraft simulator">
          <CityOpening backTo="hangar" leave={()=>changeMode(false)}/>
          <div ref={mount} className="flight-canvas" role="img" aria-label="3D Cessna 172S Skyhawk" />
          {runway && !clean && !focus && <CityMap vehicle="plane" travel={travel} approach={approach} onFlightPause={setMapOpen} />}
          {hud ? <FlightHud controls={controls} data={data} guided={data.autoClimb} paused={frozen} pause={togglePause}
            mixture={paused ? undefined : {value:data.mixture,rpm:data.rpm,flow:data.flow,change:mixture=>edit({mixture})}}
            adjustments={!paused && <FlightAdjustments flaps={data.flaps} trim={data.trim} flapLimit={30}
              trimLimits={[-10,10]} moveFlaps={dir=>edit({flaps:data.flaps+10*dir})}
              moveTrim={dir=>edit({trim:data.trim+.25*dir})}/>}
            warning={warning} advisory={landingResult(data)}
            nav={nav} cameras={<>{camerasBar}{view==="cockpit" && <PilotTools glance={glance}/>}</>}
            menu={<>
              <FlightSetup controls={controls}/>
              {data.ignition && data.brake && !data.height && data.ias<1 &&
                <TouchButton disabled={paused} onClick={()=>edit({ignition:false})}>Stop engine</TouchButton>}
              {data.landingPractice ? <TouchButton onClick={approach}>Retry final</TouchButton> :
                <TouchButton onClick={()=>changeMode(true)}>Reset flight</TouchButton>}
              <TouchButton onClick={()=>changeMode(false)}>Hangar</TouchButton>
              <TouchButton onClick={()=>changeMode(true,true)}>Take off</TouchButton>
              <TouchButton onClick={()=>travel(destinations[2])}>Fly city</TouchButton>
            </>}>
            {!paused && <HudInputs key={generation} controls={controls} inset={controls.options.skyhawkInset} lift={controls.options.skyhawkLift}
              roll={data.aileron} pitch={data.elevator}
              pedals={skyhawkPedals(data)} yoke={moveYoke}
              rudder={(yawInput,rudderHeld)=>edit({yawInput,rudderHeld})} stop={brakeInput=>edit({brakeInput})}>
              <FlightAction data={data} edit={edit}/>
              <PowerSlider name="Throttle" value={Math.round(data.throttle)} change={throttle=>edit({throttle})}
                fine={controls.options.fineLevers}/>
            </HudInputs>}
          </FlightHud> : <>
          {view !== "engine" && <SceneHeading context={"Hangar  /  " + tailNumber}
            title={!runway && outside && "Cessna 172S Skyhawk"}
            spec="Lycoming IO-360-L2A  ·  180 HP  ·  Fixed pitch">
            {outside && <>
              <TouchButton className="inspection-tool" title={inspection.mounted ? "Close cowling" : "Open cowling"}
                aria-pressed={inspection.mounted} onClick={() => inspect({ mounted: !inspection.mounted })}>
                <Icon name="engine" />{inspection.mounted ? "Close cowling" : "Open cowling"}
              </TouchButton>
              <TouchButton className="inspection-tool" title={inspection.mounted ? "Flow" : "Smoke"}
                aria-pressed={inspection.flow} onClick={() => inspect({flow: !inspection.flow})}>
                <Icon name="flow"/>{inspection.mounted ? "Flow" : "Smoke"}
              </TouchButton>
            </>}
            <FlightSetup controls={controls}>
              {runway && <TouchButton className="guide-link" onClick={()=>showGuide(true)}>
                <Icon name="help"/>Flight guide
              </TouchButton>}
            </FlightSetup>
            {runway ? data.landingPractice ? <TouchButton onClick={approach}>Retry final</TouchButton>
              : <TouchButton onClick={() => changeMode(true)}>Reset flight</TouchButton> : <>
              <TouchButton className="hangar-panel" aria-expanded={panel} aria-controls="skyhawk-deck"
                onClick={()=>showPanel(open=>!open)}>Controls</TouchButton>
              <TouchButton onClick={() => travel(destinations[2])} title="Start in flight over Port Alder">Fly city</TouchButton>
              <TouchButton onClick={() => changeMode(true)} title="Start on runway with manual controls">Runway</TouchButton>
            </>}
            <TouchButton className="sim-launch" onClick={() => runway ? changeMode(false) : changeMode(true,true)}
              title={runway ? "Return to hangar" : "Assisted takeoff"}>
              <Icon name={runway ? "hangar" : "fly"} />{runway ? "Hangar" : "Take off"}
            </TouchButton>
          </SceneHeading>}
          {view === "cockpit" && <PilotTools glance={glance} />}
          {view === "engine" &&
            <EngineTools data={data} settings={inspection} labels={labels} inspect={inspect} edit={edit}
              expanded={enginePanel} togglePanel={()=>showEnginePanel(open=>!open)} />}
          {runway && (!focus || warning || frozen) && <div role="status" className={`flight-hint ${frozen ? "paused" : warning ? "alert" : ""}`}>
            {frozen ? "Paused" : warning ?? flightHint(data,controls.options.inverted,keyboard,tiltActive)}
          </div>}
          {camerasBar}
          </>}
        </section>
        {!hud && <FlightDeck key={`${generation}-${clean}-${paused}`} locked={mapOpen || frozen || guide} data={data} edit={edit} options={controls.options}
          controller={controller} moveYoke={moveYoke} tilt={clean || paused || view==="engine" ? undefined : tilt} />}
      </main>
      {guide && <SkyhawkGuide data={data} inverted={controls.options.inverted} paused={frozen}
        settings={controls.editing} close={()=>showGuide(false)} start={()=>changeMode(true)}/>}
    </div>
  );
}
