import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {model} from "../../harbor/model";
import {soft} from "../interiors/decor";
import {hanger} from "./line";

export const wine="#b9242c",cream="#ffeaba",dark="#1a2831",gold="#ce9557",steel="#496578";
export const glow="#ffde84";

function crest(){
  const map=canvasMap(768,128,c=>{
    c.fillStyle=wine;c.fillRect(0,0,768,128);
    c.lineWidth=3;c.strokeStyle=cream;c.strokeRect(10,10,748,108);
    c.fillStyle=cream;c.textAlign="center";c.font="bold 62px Georgia,serif";
    c.fillText("ALDER  EXPRESS",384,86,704);
  });
  return new T.MeshBasicMaterial({map});
}
export function cabin(){
  const car=new T.Group();
  const b=model(),lit=model(),glass=model();
  // Origin is at the cabin floor. Keep the hanger articulated at rope height.
  soft(b,wine,[0,.252,0],4.477,.577,3.223,.19);
  for(const s of [-1,1]){
    soft(b,wine,[s*1.753,2.761,0],1.041,.292,3.261,.121);
    soft(b,cream,[s*1.753,2.597,0],.961,.082,3.13,.034);
    for(const u of [-1.31,1.31])lit.box(glow,[u,2.535,s*.778],.039,.035,1.524);
    b.box(wine,[0,2.76,s*1.425],2.665,.231,.387);
    b.box(dark,[0,2.615,s*1.297],2.665,.173,.187);
    glass.box("#749fb8",[0,2.722,s*.641],2.593,.041,1.285);
  }
  b.box(steel,[0,2.961,0],3.25,.115,.896);
  const grip=hanger+.52;
  b.box(dark,[0,grip,0],1.26,.138,.213);
  for(const d of [-1,1]){
    b.span(dark,[d*1.28,2.98,0],[d*.31,grip,0],.151);
    b.box(gold,[.52*d,grip,0],.146,.23,.295);
    b.box(steel,[0,3.047,d*.35],3.213,.091,.089);
  }
  for(let j=-7;j<=7;j++)b.box(j%3 ? "#a3683b":"#b67948",[.28*j,.527,0],.276,.043,2.978);
  const badge=crest();
  for(const s of [-1,1]){
    const z=s*1.559,x=s*2.166;
    b.box(cream,[0,.506,z],4.326,.081,.149);
    b.box(cream,[x,.506,0],.149,.081,3.151);
    b.box(dark,[0,.616,z],4.37,.145,.118);
    b.box(dark,[x,.616,0],.139,.145,3.092);
    b.box(dark,[0,2.49,z],4.37,.165,.118);
    b.box(dark,[x,2.49,0],.139,.165,3.092);
    glass.box("#729fb3",[0,1.547,z],4.292,1.823,.023);
    glass.box("#729fb3",[x,1.547,0],.023,1.823,3.075);
    b.box(gold,[s*1.985,.928,0],.054,.049,3.071);
    b.box(gold,[0,1.014,s*1.437],4.312,.046,.054);
    for(const d of [-1,1]){
      b.box(dark,[d*2.138,1.562,z],.136,2.072,.112);
      b.box(wine,[d*2.157,1.551,z+s*.046],.072,2.117,.061);
      b.box(dark,[d*.782,1.552,z],.078,1.965,.107);
      b.box(gold,[d*.782,1.869,z-s*.071],.041,.323,.051);
      b.box(steel,[d*.7,.69,z-s*.046],.041,.766,.074);
      lit.box(glow,[d*2.24,.286,.996*s],.029,.163,.246);
      b.box(dark,[d*2.068,.927,z-s*.069],.271,.056,.064);
      soft(b,"#19514e",[d*1.488,.722,s*1.18],1.154,.302,.545,.092);
      soft(b,"#256868",[d*1.488,1.034,s*1.368],1.144,.517,.131,.058);
    }
    lit.box(glow,[0,2.537,s*1.252],3.879,.04,.051);
    lit.box(glow,[s*1.883,2.534,0],.063,.048,2.347);
    for(let i=0;i<5;i++)b.box("#ad744c",[s*(1.411+i*.086),2.551,0],.046,.031,2.398);
    const sign=new T.Mesh(new T.PlaneGeometry(1.542,.257),badge);
    sign.position.set(s*2.246,.276,0);
    sign.rotation.y=s*Math.PI/2;
    car.add(sign);
  }
  car.add(new T.Mesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.383})),
    new T.Mesh(lit.finish(),new T.MeshBasicMaterial({vertexColors:true})),
    new T.Mesh(glass.finish(),new T.MeshStandardMaterial({vertexColors:true,transparent:true,
      opacity:.136,roughness:.19,depthWrite:false})));
  for(const child of car.children)child.position.y-=.55;
  return car;
}
