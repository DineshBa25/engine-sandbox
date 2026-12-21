import {holes,type Round} from "./round";
import "./putting.css";

export function PuttingPanel({game,leave}:{game:Round;leave:()=>void}){
  const h=holes[game.hole];
  return <section className="cloud-nine" aria-label="Cloud Nine putting club">
    <div className="cloud-score">
      <strong>{game.over ? "Best "+game.best+" / Par 7":(game.hole+1)+". "+h.name+" / Par "+h.par}</strong>
      <span aria-live="polite">{game.message}</span>
    </div>
    <div className="cloud-card" aria-label="Scorecard">
      {holes.map((hole,i)=><span key={hole.name} aria-current={game.hole===i ? "step":undefined}>
        {game.scores[i]??(i===game.hole ? game.putts:"-")}</span>)}
      <b>{game.total}</b>
    </div>
    {!game.settled && <>
      <div className="cloud-aim">
        <button type="button" disabled={game.moving} aria-label="Aim counterclockwise" onClick={()=>game.adjust(-.008)}>&#8630;</button>
        <span>Tap to aim</span>
        <button type="button" disabled={game.moving} aria-label="Aim clockwise" onClick={()=>game.adjust(.008)}>&#8631;</button>
      </div>
      <label>Power {game.power}%
        <input type="range" aria-label="Putt power" min="6" max="100" disabled={game.moving} value={game.power}
          onChange={e=>game.adjust(0,Number(e.currentTarget.value)-game.power)} onPointerUp={e=>e.currentTarget.blur()}/>
      </label>
    </>}
    <button type="button" disabled={game.moving} onClick={game.shoot}>{game.action}<kbd>E</kbd></button>
    <button type="button" onClick={leave}>Leave<kbd>B</kbd></button>
  </section>;
}
