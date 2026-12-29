import {TouchButton} from "../controls/TouchButton";

export function GoAroundButton({disabled,title,engage}:{
  disabled:boolean;title:string;engage:()=>boolean;
}){
  return <TouchButton className="go-around" aria-keyshortcuts="O" disabled={disabled} title={title}
    onClick={e=>{if(engage())e.currentTarget.closest("dialog")?.close();}}>Go around</TouchButton>;
}

export function BackToRunway({shortcut=false,onTow}:{shortcut?:boolean;onTow:(shortcut:boolean)=>void}){
  return <TouchButton className={shortcut ? "enter-terminal":undefined}
    title="Tow to the runway without restarting this flight" onClick={e=>{
      onTow(shortcut);
      e.currentTarget.closest("dialog")?.close();
    }}>Back to runway</TouchButton>;
}

// The pilot selects a setting. The bars follow actual surface or gear
// travel, including a reversal before the mechanism reaches its stop.
export function SpoilerButton({selected,armed,left,right,caution,disabled,onClick}:{
  selected:boolean;armed:boolean;left:number;right:number;caution:boolean;disabled?:boolean;onClick:()=>void;
}){
  const travel=`Left ${Math.round(left*100)}%, right ${Math.round(right*100)}%`;
  return <TouchButton className="jet-spoilers" aria-pressed={selected} aria-label="Spoilers" aria-keyshortcuts="Z"
    aria-description={armed ? "Armed for landing. "+travel:travel}
    data-caution={caution} disabled={disabled} onClick={onClick}>
    Spoilers
    {armed && <small>ARMED</small>}
    {Math.max(left,right)>.025 && <span aria-hidden="true">
      <i style={{transform:`scaleX(${left})`}}/><i style={{transform:`scaleX(${right})`}}/>
    </span>}
  </TouchButton>;
}

export function ArmSpeedBrake({armed,onClick}:{armed:boolean;onClick:()=>void}){
  return <TouchButton aria-keyshortcuts="Shift+Z" onClick={onClick}>
    {armed ? "Disarm speed brake":"Arm speed brake"}
  </TouchButton>;
}

export function GearButton({gear,gearDown,disabled,onClick}:{
  gear:number;gearDown:boolean;disabled?:boolean;onClick:()=>void;
}){
  const label=gearDown ? "Gear DN" : "Gear UP";
  const moving=gearDown ? gear<1 : gear>0;
  const position=moving ? gearDown ? "Lowering" : "Retracting" : gearDown ? "Down" : "Up";
  return <TouchButton className="jet-gear" disabled={disabled} aria-pressed={gearDown}
    aria-label={label} aria-description={position} aria-keyshortcuts="G" onClick={onClick}>
    {label}
    {moving && <span aria-hidden="true" style={{transform:`scaleX(${gear})`}}/>}
  </TouchButton>;
}
