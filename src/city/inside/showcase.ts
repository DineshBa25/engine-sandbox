import type {Kit} from "./kit";
import type {Layout} from "./layout";

export const windowJamb=4.98;

// Mount the displays in the sill recess so nothing projects into the
// walkable floor. Both the street view and the occupied room use this kit.
export function display(k:Kit,l:Layout){
  const {w,d,floor,palette:{gold,ink,rust,wood,stone}}=l;
  // Both markets retain their street display meshes while the room is
  // occupied, so the shopper sees the very same stock from behind.
  if(floor.use==="produce")return;
  const pitch=(w-.24-windowJamb)/3;
  const library=floor.use==="library";
  const z=d+(floor.depth/2-d-.18)/2;
  const colors=[rust,"#953534",ink,"#467c65","#d78a36",stone,"#447184"];
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const x=side*(windowJamb+(i+.5)*pitch);
    const sill=library ? .21:.76;
    k.box(wood,x,.482,z,pitch-.46,.127,sill);
    k.box(gold,x,.53,z,pitch-.39,.032,sill+.021);
    for(const sign of [-1,1]){
      const u=x+sign*pitch*.23;
      if(library){
        // Stagger the spines between pairs of face-out titles.
        const offset=side>0 ? i+2:i;
        for(let j=0;j<8;j++){
          const h=.238+.022*((j*17+offset)%6);
          k.box(colors[(j*3+offset)%7],u+sign*(j*.058-.38),.546+h/2,z,.052,h,.172);
          k.box(gold,u+sign*(j*.058-.38),.635,z+.088,.045,.016,.011);
        }
        const v=u+sign*.288;
        k.box(ink,v,.576,z,.366,.06,.205);
        k.box(colors[(offset+(sign<0 ? 3:5))%7],v,.796,z,.296,.388,.089);
        k.box(stone,v,.904,z+.047,.208,.047,.014);
        k.box(gold,v,.757,z+.047,.114,.103,.013);
      }else{
        k.round(ink,u,.582,z,.337,.071,.337);
        k.round(gold,u,.793,z,.058,.516,.058);
        for(const y of [1.042,1.426])k.round(gold,u,y,z,.469,.043,.469);
        k.lit("#ffdeac",u,1.234,z,.326,.352,.326,0,0,Math.PI/4);
      }
      // Narrow pendants sit high enough to leave a clear view out.
      const drop=library ? .68:.48;
      k.box(ink,u,2.86-drop/2,z,.025,drop,.025);
      k.box(gold,u,2.86-drop,z,.503,.067,sill);
      k.lit("#fff1cd",u,2.803-drop,z,.434,.069,sill*.87);
    }
  }
}
