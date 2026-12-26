/** An optional audio graph must never block scene entry or a control gesture. */
export function audioOutput<T>(build:(context:AudioContext)=>T, unavailable:()=>void, stop?:(graph:T)=>void) {
  let output:{context:AudioContext; graph:T; resuming:boolean}|undefined;

  function close(context:AudioContext|undefined) {
    if (!context || context.state==="closed") return;
    try { void context.close().catch(()=>{}); }
    catch { /* The browser may have already reclaimed the audio device. */ }
  }
  function dispose() {
    const current = output;
    output = undefined;
    if (!current) return;
    try { stop?.(current.graph); }
    catch { /* The device may have stopped the sources itself. */ }
    close(current.context);
  }
  function start() {
    let context:AudioContext|undefined;
    try {
      if (output?.context.state==="closed") dispose();
      if (!output) {
        const Context = window.AudioContext ?? (window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
        if (!Context) {
          unavailable();
          return;
        }
        context = new Context();
        output = {context, graph:build(context), resuming:false};
      }
      const current = output;
      // Mobile Safari can also report an interrupted audio session.
      if (current.context.state!=="running" && !current.resuming) {
        current.resuming=true;
        void current.context.resume().then(()=>{
          current.resuming=false;
        },()=>{
          // A delayed failure must not mute a newer session or update a detached page.
          if (current!==output) return;
          dispose();
          unavailable();
        });
      }
      return current.graph;
    } catch {
      if (output) dispose();
      else close(context);
      unavailable();
    }
  }
  return {start,dispose,get current(){return output?.graph;}};
}
