import { Component, useEffect, useRef, type ReactNode } from "react";
import { watchGraphics } from "./graphics";
import "./graphics.css";

function Recovery({waiting, webgl, retry}:{waiting:boolean; webgl:boolean; retry:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const panel = dialog.current!;
    panel.showModal();
    return () => panel.close();
  },[]);
  return <dialog className="graphics-recovery" ref={dialog} aria-labelledby="graphics-title"
    aria-describedby="graphics-details" onCancel={e=>e.preventDefault()}>
    <span>Engine Sim</span>
    <h1 id="graphics-title">{waiting ? "Restoring the 3D view" : webgl ? "3D graphics unavailable" : "Simulator interrupted"}</h1>
    <p id="graphics-details">{waiting
      ? "Simulation paused. It will resume when your graphics device reconnects. If this takes too long, reload to start over."
      : webgl ? "This simulator needs WebGL 2. Enable graphics acceleration in your browser or close other 3D tabs, then try again."
      : "The simulator couldn't load this scene. Try starting it again."}</p>
    <button type="button" onClick={retry}>{waiting ? "Reload simulator" : "Try again"}</button>
  </dialog>;
}

/** Keep the live scene mounted during a recoverable loss. Retry failed startup from a fresh tree. */
export class GraphicsGuard extends Component<{children:ReactNode}> {
  state = {waiting:false, failed:false, webgl:false};
  private stop?:()=>void;
  static getDerivedStateFromError(error:unknown) {
    return {failed:true, waiting:false, webgl:error instanceof Error && /webgl/i.test(error.message)};
  }
  componentDidMount() {
    this.stop = watchGraphics(document,
      target=>target instanceof HTMLCanvasElement && !!target.closest("#root"),
      waiting=>this.setState({waiting}));
  }
  componentWillUnmount() { this.stop?.(); }
  render() {
    const {waiting, failed, webgl} = this.state;
    if (failed) return <Recovery waiting={false} webgl={webgl}
      retry={()=>this.setState({failed:false,webgl:false})}/>;
    return <>{this.props.children}
      {waiting && <Recovery waiting webgl retry={()=>window.location.reload()}/>}
    </>;
  }
}
