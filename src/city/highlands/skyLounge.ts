import {flight,skyFlight,upper as y,veranda} from "./floors";
import {ink,brass,oak,linen,white,walnut,type House} from "./houseKit";
import {billiards} from "./interiors/games";
import {salon} from "./interiors/salon";
import {study} from "./interiors/study";
import {buildRoofGarden} from "./roofGarden";

function stairs(h:House) {
  const {start,end,z,width,steps}=flight;
  const {outside:b,inside:m,solid,glass,glow}=h;
  function slab(left:number,right:number,near:number,far:number) {
    const x=(left+right)/2,v=(near+far)/2,l=right-left,w=far-near;
    b.box(white,[x,4.191,v],l,.43,w);
    b.box(oak,[x,3.938,v],l,.076,w);
    b.box(walnut,[x,4.427,v],l,.042,w);
    b.box("#d4aa7d",[x,y-.016,v],l,.032,w);
    // The collision radius overlaps the landing before the last tread.
    solid(x,v,l,w,left===end ? y-.23:y-.01,3.9);
  }
  const low=z-width/2,high=z+width/2;
  slab(-1.4,25.4,-16,low);
  slab(-1.4,25.4,high,16);
  slab(-1.4,start,low,high);
  slab(end,25.4,low,high);
  slab(25.4,29,-11,11);
  const run=(end-start)/steps,rise=y/steps;
  for(let i=0;i<steps;i++) {
    const u=start+(i+.5)*run,a=(i+1)*rise;
    b.box(walnut,[u,a-.078,z],run,.15,width);
    m.box("#cc945f",[u-.012,a-.026,z],run+.03,.052,width+.03);
    glow.box("#ffca72",[u-run*.5-.004,a-.064,z],.014,.017,width-.2);
  }
  for(const s of [-1,1]) {
    const v=z+s*width/2;
    b.span(ink,[start,-.159,z+s*.72],[end,y-.159,z+s*.72],.159);
    b.span(brass,[start,1.06,v],[end,y+1.06,v],.07);
    b.box(oak,[(start+end)/2,y+1.06,v],end-start,.076,.086);
    for(let i=0;i<=steps;i+=2) {
      const u=start+i*run,a=1.06+i*rise;
      b.box(ink,[u,a-.53,v],.04,1.06,.04);
      b.box(brass,[u,a-1.024,v],.078,.095,.078);
      b.box(ink,[u,y+.526,v],.037,1.052,.037);
      if(i<steps) glass.box("#93bec2",[u+run,y+.52,v],2*run,1.04,.032);
    }
    solid((start+end)/2,v,end-start,.09,y+1.1);
  }
  // End guards close only the blind side of each landing.
  solid(start,z,.077,width,y+1.1,y);
  solid(end,z,.07,width,3.8);
  b.box(brass,[start,y+1.06,z],.078,.076,width);
  glass.box("#93bec2",[start,y+.52,z],.03,1.04,width);
  b.box(walnut,[end,1.953,z],.09,3.906,width);
  for(let j=0;j<8;j++) m.box(oak,[end+.055,1.96,low+.16+j*.27],.055,3.88,.118);
  for(let i=0;i<8;i++) h.lamp(2.33+i*.449,z-.4+.55*(i%2),5.19+.23*i,y+3.84);
}

function pavilion(h:House) {
  const {outside:b,inside:m,glass,solid,glow}=h;
  const ceiling=y+3.84;
  // A recessed upper storey, separated canopies and a deep terrace over the pool.
  function roof(x:number,z:number,l:number,w:number,top:number) {
    b.box(white,[x,top+.19,z],l,.38,w);
    b.box(ink,[x,top+.432,z],l,.104,w);
    b.box(oak,[x,top-.036,z],l,.072,w);
    solid(x,z,l,w,top+.49,top-.08);
  }
  function cut(left:number,right:number,back:number,front:number,top:number) {
    const {start,end,z,width}=skyFlight;
    const a=z-width/2,v=z+width/2;
    roof((left+right)/2,(a+back)/2,right-left,a-back,top);
    roof((left+right)/2,(v+front)/2,right-left,front-v,top);
    roof((left+start)/2,z,start-left,width,top);
    if(right>end)roof((right+end)/2,z,right-end,width,top);
  }
  cut(-.25,25.25,-13.5,12.5,ceiling);
  cut(-.8,21.2,2.1,13.9,ceiling+.34);
  function pane(x:number,z:number,l:number,w:number,sharedEnd?:"first"|"last") {
    glass.box("#89b5c0",[x,y+1.9,z],l,3.8,w);
    solid(x,z,l,w,y+3.84,y);
    const n=Math.ceil(Math.max(l,w)/2.84);
    for(let i=sharedEnd==="first" ? 1:0;i<=(sharedEnd==="last" ? n-1:n);i++) {
      const u=i/n-.5;
      b.box(ink,[x+(l>1 ? u*l:0),y+1.92,z+(w>1 ? u*w:0)],.092,3.84,.092);
    }
    for(const a of [.06,3.71]) b.box(ink,[x,y+a,z],Math.max(.13,l),.114,Math.max(.13,w));
  }
  function wall(x:number,z:number,l:number,w:number,c:string) {
    b.box(c,[x,y+1.92,z],l,3.84,w);
    solid(x,z,l,w,y+3.84,y);
  }
  pane(1,-(12+veranda.doorHalf)/2,.036,12-veranda.doorHalf);
  for(const side of [-1,1]){
    const z=side*(veranda.doorHalf+.04);
    wall(.838,z,.408,.08,ink);
    b.box(brass,[.622,y+1.9,z],.024,3.8,.067);
  }
  b.box(ink,[.759,y+3.78,0],.514,.12,veranda.doorHalf*2);
  wall(1,3.5,.44,4,walnut);
  pane(1,8.75,.036,6.5);
  for(let i=0;i<15;i++) b.box(oak,[.73,y+1.9,1.66+.26*i],.154,3.8,.127);
  for(const s of [-1,1]) {
    pane(16,s*12,12,.045);
    pane(22,s*7,.038,10,s<0 ? "first":"last");
    wall(5.5,s*12,9,.19,linen);
    wall(6,s*5.12,10,.196,s>0 ? walnut:white);
    wall(17.8,s*5.12,6,.196,linen);
    b.box(ink,[23.7,y+1.9,s*9.8],.218,3.8,.218);
    solid(23.7,s*9.8,.22,.22,y+3.8,y);
    // Clear glass edge protection, including returns to the wings.
    for(const [x,z,l,w] of [[25.5,10.93*s,6.92,.037],[22.24,11.5*s,.044,1.14]]) {
      glass.box("#8ec1cc",[x,y+.555,z],l,1.11,w);
      b.box(ink,[x,y+1.117,z],Math.max(.061,l),.051,Math.max(.061,w));
      solid(x,z,l,w,y+1.16,y);
    }
    for(let i=0;i<10;i++) b.box(oak,[.41,y+1.89,s*(9.49+i*.279)],.74,3.78,.077);
    b.box(brass,[.44,y+3.79,s*10.79],.789,.097,2.99);
    for(const v of [2.2,4.72,7.24,9.76]) glow.box("#ffe0aa",[23.8,ceiling-.084,s*v],.123,.03,.123);
  }
  glass.box("#74a9b2",[28.94,y+.546,0],.033,1.092,21.86);
  b.box(ink,[28.94,y+1.11,0],.065,.046,21.94);
  for(let i=-5;i<=5;i++) b.box(ink,[28.94,y+.55,i*2.18],.047,1.1,.049);
  solid(28.94,0,.08,22,y+1.12,y);
  for(let i=0;i<36;i++) m.box("#ac845f",[22.68+i*.175,y+.004,0],.012,.006,21.84);
}

export function* buildSkyLounge(h:House) {
  stairs(h);
  pavilion(h);
  yield "Roof garden";
  const shade=yield* buildRoofGarden(h);
  yield "Sky lounge";
  const shoal=salon(h);
  yield;
  const rack=billiards(h);
  yield;
  const record=study(h);
  return {rack,update(time:number){
    shoal(time);
    rack.update(time);
    shade(time);
    return record(time);
  }};
}
