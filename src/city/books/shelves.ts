import * as T from "three";
import { seeded } from "../plan";
import type { City } from "../scenery";
import { cover, editions } from "./editions";

export const oak="#995631",walnut="#55342e",cream="#ffe6bf",brass="#d39644";
export const ocean="#114448",red="#963530",ink="#262632";
const jackets=["#a44735","#dd984f","#365748","#37858c","#efe1c2","#ce733f","#304562","#753341","#485961"];

// Local coordinates: u is right as seen by the customer, v comes
// toward them. The library cart faces across the street, not north.
export function furniture(city:City,x:number,z:number,across=false) {
  const random=seeded(across ? 9881:1457);
  const px=(u:number,v:number)=>across ? x+v:x+u;
  const pz=(u:number,v:number)=>across ? z-u:z+v;
  const shape=(type:Parameters<City["part"]>[0],c:string,u:number,y:number,v:number,l:number,h:number,w:number)=>
    city.part(type,c,px(u,v),y,pz(u,v),across ? w:l,h,across ? l:w,true);
  const box=(c:string,u:number,y:number,v:number,l:number,h:number,w:number)=>shape("box",c,u,y,v,l,h,w);
  const solid=(u:number,v:number,l:number,w:number,h:number,base?:number)=>
    city.solids.add(px(u,v),pz(u,v),across ? w:l,across ? l:w,h,base);
  function print(map:T.Texture,u:number,y:number,v:number,l:number,h:number,rotation=0) {
    const sign=new T.Mesh(new T.PlaneGeometry(l,h),new T.MeshBasicMaterial({map,toneMapped:false}));
    sign.rotation.y=rotation+(across ? Math.PI/2:0);
    sign.position.set(px(u,v),y,pz(u,v));
    city.world.add(sign);
  }
  function row(u:number,y:number,v:number,w:number) {
    let cursor=0;
    while(cursor<w-.051) {
      const width=Math.min(.043+random()*.065,w-cursor);
      const h=.201+random()*.121;
      const paint=jackets[Math.floor(random()*jackets.length)];
      const at=u-w*.5+cursor+width*.5,depth=.151+.083*random();
      box(paint,at,y+h*.5,v,width-.003,h,depth);
      if(random()>.52) box(random()>.6 ? cream:brass,at,y+h*.663,v+.5*depth,width*.78,.021,.006);
      cursor+=width;
    }
  }
  function casework(u:number,v:number,l:number,count:number) {
    const h=.38*count+.17;
    box(walnut,u,h/2+.15,v-.153,l,h,.054);
    for(const s of [-1,1]) box(oak,u+s*(l/2-.032),h/2+.15,v,.067,h,.378);
    for(let i=0;i<count;i++) {
      const y=.286+i*.38;
      box(oak,u,y,v,l,.045,.391);
      row(u,y+.025,v+.024,l-.149);
    }
    box(oak,u,h+.15,v,l+.04,.087,.441);
    solid(u,v,l,.442,h+.18);
  }
  function featured(u:number,v:number,h:number,scale=1) {
    for(const [i,edition] of editions.entries()) {
      const dx=u+(i-1)*scale*.539;
      box(edition.ink,dx,h+.268*scale,v,.384*scale,.536*scale,.071);
      print(cover(i),dx,h+.268*scale,v+.036,.38*scale,.532*scale);
    }
  }
  return {box,shape,solid,print,row,casework,featured};
}
export type Furniture=ReturnType<typeof furniture>;
