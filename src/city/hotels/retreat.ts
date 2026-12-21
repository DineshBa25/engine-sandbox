import * as T from "three";
import type {Suite} from "./kit";
import {gold,charcoal,ivory} from "../parking/kit";
import {flowers,planter,ring,rug,soft,turn,volumes} from "../highlands/interiors/decor";

function sconces(k:Suite,x:number,z:number) {
  for(let j=-1;j<=1;j++){
    const u=x+j*.349,y=2.347+j*.447;
    k.b.box(gold,[u,(5.189+y)/2,z],.022,5.189-y,.022);
    k.b.add(new T.CylinderGeometry(.091,.091,.231,12),gold,[u,y,z]);
    k.lit.add(new T.SphereGeometry(.167,16,8),"#ffeab8",[u,y-.226,z]);
  }
}
function wardrobe(k:Suite,x:number,z:number) {
  const {b,lit,solid,colors:{oak,wood,dark,stone}}=k;
  b.box(wood,[x,2.591,z],6.292,5.18,.824);
  solid(x,z,6.292,.831);
  for(let j=-3;j<=3;j++){
    const u=x+.881*j;
    b.box(j%2 ? oak:dark,[u,2.624,z+.42],.829,4.94,.068);
    b.box(gold,[u+.293,1.592,z+.498],.031,.683,.029);
    for(const y of [.39,3.47])b.box(stone,[u,y,z+.463],.833,.042,.017);
  }
  lit.box(ivory,[x,4.839,z+.559],5.88,.057,.134);
}

export function bedroom(k:Suite) {
  const {b,lit,solid,half,colors:{wood,oak,fabric,velvet,stone,dark}}=k;
  const x=-(half+4)/2;
  wardrobe(k,x,19.24);
  rug(k,x,25.539,6.358,4.98,.076,velvet,dark);
  b.box(wood,[x,2.515,28.622],9.178,5.004,.348);
  b.box(oak,[x,2.384,28.293],6.91,4.721,.344);
  for(let i=-5;i<=5;i++) {
    const u=x+i*.603;
    soft(b,fabric,[u,1.378,28.068],.594,2.511,.218,.09);
    b.box(gold,[u,3.637,28.019],.019,1.989,.027);
  }
  lit.box("#ffcc88",[x,2.676,28.048],6.52,.045,.093);
  for(let j=0;j<4;j++){
    const r=.328+j*.152;
    b.add(new T.TorusGeometry(r,.022,6,38),gold,[x,3.663,27.947]);
  }
  b.add(new T.CircleGeometry(.306,32).rotateY(Math.PI),stone,[x,3.663,27.938]);
  solid(x,26.487,3.24,3.131,1.15);
  soft(b,wood,[x,.264,26.407],3.134,.381,3.013,.141);
  b.box(gold,[x,.371,26.4],3.149,.036,2.94);
  soft(b,ivory,[x,.682,26.488],2.989,.542,2.808,.165);
  soft(b,"#f8f1df",[x,.947,26.138],3.16,.271,2.262,.129);
  soft(b,stone,[x,1.089,26.883],3.11,.182,.361,.084);
  soft(b,fabric,[x,1.085,25.57],3.281,.102,.818,.046);
  for(const s of [-1,1]){
    soft(b,fabric,[x+s*1.599,.839,25.57],.091,.574,.818,.044);
    for(let i=0;i<3;i++) {
      soft(b,[ivory,stone,velvet][i],[x+s*(.732-.119*i),1.273-i*.024,27.693-.262*i],1.329-.276*i,.631-i*.134,.272,.121,.249+i*.123,0,s*.069);
    }
    const u=x+s*2.467;
    soft(b,wood,[u,.46,27.496],1.067,.754,.911,.082);
    for(let j=0;j<2;j++) {
      b.box(oak,[u,.331+j*.281,27.041],.98,.255,.067);
      b.box(gold,[u,.327+j*.281,26.989],.38,.036,.051);
    }
    solid(u,27.496,1.067,.946,.92);
    sconces(k,u,27.496);
    if(s>0)flowers(b,u,.847,27.472,.112,dark);
    else volumes(b,u,.844,27.496);
  }
  soft(b,velvet,[x,.453,24.389],2.84,.461,.733,.116);
  solid(x,24.389,2.851,.752,.79);
  b.box(gold,[x,.218,24.389],2.516,.141,.511);
  planter(b,-5.47,27.216,.575,.082);
  solid(-5.47,27.216,1.071,1.062,2.781);
  // Motorized linen drapes gather in pleats at the two ends of the bay.
  const toggle=k.feature(-5.02,23.924,1.73,"Bedroom shades","Draw curtains","Open curtains");
  b.box(dark,[-4.222,1.264,23.924],.094,.378,.258);
  lit.box(ivory,[-4.278,1.282,23.924],.033,.077,.147);
  k.sign(-4.242,1.732,23.924,1.077,.244,-Math.PI/2,"SHADES");
  const fabricMesh=new T.InstancedMesh(new T.CylinderGeometry(.113,.141,4.97,10),
    new T.MeshStandardMaterial({color:stone,roughness:1,emissive:dark}),56);
  fabricMesh.frustumCulled=false;
  k.room.add(fabricMesh);
  const m=new T.Matrix4();
  let progress=-.01;
  k.effects.push((_,dt)=>{
    const target=toggle.active ? 1:0;
    if(progress===target)return;
    progress=progress<0 ? 0:T.MathUtils.clamp(target,progress-dt*.52,progress+dt*.52);
    for(let j=0;j<56;j++){
      const s=j<28 ? 1:-1;
      const d=(j%28)/27;
      fabricMesh.setMatrixAt(j,m.makeTranslation(-half+.446+.057*(j%2),2.572,23.78+s*(4.756-d*(.963+3.777*progress))));
    }
    fabricMesh.instanceMatrix.needsUpdate=true;
  });
  solid(-half+.472,23.78,.36,9.75);
}

export function spa(k:Suite){
  const {b,lit,solid,colors:{stone,dark,oak,wood},half}=k;
  const x=(half+4)/2;
  b.box(dark,[x,.069,23.724],half-4,.023,9.636);
  for(let i=-6;i<=6;i++){
    b.box(i%2 ? dark:wood,[x+.653*i,2.588,28.513],.579,5.173,.327);
    b.box(gold,[x+.653*i,2.589,28.328],.026,5.17,.054);
  }
  b.box(wood,[x,.664,27.709],6.419,.558,1.056);
  b.box(stone,[x,.984,27.705],6.638,.12,1.248);
  solid(x,27.694,6.64,1.24,1.244);
  for(const s of [-1,1]){
    const u=x+1.566*s;
    b.add(new T.CircleGeometry(.935,36).rotateY(Math.PI),"#87a0a2",[u,2.672,28.207]);
    lit.add(new T.TorusGeometry(.951,.049,8,36),ivory,[u,2.672,28.198]);
    turn(b,ivory,[u,1.046,27.576],[[.288,0],[.381,.067],[.42,.207],[.384,.207],[.258,.054],[0,.054]],24);
    b.box(gold,[u,1.324,28.066],.071,.554,.077);
    b.box(gold,[u,1.591,27.904],.074,.074,.4);
    for(let i=0;i<3;i++)soft(b,ivory,[u+s*.982,1.126+i*.143,27.621],.611,.133,.45,.061);
    sconces(k,x+s*3.702,27.87);
  }
  flowers(b,x,1.048,27.779,.143,dark);
  const z=22.595;
  turn(b,oak,[x,.081,z],[[2.447,0],[2.447,.197],[2.139,.232],[2.13,.757],[1.86,.757],[1.781,.216],[0,.216]],48);
  ring(b,gold,[x,.266,z],2.443,.024);
  ring(b,stone,[x,.823,z],2.018,.151);
  solid(x,z,4.463,4.469,.967);
  b.add(new T.CircleGeometry(1.913,48).rotateX(-Math.PI/2),"#3eafae",[x,.788,z]);
  for(let j=0;j<40;j++) {
    const a=j*Math.PI*.05;
    b.box(wood,[x+2.107*Math.cos(a),.538,z+2.107*Math.sin(a)],.082,.541,.081);
  }
  const jets=k.feature(x-2.433,z,1.742,"Cedar spa","Turn on jets","Stop jets");
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:"#dcffff"}),124);
  bubbles.position.set(x,.79,z);
  bubbles.name="Spa jets";
  bubbles.frustumCulled=false;
  k.room.add(bubbles);
  const m=new T.Matrix4();
  k.effects.push(t=>{
    bubbles.visible=jets.active;
    if(!jets.active)return;
    for(let j=0;j<bubbles.count;j++){
      const f=(j*.743+t*1.329)%1,a=2.399*j+.074*f,r=1.446+.259*Math.sin(j*14)+f*.109;
      const d=.023+.054*Math.sin(Math.PI*f);
      m.makeScale(d,d,d).setPosition(r*Math.cos(a),.189*Math.sin(Math.PI*f)-.069,r*Math.sin(a));
      bubbles.setMatrixAt(j,m);
    }
    bubbles.instanceMatrix.needsUpdate=true;
  });
  for(let i=0;i<6;i++) {
    const u=6.218;
    b.box(charcoal,[u,.141,20.76+i*.486],.761,.113,.417);
  }
  for(let i=0;i<5;i++) {
    const u=x+3.42+.306*i;
    turn(b,"#ffe8b6",[u,.079,20.411],[[.104,0],[.107,.243+.048*i],[0,.243+.048*i]],12);
    lit.add(new T.OctahedronGeometry(.057).scale(.6,1.689,.6),"#ffb342",[u,.416+.048*i,20.411]);
  }
}
