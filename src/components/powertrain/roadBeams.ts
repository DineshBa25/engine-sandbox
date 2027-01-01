import * as T from "three";
import {normalSpread as spread,wideSpread as fogAngle} from "../../city/beamShadows";
import {fogLayout,lampLayout,type BeamMode} from "../../city/fleet/lamps";
import type {RoadModel} from "../../city/fleet/specs";
import {unitsPerMetre as scale,vehicleLayout} from "./layout";
import type {Indicators} from "./roadLights";

const dip=.08;
const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
const smooth=(x:number,a:number,b:number)=>T.MathUtils.smoothstep(x,a,b);

// Project a shared optical pattern from each housing. Slopes are relative
// to the road tangent. Aim down 1% on the oncoming side with a small lift
// towards the right shoulder. A broad dim skirt surrounds the two cores.
export function distribution(right:number,up:number) {
  const cutoff=-.01+.006*smooth(right,0,.022)+.023*smooth(right,.04,.18);
  const beam=1-smooth(up,cutoff-.005,cutoff+.003);
  // Steep rays hit the lane just ahead of the bumper. Give each
  // projector a narrower core there, retaining the broad outer wash.
  // The shallow rays that light the next bend keep the full spread.
  const near=smooth(-up,.079,.157),x=right*right;
  const throwLight=Math.exp(-(42+106*near)*x-19*(up+.063)**2);
  const skirt=Math.exp(-8*x-6*(up+.15)**2);
  const fill=.2-.09*near*Math.exp(-10*x);
  return beam*((1-fill)*throwLight+fill*skirt);
}

// Keep the dipped foreground. Spread a small part of the high beam
// around the hotspot to pick up elevated signs and the outside of bends.
export function highPattern(right:number,up:number) {
  const x=right*right,y=(up+.006)**2;
  return .41*distribution(right,up)+.544*Math.exp(-79*x-159*y)+.046*Math.exp(-9*x-48*y);
}
// Bumper lights wash both road edges below the lower beam's cutoff.
export function fogPattern(right:number,up:number) {
  return (1-smooth(up,-.044,-.019))*Math.exp(-2.6*right*right-38*(up+.10)**2);
}

function beamMap(pattern:typeof distribution,angle=spread,down=dip) {
  // Resolve the vertical cutoff across several texels. At 128 rows a
  // single filter footprint on a dipped beam spanned an entire 1% grade.
  const width=128,height=pattern===fogPattern ? 128:384;
  const slope=Math.tan(angle), data=new Uint8Array(width*height*4);
  for(let i=0;i<height;i++)for(let j=0;j<width;j++) {
    const right=((j+.5)*2/width-1)*slope, y=((i+.5)*2/height-1)*slope;
    const intensity=pattern(right,(y-down)/(1+y*down));
    const offset=(i*width+j)*4;
    data.fill(Math.round(255*intensity),offset,offset+3);
    data[offset+3]=255;
  }
  const map=new T.DataTexture(data,width,height);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

type Reach=(x:number,y:number,z:number,ex:number,ey:number,ez:number)=>number;

export function roadBeams(scene:T.Scene,model:RoadModel) {
  const root=new T.Group(), pattern=beamMap(distribution);
  const fog=fogLayout(model);
  const fogDip=.125;
  let highMap:T.DataTexture|undefined,fogMap:T.DataTexture|undefined;
  const auxiliary:T.SpotLight[]=[];
  const profile=lampLayout(model);
  // Three's distance is the end of the fade, beyond the useful beam.
  // Allow for the longer straight-ahead reach of the two LED projectors.
  const dippedRange=model==="integra" ? 100:model==="sierra" ? 94:49;
  const mainRange=model==="integra" ? 192:model==="sierra" ? 176:104;
  const pitch=new T.Quaternion(),angles=new T.Euler();
  const point=new T.Vector3(),axis=new T.Vector3();
  const stop=new T.Color("#ff1620"),white=new T.Color("#ecf4ff");
  const turn=new T.Color(model==="mustang" ? "#ff3911":"#ff9214");
  const front:T.SpotLight[]=[],rear:T.SpotLight[]=[];
  root.name="Road lighting";
  root.visible=false;
  for(const sign of [-1,1]) {
    const low=new T.SpotLight("#e4efff",0,dippedRange*scale,spread,.35,1);
    low.name=sign<0 ? "Right low beam":"Left low beam";
    low.map=pattern;
    low.position.set(-profile.front,profile.frontY,sign*profile.frontZ).multiplyScalar(scale);
    low.target.position.copy(low.position).add(new T.Vector3(-scale,-dip*scale,0));
    // A diffuse lens radiates back towards following traffic. Only the
    // feathered lower part of that lobe catches the ground by the bumper.
    const tail=new T.SpotLight(stop,0,4*scale,.88,1,2);
    tail.name=sign<0 ? "Right rear lamp":"Left rear lamp";
    tail.position.set(profile.back,profile.backY,sign*profile.backZ).multiplyScalar(scale);
    tail.target.position.copy(tail.position).add(new T.Vector3(scale,-.34*scale,.015*sign*scale));
    front.push(low);
    rear.push(tail);
    root.add(low,low.target,tail,tail.target);
  }
  if(fog)for(const sign of [-1,1]) {
    const light=new T.SpotLight("#fff3dc",0,17*scale,fogAngle,.37,1);
    light.name=sign<0 ? "Right fog lamp":"Left fog lamp";
    light.position.set(-fog.front,fog.y,sign*fog.z).multiplyScalar(scale);
    light.target.position.copy(light.position).add(new T.Vector3(-scale,-fogDip*scale,0));
    light.visible=false;
    root.add(light,light.target);
    auxiliary.push(light);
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
    const depth=reach(point.x,point.y,point.z,axis.x,axis.y,axis.z)*range;
    // Three fades a spotlight to zero at its range. Leave the struck
    // face lit, but shorten the fade on a close headlight or fog beam
    // so the pavement beyond a thin shutter stays dark.
    const fade=light.position.x<0 ? Math.min(.55,.105*depth):.55;
    light.distance=scale*Math.min(range,depth+fade);
  }
  function update(rig:T.Group,lamps:number,brake:boolean,reverse:boolean,reach:Reach,mode:BeamMode="auto",
    indicators?:Pick<Indicators,"left"|"right"|"phase">) {
    root.position.copy(rig.position);
    root.position.y+=ground;
    pitch.setFromEuler(angles.set(-(rig.userData.bank??0),0,-(rig.userData.pitch??0),"ZXY"));
    root.quaternion.copy(rig.quaternion).multiply(pitch);
    const high=mode==="high";
    if(mode!=="auto")lamps=1;
    for(const light of front) {
      light.map=high ? (highMap??=beamMap(highPattern)):pattern;
      light.intensity=lamps*(high ? 376:154)*scale;
      limit(light,high ? mainRange:dippedRange,reach);
    }
    for(const light of auxiliary) {
      light.visible=mode==="fog";
      light.intensity=light.visible ? 66*scale:0;
      if(!light.visible)continue;
      light.map=fogMap??=beamMap(fogPattern,fogAngle,fogDip);
      limit(light,17,reach);
    }
    const red=(brake ? 8.5:1.45*lamps), clear=reverse ? 9.75:0;
    for(const tail of rear) {
      // Each side uses one existing light for the diffuse spill. Keep
      // the brake and backup contributions when the indicator flashes.
      const on=tail.position.z>0 ? indicators?.left:indicators?.right;
      const flash=on ? 3.4*(model==="mustang" ? indicators!.phase/3:1):0;
      tail.color.setRGB(red*stop.r+clear*white.r+flash*turn.r,
        red*stop.g+clear*white.g+flash*turn.g,red*stop.b+clear*white.b+flash*turn.b);
      // Compensate for scene units with the same inverse-square law.
      tail.intensity=red+clear+flash>0 ? scale*scale:0;
      limit(tail,reverse ? 6.5:4.2,reach);
    }
  }
  function dispose() {
    root.removeFromParent();
    pattern.dispose();
    highMap?.dispose();
    fogMap?.dispose();
    for(const light of [...front,...rear,...auxiliary])light.dispose();
  }
  return {root,update,dispose};
}
