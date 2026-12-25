import type { PerspectiveCamera } from "three";

type Outside = "exterior" | "side";
const frame = {
  exterior: {width:9.7, height:5.8, clearance:1.5},
  side: {width:10.8, height:5.9, clearance:1},
};

// Keep the clearance in metres when rotating the phone. Scaling it with the
// viewport would give a different framing from a fresh reset at the same size.
export function hangarDistance(view: Outside, aspect: number) {
  const {width,height,clearance} = frame[view];
  return Math.max(width / aspect,height) / (2*Math.tan(32*Math.PI/360)) + clearance;
}

/** Fit the default model between the tools without moving the orbit or
 * cancelling a pinch. The bounds include the tail light and wheel contact
 * points in the two 32° projections. Portrait fits are limited by the span. */
export function fitHangar(camera: PerspectiveCamera, view: Outside,
    width: number, height: number, top: number, bottom: number) {
  const size = frame[view];
  const span = Math.min(height,width*size.height/size.width);
  const above = span * (view==="side" ? .24 : .275-.04*Math.min(width/height,1.67));
  const below = span * (view==="side" ? .245 : .26);
  const gap = 5;
  const scale = Math.max(.25,Math.min(1,(bottom-top-2*gap)/(above+below)));
  const upper = top + gap + above*scale;
  const lower = bottom - gap - below*scale;
  const shift = Math.max(upper,Math.min(height/2,lower)) - height/2;
  if (scale===1 && !shift) {
    if (camera.view?.enabled) camera.clearViewOffset();
    return;
  }
  camera.setViewOffset(width*scale, height*scale,
    (scale-1)*width/2, (scale-1)*height/2-shift, width, height);
}
