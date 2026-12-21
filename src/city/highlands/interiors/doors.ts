import * as T from "three";
import {instances,model} from "../../harbor/model";
import type {Point} from "../../plan";
import {lodge} from "../route";
import {upper,veranda} from "../floors";
import {ink,brass,type House} from "../houseKit";

// Two leaves at each threshold. Sliding parallel to the glazing leaves
// the entire width of the threshold navigable, including on approach.
const openings=[
  {x:0,y:.064,width:1.6,top:3.82},
  {x:24.112,y:.071,width:1.84,top:3.83},
  {x:22.122,y:upper+.008,width:2,top:upper+3.72},
  {x:veranda.doorX,y:upper+.008,width:veranda.doorHalf,top:upper+3.72}
];

export function doors(h:House) {
  const style=model();
  // A unit-width leaf grows away from the center seam.
  for(const v of [.019,.981])style.box(ink,[0,.5,v],.056,1,.038);
  for(const t of [.023,.978])style.box(ink,[0,t,.5],.062,.045,1);
  for(const s of [-1,1]){
    for(const t of [.248,.458])style.box(brass,[.058*s,t,.094],.119,.012,.024);
    style.box(brass,[.118*s,.353,.094],.037,.277,.023);
    style.box(brass,[s*.032,.058,.5],.011,.005,.949);
  }
  const frames=instances(h.room,style.finish(),2*openings.length,new T.MeshStandardMaterial({vertexColors:true,metalness:.31,roughness:.372}));
  const glazing=instances(h.room,new T.PlaneGeometry(1,1).rotateY(-Math.PI/2).translate(0,.5,.5),2*openings.length,
    new T.MeshStandardMaterial({color:"#97c5c2",roughness:.13,side:T.DoubleSide,transparent:true,opacity:.19,depthWrite:false}));
  frames.name="Gallery / sliding door frames";
  glazing.name="Gallery / sliding door glass";
  const matrix=new T.Matrix4(),size=new T.Vector3();
  const travel=openings.map(()=>-1);
  for(const {x,y,width,top} of openings) {
    h.outside.box(ink,[x,top+.054,0],.167,.148,width*2+.167);
    h.inside.box(brass,[x,y+.002,0],.093,.008,width*2);
    h.inside.box(ink,[x,top-.097,0],.128,.062,.328);
    h.glow.box("#69e2b8",[x,top-.097,0],.14,.029,.093);
  }
  // The camera height can jump after map travel. Use actual proximity
  // instead of a timer so a running visitor cannot reach a closed panel.
  return (p:Point & {height?:number})=>{
    let changed=false;
    openings.forEach(({x,y,width,top},i)=>{
      const cross=Math.max(0,Math.abs(p.z-lodge.z)-width);
      const d=Math.hypot(p.x-lodge.x-x,cross,(p.height??h.root.position.y)-h.root.position.y-y);
      const gap=1-T.MathUtils.smoothstep(d,1.62,4.222);
      if(travel[i]===gap)return;
      travel[i]=gap;
      changed=true;
      for(let j=0;j<2;j++){
        const sign=j*2-1;
        matrix.makeRotationY(j ? 0:Math.PI);
        matrix.scale(size.set(1,top-y,width));
        matrix.setPosition(x,y,sign*(gap*width+.002));
        frames.setMatrixAt(2*i+j,matrix);
        glazing.setMatrixAt(2*i+j,matrix);
      }
    });
    if(changed){
      // Sliding changes individual instances, not the extent of the house.
      for(const mesh of [frames,glazing]){
        mesh.instanceMatrix.needsUpdate=true;
        mesh.boundingSphere??=new T.Sphere(new T.Vector3(12,4,0),14);
      }
    }
  };
}
