import * as T from "three";
import {ring,turn,type Builder} from "../../highlands/interiors/decor";
import {charcoal,gold,ivory} from "../kit";

export type Palette={name:string;wall:string;wood:string;detail:string};
type Lettering=(title:string,x:number,y:number,z:number,width:number,height:number,rear?:boolean)=>void;

export function lanternPier(b:Builder,lit:Builder,x:number,z:number,style:Palette) {
  for(const y of [.646,4.716,4.89,5.016]){
    const size=y===4.89 ? 1.887:1.809;
    b.box(y===4.89 ? style.wood:gold,[x,y,z],size,.085,size);
  }
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
    function face(builder:Builder,color:string,d:number,u:number,y:number,w:number,h:number) {
      builder.add(new T.BoxGeometry(w,h,.041).rotateY(a),color,[x+d*s+u*c,y,z+d*c-u*s]);
    }
    face(b,style.wood,.714,0,2.685,1.412,3.986);
    for(const sign of [-1,1]){
      for(let j=0;j<4;j++)face(b,j===3 ? gold:style.detail,.753,sign*(.423+j*.076),2.688,.04,3.937);
    }
    face(b,gold,.745,0,2.689,.741,3.612);
    face(b,style.wall,.771,0,2.689,.687,3.552);
    face(lit,ivory,.813,0,2.689,.496,2.882);
    for(const y of [1.411,1.499,3.876,3.967])face(b,gold,.84,0,y,.624,.033);
  }
}

export function concierge(b:Builder,lit:Builder,{wood,detail,wall}:Palette) {
  const x=5.131;
  // The rings sit on a fluted stone screen, with a continuous diffuser
  // behind the battens so it reads the same from the rear entrance.
  b.box(detail,[x,2.654,15.72],4.357,5.038,.147);
  for(let j=0;j<19;j++)b.box(wood,[3.068+j*.231,2.577,15.72],.154,4.86,.248);
  for(const d of [-1,1]){
    for(const y of [.378,4.814])lit.box(ivory,[x,y,15.72+d*.143],4.376,.036,.049);
    for(let i=0;i<3;i++) {
      const u=x+(i-1)*1.057;
      b.add(new T.TorusGeometry(.729,.048,6,32),i===1 ? wall:gold,[u,2.945,15.72+d*(.217+.067*i)]);
      if(i===1)lit.add(new T.TorusGeometry(.592,.016,5,32),ivory,[u,2.945,15.72+d*.275]);
    }
    const u=x+d*2.047;
    b.box(gold,[u,4.122,13.461],.025,2.124,.028);
    turn(lit,ivory,[u,2.568,13.461],[[.192,0],[.192,.639],[.038,.67]],12);
    for(const y of [2.576,3.19])ring(b,gold,[u,y,13.461],.197,.028);
    b.box(gold,[x,.662+d*.038,12.893],3.862,.015,.04);
    for(let i=0;i<4;i++)b.box(detail,[x+d*(1.882+.072*i),.911,12.856],.035,.807,.05);
  }
  // Bell and a stack of room key sleeves.
  for(const y of [.286,4.907])b.box(gold,[x,y,15.72],4.442,.145,.311);
  turn(b,charcoal,[5.195,1.411,13.094],[[.139,0],[.139,.04],[0,.046]]);
  turn(b,gold,[5.195,1.45,13.094],[[.121,0],[.109,.072],[.051,.107],[.012,.108],[.015,.16],[0,.16]]);
  b.add(new T.SphereGeometry(.023,10,6),charcoal,[5.195,1.606,13.094]);
  for(let i=0;i<4;i++)b.add(new T.BoxGeometry(.242,.024,.149).rotateY(i*.11),i===3 ? detail:ivory,[3.624,1.414+i*.024,13.277]);
}

export function liftCab(b:Builder,lit:Builder,style:Palette,letters:Lettering,name:string,destination:string,storeys:string) {
  const {wood,detail,wall}=style;
  for(const s of [-1,1]){
    b.box(gold,[s*1.358,1.731,11.391],.194,3.16,.116);
    lit.box(ivory,[s*1.36,1.731,11.326],.053,3.16,.038);
    for(let j=0;j<6;j++)b.box(j===2 ? gold:detail,[s*(1.472+.053*j),2.57,11.469],.024,4.744,.176);
    // The lift return walls are seen up close from the gallery.
    for(let i=0;i<3;i++)b.box(i===1 ? detail:gold,[s*1.792,2.57,11.682+i*.395],.048,4.951,.041);
    for(const y of [.274,3.506,4.908]){
      b.box(gold,[s*1.8,y,12.073],.067,.061,1.143);
    }
    lit.box(ivory,[s*1.541,2.526,12.704],.036,4.344,.028);
  }
  for(const y of [.274,3.506,4.908])b.box(gold,[0,y,12.678],3.678,.059,.134);
  b.box(detail,[0,3.573,11.422],3.607,.806,.204);
  b.box(gold,[0,3.539,11.289],3.629,.686,.097);
  b.box(wood,[0,3.539,11.214],3.427,.591,.069);
  letters(destination,0,3.554,11.165,3.21,.504);
  lit.box(ivory,[0,3.163,11.238],2.657,.038,.046);
  for(let j=-8;j<=8;j++){
    const h=.282+.752*Math.cos(j*.197);
    b.box(Math.abs(j)%3 ? wall:gold,[j*.17,4.042+h/2,11.438],.098,h,.151);
  }
  b.box(gold,[-1.553,1.44,11.191],.229,.573,.056);
  b.box(charcoal,[-1.553,1.44,11.158],.203,.546,.029);
  for(const s of [-1,1]){
    const y=1.44+s*.098;
    b.add(new T.TorusGeometry(.049,.014,6,14),gold,[-1.553,y,11.134]);
    lit.add(new T.CircleGeometry(.035,16).rotateY(Math.PI),s===1 ? "#adffcc":ivory,[-1.553,y,11.131]);
  }
  b.box(detail,[0,2.103,12.693],2.916,2.468,.125);
  b.box(gold,[0,2.103,12.75],2.784,2.38,.115);
  b.box(wood,[0,2.103,12.806],2.715,2.309,.064);
  letters(name,0,2.787,12.851,2.472,.428,true);
  letters(storeys,0,2.064,12.851,2.439,.404,true);
  letters("LIFT   /   OTHER SIDE",0,1.401,12.851,2.243,.378,true);
  for(const y of [1.738,2.434])b.box(gold,[0,y,12.847],1.62,.026,.039);
}
