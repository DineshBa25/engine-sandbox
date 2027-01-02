import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {obstacles,Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Lamp} from "./bayLights";
import {surface,type Batch} from "./bayPavement";
import type {FarmDetail} from "./farmDetail";
import {picnicTable,yards} from "./farmGround";
import {tableSunflowers} from "./tableSunflowers";
import {parasolRoof} from "./orchardCover";

const {x,z}=picnicTable,y=yards[0].level-.09;
const cream="#ffedc6",teal="#116052",dark="#21423c",brass="#c69b55";
const cedar=["#b3713d","#c58b52","#a76236","#c58246","#cf935d","#aa6b42"];
const seat=.748,board=.765;
type Point=[number,number,number];

// Keep a through aisle along the picking row. Approach a long side to
// sit on that bench, then stand up at the exact point of approach.
export function tableSeat(p:Pose):Encounter|undefined{
  const u=p.x-x,v=p.z-z;
  if(Math.abs(u)<1.04 || Math.abs(u)>2.04 || Math.abs(v)>1.18 || Math.abs(p.height-y-.09)>.16)return;
  const side=Math.sign(u),along=v<0 ? -.46:.46;
  const name="Orchard Farm";
  return {x,z,name,line:"Orchard picnic",action:"Sit at table",reply:"",
    place:{name,stool:{x:x+side*seat,z:z+along},heading:side>0 ? 0:Math.PI,pitch:-.404,picnic:true,
      basket:{x:x-side*.263,y:y+board,z:z+along},
      cup:{x:x+side*.24,y:y+board,z:z+along}}};
}

function joinery(b:Batch){
  for(let i=0;i<6;i++){
    const u=(i-2.5)*.148;
    b.box(cedar[i],[u,board-.024,0],.141,.048,2.46);
    for(const d of [-1,1])b.addOwned(new T.CylinderGeometry(.007,.007,.003,6),brass,[u,board,d*.699]);
  }
  for(const s of [-1,1]){
    b.box(dark,[0,.66,s*.699],.862,.114,.084);
    b.box(teal,[0,.353,s*.699],1.813,.107,.078);
    b.span(dark,[0,.308,s*.698],[0,.675,s*.142],.061);
    for(const d of [-1,1]){
      b.span(teal,[d*.561,.018,s*.697],[d*.215,.672,s*.697],.105);
      b.box("#6b6a61",[d*.56,.021,s*.697],.202,.064,.161);
      b.addOwned(new T.CylinderGeometry(.022,.022,.139,6).rotateX(Math.PI/2),brass,
        [d*.386,.352,s*.698]);
    }
    for(let k=0;k<3;k++)b.box(cedar[k+1],[s*seat+(k-1)*.126,.432,0],.12,.051,2.152);
  }
  b.box(dark,[0,.301,0],.092,.107,1.474);
}

// Sew an eight-panel canopy with a scalloped skirt. Each stretcher joins
// a rib below the fabric. The small pendants hang from alternating tips.
function parasol(b:Batch,lamp:Lamp){
  const {peak,rim,radius}=parasolRoof;
  const panel=Math.PI/4,hub:Point=[0,peak,0];
  const point=(i:number,r:number,h:number):Point=>[r*Math.cos(i*panel),h,r*Math.sin(i*panel)];
  b.addOwned(new T.CylinderGeometry(.026,.032,2.712,12),"#794b27",[0,1.355,0]);
  for(const h of [board+.012,1.26,1.943,2.674])
    b.addOwned(new T.CylinderGeometry(.046,.046,.057,12),brass,[0,h,0]);
  for(let j=0;j<8;j++){
    const shade=j%2 ? cream:teal;
    const rib=point(j,1.74,2.19);
    b.span("#805530",[0,2.664,0],rib,.032);
    b.span("#9a6b43",[0,1.944,0],point(j,.904,2.42),.024);
    const tip=point(j,radius,rim),next=point(j+1,radius,rim);
    b.faces(shade,[hub,next,tip]);
    b.span("#ffd481",tip,next,.018);
    for(let k=0;k<12;k++){
      const edge=(a:number,hem:boolean):Point=>[tip[0]+(next[0]-tip[0])*a,
        hem ? 2.095-.078*Math.abs(Math.sin(3*Math.PI*a)):tip[1],
        tip[2]+(next[2]-tip[2])*a];
      const p=edge(k/12,false),q=edge((k+1)/12,false),a=edge(k/12,true),d=edge((k+1)/12,true);
      b.faces(shade,[p,q,d,p,d,a]);
    }
    if(j%2){
      const [u,,v]=point(j,parasolRoof.lampRadius,0);
      b.box(dark,[u,2.167,v],.017,.169,.017);
      b.addOwned(new T.CylinderGeometry(.029,.053,.043,8),brass,[u,2.102,v]);
      b.addOwned(new T.SphereGeometry(.051,10,7),"#ffcd88",[u,2.048,v]);
      lamp(-z-v,x+u,y+parasolRoof.lampHeight,"#ffcf85",.45);
    }
  }
  b.addOwned(new T.SphereGeometry(.065,12,7),brass,[0,2.736,0]);
}

function setting(b:Batch){
  // Cloth over both edges of the timber. The checks are shaded in the
  // same pass as the boards, without a separate repeating texture.
  const linen="#ffefd3";
  for(const d of [-1,1]){
    b.box(linen,[0,board+.005,d*.873],.896,.006,.52);
    for(const s of [-1,1])b.box(linen,[s*.448,board-.083,d*.873],.006,.176,.52);
  }
  // A salt-glazed jug with a spray of cut sunflowers.
  const glaze="#4f937d",base=board+.008;
  const profile=[[0,0],[.055,0],[.079,.027],[.082,.104],[.07,.136],[.043,.153],
    [.039,.19],[.046,.206],[.039,.212],[.033,.206],[.03,.192]];
  b.addOwned(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),16),glaze,[0,base,-.909]);
  b.addOwned(new T.TorusGeometry(.046,.009,6,14).rotateY(Math.PI/2),glaze,[0,base+.126,-.98]);
  b.addOwned(new T.TorusGeometry(.041,.006,6,16).rotateX(Math.PI/2),cream,[0,base+.208,-.909]);
  tableSunflowers(b,base);

}

export function orchardTable(root:T.Group,solids:ReturnType<typeof obstacles>,light:Lighting,lamp:Lamp,detail?:FarmDetail){
  const b=model();
  joinery(b);parasol(b,lamp);setting(b);
  const table=surface(root,b);
  table.position.set(x,y,z);
  table.name="Orchard Farm / picnic table";
  solids.add(x,z,1.878,2.16,y+board);
  solids.add(x,z,.894,2.46,y+board);
  solids.add(x,z,.177,.177,y+2.803);
  detail?.(table);
  table.material.customProgramCacheKey=()=>"orchard-table";
  table.material.onBeforeCompile=shader=>{
    shader.uniforms.darkness=light.lamps;
    const vary="varying vec3 vSeat;\n";
    shader.vertexShader=vary+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nvSeat=position;");
    shader.fragmentShader=vary+"uniform float darkness;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec3 p=vSeat;
        if(p.y<1.22){
          if(vColor.r>.95 && vColor.b>.55 && p.y<.775){
            vec2 st=vec2(min(.448,abs(p.x))+max(0.,.77-p.y),p.z)*71.3998;
            vec2 stripe=mix(vec2(.5),smoothstep(vec2(-.17),vec2(.17),cos(st)),
              1.-smoothstep(vec2(.53),vec2(2.6),fwidth(st)));
            diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.075,.065),.5*(stripe.x+stripe.y));
            // Narrow woven bands follow the hem over the edge of the table.
            float hem=abs(abs(p.z)-.873);
            float pixel=max(.0005,fwidth(hem));
            float band=1.-smoothstep(.005,.006+pixel,abs(hem-.238));
            float thread=1.-smoothstep(.001,.002+pixel,abs(hem-.222));
            vec2 weave=st*27.;
            vec2 fibres=cos(weave)*(1.-smoothstep(vec2(1.),vec2(3.1),fwidth(weave)));
            diffuseColor.rgb*=1.+.082*(fibres.x+fibres.y);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.04,.02),
              (.85*band+.58*thread)*(1.-smoothstep(.005,.022,pixel)));
          }else if(p.y>.774 && p.y<.99 && abs(p.z+.909)<.13 && vColor.b>.15 && vColor.g>vColor.r){
            float h=p.y-.773;
            float rim=min(abs(h-.048),abs(h-.109));
            float aa=clamp(fwidth(h),.0005,.013);
            float band=1.-smoothstep(.004,.005+aa,rim);
            float stripe=1.-smoothstep(.001,.002+aa,abs(rim-.012));
            diffuseColor.rgb*=.82+.23*sin(36.*h)+.047*sin(471.*h)*(1.-smoothstep(.002,.006,aa));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.942,.794,.512),band);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019,.071,.074),stripe*.78);
          }else if(vColor.r>vColor.g*1.52 && p.y<.77){
            float u=375.*p.x+3.7*sin(26.*p.x+3.9*p.z);
            diffuseColor.rgb*=.84+.16*sin(u)*(1.-smoothstep(.72,2.8,fwidth(u)));
          }
          diffuseColor.rgb*=mix(.46,.89,smoothstep(.19,.85,p.y));
        }
        if(p.y<2.62){
          float globe=float(p.y>1.99 && p.y<2.11 && vColor.r>.97 && vColor.g<.66 && vColor.g>.55);
          vec2 bulb=abs(p.xz)-vec2(1.04);
          float wash=(.24+.61*smoothstep(.17,1.,p.y))/(1.+.34*dot(bulb,bulb));
          if(p.y>2.12)wash*=.47;
          if(p.y>.762 && p.y<.776){
            vec2 jug=p.xz+vec2(0.,.909);
            diffuseColor.rgb*=.42+.58*smoothstep(.002,.016,min(dot(jug,jug),dot(p.xz,p.xz)));
          }
          totalEmissiveRadiance+=darkness*(diffuseColor.rgb*vec3(.86,.47,.209)*wash+vec3(3.3,1.6,.52)*globe);
        }`);
  };
  return (a:number,b:number)=>{table.visible=(a-x)**2+(b-z)**2<177**2;};
}
