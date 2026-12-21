import type {Match} from "./match";
import "./pool.css";

export function PoolControls({game}:{game:Match}){
  const confirm=game.confirming;
  const moving=game.shot.running,finished=game.cleared===15;
  return <section className="cue-controls" aria-label="Straight pool">
    <div className="pool-card">
      <strong>{game.cleared} / 15 sunk &middot; {game.strokes+game.scratches} {game.strokes+game.scratches===1 ? "shot":"shots"}</strong>
      <span aria-live="polite">{confirm ? "Reset all 15 balls?" : game.message}</span>
    </div>
    {finished ? <button type="button" onClick={()=>game.reset()}>Play again</button> : confirm ?
      <>
        <button type="button" onClick={()=>game.confirming=false}>Keep playing</button>
        <button type="button" onClick={game.reset}>New rack</button>
      </> : <>
        <div className="pool-aim">
          <button type="button" disabled={moving} aria-label="Aim counterclockwise" onClick={()=>game.adjust(-.005)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>
          </button>
          <span>Tap to aim</span>
          <button type="button" disabled={moving} aria-label="Aim clockwise" onClick={()=>game.adjust(.005)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0-1 7m1-13v6h-6"/></svg>
          </button>
        </div>
        <label>Power {game.power}%
          <input type="range" min={6} max={100} value={game.power} disabled={moving}
            onChange={e=>game.adjust(0,Number(e.currentTarget.value)-game.power)}
            onPointerUp={e=>e.currentTarget.blur()}/>
        </label>
        <button type="button" disabled={moving} aria-label="Reset table" onClick={()=>game.confirming=true}>Reset</button>
        <button type="button" disabled={moving} onClick={game.shoot}>Shoot<kbd>E</kbd></button>
      </>}
  </section>;
}
