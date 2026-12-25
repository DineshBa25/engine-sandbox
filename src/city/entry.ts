/** Let the browser paint once before the first synchronous city build. The
 * caller owns the animation loop and stays paused while prepare returns false. */
export function createCityEntry(canvas:HTMLCanvasElement, build:()=>void) {
  let ready=false, failed=false;
  let message:HTMLElement|undefined;
  function clear() {
    if(!message)return;
    message.remove();
    message=undefined;
    canvas.removeAttribute("aria-busy");
  }
  function prepare(requested:boolean) {
    if(ready)return true;
    if(failed)return false;
    if(!requested) {
      clear();
      return true;
    }
    if(!message) {
      message=canvas.ownerDocument.createElement("div");
      message.className="city-loading";
      message.setAttribute("role","status");
      message.textContent="Preparing Port Alder";
      canvas.setAttribute("aria-busy","true");
      canvas.closest(".sim-stage")?.append(message);
      return false;
    }
    try {
      build();
      ready=true;
      return true;
    } catch(error) {
      // Animation callback errors are outside React's render error boundary.
      failed=true;
      canvas.dispatchEvent(new CustomEvent("engine:city-error",{bubbles:true,detail:error}));
      return false;
    } finally {
      clear();
    }
  }
  return {prepare,dispose:clear};
}
