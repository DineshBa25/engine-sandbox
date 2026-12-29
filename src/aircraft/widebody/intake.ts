import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {alloy,axis,finish,paint,shadow,steel,type V} from "../jet/shape";
import {bladesPerFan,fanHz,fanRadius as radius} from "./fan";
import {cowlPaint} from "./cowl";

// The Trent 900 has a 116-inch swept fan. The twist, bow, spinner
// profile and liner stations are visual estimates in metres.
const point=(x:number,r:number,a:number):V=>[x,r*Math.sin(a),r*Math.cos(a)];
const centre:V=[0,0,0];

export function intake(b:ReturnType<typeof model>,at:V){
  // The lip shares its last two rings with the cowl and acoustic barrel.
  // Profiles below run from the case to the inner barrel. The lathe
  // needs the opposite winding so shadow bias points out of the skin
  // on the lip, and into the open duct past its leading edge.
  const band=(color:string,section:[number,number][])=>b.addOwned(axis(section.reverse(),48),color,at);
  band("#e0e6ea",[[.34,1.86],[.206,1.845],[.104,1.816],[.04,1.775],[0,1.702],
    [.009,1.648],[.06,1.606],[.157,1.572],[.261,1.555]]);
  band("#56626b",[[.261,1.555],[.305,1.548]]);
  band("#656762",[[.305,1.548],[.795,1.495]]);
  band(steel,[[.795,1.495],[.824,1.494]]);
  band("#35383b",[[.824,1.494],[1.325,1.494],[1.4,1.436]]);
  band("#101921",[[1.4,1.436],[1.406,.01]]);
  // Narrow panel joints run along the barrel, clear of the swept tips.
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6;
    b.addOwned(loft([[.313,1.54],[.785,1.489]].map(([x,r])=>[point(x,r,a-.005),point(x,r,a+.005)])),shadow,at);
  }
}

// Shared by the cowls and moving sleeves. Keep the existing scan
// light, but let the bare inlet ring reflect a broader strip of the
// environment than the painted case. Filter the joints in screen space
// instead of laying strips of geometry over the lip.
export function nacelleMetal(metal:T.MeshStandardMaterial){
  const m=metal.clone();
  m.map=cowlPaint();
  m.onBeforeCompile=(shader,renderer)=>{
    metal.onBeforeCompile(shader,renderer);
    const varying="varying vec3 cowlLocal;\n";
    shader.vertexShader="attribute vec3 cowlStation;\n"+varying+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      cowlLocal=cowlStation;`);
    shader.fragmentShader=varying+shader.fragmentShader
      .replace("#include <metalnessmap_fragment>",`
        #include <metalnessmap_fragment>
        float lip=1.-smoothstep(.333,.341,cowlLocal.x);
        float enamel=step(.01,vMapUv.x);
        roughnessFactor=mix(roughnessFactor,.346,enamel);
        metalnessFactor=mix(metalnessFactor,.39,lip);
        roughnessFactor=mix(roughnessFactor,.31,lip);`)
      .replace("#include <opaque_fragment>",`
        vec2 pLip=cowlLocal.yz;
        float joint=(pLip.x*pLip.x-pLip.y*pLip.y)*.294;
        float edge=max(.002,fwidth(joint));
        float line=1.-smoothstep(0.,.006+edge,abs(joint));
        vec3 rayLip=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float skyLip=smoothstep(-.16,.23,rayLip.y);
        vec3 reflection=mix(vec3(.81,.76,.71),vec3(1.26,1.34,1.41),skyLip);
        outgoingLight*=mix(vec3(1.),reflection,enamel*.57);
        outgoingLight*=mix(vec3(1.),reflection*(1.-.44*line*min(1.,.011/edge)),lip);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>"380-cowl:"+metal.customProgramCacheKey();
  return m;
}

const platform=.476;
const spanR=[0,.086,.2,.34,.49,.63,.77,.9,1];
const leadingX=(u:number)=>-.084-.035*u+.102*Math.sin(Math.PI*u)-.102*u**3;
const leadingAngle=(u:number)=>.032*Math.sin(2*Math.PI*u)-.05*Math.sin(Math.PI*u)+.116*u**3;

// A thin lens section with a rounded nose and sharp trailing edge. The
// pressure side returns to the same leading edge. Less stagger at the
// platform opens the space between adjacent roots.
function bladeRow(a:number,u:number){
  const r=platform-.003+u*(radius-platform+.003);
  const edge=leadingX(u),lead=a+leadingAngle(u);
  const surface=(v:number,side:number)=>{
    const thickness=(.028-.017*u)*2.6*Math.sqrt(v)*(1-v);
    const x=edge+v*(.216-.086*u-edge)-side*thickness;
    const angle=lead+(.156+.246*u)*v+.042*Math.sin(v*Math.PI)+side*thickness*.53/r;
    return point(x,r,angle);
  };
  return [surface(0,0),surface(.027,1),surface(.21,1),surface(.55,1),surface(1,0),
    surface(.55,-1),surface(.21,-1),surface(.027,-1),surface(0,0)];
}

function blades(b:ReturnType<typeof model>){
  const pitch=2*Math.PI/bladesPerFan;
  for(let i=0;i<bladesPerFan;i++){
    const a=i*pitch;
    const rows=spanR.map(u=>bladeRow(a,u));
    const g=loft(rows,undefined,true),last=g.attributes.position.count-9;
    // Cap the tip. The root enters the segmented cylindrical platform.
    const cap=[0,7,1,1,6,2,1,7,6,2,5,3,2,6,5,3,5,4];
    g.setIndex([...g.index!.array,...cap.map(j=>j+last)]);
    b.addOwned(g,steel,centre);
  }
}

function spinner(running:boolean){
  const b=model();
  const cone=(r:number)=>-.656+.28*r+1.78*r*r+1.28*r**4;
  const profile:[number,number][]=[];
  for(let i=0;i<=12;i++){
    const r=i*.032;
    profile.push([cone(r),r]);
  }
  const end=cone(.384);
  b.addOwned(axis(profile,48),"#1c2024",centre);
  // The spiral is paint on the curved nose cone. Taper it towards the
  // centre and leave the outer retaining band free for the fasteners.
  const curl=Array.from({length:81},(_,i)=>{
    const v=i/80,r=.04+.302*v,a=2.86+v*8.69;
    const half=.004+.012*Math.min(1,6*v);
    return [r-half,r,r+half].map(t=>point(cone(t)-.006,t,a));
  });
  b.addOwned(loft(curl),"#ffedcd",centre);
  b.addOwned(axis([[end,.384],[end+.006,.398]],48),steel,centre);
  b.addOwned(axis([[end+.006,.398],[end+.012,.443],[end+.035,.452]],48),running ? "#737780":"#444853",centre);
  b.addOwned(axis([[end+.035,.452],[-.117,platform],[.241,platform]],48),"#aaa9a0",centre);
  if(!running)for(let i=0;i<12;i++){
    const at=point(end,.419,i*Math.PI/6);
    b.addOwned(axis([[-.009,.009],[-.009,.02],[.013,.024]],6),paint,at);
    b.addOwned(axis([[-.009,.009],[-.007,0]],6),shadow,at);
  }
  return b;
}

export function rotor(){
  function finishRotor(b:ReturnType<typeof model>,start:number){
    const g=b.finish();
    const blade=new Uint8Array(g.attributes.position.count);
    g.setAttribute("fanBlade",new T.BufferAttribute(blade.fill(1,start),1));
    return g;
  }
  const b=spinner(false),start=b.vertices;
  blades(b);
  // At low N1 the spaces between the roots reveal the shadowed duct.
  // As the blades blur, their reflection also fills those spaces. Keep
  // this surface behind the trailing edges, inside the stationary liner.
  const aft=b.vertices;
  b.addOwned(axis([[.232,platform-.003],[.232,.61],[.232,.82],[.232,1.24],[.232,radius]],48),"#101921",centre);
  const g=finishRotor(b,start),color=g.attributes.color;
  const finishColors=["#d8d8ce","#b9bab4","#747876","#525355","#1a2027","#303336","#474d52","#7d8284","#c4c1b8"].map(c=>new T.Color(c));
  for(let i=start;i<aft;i++){
    const c=finishColors[(i-start)%finishColors.length];
    color.setXYZ(i,c.r,c.g,c.b);
  }
  // Use the same radial profile for the time-averaged reflection after
  // the individual highlights merge. The spinner stays at its true angle.
  const mean=axis(spanR.map(u=>[leadingX(u),platform-.003+u*(radius-platform+.003)]),48);
  const fast=spinner(true),first=fast.vertices;
  fast.addOwned(mean,steel,centre);
  return {still:g,fast:finishRotor(fast,first)};
}

// Model finite exposure at two frequencies. The blade-passing highlights
// merge well before the single spinner spiral does. Keep the physical
// geometry and angular position for every N1, including paused inspection.
export function exposure(n1:number){
  const hz=fanHz(n1);
  const response=(turns:number)=>1-Math.exp(-turns*turns);
  return {blade:response(hz*bladesPerFan*.0092),spinner:response(hz*.035)};
}

export function fanDrive(pivot:T.Group,geometry:ReturnType<typeof rotor>,scan=new T.Uniform(0)){
  const metal=alloy(.45,.25),blur=new T.Vector2();
  metal.onBeforeCompile=shader=>{
    shader.uniforms.fanExposure={value:blur};
    // Much less light reaches the rotor than the silver intake lip.
    shader.uniforms.inletSpill=scan;
    shader.fragmentShader="uniform float inletSpill;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      outgoingLight+=inletSpill*diffuseColor.rgb*vec3(.25,.232,.204);
      #include <opaque_fragment>`);
    shader.vertexShader="uniform vec2 fanExposure; attribute float fanBlade;\n"+shader.vertexShader.replace("#include <beginnormal_vertex>",`
      #include <beginnormal_vertex>
      float r=length(position.yz);
      if(fanBlade>.5){
        // At speed the annulus has a nearly continuous radial reflection.
        vec3 radial=vec3(-1.,position.yz*(.65-r*.55));
        float face=smoothstep(.39,.73,r)*(1.-.38*smoothstep(1.13,1.5,r));
        vColor.rgb=mix(vColor.rgb,vec3(.043,.044,.05)+face*vec3(.142,.146,.15),fanExposure.x);
        objectNormal=normalize(mix(objectNormal,normalize(radial),fanExposure.x));
      }else{
        float ring=1.-smoothstep(.04,.35,r);
        vColor.rgb=mix(vColor.rgb,vec3(.045,.047,.05)+ring*vec3(.16,.13,.092),fanExposure.y*(1.-smoothstep(.38,.4,r)));
        float flange=smoothstep(.384,.4,r)*(1.-smoothstep(.44,.453,r));
        vColor.rgb=mix(vColor.rgb,vec3(.18,.19,.215),flange*fanExposure.x);
      }`);
  };
  metal.side=T.FrontSide;
  const detail=finish(pivot,geometry.still,metal,"Fan");
  const running=finish(pivot,geometry.fast,metal,"Fan at speed");
  running.visible=false;
  return (angle:number,n1:number)=>{
    pivot.rotation.x=angle;
    const {blade,spinner}=exposure(n1);
    running.visible=blade>=.99;
    detail.visible=!running.visible;
    blur.set(running.visible ? 1:blade,spinner);
  };
}
