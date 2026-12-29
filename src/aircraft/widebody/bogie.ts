import * as T from "three";
import {model} from "../../city/harbor/model";
import {axis,finish,shadow,silver,steel} from "../jet/shape";
import {bodyJournal,trucks} from "./dimensions";

// AC A380 §2-9-0, pp. 2 and 7. The wing trucks and first two body
// axles carry brakes. The aft body axle swivels about a vertical pin.
// Keep the brake packs on the beam, independent of tire rotation.
export function bogie(parent:T.Group,metal:T.Material,{axles,track}:typeof trucks[number]){
  const b=model(),body=axles.length===3,nose=axles.length===1;
  const front=axles[0],rear=axles[axles.length-1];
  function post(x:number,y:number,z:number,r:number,h:number,color:string){
    b.addOwned(new T.CylinderGeometry(r,r,h,12),color,[x,y,z]);
  }
  function axle(i:number,brakes:boolean){
    const x=axles[i],half=track[i]/2;
    const reach=half-.14;
    b.addOwned(axis([[-reach,.097],[-.195,.124],[-.13,.163],[.13,.163],
      [.195,.124],[reach,.097]],12).rotateY(-Math.PI/2),steel,[x,0,0]);
    for(const side of [-1,1]){
      const mount=(color:string,profile:[number,number][])=>{
        b.addOwned(axis(profile,10).rotateY(-side*Math.PI/2),color,[x,0,side*half]);
      };
      if(brakes){
        mount(shadow,[[-.337,.107],[-.337,.17],[-.299,.21],[-.166,.21]]);
        for(let j=0;j<3;j++){
          const z=-.304+.039*j;
          mount(j===1 ? "#544c48":"#907d68",[[z,.218],[z+.024,.218]]);
        }
        // Fixed piston carrier and hydraulic feed. Route the hose over
        // the axle, clear of both the brake stack and the spinning bead.
        mount(silver,[[-.358,.123],[-.358,.167],[-.336,.198],[-.311,.198],[-.311,.186]]);
        const port=side*(half-.341);
        post(x,.196,port,.033,.078,steel);
        post(x,.23,port,.027,.031,"#a17c46");
        const hose=new T.CatmullRomCurve3([
          new T.Vector3(x,.24,port),new T.Vector3(x,.286,port-side*.04),
          new T.Vector3(x,.238,side*.211),new T.Vector3(x*.86,.127,side*.118),
        ]);
        b.addOwned(new T.TubeGeometry(hose,6,.013,4),shadow,[0,0,0]);
        const z=side*(half-.32);
        b.box(steel,[x,-.134,z],.14,.195,.071);
        b.span(shadow,[x,-.21,z],[x*.18,-.12,side*.179],.046);
      }else{
        // Meet at common rings. The sleeve must clear the tapered axle
        // between facets as well as at the vertices.
        mount("#af803c",[[-.383,.107],[-.373,.125],[-.311,.125]]);
        mount(silver,[[-.311,.125],[-.304,.135],[-.285,.135]]);
        mount("#617483",[[-.285,.135],[-.278,.145],[-.205,.145],[-.18,.197],[-.165,.197]]);
      }
      mount(silver,[[-.417,.11],[-.413,.135],[-.386,.135],[-.383,.107]]);
    }
  }
  if(nose){
    // The tow fitting steers with the fork. Its pin lines up with the
    // tractor drawbar at 343 mm above the apron under static load.
    const pin=.343-(trucks[0].radius-trucks[0].squash);
    b.addOwned(axis([[-.409,.115],[-.261,.105],[-.203,.133],[-.14,.174],
      [.14,.174],[.203,.133],[.261,.105],[.409,.115]],16).rotateY(-Math.PI/2),steel,[0,0,0]);
    post(0,.126,0,.192,.142,"#617182");
    for(const side of [-1,1]){
      b.addOwned(axis([[.236,.119],[.25,.137],[.276,.137],[.281,.108]],12)
        .rotateY(-side*Math.PI/2),silver,[0,0,0]);
      b.span(silver,[-.09,-.067,.106*side],[-.224,pin,.069*side],.079);
      b.span(steel,[.117,-.057,.106*side],[-.224,pin,.069*side],.053);
      b.addOwned(new T.CylinderGeometry(.053,.053,.064,10).rotateX(Math.PI/2),
        "#ad853c",[-.224,pin,.073*side]);
    }
    b.addOwned(new T.CylinderGeometry(.032,.032,.262,10).rotateX(Math.PI/2),shadow,[-.224,pin,0]);
    const fork=finish(parent,b.finish(),metal,"Axle beam");
    return (yaw:number)=>{fork.rotation.y=yaw;};
  }
  const end=body ? rear-.23:rear+.12;
  b.addOwned(axis([[front-.129,.022],[front-.09,.158],[front+.21,.166],
    [0,.195],[end,.155],[end,.03]],16),steel,[0,0,0]);
  if(body){
    for(const side of [-1,1]){
      const z=side*.186;
      b.span(steel,[-.19,.038,z*.61],[0,bodyJournal,z],.105);
      b.span(steel,[.19,.038,z*.61],[0,bodyJournal,z],.105);
    }
    b.addOwned(axis([[-.269,.005],[-.268,.083],[-.234,.085],[-.222,.135],
      [.222,.135],[.234,.085],[.268,.083],[.269,.005]],12).rotateY(-Math.PI/2),"#63788a",[0,bodyJournal,0]);
  }else post(0,.019,0,.213,.383,"#63788a");
  for(const side of [-1,1]){
    for(const x of [front,rear]){
      const z=side*.169;
      b.span("#697987",[x*.88,0,z*.83],[0,.07,z],.049);
      b.span("#b7965b",[x*.86,.064,z*.83],[0,.13,z],.019);
    }
  }
  axle(0,true);axle(1,true);
  if(!body){
    finish(parent,b.finish(),metal,"Axle beam");
    return;
  }

  // Two lateral horns on one turntable. Drive the pins with opposed
  // hydraulic jacks. The rod slips into a barrel of constant length.
  const base=rear-.99,arm=.323,height=.264,bore=.638;
  for(const y of [-.172,.17]){
    b.box(steel,[rear-.158,y,0],.39,.073,.273);
    post(rear,y,0,.171,.076,steel);
  }
  // Lower kingpin retaining plate and safety bolts.
  post(rear,-.22,0,.134,.03,"#435261");
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    b.addOwned(new T.CylinderGeometry(.023,.023,.026,6),silver,
      [rear+.093*Math.cos(a),-.241,.093*Math.sin(a)]);
  }
  for(const side of [-1,1]){
    const z=side*arm;
    b.span(steel,[base-.091,.056,side*.112],[base,height,z],.095);
    post(base,height,z,.042,.137,shadow);
  }
  const turn=b.vertices;
  axle(2,false);
  post(rear,0,0,.117,.49,shadow);
  b.box("#677d8a",[rear,height,0],.129,.069,arm*2);
  post(rear,height+.035,0,.088,.092,silver);
  for(const side of [-1,1]){
    post(rear,height,side*arm,.062,.077,steel);
    post(rear,height,side*arm,.035,.133,shadow);
  }
  const rams=[-arm,arm].map(z=>{
    const start=b.vertices;
    b.addOwned(axis([[.02,.039],[.085,.055],[bore-.032,.055],[bore,.042],[bore,.026]],10),
      "#ae8649",[base,height,z]);
    b.addOwned(axis([[bore-.086,.054],[bore-.079,.063],[bore-.042,.063],[bore-.038,.055]],10),
      shadow,[base,height,z]);
    b.span(silver,[base+.075,height+.055,z],[base+bore-.094,height+.055,z],.017);
    const rod=b.vertices;
    b.addOwned(axis([[bore-.012,.027],[rear-base-.025,.027]],10),"#dae7ed",[base,height,z]);
    return {z,start,rod,end:b.vertices};
  });
  const g=b.finish(),{position:p,normal:n}=g.attributes;
  const rest=p.clone(),norm=n.clone();
  finish(parent,g,metal,"Axle beam");
  g.computeBoundingSphere();
  g.boundingSphere!.radius+=.18;
  let last=0;
  return (yaw:number)=>{
    if(yaw===last)return;
    last=yaw;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    function rotate(i:number,x:number,z:number,dx:number,cos:number,sin:number){
      const dz=rest.getZ(i)-z,nx=norm.getX(i),nz=norm.getZ(i);
      p.setXYZ(i,x+dx*cos+dz*sin,rest.getY(i),z+dz*cos-dx*sin);
      n.setXYZ(i,nx*cos+nz*sin,norm.getY(i),nz*cos-nx*sin);
    }
    for(let i=turn;i<rams[0].start;i++)rotate(i,rear,0,rest.getX(i)-rear,c,s);
    for(const {z,start,rod,end} of rams){
      const dx=rear-base+z*s,dz=z*(c-1),length=Math.hypot(dx,dz);
      for(let i=start;i<end;i++){
        const x=rest.getX(i)-base;
        rotate(i,base,z,i>=rod && x>bore ? length-.025:x,dx/length,-dz/length);
      }
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}
