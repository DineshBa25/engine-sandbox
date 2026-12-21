// The map can unmount between sessions. Read through on the first subscription
// so a change in the other simulator isn't missed while in the studio.
export function setting<T extends string>(key:string,options:readonly T[]) {
  const listeners=new Set<()=>void>();
  function saved(fallback:T) {
    try {
      const value=localStorage.getItem(key);
      return options.find(t=>t===value) ?? options[0];
    } catch { return fallback; }
  }
  let current=saved(options[0]);
  function select(value:T) {
    if(current===value) return;
    current=value;
    for(const notify of listeners) notify();
  }
  function set(value:T) {
    select(value);
    try { localStorage.setItem(key,value); }
    catch { /* Keep local controls usable in private browsing. */ }
  }
  function sync(e:StorageEvent) {
    if(e.key===key || e.key===null) select(saved(current));
  }
  function watch(listener:()=>void) {
    if(!listeners.size) {
      window.addEventListener("storage",sync);
      select(saved(current));
    }
    listeners.add(listener);
    return ()=>{
      listeners.delete(listener);
      if(!listeners.size) window.removeEventListener("storage",sync);
    };
  }
  return { get:()=>current,set,watch };
}
