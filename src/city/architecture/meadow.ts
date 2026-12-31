import {model} from "../harbor/model";
import {seeded} from "../plan";

type P=[number,number,number];
export const border={length:6.6,depth:1.25,lip:.218};

// Measured from the lawn. The soil stops below the caps and the dark
// backing is recessed so the joints stay visible from the opposite walk.
export function irisBorder(warm:boolean){
  const m=model(),rand=seeded(warm ? 811:448);
  const {length,depth,lip}=border;
  const soil=.179;
  m.box("#48372b",[0,soil/2,0],length-.068,soil,depth-.068);
  const stone=warm ? ["#947863","#b49875","#c2aa8d","#ab917d"]:["#7b7772","#aaa59d","#968e85","#b1ada3"];
  function run(sign:number,end:boolean,cap:boolean){
    const n=end ? 2:cap ? 11:14;
    const w=cap ? .184:.155;
    const span=end ? depth-2*w:length;
    const y=cap ? .133:0,h=cap ? lip-y:.126;
    let left=-span/2;
    for(let i=1;i<=n;i++){
      const right=i===n ? span/2 : (i/n-.5)*span+(rand()-.5)*.173;
      const at=(left+right)/2,face=sign*((end ? length:depth)-w)/2;
      const c=stone[Math.floor(rand()*stone.length)];
      const l=right-left-.012;
      m.box(c,[end ? face:at,y+h/2,end ? at:face],end ? w:l,h,end ? l:w);
      left=right;
    }
  }
  for(const sign of [-1,1])for(const cap of [false,true]){
    run(sign,false,cap);
    run(sign,true,cap);
  }
  // Each fan grows outwards from a crown. Fold the tips over so the
  // two faces read differently on the way to and from the front door.
  const greens=["#61823f","#7c984e","#48754f","#a4b869"];
  function fan(x:number,z:number,turn:number){
    for(let i=0;i<9;i++){
      const a=turn+i*2.4,c=Math.cos(a),s=Math.sin(a);
      const r=.09+.205*rand(),h=.39-r*.58+.09*rand();
      const blade=(u:number,v:number,y:number):P=>[x+c*u-s*v,soil+y,z+s*u+c*v];
      const a0=blade(.012,-.019,0),b0=blade(.012,.019,0);
      const a1=blade(r*.52,-.022,h*.76),b1=blade(r*.52,.022,h*.76);
      const tip=blade(r,0,h);
      m.faces(greens[i%4],[a0,b0,b1,a0,b1,a1,a1,b1,tip]);
      m.faces("#41623b",[a0,b1,b0,a0,a1,b1,a1,tip,b1]);
    }
  }
  // Pacific Coast iris, three drooping falls with a pale signal at the
  // throat, and three upright standards set between them.
  function iris(x:number,z:number,y:number,angle:number){
    const heart:P=[x,y,z];
    m.span("#608240",[x,soil,z],heart,.011);
    const purple=warm ? "#ebb142":"#8363cd",pale=warm ? "#fff0bd":"#d8c5ff";
    for(let j=0;j<3;j++){
      const a=angle+j*2*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
      const at=(r:number,t:number,h:number):P=>[x+r*c-t*s,y+h,z+r*s+t*c];
      const l=at(.044,-.031,.013),r=at(.044,.031,.013);
      const tip=at(.075,0,-.028),crest=at(.024,0,.024);
      m.faces(purple,[l,r,tip,heart,r,l,l,tip,r]);
      m.faces("#ffe48a",[heart,crest,l,heart,r,crest]);
      const base=at(.004,.036,.032),point=at(.027,.037,.072),edge=at(.037,.009,.033);
      m.faces(pale,[heart,base,point,heart,point,edge,heart,point,base,heart,edge,point]);
    }
  }
  for(let i=0;i<17;i++){
    const x=(i-8)*.363+rand()*.095-.05;
    const z=(i%2 ? .164:-.164)+(rand()-.5)*.13;
    fan(x,z,i*.53);
    if(i%4!==2)for(const side of [-1,1]){
      iris(x+.077*side,z+.047*side,soil+.352+.112*rand(),rand()*6.28);
    }
  }
  return m.finish();
}
