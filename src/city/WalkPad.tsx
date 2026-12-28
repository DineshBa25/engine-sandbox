import { useLayoutEffect, type PointerEvent } from "react";
import type { WalkKeys } from "./walkKeys";

export function WalkPad({street}:{street:{keys:WalkKeys;walkBlocked?:boolean}}) {
  // Removing a captured button can send lostpointercapture to the document.
  useLayoutEffect(()=>()=>street.keys.releasePad(),[street]);
  const release=(e:PointerEvent)=>street.keys.release(e.pointerId);
  return <div className="walk-pad" aria-label="Walk controls">
    {["w","a","s","d"].map((key,i)=>
      <button key={key} type="button" aria-label={["Forward","Left","Backward","Right"][i]}
        onPointerDown={e=>{
          if (street.walkBlocked) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          street.keys.press(e.pointerId,key);
        }}
        onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg>
      </button>)}
  </div>;
}
