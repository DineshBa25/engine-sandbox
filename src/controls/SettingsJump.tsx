import { useLayoutEffect, useState } from "react";
import { useTouchButton } from "./TouchButton";
import { Icon } from "../components/SimulatorUI";

/** List the sections in the current dialog, including only available controls. */
export function SettingsJump() {
  const picker=useTouchButton<HTMLSelectElement>();
  const [names,setNames]=useState<string[]>([]);
  useLayoutEffect(()=>{
    const panel=picker.current?.closest("dialog");
    if(!panel) return;
    // The desktop driving layout can hide touch-only sections while this
    // dialog stays open. Watch the sections, as the dialog may not resize.
    const sections=Array.from(panel.querySelectorAll<HTMLElement>("[data-setting]"));
    function update() {
      const visible=sections.filter(el=>el.getClientRects().length).map(el=>el.dataset.setting!);
      setNames(previous=>previous.length===visible.length && previous.every((s,i)=>s===visible[i])
        ? previous : visible);
    }
    const observer=new ResizeObserver(update);
    for(const section of sections) observer.observe(section);
    update();
    return ()=>observer.disconnect();
  },[picker]);

  function jump(select:HTMLSelectElement) {
    const panel=select.closest("dialog");
    const section=Array.from(panel?.querySelectorAll<HTMLElement>("[data-setting]") ?? [])
      .find(el=>el.dataset.setting===select.value);
    select.value="";
    if(!panel || !section) return;
    const target=section.matches("button,h3") ? section : section.querySelector<HTMLElement>("input,button");
    target?.focus({preventScroll:true});
    panel.scrollTop=section.matches("header") ? 0 :
      panel.scrollTop+section.getBoundingClientRect().top-panel.getBoundingClientRect().top-10;
  }

  return <span className="settings-jump">Go to<Icon name="down"/>
    <select ref={picker} aria-label="Go to setting" defaultValue="" onChange={e=>jump(e.currentTarget)}
      onKeyDown={e=>{
        // Open the list before a closed picker's arrow keys can move focus
        // to a live slider after the first item.
        if((e.key==="ArrowDown" || e.key==="ArrowUp") && e.currentTarget.showPicker) {
          try { e.currentTarget.showPicker(); e.preventDefault(); } catch { /* Native keyboard fallback. */ }
        }
      }}>
      <option value="" disabled hidden>Go to setting</option>
      {names.map(name=><option key={name}>{name}</option>)}
    </select>
  </span>;
}
