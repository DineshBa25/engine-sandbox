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

/** A control may still receive native touch, pointer or range events after interruption. */
export function watchControlInterruptions(cancel:()=>void, target?:Element) {
  const stopWatching=watchOrientation(cancel);
  const visibility=()=>{ if (document.hidden) cancel(); };
  // A modal leaves the window focused. Interrupt controls behind the
  // dialog, while allowing a tap within the dialog to finish.
  const modalFocus=(e:FocusEvent)=>{
    const dialog=e.target instanceof Element && e.target.closest("dialog[open]");
    if (dialog && !dialog.contains(target ?? null)) cancel();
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
