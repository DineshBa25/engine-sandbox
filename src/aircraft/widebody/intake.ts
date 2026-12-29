import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {alloy,axis,finish,paint,shadow,steel,type V} from "../jet/shape";
import {bladesPerFan,fanHz,fanRadius as radius,lastStageBlades} from "./fan";
import {cowlPaint} from "./cowl";
import {lastStage,stageDisc} from "./turbine";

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
        // The twelve liner joints belong to the barrel surface. Fade
        // their contrast as each groove becomes smaller than a pixel.
        float linerPx=length(fwidth(pLip));
        // Stay clear of the planar lip at x=5.36. Interpolated position
        // can fall on either side of that value when orbiting the cowl.
        if(cowlLocal.x>3.04 && cowlLocal.x<5.356 && dot(pLip,pLip)<2.5 && enamel<.5){
          // Attenuate daylight along the bypass duct. Keep longitudinal
          // panel joints on the liner as its sleeve slides aft.
          float a=atan(pLip.x,pLip.y);
          float joint=abs(sin(6.*a))*.24;
          float seam=1.-smoothstep(.002,.01+linerPx,joint);
          outgoingLight*=(.34+.92*smoothstep(3.04,5.36,cowlLocal.x))*
            (1.-.68*seam*min(1.,.014/max(.001,linerPx)))*reflection;
        }
        if(cowlLocal.x>5.36 && dot(pLip,pLip)<1.1 && enamel<.5){
          // Rolled sheet, darkened at the axial welds. Keep the lobe
          // fixed to the reflected horizon, including in parked views.
          float radius=max(.001,length(pLip));
          float a=atan(pLip.x,pLip.y);
          float px=max(.002,linerPx/radius);
          float seam=1.-smoothstep(0.,.048+px*4.,abs(sin(4.*a)));
          float grain=.047*sin(17.*a)+.027*cos(47.*a+.9*cowlLocal.x);
          float streak=(grain-.34*seam)*(1.-smoothstep(.017,.068,px));
          float shine=1.-smoothstep(.01,.48,abs(rayLip.y-.26));
          outgoingLight*=(1.+streak)*(reflection+.28*shine);
        }
        if(cowlLocal.x>.305 && cowlLocal.x<.795 && dot(pLip,pLip)<2.49){
          float arc=abs(cos(6.*atan(pLip.x,pLip.y)))*.25;
          float width=max(.002,linerPx*.5);
          float sum=1.-smoothstep(.006-width,.006+width,arc);
          outgoingLight*=1.-.72*sum*min(1.,.009/width);
        }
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
  // The bright cap meets a recessed annulus at the start of the
  // painted cone. Use the same profile at rest and under exposure.
  const shoulder=cone(.096);
  b.addOwned(axis([[-.705,0],[-.701,.014],[-.624,.087],[shoulder-.006,.092]],48),"#e6e7e6",centre);
  b.addOwned(axis([[shoulder-.006,.092],[shoulder,.096]],48),shadow,centre);
  const profile:[number,number][]=[];
  for(let i=3;i<=12;i++){
    const r=i*.032;
    profile.push([cone(r),r]);
  }
  const end=cone(.384);
  b.addOwned(axis(profile,48),"#1c2024",centre);
  b.addOwned(axis([[end,.384],[end+.006,.398]],48),steel,centre);
  b.addOwned(axis([[end+.006,.398],[end+.012,.443],[end+.035,.452]],48),running ? "#45484d":"#1e2127",centre);
  b.addOwned(axis([[end+.035,.452],[-.117,platform],[.241,platform]],48),"#d6cbb2",centre);
  if(!running)for(let i=0;i<12;i++){
    const at=point(end,.419,i*Math.PI/6);
    b.addOwned(axis([[-.009,.006],[-.009,.014],[.013,.017]],6),paint,at);
    b.addOwned(axis([[-.009,.006],[-.007,0]],6),shadow,at);
  }
  return b;
}

export function rotor(){
  function finishRotor(b:ReturnType<typeof model>,start:number,end=start){
    const turbine=b.vertices;
    lastStage(b,end>start);
    const g=b.finish();
    // Retain rotor coordinates when the airport bakes its parked
    // engines into a single mesh. Use the blade's actual sweep law.
    const p=g.attributes.position,blade=new T.BufferAttribute(new Int16Array(p.count*4),4,true);
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),z=p.getZ(i);
      // -1 is outside the fan's leading-angle range. It tags the
      // turbine even after the parked aircraft bakes its transforms.
      if(i>=turbine){blade.setXYZW(i,0,-1,y/radius,z/radius);continue;}
      const u=(Math.hypot(y,z)-platform+.003)/(radius-platform+.003);
      // The two vertices on the sweep line meet at the blade nose.
      // Do not paint a second edge on the next overlapping airfoil or
      // on the recessed disc visible between the roots.
      const v=(i-start)%9,edge=i<end && (v===0 || v===8);
      blade.setXYZW(i,i<start ? 0:edge ? 1:.625,i>=start ? leadingAngle(u):0,y/radius,z/radius);
    }
    g.setAttribute("fanBlade",blade);
    return g;
  }
  const b=spinner(false),start=b.vertices;
  blades(b);
  // At low N1 the spaces between the roots reveal the shadowed duct.
  // As the blades blur, their reflection also fills those spaces. Keep
  // this surface behind the trailing edges, inside the stationary liner.
  const aft=b.vertices;
  b.addOwned(axis([[.232,platform-.003],[.232,.61],[.232,.82],[.232,1.24],[.232,radius]],48),"#101921",centre);
  const g=finishRotor(b,start,aft),color=g.attributes.color;
  const finishColors=["#efece4","#c7c7c4","#8b8d8b","#595f63","#1a2027","#33383b","#565a5e","#878a88","#deddd6"].map(c=>new T.Color(c));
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
  return {blade:response(hz*bladesPerFan*.0092),sweep:Math.min(Math.PI,Math.PI*hz*.018),
    contrast:1-response(hz*bladesPerFan*.0055),turbine:response(hz*lastStageBlades*.0092)};
}

export function fanDrive(pivot:T.Group,geometry:ReturnType<typeof rotor>,scan=new T.Uniform(0)){
  const metal=alloy(.45,.25),blur=new T.Vector4(0,0,0,0);
  metal.onBeforeCompile=shader=>{
    shader.uniforms.fanExposure={value:blur};
    const vary="uniform vec4 fanExposure; varying vec4 rotorSample; varying vec3 bladeFace;\n";
    // Much less light reaches the rotor than the silver intake lip.
    shader.uniforms.inletSpill=scan;
    shader.fragmentShader=vary+"uniform float inletSpill;\n"+shader.fragmentShader
      .replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 yz=rotorSample.zw;
      float px=max(.0001,length(fwidth(yz))*.5);
      float rFan=length(yz);
      float azimuth=rFan>.001 ? atan(yz.x,yz.y):0.;
      if(rotorSample.y<-.5){
        diffuseColor.rgb*=.66+.34*sin(PI*clamp((rFan-.46)/.265,0.,1.));
      }else if(rotorSample.x<.5 && rFan<.092){
        // Six countersunk fasteners. Suppress their contrast once
        // motion or distance would make them flash between frames.
        float arc=sin(3.*azimuth)*.022;
        float bolt=length(vec2(rFan-.067,arc));
        float spot=1.-smoothstep(.006-px,.006+px,bolt);
        diffuseColor.rgb*=1.-.87*spot*(1.-fanExposure.x)*min(1.,.007/px);
      }else if(rotorSample.x<.5 && rFan<.388){
        // Integrate the spiral painted on the cone over its angular
        // travel. Convolve its width with the projected pixel footprint.
        float t=(rFan-.09)/.27;
        float theta=2.86+8.69*t;
        float gap=abs(mod(azimuth-theta+PI,PI2)-PI);
        float halfPaint=(.006+.008*clamp(6.*t,0.,1.))*8.69/.27;
        float halfArc=min(PI,fanExposure.y+px*(8.69/.27+1./rFan));
        float span=halfArc+halfPaint;
        float fill=2.*min(halfArc,halfPaint);
        float paint=(clamp(span-gap,0.,fill)+clamp(span+gap-PI2,0.,fill))/(2.*halfArc);
        paint*=1.-smoothstep(.135,.135+max(.006,px),abs(rFan-.225));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.951,.808),paint);
      }else if(rotorSample.x<.5){
        // Individual platform seams between roots, in rotor coordinates.
        float seam=abs(sin(12.*azimuth+.57))*(rFan/12.);
        float mark=1.-smoothstep(.002-px,.002+px,seam);
        diffuseColor.rgb*=1.-.8*mark*min(1.,.005/px)*(1.-fanExposure.x);
      }else if(fanExposure.x>0.){
        // The 24 leading edges merge into an annular reflection. Filter
        // the residual sheen by both blade-passing speed and pixel size.
        float phase=${bladesPerFan}.0*(azimuth-rotorSample.y);
        float visible=1.-smoothstep(.55,1.8,${bladesPerFan}.0*px/rFan);
        float gleam=.84*cos(phase)+.16*cos(2.*phase);
        diffuseColor.rgb*=1.+fanExposure.x*fanExposure.z*visible*gleam;
      }`)
      .replace("#include <opaque_fragment>",`
      // The inlet sees a strip of sky above the apron. Its reflection
      // turns across the titanium blades and the dark spinner as the
      // observer moves. Keep the bright edge on the actual swept nose.
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky=smoothstep(-.13,.28,ray.y);
      vec3 light=vec3(inletSpill*.52);
      #if NUM_HEMI_LIGHTS > 0
        light+=hemisphereLights[0].skyColor;
      #endif
      if(rotorSample.y<-.5){
        outgoingLight=outgoingLight*.72+light*diffuseColor.rgb*(.05+.14*sky);
      }else if(rotorSample.x<.5){
        float coat=rFan<.092 ? .27:rFan<.39 ? .045:.087;
        outgoingLight+=light*coat*(.027+.84*sky+.28*smoothstep(.62,.95,ray.y));
      }else{
        float line=smoothstep(.63,.97,rotorSample.x)*min(1.,.006/px);
        outgoingLight+=light*(1.-fanExposure.x)*(.245*line+.073*sky*diffuseColor.rgb);
        // The reflection from the turning airfoils stays fixed relative
        // to the sky, even when every blade edge merges during exposure.
        vec3 sheen=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(bladeFace)),viewMatrix);
        float broad=smoothstep(-.35,.68,sheen.y);
        float softBox=1.-smoothstep(.01,.45,abs(sheen.y-.36));
        float rim=smoothstep(.93,1.29,rFan)*(1.-smoothstep(1.29,1.455,rFan));
        float fillet=smoothstep(.48,.552,rFan)*(1.-smoothstep(.552,.64,rFan));
        float polished=.46+.81*broad+.19*softBox+.16*rim-.23*fillet;
        outgoingLight*=mix(1.,polished,fanExposure.x);
        outgoingLight+=light*fanExposure.x*(.019*broad+.013*softBox)*smoothstep(.5,.69,rFan);
      }
      outgoingLight+=inletSpill*diffuseColor.rgb*vec3(.25,.232,.204);
      #include <opaque_fragment>`);
    shader.vertexShader=vary+"attribute vec4 fanBlade;\n"+shader.vertexShader.replace("#include <beginnormal_vertex>",`
      #include <beginnormal_vertex>
      rotorSample=vec4(fanBlade.xy,fanBlade.zw*${radius});
      float r=length(rotorSample.zw);
      bladeFace=vec3(0.,0.,1.);
      if(fanBlade.y<-.5){
        // Same shutter as the fan, many more blade passages per turn.
        float smear=fanExposure.w;
        vColor.rgb=mix(vColor.rgb,vec3(.092,.094,.093),smear);
        objectNormal=normalize(mix(objectNormal,vec3(1.,0.,0.),smear));
      }else if(fanBlade.x>.5){
        // Follow the changing slope of the leading edge from the dark
        // root platform through the bright shoulder to the swept tip.
        float u=clamp((r-.473)/${radius-platform+.003},0.,1.);
        float slope=-.035+.102*PI*cos(PI*u)-.306*u*u;
        vec3 radial=vec3(-1.,rotorSample.zw*slope/r);
        // Mid-chord face normal from the same stagger, bow and twist
        // as bladeRow. Average the face reflection separately from
        // the normal of the swept leading-edge envelope.
        float chord=.30-.051*u-.102*sin(PI*u)+.102*u*u*u;
        float stagger=chord/(r*(.156+.246*u));
        float sweep=r*(.064*PI*cos(PI2*u)-.05*PI*cos(PI*u)+.348*u*u+.123);
        vec2 unitRadial=rotorSample.zw/r;
        vec2 tilt=(slope-stagger*sweep)*unitRadial-stagger*vec2(unitRadial.y,-unitRadial.x);
        bladeFace=normalize(normalMatrix*vec3(-1.,tilt));
        float face=smoothstep(.012,.29,u)*(1.-.76*smoothstep(.60,1.,u));
        vColor.rgb=mix(vColor.rgb,vec3(.037,.043,.052)+face*vec3(.212,.23,.257),fanExposure.x);
        objectNormal=normalize(mix(objectNormal,normalize(radial),fanExposure.x));
      }else{
        float flange=smoothstep(.384,.4,r)*(1.-smoothstep(.44,.453,r));
        vColor.rgb=mix(vColor.rgb,vec3(.18,.19,.215),flange*fanExposure.x);
      }`).replace("#include <begin_vertex>",`
      #include <begin_vertex>
      // As the LP highlights merge, bring the projected blade tips
      // inside the annulus. Keep a small axial clearance so the
      // faces never coincide. Paused and parked poses stay untouched.
      if(fanBlade.y<-.5 && fanExposure.w>0.){
        transformed.x=mix(transformed.x,${stageDisc},.96*fanExposure.w);
      }`);
  };
  metal.side=T.FrontSide;
  const detail=finish(pivot,geometry.still,metal,"Fan");
  const running=finish(pivot,geometry.fast,metal,"Fan at speed");
  running.visible=false;
  return (angle:number,n1:number)=>{
    pivot.rotation.x=angle;
    const {blade,sweep,contrast,turbine}=exposure(n1);
    running.visible=blade>=.99;
    detail.visible=!running.visible;
    blur.set(running.visible ? 1:blade,sweep,contrast,turbine);
  };
}
