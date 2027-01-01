import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {type Batch,surface} from "./bayPavement";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {cityView} from "../visibility";
import {farmFinishes} from "./farmFinishes";
import {yards} from "./farmGround";

// Parked orchard flatbed. Keep it in the same static batch as the nearby
// shed. The bed carries tied-down harvest boxes clear of the barn track.
export function farmTruck(b:Batch,x:number,y:number,z:number,ridge=false,close=true){
  // The two farms face opposite directions. Rotate both axes of the
  // second flatbed so the cab faces the road and the load clears the track.
  const facing=ridge ? -1:1;
  const red=ridge ? "#24655f":"#b54b2e",lip=ridge ? "#428580":"#d76b42";
  const steel="#bfb9a8",cream="#f6dcb1",iron="#343837",black="#202223",wood="#a87141";
  type P=[number,number,number];
  const at=(u:number,h:number,v:number):P=>[x+u*facing,y+h,z+v*facing];
  const box=(paint:string,u:number,h:number,v:number,w:number,t:number,d:number,r=0)=>{
    if(!close && Math.max(w*t,w*d,t*d)<.11)return;
    if(r && close)b.addOwned(new RoundedBoxGeometry(w,t,d,1,r),paint,at(u,h,v));
    else b.box(paint,at(u,h,v),w,t,d);
  };
  const round=(paint:string,u:number,h:number,v:number,r:number,length:number,side=true,n=12)=>{
    if(!close){
      if(r<.107)return;
      n=8;
    }
    const g=new T.CylinderGeometry(r,r,length,n);
    b.addOwned(side ? g.rotateZ(Math.PI/2):g.rotateX(Math.PI/2),paint,at(u,h,v));
  };
  box(iron,0,.634,-.039,1.514,.372,7.802);
  box(red,0,1.211,-2.373,2.22,.838,2.31,.149);
  box(red,0,1.273,-3.607,1.363,.735,1.036,.151);
  box(lip,0,1.61,-3.573,1.392,.145,1.005,.067);
  box(iron,0,1.164,-4.113,1.116,.625,.089,.043);
  for(let i=0;i<7;i++)box(steel,0,.925+i*.081,-4.171,1.024,.025,.029);
  box(steel,0,1.165,-4.187,.047,.548,.024);
  box(cream,0,1.269,-4.194,.279,.095,.035);
  box(steel,0,.714,-4.104,2.432,.203,.209,.056);
  box("#234944",0,.694,-4.221,.409,.191,.027);
  box("#395764",0,2.04,-2.348,2.104,.927,1.962,.137);
  box(red,0,2.056,-1.393,2.174,.956,.155,.071);
  box("#395764",0,2.103,-1.297,1.577,.439,.054,.025);
  box(cream,0,2.532,-2.346,2.295,.193,2.21,.094);
  box(iron,0,1.662,-3.34,2.013,.073,.068);
  box(red,0,2.069,-3.333,.058,.872,.072);
  for(const s of [-1,1]){
    box(red,.874*s,1.2,-3.589,.514,.571,.966,.134);
    box(lip,1.104*s,1.174,-2.82,.253,.28,1.65,.131);
    round(iron,.873*s,1.214,-4.044,.199,.135,false,16);
    round(steel,.873*s,1.214,-4.119,.171,.058,false,16);
    round("#ffebbd",.873*s,1.214,-4.161,.139,.047,false,16);
    box("#e58b26",.873*s,.928,-4.039,.201,.086,.098,.025);
    for(let i=0;i<6;i++)box(iron,.688*s,1.468,-3.923+.054*i,.033,.124,.027);
    for(const v of [-1.526,-3.232])box(red,1.016*s,2.041,v,.141,.944,.168,.052);
    box(red,1.048*s,2.057,-2.753,.063,.873,.053);
    box(cream,1.107*s,1.508,-2.392,.029,.098,2.067);
    box(steel,1.127*s,1.369,-1.802,.049,.045,.237);
    box(iron,1.026*s,.712,-1.531,.282,.118,.621);
    b.span(iron,at(s*1.072,1.624,-3.164),at(s*1.298,1.904,-3.088),.039);
    box(iron,1.288*s,2.008,-3.084,.179,.4,.142,.059);
    box(steel,1.288*s,2.008,-3.004,.135,.342,.021);
    b.span(iron,at(s*.569,1.677,-3.373),at(s*.276,1.947,-3.381),.024);
    b.span(iron,at(s*.068,1.937,-3.379),at(s*.703,1.953,-3.379),.032);
    round("#e9a537",s*.928,2.57,-3.339,.051,.171,false);
    box(iron,s*1.108,.608,-.203,.221,.53,1.211,.099);
    box(steel,s*1.213,.625,-.203,.032,.293,.768);
    box("#a23d22",s*.889,.846,3.923,.273,.146,.096);
    for(const v of [-2.808,1.631,2.836]){
      const h=.435;
      round(black,1.012*s,h,v,.522,.398,true,20);
      if(close)b.addOwned(new T.TorusGeometry(.404,.111,6,20).rotateY(Math.PI/2),"#292b2a",at(1.123*s,h,v));
      round(steel,1.221*s,h,v,.316,.061,true,18);
      round(iron,1.254*s,h,v,.249,.027,true,16);
      round("#b68f67",1.27*s,h,v,.14,.077);
      for(let i=0;i<6;i++)round(steel,1.27*s,h+.203*Math.sin(i*Math.PI/3),v+.203*Math.cos(i*Math.PI/3),.033,.049,true,6);
    }
    for(const v of [-2.14,3.46])box("#292b2a",1.016*s,.408,v,.399,.626,.048);
  }
  box("#71513a",0,1.081,1.358,2.417,.17,5.11);
  for(const s of [-1,1]){
    box(cream,s*1.197,1.102,1.353,.051,.12,5.118);
    for(let j=0;j<3;j++)box(wood,s*1.168,1.272+.196*j,1.353,.064,.155,5.098);
    for(let i=0;i<4;i++)box(iron,s*1.211,1.405,-1.136+1.66*i,.072,.699,.089);
    for(let j=0;j<3;j++){
      const d=-.291+j*1.617;
      box("#885739",.527*s,1.544,d,1.008,.757,1.413);
      if(close)for(let i=0;i<5;i++)box("#c18b54",.527*s,1.253+i*.154,d,1.049,.124,1.452);
      box("#304f43",.527*s,1.562,d,1.057,.822,.083);
      box(ridge ? "#bc9bbd":"#d7a45a",1.064*s,1.836,d-.371,.026,.131,.309);
    }
  }
  box(steel,0,.595,3.851,2.227,.127,.166);
}

// At the far end of the driveway the wheel bolts, timber slats and
// rounded edges are subpixel. Keep the load, cab and all six wheels.
// Use the close model if either the main camera or the mirror needs it.
export function vineyardTruck(root:T.Group,light:Lighting,view?:ReturnType<typeof cityView>){
  const {x,z,level}=yards[3];
  const centre=new T.Vector3(x-4.55,level+1.2,z);
  function build(close:boolean){
    const parts=model();
    farmTruck(parts,centre.x,level,z,true,close);
    const mesh=surface(root,parts);
    mesh.name="Alder Ridge / harvest truck"+(close ? "":" at distance");
    farmFinishes(mesh,light);
    return mesh;
  }
  const close=build(true);
  if(!view)return;
  const far=build(false);
  far.visible=false;
  close.geometry.computeBoundingBox();
  const box=close.geometry.boundingBox!;
  const near=(eye:T.Vector3)=>centre.distanceToSquared(eye)<83**2;
  return ()=>{
    const visible=view.intersects(box,light.hazeDepth);
    close.visible=visible && view.fromCamera(near);
    far.visible=visible && !close.visible;
  };
}
