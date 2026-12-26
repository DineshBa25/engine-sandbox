/** Some mobile browsers send both events for a single turn. */
export function watchOrientation(cancel:()=>void) {
  const rotation=window.screen?.orientation;
  rotation?.addEventListener("change",cancel);
  window.addEventListener("orientationchange",cancel);
  return ()=>{
    rotation?.removeEventListener("change",cancel);
    window.removeEventListener("orientationchange",cancel);
  };
}

/** An interrupted drag may still receive native range and pointer events. */
export function watchDragInterruptions(cancel:()=>void) {
  const stopWatching=watchOrientation(cancel);
  const visibility=()=>{ if (document.hidden) cancel(); };
  // A modal leaves the window focused. A native range can keep dragging
  // behind it and resume on the original touch after the dialog closes.
  const modalFocus=(e:FocusEvent)=>{
    if(e.target instanceof Element && e.target.closest("dialog[open]"))cancel();
  };
  document.addEventListener("focusin",modalFocus,true);
  window.addEventListener("blur",cancel);
  window.addEventListener("pagehide",cancel);
  document.addEventListener("visibilitychange",visibility);
  document.addEventListener("webglcontextlost",cancel,true);
  return ()=>{
    window.removeEventListener("blur",cancel);
    window.removeEventListener("pagehide",cancel);
    document.removeEventListener("visibilitychange",visibility);
    document.removeEventListener("webglcontextlost",cancel,true);
    stopWatching();
    document.removeEventListener("focusin",modalFocus,true);
  };
}

/** A tab can lose focus without becoming hidden. Focus, visibility and page
 * restoration events can arrive in either order on the way back. */
export function watchPageFocus(interrupt:()=>void, resume:()=>void) {
  const events=new AbortController();
  const options={signal:events.signal};
  let away=false;
  function leave() {
    if (away) return;
    away=true;
    interrupt();
  }
  function focus() {
    if (!away || document.hidden) return;
    away=false;
    resume();
  }
  function restore() {
    if (document.hasFocus()) focus();
  }
  window.addEventListener("blur",leave,options);
  window.addEventListener("pagehide",leave,options);
  window.addEventListener("focus",focus,options);
  window.addEventListener("pageshow",restore,options);
  document.addEventListener("visibilitychange",()=>document.hidden ? leave() : restore(),options);
  if (document.hidden || document.hasFocus?.()===false) leave();
  return {away:()=>away, dispose:()=>events.abort()};
}
