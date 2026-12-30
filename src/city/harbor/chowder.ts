import * as T from "three";
import {pier,type Pose} from "../plan";
import {fishStand} from "./booths";
import {model} from "./model";
import type {Encounter} from "../sidewalks";

const top=pier.deck+1.02;
const at={x:fishStand.x,z:fishStand.z+1.055,height:top+.10};
const smooth=T.MathUtils.smoothstep;

// A single place setting at the pass. The rim has an inner wall so the
// bottom of the bowl is still visible after the last spoonful.
function placeSetting(world:T.Group) {
  const tray=new T.Group();
  tray.name="Salt & Fin / counter service";
  tray.position.set(at.x,top,at.z);
  const enamel="#ffefce",blue="#0b4961",broth="#ffdc94",metal="#cedee5";
  const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  // Warm task lights under the striped awning.
  surface.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.42,.36,.28);");
  };
  const kit=model();
  function batch(name:string) {
    const part=new T.Mesh(kit.finish(),surface);
    part.name=name;
    tray.add(part);
    return part;
  }
  kit.box("#583622",[0,.008,0],.504,.016,.329);
  kit.box("#c28a53",[0,.017,0],.496,.006,.321);
  for(const s of [-1,1]){
    kit.box("#965830",[0,.024,.161*s],.502,.019,.009);
    kit.box("#965830",[.247*s,.024,0],.01,.019,.318);
  }
  kit.box("#f9e5be",[-.153,.022,-.004],.137,.004,.235);
  for(const s of [-1,1])kit.box("#a54633",[-.153,.025,.081*s],.136,.002,.008);
  // Toasted sourdough, crust, crumb and air pockets.
  for(const s of [-1,1]) {
    const z=.041*s;
    kit.addOwned(new T.SphereGeometry(1,12,6).scale(.062,.018,.037),"#a34e24",[-.155,.039,z]);
    kit.addOwned(new T.SphereGeometry(1,12,6).scale(.054,.009,.031),"#ffd187",[-.155,.051,z]);
    for(let i=0;i<4;i++)kit.box("#ca813c",[-.18+.016*i,.059,z+.009*Math.sin(i*7.6)],.006,.003,.006);
  }
  const bowlX=.029;
  const shape=[[0,.021],[.059,.021],[.068,.027],[.104,.094],[.103,.102],[.095,.102],[.061,.036],[0,.036]];
  kit.addOwned(new T.LatheGeometry(shape.map(([r,y])=>new T.Vector2(r,y)),40),enamel,[bowlX,0,0]);
  for(const [r,y] of [[.101,.102],[.092,.077]]) {
    kit.addOwned(new T.TorusGeometry(r,.004,6,40).rotateX(Math.PI/2),blue,[bowlX,y,0]);
  }
  batch("Chowder bowl and sourdough");
  kit.addOwned(new T.CylinderGeometry(.091,.087,.007,32),broth,[0,-.0035,0]);
  for(let i=0;i<32;i++){
    const r=.017+.06*(i%7)/6,a=i*2.4;
    const herb=i%3===1;
    kit.box(herb ? "#3e7928":i%3===0 ? "#fff7d8":"#ecb958",
      [r*Math.sin(a),0,r*Math.cos(a)],herb ? .005:.018,herb ? .004:.012,.011);
  }
  const soup=batch("Cod, potato and chives");
  const oval=new T.SphereGeometry(1,12,6);
  kit.add(oval.clone().scale(.021,.006,.029),metal,[0,0,0]);
  kit.span(metal,[.01,.001,.015],[.094,.086,.105],.009);
  kit.addOwned(oval.clone().scale(.013,.005,.028).rotateX(-.63).rotateY(.68),metal,[.092,.084,.103]);
  const spoon=batch("Spoon");
  kit.addOwned(oval.scale(.017,.004,.022),broth,[0,.006,0]);
  const mouthful=batch("Spoonful");
  const steamMaterial=new T.MeshBasicMaterial({color:"#fff6df",transparent:true,depthWrite:false});
  for(let i=-1;i<=1;i++) {
    const curve=new T.CatmullRomCurve3(Array.from({length:7},(_,j)=>
      new T.Vector3(i*.041+.009*Math.sin(j+i),j*.019,.012*Math.sin(j*.76+i))));
    kit.addOwned(new T.TubeGeometry(curve,12,.0035,4),"#ffffff",[0,0,0]);
  }
  const steam=new T.Mesh(kit.finish(),steamMaterial);
  tray.add(steam);
  world.add(tray);
  function update(time:number,eye:Pose,push:number,portions:number,lift:number,loaded:boolean) {
    tray.visible=true;
    tray.position.z=at.z-.473*(1-push);
    soup.visible=portions>0;
    soup.position.set(bowlX,.039+.051*portions,0);
    soup.scale.x=soup.scale.z=.66+.34*portions;
    steam.visible=soup.visible;
    steam.position.set(bowlX+.014*Math.sin(time*2),soup.position.y+.01,0);
    steam.scale.y=1+.22*Math.sin(time*3);
    steamMaterial.opacity=(.18+.06*Math.sin(time*3.8))*portions;
    // Lift out of the rim first, then bring the spoon towards the diner.
    const reach=smooth(lift,.16,1);
    const dx=eye.x-at.x,dz=eye.z-at.z,d=Math.max(.4,Math.hypot(dx,dz));
    const to=1-.20/d;
    spoon.position.set(bowlX+.014+(dx*to-bowlX)*reach,
      .092+lift*.533,.008+dz*to*reach);
    spoon.rotation.y=reach*Math.atan2(dx,dz);
    mouthful.visible=loaded && lift>.025;
    mouthful.position.copy(spoon.position);
    mouthful.rotation.copy(spoon.rotation);
  }
  return {tray,update};
}

export function chowderCounter(world:T.Group) {
  let setting:ReturnType<typeof placeSetting>|undefined;
  let phase:"idle"|"pass"|"ready"|"taste"|"empty"|"clear"="idle";
  let clock=0,started=0,portions=2,reach=0;
  const duration=1.38;
  function update(p:Pose,time:number,onFoot:boolean) {
    clock=time;
    if(phase==="idle")return;
    const elapsed=time-started;
    const away=!onFoot || Math.abs(p.height-pier.deck)>.35 || p.z<fishStand.z+1.35 ||
      Math.hypot(p.x-at.x,p.z-at.z)>2.25;
    if(away || elapsed<0 || phase==="clear" && elapsed>=duration) {
      setting!.tray.visible=false;
      phase="idle";
      reach=0;
      return;
    }
    const sliding=phase==="pass" || phase==="clear";
    const push=phase==="clear" ? 1-smooth(elapsed,.17,1.16):phase==="pass" ? smooth(elapsed,.17,1.16):1;
    reach=sliding ? smooth(elapsed,0,.71)*(1-smooth(elapsed,.83,duration)):0;
    if(phase==="pass" && elapsed>=duration)phase="ready";
    let lift=0,level=portions*.5;
    if(phase==="taste") {
      lift=Math.sin(Math.PI*Math.min(1,elapsed/duration))**2;
      level-=.5*smooth(elapsed,.12,.58);
      if(elapsed>=duration)phase=--portions ? "ready":"empty";
    }
    setting!.update(time,p,push,level,lift,phase==="taste" && elapsed<duration*.48);
  }
  function use() {
    if(phase==="idle") {
      setting??=placeSetting(world);
      setting.tray.visible=false;
      started=clock;
      portions=2;
      phase="pass";
      return "Cod, potatoes and a little smoked salt.";
    }
    if(phase==="ready") {
      started=clock;
      phase="taste";
      return portions===2 ? "Flaky cod and chives. Still hot.":"Just enough broth for the bread.";
    }
    if(phase==="empty") {
      phase="clear";
      started=clock;
      return "Thanks for bringing the bowl back.";
    }
    return "";
  }
  function offer(eye:Pose):Encounter|undefined {
    if(eye.z<fishStand.z+1.35 || Math.hypot(eye.x-at.x,eye.z-at.z)>2.25)return;
    const action=phase==="idle" ? "Try the chowder":phase==="ready" ?
      portions===2 ? "Take a spoonful":"Finish chowder":phase==="empty" ? "Return bowl":"";
    return {x:fishStand.x,z:fishStand.z+1.75,name:"Salt & Fin",action,reply:"",
      line:phase==="idle" ? "Fresh cod chowder with sourdough.":phase==="empty" ? "All done?":"Cod chowder",
      tray:phase==="idle" || phase==="clear" ? undefined:at,use:action ? use:undefined};
  }
  return {offer,update,get reach(){return reach;}};
}
