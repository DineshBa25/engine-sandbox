import * as T from "three";
import type { StreetModel } from "./specs";
import { streetCatalogue } from "./street/designs";
import { coachwork } from "./street/coachwork";
import { avant, camaro, ioniq } from "./street/faces";
import { npr, westfalia } from "./street/utility";
import { runningGear } from "./street/wheels";
import { cabin } from "./street/cabin";

const finish={estate:avant,classic:camaro,electric:ioniq,express:npr,camper:westfalia};
export function* streetModels():Generator<[StreetModel,T.Group]> {
  for(const kind of Object.keys(streetCatalogue) as StreetModel[]) {
    const root=new T.Group(), shell=coachwork(kind);
    root.name=shell.spec.name;
    finish[kind](shell);
    runningGear(root,shell);
    cabin(root,shell);
    shell.skin.build(root);
    shell.solo.build(root);
    yield [kind,root];
  }
}
