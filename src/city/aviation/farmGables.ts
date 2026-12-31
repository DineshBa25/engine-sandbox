import * as T from "three";
import type {Batch} from "./bayPavement";

type V=[number,number,number];
const trim="#fff0d6",shadow="#9a8a72",slate="#374348";

// The sloping boards meet at a plumb cut at the peak. Use the same
// pitch for the roof, fascia and moulding to keep their edges parallel.
function gable(b:Batch,x:number,z:number,y:number,w:number,rise:number,reach:number,parentPitch:number){
  const peak=y+rise+.095,pitch=rise/w;
  const apron=x===0 ? .45:.18;
  const quad=(color:string,p:V,q:V,r:V,s:V)=>b.faces(color,[p,q,r,r,s,p]);
  b.faces("#eadbbc",[[x-w,y,z],[x,y+rise,z],[x+w,y,z]]);
  for(const side of [-1,1]){
    // Return the sheet into the parent roof at the valley. A rectangular
    // sheet here used to stick through the underside beside the lantern.
    function course(color:string,width:number,drop:number,h:number,front:number,back:number,valley=false){
      const corner=(a:number,d:number,offset:number):V=>
        [x+a*side,peak-drop-offset-pitch*a,z+d];
      const end=valley ? Math.max(apron,back-width*pitch/parentPitch):back;
      const top=corner(0,front,0),toe=corner(width,front,0);
      const eave=corner(width,end,0),ridge=corner(0,back,0);
      const lowerTop=corner(0,front,h),lowerToe=corner(width,front,h);
      const lowerEave=corner(width,end,h),lowerRidge=corner(0,back,h);
      quad(color,top,toe,eave,ridge);
      quad(color,lowerTop,lowerRidge,lowerEave,lowerToe);
      quad(color,top,lowerTop,lowerToe,toe);
      quad(color,toe,lowerToe,lowerEave,eave);
      if(!valley)quad(color,eave,lowerEave,lowerRidge,ridge);
    }
    course(slate,w+.108,0,.053,-.186,reach,true);
    course(trim,w+.085,.047,.101,-.154,.028);
    course(shadow,w+.008,.148,.033,-.076,.018);
    course("#f3e6cc",w-.115,.181,.027,-.045,.014);
  }
  // The cornice turns back to the main eaves, hiding the rafter ends.
  b.box("#d4cdaf",[x,y-.043,z+apron/2-.087],2*w+.21,.144,apron+.174);
  b.box(trim,[x,y-.02,z-.173],2*w+.212,.091,.024);
  b.box(shadow,[x,y+.033,z-.071],2*w+.157,.024,.211);
  b.box("#fff8de",[x,y+.059,z-.087],2*w+.089,.031,.196);
  b.box("#d4c9b2",[x,y-.082,z-.172],2*w+.164,.041,.042);
}

export function frontGables(b:Batch){
  const z=-8.03;
  gable(b,0,z,2.97,1.71,.79,3.04,.81/2.93);
  for(const x of [-3.61,3.61])gable(b,x,-4.51,8.11,1.125,.62,3.8,3.02/4.8);

  // Round 18 inch vent. Fit each louvre to its chord inside the casing.
  const y=3.314;
  const casing=[[.228,.004],[.228,-.045],[.218,-.055],[.2,-.055],
    [.197,-.042],[.18,-.042],[.168,-.058],[.16,-.058],[.16,-.006]];
  b.addOwned(new T.LatheGeometry(casing.map(([r,d])=>new T.Vector2(r,d)),32)
    .rotateX(Math.PI/2),trim,[0,y,z]);
  b.addOwned(new T.CircleGeometry(.189,32),"#172a2c",[0,y,z-.011]);
  for(let n=-2;n<=2;n++){
    const h=n*.058,width=2*Math.sqrt(.179**2-h*h);
    // Even the low lip has to stay behind the recessed step in the ring.
    b.addOwned(new T.BoxGeometry(width,.012,.032).rotateX(-.52),
      "#7da59b",[0,y+h,z-.0235]);
  }
}
