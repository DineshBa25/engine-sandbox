import type {City} from "../../scenery";
import {characters} from "../../residents/geometry";
import {portraits} from "../../residents/portrait";
import {chef,seats} from "./plan";
import {flip,sear,serve,ready,raise,ramp,type Service} from "./service";

const skin="#d98b55",coal="#25242a",white="#fff2de",red="#bb2119",steel="#bcc9d2";
export function brigade(city:City){
  const m=characters(city,true);
  const face=portraits(m);
  const {ball,limb,tube,box,part}=m;
  function cook(index:number,z:number,t:number,elapsed:number){
    const playing=elapsed>=0 && elapsed<ready;
    const working=playing ? Math.sin(t*14):.44*Math.sin(t*2.21+z);
    const toss=Math.sin(Math.PI*ramp((elapsed-flip+.27)/.58));
    const finish=Math.sin(Math.PI*ramp((elapsed-serve+.097)/1.511));
    const heat=Math.sin(Math.PI*ramp((elapsed-sear)/1.16));
    const hip=.91+.012*Math.sin(t*2.64+index)-.086*finish;
    const head=hip+.737;
    const id=[32,123,221][index];
    const cloth=index===1 ? white:"#2d313a";
    const tie=index===1 ? red:"#d79b66";
    const trim=index===1 ? coal:white;
    m.anchor(chef-.083*finish,0,z,Math.PI,1);
    part(m.torso,cloth,0,hip,0,1.012,1,1);
    part(tube,skin,0,hip+.565,0,.139,.137,.135);
    face(id,t,head,skin,cloth,true,playing && elapsed<1,false,true);
    part(tube,cloth,0,head+.134,0,.294,.119,.305);
    part(tube,tie,0,head+.101,0,.297,.018,.314);
    for(let j=0;j<10;j++){
      const a=j*.62832;
      part(ball,cloth,Math.cos(a)*.094,head+.231,Math.sin(a)*.094,.154,.19,.155);
    }
    for(const d of [-1,1]){
      limb(tie,.025,hip+.543,d*.094,.145,hip+.429,0,.046);
      limb(tie,.132,hip+.431,0,.153,hip+.344,d*.046,.035);
      for(let j=0;j<4;j++)part(ball,trim,.137,hip+.119+j*.071,d*.063,.02,.022,.019);
      part(tube,coal,0,hip-.387,.102*d,.189,.83,.191);
      const y=hip+.46;
      part(ball,cloth,0,y-.02,d*.191,.169,.146,.175);
      const elbow=.143+finish*.12;
      const lift=(d<0 ? toss*.192:.033*working)+.129*heat;
      limb(cloth,0,y-.02,d*.191,elbow,hip+.198+lift,d*.328,.158);
      part(ball,cloth,elbow,hip+.191+lift,d*.328,.15,.128,.151);
      const x=.412+.298*finish,y2=1.146+lift+.031*working*d+raise(elapsed);
      const v=d*(.169+.055*working+.134*heat-.058*finish);
      limb(skin,elbow,hip+.192+lift,d*.328,x,y2,v,.088);
      limb(cloth,elbow-.029,hip+.197+lift,d*.328,elbow+.084,hip+.198+lift,d*.283,.123);
      part(ball,skin,x,y2,v,.123,.119,.095);
      part(ball,skin,x+.013,y2+.044,v-.039*d,.084,.047,.048);
      const tipX=.675+.298*finish,tipY=1.012+lift+.182*toss+raise(elapsed);
      const tipZ=v-.077*d;
      limb(coal,x-.089,y2+.05,v,x+.114,y2-.044,v,.036);
      limb(steel,x+.1,y2-.039,v,tipX-.05,tipY,tipZ,.017);
      part(box,steel,tipX,tipY,tipZ,.163,.012,.093,.43*toss);
    }
    part(box,coal,.083,hip-.122,0,.202,.361,.417);
    part(box,tie,.188,hip+.038,0,.012,.032,.39);
  }
  return (t:number,orders:Service[])=>{
    m.begin();
    seats.forEach((z,i)=>cook(i,z,t,orders[i].elapsed));
    m.finish();
  };
}
