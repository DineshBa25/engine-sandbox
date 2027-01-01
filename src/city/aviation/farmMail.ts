import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {Pose,obstacles} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Batch} from "./bayPavement";
import {farmFinishes} from "./farmFinishes";
import {homesteads,gardenBox} from "./farmGround";

const {x,z,hinge:y,depth:d,radius:r,rise:h}=gardenBox;
const pine="#a87141",oak="#805a38",green="#26645f",rim="#6d9d8c",dark="#192f33",
  brass="#dca65c",paper="#fff1be",red="#eb4834";
const pivot=-.184,arm=.398;

// Rounded end plates have thickness, so the underside of the open door
// and the back of the box both stay solid when seen from the porch.
function plate(){
  const profile=new T.Shape();
  profile.moveTo(-r,0);
  profile.lineTo(r,0);
  profile.lineTo(r,h);
  profile.absarc(0,h,r,0,Math.PI,false);
  profile.closePath();
  return new T.ExtrudeGeometry(profile,{depth:.01,curveSegments:10,bevelEnabled:false});
}

export function mailboxShell(b:Batch){
  b.box(oak,[x,.439,z],.146,1.06,.146);
  b.box(pine,[x,.985,z],.175,.096,.602);
  b.span(pine,[x,.641,z-.036],[x,.957,z-.265],.083);
  b.box(dark,[x,.127,z],.175,.287,.175);
  b.box(brass,[x,.265,z],.181,.018,.181);
  b.box(dark,[x,1.046,z],.398,.03,.587);
  b.box(rim,[x,y-.002,z],2*r,.012,.596);
  b.box(dark,[x,y+.006,z],2*r-.02,.006,.585);
  // Hollow, rolled shell with a dark liner and two raised ribs.
  const arch=(radius:number,length:number)=>
    new T.CylinderGeometry(radius,radius,length,20,1,true,-Math.PI/2,Math.PI).rotateX(-Math.PI/2);
  b.addOwned(arch(r,.592),green,[x,y+h,z]);
  b.addOwned(arch(r-.01,.591),dark,[x,y+h,z]);
  b.addOwned(plate(),green,[x,y,z+.292]);
  for(const side of [-1,1]){
    b.box(green,[x+side*(r-.005),y+h/2,z],.01,h,.593);
    const end=z+side*.292;
    b.addOwned(new T.TorusGeometry(r-.005,.012,6,20,Math.PI),rim,[x,y+h,end]);
    for(const edge of [-1,1])b.box(rim,[x+edge*(r-.005),y+h/2,end],.024,h,.024);
    const u=x+side*(r+.003);
    b.box(brass,[u,y+.037,z],.008,.014,.56);
    // Painted apple on each cheek. Leave the front half clear for the pivot.
    const medallion=(dy:number,dz:number,radius:number,depth:number,tint:string)=>{
      b.addOwned(new T.CylinderGeometry(radius,radius,.006,20).rotateZ(Math.PI/2),tint,
        [u+side*depth,y+dy,z+dz]);
    };
    medallion(.124,.122,.081,0,brass);
    medallion(.124,.122,.072,.005,paper);
    for(const k of [-1,1])medallion(.112,.122+.018*k,.035,.01+(k+1)*.001,red);
    b.span(green,[u+side*.017,y+.143,z+.122],[u+side*.017,y+.172,z+.094],.012);
    b.addOwned(new T.CylinderGeometry(.031,.031,.026,14).rotateZ(Math.PI/2),brass,
      [u+side*.009,y+.108,z+pivot]);
  }
  b.addOwned(new T.CylinderGeometry(.014,.014,.407,14).rotateZ(Math.PI/2),brass,[x,y,z-d]);
}

// Model moving parts around their physical axes. The back of the door
// becomes a level tray and the pull clears the underslung hinge.
function hatch(){
  const b=model();
  b.addOwned(plate(),green,[0,0,-.006]);
  b.addOwned(new T.TorusGeometry(r-.017,.006,5,20,Math.PI),brass,[0,h,-.008]);
  for(const s of [-1,1]){
    b.box(brass,[s*(r-.017),h/2,-.008],.012,h,.012);
    b.box(brass,[s*.059,.321,-.024],.015,.018,.039);
  }
  b.box(brass,[0,.321,-.049],.141,.02,.015);
  b.box(paper,[0,.167,-.012],.229,.129,.01);
  for(const s of [-1,1])b.span(green,[s*.109,.226,-.019],[0,.151,-.019],.009);
  b.addOwned(new T.CylinderGeometry(.023,.023,.009,12).rotateX(Math.PI/2),red,[0,.157,-.025]);
  return b;
}

function signal(){
  const b=model();
  b.box("#cd3527",[0,arm/2,0],.02,arm,.034);
  b.box(red,[0,arm-.042,.05],.026,.094,.144);
  b.addOwned(new T.CylinderGeometry(.018,.018,.041,12).rotateZ(Math.PI/2),brass,[0,0,0]);
  return b;
}

// A postcard of the valley, painted in layers on the face of the card.
function postcard(){
  const b=model();
  b.box(paper,[0,0,0],.176,.004,.119);
  b.box("#66afcf",[0,.002,0],.162,.001,.105);
  b.addOwned(new T.CylinderGeometry(.013,.013,.001,12),"#ffdc65",[.047,.003,.032]);
  b.faces("#4c7762",[[-.081,.004,-.03],[-.039,.004,.04],[.029,.004,-.03],
    [-.022,.0045,-.03],[.024,.0045,.021],[.081,.0045,-.03]]);
  b.box("#a8be55",[0,.005,-.035],.162,.001,.035);
  b.box("#bd3628",[-.019,.006,-.013],.055,.001,.036);
  b.faces("#782726",[[-.049,.007,.005],[-.019,.007,.021],[.011,.007,.005]]);
  b.box(paper,[-.019,.007,-.019],.017,.001,.021);
  return b;
}

export function gardenMail(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>){
  const doorShape=hatch().finish(),flagShape=signal().finish(),cardShape=postcard().finish();
  const boxes=homesteads.map(house=>{
    const frame=new T.Group(),side=house.side;
    frame.position.set(house.x,house.level,house.z);
    frame.scale.z=side;
    root.add(frame);
    const moving=(name:string,shape:T.BufferGeometry,u:number,height:number,v:number)=>{
      const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.61}));
      mesh.name="Farmhouse / "+name;
      mesh.position.set(u,height,v);
      mesh.receiveShadow=true;
      frame.add(mesh);
      farmFinishes(mesh,light,mesh.matrix);
      return mesh;
    };
    const door=moving("mailbox door",doorShape,x,y,z-d);
    // Right side as seen from the road, also on the mirrored properties.
    const flag=moving("pickup flag",flagShape,x-side*.23,y+.108,z+pivot);
    const card=moving("valley postcard",cardShape,x,y+.014,z-.168);
    card.visible=false;
    flag.rotation.x=Math.PI/2;
    const u=house.x+x,v=house.z+side*z;
    const box={house,frame,u,v,flag,door,card,posted:false,open:false,angle:0,slide:0,raised:0};
    solids.add(u,v,.45,2*d,house.level+y+h+r);
    // Reserve the door's sweep only while it is actually in use.
    solids.add(u,v-side*(d+.198),.385,.396,house.level+y+h+r,-Infinity,()=>box.open || box.angle>0);
    return box;
  });
  let last=0;
  return (cx:number,cz:number,seconds:number,p?:Pose):Encounter|undefined=>{
    const step=Math.min(.12,Math.max(0,seconds-last));
    last=seconds;
    for(const b of boxes){
      const {u,v,house,frame}=b;
      frame.visible=(cx-house.x)**2+(cz-house.z)**2<560**2;
      if(!frame.visible && !b.angle && !b.open)continue;
      const across=p ? Math.abs(p.x-u):Infinity;
      const depth=p ? (v-p.z)*house.side:Infinity;
      const near=p && Math.abs(p.height-house.level)<.28 && across<1.04 && depth>.5 && depth<2;
      if(!near)b.open=false;
      // Draw the card back before swinging the tray up. Move the
      // pickup signal only after a card is left or taken back.
      b.slide=T.MathUtils.clamp(b.slide+(b.open && b.posted && b.angle===1 ? 1:-1)*step*2.1,0,1);
      b.angle=T.MathUtils.clamp(b.angle+(b.open ? 1:b.slide>0 ? 0:-1)*step*2.2,0,1);
      b.raised=T.MathUtils.clamp(b.raised+(b.posted ? 1:-1)*step*2.3,0,1);
      b.card.visible=b.posted && b.angle>0;
      b.card.position.z=z-.168-.376*T.MathUtils.smoothstep(b.slide,0,1);
      b.door.rotation.x=-Math.PI/2*T.MathUtils.smoothstep(b.angle,0,1);
      b.flag.rotation.x=Math.PI/2*(1-T.MathUtils.smoothstep(b.raised,0,1));
      if(!near)continue;
      const moving=b.angle!==(b.open ? 1:0) || b.slide!==(b.posted && b.open ? 1:0);
      const action=moving ? "":!b.open ? "Open mailbox":b.posted ? "Take postcard":"Leave postcard";
      // Keep the same target during the swing. The walking camera only
      // glances down if the visitor stops facing it, and yields to a drag.
      return {x:u,z:v-house.side*(d+.08),pickHeight:house.level+y+.053,
        name:house===homesteads[0] ? "Orchard Farm":"South Inlet",
        line:b.posted ? "Postcard for pickup":"Farmhouse mailbox",action,reply:"",
        use:()=>{
          if(moving)return "";
          if(!b.open){
            if(depth<1.02 && across<.5)return "Step back to open the door.";
            b.open=true;
            return b.posted ? "Your postcard is still here.":"A postcard of the valley is ready to mail.";
          }
          b.posted=!b.posted;
          b.slide=b.posted ? 1:0;
          b.open=false;
          return b.posted ? "Flag up for pickup.":"Postcard taken back.";
        }};
    }
  };
}
