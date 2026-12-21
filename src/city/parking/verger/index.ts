import type {Group} from "three";
import type {Pose} from "../../plan";
import type {City} from "../../scenery";
import type {Encounter} from "../../sidewalks";
import {crowd} from "../../people";
import {steamPlume} from "../../steam";
import {kit} from "../kit";
import {local,orchard,verger} from "../sites";
import {counter,tables,spot,height,sweets,teacup} from "./plan";
import {salon,cases} from "./architecture";
import {dining,garden} from "./garden";
import {pastryCart} from "./pastry";

function build(city:City){
  const k=kit(orchard,orchard.levels);
  salon(k);
  cases(k);
  dining(k);
  garden(k);
  const pastry=pastryCart(k);
  const root=k.finish(`
    {
      vec3 p=deckPoint;
      float day=exp(-.281*pow(abs(abs(p.z)-6.93),2.));
      vec2 axis=vec2(abs(p.x-5.675)-2.305,abs(p.z)-3.68);
      float table=exp(-.689*dot(axis,axis));
      vec2 seat=vec2(abs(axis.x)-1.052,axis.y);
      float chair=exp(-4.6*dot(seat,seat));
      float wall=min(min(p.x,abs(counterX-p.x)),abs(6.19-abs(p.z)));
      float tile=1.-smoothstep(.015,.031,p.y);
      vec2 lattice=fract(mat2(.721,-.721,.721,.721)*p.xz*1.57)-.5;
      vec2 delta=abs(lattice);
      float stamp=1.-smoothstep(.148,.173,delta.x+delta.y);
      float border=1.-smoothstep(.033,.049,abs(max(delta.x,delta.y)-.415));
      float grout=smoothstep(.467,.491,max(delta.x,delta.y));
      vec3 porcelain=mix(vec3(.681,.578,.435),vec3(.243,.103,.071),.32*border+grout*.41);
      porcelain=mix(porcelain,vec3(.026,.118,.099),stamp);
      float edge=abs(abs(p.z)-1.868);
      porcelain=mix(porcelain,vec3(.047,.174,.134),1.-smoothstep(.113,.129,edge));
      vec2 root=vec2(mod(p.x+.776,4.33)-2.165,abs(p.z)-5.66);
      float plant=exp(-1.69*dot(root,root));
      porcelain*=1.-.299*exp(-3.7*abs(wall));
      diffuseColor.rgb=mix(diffuseColor.rgb,porcelain*(1.-.86*table-.766*plant)*(1.-.65*chair),tile);
      float grain=sin(p.y*14.+17.*p.z+.183*sin(p.x*41.));
      float warm=exp(-.21*pow(abs(p.x-11.542),2.));
      float pool=exp(-.91*pow(abs(mod(p.x-.704,3.848)-1.924),2.)-.55*p.z*p.z);
      diffuseColor.rgb*=.786+.29*pool+.19*warm+.043*grain;
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.876,.686)*(.24+.53*pool+.611*day+.263*warm)+vec3(.21,.123,.14));
      totalEmissiveRadiance+=vec3(.079,.104,.076)*day*tile+.036*vec3(.96,.561,.354)*pool;
    }
  `,{counterX:{value:counter}});
  root.name="Orchard House / Le Verger";
  root.rotation.y=0;
  root.position.set(verger.entry,0,verger.centre);
  const staff=crowd({...city,world:root},true);
  const steam=steamPlume(.55);
  steam.material.uniforms.heat.value=.91;
  root.add(steam);
  function plate(table:typeof tables[number]|undefined,index:number,t:number){
    pastry(table,index);
    steam.visible=!!table;
    if(!table)return;
    const cup=teacup(table);
    steam.position.set(cup.x,.968,cup.z);
    steam.material.uniforms.seconds.value=t;
  }
  let last=-1;
  function serve(t:number,selected:number){
    const frame=Math.floor(t*20);
    if(frame===last)return;
    last=frame;
    staff.begin();
    for(const sign of [-1,1]){
      staff.draw({id:sign<0 ? 236:361,x:12.967,z:sign*(1.633+.68*Math.sin(t*.427+sign)),height:.093,walking:false,
        barista:true,serving:sign*(selected-1)>0 ? .63+.364*Math.sin(t*1.43):undefined,
        facing:Math.PI,sheltered:true},t,true);
    }
    staff.finish();
  }
  return {root,plate,serve};
}

export function winterGarden(city:City){
  let room:ReturnType<typeof build>|undefined;
  let order=1,table:number|undefined;
  function update(floor?:Group,p?:Pose,t=0){
    if(!floor)room=undefined;
    if(!floor || !p || Math.abs(p.height-height)>.468){
      if(room)room.root.visible=false;
      table=undefined;
      order=1;
      return;
    }
    if(!room){
      room=build(city);
      floor.add(room.root);
    }
    room.root.visible=true;
    room.serve(t,order);
    room.plate(table===undefined ? undefined:tables[table],order,t);
  }
  function prompt(p:Pose):Encounter|undefined{
    if(Math.abs(p.height-height)>.31)return;
    const {u,v}=local(orchard,p.x,p.z),x=u-verger.entry,z=v-verger.centre;
    if(x<.36 || Math.abs(z)>verger.half)return;
    if(x>counter-2.407 && Math.abs(z)<4.22){
      const i=Math.abs(z)<1.292 ? 1:z<0 ? 0:2,item=sweets[i];
      return {...spot(counter,item.v),name:"Le Verger / "+item.name,line:item.detail,action:"Order "+item.name,reply:"",
        use:()=>{
          table=undefined;
          order=i;
          return item.name+" / Choose any garden table for tea.";
        }};
    }
    const i=tables.findIndex(a=>Math.abs(x-a.x)<1.847 && Math.abs(z-a.z)<2.381);
    if(i===-1)return;
    const a=tables[i],stool=spot(a.x-1.047,a.z);
    const name="Le Verger / Table "+(i+1);
    const service=()=>{
      const next=table===i ? (order+1)%sweets.length:order;
      const item=sweets[next];
      return {line:table===i ? sweets[order].name+" / Try another pastry":"Afternoon tea for one.",
        action:"Serve "+item.name,use:()=>{
          order=next;table=i;
          return item.name+" / "+item.detail;
        }};
    };
    return {...stool,name,line:"Afternoon tea with "+sweets[order].name,action:"Sit for tea",reply:"",
      place:{name,stool,heading:-Math.PI/2,pitch:-.475,service,cup:{...spot(a.x+.337,a.z),y:height+.834}}};
  }
  return {update,prompt};
}
