import * as T from "three";
import type {City} from "../scenery";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {signs} from "../parking/kit";
import type {Hotel} from "../parking/hotels";
import type {Encounter} from "../sidewalks";

const palettes={
  amber:{wood:"#653c2a",oak:"#aa6845",fabric:"#317067",dark:"#193938",stone:"#e1c197",velvet:"#b15132"},
  cloud:{wood:"#273747",oak:"#927567",fabric:"#537696",dark:"#1e3346",stone:"#dccdbd",velvet:"#b46f41"},
  rose:{wood:"#53302f",oak:"#ad6050",fabric:"#9b4756",dark:"#432333",stone:"#e4bfab",velvet:"#49766c"},
  sea:{wood:"#394745",oak:"#917258",fabric:"#1f6664",dark:"#1a3438",stone:"#ccbfab",velvet:"#c06337"},
};
export type Suite=ReturnType<typeof suiteKit>;
type Feature={x:number;z:number;radius:number;title:string;off:string;on:string;active:boolean};

export function suiteKit(city:City,h:Hotel,half:number) {
  const colors=[palettes.amber,palettes.sea,palettes.rose,palettes.cloud][h.style];
  const cx=h.x-9,face=h.z-32;
  const k=interiorKit(city,h.suite,colors,(x,z,l,w,top,base)=>{
    city.solids.add(cx+x,face+z,l,w,h.floor+top,h.floor+base-.08);
  });
  k.room.position.set(cx,h.floor,face);
  k.room.name="Penthouse / "+h.suite;
  return {...k,half,hotel:h,prompt:(x:number,z:number)=>{
    const e=k.prompt(x-cx,z-face);
    if(e)return {...e,x:cx+e.x,z:face+e.z};
  }};
}

export {palettes};
export type Interior=ReturnType<typeof interiorKit>;
type Register=(x:number,z:number,l:number,w:number,top:number,base:number)=>void;
export function interiorKit(city:City,name:string,colors:typeof palettes.amber,register:Register) {
  const room=new T.Group(),b=model(),glass=model(),lit=model();
  const names=signs(colors.oak);
  room.visible=false;
  city.world.add(room);
  const patches:number[][]=[];
  const features:Feature[]=[];
  const effects:((time:number,dt:number)=>void)[]=[];
  function solid(x:number,z:number,l:number,w:number,top=5.2,base=0) {
    register(x,z,l,w,top,base);
    patches.push([x,z,l,w]);
  }
  function feature(x:number,z:number,radius:number,title:string,off:string,on:string) {
    const item={x,z,radius,title,off,on,active:false};
    features.push(item);
    return item;
  }
  function prompt(x:number,z:number):Encounter|undefined {
    const item=features.find(i=>Math.hypot(x-i.x,z-i.z)<i.radius);
    if(!item)return;
    return {x:item.x,z:item.z,name,line:item.title,action:item.active ? item.on:item.off,reply:"",
      use:()=>{item.active=!item.active;return item.title+" / "+(item.active ? "On":"Off");}};
  }
  function finish(){
    // A small local contact map keeps the furniture grounded without extra
    // shadow cameras. Its UVs are in suite metres, not world coordinates.
    const field=canvasMap(896,512,c=>{
      c.fillStyle="#fff";c.fillRect(0,0,896,512);
      c.translate(448,0);c.scale(16,16);
      c.fillStyle="#24150922";
      for(const [x,z,l,w] of patches)for(let j=0;j<10;j++){
        const pad=.008*j*j-.09;
        c.fillRect(x-l/2-pad,z-w/2-pad,l+2*pad,w+2*pad);
      }
    });
    field.flipY=false;
    field.colorSpace=T.NoColorSpace;
    const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,side:T.DoubleSide});
    finish.addEventListener("dispose",()=>field.dispose());
    finish.onBeforeCompile=shader=>{
      const vary="varying vec3 suitePos;\n";
      shader.uniforms.contacts={value:field};
      shader.uniforms.night=city.lamps;
      shader.vertexShader=vary+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nsuitePos=position;");
      shader.fragmentShader=vary+"uniform sampler2D contacts;uniform float night;\n"+
        shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          vec2 floorUV=suitePos.xz*vec2(1./56.,1./32.)+vec2(.5,0.);
          float tile=1.-smoothstep(.06,.47,suitePos.y);
          float occlusion=texture2D(contacts,floorUV).r;
          diffuseColor.rgb*=mix(1.,occlusion,tile);
          vec2 st=suitePos.xz+vec2(.4,1.)*suitePos.y;
          float grain=sin(81.*st.x+sin(27.*st.y)+3.*sin(19.*st.x+st.y*2.));
          float nearMask=1.-smoothstep(.009,.066,length(fwidth(st)));
          diffuseColor.rgb*=1.+nearMask*.038*grain;
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.52)*(.14+.42*night);
        `);
    };
    room.add(new T.Mesh(b.finish(),finish),new T.Mesh(lit.finish(),new T.MeshBasicMaterial({vertexColors:true})),
      new T.Mesh(glass.finish(),new T.MeshBasicMaterial({color:"#8db5c0",transparent:true,depthWrite:false,opacity:.123})),names.finish());
  }
  return {room,b,cloth:b,inside:b,lit,glass,colors,solid,feature,prompt,effects,sign:names.sign,board:names.board,finish};
}
