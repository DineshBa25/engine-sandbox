import { Icon } from "./SimulatorUI";

/** The scene opens this dialog for cold entry only. The native modal keeps
 * touches off the pedals until the first playable frame replaces the preview. */
export function CityOpening({backTo,leave}:{backTo:"hangar"|"studio";leave:()=>void}) {
  return <dialog className="city-opening" aria-labelledby="city-name"
    onKeyDown={e=>e.stopPropagation()}
    onCancel={e=>{e.preventDefault();leave();}}>
    <button type="button" onClick={leave}><Icon name="hangar"/>Back to {backTo}</button>
    <h1 id="city-name">Port Alder</h1>
  </dialog>;
}
