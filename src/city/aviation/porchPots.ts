import * as T from "three";
import type {Batch} from "./bayPavement";

export const stairPot={scale:1,top:.365,base:.233,height:.57,center:.21,rim:.6};
export const basket={scale:.68,top:.247,base:.156,height:.207,center:2.032,rim:2.206};

export function potWall(pot:typeof stairPot){
  return new T.CylinderGeometry(pot.top,pot.base,pot.height,18,1,true);
}

// A rolled terracotta lip returns down to the soil. Keep these close
// details in the veranda mesh with the railings and lamp fixtures.
export function porchPot(b:Batch,x:number,z:number,pot:typeof stairPot){
  const {scale,top,base,height,center,rim:y}=pot;
  const profile=[[.354,-.118],[.383,-.118],[.394,-.103],[.409,-.032],
    [.407,-.012],[.393,0],[.354,-.004],[.344,-.019],[.342,-.083]];
  b.addOwned(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r*scale,h*scale)),18),
    "#d4724b",[x,y,z]);
  // Follow the facets of the tapered body. Recess each bead slightly
  // so its back stays buried at every angle, including underneath.
  for(const [n,paint] of ["#72361e","#e69765"].entries()){
    const yBand=y-(.14+.024*n)*scale;
    const radius=base+(top-base)*(.5+(yBand-center)/height);
    b.addOwned(new T.TorusGeometry(radius,.009*scale,6,18).rotateZ(Math.PI/2).rotateX(Math.PI/2),paint,[x,yBand,z]);
  }
  // Several shoots hang over the rim. Fold the two halves of each
  // leaf around its midrib and place a cluster of flowers at the tip.
  for(const [n,a] of [-2.42,-1.31,-.41,.76,2.64].entries()){
    // Both pots trail away from the post on the inside of the steps.
    const c=(pot===stairPot && x<0 ? -1:1)*Math.cos(a),s=Math.sin(a);
    const point=(u:number,h:number,v=0):[number,number,number]=>
      [x+scale*(u*c-v*s),y+scale*h,z+scale*(u*s+v*c)];
    const low=-.073-.031*(n%3);
    const root=point(.197,-.086),bend=point(.361,.074),tip=point(.449,low);
    b.span("#426024",root,bend,.01*scale);
    b.span("#62822f",bend,tip,.01*scale);
    for(let j=0;j<5;j++){
      const sign=j%2 ? -1:1;
      const t=j/5,u=.361+.088*t,h=.074+(low-.074)*t;
      const leaf=point(u,h),l=point(u-.02,h+.025,.064*sign),r=point(u+.058,h-.022,.041*sign);
      const mid=point(u+.031,h+.015,.061*sign),end=point(u+.043,h-.028,.115*sign);
      b.faces(j%2 ? "#84a83e":"#6c9634",[leaf,l,mid,mid,l,end]);
      b.faces(j%2 ? "#406823":"#3d5721",[leaf,mid,r,mid,end,r]);
    }
    for(let j=-1;j<=1;j++){
      const w=.032*j,h=low+(j ? .015:-.015);
      const throat=point(.452,h,w);
      for(let k=0;k<5;k++){
        const t=1.257*k+a+j;
        const petal=(angle:number,r:number)=>point(.464,h+r*Math.sin(angle),w+r*Math.cos(angle));
        b.faces(k%2 ? "#ff9f97":"#dc4861",[throat,petal(t-.61,.015),petal(t,.023),
          throat,petal(t,.023),petal(t+.61,.015)]);
      }
    }
  }
}
