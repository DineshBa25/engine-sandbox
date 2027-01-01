import * as T from "three";
import type {Batch} from "./bayPavement";
import {frontAxle,rearAxle,track} from "./tractorSite";

const tire="#242527",iron="#484749",red="#b62c21",rim="#c9c7b8";
const rearRadius=.631,frontRadius=.363;
type Profile=[number,number][];

// Radii and offsets across the axle, measured from the wheel centre.
// Flatten just the contact patch. The front ribs and the staggered rear
// lugs end on the same surface as the walking and collision model.
function rubber(b:Batch,shape:T.BufferGeometry,color:string,x:number,y:number,z:number){
  const p=shape.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)<-y)p.setY(i,-y);
  b.addOwned(shape,color,[x,y,z]);
}

export function runningGear(b:Batch){
  for(const side of [-1,1])for(const rear of [true,false]){
    const x=rear ? rearAxle:frontAxle, y=rear ? rearRadius:frontRadius,z=side*track;
    const section:Profile=rear ?
      [[.342,-.096],[.423,-.132],[.507,-.143],[.579,-.124],[.605,-.096],[.61,0],
        [.605,.096],[.579,.124],[.507,.143],[.423,.132],[.342,.096]]:
      [[.232,-.035],[.301,-.056],[.339,-.044],[.35,0],[.339,.044],[.301,.056],[.232,.035]];
    const wall=new T.LatheGeometry(section.map(([r,d])=>new T.Vector2(r,d)),rear ? 40:28);
    rubber(b,wall.rotateX(Math.PI/2),tire,x,y,z);
    const wheel=(r:number,w:number,d:number,paint:string,n=24)=>
      b.addOwned(new T.CylinderGeometry(r,r,w,n).rotateX(Math.PI/2),paint,[x,y,z+d*side]);
    wheel(rear ? .369:.246,rear ? .217:.083,0,rim);
    wheel(rear ? .33:.214,.021,rear ? .112:.045,iron);
    wheel(rear ? .292:.194,.038,rear ? .117:.053,red);
    wheel(rear ? .112:.078,rear ? .095:.07,rear ? .139:.075,"#80231f",16);
    wheel(rear ? .077:.046,.044,rear ? .184:.108,red,16);
  }
  b.addOwned(new T.CylinderGeometry(.097,.097,track*2,12).rotateX(Math.PI/2),red,[rearAxle,rearRadius,0]);
  b.box(red,[frontAxle,.539,0],.102,.092,.679);
  for(const s of [-1,1]){
    b.span(red,[frontAxle,.539,s*.275],[frontAxle,.485,s*.568],.079);
    b.span(iron,[frontAxle,.489,s*.566],[frontAxle,frontRadius,s*.605],.062);
    b.span("#9d2720",[frontAxle,.501,s*.514],[.192,.543,s*.209],.046);
    b.span(iron,[frontAxle,.492,s*.554],[-.781,.567,s*.492],.034);
    b.span("#78231f",[-.781,.567,s*.492],[.276,.688,s*.254],.023);
  }
}

export function tireDetails(b:Batch){
  for(const side of [-1,1]){
    const z=side*track;
    for(const s of [-1,1]){
      for(let i=0;i<19;i++){
        const angle=(i+.22*s)*2*Math.PI/19;
        // Chevron tips lead at the top of the tyre. Leave a channel
        // between consecutive bars all the way down the sidewall.
        const lug=new T.BoxGeometry(.078,.053,.191).rotateY(.737*s)
          .rotateX(-.163*s).translate(0,.611,s*.069).rotateZ(angle);
        rubber(b,lug,i%3===1 ? "#37332e":"#33312f",rearAxle,rearRadius,z);
      }
    }
    for(const t of [-1,0,1]){
      const r=t ? .345:.351;
      const band=new T.CylinderGeometry(r+.014,r+.014,t ? .012:.021,32,1,true)
        .rotateX(Math.PI/2);
      rubber(b,band,"#423e39",frontAxle,frontRadius,z+t*.034);
      for(const lip of [-1,1]){
        rubber(b,new T.RingGeometry(r-.01,r+.014,32),"#1d1e21",
          frontAxle,frontRadius,z+t*.034+lip*(t ? .006:.0105));
      }
    }
    for(const rear of [true,false]){
      const x=rear ? rearAxle:frontAxle,y=rear ? rearRadius:frontRadius;
      for(const [count,r,d,rad] of (rear ? [[8,.094,.194,.017],[6,.307,.148,.022]]:[[6,.107,.083,.014]])){
        for(let i=0;i<count;i++){
          const a=i*2*Math.PI/count,u=x+Math.sin(a)*r,h=y+Math.cos(a)*r;
          if(r>.3)b.box("#91211c",[u,h,z+side*.129],.067,.066,.033);
          b.addOwned(new T.CylinderGeometry(rad,rad,.021,6).rotateX(Math.PI/2),
            "#b4a48b",[u,h,z+side*d]);
        }
      }
      for(const r of (rear ? [.371,.424]:[.258])){
        const bead=new T.TorusGeometry(r,.009,5,rear ? 32:24);
        b.addOwned(bead,"#383633",[x,y,z+side*(rear ? r>.4 ? .132:.108:.044)]);
      }
    }
  }
}
