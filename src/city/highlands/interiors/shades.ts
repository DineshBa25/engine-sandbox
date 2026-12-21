import * as T from "three";
import type {House} from "../houseKit";
import {brass,ink,linen} from "../houseKit";
import {instances,model} from "../../harbor/model";

// One motor runs the Roman shades on the lake and garden sides. Keep
// the top rail still as the fabric unfolds, including on reversal.
export function shades(h:House) {
  const parts=model();
  const folds=19;
  for(let i=0;i<folds;i++){
    const y=-(i+.5)/folds;
    parts.box(linen,[0,y,0],1,1/folds,.022);
    parts.box("#b09470",[0,y-.457/folds,.014],1,.0051,.016);
  }
  parts.box(brass,[0,-1,0],1,.014,.052);
  for(const s of [-1,1])parts.box("#826449",[s*.478,-.5,.021],.006,1,.008);
  const screens=instances(h.room,parts.finish(),6,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.943,side:T.DoubleSide,emissive:"#271c13",
  }));
  screens.name="Suite / motorized linen";
  const mat=new T.Matrix4(),scale=new T.Vector3();
  screens.boundingSphere=new T.Sphere(new T.Vector3(18,2,-10),9);
  h.inside.box(ink,[23.771,3.829,-10.098],.19,.133,9.347);
  h.inside.box(ink,[18.085,3.829,-14.829],11.655,.133,.186);
  for(let j=0;j<3;j++){
    h.inside.box(brass,[23.673,3.792,-6.974-j*3.119],.042,.036,3.058);
    h.inside.box(brass,[14.171+j*3.91,3.792,-14.713],3.872,.036,.028);
  }
  let target=0,travel=-1,last=0;
  h.action(19,-11,2,"Suite / privacy","Lower blinds","Raise blinds",on=>{
    target=Number(on);
    return on ? "Closing both sets of shades.":"Opening the mountain view.";
  });
  function update(time:number) {
    const step=Math.max(0,Math.min(.136,time-last))*.457;
    last=time;
    if(target===travel)return;
    travel=travel<0 ? 0:travel+T.MathUtils.clamp(target-travel,-step,step);
    for(let j=0;j<3;j++){
      const length=.145+3.544*T.MathUtils.smoothstep(travel,.03*j,.94+.03*j);
      mat.makeRotationY(-Math.PI/2).scale(scale.set(3.107,length,1)).setPosition(23.799,3.803,-6.974-j*3.119);
      screens.setMatrixAt(j,mat);
      mat.makeScale(3.908,length,1).setPosition(14.171+j*3.91,3.803,-14.833);
      screens.setMatrixAt(3+j,mat);
    }
    screens.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return update;
}
