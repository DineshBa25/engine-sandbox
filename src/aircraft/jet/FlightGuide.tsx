import {useLayoutEffect,useRef,useState} from "react";
import {TouchButton} from "../../controls/TouchButton";
import {watchHeldScroll} from "../../controls/heldScroll";
import {Icon} from "../../components/SimulatorUI";
import type {Session} from "./session";
import "./guide.css";

const topics=["Controls","Takeoff","Landing","Keys"] as const;
const keys=[
  ["W / S","Increase or decrease thrust"],["↓ / ↑","Pitch up or down"],["A / D","Roll or steer"],
  ["Q / E","Left or right rudder"],["Shift","Gentle inputs"],["B / X","Park or hold the wheel brakes"],
  ["F / Shift F","Extend or retract flaps"],["G / Z / V","Gear, spoilers and reverse"],
  ["[ / ]","Trim nose down or up"],["1 / 2","Left or right engine switch"],["Space","Pause or resume"]
];

type Props={sim:Session;fly:()=>void;close:()=>void;inverted:boolean};

export function FlightGuide({sim,fly,close,inverted}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const article=useRef<HTMLElement>(null);
  const s=sim.state;
  const hangar=s.start==="hangar";
  const takeover=!hangar && s.auto && !s.failed && !sim.paused;
  const landing=["Final","Flare","Rollout","Arrived"].includes(s.leg);
  const [topic,select]=useState<typeof topics[number]>(landing ? "Landing":
    s.start==="runway" && !s.height ? "Takeoff":"Controls");
  useLayoutEffect(()=>{
    dialog.current!.showModal();
    return watchHeldScroll(article.current!);
  },[]);
  function finish(){
    if(hangar)fly();
    else if(takeover)sim.takeControls();
    dialog.current?.close();
  }
  return <dialog className="jet-guide" ref={dialog} onClose={close} aria-label="Flight guide">
    <header>
      <h2>Flight guide</h2>
      <TouchButton aria-label="Close" onClick={()=>dialog.current?.close()}><Icon name="close"/></TouchButton>
    </header>
    <div role="group" aria-label="Guide sections">
      {topics.map(name=><TouchButton key={name} aria-pressed={name===topic} onClick={()=>{
        article.current!.scrollTop=0;
        select(name);
      }}>{name}</TouchButton>)}
    </div>
    <article ref={article} tabIndex={0} aria-label={topic}>
      {topic==="Controls" && <>
        <p><strong>Look around.</strong> Drag to look and pinch or scroll to zoom. Tap the camera to change views. Choose Nose for a clear view ahead.</p>
        <p><strong>Fly by hand.</strong> Drag the yoke to steer or bank. Tap the instruments to adjust flaps and trim. Moving the flight controls disconnects automatic flight.</p>
        <p><strong>Explore.</strong> Open the flight menu for the map or Full panel. The map pauses the flight while you choose a flyover or approach. Tap the plane icon to return to Flight view.</p>
        <p><strong>Board flight.</strong> Fly a circuit from runway 36 over the harbor and back. Choose 10A or 10F to see the engines, 24A or 24F for the wings.</p>
        <p>The Alder Air 738 is a simplified simulation for play only.</p>
      </>}
      {topic==="Takeoff" && <>
        <ol>
          <li><strong>Start the engines.</strong> Fly manually uses your hangar switch settings. For a cold start, stop both engines there. Tap Start engines on the runway and wait for idle. You can also use the separate engine switches in Flight control settings.</li>
          <li><strong>Roll.</strong> Begin with Park on and flaps 5. Set full thrust and release Park. Use the rudder to stay on the centerline.</li>
          <li><strong>Lift off.</strong> At 131 kt {inverted ? "push the yoke up":"pull the yoke down"} for a few seconds. Relax the controls as you climb and raise the gear.</li>
        </ol>
        <p><strong>To stop on the runway,</strong> set thrust to idle and hold the wheel brake. Above 20 kt you can use Spoilers and Rev. Below 3 kt, tap Park and Stow.</p>
      </>}
      {topic==="Landing" && <ol>
        <li><strong>Approach.</strong> Final starts a guided approach at 137 kt with flaps 30 and gear down. Tap Take controls to continue from your current position. The amber line on the gear button disappears when travel ends.</li>
        <li><strong>Flare.</strong> Below 39 ft near the runway, look for Idle · Flare. Set thrust to idle and ease the nose up.</li>
        <li><strong>Flare assist.</strong> Enable it in Flight control settings. Line up at 120–155 kt with wings level, gear down, flaps 25 or more and spoilers stowed. At the cue, idle thrust and center the yoke. You still steer and brake. Move the yoke or add power to take over.</li>
        <li><strong>Rollout.</strong> The descent rate shows for six seconds. Use Spoilers and Rev and hold the wheel brake. Tap Rev again to cancel reverse. Below 3 kt, tap Park and Stow.</li>
      </ol>}
      {topic==="Keys" && <dl>{keys.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
    </article>
    <footer>
      <span>{hangar ? "Alder Air 738":s.failed ? "Flight ended":sim.paused ? "Paused":s.auto ? s.leg:"Manual flight"}</span>
      <TouchButton className="primary" onClick={finish}>{hangar ? "Fly manually":takeover ? "Take controls":"Back to flight"}</TouchButton>
    </footer>
  </dialog>;
}
