import type { PerspectiveCamera } from "three";

type Outside = "exterior" | "side";
type HangarView = Outside | "jet";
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
 * cancelling a pinch. Use the reset projection, independent of manual zoom. */
export function fitHangar(camera: PerspectiveCamera, view: HangarView,
    width: number, height: number, top: number, bottom: number) {
  let above: number, below: number;
  if (view==="jet") {
    // Fin and nose tire at the 40° reset pose. In tall portraits the jet
    // moves farther away, reducing the perspective on its nose.
    const span = Math.min(height,width/1.59);
    above = span * (.33-.07*Math.min(1,width/height/(1.59*.64)));
    below = span * .24;
  } else {
    const size = frame[view];
    const span = Math.min(height,width*size.height/size.width);
    above = span * (view==="side" ? .24 : .275-.04*Math.min(width/height,1.67));
    below = span * (view==="side" ? .245 : .26);
  }
  fitVertical(camera,width,height,top,bottom,above,below);
}

type Airframe = "jet" | "skyhawk";

export function chaseDistance(aspect:number) {
  return Math.max(18/aspect,12)/(2*Math.tan(27*Math.PI/180))+7;
}

/** Reserve the projected extent of the tail and wingtips during ordinary
 * turns and climbs. The envelope is constant at each size, so controls
 * and attitude changes never drive the zoom during a maneuver. */
export function fitChase(camera:PerspectiveCamera, airframe:Airframe,
    width:number, height:number, top:number, bottom:number) {
  const jet=airframe==="jet";
  const span=Math.min(height,width/(jet ? 1.59:1.5));
  fitVertical(camera,width,height,top,bottom,span*(jet ? .33:.26),span*(jet ? .48:.33));
}

function fitVertical(camera:PerspectiveCamera,width:number,height:number,
    top:number,bottom:number,above:number,below:number) {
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

export function aircraftFraming(camera: PerspectiveCamera, mount: HTMLElement, invalidate: () => void) {
  let changed = true;
  function resize() {
    changed = true;
    invalidate();
  }
  const tools = new ResizeObserver(resize);
  let headingBar: Element | null = null;
  let cameraBar: Element | null = null;
  let flightHud: Element | null = null;
  function update(angle: HangarView) {
    if (!changed) return;
    // The engine view unmounts the heading. Bind after React restores it.
    if (!headingBar?.isConnected || !cameraBar?.isConnected) {
      tools.disconnect();
      headingBar = mount.parentElement?.querySelector(".sim-heading") ?? null;
      cameraBar = mount.parentElement?.querySelector(".sim-camera-row") ?? null;
      if (!headingBar || !cameraBar) return;
      tools.observe(headingBar);
      tools.observe(cameraBar);
    }
    const stage = mount.getBoundingClientRect();
    if (!stage.width || !stage.height) return;
    const heading = headingBar.getBoundingClientRect();
    const cameras = cameraBar.getBoundingClientRect();
    fitHangar(camera, angle, stage.width, stage.height,
      heading.height ? heading.bottom-stage.top : 0,
      cameras.height ? cameras.top-stage.top : stage.height);
    changed = false;
  }
  function chase(airframe:Airframe) {
    if (!changed) return;
    changed=false;
    // Measure once per layout. The HUD already accounts for device cutouts.
    // Keep the large pad space even when the controls disappear on pause.
    const hud=mount.parentElement?.querySelector(".flight-hud");
    const bar=hud?.querySelector(".hud-bar");
    if (!hud || !bar) {
      if (camera.view?.enabled) camera.clearViewOffset();
      return;
    }
    if (flightHud!==hud) {
      tools.disconnect();
      flightHud=hud;
      tools.observe(hud);
      tools.observe(bar);
    }
    const stage=mount.getBoundingClientRect();
    if (!stage.width || !stage.height) return;
    const pad=Math.min(178,Math.max(100,Math.min(stage.width,stage.height)*.27));
    fitChase(camera,airframe,stage.width,stage.height,bar.getBoundingClientRect().bottom-stage.top,
      hud.getBoundingClientRect().bottom-stage.top-pad);
  }
  function reset() {
    tools.disconnect();
    headingBar = cameraBar = flightHud = null;
    if (camera.view?.enabled) camera.clearViewOffset();
    resize();
  }
  return { resize, reset, update, chase, dispose: () => tools.disconnect() };
}
