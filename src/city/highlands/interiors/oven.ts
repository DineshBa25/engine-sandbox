import * as T from "three";
import {model} from "../../harbor/model";
import {brass,ink,slate,type House} from "../houseKit";
import {soft,type Builder} from "./decor";

export const oven={x:4.582,z:13.876,base:1.488,length:.76,half:.768};
const steel="#b7c3bf";
export function wallOven(h:House,b:Builder){
  const {x,z,base}=oven;
  for(const a of [.994,1.96]){
    if(a<1.4){
      soft(b,ink,[x,a,13.974],1.555,.951,.123,.039);
      b.box(slate,[x,a-.043,13.906],1.419,.66,.035);
      b.box("#121e24",[x,a-.043,13.885],1.216,.478,.015);
      b.box(brass,[x,a+.275,13.847],1.354,.048,.104);
    }else{
      b.box(ink,[x,a-.057,14.66],1.536,.858,.089);
      for(const s of [-1,1]){
        b.box(ink,[x+.733*s,a-.057,14.296],.077,.864,.747);
        b.box(ink,[x,1.88+.394*s,14.296],1.51,.049,.747);
        h.glow.box("#ffaf53",[x+.493*s,2.218,14.27],.078,.037,.358);
      }
    }
    b.box(ink,[x,a+.38,13.963],1.541,.193,.098);
    for(const d of [-1,1]) {
      b.add(new T.CylinderGeometry(.059,.059,.063,12).rotateX(Math.PI/2),steel,[x+d*.63,a+.387,13.889]);
      b.box(ink,[x+d*.63,a+.421,13.853],.009,.044,.012);
    }
    h.glow.box("#8ae6df",[x,a+.39,13.906],.164,.051,.026);
    for(let i=-2;i<=2;i++)b.box(brass,[x+i*.029,a+.39,13.888],.015,.034,.012);
  }
  const inside=model();
  for(const y of [1.61,1.828]) {
    for(const d of [14.017,14.569])inside.box(steel,[x,y,d],1.452,.018,.021);
    for(let j=-13;j<=13;j++)inside.box(steel,[x+j*.049,y,14.293],.009,.014,.54);
  }
  // Radial fan grille behind the two sliding racks.
  for(let j=1;j<5;j++)inside.add(new T.TorusGeometry(j*.052,.007,4,24),"#616365",[x,1.913,14.594]);
  for(let j=0;j<5;j++){
    const a=Math.PI*j/5;
    inside.span(steel,[x-.209*Math.cos(a),1.913-.209*Math.sin(a),14.59],
      [x+.209*Math.cos(a),1.913+.209*Math.sin(a),14.59],.009);
  }
  soft(inside,slate,[x,1.862,14.296],1.123,.047,.496,.023);
  for(let j=-1;j<2;j++)for(const d of [-1,1]){
    const u=x+j*.341,v=14.294+d*.111;
    inside.add(new T.SphereGeometry(.096,13,9).scale(1.491,1,.944),"#b96120",[u,1.917,v]);
    for(let f=-1;f<2;f++)inside.add(new T.SphereGeometry(.049,9,5).scale(.208,.259,1.216).rotateY(.463),
      "#ffe3a3",[u+.052*f,2.006-.006*Math.abs(f),v]);
  }
  const warm=new T.MeshStandardMaterial({vertexColors:true,roughness:.63});
  const bread=h.movable(h.room,inside,"Kitchen / rolls and convection racks",warm);
  warm.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.83,.43,.12);");
  };
  const door=model();
  for(const s of [-1,1]){
    door.box(ink,[s*.692,.374,0],.151,.75,.089);
    door.box(ink,[0,.374+s*.304,0],1.279,.14,.089);
    door.box(steel,[0,.374+s*.248,-.051],1.356,.021,.017);
  }
  door.box(brass,[0,.656,-.095],1.355,.042,.051);
  for(const s of [-1,1])door.box(brass,[s*.59,.655,-.069],.057,.059,.089);
  const hinge=h.movable(h.room,door,"Kitchen / upper oven");
  hinge.position.set(x,base,z);
  const glass=new T.Mesh(new T.BoxGeometry(1.26,.49,.041),
    new T.MeshStandardMaterial({transparent:true,color:"#25303c",opacity:.67,roughness:.26,depthWrite:false}));
  glass.position.y=.374;
  hinge.add(glass);
  return (angle:number)=>{
    hinge.rotation.x=-angle;
    bread.position.z=-.237*Math.max(0,Math.sin(angle)-.26)/.74;
  };
}
