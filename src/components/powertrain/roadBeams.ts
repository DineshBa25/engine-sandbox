import * as T from "three";
import {lampLayout} from "../../city/fleet/lamps";
import type {RoadModel} from "../../city/fleet/specs";
import {unitsPerMetre as scale,vehicleLayout} from "./layout";

const spread=.54, dip=.08;
const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
const smooth=(x:number,a:number,b:number)=>T.MathUtils.smoothstep(x,a,b);

// Project a shared optical pattern from each housing. Slopes are relative
// to the road tangent. Aim down 1% on the oncoming side with a small lift
// towards the right shoulder. A broad dim skirt surrounds the two cores.
export function distribution(right:number,up:number) {
  const cutoff=-.01+.029*smooth(right,.025,.18);
  const beam=1-smooth(up,cutoff-.012,cutoff+.004);
  const throwLight=Math.exp(-42*right*right-19*(up+.063)**2);
  const skirt=Math.exp(-8*right*right-6*(up+.15)**2);
  return beam*(.8*throwLight+.2*skirt);
}

function lowBeamMap() {
  const size=128, slope=Math.tan(spread), data=new Uint8Array(size*size*4);
  for(let i=0;i<size;i++)for(let j=0;j<size;j++) {
    const right=((j+.5)*2/size-1)*slope, y=((i+.5)*2/size-1)*slope;
    const intensity=distribution(right,(y-dip)/(1+y*dip));
    const offset=(i*size+j)*4;
    data.fill(Math.round(255*intensity),offset,offset+3);
    data[offset+3]=255;
  }
  const map=new T.DataTexture(data,size,size);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

type Reach=(x:number,y:number,z:number,ex:number,ey:number,ez:number)=>number;

export function roadBeams(scene:T.Scene,model:RoadModel) {
  const root=new T.Group(), pattern=lowBeamMap();
  const profile=lampLayout(model);
  const pitch=new T.Quaternion(),angles=new T.Euler();
  const point=new T.Vector3(),axis=new T.Vector3();
  const stop=new T.Color("#ff1620"),white=new T.Color("#ecf4ff");
  const front:T.SpotLight[]=[],rear:T.SpotLight[]=[];
  root.name="Road lighting";
  root.visible=false;
  for(const sign of [-1,1]) {
    const low=new T.SpotLight("#e4efff",0,49*scale,spread,.35,1);
    low.name=sign<0 ? "Right low beam":"Left low beam";
    low.map=pattern;
    low.position.set(-profile.front,profile.frontY,sign*profile.frontZ).multiplyScalar(scale);
    low.target.position.copy(low.position).add(new T.Vector3(-scale,-dip*scale,0));
    const tail=new T.SpotLight(stop,0,4*scale,.81,.82,1);
    tail.name=sign<0 ? "Right rear lamp":"Left rear lamp";
    tail.position.set(profile.back,profile.backY,sign*profile.backZ).multiplyScalar(scale);
    tail.target.position.copy(tail.position).add(new T.Vector3(scale,-.62*scale,.045*sign*scale));
    front.push(low);
    rear.push(tail);
    root.add(low,low.target,tail,tail.target);
  }
  scene.add(root);

  // Restrict the throw at the first solid on each lamp's line of sight.
  // Use the existing city grid without rendering four more shadow maps.
  function limit(light:T.SpotLight,range:number,reach:Reach) {
    if(!light.intensity)return;
    point.copy(light.position).applyQuaternion(root.quaternion).add(root.position);
    point.y-=ground;
    point.multiplyScalar(1/scale);
    axis.set(light.position.x<0 ? -range:range,0,0).applyQuaternion(root.quaternion).add(point);
    const hit=reach(point.x,point.y,point.z,axis.x,axis.y,axis.z);
    light.distance=scale*Math.min(range,hit*range+.55);
  }
  function update(rig:T.Group,lamps:number,brake:boolean,reverse:boolean,reach:Reach) {
    root.position.copy(rig.position);
    root.position.y+=ground;
    pitch.setFromEuler(angles.set(-(rig.userData.bank??0),0,-(rig.userData.pitch??0),"ZXY"));
    root.quaternion.copy(rig.quaternion).multiply(pitch);
    for(const low of front) {
      low.intensity=lamps*154*scale;
      limit(low,49,reach);
    }
    const red=(brake ? 8.5:1.45*lamps), clear=reverse ? 6.5:0;
    for(const tail of rear) {
      tail.color.copy(stop).multiplyScalar(red);
      if(clear)tail.color.setRGB(tail.color.r+clear*white.r,tail.color.g+clear*white.g,tail.color.b+clear*white.b);
      tail.intensity=(red+clear)>0 ? scale:0;
      limit(tail,reverse ? 6.5:4.2,reach);
    }
  }
  function dispose() {
    root.removeFromParent();
    pattern.dispose();
    for(const light of [...front,...rear])light.dispose();
  }
  return {root,update,dispose};
}
