import type { StreetSession } from "./walk";

export function WalkPad({street}:{street:StreetSession}) {
  return <div className="walk-pad" aria-label="Walk controls">
    {["w","a","s","d"].map((key,i)=>
      <button key={key} type="button" aria-label={["Forward","Left","Backward","Right"][i]}
        onPointerDown={e=>{
          if (street.walkBlocked) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          street.keys.add(key);
        }}
        onLostPointerCapture={()=>street.keys.delete(key)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg>
      </button>)}
  </div>;
}
