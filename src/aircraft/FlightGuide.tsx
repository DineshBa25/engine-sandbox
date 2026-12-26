import {useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {TouchButton} from "../controls/TouchButton";
import {watchHeldScroll} from "../controls/heldScroll";
import {Icon} from "../components/SimulatorUI";
import "./guide.css";

const topics=["Controls","Takeoff","Landing","Keys"] as const;
type Topic=typeof topics[number];
type Props={
  initial:Topic;
  status:string;
  close:()=>void;
  action?:{label:string;run?:()=>void};
  pages:Record<Exclude<Topic,"Keys">,ReactNode>;
  keys:readonly (readonly [string,string])[];
};

export function FlightGuide({initial,status,close,action,pages,keys}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const article=useRef<HTMLElement>(null);
  const [topic,select]=useState(initial);
  useLayoutEffect(()=>{
    dialog.current!.showModal();
    return watchHeldScroll(article.current!);
  },[]);
  function finish(){
    action?.run?.();
    dialog.current?.close();
  }
  return <dialog className="flight-guide" ref={dialog} onClose={close} aria-label="Flight guide">
    <header>
      <h2>Flight guide</h2>
      <TouchButton aria-label="Close" onClick={()=>dialog.current?.close()}><Icon name="close"/></TouchButton>
    </header>
    <div role="group" aria-label="Guide sections">
      {topics.map(name=><TouchButton key={name} aria-pressed={name===topic} onClick={()=>{
        article.current!.scrollTop=0;
        select(name);
      }}>{name}</TouchButton>)}
    </div>
    <article ref={article} tabIndex={0} aria-label={topic}>
      {topic==="Keys" ?
        <dl>{keys.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        : pages[topic]}
    </article>
    <footer>
      <span>{status}</span>
      <TouchButton className="primary" onClick={finish}>{action?.label??"Back to flight"}</TouchButton>
    </footer>
  </dialog>;
}
