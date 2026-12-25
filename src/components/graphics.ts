/** Only the live simulator canvas can pause its page. Ignore detached or unrelated contexts. */
let lost:EventTarget|null = null;
export function graphicsPaused() {
  return lost !== null;
}

export function watchGraphics(root:EventTarget, isScene:(target:EventTarget)=>boolean, notify:(paused:boolean)=>void) {
  function interrupted(event:Event) {
    if (!event.target || !isScene(event.target)) return;
    event.preventDefault(); // Allow the browser and Three.js to recreate the context.
    if (lost) return;
    lost = event.target;
    notify(true);
  }
  function restored(event:Event) {
    if (!lost || event.target !== lost) return;
    lost = null;
    notify(false);
  }
  // WebGL context events do not bubble.
  root.addEventListener("webglcontextlost",interrupted,{capture:true});
  root.addEventListener("webglcontextrestored",restored,{capture:true});
  return () => {
    root.removeEventListener("webglcontextlost",interrupted,{capture:true});
    root.removeEventListener("webglcontextrestored",restored,{capture:true});
    lost = null;
  };
}
