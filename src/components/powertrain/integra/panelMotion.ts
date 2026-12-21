import * as T from "three";

// Scrub the same clip in either direction. Changing views part way through
// a movement should reverse it, not jump to the beginning of the clip.
export function panelMotion(root:T.Object3D, clip:T.AnimationClip, onChange?:(time:number)=>void) {
  const mixer=new T.AnimationMixer(root);
  const action=mixer.clipAction(clip).play();
  action.paused=true;
  return (open:boolean,dt:number)=>{
    const goal=open ? clip.duration:0;
    if(action.time===goal) return false;
    action.time=T.MathUtils.clamp(action.time+(open ? dt:-dt),0,clip.duration);
    mixer.update(0);
    onChange?.(action.time);
    return action.time!==goal;
  };
}
