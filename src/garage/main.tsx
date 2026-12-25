/// <reference types="vite/client" />
import { GraphicsGuard } from "../components/GraphicsGuard";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import SimulatorNav from "../components/SimulatorNav";
import { fleetModels } from "../city/fleet/catalog";
import { streetCatalogue } from "../city/fleet/street/designs";
import { display, views, type GalleryModel, type Stats, type View } from "./display";
import { isPanelView } from "../components/powertrain/integra/inspection";
import "./garage.css";

const files=import.meta.glob<string>("../../models/*.glb",
  {query:"?url",import:"default",eager:true});
const catalogue={
  ...fleetModels,
  ...streetCatalogue,
  sierra:{id:"sierra-elevation",name:"GMC Sierra 1500 Elevation"},
  integra:{id:"integra-a-spec",name:"2025 Acura Integra A-Spec"},
  bus:{id:"market-loop-7",name:"Alder Transit Market Loop 7"},
};
const order:GalleryModel[]=["carrera","runner","pickup","mini","miata","mustang","bronco","camry","prius","sienna","sierra","integra","estate","classic","electric","camper","express","bus"];
const finishes=[["Stock",""],["Pearl","#e5e5dc"],["Cobalt","#1f467f"],["Crimson","#c11b28"],["Graphite","#363940"]];
const requested=new URLSearchParams(location.search).get("car");
const initial=Math.max(0,order.findIndex(id=>id===requested));
function Garage() {
  const [index,select]=useState(initial);
  const [view,look]=useState<View>("Overview");
  const [stats,measure]=useState<Stats>();
  const [tone,paint]=useState("");
  const [error,fail]=useState(false);
  const node=useRef<HTMLDivElement>(null);
  const engine=useRef<ReturnType<typeof display>>();
  const kind=order[index];
  const bus=kind==="bus";
  const trafficOnly=kind in streetCatalogue;
  const {name,id}=catalogue[kind];
  const url=files["../../models/"+id+".glb"];
  const [year,make,...trim]=name.split(" ");
  const change=(d:number)=>select(i=>(i+d+order.length)%order.length);
  useEffect(()=>{
    const viewer=display(node.current!);
    engine.current=viewer;
    function key(e:KeyboardEvent) {
      if(e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLSelectElement) return;
      if(e.key==="ArrowLeft") change(-1);
      if(e.key==="ArrowRight") change(1);
    }
    window.addEventListener("keydown",key);
    return ()=>{
      window.removeEventListener("keydown",key);
      viewer.dispose();
    };
  },[]);
  useEffect(()=>{
    let active=true;
    measure(undefined);
    paint("");
    look("Overview");
    fail(false);
    history.replaceState(null,"","?car="+kind);
    engine.current!.show(kind,url).then(data=>{if(active) measure(data);}).catch(()=>{if(active) fail(true);});
    return ()=>{active=false;};
  },[kind,url]);
  return <main className="garage sim-shell">
    <SimulatorNav active="vehicle" city={true}>
      <a className="city" href={trafficOnly ? "./?city":bus ? "./?city&ride=7":"./?city&vehicle="+kind+(tone ? "&paint="+tone.slice(1):"")}>
        {trafficOnly ? "City traffic":bus ? "Ride bus 7":"Test drive"} <span aria-hidden="true">&rarr;</span>
      </a>
    </SimulatorNav>
    <section className="bay">
      <div className="model-title" aria-live="polite">
        <div><small>Traffic garage &nbsp; / &nbsp; {year} {make}</small><h1>{trim.join(" ")}</h1></div>
        <div className="switcher">
          <button onClick={()=>change(-1)} aria-label="Previous vehicle">&larr;</button>
          <label>{String(index+1).padStart(2,"0")} <span>/ {String(order.length).padStart(2,"0")}</span>
            <select aria-label="Traffic model" value={index} onChange={e=>select(Number(e.target.value))}>
              {order.map((m,i)=><option key={m} value={i}>{catalogue[m].name}</option>)}
            </select>
          </label>
          <button onClick={()=>change(1)} aria-label="Next vehicle">&rarr;</button>
        </div>
      </div>
      <div className="workbench">
        <div className="viewer" ref={node} role="img" aria-label={"Interactive 3D "+name}/>
        {!stats && <p role="status">{error ? "Unable to load this model.":"Loading model..."}</p>}
      </div>
      <div className="settings">
        {bus ? <span className="line-badge">Electric / 12 seats</span> :
        <div className="swatches" aria-label="Paint preview" role="group">
          {finishes.map(([label,color])=><button key={label} title={label} aria-label={label+" paint"} aria-pressed={tone===color}
            disabled={!stats} onClick={()=>{paint(color);engine.current!.recolor(color||undefined);}}>
            <span style={{background:color||"linear-gradient(125deg,#f5ede2 46%,#f54b41 47% 55%,#353c48 56%)"}}/>
          </button>)}
        </div>}
        <div className="views" role="group" aria-label="Camera">
          {views.filter(v=>kind==="integra" || !isPanelView(v) || ((bus || kind==="sierra") && v==="Doors")).map(v=><button key={v} disabled={!stats} aria-pressed={v===view}
            onClick={()=>{look(v);engine.current!.frame(v);}}>{v}</button>)}
        </div>
        <a className="download" download={id+".glb"} href={url} title="Download the original model, in stock paint">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4"/>
          </svg>Stock GLB</a>
      </div>
    </section>
    <footer>
      <span>{view==="Cabin" ? "Drag to look around":"Drag to orbit / Pinch or scroll to zoom"}</span>
      <dl>{stats && [["Length",stats.length],["Width",stats.width],["Height",stats.height],["Wheelbase",stats.base]].map(([k,v])=>
        <div key={k}><dt>{k}</dt><dd>{Number(v).toFixed(3)} m</dd></div>)}</dl>
    </footer>
  </main>;
}
createRoot(document.getElementById("root")!).render(<GraphicsGuard><Garage/></GraphicsGuard>);
