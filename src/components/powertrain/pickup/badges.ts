import * as T from "three";
import { box, type Point } from "./parts";

type Face = "front" | "rear" | "left" | "right";

// Model the bright surround and raised enamel separately so the same
// emblem works on the grille, tailgate and steering pad, including in GLB.
function emblem(group:T.Group,chrome:T.Material) {
  const shapes:T.Shape[]=[];
  for (const g of [true,false]) {
    const s=new T.Shape();
    const x=g ? 0:5.5;
    s.moveTo(x+2.5,1.15);
    s.quadraticCurveTo(x+2.5,1.68,x+2,1.68);
    s.lineTo(x+.48,1.68);
    s.quadraticCurveTo(x,1.68,x,1.2);
    s.lineTo(x,.48);
    s.quadraticCurveTo(x,0,x+.48,0);
    s.lineTo(x+2,0);
    s.quadraticCurveTo(x+2.5,0,x+2.5,.48);
    if (g) {
      s.lineTo(2.5,.96);s.lineTo(1.29,.96);s.lineTo(1.29,.66);s.lineTo(1.99,.66);
    } else s.lineTo(x+2,.48);
    s.lineTo(x+1.96,.4);s.lineTo(x+.55,.4);s.lineTo(x+.5,.48);
    s.lineTo(x+.5,1.21);s.lineTo(x+.55,1.28);s.lineTo(x+1.96,1.28);
    s.lineTo(x+2,1.15);s.closePath();
    shapes.push(s);
  }
  const m=new T.Shape();
  m.moveTo(2.75,0);m.lineTo(2.75,1.68);m.lineTo(3.52,1.68);
  m.lineTo(4,.64);m.lineTo(4.48,1.68);m.lineTo(5.25,1.68);m.lineTo(5.25,0);
  m.lineTo(4.75,0);m.lineTo(4.75,1.06);m.lineTo(4.25,0);m.lineTo(3.75,0);
  m.lineTo(3.25,1.06);m.lineTo(3.25,0);m.closePath();
  shapes.push(m);
  const enamel=new T.MeshStandardMaterial({name:"Enamel",color:0xdf0916,roughness:.26,metalness:.18});
  for(const mat of [chrome,enamel]) {
    const g=new T.ExtrudeGeometry(shapes,{depth:.07,curveSegments:4,bevelSegments:1,
      bevelThickness:.025,bevelSize:mat===chrome ? .063:.003});
    g.translate(-4,-.84,mat===chrome ? .025:.085);
    group.add(new T.Mesh(g,mat));
  }
}

const glyphs:Record<string,string>={
  E:"6030000666 0333",L:"000666",V:"003660",A:"063066 1454",T:"0060 3036",
  I:"1050 3036 1656",O:"0060660600",N:"06006660",S:"600003636606",
  R:"0600606303 3366",M:"0600336066","1":"123036 1656","5":"600003636606","0":"0060660600",
};

export function badge(group:T.Group,label:string,side:Face,position:Point,width:number) {
  const plate=new T.Group();
  const silver=new T.MeshStandardMaterial({name:"Brightwork",color:0xe5e9f1,metalness:.48,roughness:.2});
  if(label==="GMC") {
    emblem(plate,silver);
    plate.scale.setScalar(width/8);
  } else {
    const text=label.replace(/ /g,"");
    const pitch=width/text.length,unit=pitch*.109;
    for(const [i,letter] of [...text].entries()) {
      const offset=(i-(text.length-1)/2)*pitch;
      for(const stroke of glyphs[letter].split(" ")) {
        const p=[...stroke].map(Number);
        for(let k=2;k<p.length;k+=2) {
          const dx=p[k]-p[k-2],dy=p[k-1]-p[k+1];
          box(plate,silver,[offset+(p[k]-3-dx/2)*unit,(3-p[k+1]-dy/2)*unit,.002],
            [(Math.hypot(dx,dy)+1)*unit,unit*1.18,.011]).rotation.z=Math.atan2(dy,dx);
        }
      }
    }
  }
  plate.position.set(...position);
  plate.rotation.y={front:-Math.PI/2,rear:Math.PI/2,left:0,right:Math.PI}[side];
  plate.updateMatrix();
  for (const mesh of plate.children.slice()) {
    mesh.applyMatrix4(plate.matrix);
    group.add(mesh);
  }
}
