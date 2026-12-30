import * as T from "three";
import type {model} from "../../city/harbor/model";
import {shadow,silver,type V} from "../jet/shape";
import type {Circuit} from "./circuit";
import {beaconX,scanStations} from "./dimensions";
import type {ExteriorLights} from "./signals";

// At grazing angles a wheel well roof can cover one MSAA sample
// without covering the pixel centre. Extrapolating its logarithmic
// depth to the centre put the roof in front of the closed radome.
// Interpolate at a covered point. Keep Three's depth formula and
// leave the shared shader chunks untouched.
const covered=(chunk:string)=>chunk.replace("varying float vFragDepth;","centroid varying float vFragDepth;");
const vertexDepth=covered(T.ShaderChunk.logdepthbuf_pars_vertex);
const fragmentDepth=covered(T.ShaderChunk.logdepthbuf_pars_fragment);
export function coveredDepth(shader:T.WebGLProgramParametersWithUniforms){
  shader.vertexShader=shader.vertexShader.replace("#include <logdepthbuf_pars_vertex>",vertexDepth);
  shader.fragmentShader=shader.fragmentShader.replace("#include <logdepthbuf_pars_fragment>",fragmentDepth);
}

// A380 ATA 33. WING is a crew switch. Auto is a simulator convenience
// for the guided circuit and cold starts in poor light. LOGO follows
// ground contact or extended slats, independently of the gear lever.
export function inspectionPower(s:Circuit,night:number){
  const scan=s.wingLights==="Auto" ? (s.n1.some(n=>n>0) ? night:0):Number(s.wingLights==="On");
  const logo=s.height===0 || s.slats>0 ? night:0;
  return {scan,logo};
}

// Two flush lamps per side just under the main deck window line. Share
// the fairing batch, including the unpowered lenses at a parked stand.
export function scanLamps(b:ReturnType<typeof model>){
  for(const side of [-1,1])for(const x of scanStations){
    const rim=(i:number,r:number,d:number):V=>{
      const a=i*Math.PI/6,h=r*Math.sin(a);
      return [x+r*Math.cos(a),5.48+h*.976-d*.217,side*(3.45+d*.976+h*.217)];
    };
    for(let i=0;i<12;i++){
      const a=rim(i,.14,-.017),c=rim(i,.122,.035),e=rim(i,.097,.049);
      const d=rim(i+1,.14,-.017),f=rim(i+1,.122,.035),g=rim(i+1,.097,.049);
      b.faces(shadow,[a,c,d,d,c,f]);
      b.faces(silver,[c,e,f,f,e,g]);
      b.faces("#395069",[e,rim(i,0,.057),g]);
    }
  }
}

// Project onto the aircraft's own metal only. Reconstruct station from
// the *deformed* vertex, so the slats, translating cowls and flexing
// pylons pass through fixed pools of light as the aircraft moves.
export function inspection(root:T.Group,metal:T.MeshStandardMaterial){
  const fromView=new T.Uniform(new T.Matrix4()),power=new T.Uniform(new T.Vector4());
  const scan=new T.Uniform(0),lenses=new T.Uniform<T.Vector3[]>([]),beacon=new T.Uniform(0);
  const inspectionEye=new T.Uniform(new T.Vector3());
  metal.onBeforeCompile=shader=>{
    coveredDepth(shader);
    shader.uniforms.fromView=fromView;
    shader.uniforms.wash=power;
    shader.uniforms.lenses=lenses;
    shader.uniforms.beacon=beacon;
    shader.uniforms.inspectionEye=inspectionEye;
    shader.vertexShader="uniform mat4 fromView; varying vec3 station;\n"+shader.vertexShader.replace("#include <project_vertex>",`
      #include <project_vertex>
      station=(fromView*mvPosition).xyz;`);
    shader.fragmentShader=`
      uniform mat4 fromView;
      uniform vec4 wash;
      uniform vec3 lenses[2];
      uniform float beacon;
      uniform vec3 inspectionEye;
      varying vec3 station;
      float pool(vec2 uv){return 1.-smoothstep(.015,1.,dot(uv,uv));}
    `+shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 p=vec3(station.xy,abs(station.z));
      // Virtual work lights on the detail cameras. Feather a wider,
      // longer pool across the receding wing than in the gear bay.
      if(inspectionEye.x>0. && (p.y<4.7 || inspectionEye.x>1.)){
        vec3 eye=normalize(vViewPosition);
        float amount=smoothstep(.82,1.,eye.z)/(1.+.034*dot(vViewPosition,vViewPosition));
        float incidence=max(0.,dot(normal,eye));
        outgoingLight+=amount*(diffuseColor.rgb*(.13+.77*incidence)+.076*pow(incidence,16.));
      }
      if(inspectionEye.y>0.){
        vec3 eye=normalize(vViewPosition);
        float amount=inspectionEye.y*smoothstep(.74,.985,eye.z)/(1.+inspectionEye.z*dot(vViewPosition,vViewPosition));
        float incidence=max(0.,dot(normal,eye));
        outgoingLight+=amount*vec3(1.,.94,.848)*(diffuseColor.rgb*(.19+.53*incidence)+.058*pow(incidence,18.));
      }
      if(wash.z>0. && p.z>35.){
        // Colour stays on the fence even when viewed outside the direct
        // navigation sector. The strobe briefly catches the outer slat.
        vec3 lens=station.z>0.?vec3(1.,.012,.004):vec3(.009,1.,.25);
        vec3 lamp=station.z>0.?lenses[0]:lenses[1];
        vec2 offset=p.xz-lamp.xz;
        float h=p.y-lamp.y;
        outgoingLight+=wash.z*(lens*pool(offset*1.24)*.23*exp(-6.*h*h)+
          wash.w*pool(offset*.206)*(diffuseColor.rgb+.085)*.46);
      }
      if(beacon>0. && p.x<39. && p.x>20.){
        // Only the underside of the fairing and inboard gear see the
        // lower beacon. Catch the upper flash along the wing root.
        float x=p.x-${beaconX};
        float belly=pool(vec2(x*.24,p.z*.27))*(1.-smoothstep(1.84,2.55,p.y));
        float wing=pool(vec2((x-2.)*.14,(p.z-4.)*.115))*smoothstep(4.8,5.8,p.y);
        outgoingLight+=beacon*vec3(1.,.014,.004)*(belly*.34+wing*.092)*(diffuseColor.rgb+.067);
      }
      if(wash.x>0. && p.x<51. && p.z>3.4){
        vec3 n=mat3(fromView)*normal;
        n.z*=sign(station.z);
        vec3 ray=p-vec3(${scanStations[0]},5.48,3.45);
        float d=ray.z;
        if(d>1.){
          // A shallow fan along the leading edge and a second, lower
          // beam across the intake lips. Feather the spill on the cowls.
          float wing=pool((ray.xy-vec2(${scanStations[1]}-${scanStations[0]}+.774*d,.055*d))/vec2(4.6+.15*d,1.47+.085*d));
          float inlet=pool((ray.xy-vec2(.55*d,-.13*d))/vec2(2.56+.112*d,1.42+.108*d));
          vec3 l=-normalize(ray);
          float incidence=max(0.,dot(n,l));
          float falloff=smoothstep(1.,5.,d)/(1.+.0021*d*d);
          float beam=(wing+.94*inlet)*falloff*wash.x;
          vec3 eye=normalize(mat3(fromView)*vViewPosition);
          eye.z*=sign(station.z);
          float glint=pow(max(0.,dot(reflect(-l,n),eye)),21.);
          outgoingLight+=vec3(1.,.906,.764)*beam*(
            diffuseColor.rgb*(.135+1.05*incidence)+.057*incidence+.42*glint*incidence);
        }else if(abs(ray.y)<.145 && p.x>16.39 && p.x<18.7 && dot(ray.yz,vec2(-.217,.976))>.049){
          outgoingLight+=vec3(3.1,2.86,2.46)*wash.x;
        }
      }
      if(wash.y>0. && p.x>53. && p.y>10. && p.z<2.){
        vec2 fin=vec2(p.x-65.3-.39*(p.y-16.5),p.y-16.5);
        float lamp=pool(fin/vec2(6.85,9.4))*smoothstep(10.,12.,p.y);
        outgoingLight+=vec3(1.,.93,.82)*wash.y*lamp*(diffuseColor.rgb*.86+.026);
      }
      #include <opaque_fragment>`);
  };
  return {scan,update(camera:T.Camera,light:ExteriorLights,bay:"gear"|"flap"|"taxi"|false,wing:"full"|"detail"|false){
    // The full-span camera sits much farther away than the close-ups.
    // Extend the work light's reach without increasing near brightness.
    // The ventral camera illuminates the nose leg in low light. Keep
    // its exposure local to the airframe and independent of WING.
    if(bay==="taxi")inspectionEye.value.set(0,light.night,.009);
    else inspectionEye.value.set(bay==="flap" ? 2:Number(!!bay),wing ? Math.min(light.night,light.scan):0,wing==="full" ? .003:.009);
    power.value.set(light.scan,light.logo,light.night,light.wing);
    lenses.value=light.lenses;
    beacon.value=light.beacon*light.night;
    scan.value=light.scan;
    if((!light.scan && !light.night && !bay) || !root.visible)return;
    root.updateWorldMatrix(true,false);
    camera.updateWorldMatrix(true,false);
    fromView.value.copy(root.matrixWorld).invert().multiply(camera.matrixWorld);
  }};
}
