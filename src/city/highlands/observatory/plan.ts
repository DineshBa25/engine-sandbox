import {lodge,groundAt} from "../route";
import {rooftop} from "../floors";

export const instrument={x:8.26,z:4.15};
export const observatory={x:lodge.x+instrument.x,z:lodge.z+instrument.z,
  height:groundAt(lodge.x,lodge.z)+rooftop,heading:.47,pitch:.56,
  name:"Meridian / roof observatory",line:"Observe Saturn, Jupiter and the Moon."};

export const targets=[
  {name:"Saturn",note:"The Cassini Division separates the A and B rings."},
  {name:"Jupiter",note:"The Great Red Spot turns south of the equator."},
  {name:"Moon",note:"Bright rays fan out from Tycho in the southern highlands."},
];
