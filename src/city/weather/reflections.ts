import {SceneShader} from "../../SceneShader";
import * as T from "three";
import type { City } from "../scenery";
import type { Pose } from "../plan";
import { turnSignal, type Motorist } from "../mobility";
import { coachSignals, driverSignals, fogLayout, hazardsLit, lampLayout, type TurnLenses } from "../fleet/lamps";
import { modelFor, roadBodies, roadModel, trafficBody, type TrafficModel } from "../fleet/specs";
import type { RunningLenses } from "../fleet/runningLights";
import type { Site } from "../roadside/dispatch";
import { bicycleFrame, headlamp, tailLamp } from "../cycling/frame";
import type { RoadFrame } from "../roadFrame";
import { activeLens, lensHeights, signalLayout } from "../signalLayout";
import { center, edge, roadWidth, rowAt, trailStart } from "../highlands/route";
import { garageDrying, shelterGLSL } from "./shelter";
import { bottomland, orchardGate } from "../aviation/farmGround";
import { gravelStart } from "../orchardEntry";
import { apron, enclosed, lane, rampFall, run, siteAt } from "../parking/sites";
import { canopyLights, marketFront, marketRoof, pumpRoof } from "../fuel";

const [inland,farBank,sea,west]=bottomland;

// Reflect luminous points, not whole meshes. Projecting each virtual source
// through the road keeps the glints anchored when orbiting or changing cameras.
export function reflections({world,front,shade,lamps}:City,getSignals?:(kind:TrafficModel)=>TurnLenses|undefined,
  lenses?:(kind:TrafficModel)=>RunningLenses|undefined) {
  const capacity=960;
  const samples=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
  // A streak can span 26 metres. Split it along the viewing ray on the
  // ridge so a change in grade can't bury the far end under the asphalt.
  // Reserve the first two triangles for the flat city in the same buffer.
  const segments=8;
  const geometry=new T.PlaneGeometry(1,1,segments,1);
  const bottom=segments+1;
  geometry.setIndex([0,bottom,segments,bottom,bottom+segments,segments,...geometry.index!.array]);
  geometry.setAttribute("beam",samples);
  const grade=new T.Vector3();
  // Public ramps descend along +Z. Use the same one-metre strips as
  // the rendered deck and the same depth fade as the tyre contact patch.
  const portal=new T.Vector3();
  const descent=Float32Array.from({length:run+1},(_,i)=>-rampFall(i));
  // 118 m lamp range plus the streak and a survey interval on either side.
  const radius=34;
  const elevations=new Float32Array(2*radius+1);
  let lastRow=-1;
  const body=new T.Vector4(),bounds=new T.Vector3();
  const material=new SceneShader({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{wet:front.wet,seconds:front.clock,grade:{value:grade},elevations:{value:elevations},
      portal:{value:portal},descent:{value:descent},body:{value:body},bounds:{value:bounds}},
    vertexShader:`
      attribute vec4 beam;
      uniform float wet;
      uniform vec3 grade;
      uniform vec3 portal;
      uniform float descent[${descent.length}];
      uniform float elevations[${elevations.length}];
      uniform vec4 body;
      uniform vec3 bounds;
      varying vec3 rayStart,rayDelta;
      varying vec3 tint;
      varying vec2 at, spot;
      varying vec3 panelRay;
      float roadY(vec2 p) {
        // Extend the profile under the walls by one full streetlamp
        // streak width. A quad straddling a rail must not stretch from the
        // sloped floor up to street height. Stop at the back of the garage.
        if(portal.z>0. && abs(p.x-portal.x)<portal.z+3.32 && p.y<portal.y+${run+apron}.) {
          float u=clamp(p.y-portal.y,0.,${run}.);
          int i=min(int(u),${run-1});
          return mix(descent[i],descent[i+1],u-float(i));
        }
        if(grade.x==0.)return 0.;
        float row=clamp(p.y*.25-floor(grade.x*.25)+${radius}.,0.,${elevations.length-1}.);
        int i=min(int(row),${elevations.length-2});
        return mix(elevations[i],elevations[i+1],row-float(i));
      }
      vec3 carSpace(vec2 point,float h) {
        vec2 d=point-body.xy;
        return vec3(dot(d,body.zw),dot(d,vec2(-body.w,body.z)),h)*bounds-vec3(0.,0.,1.);
      }
      void main(){
        vec3 eye=(cameraPosition-modelMatrix[3].xyz)/length(modelMatrix[0].xyz);
        eye.y-=roadY(eye.xz);
        vec3 src=instanceMatrix[3].xyz;
        vec2 diff=eye.xz-src.xz;
        float d=max(length(diff),.001);
        vec2 axis=diff/d;
        // For a rectangular panel the first two components hold the
        // half extents of the diffuser instead of a facing direction.
        bool panel=beam.z==0.;
        float aim=!panel && length(beam.xy)>.5 ? smoothstep(.1,.79,dot(axis,beam.xy)) : 1.;
        float level=clamp(src.y/(src.y+max(.05,eye.y)),.02,.95);
        float stretch=min(13.,.44+d*level*.39);
        float breadth=beam.z;
        panelRay=vec3(0.);
        if(panel) {
          // The virtual image of the diffuser shrinks on the ground
          // as the observer gets lower. Retain a rough asphalt lobe.
          vec2 halfImage=beam.xy*(1.-level);
          breadth=.28+2.6*dot(abs(axis.yx),halfImage);
          stretch=.32+2.6*dot(abs(axis),halfImage)+min(3.6,.165*d*level);
          // Fade the grazing streak in opacity, after colour conversion.
          float slope=d*level/src.y;
          panelRay=vec3(src.xz,1./(1.+.18*slope*slope));
        }
        vec2 center=src.xz+diff*level;
        spot=position.xy*2.;
        at=center+stretch*spot.x*axis+vec2(axis.y,-axis.x)*spot.y*breadth;
        // A roof lamp shining toward the camera can be masked by the
        // parked car. Transform both ends of the ray once per vertex.
        rayStart=vec3(0.,0.,2.);
        rayDelta=vec3(0.);
        if(src.y>2. && bounds.x>0.) {
          rayStart=carSpace(at,0.);
          rayDelta=carSpace(src.xz,src.y)-rayStart;
        }
        float facing=1.-smoothstep(4.,28.,eye.y);
        tint=instanceColor*aim*facing*beam.w*wet*(1.-smoothstep(51.,118.,d));
        float pavement=roadY(at);
        if(portal.z>0.) {
          // An exterior lamp cannot shine through the retaining walls.
          // Let its streak end at the mouth while the car's own lights
          // can still reflect off the wet part of the descent.
          bool outside=abs(src.x-portal.x)>portal.z || src.z<portal.y-3.5;
          float cover=outside ? smoothstep(0.,.09,-pavement)
            : smoothstep(${garageDrying.start},${garageDrying.end},-pavement);
          tint*=1.-cover;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(at.x,pavement+.031,at.y,1.);
      }`,
    fragmentShader:`
      ${shelterGLSL}
      varying vec3 tint;
      varying vec2 at, spot;
      varying vec3 rayStart,rayDelta;
      varying vec3 panelRay;
      uniform float seconds;
      void main(){
        // The transition can split a single streak. Clip at the point
        // on the ground, even with the rear axle still on Southport.
        if(at.x>=${gravelStart}. && at.x<=${farBank}. && at.y>=${sea}. && at.y<=${west}. &&
          (at.x>=${inland}. || (at.y>=${orchardGate[2]}. && at.y<=${orchardGate[3]}.))) discard;
        float t=clamp(-dot(rayStart,rayDelta)/max(.001,dot(rayDelta,rayDelta)),0.,1.);
        vec3 nearBody=rayStart+rayDelta*t;
        float visible=smoothstep(.72,1.27,dot(nearBody,nearBody));
        if(panelRay.z>0.) {
          visible*=panelRay.z;
          // Trace from the canopy to the actual wet point. A streak can
          // pass around the shop corner, but not through the end wall.
          if(at.y>${marketFront}) {
            float u=(${marketFront}-panelRay.y)/(at.y-panelRay.y);
            float side=abs(mix(panelRay.x,at.x,u)-(${marketRoof.x}.));
            float height=${canopyLights.y}*(1.-u);
            visible*=max(smoothstep(12.38,12.62,side),smoothstep(4.,4.2,height));
          }
        }
        vec2 cell=floor(at*vec2(68.,97.)+sin(at.yx*17.+seconds*3.));
        vec3 p=fract(cell.xyx*vec3(.1181,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        float grain=fract((p.x+p.y)*p.z);
        float width=spot.y+(grain-.5)*.27;
        float core=exp(-39.*width*width-4.*spot.x*spot.x);
        float glow=max(0.,1.-length(spot));
        gl_FragColor=vec4(tint,(core+.45*glow*glow)*(.43+grain*.57)*rainExposure(at)*visible);
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name="Wet asphalt glints";
  mesh.frustumCulled=false;
  mesh.visible=false;
  const at=new T.Matrix4();
  world.add(mesh);
  const amber=new T.Color("#ffbf5e"), white=new T.Color("#c8eaff"), tail=new T.Color("#ff2020");
  const indicator=new T.Color("#ff9214"),backup=new T.Color("#ecf4ff");
  const green=new T.Color("#18ff99"), blue=new T.Color("#279eff");
  const panel=new T.Color("#fffae8");
  const signalTints=[tail,amber,green];
  const bike=bicycleFrame(),lens=new T.Vector3();
  function lamp(x:number,y:number,z:number,c:T.Color,size:number,power:number,dx=0,dz=0) {
    const i=mesh.count;
    if(i>=capacity) return;
    mesh.setMatrixAt(i,at.setPosition(x,y,z));
    mesh.setColorAt(i,c);
    samples.setXYZW(i,dx,dz,size,power);
    mesh.count++;
  }
  function vehicle(car:Motorist) {
    const {x,z,heading:angle,braking}=car;
    const {width,length,height}=trafficBody(car);
    const layout=lenses?.(roadModel(car));
    const a=Math.cos(angle),b=Math.sin(angle);
    const head=layout?.head,back=layout?.tail;
    const fore=head ? -head.x:length*.48, rear=back?.x??length*.48;
    for(let s=-1;s<=1;s+=2) {
      const h=(head?.z??width*.36)*s,t=(back?.z??width*.36)*s;
      lamp(x+fore*a-b*h,head?.y??height*.45,z+fore*b+a*h,white,.72,.82,a,b);
      lamp(x-rear*a-b*t,back?.y??height*.54,z-rear*b+a*t,tail,.68,braking ? 1.18:.38,-a,-b);
    }
  }
  // Lens positions are local to the nose-negative rig. +Z is the left
  // side. A traffic heading, unlike a player heading, points forwards.
  function flash(x:number,z:number,a:number,b:number,lenses:TurnLenses,s:number,bars=0) {
    const {front:f,rear:r,side}=lenses;
    lamp(x+a*f.x-b*s*f.z,f.y,z+b*f.x+a*s*f.z,indicator,.52,1.42,-a,-b);
    // The Mustang lights red segments from the inside out.
    const lateral=s*(bars ? .32+.096*bars:r.z);
    lamp(x+a*r.x-b*lateral,r.y,z+b*r.x+a*lateral,bars ? tail:indicator,.55,bars ? bars*.55:1.65,a,b);
    if(side)lamp(x+a*side.x-b*s*side.z,side.y,z+b*side.x+a*s*side.z,indicator,.42,.6,-b*s,a*s);
  }
  type Lights=Pick<RoadFrame,"kind"|"brake"|"beam">&Partial<Pick<RoadFrame,"left"|"right"|"phase"|"reverse">>;
  return (p:Pose,seconds:number,cars:Motorist[],driver:Pose,lights?:Lights,held?:Set<number>,disabled?:Site)=>{
    mesh.count=0;
    mesh.visible=front.wet.value>.001;
    if(!mesh.visible) return;
    // The paved ridge is level across each 4 m survey row. Update the
    // height profile only when crossing a row, including the level join.
    grade.set(0,0,0);
    portal.set(0,0,0);
    if(p.z>=edge && p.z<trailStart && Math.abs(p.x-center(p.z))<roadWidth(p.z)+4) {
      const z=edge+Math.floor((p.z-edge)/4)*4;
      const a=rowAt(z),b=rowAt(z+4),slope=(b.y-a.y)/4;
      grade.set(p.z,a.y+slope*(p.z-z),slope);
      if(z!==lastRow) {
        lastRow=z;
        for(let i=0;i<elevations.length;i++) {
          const station=z+4*(i-radius);
          elevations[i]=station<edge ? 0:rowAt(station).y;
        }
      }
    } else {
      const g=siteAt(p.x,p.z);
      if(g && !g.private && !g.above) {
        if(enclosed(g,p)) {
          mesh.visible=false;
          return;
        }
        if(Math.abs(p.x-g.x)<lane+1)portal.set(g.x,g.z,lane);
      }
    }
    if(grade.x || portal.z)geometry.setDrawRange(6,segments*6);
    else geometry.setDrawRange(0,6);
    mesh.visible=p.height-grade.y<30;
    if(!mesh.visible)return;
    const close=(x:number,z:number)=>(x-p.x)**2+(z-p.z)**2<118**2;
    bounds.set(0,0,0);
    if(lights && close(driver.x,driver.z)) {
      const {front:fore,frontY,frontZ,back,backY,backZ}=lampLayout(lights.kind);
      const fog=lights.beam==="fog" && fogLayout(lights.kind);
      const a=Math.cos(driver.heading),b=Math.sin(driver.heading);
      const {length,width,height}=roadBodies[lights.kind];
      const level=lights.beam==="auto" ? lamps.value:1;
      const signals=driverSignals[lights.kind]??getSignals?.(lights.kind);
      const offset=(back-fore)*.5;
      body.set(driver.x+offset*a,driver.z+offset*b,a,b);
      bounds.set(2/length,2/width,2/height);
      // The valley mesh handles lamp reflections on sloping roads.
      // Only submit the flat fallback within one streak of its edge.
      const margin=26;
      const onTerrain=driver.x>inland+margin && driver.x<farBank-margin &&
        driver.z>sea+margin && driver.z<west-margin;
      if(!onTerrain)for(let s=-1;s<=1;s+=2) {
        lamp(driver.x-a*fore-b*frontZ*s,frontY,driver.z-b*fore+a*frontZ*s,white,.72,lights.beam==="high" ? 1.37:.82*level,-a,-b);
        if(fog)lamp(driver.x-a*fog.front-b*fog.z*s,fog.y,driver.z-b*fog.front+a*fog.z*s,white,.95,.52,-a,-b);
        lamp(driver.x+a*back-b*backZ*s,backY,driver.z+b*back+a*backZ*s,tail,.68,lights.brake ? 1.72:.31*level,a,b);
        if(signals && (s>0 ? lights.left:lights.right))
          flash(driver.x,driver.z,a,b,signals,s,lights.kind==="mustang" ? lights.phase:0);
        const r=signals?.reverse;
        if(lights.reverse && r)
          lamp(driver.x+a*r.x-b*s*r.z,r.y,driver.z+b*r.x+a*s*r.z,backup,.52,1.36,a,b);
      }
    }
    const hazards=hazardsLit(seconds);
    if(disabled && hazards && close(disabled.x,disabled.z)) {
      const kind=modelFor(disabled.id,false,false),signals=getSignals?.(kind);
      if(signals)for(let s=-1;s<=1;s+=2)
        flash(disabled.x,disabled.z,-disabled.dir,0,signals,s,kind==="mustang" ? 3:0);
    }
    for(const car of cars) {
      if(!close(car.x,car.z)) continue;
      if(car.bike) {
        bike.align(car);
        lens.copy(tailLamp).applyMatrix4(bike.frame);
        const axis=bike.frame.elements;
        lamp(lens.x,lens.y,lens.z,tail,.38,car.braking ? .44:.14,-axis[0],-axis[2]);
        bike.frame.multiply(bike.turn);
        lens.copy(headlamp).applyMatrix4(bike.frame);
        lamp(lens.x,lens.y,lens.z,white,.42,.36,axis[0],axis[2]);
        continue;
      }
      if(car.bus) {
        // The low beams are below the windscreen. The stop lamps flank
        // the advert, with a third strip above the destination display.
        const a=Math.cos(car.heading),b=Math.sin(car.heading);
        for(let s=-1;s<=1;s+=2) {
          lamp(car.x+a*3.98-b*s*.79,.834,car.z+b*3.98+a*s*.79,white,.72,.82,a,b);
          lamp(car.x-a*3.997-b*s*.964,1.165,car.z-b*3.997+a*s*.964,tail,.64,car.braking ? .84:.26,-a,-b);
          if(car.braking)lamp(car.x-a*3.997-b*s*.964,1.555,car.z-b*3.997+a*s*.964,tail,.64,.77,-a,-b);
        }
        if(car.braking)lamp(car.x-a*3.979,2.556,car.z-b*3.979,tail,1.04,.62,-a,-b);
      } else vehicle(car);
      if(car.bus || (car.x-p.x)**2+(car.z-p.z)**2+(p.height-(car.floor??0))**2<74**2) {
        const phase=turnSignal(car,seconds),both=car.duty==="service" && hazards;
        if(phase || both) {
          const kind=car.bus ? undefined:roadModel(car);
          const signals=kind ? getSignals?.(kind):coachSignals;
          const bars=kind==="mustang" ? both || Math.abs(phase)>.46 ? 3:Math.abs(phase)>.23 ? 2:1:0;
          if(signals)for(let s=-1;s<=1;s+=2)if(both || s*phase<0)
            flash(car.x,car.z,-Math.cos(car.heading),-Math.sin(car.heading),signals,s,bars);
        }
      }
      if(car.duty) lamp(car.x,1.96,car.z,Math.floor(seconds*6)%2 ? tail:blue,2,1.26);
    }
    for(const {node,arms} of signalLayout) {
      if(!close(node.x,node.z)) continue;
      for(const {exit:{dx,dz},heads} of arms) {
        const active=activeLens(node,!!dx,seconds,held);
        for(const {x,z} of heads) lamp(x,lensHeights[active],z,signalTints[active],1.11,.69,dx,dz);
      }
    }
    if(close(pumpRoof.x,pumpRoof.z)) {
      for(const row of canopyLights.rows) for(let i=-2;i<=2;i++) {
        const x=pumpRoof.x+i*canopyLights.spacing;
        for(let side=-1;side<=1;side+=2)
          lamp(x,canopyLights.y,pumpRoof.z+side*row,panel,0,.085,canopyLights.length/2,canopyLights.width/2);
      }
    }
    for(const post of shade.posts) if(close(post.x,post.z))
      lamp(post.x,post.y,post.z,amber,post.y<5 ? .92:1.66,post.y<5 ? .29:post.alongZ ? .42:.54);
    if(!mesh.count) { mesh.visible=false;return; }
    for(const a of [samples,mesh.instanceMatrix,mesh.instanceColor!]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0,a.itemSize*mesh.count);
      a.needsUpdate=true;
    }
  };
}
