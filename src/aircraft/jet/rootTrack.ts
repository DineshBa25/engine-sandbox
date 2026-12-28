import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,ellipse,finish,flush,navy,paint,shadow,silver,steel,type V} from "./shape";
import {screwLead} from "./highLift";
import type {screwDrive} from "./flapTracks";

type Builder=ReturnType<typeof model>;
type Drive=ReturnType<typeof screwDrive>;
type Profile=(z:number,u:number,surface:number)=>V;

// Inboard of the flap end rib, behind the main leg channel. A fourth
// full-size canoe here would cross the wheel well. Run the screw inside
// the body fairing and swing a drag link to the trunnion on the flap.
// Dimensions are fitted to this model, not Boeing rigging data.
const start=1.977,railY=1.865,railZ=2.214,rest=2.076;
const pinX=2.56,pinY=2.112,linkZ=2.266;
const length=Math.hypot(pinX-rest,pinY-railY);
const bronze="#b88442",cast="#536778";

function sleeve(radius:number,width:number){
  const x=width/2;
  return axis([[-x,.018],[-x,radius],[x,radius],[x,.018],[-x,.018]],16);
}

function rootCase(b:Builder,side:number){
  // Gearbox feed through the wing-body blend. The bearing face and
  // reduction casing stay on the aft bulkhead as the nut runs aft.
  const z=side*railZ;
  const drum=(x:number,r:number,w:number,c:string,d=0,n=16)=>
    b.addOwned(new T.CylinderGeometry(r,r,w,n).rotateX(Math.PI/2),c,[x,railY,z+d*side]);
  const hub=1.923;
  drum(hub,.049,.131,cast,-.032);
  drum(hub,.054,.011,steel,.019);
  drum(hub,.045,.011,shadow,.034);
  drum(hub,.031,.012,silver,.041);
  drum(hub,.016,.014,bronze,.048,6);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    b.addOwned(new T.CylinderGeometry(.005,.005,.008,6).rotateX(Math.PI/2),
      silver,[hub+.038*Math.sin(a),railY+.038*Math.cos(a),z+side*.04]);
  }
  for(const x of [1.989,2.517]){
    // Open races allow the thread to pass through both supports.
    b.addOwned(sleeve(.033,.038),cast,[x,railY,z]);
    for(const d of [-1,1])b.box(steel,[x,railY+d*.04,z],.025,.03,.059);
    b.box(cast,[x,railY+.083,z],.043,.075,.047);
    b.addOwned(new T.CylinderGeometry(.011,.011,.009,6).rotateX(Math.PI/2),
      silver,[x,railY+.072,z+side*.025]);
  }
  for(const sign of [-1,1]){
    const y=railY+sign*.046;
    b.box(cast,[2.255,y,z],.552,.016,.055);
    b.box(silver,[2.255,y-sign*.009,z],.506,.004,.036);
  }
  // Sill and spine of the fixed fairing, recessed behind the link.
  const apron:V[][]=[[1.87,.06],[1.93,1],[2.48,1],[2.76,.64],[3.09,.035]].map(([x,t])=>
    [[x,1.824,2.09],[x,1.86-.089*t,2.15],[x,1.862-.083*t,2.15+.065*t],
      [x,1.863-.059*t,2.15+.09*t]].map(([u,v,w]):V=>[u,v,w*side]));
  b.addOwned(loft(apron),navy,[0,0,0]);
  const spine:V[][]=[[1.87,2.166],[1.94,2.238],[2.52,2.24],[2.75,2.22],[3.14,2.13]].map(([x,w])=>
    [[x,2.173,2.061*side],[x,2.139,w*side],[x,1.964,w*side],[x,1.947,2.117*side]]);
  b.addOwned(loft(spine),navy,[0,0,0]);
}

// The access panel has a continuous slot for the carriage pin. It can
// be removed without hiding the guided shoe or the front and rear stops.
function accessPanel(b:Builder,side:number){
  for(const sign of [-1,1]){
    const rows=[1.995,2.538].map((x):V[]=>[
      [x,railY+sign*.022,2.245*side],[x,railY+sign*.056,2.245*side],
      [x,railY+sign*.068,2.238*side],[x,railY+sign*.07,2.14*side]]);
    b.addOwned(loft(rows),navy,[0,0,0]);
    b.box(steel,[2.266,railY+sign*.024,2.246*side],.543,.004,.002);
    for(const x of [2.012,2.17,2.35,2.521]){
      b.addOwned(new T.CylinderGeometry(.004,.004,.003,6).rotateX(Math.PI/2),
        steel,[x,railY+sign*.047,2.246*side]);
    }
  }
}

export function rootFairing(leaf:Builder,side:number){
  const z=2.407*side;
  leaf.addOwned(ellipse([[2.419,0,0,0],[2.47,.004,.057,.065],
    [2.57,.003,.074,.092],[2.75,-.006,.074,.092],[3.22,-.039,.049,.067],
    [3.395,-.058,.038,.048]],16),paint,[0,pinY,z]);
  leaf.addOwned(ellipse([[3.395,-.058,.038,.048],[3.406,-.059,.037,.046]],16),cast,[0,pinY,z]);
  leaf.addOwned(ellipse([[3.406,-.059,.037,.046],[3.493,-.068,.022,.034],
    [3.54,-.072,0,0]],16),silver,[0,pinY,z]);
}

// Carry the trunnion in a pair of ribs under the main leaf. The top
// edges follow the local wing section rather than a horizontal box.
function rootLug(leaf:Builder,side:number,skin:(z:number,u:number)=>V){
  const end=2.467;
  for(const z of [2.351,2.445]){
    const web=[z-.009,z+.009].map(r=>{
      const a=skin(r,.863),b=skin(r,.895);
      a[1]-=.002;b[1]-=.002;
      const p:V=[pinX+.021,pinY,r*side],q:V=[pinX-.024,pinY,r*side];
      leaf.faces(steel,[a,b,p,p,q,a]);
      return [a,b,p,q,a];
    });
    leaf.addOwned(loft(web),silver,[0,0,0]);
    leaf.addOwned(new T.CylinderGeometry(.035,.035,.024,16).rotateX(Math.PI/2),cast,[pinX,pinY,z*side]);
  }
  // The link and bronze washer close the ends of the axle. The bolt
  // seats on the outer face of the washer, clear of the rotating link.
  leaf.addOwned(new T.CylinderGeometry(.023,.023,end-2.279,16,1,true).rotateX(Math.PI/2),
    steel,[pinX,pinY,side*(end+2.279)/2]);
  leaf.addOwned(new T.CylinderGeometry(.027,.027,.005,16).rotateX(Math.PI/2),
    bronze,[pinX,pinY,side*(end+.0025)]);
  leaf.addOwned(flush(new T.CylinderGeometry(.017,.017,.008,6)).rotateX(side*Math.PI/2),
    silver,[pinX,pinY,side*(end+.009)]);
}

function dragLink(side:number){
  const b=model();
  // Forged I-section arm. The front eye sits outside the fixed rail,
  // so the rear clevis can fall below it without cutting the channel.
  b.box(cast,[length/2,0,0],length,.047,.009);
  for(const sign of [-1,1]){
    b.box(steel,[length/2,.024*sign,0],length,.009,.024);
  }
  // Witness paint makes the link's rotation legible.
  for(const x of [.068,length-.068]){
    b.box("#e5b864",[x,0,.005*side],.011,.039,.002);
  }
  for(const x of [0,length]){
    for(const [radius,depth,colour] of [[.04,.026,steel],[.028,.032,shadow],[.02,.036,bronze]] as const){
      b.addOwned(new T.CylinderGeometry(radius,radius,depth,16).rotateX(Math.PI/2),colour,[x,0,0]);
    }
    b.addOwned(flush(new T.CylinderGeometry(.014,.014,.004,6)).rotateX(side*Math.PI/2),silver,[x,0,.02*side]);
  }
  return b.finish();
}

// Build the exposed ends only when the panel first comes off. Both
// leaves have a spar across the root fittings and punched chord ribs.
function cutaway(parent:T.Group,profile:Profile,material:T.Material,aft:boolean){
  const b=model(),primer="#9ba889",flange="#818e78";
  const front=aft ? .927:.858,back=aft ? .985:.896;
  const samples=Array.from({length:9},(_,i)=>front+(back-front)*i/8);
  for(const z of [2.338,2.719]){
    const rib=new T.Shape();
    for(const d of [-1,1]){
      const edge=(d<0 ? samples:samples.slice().reverse()).map(u=>profile(z,u,d));
      for(const [i,[x,y]] of edge.entries()){
        if(!i && d<0)rib.moveTo(x,y);
        else rib.lineTo(x,y);
        if(i)b.span(flange,edge[i-1],edge[i],.012);
      }
    }
    rib.closePath();
    for(const u of (aft ? [.938,.962]:[.877])){
      const [x,y,span]=profile(z,u,0),r=(y-profile(z,u,-1)[1])*.57;
      const path=new T.Path();
      path.absarc(x,y,r,0,Math.PI*2,true);
      rib.holes.push(path);
      b.addOwned(new T.TorusGeometry(r+.004,.003,4,16),flange,[x,y,span+Math.sign(span)*.005]);
    }
    b.addOwned(new T.ExtrudeGeometry(rib,{depth:.009,bevelEnabled:false,curveSegments:8}),
      primer,[0,0,profile(z,front,0)[2]-.0045]);
  }
  for(const u of [front,back]){
    const spar=[2.31,2.82].map(z=>[profile(z,u,-1),profile(z,u,1)]);
    b.addOwned(loft(spar),flange,[0,0,0]);
    for(const i of [0,1])b.span(steel,spar[0][i],spar[1][i],.012);
  }
  // A curved mounting plate connects the pin lugs to the slider cheeks.
  const rows=[2.308,2.82].map(z=>samples.slice(0,aft ? 5:9).map(u=>profile(z,u,-1)));
  b.addOwned(loft(rows),steel,[0,0,0]);
  const rib=finish(parent,b.finish(),material,"Flap root structure");
  rib.castShadow=false;
  return rib;
}

export function rootTrack(parent:T.Group,fixed:Builder,leaf:Builder,flap:T.Group,side:number,
  drive:Drive,material:T.Material,profile:Profile,aft:T.Group){
  rootCase(fixed,side);
  rootLug(leaf,side,(z,u)=>profile(z,u,-1));
  const panel=model();
  accessPanel(panel,side);
  const lid=finish(parent,panel.finish(),material,"Root access panel");
  const screw=finish(parent,drive.geometry,drive.material,"Root screw");
  screw.position.set(start,railY,side*railZ);
  const shoe=model();
  for(const sign of [-1,1]){
    shoe.box(steel,[0,sign*.029,0],.071,.009,.049);
    shoe.addOwned(sleeve(.027,.011),cast,[sign*.025,0,0]);
  }
  shoe.addOwned(sleeve(.03,.042),bronze,[0,0,0]);
  shoe.addOwned(new T.CylinderGeometry(.017,.017,.034,12).rotateX(Math.PI/2),silver,[0,0,side*.039]);
  const nut=finish(parent,shoe.finish(),material,"Root carriage");
  // The cowl already casts this shadow. Keep the exposed link in the
  // shadow pass but skip the thread and nut inside the guide.
  nut.castShadow=screw.castShadow=false;
  const arm=finish(parent,dragLink(side),material,"Root drag link");
  const pin=new T.Vector3();
  let ribs:T.Mesh[]|undefined;
  return {
    expose(open:boolean){
      lid.visible=!open;
      if(open)ribs??=[cutaway(flap,profile,material,false),cutaway(aft,profile,material,true)];
      if(ribs)for(const rib of ribs)rib.visible=open;
    },
    update(){
      // Solve the forward intersection of the pin's circle with the
      // screw axis. The arm and screw retain their actual lengths.
      pin.set(pinX,pinY,side*linkZ).applyMatrix4(flap.matrix);
      const dy=pin.y-railY,dx=Math.sqrt(length*length-dy*dy);
      const x=pin.x-dx;
      nut.position.set(x,railY,side*railZ);
      arm.position.set(x,railY,pin.z);
      arm.rotation.z=Math.atan2(dy,dx);
      screw.rotation.x=-2*Math.PI*(x-rest)/screwLead;
    }
  };
}
