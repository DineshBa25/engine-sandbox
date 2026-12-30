import type {Kit} from "./kit";
import type {Layout} from "./layout";
import type {Address} from "./addresses";
import {floorPlate} from "./finishes";

// Reserve a real opening in the front wall, including the skirting. The
// reveal stays inside the margin between the room and its exterior shell.
export function entrance(k:Kit,l:Layout,a:Address){
  const {box,lit,round}=k;
  const {w,d,floor,controls,palette:{ink,wood,gold,stone,accent}}=l;
  const h=floor.height,rise=Math.min(h-.14,2.49);
  const lift=a.levels.length>1 && !floor.attic;
  const lake=floor.use==="cabin";
  const back=d+Math.min(.341,floor.depth/2-d-.047);
  const front=floor.frontage;
  if(front)k.local(front.liftX);
  if(!lake){
    const jamb=.95;
    if(!front)for(const s of [-1,1]){
      const x=s*(w+jamb)/2;
      box(stone,x,h/2,d,w-jamb,h,.11);
      box(wood,x,.098,d-.035,w-jamb,.196,.138);
      box(gold,x,.191,d-.036,w-jamb,.016,.141);
    }
    box(stone,0,(rise+h)/2,d,2*jamb,h-rise,.11);
    const depth=back-d+.272,z=back-depth/2;
    box(ink,0,rise/2,back,1.93,rise,.044);
    box(wood,0,rise,z,1.94,.055,depth);
    box(gold,0,.012,z,1.94,.036,depth);
    for(const s of [-1,1]){
      box(ink,s*jamb,rise/2,z,.106,rise,depth);
      box(gold,s*.931,rise/2,d-.197,.104,rise,.058);
      lit("#ffefcc",s*.86,rise/2,back-.044,.039,rise-.16,.043);
    }
    if(lift){
      for(let j=-2;j<=2;j++)box(j%2 ? wood:accent,j*.325,rise/2,back-.031,.314,rise-.27,.028);
      box(gold,0,1.016,back-.158,1.804,.068,.059);
      for(const s of [-1,1])box(ink,s*.732,1.016,back-.091,.071,.067,.142);
      box(ink,0,1.828,back-.063,.431,.31,.039);
      const dir=floor===a.levels[0] ? 1:-1;
      for(const s of [-1,1])lit("#ffdfa3",s*.055,1.823,back-.089,.18,.037,.024,-s*dir*.765);
      box(ink,1.987,1.27,d-.106,.216,.521,.129);
      for(const s of [-1,1]){
        round(gold,1.987,1.27+s*.093,d-.182,.127,.063,.127,0,Math.PI/2);
        round(ink,1.987,1.27+s*.093,d-.22,.082,.026,.082,0,Math.PI/2);
      }
    }else{
      for(let i=-4;i<=4;i++)box(wood,i*.19,rise*.5,back-.035,.161,rise-.129,.043);
      box(ink,0,1.56,back-.071,.587,.245,.026);
      lit("#ffe6ac",0,1.56,back-.095,.322,.033,.031);
      for(const s of [-1,1])lit("#ffe6ac",.124,1.56+s*.041,back-.095,.133,.03,.033,s*.717);
    }
  }
  // Both leaves, pulls and inset panels follow a single track.
  for(const s of [-1,1]){
    if(controls)k.track(s*.91,0,()=>controls.exit.travel);
    const x=.444*s;
    if(lake){
      for(const u of [.051,.89])box(wood,u*s,rise/2,d-.222,.093,rise,.12);
      for(const y of [.86,1.89,rise])box(wood,.47*s,y,d-.232,.886,.084,.13);
    }else box(lift ? "#84969c":accent,x,rise/2,d-.231,.887,rise-.071,.051);
    if(lift){
      box("#586969",s*.041,rise/2,d-.264,.043,rise-.071,.016);
      box(gold,s*.079,rise/2,d-.264,.014,rise-.071,.016);
    }else{
      for(let i=0;i<(lake ? 2:5);i++)box(wood,x,.32+i*.382,d-.267,.704,.336,.032);
      box(gold,.124*s,1.079,d-.322,.043,.61,.079);
    }
    k.track();
  }
  lit("#ffefc4",0,rise-.049,d-.143,1.78,.042,.062);
  if(a.levels.length>1)floorPlate(k,l,a,front ? 1.37:-Math.min(2.18,w-.29));
  if(front)k.local();
}
