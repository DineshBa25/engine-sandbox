import type {DeckPrinting} from "./deckLighting";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {canvasMap,loft} from "../geometry";
import {flightComputers} from "./flightComputers";
import {aftPanel,panelCorners,tunePanel} from "./aftPanel";
import {tunedForGannet} from "./navigation";
import {speedBrakeAngle,leverGates} from "./spoilerMix";
import {clamp} from "./engines";
import {detents,type Jet} from "./flight";
import {finish,paint,place,steel,type V} from "./shape";

type Builder=ReturnType<typeof model>;
const panel="#44505c",trim="#65717d",rubber="#121922",handle="#f1e5c6";
const x=-15.159,y=3.283,r=.141;
const gate=[.81,.585,.415,.24,.065,-.163,-.37,-.585,-.81];

export function flapHandleAngle(flaps:number){
  const i=detents.indexOf(flaps);
  return gate[i<0 ? 0:i];
}

// The lever rests at reverse idle until the cowl is over 60% open.
// On stow it drops back to the forward lever before power can return.
export function reverseHandle(open:number){
  return .29*clamp((open-.08)/.06)+.64*clamp((open-.6)/.4);
}

// Slots in the curved stand are cut around the pivots. The metal sides,
// black recessed floor and printed scales all use the same circular arcs.
function tracks(root:T.Group,b:Builder,printed:DeckPrinting){
  const point=(a:number,z:number,radius=r):V=>[x-radius*Math.sin(a),y+radius*Math.cos(a),z];
  const arc=(z:number,radius=r)=>Array.from({length:29},(_,i)=>point(.96-i*1.92/28,z,radius));
  b.addOwned(loft([arc(-.18,r-.009),arc(.18,r-.009)]),rubber,[0,0,0]);
  const face=new T.BufferGeometry(),vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const [a,d] of [[-.18,-.146],[-.124,-.058],[-.032,.032],[.058,.124],[.146,.18]]){
    const start=vertices.length/3;
    for(const z of [a,d]){
      const top=arc(z);
      b.addOwned(loft([top,arc(z,Math.abs(z)===.18 ? 0:r-.009)]),trim,[0,0,0]);
      for(const v of top){
        vertices.push(...v);
        uv.push((.2-z)*2.5,1-(.5+(v[0]-x)/.3)*384/1024);
      }
    }
    for(let i=0;i<28;i++){
      const k=start+i;
      indices.push(k,k+1,k+29,k+29,k+1,k+30);
    }
  }
  const k=vertices.length/3;
  for(const p of panelCorners)vertices.push(...p);
  uv.push(0,640/1024,0,0,1,640/1024,1,0);
  indices.push(k,k+1,k+2,k+2,k+1,k+3);
  face.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  face.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  face.setIndex(indices);
  let ctx!:CanvasRenderingContext2D;
  const map=canvasMap(512,1024,c=>{
    ctx=c;
    aftPanel(b,c);
    c.fillStyle="#475360";c.fillRect(0,0,512,384);
    const label=(text:string,u:number,v:number,size=12)=>{
      c.font="bold "+size+"px sans-serif";c.textAlign="center";
      c.fillStyle="#f2e9cd";c.fillText(text,u,v+size*.34);
    };
    const level=(a:number)=>192-1280*r*Math.sin(a);
    for(const [i,a] of gate.entries()){
      const v=level(a);
      label(i ? String(detents[i]):"UP",403,v,14);
      c.fillStyle="#eee5ce";c.fillRect(447,v-1,10,2);
      if(i===1 || i===5)c.fillRect(446,v-2,38,4);
    }
    label("FLAPS",398,39,11);
    label("SPEED",116,39,10);label("BRAKE",116,51,10);
    for(const [j,name] of ["DOWN","ARMED","FLT DET","UP"].entries()){
      const v=level([leverGates.down,leverGates.armed,leverGates.flight,leverGates.up][j]);
      label(name,137,v,10);
      c.fillStyle="#eee5ce";c.fillRect(44,v-1,22,2);
    }
    label("STAB",256,65);label("TRIM",256,79);
    label("NOSE DN",256,109,11);label("NOSE UP",256,289,11);
    for(const side of [-1,1]){
      const u=256+side*17;
      c.fillStyle="#719250";c.fillRect(u-7,169,14,44);
      for(let j=0;j<=14;j++){
        const v=level(.432-j*.062);
        const w=j%2 ? 6:14;
        c.fillStyle="#f5eedc";c.fillRect(u-w/2,v-1,w,2);
      }
    }
  });
  finish(root,face,printed(new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}),"pedestal"),"Control stand scales");
  // The two go-around gates straddle the lever slot.
  for(const i of [1,5])for(const z of [-.151,-.119]){
    b.addOwned(new T.BoxGeometry(.008,.009,.013).rotateZ(gate[i]),steel,point(gate[i],z,r+.003));
  }
  for(const a of [.88,-.88])for(const z of [-.165,-.069,0,.069,.165]){
    b.addOwned(new T.CylinderGeometry(.003,.003,.002,8).rotateZ(a),steel,point(a,z));
  }
  let last:boolean|undefined;
  return (s:Jet)=>{
    const gannet=tunedForGannet(s);
    if(last===gannet)return;
    last=gannet;
    tunePanel(ctx,gannet);
    map.needsUpdate=true;
  };
}

function trimSystem(root:T.Group,mat:T.Material){
  const wheels=model(),index=model();
  for(const side of [-1,1]){
    const z=.205*side;
    const hub:V=[0,0,z];
    wheels.addOwned(new T.TorusGeometry(.156,.012,8,48),rubber,hub);
    wheels.addOwned(new T.CylinderGeometry(.035,.035,.029,20).rotateX(Math.PI/2),rubber,hub);
    wheels.addOwned(new T.CylinderGeometry(.013,.013,.03,12).rotateX(Math.PI/2),steel,hub);
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2;
      wheels.span(rubber,[0,0,z],[.15*Math.cos(a),.15*Math.sin(a),z],.018);
      // The two white bands make motion visible against the dark rim.
      if(j%2===0)wheels.addOwned(new T.TorusGeometry(.156,.0127,8,6,.42).rotateZ(a+.16),paint,hub);
    }
    wheels.box(trim,[.105,0,z+side*.011],.085,.014,.009);
    wheels.box(rubber,[.096,0,z+side*.019],.06,.016,.012);
    const t=side*.013;
    index.faces("#ffba54",[[0,r+.004,t*1.93],[-.006,r+.004,t*.32],[.006,r+.004,t*.32]]);
  }
  const hub=finish(root,wheels.finish(),mat,"Stabilizer trim wheels");
  const pointers=finish(root,index.finish(),mat,"Stabilizer trim indicators");
  hub.position.set(x,y,0);
  pointers.position.copy(hub.position);
  // Follow the commanded trim in simulated time so a half-degree key
  // step turns the rim visibly. A new flight starts at its own setting.
  let last=-1,position=0,flight:Jet|undefined;
  return (s:Jet)=>{
    const dt=s.elapsed-last;
    if(s!==flight || dt<0)position=s.trim;
    else position+=clamp(s.trim-position,-3*dt,3*dt);
    last=s.elapsed;
    flight=s;
    hub.rotation.z=-position*2.25;
    pointers.rotation.z=.432-(6+position)*.062;
  };
}

function thrust(root:T.Group,mat:T.Material){
  const levers=place(root,[x,y,0],"Thrust levers");
  const main=model();
  const handles=[1,-1].map((side,i)=>{
    const z=.045*side;
    main.box(steel,[0,.17,z],.026,.094,.017);
    main.box(panel,[0,.213,z],.047,.056,.021);
    main.addOwned(new T.CylinderGeometry(.029,.029,.081,24).rotateX(Math.PI/2),handle,[0,.242,z]);
    main.addOwned(new T.CylinderGeometry(.021,.021,.004,16).rotateX(Math.PI/2),paint,[0,.242,z+.041*side]);
    main.addOwned(new T.CylinderGeometry(.009,.009,.006,12).rotateX(Math.PI/2),rubber,[0,.242,z+.045*side]);
    main.box("#b0aa93",[0,.27,z],.014,.001,.059);
    main.addOwned(new T.CylinderGeometry(.008,.008,.015,10).rotateX(Math.PI/2),rubber,[-.022,.199,z+side*.014]);
    main.addOwned(new T.CylinderGeometry(.011,.011,.026,12).rotateX(Math.PI/2),panel,[-.03,.207,z]);
    const lever=place(levers,[-.033,.207,z],"Reverse lever "+(i+1));
    const arm=model();
    arm.span(rubber,[0,0,0],[-.052,0,0],.018);
    arm.span(rubber,[-.052,0,0],[-.08,.027,0],.016);
    arm.addOwned(new T.CylinderGeometry(.014,.014,.07,14).rotateX(Math.PI/2),handle,[-.08,.027,0]);
    arm.box(steel,[-.021,.008,0],.019,.004,.012);
    finish(lever,arm.finish(),mat);
    return lever;
  });
  finish(levers,main.finish(),mat,"Forward thrust grips");
  return (s:Jet)=>{
    // The engine model also holds forward power at idle until stow.
    const locked=s.reverse || s.engines.some(e=>e.reverse>.08);
    levers.rotation.z=1.15*(locked ? 0:s.throttle)-.526;
    for(let i=0;i<2;i++)handles[i].rotation.z=-reverseHandle(s.engines[i].reverse);
  };
}

function secondary(root:T.Group,b:Builder,mat:T.Material){
  const handles=[1,-1].map(side=>{
    const flap=side<0;
    const arm=place(root,[x,y,side*.135],flap ? "Flap lever":"Speedbrake lever");
    const lever=model();
    lever.box(steel,[0,.166,0],.016,.091,.011);
    lever.box(trim,[0,.198,0],.026,.027,.016);
    if(flap){
      soft(lever,handle,[0,.214,0],.047,.032,.054,.006);
      lever.box(steel,[0,.23,0],.007,.001,.042);
    }else{
      soft(lever,rubber,[0,.22,0],.042,.044,.059,.007);
      for(const d of [-1,1])lever.box(paint,[d*.009,.242,0],.003,.001,.043);
    }
    finish(arm,lever.finish(),mat);
    return arm;
  });
  const aft=x+.19;
  b.box(panel,[aft,3.306,0],.161,.069,.365);
  for(const d of [-1,1])b.box(trim,[aft,3.342,d*.089],.151,.005,.006);
  const fuel=[1,-1].map((side,i)=>{
    const z=.043*side;
    b.box(rubber,[aft,3.343,z],.102,.006,.024);
    for(const d of [-1,1])b.box(steel,[aft+.049*d,3.346,z],.005,.005,.031);
    const knob=model();
    knob.box(steel,[0,.042,0],.013,.075,.011);
    knob.addOwned(new T.CylinderGeometry(.016,.014,.046,14).rotateX(Math.PI/2),handle,[0,.076,0]);
    const arm=finish(root,knob.finish(),mat,"Engine start lever "+(i+1));
    arm.position.set(aft,3.322,z);
    return arm;
  });
  pinBrake(b,aft);
  const brake=model();
  brake.box(steel,[0,.029,0],.014,.065,.014);
  soft(brake,rubber,[0,.064,0],.026,.025,.071,.007);
  brake.box("#de5146",[0,.076,0],.013,.002,.049);
  const latch=finish(root,brake.finish(),mat,"Parking brake lever");
  latch.position.set(aft+.012,3.324,.137);
  const light=new T.MeshBasicMaterial({color:"#ff3e22",toneMapped:false});
  const lamp=finish(root,new T.BoxGeometry(.014,.003,.03),light,"Parking brake light");
  lamp.position.set(aft-.052,3.348,.137);
  return (s:Jet)=>{
    handles[0].rotation.z=speedBrakeAngle(s);
    handles[1].rotation.z=flapHandleAngle(s.flaps);
    latch.position.y=s.brake ? 3.324:3.299;
    lamp.visible=s.brake;
    for(let i=0;i<2;i++)fuel[i].rotation.z=s.engines[i].enabled ? .442:-.442;
  };
}

function pinBrake(b:Builder,aft:number){
  b.box(rubber,[aft+.012,3.343,.137],.041,.007,.038);
  b.box(rubber,[aft-.052,3.344,.137],.02,.005,.039);
  for(const side of [-1,1]){
    const z=-.135+side*.019;
    b.box(rubber,[aft,3.344,z],.055,.006,.028);
    b.box(steel,[aft-.008,3.354,z],.012,.02,.011);
    b.box("#8e4239",[aft+.018,3.352,z],.022,.019,.027);
  }
}

export function controlStand(root:T.Group,b:Builder,mat:T.Material,printed:DeckPrinting){
  // Narrow the plinth here to leave both wheels free at their low point.
  soft(b,panel,[x,3.124,0],.556,.355,.36,.018);
  soft(b,panel,[-15.606,3.101,0],.387,.288,.295,.013);
  b.box(panel,[-15.593,3.069,0],.357,.212,.709);
  const pages=flightComputers(root);
  soft(b,panel,[-14.446,3.11,0],.872,.289,.616,.022);
  b.box(panel,[x,y+.039,0],.229,.086,.358);
  for(const side of [-1,1]){
    b.addOwned(new T.CylinderGeometry(.016,.016,.066,14).rotateX(Math.PI/2),steel,[x,y,side*.184]);
    b.box(trim,[x-.187,3.32,.16*side],.143,.061,.041);
  }
  const panelScales=tracks(root,b,printed);
  const trimWheels=trimSystem(root,mat),power=thrust(root,mat),handles=secondary(root,b,mat);
  return {pages,update(s:Jet){
    pages.update(s);
    panelScales(s);
    trimWheels(s);
    power(s);
    handles(s);
  }};
}
