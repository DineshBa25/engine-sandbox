import { watchHeldScroll } from "../controls/heldScroll";
import { pavedHalfWidth, stopway, strip } from "../aircraft/flight";
import { wideStand } from "../aircraft/alderStand";
import { TouchButton, TouchLink, useTouchButton } from "../controls/TouchButton";
import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { setTimeOfDay, timeOfDay, times, watchTime } from "./timeOfDay";
import { conditions, setWeather, watchWeather, weather } from "./weather/conditions";
import { forecourt } from "./fuel";
import { toAirfield } from "./aviation/visitorDrive";
import { destinations, district, harbor, orchardParking, paws, pier, river, roads, soundPier, type Pose } from "./plan";
import { lastSeen, positions, type Vehicle } from "./traffic";
import {currentStreet} from "./streetNames";
import "./city.css";
import { Icon, RoadPanelTitle } from "../components/SimulatorUI";
import { AircraftPicker } from "../components/AircraftPicker";
import { selectedModel, vehicles } from "../components/powertrain/vehicles";
import type { StreetSession } from "./walk";
import { pitch } from "./ballpark/shootout";
import { crown } from "./crown/visit";
import { directions, harborDrive, metric, scenicStops } from "./navigation";
import { line, passage, timetable, stops, railStops, nextBoarding } from "./rail/line";
import { club } from "./harbor/course";
import { passage as crossing, ports, quay } from "./ferry/line";
import { shopParking, returnParking } from "./books/plan";
import { board } from "./roadside/dispatch";
import { callsigns, radar } from "./aviation/pattern";
import { busParking, liveLoop, loop, stops as busStops } from "./bus/line";
import { cycleParking } from "./cycling/dispatch";
import { parkingAt, trail } from "./architecture/trail";
import { stops as deliveries } from "./cycling/orders";
import { course, edge, stops as ridge, summit, trailStart } from "./highlands/route";
import { sections, type Section } from "./directory";
import { MapChart } from "./MapChart";
import {visitorBay} from "./aviation/farmGround";
import {toOrchard} from "./orchardRoute";
import { DestinationList } from "./DestinationList";

const ridgeMarkers = ridge.slice(1).map((d,i)=><g key={d.name}>
  <circle cx={-d.z} cy={d.x} r="62" fill="#f6d299"/>
  <text x={-d.z} y={d.x+(i===1 ? 340:-260)} fontSize="137" fill="#f6d299" textAnchor="middle">{d.name}</text>
</g>);

const chart = (
  <g>
    <rect x="-7100" y="-4000" width="10000" height="6500" fill="#203634" />
    {[course(1260,trailStart),course(trailStart,summit)].map((path,i)=>
      <polyline key={i} points={path.map(p=>-p.z+","+p.x).join(" ")} stroke={i ? "#daae71":"#94afb2"}
        strokeWidth="31" strokeDasharray={i ? "45 23":undefined} fill="none" />)}
    <path d={`M${-harbor} -4000H3000V3000H${-harbor}Z M${-river.end} ${river.north}H1500V${river.south}H${-river.end}Z`} fill="#286890" />
    <rect x={-harbor} y={pier.x-pier.width/2} width={pier.length} height={pier.width} fill="#c7a77a"/>
    <rect x={-pitch.z-32} y={pitch.x-58} width="64" height="116" fill="#69b97a" stroke="#ecffe1" strokeWidth="6" />
    <circle cx={-crown.z} cy={crown.x} r="32" fill="#c33c2a" stroke="#fff4da" strokeWidth="9"/>
    <rect x="224" y={paws.x-62} width="92" height="124" fill="#84b655"/>
    <g stroke="#738588" strokeWidth="15">
      {roads.map(({x,z,length,alongX},i) => <path key={i}
        d={alongX ? `M${-z} ${x-length/2}v${length}` : `M${-z-length/2} ${x}h${length}`} />)}
    </g>
    <polyline points={toOrchard.map(p=>-p.z+","+p.x).join(" ")} stroke="#c6a16a" strokeWidth="18" fill="none" />
    <polyline points={toAirfield.map(p=>-p.z+","+p.x).join(" ")} stroke="#738588" strokeWidth="15" fill="none" />
    <circle cx={-visitorBay.z} cy={visitorBay.x} r="42" fill="#ecbf75" />
    <path stroke="#899498" strokeWidth={wideStand.lane*2} d={`M0 ${wideStand.x}H${wideStand.apron}`} />
    <rect fill="#899498" x={wideStand.apron} y={wideStand.x-wideStand.halfWidth}
      width={wideStand.end-wideStand.apron} height={wideStand.halfWidth*2} />
    <path stroke="#555f67" strokeWidth={2*strip.halfWidth} d={`M0 ${stopway.north}V${stopway.south}`} />
    <path stroke="#ffce56" strokeWidth="10" fill="none"
      d={`M-24 ${stopway.north+8}l24 24 24 -24 M-24 ${stopway.south-10}l24 -24 24 24`} />
    <path stroke="#737d80" strokeWidth={2*pavedHalfWidth} d={`M0 ${strip.start}V${strip.end}`} />
    <path stroke="#afb7b9" strokeWidth={2*strip.halfWidth} d={`M0 ${strip.start}V${strip.end}`} />
    <path stroke="#1c2a34" strokeWidth="12" strokeDasharray="36 24" d={`M0 ${strip.start}V${strip.end}`} />
    <polygon points={loop.map(l=>-l.from.z+","+l.from.x).join(" ")}
      fill="none" stroke="#ffc54b" strokeWidth="17" strokeLinejoin="round"/>
    {busStops.map(s=><circle key={s.name} cx={-s.z} cy={s.x} r="28" fill="#ffc54b"/>)}
    <path stroke="#3ce9ce" strokeWidth="32" d={`M${-line.z} ${stops[0].x}V${stops[1].x}`}/>
    {stops.map(s=><circle key={s.x} cx={-line.z} cy={s.x} r="38" fill="#3ce9ce"/>)}
    <path transform={`translate(${-club.z} ${club.x})`} fill="#f8cd71" d="M-63 -29L73 -29 50 10H-40Z"/>
    <rect x={-harbor} y={soundPier.x-pier.width/2} width={pier.length} height={pier.width} fill="#fd987e"/>
    <path d={`M${-quay} ${ports[0].x} q45 48 36 170 v308 q9 122 -36 170`} stroke="#dbfaff" strokeWidth="17" strokeDasharray="27 12" fill="none"/>
  </g>
);

function Marker({ vehicle, pose }: { vehicle: Vehicle; pose?:Pose }) {
  const p = pose ?? positions[vehicle];
  return <g transform={`translate(${-p.z} ${p.x}) rotate(${p.heading*180/Math.PI})`}>
    <g className="map-symbol">
      <circle r="123" fill="#131b21" strokeWidth="12" stroke={vehicle === "plane" ? "#75deff" : "#ff6756"}/>
      <path fill={vehicle === "plane" ? "#75deff" : "#ff6756"}
        d={vehicle === "plane" ? "M-12 -72Q0 -106 12 -72L16 -26 91 12V31L16 11 12 58 40 77V92L0 80 -40 92V77L-12 58 -16 11 -91 31V12L-16 -26Z" : "M0 -94L74 70 0 41 -74 70Z"} />
    </g>
  </g>;
}

type Props = {
  vehicle: Vehicle;
  travel: (p: typeof destinations[number]) => void;
  street?:StreetSession;
  onFlightPause?:(paused:boolean)=>void;
  approach?:()=>void;
  jet?:Pose;
};
export const CityMap = memo(function CityMap({ vehicle, travel, street, onFlightPause, approach, jet }: Props) {
  const [open, setOpen] = useState(!!jet);
  const light = useSyncExternalStore(watchTime,timeOfDay);
  const forecast = useSyncExternalStore(watchWeather,weather);
  const [routing, setRouting] = useState(false);
  const [section,setSection]=useState<Section>("All");
  const panel=useRef<HTMLElement>(null);
  const guide=!street?.pose ? street?.guidance?.state:undefined;
  const [, tick] = useState(0);
  const toggle = useTouchButton();
  useLayoutEffect(()=>{
    if (open && panel.current) return watchHeldScroll(panel.current);
  },[open]);
  useEffect(() => {
    const timer = window.setInterval(() => tick(t => t+1),open || guide ? 150 : 600);
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown",close);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown",close);
    };
  },[open,guide]);
  const driving = vehicle === "truck";
  const inCar = driving && !street?.pose;
  useLayoutEffect(()=>{
    if (!open) return;
    // The panel stays mounted as the Map button. A browser may restore its
    // previous scroll offset when it becomes scrollable again. Keep the
    // selected category, but start each visit at the chart and first stop.
    panel.current?.scrollTo(0,0);
    if (street) {
      // Opening and closing between animation frames must also cancel a walk
      // or look gesture. Keep road braking independent of on-foot travel.
      const resumeWalking = street.holdWalking("map");
      const release = inCar ? street.drivePad.hold("map") : undefined;
      return () => {
        release?.();
        resumeWalking();
      };
    }
    if (onFlightPause) {
      onFlightPause(true);
      return ()=>onFlightPause(false);
    }
  },[open,inCar,street,onFlightPause]);
  const carName = vehicles[selectedModel()].label;
  const current = jet ?? street?.pose ?? positions[vehicle];
  const streetLabel=inCar && !street?.sailing ? currentStreet(current.x,current.z,current.heading):undefined;
  const place=streetLabel??district(current.x,current.z);
  const highlands = open && (current.z>edge || guide?.points.some(p=>p.z>edge));
  const ferry=crossing(timetable.seconds);
  const trip=street?.trip;
  const job=street?.cycle?.job;
  const drop=job && !job.done ? deliveries[job.index]:undefined;
  const call=board.current;
  const nextWall=trail.find(t=>!street?.album.photos.has(t.index));
  const stop=parkingAt(nextWall?.index??0);
  const other = driving ? "plane" : "truck";
  const range = Math.hypot(current.x-positions[other].x, current.z-positions[other].z);
  const live = Date.now()-lastSeen[other]<2200;
  function dismiss() {
    // Keep keyboard focus on the map toggle when its destination disappears.
    if (driving && panel.current?.contains(document.activeElement)) toggle.current?.focus({preventScroll:true});
    setOpen(false);
  }
  function choose(d:typeof destinations[number]) {
    if(street && routing && !street.pose) {
      street.guidance=directions(d.name,d===call || d===stop ? d:undefined);
    } else travel(d);
    dismiss();
  }
  return (
    <aside className={`city-map ${open ? "expanded" : ""}`} aria-label="Port Alder" ref={panel}
      data-category={driving && open ? section:undefined}>
      <div className="city-head">
        {open && driving && <RoadPanelTitle braking={inCar}>Port Alder</RoadPanelTitle>}
        <button className={open && driving ? "city-toggle road-panel-close":"city-toggle"} ref={toggle}
          aria-expanded={open} type="button" aria-label={open ? "Close city map" : "Open city map"}
          onClick={() => setOpen(!open)}>
          {open ? <Icon name="close"/> : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
            <path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>
          </svg>}
          {open && !driving && <span>Port Alder
            {onFlightPause && <small className="map-hold">Flight paused</small>}
          </span>}
          {!open && <><span>Map</span><em>{street?.sailing ? "Alder Bay":Math.hypot(current.x-club.x,current.z-club.z)<22 ?
            "River Walk":place}</em></>}
        </button>
        {open && inCar && <div className="trip-kind" role="group" aria-label="Travel mode">
          <TouchButton aria-pressed={!routing} onClick={()=>setRouting(false)}>Fast travel</TouchButton>
          <TouchButton aria-pressed={routing} onClick={()=>setRouting(true)}>Directions</TouchButton>
        </div>}
        {open && driving && <div className="city-filter" role="group" aria-label="Destination category">
          {sections.map(s=><TouchButton key={s} aria-pressed={section===s} onClick={()=>{
            setSection(s);
            panel.current?.scrollTo(0,0);
          }}>{s}</TouchButton>)}
        </div>}
      </div>
      {!open && street && guide && <div className="route-cue">
        <div><strong>{guide.instruction}{guide.next>0 && " "+metric(guide.next)}</strong>
          {guide.street && <span className="route-street">{guide.street}</span>}
          <span className="route-leg">
            <span>{guide.stage && guide.stage+"/"+scenicStops.length+" · "}{guide.destination}</span>
            {guide.metres>0 && <span> · {metric(guide.metres)}</span>}
          </span>
        </div>
        <TouchButton aria-label="End directions" onClick={()=>{
          street.guidance=undefined;
          setRouting(false);
          tick(t=>t+1);
        }}>&times;</TouchButton>
      </div>}
      {open && <>
        {approach && <TouchButton className="runway-final" aria-label="Practice landing on runway 36"
          onClick={()=>{approach();setOpen(false);}}>
          <strong>Runway 36 final</strong><small>{jet ? "Guided · 137 kt" : "Manual · 65 kt"}</small>
        </TouchButton>}
        {inCar && street && routing && (section==="City" || section==="All") &&
          <TouchButton className="club-stop harbor-drive" title={scenicStops.join(" → ")} onClick={()=>{
            street.guidance=harborDrive();
            dismiss();
          }}>
            <span>Harbor drive</span><small>Pine Hills → Ridge Hwy</small>
          </TouchButton>}
        <div className="city-overview">
        <MapChart key={section} current={current} flight={!driving} orchard={guide?.destination===visitorBay.name} highlands={!!highlands} place={place}>
          {chart}
          {highlands && ridgeMarkers}
          {drop && job && <>
            <polyline points={[current,...job.route.slice(1).map(l=>l.from),drop].map(p=>-p.z+","+p.x).join(" ")}
              stroke="#90ffd3" strokeWidth="28" fill="none" strokeLinejoin="round"/>
            <rect x={-drop.z-39} y={drop.x-39} width="78" height="78" rx="14"
              fill="#ffbd57" stroke="#231d12" strokeWidth="9"/>
          </>}
          {guide && <polyline points={guide.points.map(p=>-p.z+","+p.x).join(" ")}
            fill="none" stroke="#51e7e0" strokeWidth="36" strokeLinejoin="round"/>}
          <g className="map-districts">
            <text x="-1120" y="-890" letterSpacing="38" fontSize="99" fill="#d5f7eb">PINE HILLS</text>
            <text x="330" y="-1630" letterSpacing="34" fontSize="98" fill="#e8f4ff">DOWNTOWN</text>
            <text x="488" y="-140" letterSpacing="32" fontSize="95" fill="#fff3cf">MARKET</text>
            <text x="1555" y="-2240" fontSize="90" fill="#9edaee" transform="rotate(90 1555 -2240)">ALDER BAY</text>
          </g>
          {destinations.map((d,i) => <g key={d.name} transform={`translate(${-d.z} ${d.x})`}>
            <g className="map-pin">
              <circle r="64" fill="#f6d299" />
              <text className="map-index" y="35" fontSize="108" textAnchor="middle" fontWeight="bold" fill="#182125">{i+1}</text>
            </g>
          </g>)}
          <Marker vehicle={other} />
          <rect x={-ferry.z-35} y={ferry.x-69} width="70" height="138" rx="26" fill="#fff7d8" stroke="#133246" strokeWidth="11">
            <title>F1 / {ferry.from.name} to {ferry.to.name}</title>
          </rect>
          {liveLoop.buses.map(b=><rect key={b.id} transform={`translate(${-b.z} ${b.x}) rotate(${b.heading*180/Math.PI})`}
            x="-25" y="-44" width="50" height="88" rx="12" fill="#ffd467" stroke="#282a37" strokeWidth="10">
            <title>7 / Market Loop</title>
          </rect>)}
          {radar.tracks.map(t=><path key={t.id} transform={`translate(${-t.z} ${t.x}) rotate(${t.heading*180/Math.PI})`}
            fill={t.missed ? "#ff9e5b":"#9ee8fe"} stroke="#163346" strokeWidth="8"
            d="M-9 -35Q0 -58 9 -35L11 -15L48 3V16L8 9L5 29L19 37V44H-19V37L-5 29L-8 9L-48 16V3L-11 -15Z">
            <title>{callsigns[t.id].tail} / {t.phase}</title>
          </path>)}
          {call && <g transform={`translate(${-call.z} ${call.x})`}>
            <path d="M0 -68L69 55H-69Z" fill="#ff924a" stroke="#201813" strokeWidth="12"/>
            <path d="M0 -26v42m0 9v13" stroke="#261b16" strokeWidth="16"/>
          </g>}
          <rect x={-line.z-36} y={passage(timetable.seconds).x-69} width="72" height="138" rx="27"
            stroke="#125751" strokeWidth="18" fill="#d8fffa"/>
          {trip && <>
            <polyline points={[trip.from,...trip.path.slice(1).map(l=>l.from),trip.to]
              .map(p=>-p.z+","+p.x).join(" ")} fill="none" stroke="#ffd15b" strokeWidth="30" strokeLinejoin="round"/>
            <circle cx={-trip.to.z} cy={trip.to.x} r="48" fill="#111e26" stroke="#ffd15b" strokeWidth="20"/>
          </>}
          {/* Keep the player visible where the train or bus route crosses the road. */}
          <Marker vehicle={vehicle} pose={jet} />
          {street?.pose && <circle cx={-current.z} cy={current.x} r="43" fill={trip?"#ffd15b":"#98f6b4"}
            stroke="#0f1924" strokeWidth="14"/>}
        </MapChart>
        <div className="city-key"><span>{carName}</span><span>{jet ? "738" : "Plane"}</span>
          <small>{live ? "Live" : "Last position"} · {range < 1000 ? Math.round(range)+" m" : (range/1000).toFixed(1)+" km"}</small>
        </div>
        <div className="trip-kind city-time" role="group" aria-label="Time of day">
          {times.map((time,i)=><TouchButton key={time} aria-pressed={time===light}
            onClick={()=>setTimeOfDay(time)}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d={[
                "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
                "M6 15a6 6 0 0 1 12 0M2 15h20M5 19h14M12 4v2M4 7l2 2m12 0 2-2",
                "M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11ZM17 4v5m-2.5-2.5h5",
              ][i]}/>
            </svg><span>{time}</span>
          </TouchButton>)}
        </div>
        <div className="trip-kind city-time city-weather" role="group" aria-label="Weather">
          {conditions.map((name,i)=><TouchButton key={name} aria-pressed={name===forecast}
            onClick={()=>setWeather(name)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={[
                "M3 8h12a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 1-2.5 2.5M4 16h6a2 2 0 1 1-2 2",
                "M5 14a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 1 1 2 7H5Zm3 3-1 3m6-3-1.5 4m6.5-4-1 3",
                "M4 6h9m3 0h4M2 10h6m3 0h11M4 14h11m3 0h2M2 18h7m3 0h10",
              ][i]}/>
            </svg><span>{name}</span>
          </TouchButton>)}
        </div>
        </div>
        <div className="city-travel">
          {driving ? <DestinationList section={section} position={current} choose={choose} target={guide?.destination}/>:<>
            <div className="line-title">Alder Heights <small>Ridge Highway</small></div>
            {ridge.map(d=><TouchButton key={d.name} className="club-stop" onClick={()=>choose(d)}>
              <span>{d.name}</span><small>Fly over</small>
            </TouchButton>)}
          </>}
          {(!driving || section==="All" || section==="City") && <>
          <div className="line-title">Port Alder <small>City centre</small></div>
          {driving && <TouchButton className="club-stop" onClick={()=>choose(visitorBay)}
            title="Follow the gravel road to the visitor bay at the garden gate">
            <span>{visitorBay.name}</span><small>Gravel drive · Visitor parking</small>
          </TouchButton>}
          {driving && <TouchButton className="club-stop" onClick={()=>choose(orchardParking)}
            title="Park on Marina Way and follow the green sign across Southport Road">
            <span>{orchardParking.name}</span><small>Orchard Walk · Farmhouse</small>
          </TouchButton>}
          {street && !street.bus && (!routing || street.pose) && <TouchButton className="club-stop"
            title="Park at Market Station and board the nearest live bus"
            onClick={()=>{
              travel(busParking);
              street.boardLoop=true;
              dismiss();
            }}>
            <span>Ride bus 7</span><small>Market Loop / 5 stops</small>
          </TouchButton>}
          {street && !street.sailing && (!routing || street.pose) && <TouchButton className="club-stop"
            onClick={()=>{
              travel(destinations[1]);
              street.joinFerry=true;
              dismiss();
            }}>
            <span>Ride bay ferry</span><small>F1 / {ferry.to.name}</small>
          </TouchButton>}
          {street && !street.cycle && (!routing || street.pose) && <TouchButton className="club-stop"
            onClick={()=>{
              travel(cycleParking);
              street.joinRide=true;
              dismiss();
            }}>
            <span>Cycle the city</span><small>Courier / Pick turns</small>
          </TouchButton>}
          {street && <TouchButton className="club-stop" onClick={()=>{
            choose(stop);
            if(!street.guidance) street.album.start=true;
          }}>
            <span>{stop.name}</span><small>Photo walk / {street.album.photos.size} of {trail.length}</small>
          </TouchButton>}
          {street && street.album.photos.size>0 && <TouchButton className="club-stop"
            onClick={()=>{street.album.reviewing=street.album.last;dismiss();}}>
            <span>Photo album</span><small>Review / Save JPG</small>
          </TouchButton>}
          {destinations.map((d,i) =>
            <TouchButton key={d.name} title={driving ? routing && !street?.pose ? "Get directions":"Travel here" : i===5 ? "Start on runway" : "Fly over"}
              onClick={()=>choose(d)}><b>{i+1}</b> {d.name}</TouchButton>)}
          <TouchButton className="club-stop" onClick={()=>choose(forecourt)}>
            <span>{forecourt.name}</span><small>Library St / Fill up</small>
          </TouchButton>
          <TouchButton className="club-stop" onClick={()=>choose(soundPier)}>
            <span>{soundPier.name}</span><small>{driving ? "Live music / fireworks":"Fly over the stage"}</small>
          </TouchButton>
          <div className="line-title">Book exchange <small>{street?.loan.borrowed ? "Return to Tess":"Bus 7"}</small></div>
          {[shopParking,returnParking].map((d,i)=><TouchButton key={d.name} className="rail-stop"
            onClick={()=>choose(d)}><span>{d.name}</span><small>{i ? "Little Library":"Borrow a story"}</small></TouchButton>)}
          {call && <TouchButton className="road-call" onClick={()=>choose(call)}
              title={call.issue+(driving ? " / Get out and talk to the driver":" / Fly over the scene")}>
            <span>{call.name}</span><small>{call.street} / {call.status}</small>
          </TouchButton>}
          <div className="line-title">River Line <small>{driving ? "Walk to board" : "Fly over"}</small></div>
          {railStops.map((d,i)=>{
            const eta=Math.ceil(nextBoarding(stops[i],timetable.seconds)-timetable.seconds);
            return <TouchButton key={d.name} className="rail-stop" onClick={()=>choose(d)}
              title={d.name}><span>{stops[i].name}</span><small>{eta ? "Boards in "+eta+" s":"Boarding"}</small></TouchButton>;
          })}
          <TouchButton className="club-stop" onClick={()=>choose(club)}>
            <span>{club.name}</span><small>{driving ? "Watch crews":"Fly over"}</small>
          </TouchButton>
          </>}
        </div>
        {driving ? <AircraftPicker active="vehicle" city status={inCar ? "Brakes on" : undefined}>
          {show=><>
            <TouchButton className="city-switch" aria-haspopup="dialog" onClick={e=>show("here",e.currentTarget)}>
              Choose aircraft <span aria-hidden="true">&rarr;</span>
            </TouchButton>
            <TouchButton className="city-pair" aria-haspopup="dialog" onClick={e=>show("newTab",e.currentTarget)}>
              Open aircraft in a second tab
            </TouchButton>
          </>}
        </AircraftPicker> : <>
          <TouchLink className="city-switch" href="./?city">Drive the {carName} <span aria-hidden="true">&rarr;</span></TouchLink>
          <TouchLink className="city-pair" href="./?city" target="_blank" rel="noopener">Open {carName} in a second tab</TouchLink>
        </>}
        <TouchLink className="city-pair" href="./fleet.html">Inspect traffic models</TouchLink>
      </>}
    </aside>
  );
});
