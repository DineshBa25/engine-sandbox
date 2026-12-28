import * as T from "three";
import type {model} from "../../city/harbor/model";
import {shadow,silver,type V} from "../jet/shape";
import type {Circuit} from "./circuit";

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
const scanStations=[16.54,16.98];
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
  const fromView=new T.Uniform(new T.Matrix4()),power=new T.Uniform(new T.Vector2());
  const scan=new T.Uniform(0);
  metal.onBeforeCompile=shader=>{
    shader.uniforms.fromView=fromView;
    shader.uniforms.wash=power;
    shader.vertexShader="uniform mat4 fromView; varying vec3 station;\n"+shader.vertexShader.replace("#include <project_vertex>",`
      #include <project_vertex>
      station=(fromView*mvPosition).xyz;`);
    shader.fragmentShader=`
      uniform mat4 fromView;
      uniform vec2 wash;
      varying vec3 station;
      float pool(vec2 uv){return 1.-smoothstep(.015,1.,dot(uv,uv));}
    `+shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 p=vec3(station.xy,abs(station.z));
      if(wash.x>0. && p.x<51. && p.z>3.4){
        vec3 n=mat3(fromView)*normal;
        n.z*=sign(station.z);
        vec3 ray=p-vec3(${scanStations[0]},5.48,3.45);
        float d=ray.z;
        if(d>1.){
          // A shallow fan along the leading edge and a second, lower
          // beam across the intake lips. Feather the spill on the cowls.
          float wing=pool((ray.xy-vec2(${scanStations[1]}-${scanStations[0]}+.865*d,.055*d))/vec2(4.6+.15*d,1.47+.085*d));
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
        }else if(abs(ray.y)<.145 && abs(ray.x-.22)<.38 && dot(ray.yz,vec2(-.217,.976))>.049){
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
  return {scan,update(camera:T.Camera,s:Circuit,night:number){
    const light=inspectionPower(s,night);
    power.value.set(light.scan,light.logo);
    scan.value=light.scan;
    if((!light.scan && !light.logo) || !root.visible)return;
    root.updateWorldMatrix(true,false);
    camera.updateWorldMatrix(true,false);
    fromView.value.copy(root.matrixWorld).invert().multiply(camera.matrixWorld);
  }};
}
