import type {Remote} from "./screening";
import {titles} from "./soundtrack";
import "./cinema.css";

export function FilmControls({remote}:{remote:Remote}){
  const {playing,paused,reel}=remote;
  const play=playing ? paused ? "Resume":"Pause":"Play";
  return <section className="film-controls" aria-label="Projector remote">
    <label>
      <b>{playing ? paused ? "Paused":"Now showing":"Choose a film"}</b>
      <select aria-label="Film" value={reel} onChange={e=>{remote.select(Number(e.target.value));e.target.blur();}}>
        {titles.map((title,n)=><option value={n} key={title}>{title}</option>)}
      </select>
    </label>
    <button type="button" aria-label={play} title={play} onClick={()=>playing ? remote.pause():remote.select(reel)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {playing && !paused ? <path d="M8 5v14m8-14v14" strokeWidth="4"/>:<path d="M6 3v18l14-9z" fill="currentColor"/>}
      </svg>
    </button>
    <button type="button" aria-label="Next film" title="Next film (E)" onClick={()=>remote.select((reel+1)%titles.length)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5v14l11-7z" fill="currentColor"/><path d="M19 4v16"/></svg>
    </button>
    <button type="button" aria-label="Stop film" title="Stop film" disabled={!playing} onClick={remote.stop}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor"/></svg>
    </button>
  </section>;
}
