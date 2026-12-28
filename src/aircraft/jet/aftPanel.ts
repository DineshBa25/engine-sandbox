import * as T from "three";
import type {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {steel,type V} from "./shape";

type Brush=CanvasRenderingContext2D;
const ink="#121923",text="#ffefd2",cap="#c1bba7",slate="#515e6b";
const mm=.001125,top=3.265;
const point=(u:number,v:number,h=0):V=>[-14.81+mm*v,top+h,(256-u)*mm];

export const lightPosition=point(86,524,.004);

// Three radio racks aft of the start levers. Face printing uses the
// lower 640 rows of the control stand map. Coordinates run aft and
// starboard in the same units for the printed plates and raised parts.
export function aftPanel(b:ReturnType<typeof model>,c:Brush){
  c.save();c.translate(0,384);
  const box=(color:string,u:number,v:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(u-w/2,v-h/2,w,h);
  };
  const label=(name:string,u:number,v:number,size=9)=>{
    c.font="bold "+size+"px sans-serif";c.textAlign="center";c.fillStyle=text;
    c.fillText(name,u,v+size*.34);
  };
  const plate=(u:number,v:number,w:number,h:number)=>{
    box(slate,u,v,w-4,h-4);
    for(const i of [-1,1])for(const j of [-1,1]){
      const a=u+i*(w/2-9),d=v+j*(h/2-9);
      box(ink,a,d,5,5);box("#abb1b7",a,d,3,1);
    }
  };
  function knob(u:number,v:number,r=10){
    b.addOwned(new T.CylinderGeometry(mm*r,mm*(r+1),.008,12),ink,point(u,v,.004));
    b.addOwned(new T.CylinderGeometry(mm*r*.72,mm*r*.78,.011,12),cap,point(u,v,.012));
    b.box(ink,point(u,v-r*.34,.018),r*mm*.58,.001,.002);
  }
  function key(u:number,v:number,lit=false){
    b.box(ink,point(u,v,.003),.012,.006,.017);
    b.box(lit ? "#75d9ac":"#8a9397",point(u,v,.0065),.003,.001,.008);
  }
  b.box(ink,point(256,320,-.006),.733,.011,.586);
  box(ink,256,320,512,640);
  // Engine and APU fire handles sit behind the fuel levers.
  plate(256,63,334,126);
  label("FIRE  PROTECTION",256,13,10);
  for(const [i,name] of ["1","APU","2"].entries()){
    const u=166+i*90;
    label(name,u,31,12);
    for(const dir of [-1,1]){
      b.box(ink,point(u+dir*32,61,.01),.049,.021,.005);
      b.box(steel,point(u+dir*19,61,.012),.01,.024,.008);
      key(u+dir*12,105);
    }
    soft(b,"#a62c26",point(u,61,.028),.034,.019,.061,.005);
    b.box("#f19874",point(u,61,.038),.002,.001,.044);
  }
  for(const u of [44,468]){
    plate(u,63,86,126);label("TEST",u,22);
    knob(u,53,12);key(u,93);
  }
  for(const [i,u] of [86,426].entries()){
    // Paired active/standby windows with a transfer switch and a
    // coarse/fine tuner. The audio selectors sit immediately below.
    for(const [j,v] of [126,224].entries()){
      plate(u,v+49,170,98);
      label((j ? "NAV ":"VHF ")+(i+1),u,v+12,10);
      label("ACTIVE",u-42,v+22,8);label("STANDBY",u+42,v+22,8);
      key(u,v+40);knob(u+46,v+74,13);knob(u-48,v+74,9);
      label(j ? "TEST":"PANEL",u,v+80);
    }
    plate(u,400,170,156);
    for(const [j,name] of ["VHF 1","VHF 2","HF","FLT","CAB"].entries()){
      const col=u-55+j*27;
      label(name,col,342,8);
      key(col,359,i===j);
      for(const v of [384,415,446])knob(col,v,7);
    }
    label("AUDIO SELECT",u,467);
    plate(u,524,170,92);
    // The installed pedestal dimmers cover the left plate. The right is a blank.
    plate(u,605,170,70);label(i ? "FLT DECK DOOR":"CALL",u,585);
    for(const j of [-1,0,1])key(u+36*j,610);
  }
  plate(256,190,168,128);label("CARGO FIRE",256,143);
  for(const i of [-1,1]){
    const u=256+i*35;
    label(i<0 ? "FWD":"AFT",u,164);
    b.box(ink,point(u,184,.004),.025,.008,.028);
    b.box("#803531",point(u,184,.01),.016,.006,.019);
    key(u,224);
  }
  plate(256,315,168,122);label("ATC   /   TCAS",256,269);
  box(ink,256,298,66,24);
  c.fillStyle="#ffab5e";c.font="bold 20px monospace";c.fillText("3146",256,305);
  for(const u of [203,309]){knob(u,298);knob(u,344,14);}
  label("IDENT",256,359);key(256,339);
  plate(256,427,168,102);label("RUDDER TRIM",256,393);
  for(let i=-6;i<=6;i++)box(text,256+i*8,411,2,i%3===0 ? 10:5);
  knob(256,445,16);
  plate(256,559,168,162);label("AILERON TRIM",256,496);
  for(const u of [236,276]){
    b.box(ink,point(u,535,.002),.048,.005,.024);
    b.box(steel,point(u,535,.012),.01,.022,.009);
    b.box(cap,point(u,535,.023),.011,.012,.022);
  }
  label("LEFT",206,535);label("RIGHT",307,535);
  for(const u of [206,256,306])knob(u,599,11);
  c.restore();
}

// Fictional local frequencies. Both NAV heads follow the destination
// used by the flight computers. These are readouts, not voice radios.
export function tunePanel(c:Brush,gannet:boolean){
  c.save();c.translate(0,384);c.textAlign="center";
  for(const base of [86,426]){
    for(const [v,port,bay] of [[166,"118.300","120.650"],[264,"110.50","109.90"]] as const){
      for(const side of [-1,1]){
        const u=base+side*42;
        c.fillStyle=ink;c.fillRect(u-33,v-12,66,24);
        c.fillStyle="#ffb870";c.font="bold 14px monospace";
        c.fillText((side<0)===gannet ? bay:port,u,v+5);
      }
    }
  }
  c.restore();
}

export const panelCorners=[point(0,0),point(0,640),point(512,0),point(512,640)];
