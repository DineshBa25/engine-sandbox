import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {alloy,finish,navy,paint,place,silver,steel,shadow,type V} from "./shape";
import {loft} from "../geometry";
import {deckPoint} from "./body";
import {flightDeckWindows} from "./livery";
import {panelScreens,placard,screenLocations} from "./instruments";
import {detents,type Jet} from "./flight";

const panel="#46515f",rim="#121923",charcoal="#252e3b";

type Builder=ReturnType<typeof model>;

function windscreen(b:Builder){
  // Trace the actual window boundaries. In particular the No. 1 / No. 2
  // pillar follows the gap in the glazing rather than a second shadow line.
  const [front,sidePane,aft]=flightDeckWindows;
  for(const side of [-1,1]){
    for(const pane of flightDeckWindows){
      for(let i=0;i<pane.length;i++){
        const [x,u]=pane[i],[x1,u1]=pane[(i+1)%pane.length];
        const at=(t:number)=>deckPoint(x+(x1-x)*t,u+(u1-u)*t,side,.012);
        const count=Math.ceil(Math.hypot(x1-x,u1-u)/.22);
        for(let j=0;j<count;j++)b.span(rim,at(j/count),at((j+1)/count),.022);
      }
    }
    const post=(t:number)=>{
      const a=front[front.length-2],b=front[front.length-3];
      const [u,v]=sidePane;
      const mid=(i:number)=>((a[i]+u[i])*(1-t)+(b[i]+v[i])*t)*.5;
      return deckPoint(mid(0),mid(1),side,.019);
    };
    for(let i=0;i<4;i++)b.span(panel,post(i/4),post((i+1)/4),.042);
    // Make the lining meet the sill instead of leaving the exterior paint
    // visible through the ends of the glare shield.
    const lining:V[][]=[];
    for(let j=0;j<=8;j++){
      const t=j/8;
      const x=-16.649+t*.739;
      const arc=t<.33 ? .784*t/.33:.784+(1.38-.784)*(t-.33)/.67;
      const lip=deckPoint(x,arc,side,.027);
      const back:V=[-15.872,3.968,lip[2]];
      lining.push([lip,back]);
    }
    b.add(loft(lining),"#303a45",[0,0,0]);
    const divider=(sidePane[2][0]+aft[0][0])/2;
    const upright=(arc:number)=>deckPoint(divider,arc,side,.032);
    for(let i=0;i<6;i++)b.span(panel,upright(1.69+i*.163),upright(1.69+(i+1)*.163),.074);
    const sill=deckPoint(-15.86,1.987,side,.05);
    b.span(charcoal,sill,[-14.54,3.778,1.711*side],.065);
    b.span(panel,[-15.93,3.831,1.075*side],[-15.845,3.882,1.361*side],.077);
  }
  for(const [x,end] of [[-16.662,-16.48],[-16.48,front[1][0]]]){
    b.span(charcoal,deckPoint(x,0,1,.024),deckPoint(end,0,1,.024),.058);
  }
}

function glareshield(b:Builder,lit:Builder){
  // The brow narrows toward the radome and meets the raked side sills.
  const rows:V[][]=[];
  for(const i of [-2,-1,0,1,2]){
    const z=[0,.619,1.083][Math.abs(i)]*Math.sign(i);
    const x=[-16.505,-16.31,-15.995][Math.abs(i)];
    const a:V=[x,3.991,z];
    rows.push([a,[-15.845,4.004,z],[-15.844,3.981,z],[-15.959,3.97,z],a]);
  }
  b.add(loft(rows),"#25303b",[0,0,0]);
  soft(b,rim,[-15.837,3.996,0],.046,.033,2.182,.012);
  soft(b,panel,[-15.89,3.918,0],.117,.108,2.138,.014);
  b.box(charcoal,[-15.894,3.855,0],.133,.022,2.134);
  for(const side of [-1,1]){
    const s=side*.696;
    // EFIS selectors, map range knobs and outboard warning annunciators.
    b.box("#596370",[-15.82,3.919,s],.015,.095,.263);
    for(const d of [-1,1]){
      const z=s+d*.075;
      b.add(new T.CylinderGeometry(.023,.026,.026,12).rotateZ(-Math.PI/2),rim,[-15.796,3.933,z]);
      b.add(new T.CylinderGeometry(.015,.018,.021,12).rotateZ(-Math.PI/2),steel,[-15.776,3.933,z]);
      b.box(paint,[-15.763,3.94,z],.004,.013,.003);
    }
    for(let j=-3;j<=3;j++){
      const z=s+j*.034;
      b.box(rim,[-15.807,3.888,z],.016,.018,.027);
      if(j===1 || j===-2)lit.box("#a8dfb8",[-15.798,3.891,z],.003,.004,.012);
    }
    b.box(charcoal,[-15.815,3.919,.945*side],.037,.092,.206);
    for(const j of [0,1]){
      const z=side*(.882+j*.057);
      b.box(rim,[-15.79,3.927,z],.025,.053,.053);
      b.box(j ? "#b27532":"#962f2e",[-15.775,3.927,z],.014,.043,.044);
    }
    for(let i=0;i<4;i++)b.box("#171d25",[-15.79,3.945-i*.017,1.005*side],.026,.011,.049);
    for(let i=0;i<5;i++)b.box(rim,[-16.106+i*.023,3.999,.53*side],.009,.006,.339);
  }
  for(let i=0;i<8;i++){
    const z=.138*(i-3.5);
    b.add(new T.CylinderGeometry(.016,.018,.026,14).rotateZ(-Math.PI/2),steel,[-15.802,3.888,z]);
    b.box(paint,[-15.788,3.893,z],.004,.015,.004);
  }
}

function instrumentPanel(root:T.Group,mat:T.Material){
  const board=place(root,[-15.874,3.686,0],"Main instrument panel");
  board.rotation.z=.19;
  const b=model();
  const clocks:T.Mesh[]=[];
  const sweep=new T.BoxGeometry(.004,.054,.003).translate(0,.023,0);
  const hand=new T.MeshBasicMaterial({color:"#f4b772"});
  soft(b,panel,[-.052,-.167,0],.104,.672,2.23,.024);
  for(const [y,z] of screenLocations){
    soft(b,charcoal,[.009,y,z],.025,.275,.282,.008);
    b.box(rim,[.021,y,z],.012,.252,.257);
    for(const side of [-1,1])for(const d of [-1,1]){
      b.add(new T.CylinderGeometry(.004,.004,.005,7).rotateZ(Math.PI/2),
        steel,[.024,y+.129*d,z+side*.131]);
    }
  }
  for(const side of [-1,1]){
    // Clock, side air outlet, display dimmers and the recessed footwell.
    const z=.944*side;
    b.box(charcoal,[.009,.034,z],.025,.172,.165);
    for(const [r,x,colour] of [[.071,.024,steel],[.066,.031,rim]] as const){
      b.add(new T.CylinderGeometry(r,r,.009,24).rotateZ(Math.PI/2),colour,[x,.034,z]);
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      b.box(paint,[.037,.034+.055*Math.cos(a),z+.055*Math.sin(a)],.003,.005,.005);
    }
    const pointer=finish(board,sweep,hand,"Elapsed seconds");
    pointer.position.set(.042,.034,z);
    clocks.push(pointer);
    b.box(steel,[.038,.035,z],.004,.009,.009);
    for(let i=0;i<5;i++)b.box(rim,[.012,-.078-.014*i,z],.031,.009,.146);
    for(let j=0;j<4;j++){
      const u=(.377+j*.089)*side;
      b.add(new T.CylinderGeometry(.018,.02,.03,14).rotateZ(Math.PI/2),charcoal,[.014,-.179,u]);
      b.box(steel,[.03,-.17,u],.004,.012,.004);
    }
    b.box(charcoal,[.004,-.359,.662*side],.02,.251,.506);
  }
  // Wheel-shaped handle beside the upper engine display. The pilot's
  // selector and the three position lights reflect different states.
  const zGear=-.1865;
  soft(b,rim,[.01,.021,zGear],.03,.218,.086,.004);
  b.box(charcoal,[.009,-.201,zGear],.018,.225,.083);
  b.box(rim,[.02,-.18,zGear],.009,.159,.019);
  for(const side of [-1,1]){
    b.box(steel,[.024,-.18+side*.066,zGear],.008,.004,.062);
  }
  const selector=place(board,[.023,-.18,zGear],"Gear selector");
  const wheel=model();
  wheel.box(steel,[.042,0,0],.096,.012,.011);
  wheel.addOwned(new T.CylinderGeometry(.021,.021,.026,20).rotateX(Math.PI/2),rim,[.092,0,0]);
  wheel.addOwned(new T.CylinderGeometry(.012,.012,.029,14).rotateX(Math.PI/2),steel,[.092,0,0]);
  finish(selector,wheel.finish(),mat);
  finish(board,b.finish(),mat,"Instrument bezels");
  const screens=panelScreens(board);
  return (s:Jet)=>{
    screens(s);
    selector.rotation.z=s.gearDown ? -.72:.72;
    for(const needle of clocks)needle.rotation.x=-s.elapsed*Math.PI/30;
  };
}

function quadrant(root:T.Group,b:Builder,mat:T.Material){
  const make=(side:number)=>{
    const z=side*.125;
    b.box(charcoal,[-15.21,3.345,z],.39,.03,.053);
    b.box(rim,[-15.21,3.361,z],.318,.006,.014);
    const flap=side<0;
    const count=flap ? detents.length:4;
    for(let i=0;i<count;i++){
      const x=-15.344+.268*i/(count-1);
      b.box(steel,[x,3.363,z+side*.019],.005,.004,.011);
    }
    const lever=place(root,[-15.21,3.306,z],flap ? "Flap lever":"Speedbrake lever");
    const part=model();
    part.box(steel,[0,.098,0],.018,.189,.012);
    part.box(flap ? paint:charcoal,[0,.192,0],.046,.036,.062);
    part.box(flap ? panel:steel,[0,.211,0],.009,.003,.049);
    finish(lever,part.finish(),mat);
    return lever;
  };
  const flap=make(-1),spoiler=make(1);
  return (s:Jet)=>{
    const detent=detents.indexOf(s.flaps);
    flap.rotation.z=.733-1.466*(detent<0 ? s.flaps/40:detent/(detents.length-1));
    spoiler.rotation.z=.676-1.365*s.spoilers;
  };
}

export function flightDeck(parent:T.Group){
  const root=place(parent,[0,0,0],"Flight deck");
  const b=model(),lit=model(),mat=alloy(.488,.165);
  mat.emissive.set("#15171e");
  b.box(charcoal,[-14.847,2.877,0],3.276,.188,3.054);
  b.box(panel,[-13.641,3.874,0],.059,2.452,3.377);
  b.box(rim,[-13.685,3.931,0],.029,2.061,.747);
  b.box(panel,[-13.708,3.931,0],.029,1.945,.685);
  b.box(steel,[-13.748,3.735,.211],.058,.051,.136);
  windscreen(b);
  glareshield(b,lit);
  soft(b,shadow,[-15.148,4.788,0],1.347,.103,1.072,.021);
  soft(b,panel,[-14.837,3.121,0],1.655,.304,.617,.026);
  b.box(rim,[-15.175,3.289,0],.671,.083,.62);
  const modes=placard(root,[-15.823,3.919,0],1.104,.094,["GEAR","A/T","IAS","HDG","ALT","V/S","AP","FLAPS"]);
  const banks=[
    ["LANDING","TAXI","BEACON","LOGO","WING"],
    ["L PACK","L BLEED","ISOL","R BLEED","R PACK"],
    ["L PUMP","X FEED","CTR L","CTR R","R PUMP"],
    ["GEN 1","BUS","BAT","STBY","GEN 2"],
    ["L WIPER","PROBE","WINDOW","PITOT","R WIPER"]
  ];
  banks.forEach((labels,i)=>placard(root,[-15.582+i*.225,4.73,0],1.029,.217,labels,true));
  for(let i=0;i<14;i++)for(let j=0;j<10;j++){
    const x=-15.688+i*.081,z=(j-4.5)*.095;
    if(i%3===1)b.add(new T.CylinderGeometry(.018,.024,.032,10),silver,[x,4.707,z]);
    if(i%3===2)lit.box(j%4 ? "#7de8b2":"#faa657",[x,4.721,z],.01,.014,.024);
  }
  const handles=quadrant(root,b,mat);
  const yokes:T.Group[]=[],columns:T.Group[]=[],levers:T.Group[]=[];
  for(const side of [-1,1]){
    const z=side*.673;
    soft(b,navy,[-14.826,3.387,z],.56,.154,.538,.045);
    b.box(charcoal,[-14.826,3.143,z],.417,.347,.39);
    soft(b,shadow,[-14.529,3.778,z],.151,.995,.536,.059,0,0,-.152);
    soft(b,panel,[-14.439,4.247,z],.181,.282,.382,.046);
    soft(b,charcoal,[-14.969,3.607,1.341*side],1.634,.306,.303,.089);
    b.box(shadow,[-15.693,3.105,z],.089,.262,.507);
    for(const d of [-1,1]){
      b.add(new T.BoxGeometry(.092,.144,.166).rotateZ(-.26),steel,[-15.601,3.129,z+.128*d]);
      b.box(rim,[-15.675,3.246,z+.128*d],.13,.101,.168);
    }
    const column=place(root,[-15.503,2.967,z],"Control column");
    const shaft=model();
    shaft.span(charcoal,[0,0,0],[.019,.586,0],.077);
    shaft.span(rim,[.019,.586,0],[.087,.586,0],.085);
    for(let i=0;i<5;i++)shaft.box(rim,[0,.024+i*.021,0],.14-i*.011,.018,.14-i*.011);
    finish(column,shaft.finish(),mat);
    const g=place(column,[.087,.586,0],"Yoke");
    columns.push(column);
    yokes.push(g);
    const handle=model();
    soft(handle,rim,[0,0,0],.111,.114,.164,.037);
    soft(handle,panel,[.057,.005,0],.017,.081,.124,.005);
    handle.box("#ded7c6",[.067,.005,0],.004,.066,.106);
    handle.box(steel,[.071,.039,0],.01,.009,.109);
    for(let j=0;j<5;j++)handle.box(charcoal,[.069,.026-j*.011,-.007],.002,.003,.068-j*.005);
    for(const d of [-1,1]){
      handle.span(rim,[0,-.012,d*.044],[0,-.076,d*.138],.048);
      handle.span(rim,[0,-.076,d*.138],[0,-.043,d*.176],.048);
      soft(handle,rim,[0,.022,d*.178],.068,.163,.057,.018);
      handle.box(steel,[.031,.062,d*.175],.026,.045,.027);
      handle.box("#d72e20",[.02,.093,d*.159],.021,.015,.022);
    }
    finish(g,handle.finish(),mat);
    const controls=place(root,[-15.207,3.307,side*.05],"Thrust lever");
    const t=model();
    t.box(steel,[0,.076,0],.029,.177,.042);
    t.add(new T.CylinderGeometry(.037,.036,.083,16).rotateX(Math.PI/2),paint,[0,.181,0]);
    t.box(rim,[-.048,.191,0],.071,.027,.026);
    finish(controls,t.finish(),mat);levers.push(controls);
    b.box(panel,[-15.179,3.342,side*.236],.644,.034,.134);
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const u=-15.382+i*.049,v=side*(.183+j*.034);
      b.box(rim,[u,3.368,v],.038,.017,.026);
      lit.box("#e4c082",[u,3.378,v],.012,.004,.009);
    }
  }
  finish(root,b.finish(),mat);
  finish(root,lit.finish(),new T.MeshBasicMaterial({vertexColors:true}));
  const screens=instrumentPanel(root,mat);
  root.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  return {root,update:(s:Jet)=>{
    screens(s);
    modes(s);
    handles(s);
    for(const column of columns)column.rotation.z=-s.elevator*.113;
    for(const g of yokes)g.rotation.x=-s.aileron*1.05;
    for(const g of levers)g.rotation.z=1.15*s.throttle-.526;
  }};
}
