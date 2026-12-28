import {useLayoutEffect,useRef} from "react";
import {TouchButton} from "../../controls/TouchButton";
import {atBay} from "../gannet";
import {crossFuel} from "./crossing";
import {computerLayout,plate} from "./computerLens";
import {activeRoute,computerKey,routeLock,routeOptions,type Computer,type ComputerKey} from "./dispatch";
import {routePosition} from "./progress";
import type {Session} from "./session";

const destinations={circuit:"Harbor circuit",outbound:"Gannet Bay 09L",home:"Port Alder 36"};

type Props={sim:Session;computer:Computer;close:()=>void};

// A modal isolates touch and keyboard input. The actual legends and
// white execute lamp are rendered on the installed CDU by the 3D scene.
export function FlightComputer({sim,computer:c,close}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const s=sim.state,lock=routeLock(s),options=routeOptions(s);
  useLayoutEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    const fit=()=>{
      const {side,pixels,topEdge}=computerLayout(el.clientWidth,el.clientHeight);
      el.style.setProperty("--plate",pixels+"px");
      el.style.setProperty("--top",topEdge+"px");
      el.dataset.side=String(side);
    };
    const observer=new ResizeObserver(fit);
    observer.observe(el);
    fit();
    sim.inspectComputer(c);
    return ()=>{observer.disconnect();sim.inspectComputer();el.close();};
  },[sim,c]);
  function press(key:ComputerKey){
    computerKey(s,c,key);
    sim.inspectComputer(c);
    sim.redraw();
  }
  function button(key:ComputerKey,name:string,u:number,v:number,w=.032,h=.021){
    return <TouchButton aria-label={name} title={name} onClick={()=>press(key)}
      style={{left:100*(.5-(v+w/2)/plate)+"%",top:100*(u-h/2)/plate+"%",
        width:100*w/plate+"%",height:100*h/plate+"%"}}/>;
  }
  const route=c.page==="RTE",legs=c.page==="LEGS";
  const progress=c.page==="PROG" && !!routePosition(s);
  const destination=destinations[c.draft??activeRoute(s)];
  const help=c.armed ? "Press EXEC to apply":
    c.draft ? route ? "Activate or erase changes":"RTE to activate or erase":
    progress ? c.engines ? "PROG for arrival":"ETE in min/sec · ETA on ET clock":
    !route ? c.page==="NAV" ? "RTE for route · PROG for fuel":"RTE for route · MENU for nav":
    lock || (options.crossing ? "Select a route on line 4":"Need "+crossFuel.toLocaleString("en-US")+" kg to cross");
  return <dialog className="jet-computer" aria-label="Flight computer" ref={dialog} onCancel={close}>
    <div className="cdu-heading">
      <div><strong>{c.seat ? "First officer":"Captain"} · {c.page}</strong><small>Flight paused</small></div>
      <TouchButton onClick={close}>Done</TouchButton>
    </div>
    <div className="cdu-keys">
      {route && options.local && button("CIRCUIT",destinations.circuit,.096,.053,.106,.035)}
      {route && options.crossing && button("CROSSING",atBay(s) ? destinations.home:destinations.outbound,.096,-.053,.106,.035)}
      {legs && button("RTE","Back to route",.132,.053,.106,.031)}
      {route && button(c.draft ? "ERASE":"LEGS",c.draft ? "Erase changes":"Show legs",.132,.053,.106,.031)}
      {(legs || (route && !c.draft)) && button("PROG","Show progress",.132,-.053,.106,.031)}
      {route && c.draft && !c.armed && button("ACTIVATE","Activate route",.132,-.053,.106,.031)}
      {progress && !c.engines && button("LEGS","Show legs",.132,.053,.106,.031)}
      {progress && !c.engines && button("NEXT","Engine readings",.132,-.053,.106,.031)}
      {progress && button("PREV","PREV",.226,.08)}
      {progress && button("NEXT","NEXT",.226,.048)}
      {button("RTE","RTE",.163,.048)}
      {button("NAV","MENU",.184,.08)}
      {button("LEGS","LEGS",.184,.048)}
      {button("PROG","PROG",.184,-.048)}
      {c.armed && button("EXEC","EXEC",.184,-.08,.033,.032)}
    </div>
    <div className="cdu-status" role="status">
      <strong>{c.draft ? "Pending":"Active"} · {destination}</strong>
      <small>{help}</small>
    </div>
  </dialog>;
}
