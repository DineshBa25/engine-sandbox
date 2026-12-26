import type { Camera,Scene } from "three";
import { drawFirstView, type ViewRenderer } from "./firstView";

/** Synchronous consumers (benchmarks, fixtures and standalone scenery) use the
 * same builders and the same order as the browser's incremental first visit. */
export function buildNow<Args extends unknown[], T>(start:(...args:Args)=>Generator<unknown,T>) {
  return (...args:Args):T=>{
    const work=start(...args);
    let step=work.next();
    while(!step.done) step=work.next();
    return step.value;
  };
}

/** Wait on the existing frame loop. Leaving closes this generator, so a
 * late download cannot attach scenery or report errors to another visit. */
export function* waitForCityFiles<T>(request:Promise<T>) {
  let result:{value:T}|{error:unknown}|undefined;
  request.then(value=>{result={value};},error=>{result={error};});
  while(!result)yield "city files";
  if("error" in result)throw result.error;
  return result.value;
}

/** The simulator owns the animation loop and pauses physics until prepare
 * succeeds. A step can name the next area or simply offer a place to yield. */
export function createCityEntry(canvas:HTMLCanvasElement, build:()=>Generator<string|void,void>,
  onBusy?:(busy:boolean)=>void) {
  let phase:"building"|"view"|"presenting"|"input"|"ready"|"failed"="building";
  let drawing:ReturnType<typeof drawFirstView>|undefined;
  let dialog:HTMLDialogElement|undefined;
  let message:HTMLElement|undefined;
  let work:ReturnType<typeof build>|undefined;
  let releaseAfter=0, clickDeadline=0, events:AbortController|undefined;
  const contacts=new Set<number>();
  function watchInput(panel:HTMLDialogElement) {
    events=new AbortController();
    const {signal}=events;
    // Touch can lose :active while the button still owns the pointer.
    panel.addEventListener("pointerdown",e=>{
      if(e.pointerType!=="mouse")contacts.add(e.pointerId);
    },{signal});
    panel.addEventListener("pointercancel",e=>contacts.delete(e.pointerId),{signal});
    panel.addEventListener("lostpointercapture",e=>contacts.delete(e.pointerId),{signal});
    // A compatibility click may arrive in a later task. Let abandoned taps
    // expire even if the browser suppresses their click after a drag.
    panel.addEventListener("pointerup",e=>{
      if(contacts.delete(e.pointerId))clickDeadline=performance.now()+350;
    },{signal});
    panel.addEventListener("click",()=>{clickDeadline=0;},{signal});
    canvas.ownerDocument.defaultView?.addEventListener("blur",()=>contacts.clear(),{signal});
  }
  function clear() {
    if(!message)return;
    events?.abort();
    events=undefined;
    contacts.clear();
    clickDeadline=0;
    message.remove();
    message=undefined;
    dialog?.close();
    dialog=undefined;
    canvas.removeAttribute("aria-busy");
    onBusy?.(false);
  }
  function cancel() {
    const pending=work;
    work=undefined;
    // A finished city stays attached. On return, prepare the new camera
    // from scratch if the player left before seeing the first draw.
    drawing?.return();
    drawing=undefined;
    if(phase==="presenting" || phase==="input")phase="ready";
    clear();
    pending?.return();
  }
  function render(renderer:ViewRenderer,scene:Scene,camera:Camera) {
    if(phase==="view" && message) {
      // The simulator has now posed the scene and camera. Keep that pose
      // through the uploads without advancing physics on every batch.
      drawing=drawFirstView(renderer,scene,camera);
      message.textContent="Preparing materials";
      return;
    }
    renderer.render(scene,camera);
  }
  function prepare(requested:boolean) {
    if(phase==="ready")return true;
    if(phase==="failed")return false;
    if(!requested) {
      if(message)cancel();
      return true;
    }
    try {
      if(!message) {
        const stage=canvas.closest(".sim-stage");
        dialog=stage?.querySelector<HTMLDialogElement>("dialog.city-opening")??undefined;
        message=canvas.ownerDocument.createElement("div");
        message.className="city-loading";
        message.setAttribute("role","status");
        message.textContent="Preparing the city";
        canvas.setAttribute("aria-busy","true");
        onBusy?.(true);
        (dialog??stage)?.append(message);
        if(dialog)watchInput(dialog);
        dialog?.showModal();
        return false;
      }
      if(phase==="presenting") {
        // The browser may deliver a touch queued during the first draw
        // only after the next two frames, even when they are 27 ms apart.
        releaseAfter=0;
        phase="input";
        return false;
      }
      if(phase==="input") {
        // Give input a full display interval after the second callback.
        const now=performance.now();
        if(!releaseAfter)releaseAfter=now+16;
        if(contacts.size || dialog?.matches(":active") || now<Math.max(releaseAfter,clickDeadline))return false;
        clear();
        phase="ready";
        return true;
      }
      if(drawing) {
        const next=drawing.next();
        if(next.done) {
          drawing=undefined;
          message.textContent="Drawing the city";
          phase="presenting";
        } else if(next.value!=="materials" && message.textContent!=="Loading textures") {
          message.textContent="Loading textures";
        }
        return false;
      }
      if(phase==="building") {
        work??=build();
        const deadline=performance.now()+12;
        do {
          const step=work.next();
          if(step.done) {
            work=undefined;
            phase="view";
            break;
          }
          if(step.value) {
            const label="Loading "+step.value.toLowerCase();
            if(message.textContent!==label)message.textContent=label;
            return false;
          }
        } while(performance.now()<deadline);
        if(phase==="building")return false;
      }
      // Allow the first scene update to set the current view.
      return true;
    } catch(error) {
      phase="failed";
      cancel();
      canvas.dispatchEvent(new CustomEvent("engine:city-error",{bubbles:true,detail:error}));
      return false;
    }
  }
  return {prepare,render,dispose:cancel};
}
