import type {Point} from "../plan";
import type {Resident} from "../people";
import type {Encounter} from "../sidewalks";
import { books, desk, distance, local, reader, store } from "./plan";
import { atDesk, atReader } from "./club";

export function bookClub(eye:Point,t:number,appear:(r:Resident)=>void,say:(e:Encounter)=>void) {
  if(distance(eye,books)<98) {
    const present=atDesk(eye);
    const sway=Math.sin(t*.93)*.08;
    appear({...local(sway,-6.614),id:99223,shirt:"#be513f",height:store.floor,facing:Math.PI/2,walking:false,
      speaking:present,look:present ? Math.atan2(-eye.x+desk.x,eye.z-books.z+6.614):.25*Math.sin(t)});
    if(present) say({...desk,name:"Nell / Central Books",book:"desk",line:"Have a minute to take a short story across the river?",
      action:"Borrow book",reply:""});
    for(const side of [-1,1]) {
      const u=side*6.354;
      for(const chair of [-1,1]) {
        const talking=(t+side*2.31)%15>11 && chair===side;
        appear({...local(u+chair*1.141,-1.612),id:99260+side*5+chair,height:store.floor,
          facing:chair>0 ? Math.PI:0,seated:true,speaking:talking,walking:false,book:true});
      }
      const place=local(u,-1.61);
      const facingLeft=side>0;
      if(distance(place,eye)<2.36) say({...place,name:facingLeft ? "Sam":"Eli",
        line:facingLeft ? "I'm trying to work out where those oars came from.":"We swap stories with the book cart across the river.",
        action:"Join table",replyName:facingLeft ? "Ina":"Kai",
        reply:facingLeft ? "I know where to find some rowers.":"Tess will always read a good mystery.",
        locals:{topic:"books",speaker:99260+side*5+side,listener:99260+side*5-side}});
      // Move along a clear aisle, stop to read both shelves, then turn.
      const clock=t+side*5,phase=(Math.sin(clock*.27)+1)/2;
      appear({...local(side*(3.43+5.481*phase),-6.17),id:99230+side,height:store.floor,
        walking:phase>.06 && phase<.94,facing:Math.atan2(-.28,side*Math.cos(clock*.27)),book:phase<.06 || phase>.94});
    }
  }
  if(distance(eye,reader)<88) {
    const turn=Math.atan2(eye.z-reader.z,eye.x-reader.x)-.284;
    appear({...reader,id:99274,dog:true,facing:.284,shirt:"#da7944",walking:false,speaking:atReader(eye),
      look:atReader(eye) ? Math.max(-1.09,Math.min(1.09,turn)):undefined});
    if(atReader(eye)) say({...reader,book:"reader",name:"Tess / Little Library",line:"Did you bring anything from Central Books?",
      action:"Talk to Tess",reply:""});
  }
}
