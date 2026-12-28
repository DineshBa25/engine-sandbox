import {homeRoute} from "./homeCourse";
import {useState} from "react";
import {TouchButton} from "../../controls/TouchButton";
import {bay,departurePath,e4,gatePath,gateStation,islands,lineupStation} from "../gannet";
import {degrees,feet} from "../flight";
import type {Jet} from "./flight";
import {direction,navigationData} from "./navigation";

function aircraft(x:number,y:number,s:Jet){
  return <path transform={`translate(${x} ${y}) rotate(${s.heading*degrees})`}
    fill="#fff7d3" stroke="#0b1825" strokeWidth={1.6}
    d="M0 -13 Q2 -12 2 -5 L12 2 V5 L2 2 L2 8 L5 10 V12 L0 11 L-5 12 V10 L-2 8 L-2 2 L-12 5 V2 L-2 -5 Q-2 -12 0 -13Z"/>;
}

function passage(s:Jet){
  const k=.00465,x=24-s.z*k,y=93+(s.x-bay.x)*k;
  const west=s.returning;
  const path=west ? homeRoute.map(([x,z])=>[24-z*k,93+(x-bay.x)*k].join(",")).join(" "):"";
  return <>
    <path fill="#32594d" d="M0 19L27 28L52 62L42 94L48 128L15 168H0Z"/>
    {islands.map(([km,v,a,r])=><ellipse key={km} cx={24+km*k*1000} cy={93+v*k}
      rx={a*k} ry={r*k} fill="#457562" stroke="#6e9c85"/>)}
    <path fill="#32594d" d="M383 22L432 27V80L379 86L365 71Z"/>
    {west ? <polyline points={path} fill="none" stroke="#fd96dc" strokeWidth="2.4"/> :
      <path d="M24 111V101Q24 93 32 93H377" fill="none" stroke="#fd96dc" strokeWidth="2.4"/>}
    <path d="M24 114V104M377 93H395M377 100H395" stroke="#c6e8f8" strokeWidth="4"/>
    <text x="13" y={west ? 180:143}>Port Alder</text>
    <text x="419" y="57" textAnchor="end">Gannet Bay</text>
    <text x="209" y="55" textAnchor="middle" fill="#9bc9dc">Alder Sound</text>
    <text x="216" y={west ? 175:165} textAnchor="middle" fill="#fd96dc">{west ? "Westbound":"090°"}  ·  6,000 ft</text>
    {aircraft(x,y,s)}
  </>;
}

function airport(s:Jet){
  const {length,parallel,separation,gate,exit}=bay;
  const k=.084,x=56+(bay.z-s.z)*k,y=32+(s.x-bay.x)*k;
  const route=Array.from({length:201},(_,i)=>{
    const [u,v]=s.returning ? departurePath(gate-e4.u+bay.radius+(lineupStation+e4.u-bay.radius-gate+64)*i/200):
      gatePath(i*gateStation/200);
    return [56+u*k,32+v*k].join(",");
  });
  return <>
    <rect x="42" width="348" y="10" height="179" rx="6" fill="#294f4b"/>
    <g transform={`translate(56 32) scale(${k})`}>
      {[0,separation].map(axis=><g key={axis} transform={`translate(0 ${axis}) scale(1 ${axis ? -1:1})`}>
        <rect x="0" y="-50" width={length} height="100" fill="#b2ccda"/>
        <path d={`M60 ${parallel}H${length-60}`} stroke="#7896a7" strokeWidth={46}/>
        {[60,exit,2900,length-60].map(u=><path key={u} d={`M${u} 50V${parallel}`} stroke="#7896a7" strokeWidth={46}/>)}
      </g>)}
      <rect x="1690" y={parallel} width="840" height="120" fill="#7896a7"/>
      <rect x="1690" y="334" width="840" height="146" fill="#587384"/>
    </g>
    <polyline points={route.join(" ")} fill="none" stroke="#ffc56a" strokeWidth="3"/>
    <text x="5" y="38">09L</text><text x="386" y="38">27R</text>
    <text x="5" y="172">09R</text><text x="386" y="172">27L</text>
    {s.returning && <path d={`M${56+gate*k} ${32+parallel*k}v9`} stroke="#ffc56a" strokeWidth="3"/>}
    <text x={56+(s.returning ? e4.u:exit)*k-10} y="79" textAnchor="end" fill="#ffc56a">{s.returning ? "E4":"E2"}</text>
    <text x={56+gate*k} y="95" textAnchor="middle" fill="#ffc56a">B2</text>
    <text x="216" y="124" textAnchor="middle">Gannet Bay Intl</text>
    {aircraft(x,y,s)}
  </>;
}

export function BayChart({s,close}:{s:Jet;close:()=>void}){
  const [local,setLocal]=useState(s.z<bay.z+440 && s.height<175);
  const nav=navigationData(s);
  const taxi=s.returning ? "B2 → E4 → 27R":"09L → E2 → B2";
  return <section className="bay-chart">
    <div>
      <TouchButton aria-pressed={!local} onClick={()=>setLocal(false)}>Route</TouchButton>
      <TouchButton aria-pressed={local} onClick={()=>setLocal(true)}>Airport</TouchButton>
      <TouchButton aria-label="Close map" onClick={close}>Close</TouchButton>
    </div>
    <svg role="img" aria-label={local ? "Gannet Bay "+taxi:s.returning ? "Gannet Bay to Port Alder":"Port Alder to Gannet Bay"}
      viewBox="0 0 432 198" fill="#e0edf9" fontSize="19" fontWeight="600">
      {local ? airport(s):passage(s)}
      <text x="15" y={local ? 102:23} fill="#bfdcec">↑N</text>
    </svg>
    <p>{local ? taxi:`${s.returning ? "36":"09L"} · ${nav.range.toFixed(1)} NM · BRG ${nav.bearing}°`}
      <span>HDG {direction(s.heading)}°</span></p>
    <p>{Math.round(s.height*feet)} ft · {nav.gs} kt GS<span>{Math.round(s.fuel)} kg fuel</span></p>
  </section>;
}
