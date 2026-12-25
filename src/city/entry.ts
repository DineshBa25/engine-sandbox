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

/** The simulator owns the animation loop and pauses physics until prepare
 * succeeds. A step can name the next area or simply offer a place to yield. */
export function createCityEntry(canvas:HTMLCanvasElement, build:()=>Generator<string|void,void>) {
  let ready=false, failed=false;
  let dialog:HTMLDialogElement|undefined;
  let message:HTMLElement|undefined;
  let work:ReturnType<typeof build>|undefined;
  let presenting=false, clickDeadline=0, events:AbortController|undefined;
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
  }
  function cancel() {
    const pending=work;
    work=undefined;
    clear();
    pending?.return();
  }
  function prepare(requested:boolean) {
    if(ready) {
      if(message) {
        // The first draw may block for seconds. Chromium can run another
        // animation callback before delivering input queued during the draw.
        if(requested && presenting) {
          presenting=false;
          return false;
        }
        if(requested && (contacts.size || dialog?.matches(":active") || performance.now()<clickDeadline))return false;
        clear();
      }
      return true;
    }
    if(failed)return false;
    if(!requested) {
      cancel();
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
        (dialog??stage)?.append(message);
        if(dialog)watchInput(dialog);
        dialog?.showModal();
        return false;
      }
      work??=build();
      // A single model may need longer. Check after each completed piece,
      // without introducing a frame of latency for every building or tile.
      const deadline=performance.now()+12;
      do {
        const step=work.next();
        if(step.done) {
          work=undefined;
          message.textContent="Drawing the city";
          ready=true;
          presenting=true;
          return true;
        }
        if(step.value) {
          message.textContent="Loading "+step.value.toLowerCase();
          return false;
        }
      } while(performance.now()<deadline);
      return false;
    } catch(error) {
      failed=true;
      cancel();
      canvas.dispatchEvent(new CustomEvent("engine:city-error",{bubbles:true,detail:error}));
      return false;
    }
  }
  return {prepare,dispose:cancel};
}
