import * as T from "three";

// A solid commercial wall is a rectangle in the X/Y or Z/Y plane.
// Save the four slopes from the eye to its edges. An entire box has
// to fit behind ONE face, including the far corners and the roof.
// Never join silhouettes across a street or an opening at ground level.
type Face={alongX:boolean;sign:number;depth:number;left:number;right:number;low:number;high:number};

export function buildingScreen(walls:T.Box3[],eye:T.Vector3){
  const faces:Face[]=[];
  let count=0;
  function project(camera:T.Camera,frustum:T.Frustum){
    count=0;
    if(!(camera instanceof T.PerspectiveCamera) || eye.y>100)return;
    for(const wall of walls){
      const {min,max}=wall;
      const x=Math.max(min.x-eye.x,eye.x-max.x),z=Math.max(min.z-eye.z,eye.z-max.z);
      // A thin board has just one plane, even when seen from the
      // side. It only screens the horizon at reading distance, well
      // inside the range of the static props that carry its backing.
      const board=min.z===max.z;
      const depth=board ? z:Math.max(x,z);
      if(board ? depth<.25 || depth>12 || x>12 || Math.abs(eye.y-min.y)>12 : depth<6 || depth>420)continue;
      if(!frustum.intersectsBox(wall))continue;
      // A nearby face can be cut open by the near plane.
      const near=frustum.planes[5];
      const n=near.normal;
      if(near.constant+n.x*(n.x>0 ? min.x:max.x)+n.y*(n.y>0 ? min.y:max.y)+
        n.z*(n.z>0 ? min.z:max.z)<.1)continue;
      const f=faces[count++]??={alongX:false,sign:0,depth:0,left:0,right:0,low:0,high:0};
      f.alongX=!board && x>z;
      f.sign=(f.alongX ? min.x>eye.x:min.z>eye.z) ? 1:-1;
      f.depth=depth;
      f.left=(f.alongX ? min.z-eye.z:min.x-eye.x)/depth;
      f.right=(f.alongX ? max.z-eye.z:max.x-eye.x)/depth;
      f.low=(min.y-eye.y)/depth;
      f.high=(max.y-eye.y)/depth;
    }
  }

  function hides({min,max}:T.Box3){
    if(!count)return false;
    const x0=min.x-eye.x,x1=max.x-eye.x,z0=min.z-eye.z,z1=max.z-eye.z;
    if(Math.max(x0,-x1,z0,-z1)<160)return false;
    const y0=min.y-eye.y,y1=max.y-eye.y;
    for(let i=0;i<count;i++){
      const f=faces[i];
      const a=f.alongX ? x0:z0,b=f.alongX ? x1:z1;
      const near=f.sign>0 ? a:-b,far=f.sign>0 ? b:-a;
      if(near<=f.depth+1)continue;
      if((f.alongX ? z0:x0)<f.left*(f.left>0 ? far:near) ||
         (f.alongX ? z1:x1)>f.right*(f.right>0 ? near:far))continue;
      if(y0>=f.low*(f.low>0 ? far:near) && y1<=f.high*(f.high>0 ? near:far))return true;
    }
    return false;
  }
  return {project,hides};
}
