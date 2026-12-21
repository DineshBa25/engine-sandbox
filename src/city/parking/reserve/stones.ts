import * as T from "three";
import {model} from "../../harbor/model";
import {gold} from "../kit";
import {iris,stones} from "./plan";

type V=[number,number,number];
const tau=Math.PI*2;
function jewel(color:string,count:number,depth:number) {
  const b=model();
  const at=(i:number,r:number,y:number):V=>[r*Math.cos(i*tau/count),y,depth*r*Math.sin(i*tau/count)];
  for(let j=0;j<count;j++){
    const a=at(j,.396,.144),p=at(j+1,.396,.144),low=at(j+.5,.277,-.203);
    const mid=at(j,.408,.059),next=at(j+1,.408,.059);
    const l=at(j-.5,.219,.327),r=at(j+.5,.219,.327);
    const tint=(s:number)=>"#"+new T.Color(color).multiplyScalar(s).getHexString();
    b.faces(tint(.325),[a,p,mid,mid,p,next]);
    b.faces(tint(j%2 ? .428:.911),[mid,next,low,low,next,at(j+1.5,.277,-.203)]);
    b.faces(color,[low,at(j+1.5,.277,-.203),[0,-.415,0]]);
    b.faces(tint(j%2 ? 1.366:.719),[a,p,r]);
    b.faces(j%5 ? tint(.984):"#b6e7f6",[a,l,r]);
    b.faces(j%2 ? color:tint(1.247),[l,r,[0,.333,0]]);
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.093,metalness:.214,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec3 r=reflect(normalize(vViewPosition),normalize(vNormal));
      float line=pow(.5+.5*sin(r.x*13.+r.y*4.+r.z*7.),10.);
      float cut=pow(.5+.5*cos(r.x*6.-r.z*11.),9.);
      float glint=pow(abs(dot(r,normalize(vec3(.83,.45,.26)))),83.);
      totalEmissiveRadiance+=diffuseColor.rgb*(.42+.82*cut+.74*line)+vec3(.82,.98,1.)*(glint+.43*cut*line);
    `);
  };
  return new T.Mesh(b.finish(),mat);
}

export function installGems(root:T.Group){
  const cuts=stones.map((g,i)=>{
    const obj=jewel(g.color,g.sides,g.depth);
    obj.name=g.name;
    obj.position.set(g.x,1.716,g.z);
    obj.rotation.y=i*2.4;
    root.add(obj);
    return obj;
  });
  const center=jewel("#54f1cb",16,1);
  center.name="Alder Reserve / North Star";
  center.position.set(iris.x,1.894,0);
  center.scale.setScalar(1.759);
  root.add(center);
  const bands=[.814,1.023,1.297].map((r,j)=>{
    const circle=model();
    circle.add(new T.TorusGeometry(r,.031,8,64),gold,[0,0,0]);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      circle.add(new T.OctahedronGeometry(i%6 ? .051:.092),i%6 ? "#fff5bc":"#58dbc2",[r*Math.cos(a),r*Math.sin(a),0]);
    }
    const obj=new T.Mesh(circle.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.23,emissive:"#704926",emissiveIntensity:.38}));
    root.add(obj);
    obj.position.copy(center.position);
    obj.name="Alder Reserve / orbit "+j;
    return obj;
  });
  for(const sign of [-1,1]){
    const needle=new T.Mesh(new T.ConeGeometry(.131,.493,12),new T.MeshStandardMaterial({color:gold}));
    needle.position.set(iris.x,1.149,sign*.342);
    root.add(needle);
  }
  return (time:number,spin:number,rotate:number[])=>{
    cuts.forEach((obj,i)=>{obj.rotation.y=2.4*i+rotate[i];});
    center.rotation.y=spin;
    center.position.y=1.911+.059*Math.sin(time*1.16);
    bands.forEach((obj,i)=>{
      obj.rotation.set(1.57+(i+1)*.154+.283*Math.sin(spin+i*2.1),i*1.33+spin,spin*(i+1)*.52,"YXZ");
    });
  };
}
