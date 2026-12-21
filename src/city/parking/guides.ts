import {lane,run,rise,turn,rampFall,hasWash} from "./sites";
import {charcoal,sand,ivory,gold,type Kit} from "./kit";

type Point=[number,number,number];

export function header({b,lit,sign,g}:Kit,u:number,v:number,y:number,d:number,title:string) {
  const z=u+d*.124;
  for(const s of [-1,1]){
    const side=v+s*(lane-.086);
    b.box(charcoal,[z,y+1.966,side],.317,3.932,.239);
    for(let j=0;j<6;j++)b.box(gold,[z,y+.314+j*.316,side],.334,.133,.253);
    lit.box(ivory,[z+d*.165,y+2.53,side],.039,.762,.124);
  }
  b.box(charcoal,[z,y+3.701,v],.304,.719,8.11);
  b.box(g.accent,[z+d*.157,y+3.361,v],.028,.074,7.98);
  sign(z+d*.179,y+3.715,v,3.8,.595,d*Math.PI/2,title);
  for(const s of [-1,1]){
    const x=z+d*.177;
    const point:Point=[x,y+3.524,v+s*2.726];
    for(const k of [-1,1])lit.span("#65ffae",point,[x,y+3.84,v+s*2.726+.31*k],.088);
  }
}

// The same U-shaped turn serves descending and returning traffic. Keep the
// centreline broken and put arrows on opposite sides of it for each lane.
export function hairpin({b}:Kit,d:number) {
  const x=d>0 ? run+3:-3;
  const at=(a:number,r:number,y=.019):Point=>[x+d*r*Math.sin(a),y,turn/2-d*r*Math.cos(a)];
  for(let j=0;j<36;j++) {
    const a=Math.PI*j/36,t=Math.PI*(j+1)/36;
    if(j%3!==2)b.faces(gold,[at(a,7.947),at(t,7.947),at(a,8.053),at(t,7.947),at(a,8.053),at(t,8.053)]);
    if(j%3!==1)continue;
    for(const s of [-1,1]){
      const radius=8-1.87*s;
      const back=a-s*.018,front=a+s*.075;
      b.faces(s>0 ? ivory:sand,[at(front,radius),at(back,radius-.44),at(back,radius+.44)]);
    }
  }
}

export function guides(k:Kit) {
  const {b,lit,level,g,sign}=k;
  const d=level%2 ? 1:-1;
  const start=d>0 ? 0:run,landing=run-start,v=d>0 ? 0:turn;
  if(level<g.levels)hairpin(k,d);
  header(k,landing,v,0,d,level===1 ? "EXIT    /    STREET":"UP    /    B"+(level-1));
  if(level>1)header(k,start,v,rise,-d,hasWash(g,level) ? "B2   /   AUTO WASH":"DOWN    /    B"+level);
  for(const s of [-1,1]){
    const z=v+s*(lane-.04);
    for(let i=0;i<run;i++){
      const at=(t:number,h:number):Point=>[start+d*t,rise-rampFall(t)+h,z];
      b.span(g.accent,at(i,1.061),at(i+1,1.061),.101);
      if(i%4!==2)continue;
      lit.span(ivory,at(i,1.32),at(i,2.33),.049);
    }
    if(g.private)continue;
    const wall=z+s*.261;
    const panorama=(n:number,y:number)=>{
      b.box(charcoal,[run/2,y+2.141,wall],9.134,2.62,.188);
      sign(run/2,y+2.141,wall+s*.106,8.971,2.477,s>0 ? 0:Math.PI,"","",g.accent,n);
      lit.box(ivory,[run/2,y+3.518,wall+s*.114],9.106,.057,.141);
    };
    panorama(level,0);
    if(level>1)panorama(level-1,rise);
    for(const x of [5.24,20.76]){
      b.box(charcoal,[x,2.281,wall],5.323,1.215,.129);
      sign(x,2.281,wall+s*.074,5.192,1.131,s>0 ? 0:Math.PI,
        g.name.toUpperCase(),"B"+level+"    /    "+(s>0 ? "LIFT   +   PAY":"PARKING"));
    }
    if(level>1){
      b.box(g.accent,[run/2,rise+.581,wall],run,.415,.106);
      for(let j=0;j<10;j++) {
        const x=1.02+j*2.648;
        const top:Point=[x+.28*d,rise+.581,wall+s*.063];
        for(const a of [-1,1])b.span(sand,top,[x,rise+.581+a*.143,wall+s*.063],.062);
      }
    }
  }
}
