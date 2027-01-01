import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {seeded,type obstacles} from "../plan";
import {surface} from "./bayPavement";
import {bouquet,bunchGroups,dryingRack,type Bunch} from "./dryingRack";
import {lightField} from "./fieldLighting";
import type {FarmDetail} from "./farmDetail";
import {farmFinishes} from "./farmFinishes";
import {dryingShed,lamps} from "./lavenderLayout";

type V=[number,number,number];
const oak="#a87141",pine="#c18b54",cedar="#945934",iron="#384444",cream="#eadbbc",sage="#647d6b";

export function flowerStand(area:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,detail?:FarmDetail){
  const {x,y,z}=dryingShed,b=model(),rand=seeded(32977);
  const vases:{u:number,v:number}[]=[];
  const upright:Bunch[]=[];
  const at=(u:number,h:number,v:number):V=>[x+u,y+h,z+v];
  function tub(u:number,h:number,v:number,top:number,base:number,height:number,color:string,n=12){
    b.addOwned(new T.CylinderGeometry(top,base,height,n),color,at(u,h,v));
  }
  b.box("#95816b",at(0,.023,0),3.91,.245,6.28);
  b.box(oak,at(0,.174,0),3.85,.07,6.186);
  b.box("#405c54",at(-1.738,1.514,0),.096,2.61,5.98);
  for(let i=-11;i<=11;i++)b.box(sage,at(-1.681,1.51,i*.241),.029,2.6,.231);
  for(const s of [-1,1]){
    const side=s*2.945;
    for(const a of [-1,1]){
      const post=a*1.728;
      b.box(cedar,at(post,1.433,side),.182,2.59,.182);
      b.box(iron,at(post,.245,side),.213,.167,.213);
      b.span(oak,at(post,2.006,side),at(post-a*.697,2.751,side),.129);
      b.span(pine,at(post,2.082,side),at(post,2.755,side-s*.636),.122);
    }
    b.box(sage,at(0,.592,side),3.29,.78,.104);
    for(let j=-6;j<=6;j++)b.box("#405c54",at(j*.249,.601,side+s*.068),.048,.776,.052);
    b.box(oak,at(0,1.01,side),3.38,.081,.205);
    b.box(pine,at(0,2.765,side),4.91,.158,.21);
    b.box(cedar,at(s*1.728,2.781,0),.19,.179,6.667);
    b.span(oak,at(0,3.95,side),at(s*2.476,2.783,side),.154);
    b.span(cream,at(0,4.072,s*3.514),at(2.61,2.853,s*3.514),.154);
    b.span(cream,at(0,4.072,s*3.514),at(-2.61,2.853,s*3.514),.154);
    b.box(cream,at(0,2.825,s*3.49),5.26,.135,.143);
    b.box(cedar,at(0,3.36,side),.138,1.123,.167);
    b.faces("#517363",[at(-2.46,2.855,s*3.404),at(0,4.029,s*3.404),at(2.46,2.855,s*3.404)]);
    for(let j=-7;j<=7;j++){
      const h=1.139-Math.abs(j)*.147;
      b.box(sage,at(j*.313,2.85+h/2,s*3.421),.041,h,.047);
    }
    // Folded standing seams meet under the ridge cap.
    b.addOwned(new T.BoxGeometry(2.916,.103,6.954).rotateZ(-s*.437),iron,at(s*1.305,3.488,0));
    for(let i=-8;i<=8;i++)
      b.span("#617973",at(0,4.16,i*.41),at(s*2.627,2.934,i*.41),.041);
    b.box("#486458",at(s*2.556,2.819,0),.109,.173,7.04);
    b.box(cream,at(s*2.564,2.769,0),.119,.046,7.05);
    b.box(iron,at(.69,2.871,s*2.51),.202,.199,.099);
    b.span(oak,at(.69,2.927,s*2.51),at(.69,2.927,side),.093);
  }
  b.box("#637971",at(0,4.186,0),.131,.082,7.122);
  b.box(cedar,at(2.56,2.843,0),.182,.836,3.117);
  for(const h of [2.447,3.233])b.box(pine,at(2.56,h,0),.197,.056,3.15);
  b.box("#30483f",at(1.583,.599,0),.56,.781,5.766);
  for(let i=-13;i<=13;i++)
    b.box(i%3 ? sage:"#567369",at(1.884,.596,i*.214),.059,.733,.203);
  for(const h of [.23,.911])b.box(cream,at(1.922,h,0),.047,.076,5.769);
  b.box(oak,at(1.574,1,0),.786,.105,5.89);
  b.box(cedar,at(1.778,1.156,-1.6),.379,.229,.219);
  b.box(iron,at(1.914,1.156,-1.6),.119,.181,.24);
  for(const v of [-2.57,-2.035,-.96,.776,1.353,2.058,2.595]){
    const h=.294+.16*rand(),u=1.574+.152*(rand()-.5);
    vases.push({u,v});
    tub(u,1.053+h/2,v,.127,.097,h,rand()>.45 ? "#b05f45":"#91a3a2");
    tub(u,1.027+h,v,.141,.141,.046,"#dfbd89");
    tub(u,1.054+h,v,.119,.119,.005,"#342721");
    tub(u,1.067,v,.103,.103,.029,"#774d39");
    upright.push(bouquet(b,at(u,1.061+h,v),1,Math.floor(rand()*10000)));
  }
  // Timber crates, amber bottles, corks and labels on the display shelf.
  for(const [u,h,v] of [[1.6,1.054,-.119],[-1.439,1.025,1.677],[-1.439,1.025,-1.634],[-1.439,1.535,.08]]){
    b.box(oak,at(u,h+.032,v),.464,.064,1.134);
    for(const d of [-1,1]){
      b.box(pine,at(u,h+.124,v+d*.535),.455,.156,.051);
      for(const a of [-1,1])b.box(oak,at(u+d*.2,h+.099,v+a*.473),.052,.198,.063);
      b.box(pine,at(u+d*.209,h+.117,v),.048,.072,1.117);
    }
    for(let i=-2;i<=2;i++){
      const t=v+i*.175;
      tub(u,h+.174,t,.068,.074,.222,"#854425");
      tub(u,h+.195,t,.073,.075,.099,i%2 ? "#d5c1df":"#f3dfbc");
      b.box("#583267",at(u+.074,h+.201,t),.008,.046,.013);
      for(const s of [-1,1])b.span("#8e588b",at(u+.074,h+.184,t),at(u+.074,h+.211,t+.023*s),.009);
      tub(u,h+.301,t,.036,.068,.038,"#9b5631");
      tub(u,h+.341,t,.036,.036,.043,"#e9b95e");
    }
  }
  for(const h of [.97,1.48])b.box(oak,at(-1.412,h,0),.569,.106,5.722);
  solids.add(x+.059,z,4.057,6.269,y+4.242,y-.114);
  solids.add(x,z,5.277,7.074,y+3.054,y+2.678);
  const shed=surface(area,b);
  shed.name="Lavender Hill / drying shed";
  farmFinishes(shed,light);
  // Bake the two pendant falloffs into the batch. Dusk animates the
  // intensity without spending two more dynamic lights on the farm.
  const g=shed.geometry,p=g.attributes.position,falloff=new Float32Array(p.count);
  const pendants=lamps.filter(l=>l.h>2);
  for(let i=0;i<p.count;i++){
    // The fascia and tin roof shield the top from the pendant lights.
    const roof=T.MathUtils.smoothstep(p.getY(i)-y,2.57,2.908);
    for(const bulb of pendants){
      const d=(p.getX(i)-bulb.x)**2+(p.getY(i)-bulb.y-bulb.h)**2+(p.getZ(i)-bulb.z)**2;
      falloff[i]+=(2.59-2.53*roof)/(1+d);
    }
  }
  g.setAttribute("bulbLight",new T.BufferAttribute(falloff,1));
  const finish=shed.material.onBeforeCompile;
  shed.material.customProgramCacheKey=()=>"lavender-cedar";
  shed.material.onBeforeCompile=(s,r)=>{
    finish.call(shed.material,s,r);
    s.fragmentShader=lightField(s.fragmentShader);
    s.vertexShader="attribute float bulbLight;varying float lampSpill;\n"+s.vertexShader
      .replace("#include <begin_vertex>","#include <begin_vertex>\nlampSpill=bulbLight;");
    s.fragmentShader="varying float lampSpill;\n"+s.fragmentShader
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec3 stall=vFinish.xyz-vec3(${x},${y},${z.toFixed(4)});
        if(stall.y<2.66){
          float inside=1.-smoothstep(.96,1.96,stall.x);
          diffuseColor.rgb*=1.-.34*inside;
          if(abs(stall.y-1.0525)<.001 && stall.x>1.1){
            float gap=length(max(abs(stall.xz-vec2(1.6,-.119))-vec2(.232,.567),vec2(0.)));
            ${vases.map(v=>`gap=min(gap,length(stall.xz-vec2(${v.u.toFixed(4)},${v.v.toFixed(4)}))-.099);`).join("")}
            diffuseColor.rgb*=.34+.66*smoothstep(-.007,.14,gap);
          }
        }
        totalEmissiveRadiance+=farmNight*diffuseColor.rgb*lampSpill*vec3(1.,.58,.26);`);
  };
  detail?.(shed,area,0,bunchGroups(g,upright));
  return dryingRack(area,light,detail);
}
