import type {EstateDesk} from "./index";
import "./controls.css";

export function DeskControls({desk}:{desk:EstateDesk}){
  const {index,viewing,channel:{device}}=desk;
  const action=device.active ? device.on:device.off;
  return <section className="estate-desk" aria-label="Estate controls">
    <button aria-label="Previous room" aria-keyshortcuts="[" type="button" onClick={()=>desk.select(index-1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
    </button>
    <label>
      <span aria-live="polite">{viewing ? "Live":"Room"} {String(index+1).padStart(2,"0")} / {device.active ? "On":"Off"}</span>
      <select aria-label="Camera" value={index} onChange={e=>{desk.select(Number(e.target.value));e.target.blur();}}>
        {desk.channels.map(({title},i)=><option value={i} key={title}>{title}</option>)}
      </select>
    </label>
    <button aria-label="Next room" aria-keyshortcuts="]" type="button" onClick={()=>desk.select(index+1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
    </button>
    <button type="button" aria-keyshortcuts="C" onClick={()=>desk.viewing=!viewing}>
      {viewing ? "Back to desk":"View camera"}<kbd>C</kbd>
    </button>
    <button type="button" aria-keyshortcuts="E" onClick={desk.toggle}>{action}<kbd>E</kbd></button>
  </section>;
}
