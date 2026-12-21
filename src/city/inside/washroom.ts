import type {Kit} from "./kit";
import type {Bay,Layout} from "./layout";

// The clear strip in front of the basin is part of the room, not the
// collision envelope. Keep plumbing against the same wet wall.
export function bathroom(k:Kit,plan:Layout,b:Bay){
  const {box,ball,padded,round,glass,lit}=k;
  const {ink,wood,gold,stone,rust}=plan.palette;
  const porcelain="#fffcf4",mirror="#87a9b2";
  k.local(b.x,b.z,0,b.w/3.4,b.d/1.58);
  box(ink,0,.023,.462,3.39,.035,2.44);
  box(ink,0,1.126,-.72,3.396,2.26,.069);
  for(let j=0;j<9;j++)for(let i=0;i<11;i++){
    const c=j<4 ? wood:(j+i)%6 ? ink:rust;
    box(c,(i-5)*.305,.14+j*.25,-.673,.298,.242,.033);
  }
  for(let s=-1;s<=1;s++)for(let i=-2;i<=2;i++)
    box(stone,i*.623,.049,.489+s*.776,.602,.019,.762);
  // Brass-trimmed shower screen, riser, controls and rain head.
  box(porcelain,-1.087,.097,-.009,1.082,.144,1.343);
  round(ink,-1.089,.17,.143,.143,.009,.143);
  glass(mirror,-.531,1.119,-.047,.036,2.047,1.309);
  for(const s of [-1,1])box(gold,-.532,1.124,-.047+s*.641,.041,2.051,.048);
  round(gold,-1.061,1.489,-.567,.044,1.281,.044);
  box(gold,-1.061,2.126,-.303,.044,.044,.564);
  round(gold,-1.061,2.093,-.045,.386,.061,.386);
  box(gold,-1.061,.982,-.504,.381,.049,.083);
  for(const s of [-1,1])box(porcelain,-1.061+s*.164,.982,-.449,.072,.091,.082);
  // Floating vanity, framed mirror, sconce, basin and mixer.
  padded(wood,.099,.543,-.342,1.007,.584,.597);
  for(const y of [.425,.679]){
    box(stone,.099,y,-.024,.96,.234,.039);
    box(gold,.099,y,.008,.336,.024,.028);
  }
  box(porcelain,.099,.862,-.331,1.088,.064,.696);
  ball(porcelain,.099,.919,-.241,.673,.232,.422);
  ball("#b4c1be",.099,.994,-.241,.589,.106,.36);
  round(gold,.099,1.041,-.521,.041,.303,.041);
  box(gold,.099,1.198,-.441,.048,.039,.181);
  padded(gold,.099,1.669,-.604,.912,.86,.058);
  padded(mirror,.099,1.669,-.563,.869,.818,.036);
  lit("#fff5d4",.099,2.149,-.539,.959,.058,.143);
  padded(porcelain,1.133,.573,-.482,.565,.71,.236);
  box(gold,1.133,.94,-.476,.137,.022,.064);
  round(porcelain,1.133,.219,-.139,.383,.406,.558);
  padded(porcelain,1.133,.452,-.132,.527,.119,.713);
  box(gold,1.138,1.649,-.536,.786,.046,.053);
  for(const s of [-1,1]){
    padded(s<0 ? rust:stone,1.138+.186*s,1.43,-.516,.334,.498,.098);
    box(gold,1.138+.186*s,1.245,-.464,.326,.018,.012);
  }
}
