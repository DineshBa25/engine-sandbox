import * as T from "three";
import {model} from "../../harbor/model";
import {canvasMap} from "../../../aircraft/geometry";
import {brass,linen,white,type House} from "../houseKit";
import {ring,turn} from "../interiors/decor";
import {lanterns} from "./lighting";
import {centre,width,door,first,last,bay,count,eave,rise,iron,bronze,cream,type V} from "./plan";

function doorway(h:House,z:number,sign:number) {
  const {outside:b,glow}=h;
  for(const s of [-1,1]){
    const u=centre+s*door;
    const l=width-door;
    h.solid(u+s*l/2,z,l,.16,eave);
    b.box(iron,[u,1.23,z],.126,2.45,.18);
    for(const y of [.158,.317,2.166,2.279])b.box(bronze,[u,y,z],.158,.056,.202);
    b.box(linen,[u+s*l/2,.331,z],l,.579,.136);
    b.box(brass,[u+s*l/2,.638,z],l,.056,.171);
    b.box(iron,[u+s*l/2,1.519,z],.05,1.767,.073);
    for(let j=0;j<5;j++)b.box(iron,[u+s*l/2,.963+.054*j,z],l,.017,.073);
    const lampX=u+s*l*.5;
    b.box(bronze,[lampX,1.583,z+.107*sign],.139,.691,.254);
    glow.box("#ffdd91",[lampX,1.618,z+.238*sign],.122,.527,.071);
    for(const y of [1.308,1.919])b.box(iron,[lampX,y,z+.191*sign],.22,.075,.216);
    h.glass.faces("#80d3ce",[[u,.64,z],[u+s*l,.64,z],[u,eave,z],
      [u,eave,z],[u+s*l,.64,z],[u+s*l,eave,z]]);
  }
  b.box(iron,[centre,eave,z],width*2,.135,.16);
  const at=(a:number,r:number):V=>[centre+width*Math.cos(a)*r,eave+rise*Math.sin(a)*r,z];
  for(let j=0;j<20;j++){
    const a=j*Math.PI/20,p=at(a,1),q=at(a+Math.PI/20,1);
    h.glass.faces("#92bcb5",[[centre,eave,z],p,q]);
    if(j%2===0)b.span(bronze,at(a,.04),p,.034);
    for(const r of [.51,.89])b.span(iron,at(a,r),at(a+Math.PI/20,r),.042);
  }
  const plate=new T.Mesh(new T.PlaneGeometry(2.29,.426),new T.MeshBasicMaterial({
    map:canvasMap(768,144,c=>{
      c.fillStyle=iron;c.fillRect(0,0,768,144);
      c.strokeStyle=bronze;c.lineWidth=5;c.strokeRect(6,6,756,132);
      c.fillStyle=cream;c.font="bold 69px Georgia,serif";c.textAlign="center";
      c.fillText("O R C H I D   H O U S E",384,95,711);
    })
  }));
  plate.position.set(centre,2.572,z+sign*.103);
  if(sign<0)plate.rotation.y=Math.PI;
  plate.name="Orchid house / garden entrance";
  h.room.add(plate);
}

export function structure(h:House) {
  const {outside:b,glow}=h;
  const mid=(first+last)/2,length=first-last;
  b.box(linen,[centre,.048,mid],width*2,.061,length);
  const ironwork=model();
  for(const s of [-1,1]){
    const u=centre+s*width;
    h.solid(u,mid,.131,length,eave);
    h.solid(centre+s*1.589,mid,1.037,length-.58,1.04);
    b.box(iron,[u,.336,mid],.144,.562,length);
    b.box(white,[u,.601,mid],.178,.059,length);
    for(const y of [.839,1.943,eave])b.box(iron,[u,y,mid],.105,.064,length);
    b.box(bronze,[u,eave+.046,mid],.124,.024,length+.17);
    h.glass.faces("#90cdc8",[[u,.571,first],[u,.571,last],[u,eave,last],[u,eave,last],[u,eave,first],[u,.571,first]]);
    b.box(iron,[centre+s*1.603,.339,mid],1.022,.569,length-.599);
    ironwork.box(bronze,[centre+s*1.603,.625,mid],1.048,.081,length-.571);
    ironwork.box("#643c29",[centre+s*1.603,.659,mid],.964,.052,length-.627);
    for(let i=0;i<24;i++)ironwork.box("#336155",[centre+s*1.089,.333,first-.474-i*.355],.046,.432,.274);
    for(const d of [1.018,.931])ironwork.box(s<0 ? bronze:iron,[centre+s*d,.081,mid],.037,.01,length);
    for(let i=0;i<18;i++) {
      const v=first-.264-.508*i;
      ironwork.box("#ae9c7c",[centre+s*.451,.08,v],.885,.01,.489);
      ironwork.add(new T.BoxGeometry(.231,.008,.231).rotateY(Math.PI/4),iron,[centre+s*.451,.088,v]);
      ironwork.add(new T.BoxGeometry(.153,.009,.153).rotateY(Math.PI/4),bronze,[centre+s*.451,.093,v]);
    }
  }
  doorway(h,first,1);doorway(h,last,-1);
  const arch=(i:number,z:number):V=>{
    const angle=i/20*Math.PI;
    return [centre+width*Math.cos(angle),eave+rise*Math.sin(angle),z];
  };
  // Adjacent panes, the fanlights and the copper ridge share the arch.
  for(let i=0;i<20;i++){
    const a=arch(i,first),p=arch(i,last),q=arch(i+1,last),d=arch(i+1,first);
    h.glass.faces("#94c2ba",[a,p,q,q,d,a]);
    if(i%2===0)ironwork.span(iron,a,p,.046);
  }
  for(let j=0;j<=count;j++){
    const z=first-j*bay;
    for(let i=0;i<20;i++)ironwork.span(iron,arch(i,z),arch(i+1,z),.079);
    for(const s of [-1,1]){
      const x=centre+s*width;
      b.box(iron,[x,1.22,z],.139,2.44,.134);
      for(const y of [.68,2.276])ironwork.box(bronze,[x,y,z],.164,.088,.161);
      ironwork.span(iron,[x,1.98,z],[x-s*.696,3.429,z],.057);
    }
    const y=eave+rise;
    turn(ironwork,bronze,[centre,y,z],[[.087,0],[.061,.167],[.028,.197],[0,.33]],8);
    if(j%2){
      b.box(iron,[centre,3.523,z],.023,.79,.023);
      for(const h of [2.762,3.119])ring(ironwork,bronze,[centre,h,z],.151,.021);
      glow.add(new T.CylinderGeometry(.117,.129,.334,10),"#ffecba",[centre,2.943,z]);
      for(const s of [-1,1])b.box(iron,[centre+s*.14,2.94,z],.022,.373,.022);
    }
  }
  h.decor(ironwork,"Orchid house / copper ribs and floor",lanterns(h));
}
