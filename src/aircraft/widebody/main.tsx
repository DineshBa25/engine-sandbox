import {useEffect,useLayoutEffect,useReducer,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {CityOpening} from "../../components/CityOpening";
import {GraphicsGuard} from "../../components/GraphicsGuard";
import SimulatorNav from "../../components/SimulatorNav";
import {CameraBar,SoundTool,Tool} from "../../components/SimulatorUI";
import {FlightSetup,useFlightControls} from "../../controls/FlightPad";
import {TouchButton} from "../../controls/TouchButton";
import {ApproachScale} from "../ApproachScale";
import {approachSignal} from "./ils";
import {FlightWeather} from "../FlightWeather";
import {knot} from "./wind";
import {FlightAdjustments,FlightHud} from "../FlightHud";
import {ArmSpeedBrake,BackToRunway,GoAroundButton} from "../AirlinerControls";
import {stoppedForTow} from "../runwayRecovery";
import {flightShortcut} from "../flightKeys";
import {strip} from "../flight";
import {release18} from "../alderStand";
import {standStop} from "./alderTaxi";
import {TerminalWalk} from "../jet/TerminalWalk";
import {walkCodes} from "../jet/arrivals";
import {onGallery} from "./galleries";
import {widebodyPilot} from "./pilot";
import {adjustments,ManualControls} from "./ManualControls";
import {flightScene,cameras,type Camera} from "./scene";
import {Circuit} from "./circuit";
import {landingOffer} from "./circuitGuide";
import {exitCode} from "./brakeToVacate";
import "./widebody.css";

const primary:Camera[]=["Chase","Orbit","Cockpit","Main deck","Upper deck","Nose","Flyby","Front","Tail cam","Taxi cam"];
const views=[...primary,...cameras.filter(key=>!primary.includes(key))];

function Flight(){
  const host=useRef<HTMLDivElement>(null);
  const [muted,mute]=useState(true),[unavailable,failed]=useState(false);
  const [volume,level]=useState(100);
  const controls=useFlightControls();
  const {hud,editing,controller,options}=controls;
  const [s]=useState(()=>{
    const flight=new Circuit(),query=new URLSearchParams(location.search);
    if(query.has("alder"))flight.practice(query.get("final")==="36",options.windSouthKt,options.windEastKt,"36");
    return flight;
  });
  const scene=useRef<ReturnType<typeof flightScene>>();
  const [,refresh]=useReducer(x=>x+1,0);
  const [paused,pause]=useState(false);
  const [speed,rate]=useState(1),[view,select]=useState<Camera>(()=>s.alder ?
    options.runwayCamera==="Auto" ? "Cockpit":options.runwayCamera:"Tour");
  const [pilot]=useState(()=>widebodyPilot(s,controller));
  const flight=s.pilot,motion=s.motion,person=s.passenger;
  const manual=!!flight && !flight.failed;
  useEffect(()=>{
    const sim=scene.current=flightScene(host.current!,s,refresh,()=>{failed(true);mute(true);},pilot.sample,controller.poll);
    if(s.alder)sim.look(view);
    return ()=>sim.dispose();
  },[s,pilot,controller]);
  useEffect(()=>scene.current?.play(paused||editing,speed),[paused,editing,speed]);
  useLayoutEffect(()=>{
    if(flight)flight.inputs.flareAssist=options.jetFlareAssist;
  },[flight,options.jetFlareAssist]);
  useLayoutEffect(()=>{
    motion.east=options.windEastKt;
    motion.south=options.windSouthKt;
  },[motion,options.windEastKt,options.windSouthKt]);
  useEffect(()=>{if(editing || paused || !manual)pilot.release();},[editing,paused,manual,pilot]);
  useEffect(()=>{
    function release(){pilot.release();person?.keys.clear();}
    function up(e:KeyboardEvent){pilot.up(e);person?.keys.release(e.code);}
    if(paused)release();
    function key(e:KeyboardEvent){
      if(editing || e.repeat || !flightShortcut(e))return;
      if(e.code==="Space"){
        e.preventDefault();
        pause(p=>!p);
      }else if(person){
        if(!paused && walkCodes[e.code]){
          e.preventDefault();
          person.keys.press(e.code,walkCodes[e.code]);
        }
      }else if(!paused && (e.code==="KeyO" || e.code==="KeyH")){
        if(guide(e.code==="KeyO" ? "around":"land"))e.preventDefault();
      }else if(!paused)pilot.down(e);
    }
    window.addEventListener("keydown",key);
    window.addEventListener("keyup",up);
    window.addEventListener("blur",release);
    document.addEventListener("visibilitychange",release);
    return ()=>{
      window.removeEventListener("keydown",key);
      window.removeEventListener("keyup",up);
      window.removeEventListener("blur",release);
      document.removeEventListener("visibilitychange",release);
    };
  },[editing,paused,pilot,person]);
  function look(v:Camera){
    select(v);
    scene.current?.look(v);
  }
  function command(){
    if(s.phase==="complete"){look("Tour");rate(1);}
    s.command();refresh();
  }
  function guide(action:"around"|"land"){
    const accepted=action==="around" ? s.beginGoAround():s.beginLanding();
    if(!accepted)return false;
    pilot.release();
    rate(1);
    refresh();
    return true;
  }
  function startAt(target:"stand"|"runway"|"27R"|"09L"|"36"|"here"){
    pilot.release();rate(1);pause(false);
    if(target==="here"){
      s.takeControls();
      // Keep the exact camera pose, including any orbit, seat or head movement.
      select(scene.current?.holdView()??view);
    }else if(target==="stand"){
      if(s.alder){location.assign("./a380.html");return;}
      Object.assign(s,new Circuit());
      look("Tour");
    }else{
      s.practice(target!=="runway",options.windSouthKt,options.windEastKt,target==="runway" ? undefined:target);
      look(options.runwayCamera==="Auto" ? "Cockpit":options.runwayCamera);
    }
    refresh();
  }
  function audio(on:boolean){
    failed(false);mute(!on);scene.current?.sound(on);
  }
  const wingLightSwitch=<TouchButton onClick={()=>{
    s.wingLights=s.wingLights==="Auto" ? "On":s.wingLights==="On" ? "Off":"Auto";
    scene.current?.invalidate();refresh();
  }}>Wing lights {s.wingLights}</TouchButton>;
  const wipeSwitches=s.windshield.selectors.map((mode,i)=>
    <TouchButton key={i} onClick={()=>{s.windshield.cycle(i);refresh();}}>
      {i ? "Right":"Left"} wiper {mode}
    </TouchButton>);
  const upper=view==="Upper deck" || view==="Wing seat";
  function exit(){
    if(paused || !s.canVisit)return;
    pilot.release();controls.tilt.stop();rate(1);
    s.disembark(upper);
    refresh();
  }
  function board(){
    if(paused || !person || !s.board())return;
    const entrance=onGallery(person.x,person.z);
    const deck=view==="Main deck" || upper;
    pilot.release();
    look(deck && entrance && upper!==entrance.upper ? entrance.upper ? "Upper deck":"Main deck":view);
    refresh();
  }
  const visit=s.canVisit && !paused && <TouchButton className="enter-terminal" aria-label="Enter terminal" onClick={exit}>
    {upper ? "Upper deck":"Main deck"}<span>Enter terminal ›</span>
  </TouchButton>;
  const start=s.phase==="start",shutdown=s.phase==="shutdown";
  const nav=<SimulatorNav active="a380" city {...controls.navigation(manual)}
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
  const cameraBar=<CameraBar items={views} view={view} select={look} labels={{Spoilers:"Spoiler panels"}}
    symbols={{Orbit:"orbit",Cockpit:"cockpit",Chase:"chase",Nose:"camera","Tail cam":"camera","Taxi cam":"camera",
      Engines:"turbine",Wing:"side",Flyby:"side",
      "Flight deck":"cockpit","Main deck":"cabin","Upper deck":"cabin","Wing seat":"cabin",Tour:"fly"}}/>;
  const arm=manual && !flight.handle(s) && !flight.reverse && <ArmSpeedBrake armed={flight.armed}
    onClick={()=>{flight.select(s,"KeyZ",true);refresh();}}/>;
  const plan=manual && flight.vacate;
  const exits=plan && (plan.choices(s) ?? (plan.exit ? [plan.exit]:undefined));
  const braking=plan && exits && exits.map(exit=>{
    const selected=plan.exit===exit,name=exitCode(exit);
    return <TouchButton key={exit} aria-pressed={selected}
      title={selected ? "Cancel Brake to Vacate":"Automatic wheel braking for "+name+". Steer by hand. Press the brakes to take over."}
      onClick={()=>{
        if(selected)plan.cancel();else plan.select(s,exit);
        refresh();
      }}>{selected ? "Cancel "+name+" brake":"Brake to "+name}</TouchButton>;
  });
  const available=s.canGoAround;
  const signal=approachSignal(s),course=signal?.runway;
  const retry=(available || course==="27R" || course==="09L") &&
    <GoAroundButton disabled={paused || !available} engage={()=>guide("around")}
      title="Stable 27R or 09L final between 75 and 1,000 ft with landing gear down and flaps 3 or FULL."/>;
  const offer=manual && signal && landingOffer(s,signal);
  const landing=offer && <TouchButton className="guide-landing" aria-keyshortcuts="H"
    disabled={paused || !!offer.reason} title={"Press H to follow the approach to "+offer.runway+", flare, brake and exit. Take controls to fly by hand."}
    onClick={e=>{if(guide("land"))e.currentTarget.closest("dialog")?.close();}}>
    Guide landing{offer.reason && <small>{offer.reason}</small>}
  </TouchButton>;
  const airport=<TouchButton onClick={()=>location.assign(s.alder ? "./a380.html":"./a380.html?alder")}>
    {s.alder ? "Gannet Bay · B3":"Port Alder · 36"}
  </TouchButton>;
  const finals=(s.alder ? ["36"] as const:["27R","09L"] as const).map(runway=>
    <TouchButton key={runway} onClick={e=>{
      e.currentTarget.closest("dialog")?.close();
      startAt(runway);
    }}>Final {runway}</TouchButton>);
  const setup=<FlightSetup controls={controls} jet runway27 alder380={s.alder}>
    {s.alder && <section className="flight-choice">Port Alder · 18/36
      <small>{(strip.start-strip.end).toLocaleString("en-US")} × {2*strip.halfWidth} m. On final for 36, idle at 40 ft and brake promptly. Taxi D to W1 and set the brake. Prepare 18 shuts down the engines and sets 20 t of fuel. For either departure, use full thrust.</small>
    </section>}
    {s.canChooseRunway && <section className="flight-choice" data-setting="Circuit runway">
      Circuit runway
      <div role="group" aria-label="Circuit runway">
        {(["27R","09L"] as const).map(runway=><TouchButton key={runway}
          aria-pressed={s.runway===runway} onClick={()=>{s.chooseRunway(runway);refresh();}}>{runway}</TouchButton>)}
      </div>
      <small>{s.eastbound ? "Eastbound via E1. Left turns and exit E3.":"Westbound via E4. Right turns and exit E2."} Choose before pushback.</small>
    </section>}
    {!hud && retry && <div className="engine-toggles">{retry}{landing}</div>}
    {!hud && <div className="engine-toggles">{airport}{s.alder && <TouchButton onClick={()=>startAt("runway")}>Restart 36</TouchButton>}{finals}</div>}
    {!hud && braking && <div className="engine-toggles">{braking}</div>}
    {!hud && arm}
    {!hud && <div className="engine-toggles">{wingLightSwitch}{wipeSwitches}</div>}
  </FlightSetup>;
  // A stationary aircraft can have a headwind. At taxi speeds make
  // movement over the ground unambiguous without changing the PFD.
  const taxiKnots=motion.active && !s.height && s.speed<25*knot
    ? s.speed/knot:undefined;
  const data={ias:s.airspeed/knot,taxiKnots,height:s.height,heading:-s.yaw,climb:s.climbRate,
    windZ:motion.east,windSouthKt:motion.south};
  const label=s.caption;
  const departureLength=(strip.start-release18).toLocaleString("en-US")+" m for takeoff";
  const action=s.prompt && <TouchButton key={s.phase} className="primary" disabled={paused} onClick={command}>{s.prompt}</TouchButton>;
  const status=s.towing18 && s.phase==="hold" ? "Check runway clear":
    s.towing18 && s.phase==="clear" ? "20 t · Flaps 2 on start":
    s.towing18 && s.phase==="push" && s.distance>=standStop ? Math.ceil(s.toStop)+" m to release":
    s.towing18 && s.phase==="release" ? "Park brake set":
    s.towing18 && s.phase==="start" ? departureLength:
    s.check.axis ? `Check ${s.check.axis} · ${s.check.label}`:
    s.phase==="parking" ? s.toStop.toFixed(1)+" m to stop":
    view==="Main deck" || upper ? "Tap for aisle or window":
    view==="Panel" ? "Tap a display":view==="Fuel" && s.canLoad ? "Tap a fuel load":
    view==="Pedestal" ? manual ? "Drag speed brake or flaps":"Engine masters":
    view==="Cockpit" ? "Drag to look":undefined;
  const playback=!flight && <TouchButton aria-label="Playback speed" onClick={()=>rate(speed===1 ? 4:speed===4 ? 10:1)}>{speed}x speed</TouchButton>;
  const startManual=<TouchButton onClick={()=>startAt("runway")}>{flight || s.alder ? "Restart "+(s.alder ? "36":s.runway):"Fly manually"}</TouchButton>;
  const rewind=flight?.canRewind && <TouchButton className={flight.failed ? "primary":undefined}
    title="Go back about 15 seconds in this flight" onClick={()=>{
      pilot.release();flight.rewind(s);scene.current?.invalidate();refresh();
    }}>Rewind flight</TouchButton>;
  function recoveryButton(onField=false){
    if(!flight?.canReturn(s))return;
    return <BackToRunway shortcut={onField} onTow={shortcut=>{
      if(shortcut && !stoppedForTow(s.speed,flight.throttle,flight.park,flight.reverse))return;
      pilot.release();flight.returnToRunway(s);scene.current?.invalidate();refresh();
    }}/>;
  }
  const recover=recoveryButton();
  // A rolling pilot can steer straight across the grass. Keep the
  // shortcut out of the control area until the aircraft has stopped.
  const stopped=manual && !editing && stoppedForTow(s.speed,flight.throttle,flight.park,flight.reverse);
  const taxi=flight && (s.alder ? s.standOption:s.taxiOption);
  const offerTaxi=taxi && (taxi.start>=0 || flight?.touchdown!==undefined);
  function taxiButton(compact=false){
    if(s.canTurnAround && !paused)return <TouchButton className="enter-terminal" aria-label="Prepare 18 with 20 t"
      title="Shut down at W1, set 20 t of fuel and connect the tug for runway 18" onClick={()=>{
        pilot.release();rate(1);s.prepare18();refresh();
      }}>{compact ? "Prepare 18 · 20 t":<>W1<span>Prepare 18 · 20 t ›</span></>}</TouchButton>;
    if(!taxi || paused)return;
    const action=taxi.phase==="parked" ? "On stand":flight?.park ? "Release park":"Guidance";
    return <TouchButton key={taxi.label} className="enter-terminal" title={action+" · "+taxi.label} onClick={()=>{
      pilot.release();rate(1);s.acceptTaxi(taxi.label);refresh();
    }}>{compact ? taxi.label:<>{action} <span>{taxi.label} ›</span></>}</TouchButton>;
  }
  const stand=s.alder ? null:<TouchButton onClick={()=>startAt("stand")}>Restart at B3</TouchButton>;
  const transfer=s.canTakeControls && <TouchButton onClick={()=>startAt("here")}>Take controls</TouchButton>;
  const pads=manual && !paused && !editing && <ManualControls s={s} pilot={pilot} controls={controls} refresh={refresh}/>;
  const adjust=manual && adjustments(s,refresh);
  const masters=(start || shutdown) && view!=="Pedestal" && view!=="Panel" && <div className="engine-masters" aria-label="Engine masters">
    {s.n1.map((n,i)=><TouchButton key={i} aria-label={shutdown ? "Engine "+(i+1)+" fan "+Math.ceil(n)+"%":"Start engine "+(i+1)}
      disabled={paused || shutdown || s.started[i]} onClick={()=>{s.start(i);refresh();}}>
      <small>ENG {i+1}</small>{shutdown ? Math.ceil(n)+"%":!s.started[i] ? "Start":!s.cores[i].lit ? "Air":Math.floor(n)+"%"}</TouchButton>)}
  </div>;
  return <main className={controls.shell+" widebody"+(hud || person ? " flying-hud":"")} data-large={controls.options.large}>
    {!hud && !person && nav}
    <div className="viewport sim-stage">
      <div ref={host} className="canvas"/>
      {s.alder && <CityOpening backTo="hangar" leave={()=>location.assign("./a380.html")}/>}
      {person ? <TerminalWalk p={person} sim={{paused,board,redraw:refresh,state:s,toggle:()=>pause(!paused)}}/> : hud ? <FlightHud controls={controls} data={data} guided={!flight} paused={paused} pause={()=>pause(!paused)}
        approach={manual && scene.current?.forwardView() && <ApproachScale signal={signal}/>}
        adjustments={adjust} warning={flight?.warning(s)}
        advisory={visit || ((s.canTurnAround || offerTaxi) && taxiButton()) || (stopped && recoveryButton(true)) || flight?.cue(s)}
        nav={nav} cameras={cameraBar} menu={<>
          {airport}
          {retry}
          {landing}
          {!flight?.failed && recover}
          {!flight?.failed && rewind}
          {taxiButton(true)}
          {braking}
          {arm}
          {setup}
          <FlightWeather/>
          {startManual}
          {finals}
          <TouchButton onClick={()=>look("Pedestal")}>{manual ? "Pedestal":"Engine masters"}</TouchButton>
          <TouchButton onClick={()=>look("Panel")}>Instruments</TouchButton>
          <TouchButton onClick={()=>look("Fuel")}>Fuel</TouchButton>
          {wingLightSwitch}
          {wipeSwitches}
          {stand}
          {flight ? <TouchButton onClick={()=>look("Front")}>Front view</TouchButton>:
            <TouchButton onClick={()=>look("Tour")}>Guided view</TouchButton>}
        </>}>
        {!editing && <>
          {masters}
          {pads}
          {!flight && <div className="hud-auto">
            <span>{label}{status && <small>{status}</small>}</span>
            {playback}
            {s.phase==="docked" && <TouchButton onClick={()=>startAt("runway")}>Fly {s.runway}</TouchButton>}
            {transfer}{action}
          </div>}
          {flight?.failed && <div className="hud-auto">{rewind || stand}{recover || startManual}</div>}
        </>}
      </FlightHud> : <>
        <div className="routes">{setup}<FlightWeather/><TouchButton onClick={()=>pause(!paused)}>{paused ? "Resume":"Pause"}</TouchButton></div>
        {cameraBar}
        {masters}
        {pads && <div className="flight-hud" data-large={controls.options.large}
          data-translucent={controls.options.translucent}>{pads}</div>}
      </>}
    </div>
    {!hud && !person && <section className="sim-console" aria-label="Flight instruments">
      <span>{label}<small>{flight?.warning(s) || (s.canTurnAround ? departureLength:flight?.cue(s)) || status}</small></span>
      <span>{Math.round(data.ias)} kt<small>{Math.round(s.height*3.281)} ft</small></span>
      <span>{Math.round((360-s.yaw*180/Math.PI%360)%360)}°<small>{Math.round(s.climbRate*196.85)} fpm</small></span>
      {visit}{playback}{transfer}{action}{taxiButton(true)}
      {adjust && !paused && <FlightAdjustments {...adjust}/>}
      {rewind}
      {recover}
      {flight && stand}
      {(!flight && s.phase==="docked" || flight?.failed) && startManual}
    </section>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<GraphicsGuard><Flight/></GraphicsGuard>);
