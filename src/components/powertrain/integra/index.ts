import * as T from "three";
import { finishes } from "./surfaces";
import { shell } from "./shell";
import { doors } from "./doors";
import { fascia } from "./fascia";
import { cabin } from "./cabin";
import { runningGear } from "./wheels";
import { assemble, upholstery } from "./assembly";
import { hingedDoors } from "./hinges";
import { finishHatch } from "./hatch";

export function createIntegra() {
  const root=new T.Group(), skin=new T.Group(), detail=new T.Group(), body=new T.Group();
  root.name="2025 Acura Integra A-Spec";
  skin.name="Liftback";
  detail.name="Trim";
  body.name="Body";
  body.add(skin,detail);
  root.add(body);
  const m=finishes();
  for (const [name,mat] of Object.entries(m)) mat.name=name;
  const fixed=new T.Group();
  fixed.name="StationaryTrim";
  detail.add(fixed);
  const parts={skin,detail:fixed,m};
  const hinges=hingedDoors(detail,m);
  const hatch={skin:new T.Group(),detail:new T.Group(),m};
  hatch.skin.name="Hatch";
  hatch.detail.name="HatchTrim";
  hatch.skin.add(hatch.detail);
  skin.add(hatch.skin);
  const hood=shell(parts,hinges.panels,hatch);
  doors(parts,hinges.panels);
  const cards=hinges.finish();
  fascia(parts,hatch);
  finishHatch(hatch);
  const interior=new T.Group();
  interior.name="Interior";
  fixed.add(interior);
  const steeringWheel=cabin({...parts,detail:interior});
  const {steering,wheels}=runningGear(root,m);
  for(const part of [skin,fixed]) assemble(part);
  upholstery(interior);
  upholstery(steeringWheel);
  root.traverse(obj=>{
    if (obj instanceof T.Mesh) obj.castShadow=obj.receiveShadow=true;
  });
  return {root,body,detail,fixed,cards,steering,wheels,steeringWheel,m,hood,hatch};
}
