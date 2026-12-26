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
