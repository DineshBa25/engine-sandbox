import {bodies,type Model} from "../../fleet/specs";
import type {City} from "../../scenery";
import {dark,cream,gold,slate,type Kit} from "./lots";

const collection:Model[]=["bronco","carrera","miata","mustang","runner","mini"];
const paint=["#bf3827","#d4d9d4","#245960","#cc7124","#584740","#38619c"];
export const bay={face:15,length:8,centre:-14.5,spacing:2.16,height:3.17};

// Recess the garage into the north wing, including the contact volumes.
// One place is always left open for the visitor, with room to get out.
export function coachHouse(city:City,k:Kit,roof:number) {
  const {d,side,stone,wood,i,block,light,solid}=k;
  const {length,centre:v,spacing,height}=bay;
  const face=d-bay.face,u=face+length*.5;
  const [x,h,q]=k.at(u,0,v);
  const ceiling=roof-h;
  block(stone,face+15,ceiling/2,v,14,ceiling,9);
  solid(face+15,v,14,9,ceiling);
  solid(face+7.438,v,1.158,8.94,2.309);
  block(stone,u,(ceiling+height)/2,v,length,ceiling-height,9);
  city.solids.add(x,q,length,9,roof+2.85,h+height);
  block(slate,u,.03,v,length,.06,8.86);
  city.pavingTops.add(x,q,length,8.86,h+.06);
  city.pavingTops.add(x-side*(length/2+3.5),q,7.02,9.144,h+.055);
  block("#705f50",face-3.5,.018,v,7.02,.036,9.144);
  for(let j=-4;j<=4;j++){
    block("#b6a894",face-3.5,.042,v+.996*j,7.008,.026,.974);
    block(wood,u,height-.047,v+j*.937,length,.089,.821);
  }
  for(const j of [-1,0,1]){
    const edge=v+4.32*j,l=j ? length:.448;
    block(stone,face+l*.5,height*.5,edge,l,height,.352);
    solid(face+l*.5,edge,l,.355,height);
    block(dark,face-.05,1.51,edge,.102,3.016,.388);
    light(face-.109,2.03,edge,.057,1.141,.104);
  }
  block(dark,face-.284,3.187,v,.851,.303,9.489);
  block(wood,face-.732,3.203,v,.107,.21,9.511);
  light(face-.605,3.029,v,.09,.067,8.673);
  for(const s of [-1,1]){
    const c=v+s*spacing;
    for(const t of [-1,1]){
      const j=c+t*1.641;
      block(cream,u,.064,j,7.799,.013,.048);
      block(slate,u-1,2.938,j,5.945,.122,.088);
      light(u-1,2.873,j,5.715,.037,.067);
    }
    block(dark,u+3.527,1.147,c,.839,2.294,3.838);
    const inset=u+3.099;
    for(let a=-2;a<=2;a++) {
      const t=c+a*.726;
      block(slate,inset,.516,t,.05,.907,.683);
      block(wood,inset,1.968,t,.05,.512,.683);
      block(gold,inset-.035,.85,t,.062,.048,.427);
      block(dark,inset-.045,1.832,t,.061,.039,.411);
      block(a%2 ? "#c67a38":"#7b9198",inset-.074,1.191,t,.188,.237,.301);
    }
    block(cream,inset-.048,1.016,c,.243,.112,3.801);
    light(inset+.037,1.655,c,.172,.049,3.654);
    block(wood,inset-.134,1.629,c,.1,.083,3.659);
    block(dark,u+2.732,.136,c,.201,.149,2.24);
    for(let j=-2;j<=2;j++)block(gold,u+2.717,.199,c+j*.428,.221,.038,.24);
  }
  const display=collection[i],model=bodies[display],carV=v+(i%2 ? spacing:-spacing);
  const [carX,floor,carZ]=k.at(u-.229,.06,carV);
  city.parking.push({x:carX,z:carZ,heading:side===1 ? Math.PI:0,display,paint:paint[i],floor});
  solid(u-.229,carV,model.length,model.width,model.height+.08);
  // Keep the workshop's outer side legible from the neighboring drive.
  for(let j=0;j<6;j++)block(wood,face+.634+1.313*j,1.669,-19.045,.261,3.299,.123);
  block(dark,u,2.496,-19.101,7.771,.605,.067);
  for(let j=-2;j<=2;j++)block("#5f8193",u+1.499*j,2.496,-19.139,1.342,.442,.035);
}
