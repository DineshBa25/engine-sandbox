import * as T from "three";
import { roadBodies, type RoadModel } from "../../city/fleet/specs";
import { unitsPerMetre, vehicleLayout } from "./layout";
import { bumperArc } from "./integra/assistance";
import { rearLensX } from "./integra/rearView";

const bands=[[.65,1.4,0xff493c],[1.4,2.9,0xffdc41],[2.9,5.6,0x42ffa4]] as const;

/** A single overlay in the camera's road plane. Sweep each end of the
 * rear bumper along the axle arc, with a short tick at each distance. */
export function parkingGuides(scene:T.Scene,model:RoadModel,rearAxleX:number) {
  const bumper=rearLensX(model);
  const overhang=bumper-rearAxleX/unitsPerMetre;
  const half=roadBodies[model].width/2;
  const floor=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  const samples:{distance:number;side:number}[]=[];
  const point={x:0,z:0};
  let mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>|undefined;
  let last=NaN;

  function create() {
    const colors:number[]=[], indices:number[]=[];
    for(const [start,end,rgb] of bands){
      const color=new T.Color(rgb);
      for(const sign of [-1,1]){
        const pair=(distance:number,inner:number,outer:number,join:boolean)=>{
          const i=samples.length;
          samples.push({distance,side:sign*inner},{distance,side:sign*outer});
          colors.push(color.r,color.g,color.b,color.r,color.g,color.b);
          if(join)indices.push(i-2,i-1,i, i,i-1,i+1);
        };
        for(let step=0;step<=12;step++){
          const d=start+(end-start)*step/12;
          const radius=.015+.006*d;
          pair(d,half-radius,half+radius,step>0);
        }
        // Separate tick vertices keep the bands narrow on a tight turn.
        pair(end-.12,half*.64,half,false);
        pair(end,half*.64,half,true);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute("position",new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage));
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
      fog:false,toneMapped:false,depthTest:false,depthWrite:false,transparent:true,opacity:.94});
    material.forceSinglePass=true;
    const guides=new T.Mesh(geometry,material);
    guides.name="Rear camera parking guides";
    guides.renderOrder=100;
    guides.frustumCulled=false;
    guides.matrixAutoUpdate=false;
    scene.add(guides);
    return guides;
  }

  return (show:boolean,incline:T.Group,curvature:number)=>{
    if(!show){
      if(mesh)mesh.visible=false;
      return;
    }
    mesh??=create();
    mesh.visible=true;
    // The reversing camera hides the whole vehicle. Follow the road pivot
    // separately so braking pitch and suspension can still move the lens.
    incline.updateWorldMatrix(true,false);
    mesh.matrix.copy(incline.matrixWorld);
    mesh.matrixWorldNeedsUpdate=true;
    if(curvature===last)return;
    last=curvature;
    const vertices=mesh.geometry.getAttribute("position");
    for(let i=0;i<samples.length;i++){
      const {distance,side}=samples[i];
      bumperArc(point,curvature,distance,side,overhang);
      vertices.setXYZ(i,(bumper+point.x)*unitsPerMetre,floor,point.z*unitsPerMetre);
    }
    vertices.needsUpdate=true;
  };
}
