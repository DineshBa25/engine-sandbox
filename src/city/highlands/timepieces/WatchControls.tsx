import {pieces} from "./plan";
import {moonPhase,reading} from "./complications";
import type {WatchCollection} from "./index";
import "./collection.css";

export function WatchControls({watch}:{watch:WatchCollection}){
  const active=pieces[watch.index];
  const {timer}=watch;
  const phase=active?.type==="moon" && moonPhase(Date.now());
  return <section className="timepieces" aria-label="Glasshouse watch collection">
    {active?.type==="race" ? <div className="chronograph">
      <span role="timer">{reading(timer.seconds())}</span>
      <button type="button" onClick={()=>timer.toggle()}>{timer.running ? "Stop":"Start"}</button>
      <button type="button" onClick={()=>timer.reset()}>Reset</button>
    </div> : <header aria-live="polite">
      <strong>{active?.title??"Glasshouse"}</strong>
      <span>{phase ? phase.name+" / "+Math.round(phase.lit*100)+"%":active?.detail??"Local time"}</span>
    </header>}
    {["Case",...pieces.map(p=>p.title)].map((title,i)=>
      <button type="button" key={title} onClick={()=>watch.index=i-1} aria-pressed={watch.index===i-1}>{title}</button>
    )}
    <kbd>E &middot; Next</kbd>
  </section>;
}
