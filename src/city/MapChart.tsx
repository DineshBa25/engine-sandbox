import { useState, type ReactNode } from "react";
import { TouchButton } from "../controls/TouchButton";

type Location = {x:number; z:number};

// Port Alder uses -z for east and x for south. Preserve each overview's
// aspect ratio so zooming never moves the destinations below the chart.
export function chartViewBox(current:Location, highlands:boolean, nearby:boolean, flight=false, orchard=false) {
  if (!nearby) {
    const left=highlands ? -6960 : -1410, width=highlands ? 8640 : 3060;
    // Runway 36 final starts south of the normal city overview. Include the
    // entire symbol without losing the runway or stretching the chart.
    if ((flight || orchard || current.x>756) && onChart(current)) {
      const x=Math.min(left,-current.z-144), y=Math.min(-2850,current.x-144);
      const w=Math.max(left+width,-current.z+144)-x, h=Math.max(orchard ? 1320:900,current.x+144)-y;
      const scale=Math.max(w/width,h/3750);
      return `${x+(w-width*scale)/2} ${y+(h-3750*scale)/2} ${width*scale} ${3750*scale}`;
    }
    return `${left} -2850 ${width} 3750`;
  }
  const width=highlands ? 1440 : 1020;
  const height=highlands ? 625 : 1250;
  return `${-current.z-width/2} ${current.x-height/2} ${width} ${height}`;
}

// Only offer a closer view inside the land and water drawn on the chart.
export function onChart({x,z}:Location) {
  return x>=-4000 && x<=2500 && z>=-2900 && z<=7100;
}

type Props = {current:Location; highlands:boolean; flight?:boolean; orchard?:boolean; place:string; children:ReactNode};

export function MapChart({current,highlands,place,children,flight,orchard}:Props) {
  const [nearby,setNearby]=useState(false);
  const available=onChart(current);
  const close=nearby && available;
  const action=close ? "Show full map" : "Zoom in on my position";
  return <div className="map-window" data-nearby={close}>
    <svg className="city-chart" viewBox={chartViewBox(current,highlands,close,flight,orchard)}
      preserveAspectRatio="xMidYMid meet" role="img"
      aria-label={close ? "Port Alder near my position" : "Port Alder streets, runway, plane and car"}>
      {children}
      {!close && <>
        <text x="-1310" y="-2560" fontSize="148" fill="white">N</text>
        <path d="M-1252 -2810l-51 91h102Z" fill="white"/>
      </>}
    </svg>
    {close && <span className="map-place">{place}</span>}
    {available && <TouchButton className="map-zoom" title={action} aria-label={action}
      onClick={()=>setNearby(!close)}>
      <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none"
        strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="10" cy="10" r="7"/>
        <path d="M15 15l6 6M7 10h6"/>
        {!close && <path d="M10 7v6"/>}
      </svg>
    </TouchButton>}
  </div>;
}
