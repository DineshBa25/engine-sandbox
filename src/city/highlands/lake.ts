import {SceneShader} from "../../SceneShader";
import * as T from "three";
import {model} from "../harbor/model";
import {seeded} from "../plan";
import {lodge} from "./route";
import type {House} from "./houseKit";
import {regatta} from "./regatta";
import {moorings} from "./shore";
import {buildDivide} from "./divide";
import {coastalTerrain} from "../../aircraft/coastalTerrain";
import {buildBanks} from "./landing/banks";
import {launch} from "./landing/launch";
import {berth,type Cruise} from "./landing/cruise";
import {express} from "./tram";
import {bankShader,shoreline,woodland} from "./shoreline";

export function waterMaterial(h:House,lake=false) {
  return new SceneShader({
    uniforms:{time:{value:0},night:h.lamps,lit:{value:0},swimmer:{value:new T.Vector4(100,0,0,0)},shore:{value:null},
      boat:{value:new T.Vector4()}},
    defines:lake ? {LAKE:1}:{},
    vertexShader:`
      varying vec2 p;
      varying vec3 eye;
      void main() {
        p=position.xz;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec2 p;
      varying vec3 eye;
      uniform float time,night,lit;
      uniform vec4 swimmer;
      uniform vec4 boat;
      ${lake ? bankShader:""}
      void main() {
        vec2 uv=p;
        #ifdef LAKE
          uv*=.154;
        #endif
        float t=time*.68;
        uv+=vec2(sin(dot(uv,vec2(.77,.48))+t),cos(dot(uv,vec2(.45,-.82))-t))*.41;
        float chop=sin(uv.y*8.+sin(3.*uv.x+t)*1.3-t)+.44*sin(uv.y*17.+uv.x*5.+t*1.6);
        float crest=sin(uv.x*15.-uv.y*7.+1.4*chop+t*.91);
        float sheen=pow(1.-clamp(normalize(eye).y,0.,1.),3.);
        vec3 tint;
        #ifdef LAKE
          tint=mix(vec3(.024,.188,.22),vec3(.16,.396,.51),.42+.28*sin(uv.y*.14)+.13*chop);
          tint=reflected(tint,p,eye,chop,crest,night);
          tint+=vec3(.35,.31,.19)*smoothstep(1.84,2.3,chop+crest)*sheen;
          vec2 relative=p-boat.xy;
          if(dot(relative,relative)<1700.) {
            vec2 f=vec2(cos(boat.z),sin(boat.z));
            float aft=-dot(relative,f),across=abs(dot(relative,vec2(-f.y,f.x)));
            tint*=.52+.48*smoothstep(.75,1.33,length(vec2(aft*.212,across*.614)));
            float s=aft*sign(boat.w);
            float seam=across-1.22-.284*s-.275*chop;
            float churn=smoothstep(3.,5.,s)*(1.-smoothstep(0.,2.6+.095*s,across));
            float wave=1.-smoothstep(.06,.67+.037*s,abs(seam));
            float wake=smoothstep(-1.,1.,s)*(1.-smoothstep(2.,35.,s));
            tint=mix(tint,vec3(.89,.97,.97),clamp((wave+churn)*wake*abs(boat.w)*(.55+.214*chop+.171*crest),0.,.92));
          }
        #else
          // Distort the tile grid and the slope of the reflected skyline
          // together, without rendering the whole city into a second camera.
          vec3 view=normalize(eye);
          vec2 swell=.022*vec2(chop,crest);
          vec2 tile=abs(fract((p+swell)*5.)-.5);
          float joint=smoothstep(.46,.499,max(tile.x,tile.y))*(1.-sheen);
          float caustic=pow(max(0.,1.-abs(chop+crest)),6.);
          tint=mix(vec3(.003,.13,.203),vec3(.019,.49,.461),.54+.153*chop+.34*caustic);
          tint+=.046*joint;
          vec3 ray=reflect(-view,normalize(vec3(swell.x,1.,swell.y)));
          float horizon=.155+.046*cos(ray.z*12.)+.024*sin(ray.z*32.);
          vec3 sky=mix(vec3(.26,.52,.79),vec3(.49,.694,.873),.5+.5*crest);
          vec3 reflection=mix(vec3(.032,.119,.121),sky,smoothstep(horizon-.04,horizon+.04,ray.y));
          if(ray.x<-.1) {
            // Project the gallery and the nearer terrace lip independently.
            vec2 origin=vec2(p.y,.566);
            vec2 slope=ray.zy/-ray.x;
            vec2 facade=origin+slope*(p.x+15.);
            vec2 deck=origin+slope*(p.x+10.);
            float edge=1.-smoothstep(13.7,15.,abs(facade.x));
            float villa=edge*(1.-smoothstep(8.34,9.22,facade.y));
            vec2 pane=abs(fract(facade*vec2(.4,.222)+vec2(.5,.06))-.5);
            float glass=(1.-smoothstep(.41,.5,pane.x))*(1.-smoothstep(.33,.49,pane.y));
            float lamp=pow(.5+.5*cos(facade.x*1.8+facade.y*.46),3.);
            float hall=1.-smoothstep(1.1,4.5,abs(facade.x));
            float light=glass*(.06+.65*hall+.32*lamp)*smoothstep(.46,2.2,facade.y);
            vec3 wall=vec3(.027,.054,.074)+vec3(1.,.486,.163)*light*(.38+.62*night);
            reflection=mix(reflection,wall,villa);
            float balcony=(1.-smoothstep(.28,.62,abs(deck.y-4.2)))*(1.-smoothstep(12.,14.,abs(deck.x)));
            reflection=mix(reflection,vec3(.176,.084,.04),balcony);
          }
          tint=mix(tint,reflection,.876*sheen);
          float fixtures=pow(abs(p.x)/4.32,4.)*pow(abs(cos(1.1*p.y)),10.);
          tint+=lit*vec3(.01,.62,.86)*(.18+fixtures)*(1.-.67*sheen);
          if(swimmer.x<8.) {
            vec2 away=p-swimmer.xy;
            float speed=length(swimmer.zw);
            float radius=length(away+.21*swimmer.zw)+.014*chop;
            float wave=pow(max(0.,.5+.5*sin(25.*radius-time*8.)),8.);
            float fade=(1.-smoothstep(.19,1.8+.5*speed,radius));
            float splash=fade*wave*(.31+.16*speed);
            tint+=vec3(.67,.94,1.)*splash;
            tint*=1.-.27*(1.-smoothstep(.09,.59,length(away)));
          }
        #endif
        tint*=1.-night*(.88-.53*lit);
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function* buildLake(h:House) {
  const world=new T.Group();
  world.name="Lake Alder / snow ridge";
  h.root.parent!.add(world);
  const basin=new T.Mesh(new T.PlaneGeometry(389,546).rotateX(-Math.PI/2),waterMaterial(h,true));
  basin.position.set(-720,9,1740);
  world.add(basin);
  const foreshore=yield* buildBanks(h);
  yield;
  const {update:tram,liftCar}=express(h,world);
  yield;
  const {hull,helm}=launch(h);
  yield;
  const water=basin.position.y-h.root.position.y;
  function moveBoat(time:number,trip?:Cruise) {
    const {x,z}=trip??berth,yaw=trip?.yaw??0,steer=trip?.steer??0,speed=trip?.speed??0;
    const bob=.021*Math.sin(1.51*time);
    hull.position.set(x,water+bob,z);
    hull.rotation.set(.088*steer+.456*bob,-yaw,.0029*speed+.162*bob,"YZX");
    helm(speed,steer,!!trip);
    basin.material.uniforms.boat.value.set(x+lodge.x-basin.position.x,z+lodge.z-basin.position.z,yaw,
      (trip?.astern ? -1:1)*speed/11);
  }

  const wild=seeded(517);
  // Put the whole snow line beyond the last city street. The runway's
  // downwind leg and the eastern suburbs pass directly in front of it.
  const mountains=new T.Mesh(yield* buildDivide(),coastalTerrain());
  mountains.name="Alder / ice divide";
  // The approach passes the southern spur well before the lake loads.
  // Cull the divide in its own frustum, independently of the boats.
  h.root.parent!.add(mountains);
  yield;
  const boats=regatta(world,Array.from({length:9},(_,i)=>new T.Vector2(-864+wild()*181,1575+i*35+wild()*22)));
  yield;
  const m=model(),lit=model();
  const nearCabin=moorings(m,lit);
  const windows=new T.MeshBasicMaterial({vertexColors:true});
  const gold=new T.Color("#fffbf4"),day=new T.Color("#3f6984");
  const landingLights=new T.Mesh(lit.finish(),windows);
  const backdrop=new T.Mesh(m.finish(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  h.cut.bind(windows);
  h.cut.bind(backdrop.material);
  backdrop.name="Alder / boathouses";
  world.add(backdrop,landingLights);
  yield;
  const pines=woodland(world,nearCabin);
  yield;
  const {rocks,texture}=shoreline(world,nearCabin);
  basin.material.uniforms.shore.value=texture;
  basin.material.addEventListener("dispose",()=>texture.dispose());
  function update(time:number,d:number,p:{x:number;z:number}){
    world.visible=d<4200;
    foreshore(d);
    tram(time,d,p);
    pines(p,d<1250);
    rocks.visible=landingLights.visible=backdrop.visible=d<1250;
    windows.color.copy(day).lerp(gold,h.lamps.value);
    boats(time,d<1250);
    basin.material.uniforms.time.value=time;
  };
  return {update,moveBoat,liftCar};
}
