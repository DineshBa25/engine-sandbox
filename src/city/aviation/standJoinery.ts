import * as T from "three";
import type {Batch} from "./bayPavement";

// Each side can be seen from the visitor bay or the picnic arbor. Fit the
// signs between the two corner posts, inside the original canvas overhang.
export const board={x:1.692,y:1.892,z:-.066,w:1.024,h:.466};
export const badge={x:1.748,y:.463,z:-.09,r:.265};
export const signBulb={x:1.793,y:2.27,z:board.z};
export const signGlass="#ffe5aa";

export function standJoinery(b:Batch){
  const timber="#765138",cream="#ffe8b8",copper="#ae6444",iron="#35413e";
  for(const s of [-1,1]){
    const block=(color:string,x:number,y:number,z:number,d:number,h:number,w:number)=>
      b.box(color,[x*s,y,z],d,h,w);
    const boss=(tint:string,x:number,y:number,z:number,r:number,d:number,edges=8)=>
      b.addOwned(new T.CylinderGeometry(r,r,d,edges).rotateZ(Math.PI/2),tint,[x*s,y,z]);
    // A recessed tongue-and-groove end. All the end grain is covered
    // by the stiles and sill, with brass pegs over the mortises.
    for(let j=-3;j<=3;j++)block(j%2 ? "#9c3324":"#b2402c",1.693,.449,-.09+.158*j,.038,.809,.152);
    for(const d of [-1,1]){
      block(timber,1.712,.462,-.09+.608*d,.068,.836,.135);
      block(cream,1.729,.458+.39*d,-.09,.065,.08,1.36);
      for(const a of [-1,1]){
        b.span("#a87143",[s*1.713,.461,-.09],[s*1.713,.462+.34*a,-.09+.526*d],.047);
        boss("#eeb668",1.751,.462+.317*a,-.09+.608*d,.014,.016);
      }
    }
    boss(timber,1.713,badge.y,badge.z,badge.r+.02,.056,32);
    boss("#d69e58",1.736,badge.y,badge.z,badge.r+.01,.017,32);

    // The enamel panel hangs in an oak surround. The curved copper
    // shade aims at the sign and stops below the eave.
    block(timber,1.651,board.y,board.z,.068,board.h+.055,board.w+.05);
    for(const d of [-1,1]){
      block("#c18b54",1.679,board.y+d*(board.h/2+.017),board.z,.037,.032,board.w+.085);
      block(iron,1.628,2.211,board.z+d*.361,.047,.152,.042);
      boss(copper,1.696,board.y+.246,board.z+d*.361,.014,.011);
    }
    block(iron,1.727,2.384,board.z,.24,.038,.04);
    block(iron,signBulb.x,2.337,board.z,.031,.106,.035);
    b.addOwned(new T.CylinderGeometry(.044,.109,.062,16),copper,[s*signBulb.x,2.31,board.z]);
    b.addOwned(new T.CylinderGeometry(.075,.075,.013,16),signGlass,[s*signBulb.x,signBulb.y,board.z]);
    // The two rafters and ridge block close the gap below the canvas.
    for(const d of [-1,1])
      b.span(timber,[1.61*s,2.749,-.11+1.094*d],[1.61*s,3.09,-.11],.083);
    block("#c18b54",1.61,2.722,-.11,.091,.691,.084);
    block(cream,1.61,2.674,-.11,.091,.071,1.98);
    for(const z of [-.68,.548]){
      block(iron,1.61,1.026,z,.155,.069,.155);
      block(iron,1.61,2.418,z,.155,.064,.155);
    }
  }
  b.box(timber,[0,3.087,-.11],3.747,.072,.074);
  // Narrow piping protects the edge of the worktop.
  b.box(cream,[0,.948,-.981],3.655,.021,.009);
  for(const s of [-1,1])b.box(cream,[1.826*s,.948,-.18],.009,.021,1.6);
}
