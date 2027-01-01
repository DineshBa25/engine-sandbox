import * as T from "three";
import {model} from "../harbor/model";
import type {obstacles,Pose} from "../plan";
import type {Lighting} from "../lighting";
import type {RoadUser} from "../fleet/footprint";
import type {Encounter} from "../sidewalks";
import type {cityView} from "../visibility";
import {surface} from "./bayPavement";
import type {Lamp} from "./bayLights";
import {farmFinishes} from "./farmFinishes";
import {workshop as site} from "./farmGround";
import {opening,sweep,track,workshopFrame,workshopSign} from "./workshopFrame";
import {workshopTools} from "./workshopTools";
import {throughGlass} from "./farmDetail";

// A fixed-pitch steel curtain retracts into the head box behind the
// lintel. Trim whole courses inside the hood. Never scale the ribs or seal.
function shutter(group:T.Group,light:Lighting){
  const b=model(),pitch=.091;
  b.box("#202b2b",[0,.006,0],.102,.069,6.186);
  b.box("#9aa6a1",[0,.089,0],.093,.12,6.241);
  b.box("#e9ac40",[.053,.099,0],.022,.066,6.216);
  for(const s of [-1,1]){
    b.box("#23302e",[.046,.174,s*1.145],.147,.062,.34);
    b.box("#23302e",[.046,.174,s*2.91],.139,.062,.158);
  }
  const sill=b.drawCount,firstSlat=b.vertices,n=Math.ceil((sweep+.11)/pitch);
  // Fold a single continuous face. Separate overlapping boxes used
  // to expose tiny horizontal ledges that flashed in the sun.
  const profile=[[.0325,-pitch/2],[.043,-.034],[.043,-.027],[.0325,-.014],[.0325,pitch/2]];
  for(let i=0;i<n;i++){
    const y=.147+pitch*(i+.5);
    const colors=["#194840","#366259","#487a6f",i%4===0 ? "#376860":"#366259"];
    for(let j=0;j<4;j++){
      const [x0,h0]=profile[j],[x1,h1]=profile[j+1];
      b.faces(colors[j],[[x0,y+h0,-3.102],[x1,y+h1,-3.102],[x1,y+h1,3.102],
        [x1,y+h1,3.102],[x0,y+h0,3.102],[x0,y+h0,-3.102]]);
    }
    b.faces("#366259",[[-.0325,y-pitch/2,-3.102],[-.0325,y-pitch/2,3.102],[-.0325,y+pitch/2,3.102],
      [-.0325,y+pitch/2,3.102],[-.0325,y+pitch/2,-3.102],[-.0325,y-pitch/2,-3.102]]);
  }
  const course=(b.drawCount-sill)/n;
  const mesh=surface(group,b);
  // The tracks and sill cover the ends of both skins.
  mesh.material.side=T.FrontSide;
  mesh.name="Workshop / rolling steel door";
  farmFinishes(mesh,light);
  const material=mesh.material,finish=material.onBeforeCompile;
  const pixels={value:1},viewport=new T.Vector4();
  mesh.onBeforeRender=renderer=>{pixels.value=renderer.getCurrentViewport(viewport).w;};
  material.customProgramCacheKey=()=>"workshop-curtain";
  material.onBeforeCompile=(s,r)=>{
    finish.call(material,s,r);
    s.uniforms.viewportHeight=pixels;
    // Blend the folded steel to its average normal and colour before
    // the rib is narrower than a pixel. Retain the seal and handles.
    s.vertexShader="uniform float viewportHeight;\n"+s.vertexShader.replace(
      "#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        if(gl_VertexID>=${firstSlat} && normal.x>0.){
          float depth=-(modelViewMatrix*vec4(position,1.)).z;
          float rib=.5*viewportHeight*projectionMatrix[1][1]*.013/max(.001,depth);
          float detail=smoothstep(.32,1.42,rib);
          objectNormal=mix(vec3(1.,0.,0.),objectNormal,detail);
          vColor.rgb=mix(vec3(.037,.122,.101),vColor.rgb,detail);
        }`);
    // The whole 91 mm course remains visible farther out than its
    // narrow folded lip. Filter that lower frequency independently.
    s.fragmentShader=s.fragmentShader.replace("#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      float course=(vFinish.y-.147)/${pitch};
      float pixel=fwidth(course);
      if(vFinish.y>.15 && vFinish.x>-.04 && vFinish.x<.045){
        float ridges=cos(6.2831853*(course-.116));
        float contrast=smoothstep(.063,.19,pixel)*(1.-smoothstep(.31,.59,pixel));
        diffuseColor.rgb*=1.-.232*contrast*ridges;
      }`);
  };
  mesh.position.x=track;
  let height=-1;
  return (y:number)=>{
    if(y===height)return;
    height=mesh.position.y=y;
    const courses=Math.ceil((sweep+.04-y)/pitch);
    mesh.geometry.setDrawRange(0,sill+course*courses);
  };
}

function shopInterior(group:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,
  rise:{value:number},power:{value:number}){
  const b=model();
  workshopTools(b,solids);
  const material=new T.MeshBasicMaterial({vertexColors:true});
  material.customProgramCacheKey=()=>"orchard-workshop";
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{rise,power,night:light.lamps,cloud:light.sky.cloud});
    s.vertexShader="varying vec3 slab,n;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nslab=position;n=normal;");
    s.fragmentShader="varying vec3 slab,n; uniform float rise,power,night,cloud;\n"+
      s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        vec3 p=slab;
        vec3 d=vec3(p.x-clamp(floor(p.x/6.6+.5),-1.,1.)*6.6,p.y-4.255,abs(p.z)-2.821);
        float fixture=power/(1.+.12*dot(d,d));
        float opening=1.-smoothstep(2.78,3.35,abs(p.z));
        float door=opening*smoothstep(0.,4.,rise)*smoothstep(-2.,10.,p.x);
        float windows=(1.-smoothstep(1.3,2.53,abs(mod(p.x+2.725,5.45)-2.725)))*smoothstep(2.1,6.37,abs(p.z));
        float sun=(1.-.94*night)*(1.-.43*cloud)*(.22+.61*door+.24*windows);
        vec3 ambient=vec3(.068,.079,.088)+vec3(.96,.98,1.)*sun+vec3(1.,.903,.736)*fixture*1.55;
        if(p.y<.0){
          vec2 grid=p.xz/3.22;
          vec2 width=max(fwidth(grid),vec2(.001));
          vec2 seam=1.-smoothstep(vec2(.002),width+.003,abs(fract(grid+.5)-.5));
          float speck=fract(sin(dot(floor(p.xz*111.),vec2(38.9,19.3)))*951.32);
          ambient*=1.-.31*max(seam.x,seam.y)+.23*(speck-.5)*(1.-smoothstep(.002,.011,length(width)));
          float wall=min(p.x+9.12,6.23-abs(p.z));
          float racks=max(abs(p.x)-6.2,abs(p.z-5.47)-.52);
          float tyres=max(abs(p.x+5.69)-1.47,abs(p.z+5.19)-.47);
          float carts=min(max(abs(p.x+5.27)-.87,abs(p.z-4.393)-.51),
            max(abs(p.x-3.97)-.87,abs(p.z+4.812)-.51));
          float shadow=min(wall,min(carts,min(racks,tyres)));
          ambient*=.4+.6*smoothstep(.0,.72,shadow);
          vec2 marks=vec2(abs(abs(p.z)-.871+.061*sin(p.x*.762)),abs(abs(p.z)-.968));
          ambient*=.81+.19*smoothstep(.04,.23,min(marks.x,marks.y)+.082*speck);
        }
        diffuseColor.rgb*=ambient*(.773+.21*n.y+.103*n.x-.079*n.z);
        if(abs(d.y)<.037 && abs(d.x)<1.03 && abs(d.z)<.17)
          diffuseColor.rgb+=vec3(1.,.926,.745)*power;
      `);
  };
  const mesh=new T.Mesh(b.finish(),material);
  mesh.name="Workshop / workbench and tools";
  group.add(mesh);
  return mesh;
}

// Include the full capsule in the safety beam when a driver gets out
// with a nose or tailgate still in the plane of the door.
function obstructed(p?:RoadUser){
  if(!p)return false;
  const dx=p.x-site.x-track,dz=p.z-site.z,f=p.footprint;
  if(!f)return Math.abs(dx)<.64 && Math.abs(dz)<opening+.39;
  const mid=(f.front+f.rear)/2,half=(f.rear-f.front)/2;
  return Math.abs(dx+mid*f.c)<half*Math.abs(f.c)+f.radius+.23 &&
    Math.abs(dz+mid*f.s)<half*Math.abs(f.s)+f.radius+opening;
}

export function farmWorkshop(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,
  lamp:Lamp,view?:ReturnType<typeof cityView>){
  const group=new T.Group(),b=model(),glass=model();
  group.name="Orchard Farm / workshop";
  group.position.set(site.x,site.level,site.z);
  root.add(group);
  workshopFrame(b,glass,solids,lamp);
  const panes=new T.Mesh(glass.finish(),new T.MeshPhongMaterial({
    color:"#709daa",transparent:true,opacity:.25,depthWrite:false,shininess:70
  }));
  group.add(panes);
  const sign=workshopSign();
  group.add(sign);
  const rise={value:0},power={value:1};
  const move=shutter(group,light);
  // Submit the closed sections before the tools behind them. The windows
  // remain open in the depth buffer for both driving and mirror views.
  const shell=surface(group,b);
  shell.material.side=T.FrontSide;
  const room=shopInterior(group,light,solids,rise,power);
  const frameTools=view && throughGlass(room,view,site,
    {wall:6.39,centres:[-5.45,0,5.45],half:1.71,sill:1.78,head:3.72},
    {wall:9.89,centres:[-4.98,4.98],half:.81,sill:1.50,head:2.92});
  farmFinishes(shell,light);
  const material=shell.material,finish=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"workshop-lamps";
  material.onBeforeCompile=(s,r)=>{
    finish.call(material,s,r);
    s.uniforms.shopLights=power;
    s.fragmentShader="uniform float shopLights;\n"+s.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec3 p=vFinish.xyz;
        if(p.x>9.92){
          vec2 wall=vec2(p.y-3.4,abs(p.z)-4.52);
          vec2 top=vec2(p.y-4.31,max(0.,abs(p.z)-2.34));
          float pool=1.89/(1.+dot(wall,wall))+1.1/(1.+dot(top,top));
          totalEmissiveRadiance+=diffuseColor.rgb*pool*farmNight*vec3(1.,.67,.33);
          if(p.y<.0){
            totalEmissiveRadiance+=farmNight*diffuseColor.rgb*vec3(1.,.64,.29)*
              (1.-smoothstep(0.,3.2,p.x-10.))*(1.-smoothstep(2.35,4.5,abs(p.z)));
            vec2 feet=vec2(p.x-10.892,abs(p.z)-3.682);
            diffuseColor.rgb*=.57+.43*smoothstep(.02,.36,length(feet));
            float joint=abs(fract((p.z+.6)/2.4)-.5);
            diffuseColor.rgb*=.74+.26*smoothstep(.002,.008+fwidth(joint),joint);
          }
        }else if(abs(p.z)<6.31 && p.y<5.){
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.28,.245,.21)*shopLights;
        }
      `);
  };
  move(0);
  const curtain=solids.add(site.x+track,site.z,.145,2*opening,site.level+sweep,-Infinity,()=>rise.value<2.62);
  curtain.overhang=0;
  curtain.clearance=site.level;
  // The rear wall has no windows. Keep the tools whenever either camera
  // can see the glazing, even with the overhead door down.
  const seesInside=(eye:T.Vector3)=>{
    const dx=eye.x-site.x,dz=Math.abs(eye.z-site.z);
    return dx>=-10 || dz>6.5;
  };
  function visibility(){
    room.visible=!view || view.fromCamera(seesInside);
    if(room.visible)frameTools?.(rise.value>0);
  }
  let open=false,previous=0;
  return (x:number,z:number,seconds:number,person?:Pose,driver?:RoadUser):Encounter|undefined=>{
    const dt=T.MathUtils.clamp(seconds-previous,0,.1);
    previous=seconds;
    const dx=x-site.x,dz=z-site.z,d2=dx*dx+dz*dz;
    sign.visible=d2<164**2;
    panes.material.opacity=.25+.75*T.MathUtils.smoothstep(d2,100**2,158**2);
    const blocked=obstructed(person)||obstructed(driver);
    if(!open && blocked && rise.value>0)open=true;
    rise.value=T.MathUtils.clamp(rise.value+(open ? 1:-1)*dt*1.65,0,sweep);
    move(rise.value);
    curtain.clearance=site.level+rise.value;
    if(!sign.visible)room.visible=false;
    else if(!view?.waitForCamera(visibility))visibility();
    if(!person || Math.abs(person.height-site.level)>.32)return;
    const name="Orchard Farm";
    if(Math.abs(dx-track)<2.75 && Math.abs(dz)<4.21){
      return {x:site.x+track,z:site.z,name,line:"Farm workshop",
        action:open ? "Close workshop":"Open workshop",reply:"",use(){
          if(open && blocked)return "Move clear of the shutter first.";
          open=!open;
          return open ? "Shutter rising":"Shutter closing";
        }};
    }
    if(Math.abs(dx+8.47)<1.76 && Math.abs(dz)<2.85){
      return {x:site.x-8.47,z:site.z,name,line:"Workbench",
        action:power.value ? "Lights off":"Lights on",reply:"",use(){
          power.value=1-power.value;
          return power.value ? "Shop lights on":"Shop lights off";
        }};
    }
  };
}
