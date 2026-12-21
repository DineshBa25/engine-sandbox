import {useEffect,useReducer,useRef,useState,useSyncExternalStore} from "react";
import {createRoot} from "react-dom/client";
import SimulatorNav from "../../components/SimulatorNav";
import {setTimeOfDay,timeOfDay,times,watchTime} from "../../city/timeOfDay";
import {conditions,setWeather,watchWeather,weather} from "../../city/weather/conditions";
import {session,type Session} from "./session";
import type {View} from "./views";
import {FlightControls,Glances,Power,Workshop} from "./Controls";
import "./jet.css";

function Guide({sim,close}:{sim:Session;close:()=>void}){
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
    <p>Fly manually starts on the brakes with flaps 5. Set full thrust and release Park. At 131 kt pull down for a few seconds, then relax the controls and raise the gear. Trim for climb. Use the crosshair to fly by touch.</p>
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
  const [sim]=useState(()=>session(redraw));
  const [guide,showGuide]=useState(false);
  const [clean,hide]=useState(false);
  useEffect(()=>sim.mount(host.current!),[sim]);
  const s=sim.state,hangar=s.start==="hangar",cut=sim.view==="Engine";
  const items:View[]=hangar ? ["Exterior","Engine","Pilot","Cabin"]:["Chase","Exterior","Pilot","Cabin","Flyby"];
  const title=cut ? "CFM56-7B":hangar ? "Alder Air 738":"AL 738";
  return <main className={clean ? "clean":""}>
    {!clean && <header>
      <SimulatorNav active="jet" city={!hangar}/>
      <div className="utilities">
        <button onClick={()=>showGuide(true)}>Guide</button>
        <button aria-pressed={!sim.muted} onClick={()=>sim.audio(sim.muted)}>{sim.muted ? "Sound off":"Sound on"}</button>
        <input type="range" aria-label="Volume" value={sim.muted ? 0:sim.volume*100}
          onPointerUp={e=>e.currentTarget.blur()}
          onChange={e=>{sim.volume=+e.target.value/100;sim.audio(sim.volume>0);}}/>
      </div>
    </header>}
    <div className="viewport">
      <div className="canvas" ref={host}/>
      {!clean && <>
        <div className="viewbar">
          <div className="label">
            <small>{cut ? "01 / Turbofan":hangar ? "Hangar 07":"Port Alder / 36"}</small>
            <h1>{title}</h1>
          </div>
          <div className="strip">
            {items.map(v=><button key={v} aria-pressed={sim.view===v} onClick={()=>sim.viewAs(v)}>{v}</button>)}
          </div>
          <div className="buttons">
            {hangar ? <>
              <button onClick={()=>sim.start("runway","Pilot")}>Fly manually</button>
              <button className="primary" onClick={()=>sim.start("departure","Cabin")}>Board flight</button>
            </>:<>
              <button onClick={()=>sim.toggle("Space")}>{sim.paused ? "Resume":"Pause"}</button>
              <button onClick={()=>sim.start("hangar","Exterior")}>Hangar</button>
            </>}
          </div>
        </div>
        {!hangar && <div className="routes">
          <button onClick={()=>sim.start("departure","Cabin")}>Board flight</button>
          <button onClick={()=>sim.start("city","Chase")}>City</button>
          <button onClick={()=>sim.start("final",sim.view)}>Final</button>
          <button onClick={()=>sim.start("runway","Pilot")}>Runway</button>
          <Weather/>
        </div>}
        <Glances sim={sim}/>
        {hangar && !cut && <div className="caption">
          <span>{sim.view==="Exterior" ? "N738PA   /   Twin turbofan   /   35.8 m span":
            sim.view==="Pilot" ? "Captain   /   Flight deck":"Economy   /   "+sim.seat}</span>
          <span>Drag to {sim.view==="Exterior" ? "orbit":"look"} &nbsp; / &nbsp; Scroll to zoom</span>
        </div>}
      </>}
      <button className="hide" onClick={()=>hide(!clean)}>{clean ? "Show controls":"Hide UI"}</button>
      {clean && s.failed && <strong className="failure">{s.failed}</strong>}
    </div>
    {!clean && <footer>
      {!hangar ? <FlightControls sim={sim}/>:cut ? <Workshop sim={sim}/>:
        <div className="test tools">
          <Power sim={sim}/>
          {s.engines.map((e,i)=><button key={i} aria-pressed={e.enabled} onClick={()=>sim.toggle("Digit"+(i+1))}>
            {i===0 ? "L":"R"} &nbsp; {e.enabled ? e.lit ? e.n1.toFixed(1)+"% N1":"Starting":"Start"}</button>)}
          <button onClick={()=>sim.viewAs("Engine")}>Engine cutaway</button>
          <button onClick={()=>sim.resetView()}>Reset view</button>
        </div>}
    </footer>}
    {guide && <Guide sim={sim} close={()=>showGuide(false)}/>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<App/>);
