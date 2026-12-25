import { GraphicsGuard } from "../../components/GraphicsGuard";
import { FlightSetup, useFlightControls } from "../../controls/FlightPad";
import {useEffect,useReducer,useRef,useState,useSyncExternalStore} from "react";
import {createRoot} from "react-dom/client";
import {CameraBar,Icon,SceneHeading,SoundTool,Tool} from "../../components/SimulatorUI";
import SimulatorNav from "../../components/SimulatorNav";
import {setTimeOfDay,timeOfDay,times,watchTime} from "../../city/timeOfDay";
import {conditions,setWeather,watchWeather,weather} from "../../city/weather/conditions";
import {session,type Session} from "./session";
import type {View} from "./views";
import {FlightControls,Glances,EngineDeck,Hands,Workshop} from "./Controls";
import "./jet.css";

function Guide({sim,close,inverted}:{sim:Session;close:()=>void;inverted:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    dialog.current?.showModal();
  },[]);
  const controls=[
    ["W / S","Increase / decrease thrust"],["Down / Up","Pull up / push down"],["A / D","Roll or steer on runway"],
    ["Q / E","Left / right rudder"],["Shift","Gentle inputs"],["B / X","Park / hold wheel brakes"],
    ["F / Shift F","Extend / retract flaps"],["G / Z / V","Gear / spoilers / reverse"],
    ["[ / ]","Trim nose down / up"],["1 / 2","Left / right engine start or stop"],["Space","Pause / resume"]
  ];
  return <dialog ref={dialog} onClose={close} aria-label="Flight guide">
    <div className="line"><h2>Flight guide</h2>
      <button onClick={()=>dialog.current?.close()}>Close</button></div>
    <p>Board flight follows a full circuit from runway 36 over the harbor and back. Choose 10A or 10F for the engines, 24A or 24F for the wings. Drag to look around. Scroll or pinch to zoom.</p>
    <p>Fly manually keeps the engine switches you set in the hangar. To practice a cold start, stop both engines there. On the runway, tap Start engines and wait for both fans to reach idle. You can also start each engine separately in Flight control settings.</p>
    <p>You start with Park on and flaps 5. Set full thrust and release Park. At 131 kt {inverted ? "push the yoke up" : "pull the yoke down"} for a few seconds, then relax the controls and raise the gear. Trim for climb. Use the rudder for small steering corrections.</p>
    <p>For landing, use Final and take over when ready. Hold 137 kt with flaps 30 and gear down. Ease the nose up just before touchdown. Idle the thrust, extend spoilers, reverse and brake.</p>
    <dl>{controls.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <p>Manual input disconnects auto flight. The 738 is a simplified simulation inspired by the 737-800, not for flight training.</p>
    <button onClick={()=>{sim.start("runway","Pilot");dialog.current?.close();}}>Fly manually</button>
  </dialog>;
}

function Weather(){
  const time=useSyncExternalStore(watchTime,timeOfDay);
  const sky=useSyncExternalStore(watchWeather,weather);
  return <div className="weather">
    <button onClick={()=>setTimeOfDay(times[(times.indexOf(time)+1)%times.length])}>{time}</button>
    <button onClick={()=>setWeather(conditions[(conditions.indexOf(sky)+1)%conditions.length])}>{sky}</button>
  </div>;
}

function App(){
  const host=useRef<HTMLDivElement>(null);
  const [,redraw]=useReducer(n=>n+1,0);
  const controls=useFlightControls();
  const {tilt,controller,clean}=controls;
  const [sim]=useState(()=>session(redraw,controller));
  const [guide,showGuide]=useState(false);
  useEffect(()=>sim.mount(host.current!),[sim]);
  useEffect(()=>{
    sim.editing=controls.editing || guide;
    if(sim.editing || clean) sim.release();
  },[sim,controls.editing,guide,clean]);
  const s=sim.state,hangar=s.start==="hangar",cut=sim.view==="Engine";
  const items:View[]=hangar ? ["Exterior","Engine","Pilot","Cabin"]:["Chase","Exterior","Pilot","Cabin","Flyby"];
  const manual=!hangar && !s.auto && !s.failed && !sim.paused && !clean && !guide;
  useEffect(()=>{
    if(!manual) {
      tilt.stop();
      controller.stop();
    }
  },[tilt,manual,controller]);
  useEffect(()=>{
    tilt.recenter();
    controller.rearm();
  },[sim.generation,tilt,controller]);
  const inside=sim.view==="Pilot" || sim.view==="Cabin";
  const volume=sim.muted ? 0:Math.round(sim.volume*100);
  return <main className={controls.shell} data-large={controls.options.large}>
    <SimulatorNav active="jet" city={!hangar} {...controls.navigation(manual)}>
      <Tool label="Guide" icon="help" action={()=>showGuide(true)}/>
      <input className="jet-volume" type="range" aria-label="Volume" value={volume}
        style={{backgroundSize:volume+"% 100%"}}
        onPointerUp={e=>e.currentTarget.blur()}
        onChange={e=>{sim.volume=+e.target.value/100;sim.audio(sim.volume>0);}}/>
      <SoundTool unavailable={sim.audioUnavailable} muted={sim.muted} action={()=>sim.audio(sim.muted)}/>
      <Tool label="Reset view" icon="reset" action={sim.resetView}/>
    </SimulatorNav>
    <div className={cut ? "viewport sim-stage cutaway" : "viewport sim-stage"}>
      <div className="canvas" ref={host}/>
      <SceneHeading context={cut ? "Turbofan  /  01":"Hangar 07  /  N738PA"}
        title={hangar && !inside && (cut ? "CFM56-7B" : "Alder Air 738")}
        spec={cut ? "High-bypass turbofan  ·  Left engine" : "Twin turbofan  ·  35.8 m span"}>
        {hangar ? <>
          {!cut && <button onClick={()=>sim.viewAs("Engine")}><Icon name="turbine"/>Engine cutaway</button>}
          <button onClick={()=>sim.start("runway","Pilot")}>Fly manually</button>
          <button className="sim-launch" onClick={()=>sim.start("departure","Cabin")}><Icon name="fly"/>Board flight</button>
        </>:<>
          <FlightSetup controls={controls} manual={manual} jet>
            {!s.auto && <div className="engine-toggles">
              {s.engines.map((engine,i)=><button type="button" key={i} aria-pressed={engine.enabled} disabled={sim.paused}
                onClick={()=>sim.toggle(i ? "Digit2":"Digit1")}>
                {engine.enabled ? "Stop" : "Start"} {i ? "right" : "left"} engine
              </button>)}
            </div>}
          </FlightSetup>
          <button aria-keyshortcuts="Space" className={sim.paused ? "resume-flight":undefined}
            onClick={()=>sim.toggle("Space")}>{sim.paused ? "Resume":"Pause"}</button>
          <button className="sim-launch" onClick={()=>sim.start("hangar","Exterior")}><Icon name="hangar"/>Hangar</button>
        </>}
      </SceneHeading>
      {!hangar && <div className="routes">
        <button onClick={()=>sim.start("departure","Cabin")}>Board flight</button>
        <button onClick={()=>sim.start("city","Chase")}>City</button>
        <button onClick={()=>sim.start("final",sim.view)}>Final</button>
        <button onClick={()=>sim.start("runway","Pilot")}>Runway</button>
        <Weather/>
      </div>}
      <Glances sim={sim}/>
      <CameraBar items={items} labels={{Exterior:"Orbit",Pilot:"Cockpit"}} view={sim.view} select={v=>sim.viewAs(v)} hint={hangar && !inside && !cut}
        symbols={{Exterior:"orbit",Engine:"turbine",Pilot:"cockpit",Cabin:"cabin",Chase:"chase",Flyby:"side"}}/>
      {manual && !controls.editing && <Hands controller={controller} tilt={tilt} key={sim.generation} sim={sim} options={controls.options}/>}
      {clean && s.failed && <strong className="failure">{s.failed}</strong>}
    </div>
    <footer className="sim-console">
      {!hangar ? <FlightControls sim={sim} tilt={tilt} inverted={controls.options.inverted}
        fineLevers={controls.options.fineLevers && !sim.paused && !controls.editing && !guide && !clean}/>:cut ? <Workshop sim={sim}/>:<EngineDeck sim={sim}/>}
    </footer>
    {guide && <Guide sim={sim} inverted={controls.options.inverted} close={()=>showGuide(false)}/>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<GraphicsGuard><App/></GraphicsGuard>);
