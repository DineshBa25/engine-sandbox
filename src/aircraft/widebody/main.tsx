import {useEffect,useReducer,useRef,useState,useSyncExternalStore} from "react";
import {createRoot} from "react-dom/client";
import {GraphicsGuard} from "../../components/GraphicsGuard";
import SimulatorNav from "../../components/SimulatorNav";
import {Icon,SoundTool} from "../../components/SimulatorUI";
import {TouchButton} from "../../controls/TouchButton";
import {times,timeOfDay,setTimeOfDay,watchTime} from "../../city/timeOfDay";
import {conditions,weather,setWeather,watchWeather} from "../../city/weather/conditions";
import {flightScene,cameras,type Camera} from "./scene";
import {Circuit,captions} from "./circuit";
import "./widebody.css";

function Flight(){
  const host=useRef<HTMLDivElement>(null);
  const [muted,mute]=useState(true),[unavailable,failed]=useState(false);
  const [s]=useState(()=>new Circuit());
  const scene=useRef<ReturnType<typeof flightScene>>();
  const [,refresh]=useReducer(x=>x+1,0);
  const [paused,pause]=useState(false),[clean,hide]=useState(false),[picker,menu]=useState(false);
  const [speed,rate]=useState(1),[view,select]=useState<Camera>("Tour");
  const time=useSyncExternalStore(watchTime,timeOfDay);
  const sky=useSyncExternalStore(watchWeather,weather);
  useEffect(()=>{
    const sim=scene.current=flightScene(host.current!,s,refresh,()=>{failed(true);mute(true);});
    return ()=>sim.dispose();
  },[s]);
  useEffect(()=>scene.current?.play(paused||picker,speed),[paused,picker,speed,time,sky]);
  function look(v:Camera){
    select(v);
    scene.current?.look(v);
  }
  function command(){
    if(s.phase==="complete"){look("Tour");rate(1);}
    s.command();refresh();
  }
  const start=s.phase==="start",shutdown=s.phase==="shutdown";
  const consoleView=view==="Pedestal",panel=view==="Panel";
  const cabin=view==="Main deck" || view==="Upper deck";
  return <main className={"sim-shell widebody"+(clean ? " clean":"")+(consoleView || panel ? " studying":"")}>
    <SimulatorNav active="a380" city clean={clean} onClean={hide} onPickerChange={menu} pickerStatus="Flight paused">
      <SoundTool unavailable={unavailable} muted={muted} action={()=>{
        failed(false);mute(!muted);scene.current?.sound(muted);
      }}/>
    </SimulatorNav>
    <section className="sim-stage">
      <div ref={host} className="flight-canvas"/>
      <div className="bay-heading">
        <div>
          <small>Gannet Bay International</small>
          <strong>{cabin ? view:panel ? "Tap a display":consoleView ? "Engine masters":"Alder Air 380"}</strong>
          <span>{cabin ? "Tap for aisle or window":panel ? "Tap again to return":consoleView ? start ? "Tap to start":s.phase==="parked" ? "Tap to shut down":"1 · 2 · 3 · 4":view==="Cockpit" ? "Drag to look · Tap to center":"Guided circuit"}</span>
        </div>
        <div className="bay-bar">
          <TouchButton onClick={()=>setTimeOfDay(times[(times.indexOf(time)+1)%times.length])}>{time}</TouchButton>
          <TouchButton onClick={()=>setWeather(conditions[(conditions.indexOf(sky)+1)%conditions.length])}>{sky}</TouchButton>
          <TouchButton aria-label={paused ? "Resume":"Pause"} onClick={()=>pause(!paused)}>
            <Icon name={paused ? "play":"pause"}/></TouchButton>
        </div>
      </div>
      <div className="bay-controls">
        <div className="bay-strip">
          <span>{paused ? "Paused":captions[s.phase]}</span>
          {s.phase==="parking" ? <output>{s.toStop.toFixed(1)} m to stop</output>:s.speed>0 && <output>{Math.round(s.speed*1.94384)} kt · {Math.round(s.height*3.281)} ft</output>}
        </div>
        {(start || shutdown) && !consoleView && !panel && <div className="bay-start">
          {s.n1.map((n,i)=><TouchButton key={i} aria-label={shutdown ? "Engine "+(i+1)+" fan "+Math.ceil(n)+"%":"Start engine "+(i+1)}
            disabled={paused || shutdown || s.started[i]} onClick={()=>{s.start(i);refresh();}}>
            <small>ENG {i+1}</small>{shutdown ? Math.ceil(n)+"%":s.started[i] ? Math.floor(n)+"%":"Start"}</TouchButton>)}
        </div>}
        <div className="bay-bar">
          <label><Icon name="camera"/>{view}
            <select aria-label="Camera" value={view} onChange={e=>look(e.target.value as Camera)}>
              {cameras.map(v=><option key={v}>{v}</option>)}
            </select>
          </label>
          <TouchButton aria-label="Playback speed" onClick={()=>rate(speed===1 ? 4:speed===4 ? 10:1)}>{speed}×</TouchButton>
          {s.prompt && <TouchButton className="bay-action" disabled={paused} onClick={command}>{s.prompt}</TouchButton>}
        </div>
      </div>
    </section>
  </main>;
}

createRoot(document.getElementById("root")!).render(<GraphicsGuard><Flight/></GraphicsGuard>);
