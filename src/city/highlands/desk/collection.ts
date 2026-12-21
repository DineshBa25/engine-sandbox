import * as T from "three";
import {upper} from "../floors";
import {brass,ink,linen,walnut,oak,teal,white,type House} from "../houseKit";
import {rug,volumes,soft,turn,ring,type Builder} from "../interiors/decor";
import {deskX} from "./monitor";
import {print} from "./survey";

function compass(b:Builder,x:number,y:number,z:number){
  turn(b,walnut,[x,y,z],[[.226,0],[.226,.062],[.194,.084],[0,.084]],40);
  ring(b,brass,[x,y+.077,z],.205,.013);
  turn(b,brass,[x,y,z],[[.066,.071],[.033,.227],[.092,.277]]);
  for(let j=0;j<4;j++) {
    const shape=new T.TorusGeometry(.36-j*.022,.012,6,52).rotateY(j*.79).rotateZ(.51);
    b.add(shape,brass,[x,y+.605,z]);
  }
  b.add(new T.SphereGeometry(.188,23,15),teal,[x,y+.605,z]);
  for(const k of [-1,0,1])ring(b,brass,[x,y+.605+.081*k,z],k ? .171:.193,.008);
  b.span(ink,[x-.219,y+.214,z],[x+.219,y+.996,z],.022);
  b.add(new T.SphereGeometry(.044,12,8),brass,[x+.219,y+.996,z]);
}

export function collection(h:House,b:Builder){
  const y=upper,x=deskX,z=-5.539;
  rug(h,x,-8.914,5.954,3.777,y+.013,"#804436","#193d40");
  for(let i=0;i<39;i++){
    const u=2.404+i*.219;
    b.box(i%2 ? walnut:oak,[u,y+.587,-5.256],.184,1.177,.08);
    b.box(ink,[u,y+.587,-5.221],.22,1.175,.036);
  }
  for(const t of [.091,1.16])b.box(walnut,[x,y+t,-5.285],8.598,.098,.156);
  b.box(brass,[x,y+1.215,-5.287],8.59,.021,.161);
  for(const s of [-1,0,1]){
    const u=x+s*2.946,w=s===0 ? 3.512:1.781;
    b.box(ink,[u,y+2.417,-5.26],w+.147,2.201,.082);
    b.box(brass,[u,y+2.417,-5.306],w+.092,2.152,.019);
    const art=new T.Mesh(new T.PlaneGeometry(w,2.051),new T.MeshStandardMaterial({
      map:print(s),emissive:"#392911",roughness:.91,
    }));
    art.name="Study / plate "+(s+2);
    art.rotation.y=Math.PI;art.position.set(u,y+2.417,-5.321);h.room.add(art);
    b.box(brass,[u,y+3.637,-5.429],.052,.051,.398);
    soft(b,brass,[u,y+3.627,-5.627],w*.52,.073,.068,.03);
    h.glow.box("#fff2c4",[u,y+3.586,-5.626],w*.507,.017,.044);
    h.lighting.light(u,z,1.803,y);
  }
  soft(b,walnut,[x,y+.726,z],4.372,.123,.615,.058);
  soft(b,linen,[x,y+.799,z],4.395,.044,.624,.02);
  b.box(oak,[x,y+.55,z],4.278,.326,.524);
  for(const s of [-1,1]){
    for(const t of [-1,1])b.box(walnut,[x+s*2.039,y+.2,z+.212*t],.094,.397,.088);
    for(let i=0;i<3;i++){
      const u=x+s*(.358+i*.706);
      b.box(walnut,[u,y+.553,z-.269],.684,.301,.054);
      b.box(brass,[u,y+.57,z-.309],.266,.026,.037);
    }
  }
  h.solid(x,z,4.386,.629,y+.913,y);
  volumes(b,x-1.746,y+.824,z);
  volumes(b,x-1.199,y+.824,z);
  compass(b,x+1.51,y+.824,z);
  for(let j=0;j<3;j++){
    const r=.102+.013*j,t=.224+.095*(j%2);
    turn(b,[teal,white,ink][j],[x-.179+j*.313,y+.819,z],[[r*.64,0],[r,t*.4],[r*.47,t*.82],[r*.55,t],[0,t]],24);
    ring(b,brass,[x-.179+j*.313,y+.819+t,z],r*.541,.009);
  }
}
