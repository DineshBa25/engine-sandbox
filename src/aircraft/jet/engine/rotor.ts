import * as T from "three";
import {model} from "../../../city/harbor/model";
import {axis,ringX,silver,steel,shadow,type V} from "../shape";
import {fanBlades} from "../engines";

type Builder=ReturnType<typeof model>;

// Radial sections sweep, twist and taper along each blade. One merged
// mesh per spool, including the spinner; no draw call per airfoil.
export function cascade(b:Builder,x:number,hub:number,tip:number,count:number,width:number,
  colour:string,sense=1,fan=false,lite=false){
  const n=fan && !lite ? 11:3,m=fan && !lite ? 5:2;
  const positions:number[]=[],triangles:number[]=[];
  for(let j=0;j<count;j++){
    for(let i=0;i<=n;i++){
      const t=i/n,r=hub+(tip-hub)*t;
      for(let k=0;k<=m;k++){
        const v=k/m-.5;
        const roll=sense*(fan ? 1.22-.819*t:.68-.207*t);
        const chord=width*(fan ? .622+.504*t:1-.213*t);
        const a=j*2*Math.PI/count+(v*chord*Math.cos(roll)+sense*(.25-v*v)*.29*width)/r+
          (fan ? .093*t*t:.018*t);
        const axial=x+v*chord*Math.sin(roll)+width*(fan ? .46*t*t-.22*t:.054*t);
        const id=positions.length/3;
        positions.push(axial,r*Math.cos(a),r*Math.sin(a));
        if(k && i)triangles.push(id-m-2,id-1,id,id-m-2,id,id-m-1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setIndex(triangles);g.computeVertexNormals();
  b.add(g,colour,[0,0,0]);
}

export function fan(lite:boolean){
  const b=model();
  cascade(b,.469,.194,.772,fanBlades,.184,"#566878",1,true,lite);
  b.add(axis([[.35,.195],[.418,.232],[.629,.236],[.641,.138]]),silver,[0,0,0]);
  b.add(axis([[.099,0],[.124,.053],[.193,.118],[.279,.169],[.408,.21]]),shadow,[0,0,0]);
  const point=(t:number):V=>[.09+.284*t*t,.193*t*Math.cos(t*7.5),.193*t*Math.sin(t*7.5)];
  for(let i=0;i<32;i++)b.span("#fffde1",point(i/32),point((i+1)/32),.023);
  if(!lite)for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    b.add(new T.SphereGeometry(.006,7,4),steel,[.379,.199*Math.cos(a),.199*Math.sin(a)]);
  }
  return b.finish();
}

export const colours={fan:"#6bdafa",low:"#1995cc",high:"#2a69ad",burn:"#ffad41",hot:"#e85127",lp:"#b161b0"};
export function spools(){
  const low=model(),high=model(),fixed=model();
  low.add(axis([[.439,.047],[3.296,.047],[3.295,.008]]),colours.low,[0,0,0]);
  // Show the sleeve in section so its bore and the rotating LP shaft
  // remain visible. A full opaque tube would hide the inner spool.
  fixed.add(axis([[1.128,.058],[1.183,.076],[2.458,.076],[2.457,.058],[1.128,.058]],32,Math.PI/2,Math.PI),colours.hot,[0,0,0]);
  function bank(b:Builder,x:number,n:number,pitch:number,r:number,dr:number,h:number,dh:number,c:string){
    for(let j=0;j<n;j++){
      const a=x+j*pitch,tip=r+j*dr,hub=h+j*dh;
      const vanes=b===low ? 32:41;
      const span=pitch*.714;
      b.add(axis([[a-span*.51,.081],[a-span*.46,hub],[a+span*.46,hub+dh*.42],[a+span*.52,.081]]),c,[0,0,0]);
      b.add(ringX(hub,.009),silver,[a,0,0]);
      cascade(b,a,hub-.008,tip,vanes,span,c);
      cascade(fixed,a+pitch*.5,hub+.012,tip+dr*.5,vanes+4,span*.736,"#a2acb4",-1);
      fixed.add(ringX(tip+.004,.009),steel,[a,0,0]);
    }
  }
  bank(low,.757,3,.106,.371,-.014,.209,.017,colours.low);
  bank(high,1.155,9,.092,.346,-.003,.208,.009,colours.high);
  bank(high,2.461,1,.112,.339,0,.248,0,colours.hot);
  bank(low,2.652,4,.145,.369,.026,.207,-.009,colours.lp);
  return {low:low.finish(),high:high.finish(),fixed:fixed.finish()};
}
