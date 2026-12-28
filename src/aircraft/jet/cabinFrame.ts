// Both angles are measured from the same eye. Solve for the field that
// keeps the subject between the HUD above and the controls below it.
export function cabinFrame(h:number,above:number,below:number,top:number,bottom:number,minHalf:number){
  const a=1-2*above/h,b=1-2*below/h;
  let lo=.25,hi=1.25;
  for(let i=0;i<10;i++){
    const t=(lo+hi)/2;
    if(Math.atan(a*t)+Math.atan(b*t)<top-bottom)lo=t;
    else hi=t;
  }
  const half=Math.min(1.25,Math.max(hi,minHalf));
  const pitch=(top-Math.atan(a*half)+bottom+Math.atan(b*half))/2;
  return {pitch,fov:2*Math.atan(half)*180/Math.PI};
}
