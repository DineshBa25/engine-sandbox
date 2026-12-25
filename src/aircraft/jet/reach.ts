type Bounds = Pick<DOMRect,"top" | "bottom" | "left" | "right">;

/** Keep the whole thumb surface, including when a seat selector shares
 * the same row. In portrait the buttons often sit below both controls. */
export function limitJetInset(requested:number, row:Bounds, yoke:number, pedals:number, buttons?:Bounds) {
  const room = (row.right-row.left-yoke-pedals)/2-12;
  const overlap = buttons && buttons.top<row.bottom && buttons.bottom>row.top;
  const clear = overlap
    ? Math.min(buttons.left-row.left,row.right-buttons.right) - Math.max(yoke,pedals) - 6
    : room;
  return Math.max(0, Math.floor(Math.min(requested,room,clear)));
}

export function placeJetPads(row:HTMLElement, requested:number) {
  const stage = row.parentElement;
  const yoke = row.querySelector(".flight-stick");
  const pedals = row.querySelector(".flight-pedals");
  if (!stage || !yoke || !pedals || !requested) return;
  const buttons = stage.querySelector(".glances");
  const fit = () => {
    const offset = limitJetInset(requested,row.getBoundingClientRect(),yoke.getBoundingClientRect().width,
      pedals.getBoundingClientRect().width,buttons?.getBoundingClientRect());
    row.style.paddingInline = offset+"px";
  };
  fit();
  // Padding changes the content box. Watch the outside bounds so placement
  // never triggers another measurement when both pads already fit.
  const observer = new ResizeObserver(fit);
  for (const el of [stage,row,yoke,pedals,buttons]) if (el) observer.observe(el,{box:"border-box"});
  return () => {
    observer.disconnect();
    row.style.removeProperty("padding-inline");
  };
}
