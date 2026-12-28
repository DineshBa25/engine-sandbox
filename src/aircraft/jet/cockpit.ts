import {dimmerPanels} from "./dimmerPanel";
import {deckLighting,type DeckPrinting} from "./deckLighting";
import {standbyDisplay} from "./standbyDisplay";
import {wiperBoard} from "./wiperBoard";
import {lightBoard} from "./lightBoard";
import {deckFaces} from "./avionics";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {alloy,finish,navy,place,silver,steel,shadow,type V} from "./shape";
import {loft} from "../geometry";
import {deckPoint} from "./body";
import {flightDeckWindows} from "./livery";
import {modePanel} from "./modePanel";
import {panelScreens,overheadPanel,screenLocations} from "./instruments";
import {flapIndicator,gearColumn} from "./flapIndicator";
import type {Jet} from "./flight";
import {rudderPedals} from "./pedals";
import {controlStand} from "./controlStand";
import {sidewalls} from "./sidewalls";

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

// Continue the lower edges of the No. 1 panes right down to the padded
// brow. One shared edge between the sloping liner and the horizontal deck
// keeps the moving eye from seeing the two surfaces cut across one another.
function windshieldSill(b:Builder,side:number){
  const [front,sliding]=flightDeckWindows;
  const contour=[[front[0][0],0],front[7],front[6],sliding[0]];
  const height=4.004;
  const face=(shade:string,p:V,q:V,r:V,s:V)=>b.faces(shade,[p,q,r,r,s,p]);
  const rows:V[][]=[];
  for(let i=1;i<contour.length;i++){
    const [x,u]=contour[i-1],[end,v]=contour[i];
    const steps=Math.ceil(Math.hypot(end-x,v-u)/.115);
    for(let j=i===1 ? 0:1;j<=steps;j++){
      const lip=deckPoint(x+(end-x)*j/steps,u+(v-u)*j/steps,side,.014);
      const seal:V=[lip[0]+.014,lip[1]-.018,lip[2]];
      const foot:V=[lip[0]+.048,height,lip[2]];
      const edge:V=[-15.845,height,lip[2]];
      rows.push([lip,seal,foot,edge]);
    }
  }
  const strip=(shade:string,k:number)=>{
    const surface=loft(rows.map(row=>[row[k],row[k+1]]));
    b.addOwned(surface,shade,[0,0,0]);
  };
  strip(rim,0);
  strip("#303c49",1);
  strip("#222b35",2);

  // Follow the curved forward edge of the sliding pane all the way
  // down to the track. A straight chord leaves a gap at the middle.
  const [lip,seal,foot,edge]=rows[rows.length-1];
  const [x,u]=sliding[6];
  const [x0,u0]=sliding[0];
  const sill=deckPoint(x,u,side,.035);
  const corner:V=[-15.845,3.84,1.082*side];
  const knee:V=[sill[0]+.019,sill[1]-.025,sill[2]-.06*side];
  const trim:V[][]=[];
  for(let j=0;j<=6;j++){
    const t=j/6;
    const outer=deckPoint(x0+(x-x0)*t,u0+(u-u0)*t,side,.014+.021*t);
    const inner:V=[seal[0]+(knee[0]-seal[0])*t,seal[1]+(knee[1]-seal[1])*t,seal[2]+(knee[2]-seal[2])*t];
    trim.push([j===0 ? lip:outer,inner]);
  }
  b.addOwned(loft(trim),rim,[0,0,0]);
  b.faces("#49596a",[seal,knee,foot]);
  face("#303c49",foot,knee,corner,edge);
  face(charcoal,knee,[-15.86,3.69,knee[2]],[-15.84,3.69,corner[2]],corner);

  // Two inset windshield air outlets, one ahead of each pilot. Keep all
  // the blades above the same flat mounting surface across the full slot.
  const z=.523*side;
  b.box("#3c4651",[-16.085,height+.002,z],.126,.004,.436);
  b.box("#090e15",[-16.085,height+.005,z],.108,.003,.403);
  for(let i=-2;i<=2;i++)b.box("#34404b",[-16.085+i*.021,height+.009,z],.007,.006,.403);
  for(const end of [-1,1]){
    b.box(rim,[-16.085,height+.009,z+.066*end],.108,.006,.006);
    for(const dx of [-.045,.045]){
      b.addOwned(new T.CylinderGeometry(.004,.004,.002,8),"#626975",[-16.085+dx,height+.005,z+.21*end]);
    }
  }
}

function glareshield(b:Builder){
  soft(b,rim,[-15.837,3.996,0],.046,.033,2.182,.012);
  soft(b,panel,[-15.89,3.918,0],.117,.108,2.138,.014);
  b.box(charcoal,[-15.894,3.855,0],.133,.022,2.134);
  for(const side of [-1,1]){
    const s=side*.696;
    // EFIS selectors, map range knobs and outboard warning annunciators.
    b.box("#596370",[-15.82,3.919,s],.015,.095,.263);
    b.box(charcoal,[-15.815,3.919,.945*side],.037,.092,.206);
    for(const j of [0,1]){
      const z=side*(.882+j*.057);
      b.box(rim,[-15.79,3.927,z],.025,.053,.053);
      b.box(j ? "#b27532":"#962f2e",[-15.775,3.927,z],.014,.043,.044);
    }
    for(let i=0;i<4;i++)b.box("#171d25",[-15.79,3.945-i*.017,1.005*side],.026,.011,.049);
    windshieldSill(b,side);
  }
}

function instrumentPanel(root:T.Group,mat:T.Material,controls:Builder,printed:DeckPrinting){
  const board=place(root,[-15.874,3.686,0],"Main instrument panel");
  board.rotation.z=.19;
  const faces=deckFaces(root,board,controls,printed);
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
    for(const dy of [-1,1])for(const dz of [-1,1]){
      const position:V=[.027,.034+.065*dy,z+.063*dz];
      b.addOwned(new T.CylinderGeometry(.009,.011,.014,12).rotateZ(-Math.PI/2),steel,position);
      b.addOwned(new T.CylinderGeometry(.006,.007,.009,12).rotateZ(-Math.PI/2),rim,[.037,position[1],position[2]]);
    }
    const pointer=finish(board,sweep,hand,"Elapsed seconds");
    pointer.position.set(.042,.034,z);
    clocks.push(pointer);
    b.box(steel,[.038,.035,z],.004,.009,.009);
    for(let i=0;i<5;i++)b.box(rim,[.012,-.078-.014*i,z],.031,.009,.146);
    // Back the installed lighting panels with recessed steel trays.
    const zPlate=side>0 ? .573:-.683;
    b.box(rim,[.003,-.234,zPlate],.011,.19,side>0 ? .454:.23);
    b.box(charcoal,[.004,-.406,.662*side],.02,.153,.506);
  }
  // Wheel-shaped handle beside the upper engine display. The pilot's
  // selector and the three position lights reflect different states.
  const zGear=gearColumn;
  const indicator=flapIndicator(board,b);
  const standby=standbyDisplay(board,b,mat);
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
  return {board,dial:indicator.face,update(s:Jet,night:number){
    indicator.update(s);
    standby(s);
    screens(s,night);
    faces(s);
    selector.rotation.z=s.gearDown ? -.72:.72;
    for(const needle of clocks)needle.rotation.x=s.start==="hangar" ? 0:-s.elapsed*Math.PI/30;
  }};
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
  glareshield(b);
  soft(b,shadow,[-15.148,4.788,0],1.347,.103,1.072,.021);
  const lighting=deckLighting(root,mat);
  const modes=modePanel(root,b,mat,lighting.printed);
  const banks=[
    ["L PACK","L BLEED","ISOL","R BLEED","R PACK"],
    ["L PUMP","X FEED","CTR L","CTR R","R PUMP"],
    ["GEN 1","BUS","BAT","STBY","GEN 2"]
  ];
  const lights=lightBoard(root),wipers=wiperBoard(root);
  overheadPanel(root,[-14.682,4.73,.418],.185,.214,["WINDOW"]);
  overheadPanel(root,[-14.682,4.73,-.418],.185,.214,["PITOT"]);
  banks.forEach((labels,i)=>overheadPanel(root,[-15.357+i*.225,4.73,0],1.029,.217,labels));
  for(let i=3;i<14;i++)for(let j=0;j<10;j++){
    const x=-15.688+i*.081,z=(j-4.5)*.095;
    if(i>=11 && Math.abs(z)<.33)continue;
    if(i%3===1)b.add(new T.CylinderGeometry(.018,.024,.032,10),silver,[x,4.707,z]);
    if(i%3===2)lit.box(j%4 ? "#7de8b2":"#faa657",[x,4.721,z],.01,.014,.024);
  }
  const handles=controlStand(root,b,mat,lighting.printed);
  const pedals=rudderPedals(root,b,mat);
  const steering=sidewalls(root,b,mat);
  const yokes:T.Group[]=[],columns:T.Group[]=[];
  for(const side of [-1,1]){
    const z=side*.673;
    soft(b,navy,[-14.826,3.387,z],.56,.154,.538,.045);
    b.box(charcoal,[-14.826,3.143,z],.417,.347,.39);
    soft(b,shadow,[-14.529,3.778,z],.151,.995,.536,.059,0,0,-.152);
    soft(b,panel,[-14.439,4.247,z],.181,.282,.382,.046);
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
  }
  const screens=instrumentPanel(root,mat,b,lighting.printed);
  const dimmers=dimmerPanels(root,screens.board,lighting.printed);
  finish(root,b.finish(),mat);
  finish(root,lit.finish(),new T.MeshBasicMaterial({vertexColors:true}));
  root.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  return {root,lights,wipers,dimmers,lighting,computers:handles.pages,board:screens.board,dial:screens.dial,update:(s:Jet,rain=0,night=0)=>{
    lighting.update(s.dimmers,night);
    dimmers.update(s.dimmers,night);
    screens.update(s,night);
    lights.update(s);
    wipers.update(s,rain);
    modes(s);
    handles.update(s);
    pedals(s);
    steering(s);
    for(const column of columns)column.rotation.z=-s.elevator*.113;
    for(const g of yokes)g.rotation.x=-s.aileron*1.05;
  }};
}
