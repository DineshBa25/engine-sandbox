import * as T from "three";
import {model} from "../harbor/model";
import type {Batch} from "./bayPavement";
import {downstairs,upstairs} from "./farmGround";

export type Barrier=[x:number,z:number,length:number,width:number,bottom:number,top:number];
export type Blocker=(...rect:Barrier)=>void;
type Gap={at:number;width:number;bottom:number;top:number;passage?:boolean};
const ivory="#fff2d9";
const first=[-5.3,-2.72,2.72,5.3],second=[-5.3,-2.72,0,2.72,5.3];
const windows=(xs:number[],center:number,width=1.12,height=1.59)=>
  xs.map(at=>({at,width,bottom:center-height/2,top:center+height/2}));
const entrance={at:0,width:1.41,bottom:downstairs,top:2.96,passage:true};
const passage={at:-3.2,width:2.18,bottom:downstairs,top:3,passage:true};

// Cut the same openings into the cladding, plaster and physical walls.
// All pieces are local to the house. +Z leads towards the kitchen yard.
export function envelope(palette:string[],far:boolean,inside?:Batch,glass?:Batch,stop?:Blocker){
  const [siding,,shutter,door]=palette,b=model();
  function wall(across:boolean,offset:number,lo:number,hi:number,base:number,cap:number,gaps:Gap[]){
    const dir=Math.sign(offset),inner=offset-dir*.195;
    function piece(batch:Batch,c:string,u:number,y:number,d:number,w:number,h:number,t:number){
      if(w<.0001 || h<.0001)return;
      if(far){
        // Beyond walking range the glazed rooms are closed. Keep all
        // sash bars and paint, and only submit the outward faces.
        const depth=d+dir*t*.5;
        const corner=(a:number,k:number):[number,number,number]=>across ?
          [u+w*.5*a,y+h*.5*k,depth]:[depth,y+h*.5*k,u+w*.5*a];
        const wind=across ? dir:-dir;
        const p=corner(-wind,-1),q=corner(wind,-1),r=corner(wind,1),s=corner(-wind,1);
        batch.faces(c,[p,q,r,p,r,s]);
        return;
      }
      if(across)batch.box(c,[u,y,d],w,h,t);
      else batch.box(c,[d,y,u],t,h,w);
    }
    function panel(a:number,end:number,y:number,top:number){
      const h=top-y;
      piece(b,siding,(a+end)*.5,y+h*.5,offset-dir*.09,end-a,h,.18);
      if(!inside)return;
      // Only the cladding wraps the corners. End the plaster and skirting
      // inside the adjoining wall so their cut ends cannot flash through
      // the siding when the walker passes the gable.
      const left=across ? Math.max(lo+.18,a):a;
      const right=across ? Math.min(hi-.18,end):end;
      const u=(left+right)*.5,w=right-left;
      piece(inside,"#f3e5c6",u,y+h*.5,inner,w,h,.032);
      const run=Math.min(top,base+.165)-y;
      if(run>0)piece(inside,ivory,u,y+run/2,inner-dir*.025,w,run,.033);
    }
    function solid(a:number,end:number){
      if(across)stop?.((a+end)/2,offset-dir*.084,end-a,.21,base-.2,cap);
      else stop?.(offset-dir*.084,(a+end)/2,.21,end-a,base-.2,cap);
    }
    let x=lo,through=lo;
    if(far)panel(lo,hi,base,cap);
    for(const {at:u,width:w,bottom,top,passage} of gaps){
      const left=u-w/2,right=u+w/2,mid=(top+bottom)/2,h=top-bottom;
      if(!far){
        panel(x,left,base,cap);
        panel(left,right,base,bottom);
        panel(left,right,top,cap);
      }
      x=right;
      if(passage){
        solid(through,left);
        through=right;
        continue;
      }
      // Deep sills, outside casings and divided sashes. The painted
      // distant pane gives way to transparent glazing at walking range.
      for(const s of [-1,1]){
        piece(b,ivory,u+s*(w/2+.063),mid,offset+dir*.012,.129,h+.014,.154);
        piece(b,ivory,u,mid+s*(h/2+.065),offset+dir*.016,w+.26,.136,.17);
        if(across && offset<6)piece(b,shutter,u+s*(w/2+.29),mid,offset+dir*.045,.319,h+.254,.13);
        if(inside){
          piece(inside,ivory,u+s*(w/2+.04),mid,inner+dir*.055,.096,h+.156,.189);
          piece(inside,ivory,u,mid+s*(h/2+.057),inner+dir*.027,w+.21,.127,s===1 ? .236:.374);
        }
      }
      // Upper sash runs outside the lower one. Seat the divisions in
      // the glass, including when seen obliquely from the hallway.
      piece(b,ivory,u,mid,offset+(far ? .021:-.069)*dir,w,.074,.117);
      if(far){
        piece(b,"#48697c",u,mid,offset,w+.035,h+.036,.042);
        for(const k of [-1,1]){
          piece(b,ivory,u+k*w/6,mid,offset+.04*dir,.031,h,.027);
          piece(b,ivory,u,mid+k*h/4,offset+.05*dir,w,.029,.028);
        }
      }else{
        for(const k of [-1,1]){
          const d=offset-dir*(k>0 ? .042:.095),y=mid+k*h*.25;
          const span=h*.5-.074;
          piece(b,ivory,u,mid+k*(h-.043)*.5,d,w,.047,.049);
          for(const sign of [-1,1]){
            piece(b,ivory,u+sign*(w-.051)*.5,y,d,.055,span,.048);
            piece(b,ivory,u+sign*w/6,y,d,.028,span,.035);
          }
          piece(b,ivory,u,y,d,w-.1,.026,.039);
          if(glass)piece(glass,"#bfdadf",u,y,d,w-.066,span+.011,.005);
        }
      }
    }
    if(!far)panel(x,hi,base,cap);
    solid(through,hi);
  }
  for(const upper of [false,true]){
    const base=upper ? upstairs:downstairs,cap=upper ? 6.24:upstairs,h=upper ? 4.83:1.96;
    const front=windows(upper ? second:first,h);
    wall(true,-4.8,-7.25,7.25,base,cap,upper ? front:[...front.slice(0,2),entrance,...front.slice(2)]);
    wall(true,4.8,-7.25,7.25,base,cap,upper ? front.slice(0,-1):[passage,front[2]]);
    for(const s of [-1,1])wall(false,7.25*s,-4.62,4.62,base,cap,windows([-2.38,2.38],h,1.2));
  }
  wall(true,9.8,-6.9,.5,downstairs,3.52,windows([-5.08,-1.28],2.27,1.48,1.28));
  for(const x of [-6.9,.5])wall(false,x,4.795,9.62,downstairs,3.52,[]);
  // The kitchen is an addition. Line the old exterior face only where
  // it is inside that room, including both cut ends of the passage.
  if(inside){
    const {at,width,top}=passage;
    const trim="#fff2d9",cap=3.26;
    for(const s of [-1,1]){
      const jamb=at+s*width/2,mid=at+s*(width/2+3.5)/2;
      const w=3.5-width/2;
      inside.box("#f3e5c6",[mid,(downstairs+cap)/2,4.816],w,cap-downstairs,.036);
      inside.box("#526a5b",[mid,1.09,4.851],w,.9,.04);
      inside.box(trim,[mid,1.565,4.877],w,.067,.097);
      inside.box(trim,[mid,.704,4.874],w,.147,.091);
      inside.box(trim,[jamb,(downstairs+top)/2,4.717],.043,top-downstairs,.327);
      for(const t of [-1,1])
        inside.box(trim,[jamb+s*.068,1.831,4.731+t*.199],.137,2.403,.064);
    }
    inside.box("#f3e5c6",[at,(top+cap)/2,4.816],width,cap-top,.036);
    inside.box(trim,[at,top,4.718],width,.039,.326);
    for(const t of [-1,1]){
      inside.box(trim,[at,3.076,4.731+t*.199],width+.316,.123,.081);
      inside.box(trim,[at,3.151,4.731+t*.199],width+.381,.045,.114);
    }
    inside.box(trim,[at,3.219,4.91],7.006,.097,.168);
  }
  if(far){
    b.box(door,[0,1.79,-4.835],1.425,2.345,.094);
    b.box("#48697c",[0,2.19,-4.892],.98,1.04,.065);
  }
  // The exterior jambs and lintel use the shell's local light space.
  for(const k of [-1,1])b.box(ivory,[.789*k,1.833,-4.867],.172,2.4,.276);
  b.box(ivory,[0,3.039,-4.866],1.78,.164,.284);
  return b;
}

export const hinge={x:-.686,z:-4.694,length:1.372};
export function panelDoor(orchard=false){
  const b=model(),x=hinge.length/2;
  const deep="#17443b",green="#2d5e50";
  b.box(deep,[x,1.146,0],1.362,.991,.081);
  b.box(deep,[x,2.84,0],1.362,.215,.081);
  for(const i of [-1,1]){
    // Meet the upper and lower rails without painting one face over
    // the other at the corners of the glazing.
    b.box(deep,[x+.581*i,2.187,0],.205,1.091,.081);
    if(orchard){
      // Beaded stops on both faces of the glass and a small brass fillet.
      for(const s of [-1,1]){
        b.box("#508275",[x+i*.487,2.187,s*.038],.05,1.153,.039);
        b.box("#508275",[x,2.187+i*.551,s*.038],.926,.051,.039);
        b.box("#dab063",[x+i*.499,2.187,s*.057],.014,1.125,.012);
        b.box("#dab063",[x,2.187+i*.562,s*.057],.988,.015,.012);
      }
    }else{
      b.box(ivory,[x+i*.159,2.187,0],.031,1.091,.06);
      b.box(ivory,[x,2.179+i*.174,0],.998,.026,.056);
    }
    b.box(green,[x+.29*i,1.126,0],.51,.788,.107);
    b.box("#0e302c",[x+.29*i,1.126,0],.426,.694,.115);
    b.box(green,[x+.29*i,1.126,0],.39,.656,.127);
    b.box("#bb8c47",[1.25,1.61,i*.062],.108,.239,.056);
    b.addOwned(new T.SphereGeometry(.056,10,7),"#ecbc66",[1.25,1.625,i*.115]);
  }
  for(const h of [.94,1.78,2.63])b.addOwned(new T.CylinderGeometry(.022,.022,.134,8),"#b98b4f",[.01,h,.049]);
  // Keep the ring, strike and kick plate on the moving leaf. Negative
  // local z faces the porch, even on the houses across the valley.
  const brass="#c19651",edge="#f0c881";
  b.box(brass,[x,.719,-.074],1.283,.115,.024);
  for(const u of [-.57,0,.57])for(const y of [.685,.753])
    b.addOwned(new T.CylinderGeometry(.008,.008,.005,6).rotateX(Math.PI/2),"#75582b",[x+u,y,-.087]);
  b.box("#906535",[x,1.481,-.067],.08,.234,.03);
  for(const y of [1.404,1.552]){
    b.addOwned(new T.CylinderGeometry(.036,.043,.021,12).rotateX(Math.PI/2),brass,[x,y,-.091]);
    b.addOwned(new T.CylinderGeometry(.028,.029,.009,12).rotateX(Math.PI/2),edge,[x,y,-.105]);
  }
  b.addOwned(new T.TorusGeometry(.071,.011,7,20),brass,[x,1.48,-.12]);
  b.addOwned(new T.CylinderGeometry(.019,.019,.08,10).rotateZ(Math.PI/2),edge,[x,1.552,-.116]);
  b.box("#543b20",[1.25,1.545,-.092],.013,.039,.01);
  b.addOwned(new T.CylinderGeometry(.011,.011,.012,8).rotateX(Math.PI/2),"#543b20",[1.25,1.562,-.092]);
  return b;
}
