import type {PerspectiveCamera} from "three";
import {hall,visitFloor,type Passenger} from "./arrivals";

// Both airliners use the same eye height and moving vehicle cameras.
// Keep positions relative to the parked aircraft for rendering precision.
export function passengerView(camera:PerspectiveCamera,s:{x:number;z:number},p:Passenger){
  const walking=p.phase==="walking";
  const fov=walking ? (camera.aspect<1 ? 78:67):camera.aspect<1 ? 66:46;
  if(camera.fov!==fov || camera.near!==.033){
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
}
