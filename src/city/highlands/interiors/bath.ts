import * as T from "three";
import {model} from "../../harbor/model";
import {brass,ink,linen,oak,teal,walnut,white,type House} from "../houseKit";
import {ring,soft,turn,type Builder} from "./decor";

const x=22.279,z=-7.252;
const tiles=["#356563","#2a5352","#446b60","#507e70","#285751"];
const waterline=.187,full=.664;

function backsplash(h:House,b:Builder) {
  // Hand-cut vertical ceramic with staggered joints.
  b.box(ink,[19.71,1.987,-5.219],8.571,3.813,.045);
  for(let i=0;i<53;i++){
    const u=15.508+.1613*i;
    for(let j=0;j<9;j++){
      const a=Math.max(.084,.086+.476*(j-.5*(i%2)));
      const c=Math.min(3.88,.086+.476*(j+1-.5*(i%2)));
      if(c-a<.02)continue;
      b.box(tiles[(7*i+3*j+3*i*j)%5],[u,(a+c)*.5,-5.254],.155,c-a-.008,.029+.009*Math.sin(i+5*j));
    }
  }
  for(const u of [15.445,19.836,21.134,23.69]){
    b.box(brass,[u,1.977,-5.28],.044,3.797,.039);
    h.glow.box("#fff0c2",[u,2.32,-5.306],.019,2.386,.021);
  }
  for(const y of [.14,3.818])b.box(brass,[19.694,y,-5.291],8.556,.046,.039);
  for(const s of [-1,1]) {
    const u=17.616+s*.937;
    b.add(new T.TorusGeometry(.79,.037,8,54),brass,[u,2.203,-5.316]);
    b.box(walnut,[u+s*.54,1.061,-5.737],.431,.041,.451);
    for(let j=0;j<3;j++){
      const a=u+s*(.408+.126*j),d=-5.691+.064*Math.cos(j*4),top=1.307-.052*j;
      turn(b,j===1 ? white:j===0 ? "#865235":teal,[a,1.088,d],
        [[.053,0],[.053,top-1.118],[.028,top-1.088],[0,top-1.088]],12);
      b.add(new T.CylinderGeometry(.055,.055,.057,12),linen,[a,1.162,d]);
      b.add(new T.CylinderGeometry(.028,.028,.042,12),brass,[a,top+.02,d]);
      if(j===0)b.box(ink,[a,top+.057,d-.035],.046,.029,.093);
    }
    soft(b,linen,[u+s*.387,1.113,-5.867],.099,.066,.09,.03);
    for(const a of [-1,1]){
      b.add(new T.CylinderGeometry(.038,.043,.131,12),brass,[u+a*.154,1.101,-5.427]);
      b.box(brass,[u+a*.154,1.186,-5.427],.102,.031,.036);
    }
    b.add(new T.CylinderGeometry(.041,.041,.036,12),brass,[u,1.078,-5.753]);
    b.box(brass,[u,.083,-6.609],1.491,.02,.711);
    b.box(teal,[u,.094,-6.609],1.439,.018,.662);
    for(let j=-9;j<=9;j++)b.box("#548780",[u+j*.073,.105,-6.609],.025,.007,.613);
  }
  h.glow.box("#ffe7b4",[17.615,.313,-5.948],4.026,.022,.044);
  // Heated rail with linen and selvedges.
  for(const u of [21.754,23.024])b.box(brass,[u,1.678,-5.38],.053,1.583,.048);
  for(let j=0;j<11;j++)b.box(brass,[22.389,.953+.14*j,-5.399],1.272,.041,.036);
  for(let j=0;j<2;j++){
    const u=22.089+j*.61;
    soft(h.cloth,j ? "#e3c699":white,[u,1.742,-5.459],.528,.974,.094,.046);
    soft(h.cloth,j ? "#e3c699":white,[u,2.222,-5.416],.528,.092,.161,.042);
    for(const y of [1.33,1.384])b.box(teal,[u,y,-5.51],.504,.015,.011);
  }
  for(const u of [21.498,23.269]){
    const height=u<22 ? 2.817:2.443;
    b.box(brass,[u,(height+3.886)/2,-5.828],.019,3.886-height,.019);
    h.glow.add(new T.SphereGeometry(.125,14,8).scale(1,1.46,1),"#fff0ca",[u,height,-5.828]);
    ring(b,brass,[u,height,-5.828],.129,.013);
  }
}

export function bathing(h:House){
  const fittings=model();
  backsplash(h,fittings);
  for(let i=-12;i<=12;i++) {
    const u=i*.088;
    fittings.box(i%3 ? "#b08054":oak,[x+u,.079,z],.082,.031,3.089);
  }
  fittings.add(new T.CylinderGeometry(.073,.072,.011,16),brass,[x,.19,z-.398]);
  for(const d of [-1,1])fittings.box(brass,[x+d*.047,.868,z-1.356],.119,.024,.021);
  for(let i=0;i<2;i++)soft(fittings,i ? teal:white,[x+.438,.867+i*.067,z+.359],.294,.061,.197,.029);
  ring(fittings,brass,[x+.106,.883,z+.358],.093,.008);
  turn(fittings,linen,[x+.106,.84,z+.358],[[.084,0],[.091,.063],[.071,.065],[.061,.026],[0,.026]]);
  h.decor(fittings,"Suite / enamel and ceramics");
  const liquid=new T.MeshStandardMaterial({color:"#55bfc0",roughness:.215,transparent:true,opacity:.89,side:T.DoubleSide});
  const water=new T.Mesh(new T.CircleGeometry(1,56).rotateX(-Math.PI/2),liquid);
  water.name="Suite / water";
  const stream=new T.Mesh(new T.CylinderGeometry(.015,.024,1,9),new T.MeshBasicMaterial({
    color:"#cdf9fb",transparent:true,opacity:.56,depthWrite:false}));
  stream.name="Suite / tap";
  const ripples=new T.InstancedMesh(new T.TorusGeometry(1,.016,4,27).rotateX(Math.PI/2),
    new T.MeshBasicMaterial({color:"#dafffe"}),5);
  const petals=model();
  for(let j=0;j<39;j++){
    const a=j*2.4,r=.182+.699*(j%13)/13;
    petals.add(new T.OctahedronGeometry(.033).scale(.74,.19,1).rotateY(j),j%2 ? "#fa8c81":"#ffdac4",
      [r*Math.cos(a),.009,r*Math.sin(a)*1.862]);
  }
  const bloom=new T.Mesh(petals.finish(),new T.MeshStandardMaterial({vertexColors:true}));
  const vapour=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,opacity:.042,color:"#fff3d6",
  }),31);
  h.room.add(water,stream,ripples,bloom,vapour);
  const matrix=new T.Matrix4();
  for(const obj of [ripples,vapour]){
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.boundingSphere=new T.Sphere(new T.Vector3(x,.79,z),1.58);
  }
  let filling=false,level=0,last=0;
  h.action(21.02,-7.24,1.16,"Suite / soaking bath","Fill bath","Drain bath",on=>{
    filling=on;
    return on ? "Filling the soaking bath.":"Draining the bath.";
  });
  function update(time:number) {
    const dt=Math.min(.147,Math.max(0,time-last));
    last=time;
    const next=T.MathUtils.clamp(level+dt*(filling ? .213:-.29),0,1);
    if(next===level && !level && !water.visible)return;
    level=next;
    const y=waterline+(full-waterline)*level;
    // Follow the tapered porcelain surface instead of clipping through it.
    const radius=y<.296 ? .406+(y-waterline)*.78:.491+.188*(y-.296);
    water.position.set(x,y,z);
    water.scale.set(radius,1,radius*1.859);
    water.visible=bloom.visible=level>.002;
    bloom.position.set(x,y,z);
    bloom.scale.setScalar(radius);
    bloom.rotation.y=.045*Math.sin(time*.69);
    stream.visible=ripples.visible=filling && level<1;
    const reach=.903*radius*1.859;
    const drop=Math.min(.914,reach);
    stream.position.set(x,(.981+y)/2,z-(drop+.914)*.5);
    stream.scale.y=Math.hypot(.981-y,.914-drop);
    stream.rotation.x=-Math.atan2(.914-drop,.981-y);
    if(ripples.visible){
      for(let j=0;j<ripples.count;j++){
        const a=(time*.589+j/ripples.count)%1;
        const r=.021+.204*a;
        matrix.makeScale(r,.29,r*1.184).setPosition(x,y+.006,z-drop+r*.98);
        ripples.setMatrixAt(j,matrix);
      }
      ripples.instanceMatrix.needsUpdate=true;
    }
    vapour.visible=level>.424;
    if(vapour.visible) {
      for(let j=0;j<vapour.count;j++) {
        const t=(time*.32+j/vapour.count)%1;
        const r=.119*Math.sin(Math.PI*t);
        matrix.makeScale(r,.162,r).setPosition(x+.271*Math.sin(j*2.4+t),y+t*.704,z+.733*Math.sin(j*3.5));
        vapour.setMatrixAt(j,matrix);
      }
      vapour.instanceMatrix.needsUpdate=true;
    }
  }
  update(0);
  return update;
}
