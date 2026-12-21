import { Group } from "three";
import { materials } from "./parts";
import { panels } from "./panels";
import { cab } from "./cab";
import { crewDoors } from "./doors";
import { cabin } from "./cabin";
import { bed } from "./bed";
import { fascia } from "./front";
import { assemble } from "../integra/assembly";

export function createPickup() {
  const truck = new Group();
  const skin = new Group();
  const detail = new Group();
  const m = materials();
  const body = { skin, detail, m };
  truck.name = "GMC Sierra 1500 Elevation";
  skin.name = "Body";
  detail.name = "Trim";
  for (const [name,mat] of Object.entries(m)) mat.name=name;
  truck.add(skin, detail);
  const doors=crewDoors(body);
  panels(body,doors);
  cab(body,doors);
  const cards=doors.finish();
  const interior=new Group();
  interior.name="Interior";
  detail.add(interior);
  const steeringWheel=cabin({...body,detail:interior});
  bed(body);
  fascia(body);
  for(const part of [skin,detail,interior,steeringWheel]) assemble(part);
  return { truck, detail, cards, steeringWheel, shell: [m.paint, m.glass, m.black], tailLightMaterial: m.tailLamp, lamps:m };
}
