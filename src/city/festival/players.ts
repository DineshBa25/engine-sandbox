import type { Characters } from "../residents/geometry";
export type Act="vocals"|"guitar"|"dance"|"drums"|"keys"|"upright"|"clubDrums"|"grand";
const ink="#1b1823",gold="#ebad46",metal="#b8beca",red="#bd4936",white="#fff8de";

// Instruments and contact points are in the same local frame as each
// performer (+X forward). Keep the hands attached as the player moves.
export function perform(model:Characters,act:Act,beat:number,hip:number,id:number) {
  const {limb,part,box,ball,tube}=model;
  if(act==="guitar") {
    const h=hip+.161;
    part(ball,red,.225,h,.172,.145,.449,.422);
    part(ball,red,.225,h+.032,-.069,.141,.339,.33);
    part(ball,white,.289,h+.06,.068,.034,.213,.265);
    limb(ink,.235,h,.168,.235,h+.245,-.769,.092);
    limb(gold,.234,h+.232,-.698,.234,h+.296,-.874,.11);
    for(let i=0;i<3;i++) limb(white,.296,h-.024+i*.025,.24,.285,h+.219+i*.025,-.74,.006);
    for(let i=0;i<6;i++) part(ball,metal,.23,h+.282-i*.008,-.855+.025*i,.067,.18,.024);
    limb(ink,.22,h,.29,.039,hip+.53,-.144,.044);
  } else if(act==="drums") {
    part(tube,ink,0,.48,0,.41,.106,.41);
    part(tube,metal,0,.23,0,.072,.46,.072);
    part(tube,red,.788,.354,0,.705,.463,.705,Math.PI/2);
    part(tube,white,1.033,.354,0,.678,.036,.678,Math.PI/2);
    for(const s of [-1,1]) {
      part(tube,red,.522,.748,s*.267,.356,.175,.356);
      part(tube,white,.522,.839,s*.267,.366,.023,.366);
      part(tube,metal,.346,.585,s*.637,.031,1.17,.031);
      part(tube,gold,.346,1.166,s*.637,.47,.029,.47);
    }
  } else if(act==="keys") {
    part(box,ink,.401,1.023,0,.405,.16,1.49);
    for(let i=-16;i<=16;i++) {
      part(box,white,.348,1.105,i*.042,.236,.034,.04);
      if(i%7!==0 && i%7!==-4 && i%7!==3) part(box,ink,.406,1.14,i*.042-.021,.127,.036,.024);
    }
    for(const s of [-1,1]) limb(ink,.4,0,s*.541,.4,1,-s*.541,.059);
  }
  return (s:number)=>{
    const swing=Math.sin(beat+s*Math.PI/2);
    switch(act) {
      case "guitar": return s>0 ? [.331,hip+.174+.099*Math.sin(beat*2),.14]:
        [.256,hip+.292,-.435+.081*Math.sin(beat*.25)];
      case "keys": return [.313,1.162+.025*swing,s*.213+.078*Math.sin(beat*.5)];
      case "grand": return [.414,.851+.018*swing,s*.187+.064*Math.sin(beat*.5)];
      case "upright": return [.39,s>0 ? .913+.051*swing:1.515+.139*Math.sin(beat*.473),-.143];
      case "clubDrums": {
        const y=.973+swing*.123;
        limb(white,.254,y,s*.227,.658,y+.156+.217*swing,s*.264,.018);
        return [.254,y,s*.227];
      }
      case "drums": {
        const y=1.016+swing*.104;
        limb(white,.23,y,s*.237,.576,y+.097+.164*swing,s*.286,.021);
        return [.23,y,s*.237];
      }
      case "vocals": {
        if(s>0) {
          limb(ink,.311,hip+.502,.134,.186,hip+.662,.029,.057);
          part(ball,metal,.179,hip+.671,.029,.082,.091,.089);
          return [.269,hip+.553,.109];
        }
        return [.35,hip+.441+.212*Math.sin(beat*.25),-.32];
      }
      case "dance": {
        const high=id%4===0 || Math.sin(beat/8+id+s)>.25;
        return [.24+.089*swing,hip+(high ? .803:.363)+.143*swing,s*(.319+.086*Math.sin(beat*.5+id))];
      }
    }
  };
}
