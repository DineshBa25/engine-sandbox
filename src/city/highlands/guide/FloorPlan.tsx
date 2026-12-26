import {byFloor,locateWalk,walks,type Waypoint} from "./places";
import {guidance,sameLevel} from "./route";
import type {Pose} from "../../plan";

const frames=[
  [-13,-17,60,34],[-29,-29,100,76],[-9,-15,46,30],[-9,-14,43,28],
  [-44,-55,96,63],[-11,-23.5,43,28],
];
const pinX=(x:number,floor:number)=>floor===1 && x>39 ? 39+(x-39)*.319:x;
// These stops are less than one marker diameter apart. Shift their
// numbers in SVG units, keeping the true route endpoint inside each pin.
const houseOffsets:Record<string,string>={
  "Master suite":"translate(-6 0)",
  "Watch collection":"translate(6 0)",
  "Whirlpool":"translate(0 -6)",
  "Supper terrace":"translate(5 3)",
};
function Steps({x,z,length}:{x:number;z:number;length:number}){
  return <g transform={`translate(${x} ${z})`}>
    <rect width={length} height={2.2} y={-1.1}/>
    {Array.from({length:11},(_,i)=><path key={i} d={`M ${length*(i+1)/12} -1.1v2.2`}/>)}
  </g>;
}
function Blueprint({floor}:{floor:number}){
  switch(floor){
    case 0:return <>
      <path d="M0 -14H24V14H0Z M24 -14H44V14H24"/>
      <path className="ink-water" d="M34.7 -13.6H43V13.6H34.7Z"/>
      <circle className="ink-water" cx={28} cy={9.18} r={1.96}/>
      <path d="M0 -5H10 M14 -5H24 M0 5H10 M14 5H24 M12 -14V-9 M12 9V14 M-3 -2H0 M-3 2H0 M30 11H26V14 M19 -9H24"/>
      <Steps x={2} z={-3.13} length={8.4}/>
      <path d="M0 1.3H1.6V4.8H0Z"/>
    </>;
    case 1:return <>
      <path className="ink-water" d="M54 -29H71V29H57Q50 19 53 9T54 -29Z"/>
      <path fill="none" d="M-17 0H-24.39V35H-13"/>
      <circle cx={-13} cy={39} r={5.34}/>
      <path d="M0 -14H44V14H0ZM-15 -24H-4V-6H-15ZM-17 -2H0V2H-17 M-1 -25H14V-20H-1Z"/>
      <path className="ink-water" d="M35 -13H43V13H35Z"/>
      <ellipse className="ink-water" cx={26} cy={22.2} rx={4.32} ry={2.62}/>
      <path d="M-12 -19H60V-23H63V-19H66V-16H63V-12H60V-16H-12Z M19.7 21H32V23.2H19.7Z"/>
      <path d="M61 -12V3H59V17H64V3H63V-12Z"/>
      <Steps x={42} z={-17.78} length={14.7}/>
    </>;
    case 2:return <>
      <path d="M0 -4H-4.21V4H0"/>
      <path d="M0 -13H22V13H0Z M22 -13H29V13H22 M0 -4H10 M14 -4H22 M0 4H10 M15 4H22 M5 6H9V11H5Z M3 -8H9V-11H3Z"/>
      <Steps x={2} z={-3.13} length={8.4}/>
      <Steps x={14.56} z={8.7} length={6.65}/>
    </>;
    case 3:return <>
      <path d="M1 -12H24V12H1Z M3 -10H11V-3H3Z M5 7Q8 12 11 7L10 6.6Q8 10 6 6.6Z"/>
      <circle cx={8.26} cy={4.15} r={1.36}/>
      <path className="ink-water" d="M14 -9H21V-3H14Z"/>
      <Steps x={14.56} z={8.7} length={6.65}/>
    </>;
    case 4:return <>
      <path d="M-34 -53H26V-29H38.8V-17.84H26V-13.08H37V-2.2H26V4H-34Z"/>
      <rect className="ink-water" x={31.05} y={-25.27} width={2.24} height={3.74} rx={.55}/>
      <path fill="none" d="M26 -15V-10M26 -5V0 M-33 -38H7V-52 M-33 -31H7V-37H-33"/>
      {[-22,-9,4].map(x=><circle key={x} cx={x} cy={-18} r={3.64}/>)}
      {Array.from({length:9},(_,i)=><path key={i} d={`M${i*4-31} -5v7`}/>)}
    </>;
    default:return <>
      <path d="M-2.48 -21.5H23.52V2.5H-2.48Z M3 -21.5V-16 M3 -13.7V-5.3 M3 -2.8V2.5 M18 -21.5V-16 M18 -13.7V-5.3 M18 -2.8V2.5"/>
      <rect className="ink-water" x={7.61} y={-17.89} width={5.82} height={14.34} rx={.75}/>
      {[4.7,15].flatMap(x=>[-17,-12,-7].map(z=><rect key={[x,z].join()} x={x} y={z} width={1.4} height={2.8} rx={.25}/>))}
    </>;
  }
}

type Props={floor:number;pose:Pose;preview:Waypoint;choose:(target:Waypoint)=>void;focus:(target:Waypoint)=>void};
export function FloorPlan({floor,pose,preview,choose,focus}:Props){
  const here=locateWalk(pose),frame=frames[floor],unit=frame[2]/380;
  const pts=(path:Waypoint[])=>path.map(p=>[pinX(p.x,floor),p.z].join(",")).join(" ");
  const show=(point:Waypoint)=>floor===1 ? sameLevel(point.floor,1):point.floor===floor;
  const visible=show(here);
  const route=guidance(pose,preview).path.filter(show);
  return <svg className="estate-plan" viewBox={frame.join(" ")} aria-label="Floor plan">
    <g strokeWidth={1.3*unit} stroke="#81aca0" fill="#254646"><Blueprint floor={floor}/></g>
    <g fill="none" strokeWidth={1.2*unit} stroke="#88b5a596" strokeDasharray={3*unit}>
      {walks.map((path,i)=><polyline key={i} points={pts(path.filter(show))}/>)}
    </g>
    <polyline points={pts(route)} fill="none" stroke="#ffcf81" strokeWidth={2.3*unit}/>
    {byFloor[floor].map((p,i)=><g key={p.name} onClick={()=>choose(p)} onPointerEnter={()=>focus(p)}
      transform={`translate(${pinX(p.x,floor)} ${p.z}) scale(${unit}) ${floor===0 && p.name ? houseOffsets[p.name]??"":""}`} style={{cursor:"pointer"}}>
      <title>{p.name}</title>
      <circle r="11" stroke="#162f32" strokeWidth="2" fill={preview===p ? "#ffc174":"#f5edda"}/>
      <text textAnchor="middle" y="3.8" stroke="none" fill="#132f31" fontSize="11" fontWeight="700">{i+1}</text>
    </g>)}
    {visible && <g pointerEvents="none" transform={`translate(${pinX(here.x,floor)} ${here.z}) scale(${unit}) rotate(${pose.heading*180/Math.PI})`}>
      <circle r="12" fill="#50ffd944" stroke="none"/>
      <path d="M-10 0L7 7L4 0L7 -7Z" stroke="#0a2924" fill="#57ffde" strokeWidth="1.5"/>
    </g>}
  </svg>;
}
