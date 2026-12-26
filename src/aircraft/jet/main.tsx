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
import {session} from "./session";
import {JetMap} from "./JetMap";
import {jetAlert,jetLandingCue} from "./flight";
import type {View} from "./views";
import {FlightControls,JetAdjustments,JetHudControls,Glances,EngineDeck,Hands,Workshop} from "./Controls";
import "./jet.css";
import {FlightHud} from "../FlightHud";

function Guide({fly,close,inverted}:{fly:()=>void;close:()=>void;inverted:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    dialog.current?.showModal();
  },[]);
  const controls=[
    ["W / S","Increase / decrease thrust"],["Down / Up","Pull up / push down"],["A / D","Roll or steer on runway"],
    ["Q / E","Left / right rudder"],["Shift","Gentle keyboard inputs"],["B / X","Park / hold wheel brakes"],
    ["F / Shift F","Extend / retract flaps"],["G / Z / V","Gear / spoilers / reverse"],
    ["[ / ]","Trim nose down / up"],["1 / 2","Left / right engine start or stop"],["Space","Pause / resume"]
  ];
  return <dialog ref={dialog} onClose={close} aria-label="Flight guide">
    <div className="line"><h2>Flight guide</h2>
      <TouchButton onClick={()=>dialog.current?.close()}>Close</TouchButton></div>
    <p>Board flight follows a full circuit from runway 36 over the harbor and back. Choose 10A or 10F for the engines, 24A or 24F for the wings. Drag to look around. Scroll or pinch to zoom.</p>
    <p>Tap the camera to change seats or look at the instrument panel. Tap the instruments for flaps and trim. In the flight menu, Map pauses the flight. Choose a flyover or start a guided approach to runway 36. The flight menu opens Full panel for detailed controls. The plane button returns to the wide view.</p>
    <p>Fly manually keeps the engine switches you set in the hangar. To practice a cold start, stop both engines there. On the runway, tap Start engines and wait for both fans to reach idle. You can also start each engine separately in Flight control settings.</p>
    <p>You start with Park on and flaps 5. Set full thrust and release Park. At 131 kt {inverted ? "push the yoke up" : "pull the yoke down"} for a few seconds, then relax the controls and raise the gear. Trim for climb. Use the rudder for small steering corrections.</p>
    <p>To stop a takeoff, return thrust to idle and hold the wheel brake. Above 20 kt, Spoilers and Rev appear above the thrust lever. Below 3 kt, use Park and Stow.</p>
    <p>For landing, use Final and take over when ready. Hold 137 kt with flaps 30 and gear down. The amber line on the gear button tracks how far the wheels have lowered. Wait for it to disappear with Gear DN selected. On manual final, Idle · Flare appears below 39 ft near the runway. Idle the thrust and ease the nose up. For help with pitch, enable Flare assist in Flight control settings. Line up with the runway at 120–155 kt. Keep the wings level, gear down, flaps at 25 or more and spoilers stowed. At the cue, idle the thrust and center the yoke. Flare assist appears while active. You still steer and brake. Touchdown shows the descent rate for six seconds. After touchdown, use Spoilers and Rev above the thrust lever and hold the brake. Tap Rev again to cancel reverse thrust. Below 3 kt, tap Park and Stow.</p>
    <dl>{controls.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <p>Manual input disconnects auto flight. The 738 is a simplified simulation inspired by the 737-800, not for flight training.</p>
    <TouchButton onClick={()=>{fly();dialog.current?.close();}}>Fly manually</TouchButton>
  </dialog>;
}

function Weather(){
  const time=useSyncExternalStore(watchTime,timeOfDay);
  const sky=useSyncExternalStore(watchWeather,weather);
  return <div className="weather">
    <TouchButton onClick={()=>setTimeOfDay(times[(times.indexOf(time)+1)%times.length])}>{time}</TouchButton>
    <TouchButton onClick={()=>setWeather(conditions[(conditions.indexOf(sky)+1)%conditions.length])}>{sky}</TouchButton>
  </div>;
}

function App(){
  const host=useRef<HTMLDivElement>(null);
  const [,redraw]=useReducer(n=>n+1,0);
  const controls=useFlightControls();
  const {tilt,controller,clean}=controls;
  const [sim]=useState(()=>session(redraw,controller));
  const [guide,showGuide]=useState(false);
  const [chart,showChart]=useState(false);
  const [gauges,showGauges]=useState(false);
  const fly=()=>sim.start("runway",jetRunwayView(controls.options.runwayCamera));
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
    sim.editing=controls.editing || guide || chart;
    if(sim.editing || clean) sim.release();
  },[sim,controls.editing,guide,chart,clean]);
  const s=sim.state,hangar=s.start==="hangar",cut=sim.view==="Engine";
  const items:View[]=hangar ? ["Exterior","Engine","Pilot","Cabin"]:["Chase","Exterior","Pilot","Nose","Cabin","Flyby"];
  const piloting=!hangar && !s.auto && !s.failed && !clean;
  const suspended=sim.paused || guide || chart;
  const manual=piloting && !suspended;
  useEffect(()=>{
    if(!piloting) {
      tilt.stop();
      controller.stop();
    }
  },[tilt,piloting,controller]);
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
  const map=<TouchButton aria-label="Open city map" aria-haspopup="dialog" onClick={()=>showChart(true)}>Map</TouchButton>;
  const fineLevers=controls.options.fineLevers && !sim.paused && !controls.editing && !guide && !chart && !clean;
  const setup=<FlightSetup controls={controls} manual={manual} jet>
            {!s.auto && <div className="engine-toggles">
              {s.engines.map((engine,i)=><TouchButton key={i} aria-pressed={engine.enabled} disabled={sim.paused || !!s.failed}
                onClick={()=>sim.toggle(i ? "Digit2":"Digit1")}>
                {engine.enabled ? "Stop" : "Start"} {i ? "right" : "left"} engine
              </TouchButton>)}
            </div>}
            <TouchCheckboxLabel className="touch-center" data-setting="Flare assist">
              <span>Flare assist
                <small>On manual final, set thrust to idle and center the yoke. Below 39 ft the jet eases its nose up. Move the yoke or add power to take over.</small>
              </span>
              <input type="checkbox" aria-label="Flare assist" checked={controls.options.jetFlareAssist}
                onChange={e=>controls.change({...controls.options,jetFlareAssist:e.target.checked})}/>
            </TouchCheckboxLabel>
          </FlightSetup>;
  const cameras=<CameraBar items={items} labels={{Exterior:"Orbit",Pilot:"Cockpit"}} view={sim.view} select={v=>sim.viewAs(v)} hint={hangar && !inside && !cut}
        symbols={{Exterior:"orbit",Engine:"turbine",Pilot:"cockpit",Nose:"camera",Cabin:"cabin",Chase:"chase",Flyby:"side"}}/>;
  const nav=<SimulatorNav active="jet" returnToView={!hangar && controls.expanded ? ()=>controls.expand(false) : undefined} city={!hangar} {...controls.navigation(manual)}>
      <Tool label="Guide" icon="help" action={()=>showGuide(true)}/>
      <input className="jet-volume" type="range" aria-label="Volume" value={volume}
        style={{backgroundSize:volume+"% 100%"}}
        onPointerUp={e=>e.currentTarget.blur()}
        onChange={e=>{sim.volume=+e.target.value/100;sim.audio(sim.volume>0);}}/>
      <SoundTool unavailable={sim.audioUnavailable} muted={sim.muted} action={()=>sim.audio(sim.muted)}/>
      <Tool label="Reset view" icon="reset" action={sim.resetView}/>
    </SimulatorNav>;
  return <main className={controls.shell+(hud ? " flying-hud":"")} data-large={controls.options.large}>
    {!hud && nav}
    <div className={cut ? "viewport sim-stage cutaway" : "viewport sim-stage"}>
      <CityOpening backTo="hangar" leave={()=>sim.start("hangar","Exterior")}/>
      <div className="canvas" ref={host}/>
      {hud ? <FlightHud controls={controls} data={s} paused={sim.paused} pause={s.failed ? undefined : ()=>sim.toggle("Space")}
        adjustments={manual && <JetAdjustments sim={sim}/>}
        warning={jetAlert(s)} advisory={landing && !s.height ? "Touchdown · "+landing : landing}
        nav={nav} cameras={<>{cameras}<Glances sim={sim}/></>}
        menu={<>
          {setup}
          {map}
          <TouchButton onClick={()=>sim.start("city","Chase")}>City</TouchButton>
          <TouchButton onClick={()=>sim.start("final",sim.view)}>Final</TouchButton>
          <TouchButton onClick={fly}>Runway</TouchButton>
          <TouchButton onClick={()=>sim.start("departure","Cabin")}>Board flight</TouchButton>
          <TouchButton onClick={()=>sim.start("hangar","Exterior")}>Hangar</TouchButton>
          <Weather/>
        </>}>
        {!controls.editing && !guide && !chart && !sim.paused && <JetHudControls key={sim.generation} sim={sim} controls={controls}/>}
      </FlightHud> : <>
      <SceneHeading context={cut ? "Turbofan  /  01":"Hangar 07  /  N738PA"}
        title={hangar && !inside && (cut ? "CFM56-7B" : "Alder Air 738")}
        spec={cut ? "High-bypass turbofan  ·  Left engine" : "Twin turbofan  ·  35.8 m span"}>
        {hangar ? <>
          {!cut && setup}
          {!cut && <>
            <TouchButton className="jet-cutaway" onClick={()=>sim.viewAs("Engine")}><Icon name="turbine"/>Engine cutaway</TouchButton>
            <TouchButton className="jet-gauges" aria-expanded={gauges} aria-controls="jet-engines"
              onClick={()=>showGauges(open=>!open)}>Gauges</TouchButton>
          </>}
          <TouchButton onClick={fly}>Fly manually</TouchButton>
          <TouchButton className="sim-launch" onClick={()=>sim.start("departure","Cabin")}><Icon name="fly"/>Board flight</TouchButton>
        </>:<>
          {setup}
          {!s.failed && <TouchButton aria-keyshortcuts="Space" className={sim.paused ? "resume-flight":undefined}
            onClick={()=>sim.toggle("Space")}>{sim.paused ? "Resume":"Pause"}</TouchButton>}
          <TouchButton className="sim-launch" onClick={()=>sim.start("hangar","Exterior")}><Icon name="hangar"/>Hangar</TouchButton>
        </>}
      </SceneHeading>
      {!hangar && <div className="routes">
        <TouchButton aria-label="Board flight" onClick={()=>sim.start("departure","Cabin")}>Board<span className="board-label"> flight</span></TouchButton>
        {map}
        <TouchButton onClick={()=>sim.start("city","Chase")}>City</TouchButton>
        <TouchButton onClick={()=>sim.start("final",sim.view)}>Final</TouchButton>
        <TouchButton onClick={fly}>Runway</TouchButton>
        <Weather/>
      </div>}
      <Glances sim={sim}/>
      {cameras}
      {manual && !controls.editing && <Hands controller={controller} tilt={tilt} key={sim.generation} sim={sim} options={controls.options}/>}
      {clean && s.failed && <strong className="failure">{s.failed}</strong>}
      </>}
    </div>
    {/* Remove a hidden range so an old finger cannot resume thrust on return. */}
    {!hud && !clean && <footer className="sim-console">
      {!hangar ? <FlightControls sim={sim} tilt={tilt} inverted={controls.options.inverted} fineLevers={fineLevers}/>
        : cut ? <Workshop sim={sim} fineLevers={fineLevers}/>
        : <EngineDeck sim={sim} gauges={gauges} fineLevers={fineLevers}/>}
    </footer>}
    {chart && <JetMap sim={sim} pause={showChart} runway={fly}/>}
    {guide && <Guide fly={fly} inverted={controls.options.inverted} close={()=>showGuide(false)}/>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<GraphicsGuard><App/></GraphicsGuard>);
