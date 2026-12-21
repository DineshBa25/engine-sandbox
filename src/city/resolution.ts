// Cap supersampling in the live city at a full-HD frame. Keep the canvas
// at least CSS resolution and leave the inspection studios at up to 2x.
export function scenePixelRatio(width:number,height:number,dpr:number,inCity:boolean) {
  const native=Math.min(dpr,2);
  return inCity ? Math.min(native,Math.max(1,Math.sqrt(1920*1080/(width*height)))) : native;
}
