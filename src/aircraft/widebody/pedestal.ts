import * as T from "three";
import {model} from "../../city/harbor/model";
import {canvasMap,mesh} from "../geometry";
import {flush,place} from "../jet/shape";
import type {Circuit} from "./circuit";
import {inboard} from "./fan";
import {edge,fascia,ivory,round,rubber,trim} from "./panel";

// The top of each handle is closer to the eye than the placard.
// Its shorter arc projects onto the full scale in the overhead view.
export const quadrant={brake:-.165,flap:.17,start:-.295,length:.164,gripTravel:.126};
const gripRadius=.145,flapRadius=.131;
const middle=quadrant.start+quadrant.length/2;

export function pedestal(parent:T.Object3D,paint:T.Material){
  const root=place(parent,[0,-.834,0],"Centre pedestal");
  const b=model();
  const key=(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>
    b.addOwned(flush(new T.BoxGeometry(w,h,d)),color,[x,y,z]);
  round(b,trim,[0,-.253,-.107],[.597,.49,1.146],.027);
  round(b,fascia,[0,-.016,-.112],[.576,.031,1.113],.009);
  const map=canvasMap(888,1728,c=>{
    c.scale(1600,1600);c.translate(.2775,.65);
    c.fillStyle="#333f51";c.fillRect(-.2775,-.65,.555,1.08);
    c.lineWidth=.0014;c.strokeStyle="#9faeb8";
    c.textBaseline="middle";c.textAlign="center";
    function label(name:string,x:number,z:number,size=.011){
      c.font="bold 18px sans-serif";c.fillStyle="#e9e1ca";
      c.save();c.translate(x,z);c.scale(size/18,size/18);c.fillText(name,0,0);c.restore();
    }
    c.strokeRect(-.211,-.363,.422,.269);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.066;
      label("ENG "+(i+1),x,-.061,.014);
      label("ON",x,-.04);label("OFF",x,.066);
      c.strokeRect(x-.031,-.075,.062,.155);
    }
    for(const side of [-1,1]){
      const x=side<0 ? quadrant.brake:quadrant.flap;
      label(side<0 ? "SPD BRK":"FLAPS",x,-.346,.012);
      for(let i=0;i<5;i++){
        const z=quadrant.start+i*quadrant.length/4;
        label(side<0 ? ["RET","","½","","FULL"][i]:["0","1","2","3","FULL"][i],side*.198,z,i===4 ? .009:.012);
        c.fillRect(x+.009*side,z,.011*side,.002);
      }
      c.strokeRect(side*.22-.044,-.078,.088,.194);
      label(side<0 ? "RMP 1":"RMP 2",side*.22,-.063);
      label(side<0 ? "CAPT":"F/O",side*.18,.153);
      label(side<0 ? "KCCU 1":"KCCU 2",side*.18,.332);
    }
    label("ENGINE MASTER",0,.1,.014);
    label("PARK BRK",0,.162);
    label("OFF      ON",0,.188,.009);
    label("T.O    /    GA",0,-.328,.009);
    label("IDLE",0,-.117);
    label("SYSTEM DISPLAY",0,-.586,.014);
    label("ALL     CLR     STS     RCL",0,-.392);
    for(let i=0;i<4;i++)label(["ENG","BLEED","ELEC","FUEL"][i],(i-1.5)*.053,-.546,.01);
  });
  const legends=new T.MeshBasicMaterial({map,toneMapped:false});
  const plate=mesh(root,new T.PlaneGeometry(.555,1.08),legends,[0,.001,-.11]);
  plate.rotation.x=-Math.PI/2;
  const masters:T.Mesh[]=[],levers:T.Mesh[]=[],catches:T.Mesh[]=[];
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.066;
    b.box(rubber,[x,.003,-.217],.02,.005,.177);
    for(const sign of [-1,1]){
      b.box(edge,[x+.013*sign,.004,-.217],.003,.003,.18);
      b.box(rubber,[x+.019*sign,.006,.009],.008,.011,.076);
    }
    key(rubber,x,.004,.009,.018,.006,.072);
    const handle=model();
    handle.box(edge,[0,.096,0],.019,.148,.034);
    round(handle,rubber,[0,.173,0],[.064,.045,.072],.014);
    round(handle,trim,[0,.196,0],[.061,.011,.059]);
    handle.box(ivory,[0,.202,0],.009,.002,.043);
    if(i===0 || i===3)handle.addOwned(new T.CylinderGeometry(.009,.009,.008,12).rotateZ(Math.PI/2),
      "#cb4730",[i ? .034:-.034,.173,0]);
    const lever=mesh(root,handle.finish(),paint,[x,-.045,-.22]);
    levers.push(lever);
    if(inboard(i)){
      handle.box(rubber,[0,0,-.017],.027,.015,.041);
      round(handle,edge,[0,0,-.038],[.056,.019,.013],.004);
      handle.box(ivory,[0,.0096,-.038],.038,.001,.004);
      const trigger=mesh(lever,handle.finish(),paint,[0,.149,-.029]);
      trigger.name="Engine "+(i+1)+" reverse catch";
      catches.push(trigger);
    }
    handle.box(edge,[0,.02,0],.012,.043,.014);
    round(handle,rubber,[0,.041,0],[.046,.027,.027]);
    handle.box(ivory,[0,.055,0],.029,.002,.006);
    const master=mesh(root,handle.finish(),paint,[x,.007,.01]);
    master.name="Engine "+(i+1)+" master";
    masters.push(master);
  }
  const lights=masters.map((m)=>{
    const color=new T.MeshBasicMaterial({toneMapped:false});
    const lamp=mesh(root,new T.PlaneGeometry(.036,.005),color,[m.position.x,.002,-.051]);
    lamp.rotation.x=-Math.PI/2;
    return color;
  });
  const flap=model();
  // Clear the disconnect button of engine four at every setting.
  flap.box(edge,[0,.074,0],.012,.104,.016);
  round(flap,rubber,[0,.113,0],[.027,.014,.022],.003);
  round(flap,ivory,[0,flapRadius,0],[.053,.033,.042],.008);
  flap.box(trim,[0,flapRadius+.017,0],.031,.003,.005);
  const selector=mesh(root,flap.finish(),paint,[quadrant.flap,-.043,middle]);
  selector.name="Slat and flap lever";
  for(let side=-1;side<=1;side+=2){
    const x=side<0 ? quadrant.brake:quadrant.flap;
    b.box(rubber,[x,.003,middle],.017,.003,.177);
    for(const edgeSide of [-1,1])b.box(edge,[x+edgeSide*.009,.004,middle],.002,.004,.178);
    b.box(edge,[side*.283,.003,-.11],.005,.005,1.09);
    b.box(rubber,[side*.222,.008,-.017],.074,.012,.045);
    for(let i=0;i<3;i++)key("#e9ab5c",side*.222,.015,-.031+i*.012,.052,.002,.003);
    for(let i=0;i<9;i++){
      b.addOwned(new T.CylinderGeometry(.003,.003,.003,6),edge,[side*.269,.002,-.626+i*.121]);
      b.box(trim,[side*.235,.004,-.301+i*.023],.046,.01,.017);
      b.box(edge,[side*.235,.011,-.301+i*.023],.016,.004,.004);
      key(trim,side*.22+(i%3-1)*.021,.011,.032+Math.floor(i/3)*.022,.018,.02,.019);
    }
    for(let row=0;row<5;row++)for(let k=0;k<8;k++){
      const x=side*.174+(k-3.5)*.022,z=.183+row*.024;
      b.box(rubber,[x,.006,z],.019,.015,.022);
      b.box(edge,[x,.014,z],.006,.002,.005);
    }
    round(b,rubber,[side*.175,.021,.389],[.118,.035,.061],.014);
    for(let i=0;i<3;i++){
      const z=-.553+i*.074;
      b.addOwned(flush(new T.CylinderGeometry(.021,.024,.023,16)),rubber,[side*.202,.011,z]);
      b.addOwned(new T.CylinderGeometry(.016,.016,.016,16),edge,[side*.202,.026,z]);
      b.box(ivory,[side*.202,.035,z],.004,.002,.021);
    }
  }
  for(let row=0;row<4;row++)for(let i=0;i<4;i++){
    const x=(i-1.5)*.053,z=-.52+row*.034;
    key(trim,x,.009,z,.043,.016,.028);
    key(row===0 && i===0 ? "#67cfbc":edge,x,.018,z,.023,.002,.004);
  }
  // Keep the grip and its travel clear of the outer thrust lever and
  // disconnect button. The shaft pivots below the slotted plate.
  const speed=model();
  speed.box(edge,[0,.091,0],.011,.107,.012);
  speed.box(rubber,[0,.119,0],.016,.036,.017);
  round(speed,rubber,[0,gripRadius,0],[.043,.033,.039],.009);
  round(speed,trim,[0,gripRadius+.016,0],[.036,.005,.027],.002);
  speed.box(ivory,[0,gripRadius+.019,0],.024,.0015,.005);
  const brake=mesh(root,speed.finish(),paint,[quadrant.brake,-.058,middle]);
  brake.name="Speed brake lever";
  b.addOwned(flush(new T.CylinderGeometry(.042,.049,.021,16)),rubber,[0,.01,.237]);
  mesh(root,b.finish(),paint);
  round(b,trim,[0,0,0],[.076,.041,.031]);
  for(let i=0;i<5;i++)b.box("#eda443",[(i-2)*.014,.021,0],.007,.001,.026);
  const park=mesh(root,b.finish(),paint,[0,.036,.237]);
  return {masters,brake,selector,levers,update(s:Circuit,night:number){
    legends.color.setScalar(1-.28*night);
    // Guided power demand moves the levers first, then the fans catch up.
    for(const trigger of catches)trigger.rotation.x=s.reverseSelected ? 1.09:0;
    for(let i=0;i<4;i++){
      levers[i].rotation.x=s.reverseSelected && inboard(i) ? .445+.17*s.reversePower:.41-.83*s.lever;
      masters[i].rotation.x=s.started[i] ? -.63:.63;
      lights[i].color.setHex(!s.started[i] ? 0x1d2933:s.n1[i]<21 ? 0xffae32:0x6affe0);
    }
    const handle=s.highLift.handle;
    selector.rotation.x=Math.asin((handle/4-.5)*quadrant.gripTravel/flapRadius);
    selector.position.y=-.043+.011*Math.min(1,Math.abs(s.highLift.lever-handle)*3);
    const position=s.controls.brakeLever;
    brake.rotation.x=Math.asin((position-.5)*quadrant.gripTravel/gripRadius);
    const armed=s.manual ? s.manual.armed:s.phase==="final" || s.phase==="flare" || s.phase==="land";
    brake.position.y=-.058+(armed ? .015*Math.max(0,1-5*position):0);
    park.rotation.y=s.parkBrake ? Math.PI/2:0;
  }};
}
