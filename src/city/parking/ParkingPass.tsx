import {useEffect,useMemo,useState} from "react";
import {TouchButton,TouchSelect} from "../../controls/TouchButton";
import {roadBodies,type RoadModel} from "../fleet/specs";
import {bearing,deckTrail,liftDoor,type Stop} from "./trail";
import type {Pass} from "./access";
import {availability,bayNumber,spaces,type Locator} from "./locator";
import {annex,attraction,cellar,circuit,endWall,floorName,hasWash,kiosk,turn,type Garage} from "./sites";
import {ends,span} from "./wash/plan";
import {exhibits,plinth} from "./exhibits";
import {zone} from "./murals";
import "./pass.css";

function Plan({plan,g,model}:{plan?:Locator;g:Garage;model:RoadModel}) {
  const [n,preview]=useState(plan?.n??1);
  const home=n===plan?.n;
  const {car,walking,player,closest}=home ? plan:{};
  const bays=spaces(g,n);
  const {open,ev,parked}=availability(g,n,plan?.occupant);
  const far=endWall(g),lift=liftDoor(g);
  const level=floorName(g,n);
  const target=parked??(walking ? undefined:closest);
  const detail=parked ? "Your bay":closest?.charging ? "Open EV bay":"Open bay";
  const [stop,select]=useState<Stop>(()=>car && player && Math.hypot(car.u-player.u,car.v-player.v)>5 ? "Car":"Lift");
  const trail=useMemo(()=>walking ? deckTrail(g,n,stop,model,car):undefined,
    [g,n,stop,model,car?.u,car?.v,car?.angle,walking]);
  const route=player && trail?.(player);
  const end=route?.path[route.path.length-1];
  const next=route?.path[1];
  const stops:Stop[]=["Lift"];
  stops.push(g.private ? "Race":"Pay");
  const roof=g.above && n===g.levels;
  if(roof)stops.push("View");
  const room=annex(g,n);
  if(room)stops.push(room.stop);
  if(car)stops.push("Car");
  const label=!home ? parked ? "Your bay "+bayNumber(parked):attraction(g,n)??zone(n)[0] :
    walking ? (parked ? "Bay "+bayNumber(parked):car ? "Your car":
    plan.level>0 ? "Car on "+floorName(g,plan.level):level) :target ? detail+" "+bayNumber(target):"Full";
  const size=roadBodies[model];
  return <>
    <div className="deck-title">
      {plan && !home ? <TouchButton className="deck-back" onClick={()=>preview(plan.n)}>Back to {floorName(g,plan.n)}</TouchButton>:
        <span>{g.private ? "B1 / Collection":home ? "Here / "+level:"Preview"}</span>}
      <strong>{open} open{!g.private && " / "+ev+" EV"}</strong>
    </div>
    {g.levels>1 && <TouchSelect aria-label="Preview parking level" value={n}
      onChange={e=>{preview(Number(e.target.value));e.target.blur();}}>
      {Array.from({length:g.levels},(_,i)=>{
        const floor=i+1,stat=availability(g,floor,plan?.occupant);
        const label=attraction(g,floor)??zone(floor)[0];
        return <option key={floor} value={floor}>
          {floorName(g,floor)+" / "+label+(plan?.n===floor ? " / here":"")+
            (stat.parked ? " / car":"")}
        </option>;
      })}
    </TouchSelect>}
    <svg viewBox={g.private ? "-19 -21 76 63":room ? "-19 -21 79 58":"-19 -21 64 58"} role="img" aria-label={level+" floor plan, "+label}>
      <rect x="-17" y="-19" width="60" height={far+19} fill="#27434a" rx="1"/>
      {roof && <>
        <rect x="39.35" y="1" width="3.61" height="14" rx=".4" fill="#a56e3f"/>
        <text x="38" y="9" fill="#ffe6c3">View</text>
      </>}
      {hasWash(g,n) && <>
        <rect x={ends[0]} y="-3.5" width={span*2} height="7" rx=".6" strokeWidth=".44" stroke="#6beffa" fill="#104d5b"/>
        <text x="13" y="1" fill="#a5faff">Wash</text>
      </>}
      {room && <>
        <rect x={room.entry} y={room.centre-room.half} width={room.end-room.entry} height={room.half*2} rx=".5" fill={room.color}/>
        <text x={(room.entry+room.end)/2} y={room.centre+(room.half<3 ? -4:1)} fill="#ffe6c3">{room.stop}</text>
      </>}
      {g.private && <>
        <rect x={circuit.entry} y={circuit.centre-circuit.half} width={circuit.end-circuit.entry} height={circuit.half*2} fill="#762f32"/>
        <text x={circuit.entry+6} y={circuit.centre+1} fill="#ffe6c3">Race</text>
        <rect x={cellar.entry} y={cellar.centre-cellar.half} width={cellar.end-cellar.entry} height={cellar.half*2} fill="#594739"/>
        <text x="48.6" y={cellar.centre+1} fill="#ffe6c3">Vault</text>
        {exhibits.map(e=><circle key={e.u} cx={e.u} cy={plinth.v} r={plinth.r} fill={e===plan?.loan ? "none":e.paint} stroke="#f5cca7" strokeWidth=".3"/>)}
        <text x="13" y="-15" fill="#f0c59a">Lift</text>
      </>}
      {[0,turn].map((v,i)=>{
        if(n===g.levels && i===n%2)return null;
        const incoming=i===(n-1)%2;
        return <g key={v}>
          <rect x="0" y={v-4} width="26" height="8" fill="#12252b" rx=".6"/>
          <text x="13" y={v+1} fill="#bccfd2">{incoming ? n===1 ? "Exit":floorName(g,n-1):floorName(g,n+1)}</text>
          <path d={i ? "M4 -1.5 2 0 4 1.5":"M22 -1.5 24 0 22 1.5"} transform={"translate(0 "+v+")"}
            stroke="#b2c4c8" strokeWidth=".6" fill="none"/>
        </g>;
      })}
      {bays.map(bay=>{
        const color=bay.model ? "#517078":parked===bay ? "#f4be69":bay.charging ? "#87c8ff":"#70d9ac";
        return <rect key={bay.id} x={bay.u-1.43} y={bay.v-3.24} width="2.86" height="6.48"
          fill={color} stroke={target===bay ? "white":"none"} strokeWidth=".57" rx=".43"/>;
      })}
      {route && end && <g fill="none" stroke="#ffce74" strokeLinejoin="round" strokeLinecap="round">
        <polyline points={route.path.map(p=>p.u+","+p.v).join(" ")} strokeWidth=".79" strokeDasharray="1.27 1.19"/>
        <circle cx={end.u} cy={end.v} r="2.14" strokeWidth=".51"/>
      </g>}
      {!walking && target && <text x={target.u} y={target.v-target.side*5.68+1} fill="#fff3c2">{bayNumber(target)}</text>}
      <text x={lift.u} y={lift.v+.9} fill="#ffecbc">L</text>
      {!g.private && <text x={kiosk.u} y={kiosk.v-2.48} fill="#ffecbc">$</text>}
      {walking && car && <rect x={car.u-size.length/2} y={car.v-size.width/2} width={size.length} height={size.width} rx=".59" fill="#ffbd60" stroke="#53361f" strokeWidth=".36"
        transform={"rotate("+car.angle+" "+car.u+" "+car.v+")"}/>}
      {player && <path d="M2.92 0 -1.9 -1.91 -1.23 0 -1.9 1.91Z" fill="white" stroke="#101d21" strokeWidth=".5"
        transform={"translate("+player.u+" "+player.v+") rotate("+player.angle+")"}/>}
    </svg>
    <div className="deck-key">
      <span>{label}</span>
      {walking ? <strong>{route && next ? route.metres<2 ? "At "+stop:bearing(player,next)+" / "+route.metres+" m":"No path here"}</strong>:
        <span>L Lift{!g.private && " / $ Pay"}</span>}
    </div>
    {walking && <div className="deck-stops" role="group" aria-label="Walking route">
      {stops.map(s=><TouchButton key={s} aria-pressed={stop===s} onClick={()=>select(s)}>{s}</TouchButton>)}
    </div>}
  </>;
}

export function ParkingPass({pass,model}:{pass:Pass;model:RoadModel}) {
  const [show,setShow]=useState(false);
  const {plan,receipt}=pass;
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if(e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement || document.querySelector(".city-map.expanded"))return;
      if(e.code==="KeyP")setShow(prev=>!prev);
    }
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[]);
  const parked=plan?.parked;
  if(pass.wash)return <div className="wash-panel">
    <strong role="status">{pass.wash.label}</strong>
    {pass.wash.active && <progress aria-label="Wash progress" value={pass.wash.fraction}/>}
    {pass.take && <TouchButton className="parking-pass" onClick={pass.take}
      aria-label={pass.detail} aria-keyshortcuts="E">
      {pass.detail}<kbd>E</kbd>
    </TouchButton>}
  </div>;
  const g=plan?.g??pass.entry;
  if(!g || pass.take)return pass.detail ? <TouchButton className="parking-pass" onClick={pass.take}
    aria-label={pass.take ? pass.detail:undefined} aria-keyshortcuts={pass.take ? "E":undefined}
    disabled={!pass.take} title={pass.name}>
    {pass.detail}{pass.take && <kbd>E</kbd>}
  </TouchButton>:null;
  return <div className="garage-pass">
    <TouchButton className="parking-pass" aria-expanded={show} aria-keyshortcuts="P"
      title={pass.name} onClick={()=>setShow(!show)}>
      <span>{show ? "Hide bay map":plan ? floorName(g,plan.n)+" / "+(parked ? "Bay "+bayNumber(parked):plan.count+" open"):pass.detail}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5 9 3l6 3 7-2v15l-7 2-6-3-7 2ZM9 3v15m6-12v15"/></svg>
    </TouchButton>
    {show && <section aria-label={pass.name+" parking ticket"} className="deck-plan">
      <Plan key={plan?.n+":"+plan?.walking} g={g} plan={plan} model={model}/>
      {receipt && <div className="deck-bill">
        <span>Ticket {receipt.serial}</span>
        <span>{receipt.elapsed} min</span>
        <strong>{receipt.paid ? "Paid":receipt.amount}</strong>
      </div>}
    </section>}
  </div>;
}
