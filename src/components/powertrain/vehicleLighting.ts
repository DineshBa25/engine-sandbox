import * as T from "three";
import { canopyLights as led, pumpRoof as roof } from "../../city/fuel";
import { lampLimit, type StreetLamps } from "../../city/streetLamps";
import { unitsPerMetre as scale, vehicleLayout, type RoadLayout } from "./layout";
import type { VehicleModel } from "./vehicles";
import type { Latch } from "./integra/latches";

const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
const fixed=(n:number)=>n.toFixed(6);

// The lens has a tight reflection on paint and glass and a broader return
// on trim. The two ends of a car can pass under a roof at different times.
const roadway=`
  if(vehicleLights.z>0.) {
    vec3 streetPoint=(worldPoint-vec3(0.,${fixed(ground)},0.))/${fixed(scale)};
    float station=clamp(dot(streetAxis.xy,streetPoint.xz-streetAxis.zw),-1.,1.);
    vec3 weights=vec3(max(-station,0.),1.-abs(station),max(station,0.));
    vec3 reflection=reflect(-V,N);
    float rim=1.-clamp(dot(N,V),0.,1.);
    float gloss=1.-smoothstep(.19,.79,roughnessFactor);
    for(int i=0;i<${lampLimit};i++) {
      vec4 source=roadwayLights[i];
      if(source.w==0.)break;
      vec3 delta=source.xyz-streetPoint;
      float reach=dot(weights,roadwayRays[i].xyz);
      float d2=dot(delta,delta)+.01;
      float gain=source.w*vehicleLights.z*reach*54./(11.+d2);
      vec3 warm=vec3(1.,.659,.365)*gain;
      vec3 L=delta*inversesqrt(d2);
      float direct=max(dot(N,L),0.);
      reflectedLight.indirectDiffuse+=warm*diffuseColor.rgb*(.16+.86*direct);
      float spread=.009+.28*roughnessFactor*roughnessFactor+.42/d2;
      float lobe=spread/(spread+max(0.,1.-dot(L,reflection)));
      reflectedLight.indirectSpecular+=warm*gloss*(.42+rim*rim)*
        (.016*(.33+direct)+1.8*lobe*lobe*smoothstep(.0,.18,direct));
    }
  }
`;

// Evaluate the closest rectangle in the regular array. A view ray reflected
// by the clearcoat meets the same physical lights that are visible overhead.
const fixtures=`
  vec2 panelDistance(vec2 p) {
    const float spacing=${fixed(led.spacing)};
    const float inner=${fixed(led.rows[0])},outer=${fixed(led.rows[1])};
    float x=clamp(floor(p.x/spacing+.5),-2.,2.)*spacing;
    return vec2(abs(p.x-x),min(abs(abs(p.y)-inner),abs(abs(p.y)-outer)));
  }
`;
const forecourt=`
  if (vehicleLights.x>0.) {
    vec3 p=(worldPoint-vec3(${fixed(roof.x*scale)},${fixed(ground)},${fixed(roof.z*scale)}))/${fixed(scale)};
    vec2 edge=vec2(${fixed(roof.length/2)},${fixed(roof.width/2)})-abs(p.xz);
    float cover=smoothstep(-1.5,2.,min(edge.x,edge.y));
    float height=${fixed(led.y)}-p.y;
    float strength=vehicleLights.x*cover*smoothstep(0.,1.,height);
    vec2 d=panelDistance(p.xz);
    float pool=1./(1.+.084*dot(d,d));
    float up=max(N.y,0.);
    vec3 lamp=vec3(1.,.956,.895)*strength;
    // Broad light from adjacent panels and the diffuse return off concrete.
    reflectedLight.indirectDiffuse+=lamp*diffuseColor.rgb*(.19+.23*pool+up*(.32+.51*pool));
    vec3 bounce=reflect(-V,N);
    if(bounce.y>.08) {
      vec2 hit=p.xz+bounce.xz*(height/bounce.y);
      vec2 miss=max(vec2(0.),panelDistance(hit)-vec2(${fixed(led.length/2)},${fixed(led.width/2)}));
      float blur=.15+roughnessFactor*roughnessFactor*height;
      float lobe=blur*blur/(blur*blur+dot(miss,miss));
      float spec=1.-smoothstep(.18,.74,roughnessFactor);
      float rim=1.-clamp(dot(N,V),0.,1.);
      reflectedLight.indirectSpecular+=lamp*spec*(.021*pool+.49*lobe*lobe)*(.45+rim*rim)*smoothstep(.08,.48,bounce.y);
    }
  }
`;

// A courtesy light is triggered by a door, never by the bonnet. The
// Integra's door-activated setting holds for about thirty seconds.
export function courtesyLight(model:VehicleModel) {
  const duration=model==="integra" ? 30:18;
  let hold=0,level=0;
  return (dt:number,open:Latch|undefined,running:boolean,active=true)=>{
    const door=!!open?.endsWith("Door");
    if(!active)hold=level=0;
    else {
      hold=door ? duration:running ? 0:Math.max(0,hold-dt);
      level=hold>0 ? Math.min(1,level+dt*5):Math.max(0,level-dt*(running ? 2.5:1.2));
    }
    return level;
  };
}

const layout={
  integra:{front:-.06,rear:.843,height:1.293,side:.082},
  sierra:{front:-.16,rear:1.14,height:1.802,side:.089},
};
type Cabin=typeof layout.integra;

// The pair of front map lenses and a rear diffuser share a single draw
// when lit. Attach to the headliner so they follow body pitch and roll.
function mapLamps(body:T.Group,row:Cabin,truck:boolean) {
  const room=body.getObjectByName("Interior");
  if(!room)return;
  const m=new T.MeshBasicMaterial({toneMapped:false});
  const lamps=new T.InstancedMesh(new T.BoxGeometry(),m,3);
  const stamp=new T.Object3D(),u=truck ? scale:1;
  for(let i=0;i<3;i++) {
    const rear=i===2;
    stamp.position.set((rear ? row.rear:row.front)*u,row.height*u+(truck ? ground:0),
      (rear ? 0:i===0 ? -row.side:row.side)*u);
    stamp.rotation.z=truck ? 0:rear ? -.12:.198;
    stamp.scale.set((rear ? .071:.064)*u,.012*u,(rear ? .149:.047)*u);
    stamp.updateMatrix();
    lamps.setMatrixAt(i,stamp.matrix);
  }
  lamps.name="Cabin courtesy lamps";
  lamps.visible=false;
  room.add(lamps);
  return (level:number)=>{
    lamps.visible=level>0;
    m.color.setRGB(level,.84*level,.66*level);
  };
}

// Vehicle coordinates in metres above the road. The warm light falls off
// inside the pillars and below the headliner, including on a banked road.
function interior(truck:boolean) {
  const {height:y,front:x,rear:back}=truck ? layout.sierra:layout.integra;
  return `
    if(vehicleLights.y+vehicleLights.w>0.) {
      vec3 cabin=(roadFromWorld*vec4(worldPoint,1.)).xyz;
      float ceiling=${fixed(y)}-cabin.y;
      float mask=smoothstep(-.03,.085,ceiling)*smoothstep(.14,.32,cabin.y);
      mask*=1.-smoothstep(${truck?".81,1.":".68,.86"},abs(cabin.z));
      mask*=smoothstep(-.97,-.62,cabin.x)*(1.-smoothstep(${truck?"1.37,1.61":"1.02,1.29"},cabin.x));
      vec3 cn=mat3(roadFromWorld)*N*${fixed(scale)};
      if(vehicleLights.y>0.) {
        vec3 delta=vec3(${fixed(x)}-cabin.x,ceiling,-cabin.z);
        vec3 rear=vec3(${fixed(back)}-cabin.x,ceiling,-cabin.z);
        float front=(.42+max(dot(cn,delta)*inversesqrt(.025+dot(delta,delta)),0.))/(.22+dot(delta,delta));
        float row=(.39+max(dot(cn,rear)*inversesqrt(.025+dot(rear,rear)),0.))/(.24+dot(rear,rear));
        vec3 radiance=vec3(1.,.763,.515)*mask*vehicleLights.y*(front+.69*row);
        reflectedLight.indirectDiffuse+=radiance*(diffuseColor.rgb*1.24+.004);
      }
      if(vehicleLights.w>0. && mask>0.) {
        // Broad areas of sky seen through the windscreen and two side
        // windows. Lose sky near the floor and behind the front seats.
        float front=1.-smoothstep(.05,.56,cabin.x);
        float opening=1.-smoothstep(.47,.98,ceiling);
        float facing=.76*max(cn.y,0.)+.46*abs(cn.z)+.5*front*max(-cn.x,0.);
        vec3 sky=vec3(.94,.97,1.05)*vehicleLights.w*mask*(.27+.73*opening);
        reflectedLight.indirectDiffuse+=sky*diffuseColor.rgb*(.58+facing);
        vec3 ray=mat3(roadFromWorld)*reflect(-V,N)*${fixed(scale)};
        float window=max(abs(ray.z),front*max(-ray.x,0.));
        float sheen=smoothstep(.52,1.,window)*smoothstep(-.16,.35,ray.y);
        float gloss=1.-roughnessFactor;
        reflectedLight.indirectSpecular+=sky*(.015+.024*facing+(.017+.075*gloss)*sheen);
      }
    }
  `;
}

export function vehicleLighting(body:T.Group,wheels:readonly T.Object3D[],model:VehicleModel,axles:RoadLayout) {
  const levels={value:new T.Vector4()},trimLevels={value:new T.Vector4()};
  const bulbs={value:new Float32Array(4*lampLimit)},rays={value:new Float32Array(4*lampLimit)};
  const axis={value:new T.Vector4()};
  const mid=(axles.frontAxleX+axles.rearAxleX)/(2*scale);
  const half=(axles.rearAxleX-axles.frontAxleX)/(2*scale);
  const fromWorld={value:new T.Matrix4()};
  const metres=new T.Matrix4().makeScale(1/scale,1/scale,1/scale);
  metres.setPosition(0,-ground/scale,0);
  const courtesy=courtesyLight(model);
  const cabin=interior(model==="sierra");
  const lenses=model==="integra" || model==="sierra" ? mapLamps(body,layout[model],model==="sierra"):undefined;
  // A door card moves separately from the seats. The pickup reuses some
  // trim materials outside the cab, so keep the spatial mask as well.
  const trim=new Set<T.Material>();
  if(lenses)body.traverse(part=>{
    if(part.name==="Interior" || part.name.endsWith("DoorCard"))part.traverse(mesh=>{
      if(mesh instanceof T.Mesh)trim.add(mesh.material);
    });
  });
  const seen=new Set<T.MeshStandardMaterial>();
  function apply(mesh:T.Object3D,exterior=false) {
    if(!(mesh instanceof T.Mesh))return;
    const m=mesh.material;
    if(!(m instanceof T.MeshStandardMaterial) || seen.has(m))return;
    seen.add(m);
    // Preserve the washer, windshield and any existing material hooks.
    const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
    const inside=!exterior && (model==="integra" || model==="sierra") && m.name!=="paint" && !m.transparent;
    m.customProgramCacheKey=()=>key+"/forecourt/"+(inside ? model:"shell");
    m.onBeforeCompile=(shader,renderer)=>{
      compile.call(m,shader,renderer);
      shader.uniforms.vehicleLights=inside && trim.has(m) ? trimLevels:levels;
      shader.uniforms.roadwayLights=bulbs;
      shader.uniforms.roadwayRays=rays;
      shader.uniforms.streetAxis=axis;
      if(inside)shader.uniforms.roadFromWorld=fromWorld;
      shader.fragmentShader=`uniform vec4 vehicleLights;
        uniform vec4 roadwayLights[${lampLimit}],roadwayRays[${lampLimit}],streetAxis;
        ${inside ? "uniform mat4 roadFromWorld;":""}
        ${fixtures}
      `+shader.fragmentShader.replace("#include <lights_fragment_end>",`
        #include <lights_fragment_end>
        if(vehicleLights.x+vehicleLights.y+vehicleLights.z+vehicleLights.w>0.) {
          vec3 worldPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec3 N=normal*mat3(viewMatrix);
          vec3 V=normalize(vViewPosition)*mat3(viewMatrix);
          ${forecourt}
          ${roadway}
          ${inside ? cabin:""}
        }
      `);
    };
  }
  body.traverse(mesh=>apply(mesh));
  for(const wheel of wheels)wheel.traverse(mesh=>apply(mesh,true));
  return (rig:T.Group,enabled:boolean,lamps:number,open:Latch|undefined,running:boolean,dt:number,nearby?:StreetLamps,daylight=0)=>{
    const {x,y,z}=rig.position;
    const near=enabled && Math.abs(x/scale-roof.x)<roof.length/2+7 &&
      Math.abs(z/scale-roof.z)<roof.width/2+7 && Math.abs(y)<scale;
    const dome=courtesy(dt,open,running,enabled);
    let street=0;
    if(enabled && lamps>0 && nearby) {
      const c=Math.cos(rig.rotation.y),s=-Math.sin(rig.rotation.y);
      const u=x/scale+c*mid,v=z/scale+s*mid;
      if(nearby(u,y/scale,v,c*half,s*half,bulbs.value,rays.value)) {
        axis.value.set(c/half,s/half,u,v);
        street=lamps;
      }
    }
    let sky=enabled && lenses ? daylight:0;
    if(near && sky>0) {
      const edge=Math.min(roof.length/2-Math.abs(x/scale-roof.x),roof.width/2-Math.abs(z/scale-roof.z));
      sky*=1-.65*T.MathUtils.smoothstep(edge,-1.5,2);
    }
    levels.value.set(near ? .17+.83*lamps:0,dome,street,0);
    trimLevels.value.copy(levels.value).w=sky;
    lenses?.(dome);
    if(dome>0 || sky>0) {
      body.updateWorldMatrix(true,false);
      // The pickup uses model units around its engine. The Integra body
      // already uses metres and has its origin at tyre contact height.
      fromWorld.value.copy(body.matrixWorld).invert();
      if(model==="sierra")fromWorld.value.premultiply(metres);
    }
  };
}
