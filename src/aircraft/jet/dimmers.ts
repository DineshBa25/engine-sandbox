// The captain also controls both centre display units. Each screen still
// has ambient compensation at either stop of its manual brightness range.
export const dimmerDefaults={
  main:72,background:39,afds:35,outboard:84,inboard:84,upper:84,lower:84,
  rightMain:72,rightIn:84,rightOut:84,flood:36,pedestal:70
};
export type Levels=typeof dimmerDefaults;
export type Dimmer=keyof Levels;
export type Station="Captain"|"First officer"|"Pedestal";
export const displayKeys=["outboard","inboard","upper","rightIn","rightOut","lower"] as const;
export function displayGain(value:number,night:number){
  // Linear light. A dial at its lower stop leaves a readable image.
  return (.080+1.27*(value/100)**2)*(1-.32*night);
}
export const knobAngle=(level:number)=>2.51-.0502*level;

export const names:Record<Dimmer,string>={
  main:"Captain's panel",background:"Background",afds:"Autopilot flood",
  outboard:"Captain's PFD",inboard:"Captain's map",upper:"Engine display",lower:"Systems display",
  rightMain:"First officer's panel",rightIn:"First officer's map",rightOut:"First officer's PFD",
  flood:"Pedestal flood",pedestal:"Pedestal labels"
};
export const plates={
  Captain:{width:.448,height:.184,rows:[["main","main","background","afds"],["outboard","inboard","upper","lower"]]},
  "First officer":{width:.224,height:.184,rows:[["rightMain","rightMain"],["rightIn","rightOut"]]},
  Pedestal:{width:.188,height:.085,rows:[["flood","pedestal"]]}
} as const;
export const stations=Object.keys(plates) as Station[];
export function stationFor(key:Dimmer){
  return stations.find(s=>plates[s].rows.some(row=>(row as readonly Dimmer[]).includes(key)))!;
}

// The face, ray picking and touch controls use the same cells, including
// the wider MAIN PANEL control and the reversed first officer layout.
export function dialsAt(station:Station){
  const {rows}=plates[station];
  return rows.flatMap((row,i)=>row.flatMap((key,j)=>{
    if(key===row[j-1])return [];
    const span=key===row[j+1] ? 2:1;
    return [{key,span,x:(j+span*.5)/row.length,y:(i+.5)/rows.length}];
  }));
}
export function dialAt(station:Station,u:number,v:number){
  if(u<0 || u>=1 || v<0 || v>=1)return;
  const {rows}=plates[station];
  const row=rows[Math.floor(v*rows.length)];
  return row[Math.floor(u*row.length)];
}
export function plateSize(station:Station,w:number,h:number){
  const {width,height}=plates[station];
  const ratio=width/height;
  const x=Math.max(1,Math.min(w-20,(h-154)*ratio,width*1620));
  return {x,y:x/ratio};
}
