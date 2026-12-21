import {upper} from "../floors";
import {lodge,groundAt} from "../route";

export const chair={x:25.249,z:4.627},table={x:26.468,z:4.627},bowl={x:27.784,z:4.627};
export const level=groundAt(lodge.x,lodge.z)+upper;
export const perch=upper+1.094;
export const positions=[
  {x:bowl.x-.077,z:bowl.z-.39,angle:-1.12,color:"#ffbc26",bib:"#ffea94",kind:"Goldfinch"},
  {x:bowl.x+.356,z:bowl.z+.154,angle:2.83,color:"#528fd0",bib:"#e58848",kind:"Bluebird"},
  {x:bowl.x-.276,z:bowl.z+.285,angle:1.02,color:"#be3d32",bib:"#db653c",kind:"House finch"},
];
