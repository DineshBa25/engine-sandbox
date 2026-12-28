import * as T from "three";
import type {model} from "../../city/harbor/model";
import {between,section,type Station} from "./wing";
import {silver,steel,type V} from "./shape";

type Builder=ReturnType<typeof model>;
const dark="#374754",bracket="#738597",bronze="#b7a283",primer="#899589";
const hinges=[.085,.335,.665,.915];

// Depth above the lower airfoil. The back wall carries the ram trunnion.
// Leave room for both the folded bullnose and its pushrods.
export function bayDepth(u:number){
  return .13+.205*Math.min(1,Math.max(0,(u-.023)/.056));
}

function bolt(b:Builder,a:V,end:V,r:number,paint=steel,n=8){
  const v=new T.Vector3().fromArray(end).sub(new T.Vector3().fromArray(a));
  const g=new T.CylinderGeometry(r,r,v.length(),n);
  const p:V=[a[0]+v.x/2,a[1]+v.y/2,a[2]+v.z/2];
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
  b.addOwned(g,paint,p);
}

function crossPin(b:Builder,p:V,w:number,r:number,paint=steel){
  bolt(b,[p[0],p[1],p[2]-w],[p[0],p[1],p[2]+w],r,paint);
}

// Press each hinge rib and clevis cheek as a continuous strip. Meeting
// on the angle bisector keeps its thickness constant through each bend.
function strap(b:Builder,path:V[],width:number){
  const normal=(p:V,q:V)=>new T.Vector2(p[1]-q[1],q[0]-p[0]).normalize();
  const normals=path.slice(1).map((p,i)=>normal(path[i],p));
  const rim=(sign:number)=>path.map(([x,y],i)=>{
    const u=normals[Math.max(0,i-1)],v=normals[Math.min(i,normals.length-1)];
    return new T.Vector2(x,y).addScaledVector(u.clone().add(v),sign*width*.5/(1+u.dot(v)));
  });
  const outline=new T.Shape([...rim(1),...rim(-1).reverse()]);
  b.addOwned(new T.ExtrudeGeometry(outline,{depth:width,bevelEnabled:false}),bracket,[0,0,path[0][2]-width/2]);
}

// The two ends of a hinge sleeve must lie in chord planes like the
// surrounding panels. A cylinder perpendicular to a swept pin would
// cut into the next knuckle as soon as the hinge rotated.
function sleeve(b:Builder,from:V,to:V,r:number,paint:string){
  if(from[2]>to[2])[from,to]=[to,from];
  const dz=to[2]-from[2];
  const g=new T.CylinderGeometry(r,r,1,10).rotateX(Math.PI/2).translate(0,0,.5);
  g.applyMatrix4(new T.Matrix4().set(1,0,to[0]-from[0],0,0,1,to[1]-from[1],0,0,0,dz,0,0,0,0,1));
  b.addOwned(g,paint,from);
}

function web(b:Builder,front:V,aft:V,ceiling:V[]){
  // A pressed rib with three lightening holes. Fit it to the local chord.
  const length=aft[0]-front[0],fall=aft[1]-front[1];
  const rib=new T.Shape();
  rib.moveTo(0,0);
  rib.lineTo(length,fall);
  for(const [x,y] of ceiling)rib.lineTo(x-front[0],y-front[1]+.004);
  rib.closePath();
  for(const t of [.26,.54,.82]){
    const hole=new T.Path();
    hole.absarc(length*t,fall*t+(t<.4 ? .044:.074),t<.4 ? .024:.044,0,Math.PI*2,true);
    rib.holes.push(hole);
  }
  b.addOwned(new T.ExtrudeGeometry(rib,{depth:.009,bevelEnabled:false,curveSegments:5}),primer,
    [front[0],front[1],front[2]-.0045]);
  b.span(bracket,front,aft,.016);
}

// Two hydraulic drives per wing. The narrower links work on the folding
// nose through a sliding crosshead on the back of each panel. All lengths
// and the motion of the crosshead are fitted to the simulator's hinges.
export function kruegerDrives(parent:T.Group,side:number,wing:Builder,leaf:Builder,nose:Builder,
  panel:T.Group,tip:T.Group,axis:(r:Station)=>V,pin:(r:Station)=>V,wells?:(()=>void)[]){
  const parts=["#71878b",dark,bronze,silver,"#596575",steel,
    silver,bronze,steel,silver,bronze,steel];
  const shape=new T.CylinderGeometry(1,1,1,10).rotateZ(-Math.PI/2).translate(.5,0,0);
  const rods=new T.InstancedMesh(shape,new T.MeshStandardMaterial({roughness:.28,metalness:.48}),2*parts.length);
  rods.name="Krueger actuators";
  rods.boundingSphere=new T.Sphere(new T.Vector3(-3.4,2,side*3.43),1.95);
  rods.instanceMatrix.setUsage(T.DynamicDrawUsage);
  rods.visible=false;
  parent.add(rods);
  type Link={slide:V;horn:V;length:number};
  const mounts:{base:V;eye:V;barrel:number;links:Link[]}[]=[];
  const internal:(()=>void)[]=[];
  function fit(start:Station,end:Station){
    const row=(t:number)=>between(start,end,t);
    function at(t:number,u:number,h:number):V{
      const p=section(row(t),u,-1,false,side);
      p[1]+=h;
      return p;
    }
    const span=end[0]-start[0];
    const base=at(.5,.107,.277),eye=at(.5,.043,.061);
    const barrel=Math.hypot(base[0]-eye[0],base[1]-eye[1])-.057;
    const links:Link[]=[];
    const index=mounts.length*parts.length;
    mounts.push({base,eye,barrel,links});
    parts.forEach((colour,i)=>rods.setColorAt(index+i,new T.Color(colour)));

    // Group the enclosed fittings at the end of each existing batch.
    function well(){
      for(const d of [-1,1]){
        const foot=at(.5+d*.039/span,.111,.339);
        wing.span(bracket,foot,[base[0],base[1],base[2]+d*.039],.019);
        const t=.5+d*.13;
        web(wing,at(t,.029,.114),at(t,.11,.143),
          [.11,.096,.078,.06,.04,.029].map(u=>at(t,u,bayDepth(u))));
        // Feed and return lines stay inside the well.
        const elbow=at(.5+d*.069,.103,.25);
        bolt(wing,[base[0],base[1],base[2]+d*.045],elbow,.007,bronze);
        bolt(wing,elbow,at(.5+d*.069,.1156,.243),.006,steel);
        bolt(wing,at(.5+d*.069,.112,.243),at(.5+d*.069,.115,.243),.011,bronze,6);
      }
      crossPin(wing,base,.056,.014);
    }
    if(wells)wells.push(well);
    else well();

    for(const t of hinges){
      const pivot=axis(row(t));
      const off=(d:number)=>row(t+d/span);
      // Follow the swept axis through the two fixed cheeks. A horizontal
      // axle at the same x on both sides would miss the outer bearing.
      sleeve(wing,axis(off(-.042)),axis(off(.042)),.008,bronze);
      for(const d of [-1,1]){
        const r=off(.03*d),lug=axis(r);
        wing.span(bracket,lug,at(t+d*.03/span,.015,.017),.016);
        sleeve(wing,axis(off(.021*d)),axis(off(.039*d)),.016,steel);
      }
      const knee=at(t,.027,-.024),foot=at(t,.041,.009);
      strap(leaf,[pivot,knee,foot],.024);
      sleeve(leaf,axis(off(-.014)),axis(off(.014)),.015,dark);
      // Knuckles and the hinge running along the folding edge.
      sleeve(leaf,pin(off(-.045)),pin(off(.045)),.0045,bronze);
      for(const d of [-1,1]){
        sleeve(leaf,pin(off(.018*d)),pin(off(.04*d)),.008,steel);
        leaf.span(bracket,at(t+d*.029/span,.086,.021),pin(off(.029*d)),.012);
      }
      sleeve(nose,pin(off(-.015)),pin(off(.015)),.008,dark);
      nose.span(bracket,pin(row(t)),at(t,.096,.022),.012);
    }
    internal.push(()=>{
      for(const d of [-1,1]){
        const t=.5+d*.026/span;
        strap(leaf,[at(t,.033,.027),[eye[0],eye[1],eye[2]+side*d*.026],at(t,.054,.027)],.014);
      }
      crossPin(leaf,eye,.038,.011,bronze);
      crossPin(leaf,eye,.018,.018,dark);
      for(const t of hinges){
        const line=[.026,.04,.06,.078,.087].map(u=>at(t,u,.035));
        strap(leaf,line,.018);
      }
      for(const t of [.21,.79]){
        const slide=at(t,.039,.089),horn=pin(row(t));
        horn[0]+=.003;horn[1]+=.074;
        links.push({slide,horn,length:Math.hypot(horn[0]-slide[0],horn[1]-slide[1])});
        for(const d of [-1,1]){
          const z=slide[2]+d*.015;
          const a:V=[slide[0]-.014,slide[1],z],b:V=[slide[0]+.059,slide[1],z];
          leaf.span(dark,a,b,.012);
          // The narrower uprights fit inside the ends of the slide.
          leaf.span(bracket,a,at(t+side*d*.015/span,.036,.026),.010);
          leaf.span(bracket,b,at(t+side*d*.015/span,.049,.026),.010);
          nose.span(bracket,[horn[0],horn[1],z],at(t+side*d*.015/span,.096,.028),.013);
        }
        crossPin(nose,horn,.025,.009,bronze);
      }
    });
  }

  const m=new T.Matrix4(),p=new T.Vector3();
  function update(open:boolean){
    rods.visible=open;
    if(!open)return;
    let i=0;
    // The unit cylinder runs from 0 to 1 along x. Sections in the moving
    // panel's coordinate system inherit the sweep shear of its hinge.
    function tube(x:number,y:number,z:number,dx:number,dy:number,r:number,local=false){
      const scale=r/Math.hypot(dx,dy);
      m.set(dx,-dy*scale,0,x,dy,dx*scale,0,y,0,0,r,z,0,0,0,1);
      if(local)m.premultiply(panel.matrix);
      rods.setMatrixAt(i++,m);
    }
    for(const {base,eye,barrel,links} of mounts){
      p.fromArray(eye).applyMatrix4(panel.matrix);
      const [x,y,z]=base,dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
      function part(a:number,b:number,r:number){
        tube(x+a*dx/d,y+a*dy/d,z,dx*(b-a)/d,dy*(b-a)/d,r);
      }
      // Terminate the barrel inside the collar. The 10 mm gland seats
      // 2 mm into the collar and the rod enters it by the same amount.
      part(0,barrel-.016,.024);
      part(.027,.051,.027);
      part(barrel-.065,barrel-.037,.026);
      part(barrel-.032,barrel,.028);
      part(barrel-.002,barrel+.008,.017);
      part(barrel+.006,d,.012);
      for(const {slide,horn,length} of links){
        p.fromArray(horn).applyMatrix4(tip.matrix);
        const dy=p.y-slide[1],dx=Math.sqrt(length*length-dy*dy);
        const x=p.x-dx,y=slide[1],z=slide[2];
        tube(x,y,z,dx,dy,.006,true);
        tube(x+dx*.73,y+dy*.73,z,.18*dx,.18*dy,.009,true);
        m.makeRotationY(-Math.PI/2).scale(p.set(.046,.009,.009)).setPosition(x,y,z-.023);
        rods.setMatrixAt(i++,m.premultiply(panel.matrix));
      }
    }
    rods.instanceMatrix.needsUpdate=true;
  }
  function install(){
    for(const build of internal)build();
    internal.length=0;
  }
  return {fit,install,update};
}
