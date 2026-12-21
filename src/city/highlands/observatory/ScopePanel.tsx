import type {Eyepiece} from "./eyepiece";
import {targets} from "./plan";
import "./scope.css";

export function ScopePanel({scope,leave}:{scope:Eyepiece;leave:()=>void}){
  const target=targets[scope.index];
  return <section className="meridian" aria-label="Meridian telescope">
    <header aria-live="polite">
      <strong>{target.name}</strong>
      <span>{target.note}</span>
    </header>
    <div>
      {targets.map(({name},i)=><button key={name} type="button" aria-pressed={i===scope.index}
        onClick={()=>scope.choose(i)}>{name}</button>)}
      <button type="button" title="Toggle magnification (V)" aria-pressed={scope.zoom===2} onClick={scope.magnify}>{scope.zoom*60}&times;</button>
      <button type="button" onClick={leave}>Exit<kbd>E</kbd></button>
    </div>
  </section>;
}
