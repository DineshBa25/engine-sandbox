import {Color} from "three";
import {seeded} from "../plan";

type Point=(x:number,y:number,z:number,tint:Color,tone:number,nx?:number,nz?:number)=>number;
type Group=()=>{middle:number[];far:number[]};

// Opposite leaves and rounded terminal clusters of bigleaf hydrangea.
// Each crown owns one range in the cottage flower batch. Even at the
// visitor bay the projecting tips and the shadows below them survive.
export function hydrangeas(group:Group,point:Point,full:number[]){
  const random=seeded(64731);
  const green=new Color("#578952"),wood=new Color("#738744"),eye=new Color("#fff1af");
  const pink=new Color("#ee77af"),blue=new Color("#658fea"),cream=new Color("#f9f7d6");
  const violet=new Color("#ab91e7"),bright=new Color("#fffefa");
  const place=[2.74,3.55,4.9,5.72,6.42];
  const height=[1.02,1.21,1.09,1.25,.99];
  for(const side of [-1,1])for(const [i,u] of place.entries()){
    const {middle,far}=group();
    const x=side*u,z=-7.957+.047*Math.sin(u*12),top=height[i]+random()*.083;
    const color=(side<0 ? [violet,blue,cream,pink,pink]:[pink,pink,cream,violet,blue])[i];
    // Different ages on the same plant. Lower stems bow out toward
    // the lawn and carry the first open flowers.
    for(let shoot=0;shoot<6;shoot++){
      const a=shoot*2.4+random()*.33;
      const r=shoot ? .264+.104*random():.066;
      const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      const h=top-(shoot ? .09+random()*.28:0);
      const cx=x+dx,cz=z+dz;
      const tone=color.clone().lerp(bright,.29*random());
      const radius=.086+.04*random();
      for(let j=0;j<3;j++){
        const c=Math.cos(j*2.0944),s=Math.sin(j*2.0944);
        const v=point(x+.011*c,.092,z+.011*s,wood,.32,c,s);
        point(cx+.006*c,h,cz+.006*s,wood,.79,c,s);
        const next=j===2 ? v-4:v+2;
        full.push(v,next,v+1,v+1,next,next+1);
        if(j!==2){
          middle.push(v,next,v+1,v+1,next,next+1);
          far.push(v,next,v+1,v+1,next,next+1);
        }
      }
      for(let pair=0;pair<3;pair++)for(const sign of [-1,1]){
        const angle=a+pair*1.571+.28*random(),c=Math.cos(angle)*sign,s=Math.sin(angle)*sign;
        const len=.128+.042*random(),lift=-.038+.104*random();
        const y=h-radius-.053-pair*.138,f=(y-.092)/(h-.092);
        const shade=(.8+.44*random())*(1-.154*pair);
        function leaf(t:number,k:number,rise:number,strength:number){
          const breadth=k*len*.344;
          return point(x+f*dx+t*c*len-s*breadth,y+t*lift+rise,z+f*dz+t*s*len+c*breadth,
            green,shade*strength,.57*(c*t-s*k),.57*(s*t+c*k));
        }
        const stem=leaf(0,0,0,.33),rib=leaf(.46,0,.037,1.42),tip=leaf(1,0,-.016,.87);
        for(const k of [-1,1]){
          const l=leaf(.29,k*.89,.013,.71),m=leaf(.53,k,.009,1.01),n=leaf(.78,k*.59,-.012,.62);
          full.push(stem,l,rib,rib,l,m,rib,m,n,rib,n,tip);
          middle.push(stem,m,tip);
          if(!pair)far.push(stem,m,tip);
        }
      }
      // A compact, shaded inner head supports the individual cups.
      // Its facets also close the gaps between the flowers in silhouette.
      const pole=point(cx,h+radius,cz,tone,1.08);
      const base=point(cx,h-.78*radius,cz,tone,.28);
      for(let j=0;j<7;j++){
        const c=Math.cos(a+j*.8976),s=Math.sin(a+j*.8976);
        const v=point(cx+c*radius,h,cz+s*radius,tone,.65+.19*random(),c,s);
        const next=j===6 ? v-6:v+1;
        full.push(pole,v,next,base,next,v);
      }
      let peak=pole,highest=h+radius;
      for(let j=0;j<19;j++){
        // Equal area spiral across the dome, with a lip below the
        // equator. Rotate each four-sepal flower in its own tangent plane.
        const b=j*2.4+a,c=Math.cos(b),s=Math.sin(b);
        const ny=.982-.079*j,d=Math.sqrt(1-ny*ny);
        const size=radius*(.387+.111*random()),light=(.86+.36*random())*(1+.46*ny);
        const phase=random()*1.57;
        function floret(t:number,w:number,lift:number,angle:number,paint:Color,shade:number){
          const across=size*(t*Math.cos(angle)-w*Math.sin(angle));
          const along=size*(w*Math.cos(angle)+t*Math.sin(angle));
          const out=radius+lift*size,edge=out*d-ny*along,y=h+out*ny+d*along;
          const v=point(cx+c*edge-s*across,y,cz+s*edge+c*across,paint,light*shade,.68*c*d,.68*s*d);
          if(y>highest){highest=y;peak=v}
          return v;
        }
        const throat=floret(0,0,-.057,0,tone,.48);
        for(let j=0;j<4;j++){
          const q=phase+j*1.571,lip=.21+.17*random();
          const l=floret(.68,-.54,lip,q,tone,.84),tip=floret(1,0,lip+.09,q,tone,1.37);
          const r=floret(.68,.54,lip,q,tone,1.06);
          full.push(throat,l,tip,throat,tip,r);
          middle.push(throat,tip,j===3 ? tip-9:tip+3);
        }
        const e=floret(.157,0,.094,0,eye,1.52);
        floret(.157,0,.094,2.0944,eye,1.24);
        floret(.157,0,.094,4.1888,eye,1.33);
        full.push(e,e+1,e+2);
      }
      // Bring the dome up to a real upper petal in the two smaller
      // silhouettes. The outline stays joined when the cups fade out.
      for(let j=0;j<7;j++){
        const v=base+1+j,next=base+1+(j+1)%7;
        middle.push(peak,v,next,base,next,v);
        far.push(peak,v,next,base,next,v);
      }
    }
  }
}
