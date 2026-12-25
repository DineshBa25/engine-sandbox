import { Component, useEffect, useRef, type ReactNode } from "react";
import { watchGraphics } from "./graphics";
import "./graphics.css";

const notices = {
  city:{
    title:"Port Alder couldn't open",
    details:"The city stopped loading. Reload the simulator to start with a fresh scene. Your saved control settings will be kept.",
  },
  waiting:{
    title:"Restoring the 3D view",
    details:"Simulation paused. It will resume when your graphics device reconnects. If this takes too long, reload to start over.",
  },
  webgl:{
    title:"3D graphics unavailable",
    details:"This simulator needs WebGL 2. Enable graphics acceleration in your browser or close other 3D tabs, then try again.",
  },
  interrupted:{
    title:"Simulator interrupted",
    details:"The simulator couldn't load this scene. Try starting it again.",
  },
};

type Failure = Exclude<keyof typeof notices,"waiting">;

function Recovery({reason,retry}:{reason:keyof typeof notices; retry?:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const panel = dialog.current!;
    panel.showModal();
    return () => panel.close();
  },[]);
  const {title,details}=notices[reason];
  return <dialog className="graphics-recovery" ref={dialog} aria-labelledby="graphics-title"
    aria-describedby="graphics-details" onCancel={e=>e.preventDefault()}>
    <span>Engine Sim</span>
    <h1 id="graphics-title">{title}</h1>
    <p id="graphics-details">{details}</p>
    <button type="button" onClick={retry ?? (()=>window.location.reload())}>{retry ? "Try again" : "Reload simulator"}</button>
  </dialog>;
}

/** Keep the live scene mounted during a recoverable loss. Retry failed startup from a fresh tree. */
export class GraphicsGuard extends Component<{children:ReactNode}> {
  state = {waiting:false, failure:null as Failure|null};
  private stop?:()=>void;
  static getDerivedStateFromError(error:unknown) {
    return {waiting:false, failure:error instanceof Error && /webgl/i.test(error.message) ? "webgl" : "interrupted"};
  }
  componentDidMount() {
    this.stop = watchGraphics(document,
      target=>target instanceof HTMLCanvasElement && !!target.closest("#root"),
      waiting=>this.setState({waiting}),
      ()=>this.setState({failure:"city"}));
  }
  componentWillUnmount() { this.stop?.(); }
  render() {
    const {waiting,failure} = this.state;
    // A partial city can own audio and cross-tab listeners. Reload the page to
    // release them even when construction never returned a cleanup function.
    if (failure==="city") return <Recovery reason="city"/>;
    if (failure) return <Recovery reason={failure} retry={()=>this.setState({failure:null})}/>;
    return <>{this.props.children}
      {waiting && <Recovery reason="waiting"/>}
    </>;
  }
}
