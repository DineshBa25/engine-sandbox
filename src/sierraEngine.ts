// 2024 Sierra 1500 Elevation. Cylinder 1 is at the front of the left
// bank, and the odd/even pairs share each of the four crank throws.
export const l84={
  cc:5328,bore:96.01,stroke:92,order:[1,8,7,2,6,5,4,3],
  idle:650,redline:6000,cylinders:8,finalDrive:3.23,
  gears:[4.70,2.99,2.15,1.77,1.52,1.28,1,.85,.69,.64],reverse:4.87
} as const;
export function sierraV8(model:string) {
  return model==="sierra" && (typeof location==="undefined" ||
    new URLSearchParams(location.search).get("engine")!=="2.7");
}

// Interpolate between the published torque and power peaks. Intermediate
// points are estimates for the all-cylinder, naturally aspirated engine.
const curve=[[0,242],[650,312],[1400,400],[2300,452],[3200,496],
  [4100,519.3],[4800,505],[5600,451.44],[6000,391]];
export function l84Torque(rpm:number) {
  for(let i=1;i<curve.length;i++) {
    const [x,y]=curve[i-1],[xx,yy]=curve[i];
    if(rpm<=xx)return y+(yy-y)*Math.max(0,rpm-x)/(xx-x);
  }
  return 391;
}
export function bankPhase(cylinder:number) {
  return (4-l84.order.indexOf(cylinder as typeof l84.order[number])+8)%8*Math.PI/2;
}
