// The map can unmount between sessions. Read through on the first subscription
// so a change in the other simulator isn't missed while in the studio.
export function setting<T extends string>(key:string,options:readonly T[],param?:string) {
  const listeners=new Set<()=>void>();
  function saved(fallback:T) {
    try {
      const value=localStorage.getItem(key);
      return options.find(t=>t===value) ?? options[0];
    } catch { return fallback; }
  }
  // A city link can start one drive under specific conditions without
  // changing either saved preference, including when the map remounts.
  const url=param && typeof location!=="undefined" ? new URLSearchParams(location.search):undefined;
  const name=param && url?.has("city") ? url.get(param)?.toLowerCase():undefined;
  let linked=options.find(value=>value.toLowerCase()===name);
  let current=linked ?? saved(options[0]);
  function select(value:T) {
    if(current===value) return;
    current=value;
    for(const notify of listeners) notify();
  }
  function set(value:T) {
    if(linked && param) {
      linked=undefined;
      try {
        const here=new URL(location.href);
        here.searchParams.delete(param);
        history.replaceState(history.state,"",here);
      } catch { /* Restricted history must not disable the controls. */ }
    }
    select(value);
    try { localStorage.setItem(key,value); }
    catch { /* Keep local controls usable in private browsing. */ }
  }
  function sync(e:StorageEvent) {
    if(!linked && (e.key===key || e.key===null)) select(saved(current));
  }
  function watch(listener:()=>void) {
    if(!listeners.size) {
      window.addEventListener("storage",sync);
      if(!linked)select(saved(current));
    }
    listeners.add(listener);
    return ()=>{
      listeners.delete(listener);
      if(!listeners.size) window.removeEventListener("storage",sync);
    };
  }
  return { get:()=>current,set,watch };
}
