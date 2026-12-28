import {useEffect,useReducer,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {GraphicsGuard} from "../../components/GraphicsGuard";
import SimulatorNav from "../../components/SimulatorNav";
import {CameraBar,SoundTool,Tool} from "../../components/SimulatorUI";
import {FlightSetup,useFlightControls} from "../../controls/FlightPad";
import {TouchButton} from "../../controls/TouchButton";
import {FlightWeather} from "../FlightWeather";
import {FlightHud} from "../FlightHud";
import {flightScene,cameras,type Camera} from "./scene";
import {Circuit,captions} from "./circuit";
import "./widebody.css";

const primary:Camera[]=["Chase","Orbit","Cockpit","Main deck","Upper deck","Nose"];
const views=[...primary,...cameras.filter(key=>!primary.includes(key))];

function Flight(){
  const host=useRef<HTMLDivElement>(null);
  const [muted,mute]=useState(true),[unavailable,failed]=useState(false);
  const [volume,level]=useState(100);
  const [s]=useState(()=>new Circuit());
  const scene=useRef<ReturnType<typeof flightScene>>();
  const [,refresh]=useReducer(x=>x+1,0);
  const [paused,pause]=useState(false);
  const [speed,rate]=useState(1),[view,select]=useState<Camera>("Tour");
  const controls=useFlightControls();
  const {hud,editing}=controls;
  useEffect(()=>{
    const sim=scene.current=flightScene(host.current!,s,refresh,()=>{failed(true);mute(true);});
    return ()=>sim.dispose();
  },[s]);
  useEffect(()=>scene.current?.play(paused||editing,speed),[paused,editing,speed]);
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(editing || e.repeat || e.altKey || e.metaKey || e.ctrlKey)return;
      if(e.code==="Space"){
        e.preventDefault();
        pause(p=>!p);
      }
    }
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[editing]);
  function look(v:Camera){
    select(v);
    scene.current?.look(v);
  }
  function command(){
    if(s.phase==="complete"){look("Tour");rate(1);}
    s.command();refresh();
  }
  function audio(on:boolean){
    failed(false);mute(!on);scene.current?.sound(on);
  }
  const start=s.phase==="start",shutdown=s.phase==="shutdown";
  const nav=<SimulatorNav active="a380" city {...controls.navigation(false)}
    returnToView={controls.expanded ? ()=>controls.expand(false):undefined}>
    <input className="jet-volume" type="range" aria-label="Volume" value={volume}
      style={{backgroundSize:volume+"% 100%"}} onPointerUp={e=>e.currentTarget.blur()}
      onChange={e=>{
        const value=+e.target.value;
        level(value);scene.current?.volume(value/100);
        if(muted===!!value)audio(value>0);
      }}/>
    <SoundTool unavailable={unavailable} muted={muted} action={()=>{
      if(muted && !volume){level(100);scene.current?.volume(1);}
      audio(muted);
    }}/>
    <Tool label="Reset view" icon="reset" action={()=>look(view)}/>
  </SimulatorNav>;
  const cameraBar=<CameraBar items={views} view={view} select={look}
    symbols={{Orbit:"orbit",Cockpit:"cockpit",Chase:"chase",Nose:"camera",Engines:"turbine",Wing:"side",
      "Flight deck":"cockpit","Main deck":"cabin","Upper deck":"cabin",Tour:"fly"}}/>;
  const setup=<FlightSetup controls={controls} manual={false} jet/>;
  const data={ias:s.speed*3600/1852,height:s.height,heading:-s.yaw,climb:s.climbRate,windZ:0};
  const label=captions[s.phase];
  const action=s.prompt && <TouchButton key={s.phase} className="primary" disabled={paused} onClick={command}>{s.prompt}</TouchButton>;
  const status=s.phase==="parking" ? s.toStop.toFixed(1)+" m to stop":
    view==="Main deck" || view==="Upper deck" ? "Tap for aisle or window":
    view==="Panel" ? "Tap a display":view==="Pedestal" ? "Engine masters":
    view==="Cockpit" ? "Drag to look":undefined;
  const playback=<TouchButton aria-label="Playback speed" onClick={()=>rate(speed===1 ? 4:speed===4 ? 10:1)}>{speed}x speed</TouchButton>;
  const masters=(start || shutdown) && view!=="Pedestal" && view!=="Panel" && <div className="engine-masters" aria-label="Engine masters">
    {s.n1.map((n,i)=><TouchButton key={i} aria-label={shutdown ? "Engine "+(i+1)+" fan "+Math.ceil(n)+"%":"Start engine "+(i+1)}
      disabled={paused || shutdown || s.started[i]} onClick={()=>{s.start(i);refresh();}}>
      <small>ENG {i+1}</small>{shutdown ? Math.ceil(n)+"%":s.started[i] ? Math.floor(n)+"%":"Start"}</TouchButton>)}
  </div>;
  return <main className={controls.shell+" widebody"+(hud ? " flying-hud":"")} data-large={controls.options.large}>
    {!hud && nav}
    <div className="viewport sim-stage">
      <div ref={host} className="canvas"/>
      {hud ? <FlightHud controls={controls} data={data} guided paused={paused} pause={()=>pause(!paused)}
        nav={nav} cameras={cameraBar} menu={<>
          {setup}
          <FlightWeather/>
          <TouchButton onClick={()=>look("Pedestal")}>Engine masters</TouchButton>
          <TouchButton onClick={()=>look("Panel")}>Instruments</TouchButton>
          <TouchButton onClick={()=>{Object.assign(s,new Circuit());rate(1);pause(false);look("Tour");refresh();}}>Restart at B3</TouchButton>
          <TouchButton onClick={()=>look("Tour")}>Guided view</TouchButton>
        </>}>
        {!editing && <>
          {masters}
          <div className="hud-auto"><span>{label}{status && <small>{status}</small>}</span>{playback}{action}</div>
        </>}
      </FlightHud> : <>
        <div className="routes">{setup}<FlightWeather/><TouchButton onClick={()=>pause(!paused)}>{paused ? "Resume":"Pause"}</TouchButton></div>
        {cameraBar}
        {masters}
      </>}
    </div>
    {!hud && <section className="sim-console" aria-label="Flight instruments">
      <span>{label}<small>{status}</small></span>
      <span>{Math.round(data.ias)} kt<small>{Math.round(s.height*3.281)} ft</small></span>
      <span>{Math.round((360-s.yaw*180/Math.PI%360)%360)}°<small>{Math.round(s.climbRate*196.85)} fpm</small></span>
      {playback}{action}
    </section>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<GraphicsGuard><Flight/></GraphicsGuard>);
