import {wheelView,wheelEyeX,wheelEyeY} from "./wheelView";
import type {Pilot} from "./ranges";
import type {WheelDetail} from "./controlWheel";
import {cabinFrame} from "./cabinFrame";
import {readingView} from "./readingLights";
import {passengerEye,screenAngles} from "./seatback";
import {trackBay,wingSide,type Track} from "./flapStations";
import {fowlerTravel} from "./highLift";
import {hall,visitFloor,type Passenger} from "./arrivals";
import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {pilotLook,type Glance} from "../pilotLook";
import {fanX,fanY,fanZ,nose,pilotEye,windowX,type V} from "./shape";
import type {Jet} from "./flight";
import type {Listener,Perspective} from "./sound";
import {clamp} from "./engines";
import {tugInbound} from "./pushback";
import {supportCentre} from "./wing";

export type View="Exterior"|"Pilot"|"Cabin"|"Engine"|"Flaps"|"Chase"|"Flyby"|"Nose";
export const flapViews=["Wing","Track","Drive","Nut","Root","Gear","Slats","Krueger","Dial"] as const;
export type FlapView=typeof flapViews[number];
export const gearCamera=(view:FlapView)=>view==="Root" || view==="Gear";
export const seats=["10A","10F","24A","24F","Aisle"] as const;
export type Seat=typeof seats[number]|"Galley";
export const atWindow=(seat:Seat)=>seat!=="Aisle" && seat!=="Galley";

export function views(camera:T.PerspectiveCamera,canvas:HTMLCanvasElement,invalidate:()=>void,
  select:(x:number,y:number,held?:boolean)=>boolean){
  const orbit=new OrbitControls(camera,canvas);
  orbit.addEventListener("change",invalidate);
  orbit.zoomToCursor=true;
  const up=new T.Vector3(0,1,0),direction=new T.Vector3();
  const low=new T.Vector3(),high=new T.Vector3();
  let view:View="Exterior",seat:Seat="10F",last=0,hangar=true,mounted=false;
  let cabinFocus:"rear"|"seatback"|"reading"|undefined;
  let range=1,gear=false,track=false,drive=false,nut=false,trackDrop=0,driveOffset=0;
  // Keep the tail cap clear of the camera bar as the flap drops. Shift
  // the eye and pivot together to preserve any manual orbit and zoom.
  const drop=(s:Jet)=>(track ? .585:.053)*Math.sin(s.flapAngle*Math.PI/98);
  const shift=(s:Jet)=>drive ? .36*fowlerTravel(s.flapAngle):0;
  const position:V=[0,0,0];
  let wheelSeat:Pilot|undefined,wheelDetail:WheelDetail|undefined;
  const look=pilotLook(camera,canvas,invalidate,{position,select,hold:(x,y)=>select(x,y,true),angles:(g:Glance):V=>{
    wheelSeat=g==="yoke" ? 0:g==="yokeRight" ? 1:undefined;
    if(wheelSeat===undefined)wheelDetail=undefined;
    if(view==="Pilot"){
      if(wheelSeat!==undefined){
        const {eye,angles}=wheelView(wheelSeat,wheelDetail,camera.aspect,Math.max(160,canvas.clientHeight),hangar,canvas.clientWidth<460);
        position.splice(0,3,...eye);
        return angles;
      }
      // Read each screen from its own seat. Stay in that seat
      // while panning until the pilot requests another preset.
      position[2]=g==="ndRight" || g==="pfdRight" ? -pilotEye[2]:pilotEye[2];
      if(g==="standby"){
        // Centre the installed 83 mm instrument from the captain's eye.
        const h=Math.max(160,canvas.clientHeight);
        const top=hangar ? 0:canvas.clientWidth<460 ? 90:52;
        const bottom=hangar ? 0:108;
        const half=Math.max(.047/camera.aspect,.043*h/Math.max(90,h-top-bottom));
        return [-.417,-.56-Math.atan(half*(bottom-top)/h),2*Math.atan(half)*180/Math.PI];
      }
      if(g==="dial"){
        // The dial and the three gear lights subtend 0.145 radians at
        // the pilot's eye. Fit them between the speed tape and thrust.
        const h=Math.max(300,canvas.clientHeight),short=clamp((520-h)/200);
        const top=canvas.clientWidth<460 ? 90:54,bottom=108;
        const half=Math.max(.058/camera.aspect,hangar ? .078+.028*short:.073*h/(h-top-bottom));
        const pitch=hangar ? -.483-.015*short:-.498-Math.atan(half*(bottom-top)/h);
        return [-.72,pitch,2*Math.atan(half)*180/Math.PI];
      }
      if(g==="levers"){
        // Look down from the captain’s eye. Keep the flap gate below
        // the airspeed tape, even with the speed brake caution showing.
        const fov=2*Math.atan(.318/camera.aspect)*180/Math.PI;
        const short=clamp((520-canvas.clientHeight)/200);
        return [-1.24,-1.061,clamp(fov,38+6*short,76)];
      }
      if(g==="nd" || g==="ndRight" || g==="pfd" || g==="pfdRight"){
        // Frame the installed glass between the upper tape and yoke, even
        // before manual controls appear. Narrow phones wrap flaps to row two.
        const primary=g==="pfd" || g==="pfdRight";
        const h=Math.max(170,canvas.clientHeight);
        const top=hangar ? 4:canvas.clientWidth<460 ? 90:52,bottom=hangar ? 56:108;
        const fit=h/Math.max(72,h-top-bottom);
        const half=primary ? Math.max(.154,.14/camera.aspect,.118*fit):Math.max(.141,.133/camera.aspect,.126*fit);
        const pitch=(primary ? -.65:-.64)-Math.atan(half*(bottom-top)/h);
        const yaw=primary ? .113:-.225;
        return [g==="ndRight" || g==="pfdRight" ? -yaw:yaw,pitch,2*Math.atan(half)*180/Math.PI];
      }
      if(g==="panel"){
        if(camera.aspect>=1)return [-.236,-.671,55];
        // Keep both captain's displays inside the portrait frame.
        const fov=2*Math.atan(.367/camera.aspect)*180/Math.PI;
        return [-.06,-.633,clamp(fov,52,80)];
      }
      if(g==="left" || g==="right")return [g==="left" ? 1.37:-1.37,-.104,82];
      return [0,-.108,camera.aspect<1 ? 69:64];
    }
    cabinFocus=g==="reading" || g==="rear" || g==="seatback" ? g:undefined;
    if(seat==="Galley"){
      // Stand between the washrooms and look aft. Allow space for the
      // two rows of view buttons below the galley on a short display.
      cabinFocus="rear";
      const h=Math.max(180,canvas.clientHeight),margin=hangar ? (h<540 ? 103:147):65;
      const x=12.67-.185*clamp((413-h)/134);
      position.splice(0,3,x,4.46,0);
      const top=Math.atan(.647/(14.466-x)),bottom=-Math.atan(1.446/(13.79-x));
      const {pitch,fov}=cabinFrame(h,hangar ? 5:50.5,margin,top,bottom,Math.max(.54,.546/camera.aspect));
      return [Math.PI,pitch,fov];
    }
    if(seat==="Aisle")return [g==="rear" ? 0:Math.PI,-.12,84];
    const side=seat.endsWith("A") ? 1:-1;
    if(g==="reading"){
      const {eye,angles}=readingView(seat,camera.aspect,Math.max(160,canvas.clientHeight),hangar,canvas.clientWidth<460);
      position.splice(0,3,...eye);
      return angles;
    }
    if(g==="rear" || g==="seatback"){
      position.splice(0,3,...passengerEye(seat));
      if(g==="seatback")return screenAngles(camera.aspect,Math.max(160,canvas.clientHeight),hangar,canvas.clientWidth<460);
      // Include the reading pool on the folded tray below the LCD.
      const h=Math.max(160,canvas.clientHeight);
      const above=hangar ? 7:96;
      const below=hangar ? (h<540 ? 108:152):83;
      const {pitch,fov}=cabinFrame(h,above,below,.238,-.942,.77);
      // Limit the turn towards the aisle while the flap and trim
      // controls are visible at either side of the top of the screen.
      const limit=hangar ? .56:.56-.25*clamp((760-canvas.clientWidth)/192);
      const half=Math.atan(camera.aspect*Math.tan(fov*Math.PI/360));
      return [-Math.min(limit,Math.max(.015,half-.41))*side,pitch,fov];
    }
    // Re-centering from the screen restores the original window eye.
    const x=windowX(parseInt(seat)-1)+(seat.startsWith("24") ? .104:-.045);
    position.splice(0,3,x,4.122,side*1.675);
    // Aim along the flap span from row 24 and over the engine from 10.
    // Keep the winglet inside the frame when rotating a narrow display.
    const aft=seat.startsWith("24");
    const portrait=clamp((1.52-camera.aspect)/.98);
    const fov=aft ? 58+12*portrait:62+11*portrait;
    const half=Math.atan(camera.aspect*Math.tan(fov*Math.PI/360));
    const yaw=aft ? Math.max(.98,1.495-.764*half):Math.max(1.915,2.14-.752*half);
    // Keep the lifted tip below the tape in level flight. The eye stays
    // fixed in the seat as the wing loads and unloads.
    const short=clamp((490-canvas.clientHeight)/170);
    // On short landscape displays keep the winglet between the
    // central tape and the outer flap buttons.
    const inward=short*clamp((785-canvas.clientWidth)/395);
    const bearing=aft ? yaw+.395*inward:yaw;
    return [bearing*side,aft ? -.157+.036*portrait+.09*short:-.197+.04*short+.022*portrait,fov];
  }});
  function inspectWheel(seat:Pilot,detail?:WheelDetail){
    wheelDetail=detail;
    look.glance(seat ? "yokeRight":"yoke");
  }
  function glance(g:Glance){
    if(g==="yoke" || g==="yokeRight")return inspectWheel(g==="yokeRight" ? 1:0);
    look.glance(g);
  }
  function fit(){
    const aspect=camera.aspect;
    if(view==="Flyby")return;
    if(!orbit.enabled){look.resize();return;}
    const cut=view==="Engine" || view==="Flaps";
    const narrow=Math.min(1,aspect/1.59);
    // Keep the tires and wing hinge between the action buttons and the
    // camera bar. A portrait screen can use more of its vertical room.
    const height=Math.max(180,canvas.clientHeight);
    const trackAspect=canvas.clientWidth>=1024 ? 2.46:2.15;
    const zoom=nut ? Math.min(1,aspect/1.22,(height-104)/(.72*height)):
      track ? Math.min(1,aspect/trackAspect,(height-102)/(.73*height)):
      drive ? Math.min(1,aspect/2.06,(height-99)/(.66*height)):
      gear ? Math.min(aspect/1.19,1,(height-96)/(.82*height)):
      hangar && !cut ? Math.max(.64,narrow):narrow;
    const fov=cut ? 37:view==="Chase" ? 46:40;
    camera.fov=2*Math.atan(Math.tan(fov*Math.PI/360)/zoom)*180/Math.PI;
    // Scale the orbit in portrait rather than taking a fish-eye view.
    const next=gear ? 1:Math.max(1,zoom/narrow);
    if(hangar && !cut)orbit.maxDistance=42*next;
    const scale=Math.max(1.12,1.2/aspect);
    low.set(-36*scale,0,-36*scale);
    high.set(36*scale,18*scale,36*scale);
    camera.position.sub(orbit.target).multiplyScalar(next/range).add(orbit.target);
    range=next;
    camera.updateProjectionMatrix();
  }
  const eye:Listener={x:0,height:0,z:0,heading:0};
  let sound:Perspective="outside";
  function set(s:Jet,v:View,chair:Seat,attach:boolean,detail:FlapView="Wing",station:Track=3){
    track=v==="Flaps" && detail==="Track";
    nut=v==="Flaps" && detail==="Nut";
    drive=v==="Flaps" && detail==="Drive";
    gear=v==="Flaps" && detail==="Gear";
    view=v;seat=chair;mounted=attach;
    hangar=s.start==="hangar";last=s.heading;range=1;
    const pilot=v==="Pilot",passenger=v==="Cabin",cut=v==="Engine";
    const front=v==="Nose";
    orbit.enabled=!pilot && !passenger && !front && v!=="Flyby";
    camera.near=nut ? .002:pilot || passenger || cut || v==="Flaps" ? .018:hangar ? .057:.21;
    sound=pilot ? "pilot":passenger ? chair==="Galley" || chair.startsWith("24") ? "aft":"front":
      cut && !attach ? "workshop":v==="Flyby" ? "ground":"outside";
    wheelSeat=wheelDetail=undefined;
    if(pilot)position.splice(0,3,...pilotEye);
    if(passenger && chair==="Aisle")position.splice(0,3,-8,4.247,0);
    look.enable(pilot || passenger || front,front ? [nose-.08,3.06,0] : undefined,pilot && !hangar);
    if(orbit.enabled){
      orbit.minDistance=nut ? .068:v==="Flaps" ? .21:cut ? .315:1;
      orbit.maxDistance=nut ? .76:cut || v==="Flaps" ? 14:hangar ? 42:350;
      orbit.maxPolarAngle=Math.PI;
      orbit.target.set(cut ? 1.7:0,cut ? 0:4.26,0);
      if(cut && mounted)orbit.target.add(new T.Vector3(fanX,fanY,fanZ));
      if(v==="Flaps"){
        const side=wingSide(station);
        const {x,y,z}=supportCentre(track || drive ? trackBay(station):0,1);
        if(detail==="Wing"){
          orbit.target.set(x+.55,y+.23,z+1.33);
          camera.position.set(5.2,3.67,1.8);
        }else if(detail==="Nut"){
          orbit.target.set(-.014,3.995,0);
          camera.position.set(.014,-.043,.165);
        }else if(detail==="Gear"){
          // Sight between the tire and the aft cutout, below the flap.
          orbit.target.set(1.458,1.105,2.334);
          camera.position.set(-3.78,-.91,-2.039);
        }else if(detail==="Root"){
          orbit.target.set(2.312,1.817,2.25);
          camera.position.set(.078,-.48,1.61);
        }else if(detail==="Krueger"){
          orbit.target.set(-3.46,2.11,3.15);
          camera.position.set(1.47,-1.81,.61);
        }else if(detail==="Slats"){
          // Look along the first slat outboard of the port engine.
          orbit.target.set(-1.25,2.77,7.8);
          camera.position.set(-.41,1.82,1.61);
        }else{
          trackDrop=drop(s);
          driveOffset=shift(s);
          orbit.target.set(x+(track ? .347:.157)+driveOffset,y-.012-trackDrop,z);
          if(track)camera.position.set(-.4,-.952,2.782);
          else camera.position.set(.089,-.874,.346);
        }
        // The isolated section is cut on the same face on either bench.
        if(!nut){
          orbit.target.z*=side;
          camera.position.z*=side;
        }
      }else if(cut)camera.position.set(-.13,.15,4.61);
      else if(v==="Chase")camera.position.set(43,9,-3);
      else if(s.tug && tugInbound(s.tug)){
        // Watch the approach from the equipment bay side. The fuselage
        // hides the first part of the maneuver from the cold-start angle.
        orbit.target.set(-9,3,0).applyAxisAngle(up,-last);
        camera.position.set(-14,8,s.tug.b2 ? 34:-34);
      }else if(s.tug && s.tug.phase!=="clear"){
        orbit.target.set(-4.2,4.25,0).applyAxisAngle(up,-last);
        camera.position.set(-12,7.25,s.tug.b2 ? -40:40);
      }else camera.position.set(-26,3.5,29);
      camera.position.applyAxisAngle(up,-last).add(orbit.target);
      orbit.update();
    }
    fit();
  }
  function update(s:Jet,plane:T.Group,p?:Passenger,inspection?:T.Group){
    const cut=view==="Engine";
    if(p){
      const walking=p.phase==="walking";
      const fov=walking ? (camera.aspect<1 ? 78:67):camera.aspect<1 ? 66:46;
      if(camera.fov!==fov){
        camera.fov=fov;
        camera.near=.033;
        camera.updateProjectionMatrix();
      }
      if(p.sailing){
        const {pose,deck,home,look,tilt}=p.sailing;
        const heading=(home ? Math.PI:0)-pose.angle;
        const yaw=heading+look+(deck ? 0:home ? .59:-.59);
        const distance=deck ? -21.9:camera.aspect<1 ? 92:66;
        const dx=distance*Math.cos(deck ? heading:yaw),dz=distance*Math.sin(deck ? heading:yaw);
        camera.position.set(hall.x+pose.x-s.x-dx,deck ? 10.17:27.2,hall.z+pose.z-s.z-dz);
        camera.rotation.set((deck ? -.078:-.254)+tilt,-Math.PI/2-yaw,0,"YXZ");
      }else if(p.ride){
        const {pose,inside,look,tilt}=p.ride;
        const {x,z,heading,pitch,y}=pose;
        const yaw=heading+look;
        const distance=inside ? -.12:6.9;
        const side=inside ? .36:0;
        const dx=distance*Math.cos(inside ? heading:yaw)+side*Math.sin(heading);
        const dz=distance*Math.sin(inside ? heading:yaw)-side*Math.cos(heading);
        camera.position.set(hall.x+x-s.x-dx,y+(inside ? 1.146:3.26)-distance*Math.sin(pitch),hall.z+z-s.z-dz);
        camera.rotation.set(pitch+(inside ? -.089:-.246)+tilt,-Math.PI/2-yaw,0,"YXZ");
      }else if(walking){
        const bounce=p.pace*Math.sin(p.steps*8.53);
        camera.position.set(p.origin.x+p.x-s.x,visitFloor(p)+1.63+bounce*.023,p.origin.z+p.z-s.z);
        camera.rotation.set(p.pitch,-Math.PI/2-p.yaw,0,"YXZ");
      }else if(p.alder){
        const {door}=p;
        const x=door.x-s.x,z=door.z-s.z;
        camera.position.set(x-9.4,5.23,z-(camera.aspect<1 ? 14:10));
        camera.lookAt(x-3.8,2.16,z);
      }else{
        // Stand off the left wing with a view of the bridge coupling.
        camera.position.set(-8,12,-29);
        camera.lookAt(14.8,3.75,-6.2);
      }
    }else if(orbit.enabled){
      if(track || drive){
        const next=drop(s),offset=shift(s);
        camera.position.x+=offset-driveOffset;
        orbit.target.x+=offset-driveOffset;
        driveOffset=offset;
        camera.position.y+=trackDrop-next;
        orbit.target.y+=trackDrop-next;
        trackDrop=next;
      }
      if(!hangar){
        camera.position.applyAxisAngle(up,last-s.heading);
        orbit.target.applyAxisAngle(up,last-s.heading);
        last=s.heading;
      }
      orbit.update();
      if(!cut || mounted){
        camera.position.y=Math.max(.18-s.height,camera.position.y);
        if(hangar)camera.position.clamp(low,high);
        camera.lookAt(orbit.target);
      }
    }else if(view==="Flyby"){
      camera.position.set(-655-s.x,2.15-s.height,59-s.z);
      camera.near=Math.max(.21,camera.position.length()*.038);
      camera.lookAt(0,3.46,0);
      camera.fov=clamp(2650/(camera.position.length()*Math.min(1,camera.aspect)),5,82);
      camera.updateProjectionMatrix();
    }else{
      plane.updateWorldMatrix(true,false);
      if(view==="Pilot" && wheelSeat===undefined){
        // Lean towards the windscreen to see the edge of a tight taxi
        // turn. Settle back into the flying position by 40 kt. Preserve
        // the PFD, panel and side-window sight lines throughout.
        const lean=hangar || s.height>0 ? 0:look.forwardWeight()*(1-T.MathUtils.smoothstep(s.speed,7,20));
        position[0]=pilotEye[0]-.16*lean;
        position[1]=pilotEye[1]+.092*lean;
      }
      if(wheelSeat!==undefined && !inspection){
        // Allow a little room as the column comes aft. Keep the wheel
        // in view at full back pressure combined with full roll.
        const pull=Math.max(0,s.elevator);
        position[0]=wheelEyeX+.085*pull;
        position[1]=wheelEyeY-.032*pull;
      }
      inspection?.updateWorldMatrix(true,false);
      look.update(inspection?.matrixWorld??plane.matrixWorld);
      if(view==="Nose")camera.position.y=Math.max(camera.position.y,.3-s.height);
    }
    camera.getWorldDirection(direction);
    eye.x=s.x+camera.position.x;
    eye.z=s.z+camera.position.z;
    eye.height=s.height+camera.position.y;
    eye.heading=Math.atan2(-direction.z,-direction.x);
  }
  return {set,update,fit,eye,cabinFocus:()=>cabinFocus,glance,inspectWheel,wheelSeat:()=>wheelSeat,wheelDetail:()=>wheelDetail,preset:look.preset,toggleDial:look.toggleDial,forwardView:()=>wheelSeat===undefined && look.forwardView(),get sound(){return sound;},
    dispose(){orbit.removeEventListener("change",invalidate);orbit.dispose();look.dispose();}};
}
