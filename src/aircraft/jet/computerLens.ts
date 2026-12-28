import * as T from "three";
import type {Pilot} from "./ranges";

// Calibrate the normal camera, both hit tests and the raised keys to
// the same inclined surface on the forward control stand.
export const angle=.407,seatZ=.262,plate=.214;
const top=new T.Vector3(-15.759,3.407,0);
const cos=Math.cos(angle),sin=Math.sin(angle);
const normal=new T.Vector3(sin,cos,0),along=new T.Vector3(cos,-sin,0);
const basis=new T.Matrix4().makeBasis(new T.Vector3(0,0,-1),along.clone().negate(),normal);
const orientation=new T.Quaternion().setFromRotationMatrix(basis);
export function computerPoint(u:number,h:number,z:number):[number,number,number]{
  return [top.x+u*cos+h*sin,top.y-u*sin+h*cos,z];
}
export function hitComputer(plane:T.Group,ray:T.Ray){
  const local=ray.clone().applyMatrix4(plane.matrixWorld.clone().invert());
  if(normal.dot(local.direction)>=0)return;
  const hit=local.intersectPlane(new T.Plane(normal,-normal.dot(top)-.01),new T.Vector3());
  if(!hit)return;
  const u=hit.sub(top).dot(along);
  if(u>=0 && u<.345 && Math.abs(Math.abs(hit.z)-seatZ)<plate/2)return (hit.z<0 ? 1:0) as Pilot;
}

// In short landscape views keep the line keys and top two function rows.
// In portrait show more of the numeric keyboard as room allows.
export function computerLayout(w:number,h:number){
  const side=w>=h+116 && w>=430;
  const pixels=Math.max(1,Math.min(558,side ? Math.min(w-210,h-12):Math.min(w-16,h-118)));
  const scale=pixels/plate;
  const topEdge=side ? Math.max(6,(h-.345*scale)/2):Math.max(59,(h-.345*scale)/2);
  return {side,pixels,topEdge,scale};
}

export function computerCamera(cam:T.OrthographicCamera,plane:T.Group,w:number,h:number,seat:Pilot){
  const {scale,topEdge}=computerLayout(w,h);
  plane.updateMatrix();
  cam.position.set(...computerPoint((h/2-topEdge)/scale,.7,seat ? -seatZ:seatZ)).applyMatrix4(plane.matrix);
  cam.quaternion.copy(plane.quaternion).multiply(orientation);
  cam.right=w/(2*scale);cam.left=-cam.right;
  cam.top=h/(2*scale);cam.bottom=-cam.top;
  cam.updateProjectionMatrix();
}
