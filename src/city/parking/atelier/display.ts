import * as T from "three";
import type {Point,Pose} from "../../plan";
import type {City} from "../../scenery";
import type {Encounter} from "../../sidewalks";
import {shopGlass} from "../../weather/shopGlass";
import {kit} from "../kit";
import {beacon} from "../sites";
import {black,ink,blue,steel,copper,ice,milk} from "./architecture";
import {swatches} from "./plan";
import {wheels,sample} from "./samples";
import type {paintStudio} from "./index";

const pitch=1.2;
const position=(i:number)=>14.5+pitch*((swatches.length-1)/2-i);

// From Grand towards the alley, local X goes left along the window.
// Positive Z goes into the 1.1 m reveal in the garage wall.
export function paintWindow(city:City,edge:Point & {depth:number},studio:ReturnType<typeof paintStudio>) {
  const k=kit(beacon,0);
  const {b,lit,sign}=k;
  function panel(color:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    b.box(color,[x,y,z],w,h,d);
  }
  panel(ink,14.5,2.52,1.025,29,5.04,.15);
  // Return the fascia to the ramp jamb. Leave the ticket lane untouched.
  const d=edge.depth;
  panel(ink,0,2.696,d/2,.095,5.392,d);
  panel(black,-.043,2.024,d/2,.072,2.918,d-.56);
  for(let j=0;j<17;j++)panel(steel,-.101,.769+.153*j,d/2,.109,.063,d-.74);
  for(const z of [.22,d-.22])lit.box(copper,[-.074,2.614,z],.034,4.71,.042);
  sign(-.053,4.349,d/2,d-.694,.82,-Math.PI/2,"STUDIO    /    B4","LIFT IN LOBBY",ice);
  panel(black,14.5,.349,.521,29,.698,1.06);
  panel(steel,14.5,.702,.468,29.04,.074,1.005);
  panel(black,14.5,4.622,.486,29,1.413,1.064);
  for(const y of [.18,4.029,5.216])panel(blue,14.5,y,-.051,29,.128,.073);
  for(const y of [.597,3.974,5.139])lit.box(ice,[14.5,y,-.056],28.96,.028,.027);
  for(const x of [.22,7.945,21.055,28.78]) {
    panel(ink,x,2.303,.461,.44,3.21,1.038);
    for(const s of [-1,1])panel(steel,x+.139*s,2.303,-.075,.034,3.215,.062);
    lit.box(copper,[x,2.31,-.061],.051,2.73,.039);
  }
  sign(4.07,4.571,-.069,5.441,.922,Math.PI,"PARKING   →","GRAND AVENUE",ice);
  sign(14.5,4.591,-.069,7.29,1.041,Math.PI,"B E A C O N   S T U D I O","COLOUR AND ALLOY    /    B4",copper);
  sign(24.89,4.571,-.069,5.441,.922,Math.PI,"LIFT   →","VIA GRAND AVENUE",ice);
  const studies=[1.748,4.076,6.404,23.132,26.681];
  for(const [i,x] of studies.entries()) {
    wheels(k,x,i,.697);
    panel(blue,x,2.305,.886,2.076,2.922,.073);
    panel(black,x,2.305,.831,1.973,2.793,.056);
    panel(steel,x,3.245,.64,1.589,.093,.549);
    lit.box(milk,[x,3.181,.634],1.505,.063,.42);
  }
  for(const x of [2.912,5.24,14.5,24.9])panel(black,x,2.302,.123,.069,3.216,.146);
  for(let i=0;i<=swatches.length;i++) {
    const x=position(i)+pitch/2;
    panel(black,x,2.302,.838,.054,3.222,.223);
    lit.box(ice,[x,2.223,.728],.018,2.658,.032);
  }
  const panels=new T.InstancedMesh(sample(),new T.MeshPhysicalMaterial({
    roughness:.27,metalness:.22,clearcoat:.86,clearcoatRoughness:.17,
  }),swatches.length);
  panels.name="Beacon Studio / Paint samples";
  panels.material.onBeforeCompile=shader=>{
    // The two white inspection strips reflect across the curved panel.
    shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float distanceToLamp=abs(abs(ray.z)-.61);
      float spread=max(.034,min(.32,fwidth(ray.z)));
      float strips=(1.-smoothstep(.012,.038+spread,distanceToLamp))*.034/spread;
      outgoingLight+=diffuseColor.rgb*(.47+.53*max(ray.y,0.))+.74*strips*max(ray.x,0.);
      #include <opaque_fragment>
    `);
  };
  const indicators=swatches.map(([name,paint],i)=>{
    const x=position(i);
    panels.setMatrixAt(i,new T.Matrix4().makeRotationY(Math.PI).setPosition(x,2.231,.58));
    panels.setColorAt(i,new T.Color(paint));
    panel(black,x,2.231,.855,.972,1.639,.143);
    panel(steel,x,2.231,.692,.182,.679,.251);
    for(const d of [-1,1])lit.box(milk,[x+d*.407,2.231,.776],.021,1.481,.031);
    sign(x,1.219,.322,1.12,.303,Math.PI,name.toUpperCase(),"",paint);
    panel(steel,x,1.212,.38,1.164,.361,.093);
    panel(black,x,1.205,.631,.205,.151,.46);
    panel(ink,x,.819,.288,1.016,.162,.258);
    return k.lamp([x,.889,.204],[.918,.088,.08],steel);
  });
  const root=k.finish();
  root.name="Beacon Studio / Street window";
  root.position.set(edge.x,0,edge.z);
  root.visible=false;
  const glass=shopGlass(new T.MeshPhysicalMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.17,opacity:.13,color:"#9acee5",
  }),city.front);
  glass.forceSinglePass=true;
  const window=new T.Mesh(new T.PlaneGeometry(28.38,3.19),glass);
  window.position.set(14.5,2.318,.145);
  root.add(panels,window);
  city.world.add(root);
  let last="";
  function update(p:Pose) {
    root.visible=p.height>-.6 && p.height<55 && Math.hypot(p.x-edge.x,p.z-edge.z-14.5)<112;
    if(!root.visible || last===studio.car.paint)return;
    last=studio.car.paint;
    indicators.forEach((set,i)=>set(last===swatches[i][1] ? copper:black));
  }
  function prompt(p:Pose):Encounter|undefined {
    const dx=p.x-edge.x;
    if(dx<0 || dx>2.85 || Math.abs(p.height)>.32)return;
    const i=Math.round((position(0)-p.z+edge.z)/pitch);
    if(i<0 || i>=swatches.length)return;
    const [name,paint]=swatches[i];
    const selected=paint===studio.car.paint;
    return {x:edge.x,z:edge.z+position(i),name:"Beacon Studio",action:selected ? "":"Try "+name,
      line:selected ? name+" on display · Lift to B4":"Preview on the car in B4",reply:"",
      use:()=>{studio.controls.select(paint);return name+" selected. Take the lift on Grand to B4.";}};
  }
  return {update,prompt};
}
