import * as T from "three";
import {model} from "../../city/harbor/model";
import {axis,finish,shadow,silver,steel,type V} from "../jet/shape";

export type DoorMount={
  x:number;hinge:number;axisY:number;angle:number;wing:boolean;
  arm:number;pinY:number;headY:number;
};

// The body centre door is driven from another moving door. Both pin
// centres are vertices of their respective panels. Read them back after
// posing the hinges so the ram follows the actual compound rotation.
export function centrePin(b:ReturnType<typeof model>,x:number,y:number,z:number,
  height:(x:number,z:number)=>number,outer:boolean){
  const u=y+(outer ? .304:-.02),v=z+Math.sign(z)*(outer ? .396:-.136);
  const pin=b.vertices;
  b.addOwned(axis([[-.061,0],[-.061,.023],[.061,.023],[.061,0]],8),shadow,[x,u,v]);
  for(const side of [-1,1]){
    const a=x+.046*side;
    b.span(steel,[a,height(a,v)+.045,v],[a,u,v],.027);
  }
  return pin;
}

type Attribute=T.BufferAttribute|T.InterleavedBufferAttribute;
export function centreJack(b:ReturnType<typeof model>,x:number,head:number,foot:number){
  const start=b.vertices;
  function tube(profile:[number,number][],paint:string){
    b.addOwned(axis(profile,10).rotateZ(Math.PI/2),paint,[x,0,0]);
  }
  tube([[0,.03],[.043,.041],[.275,.041],[.281,.026]],"#b68d55");
  tube([[.219,.039],[.224,.047],[.256,.047],[.261,.039]],shadow);
  const rod=b.vertices;
  tube([[.272,.02],[.36,.02],[.368,.03],[.385,.03]],silver);
  const end=b.vertices;
  return (p:Attribute,n:Attribute,rest:Attribute,norm:Attribute)=>{
    const y=p.getY(head),z=p.getZ(head);
    const dy=p.getY(foot)-y,dz=p.getZ(foot)-z,length=Math.hypot(dy,dz);
    const c=dy/length,s=dz/length;
    for(let i=start;i<end;i++){
      const u=rest.getY(i),v=rest.getZ(i),ny=norm.getY(i),nz=norm.getZ(i);
      const along=i>=rod && u>.3 ? u+length-.385:u;
      p.setXYZ(i,rest.getX(i),y+along*c-v*s,z+along*s+v*c);
      n.setXYZ(i,norm.getX(i),ny*c-nz*s,ny*s+nz*c);
    }
  };
}

// A380 AC §2-3-0. Draw a pinned cylinder between the bay wall and the
// driven door. Only the rod slides. Both barrel and trunnions are rigid.
export function doorActuators(root:T.Group,metal:T.Material,mounts:DoorMount[],height:(x:number,z:number)=>number){
  const b=model();
  const jacks=mounts.map(m=>{
    const {x,axisY,hinge,arm,pinY,headY}=m;
    const dir=Math.sign(arm),headZ=hinge+.125*dir;
    const y=pinY-axisY;
    const closed=Math.hypot(headY-pinY,headZ-hinge-arm);
    const bore=closed-.125;
    // Fit each foot to the belly camber. The upper edges of the two
    // ears stay level with the pin, even on the steep outer doors.
    function plate(dx:number,base:boolean){
      const g=new T.BoxGeometry(base ? .181:.032,1,base ? .185:.126);
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const h=height(dx+p.getX(i),hinge+arm+p.getZ(i));
        p.setY(i,base ? h+(p.getY(i)>0 ? .092:.047):p.getY(i)>0 ? pinY+.053:h+.078);
      }
      g.computeVertexNormals();
      b.addOwned(g,base ? shadow:steel,[dx,0,hinge+arm]);
    }
    // Pair of fixed clevis plates on the bulkhead, with a steel pin
    // spanning the gap between them. Pin axes run fore and aft.
    function clevis(at:V,wall:boolean){
      const [u,v,w]=at;
      for(const side of [-1,1]){
        const dx=u+side*.057;
        if(wall)b.box(steel,[dx,v,w-dir*.044],.032,.132,.178);
        else plate(dx,false);
      }
      b.addOwned(axis([[-.092,0],[-.092,.034],[.092,.034],[.092,0]],10),silver,at);
    }
    clevis([x,headY,headZ],true);
    const foot=b.vertices;
    clevis([x,pinY,hinge+arm],false);
    plate(x,true);
    const barrel=b.vertices;
    function eye(){
      b.addOwned(axis([[-.04,.035],[-.04,.064],[.04,.064],[.04,.035]],10),shadow,[0,0,0]);
    }
    function tube(r:number,lo:number,hi:number,color:string){
      b.addOwned(new T.CylinderGeometry(r,r,hi-lo,10,1,true),color,[0,(hi+lo)/2,0]);
    }
    eye();
    tube(.048,-bore+.054,-.13,"#b98c49");
    tube(.056,-.13,-.047,steel);
    tube(.057,-bore+.014,-bore+.054,shadow);
    tube(.052,-bore,-bore+.014,silver);
    // The rigid supply tube stays on the barrel during the stroke.
    b.span("#dcb26e",[.055,-.095,0],[.055,-bore+.04,0],.016);
    const rod=b.vertices;
    tube(.028,.054,.125,"#e4eef4");
    const tip=b.vertices;
    eye();
    return {...m,headZ,y,bore,foot,barrel,rod,tip,end:b.vertices};
  });
  const g=b.finish(),mesh=finish(root,g,metal,"Powered gear door actuators");
  mesh.frustumCulled=false;
  const {position:p,normal:n}=g.attributes,rest=p.clone(),norm=n.clone();
  return (door:number,wingDoor:number)=>{
    mesh.visible=door>0 || wingDoor>0;
    for(const j of jacks){
      const a=(j.wing ? wingDoor:door)*j.angle,c=Math.cos(a),s=Math.sin(a);
      const lowY=j.axisY+j.y*c-j.arm*s,lowZ=j.hinge+j.arm*c+j.y*s;
      const dy=j.headY-lowY,dz=j.headZ-lowZ,len=Math.hypot(dy,dz);
      const cy=dy/len,sz=dz/len;
      for(let i=j.foot;i<j.end;i++){
        const foot=i<j.barrel,upper=i<j.rod;
        const cos=foot ? c:cy,sin=foot ? s:sz;
        let y=rest.getY(i),z=rest.getZ(i);
        if(foot){y-=j.axisY;z-=j.hinge;}
        // The portion inside the barrel stays hidden. Stop the visible
        // chrome just behind the gland at every intermediate opening.
        if(i>=j.rod && i<j.tip && y>.1)y=len-j.bore+.012;
        const x=foot ? rest.getX(i):j.x+rest.getX(i);
        const oy=foot ? j.axisY:upper ? j.headY:lowY;
        const oz=foot ? j.hinge:upper ? j.headZ:lowZ;
        p.setXYZ(i,x,oy+y*cos-z*sin,oz+z*cos+y*sin);
        const ny=norm.getY(i),nz=norm.getZ(i);
        n.setXYZ(i,norm.getX(i),ny*cos-nz*sin,nz*cos+ny*sin);
      }
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}
