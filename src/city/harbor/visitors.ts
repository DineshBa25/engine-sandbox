import { pier, harbor, type Pose } from "../plan";
import type { Resident } from "../people";
import type { Encounter } from "../sidewalks";
import { boarding, atGate } from "./ride";
import { coffeeStand, fishStand, ticketStand } from "./boardwalk";
import type { chowderCounter } from "./chowder";

// Each promenade has two counter-rotating circuits around its kiosk. Stagger
// the groups but keep speed constant within a lane so they can't catch up.
export function stroller(i:number,time:number):Resident {
  const side=i%2 ? 1:-1;
  const outer=(i%4)<2;
  const velocity=(outer ? .071:-.088)*(side===1 ? 1.06:1);
  const a=time*velocity+Math.floor(i/4)*Math.PI/4+side*.29+(outer ? .34:0);
  const u=outer ? 10:7.42,v=outer ? 16:13.46;
  const x=pier.x+side*(12.4+Math.cos(a)*u);
  const z=harbor-22+Math.sin(a)*v;
  return {id:77000+i,x,z,height:pier.deck,
    facing:Math.atan2(velocity*Math.cos(a)*v,-velocity*side*Math.sin(a)*u),
    walking:true,dog:i%9===0,coffee:i%3===1 && i%9!==0};
}

export function visitors(eye:Pose,time:number,appear:(person:Resident)=>void,say:(event:Encounter)=>void,
  chowder?:ReturnType<typeof chowderCounter>) {
  if (Math.abs(eye.x-pier.x)>119 || Math.abs(eye.z-pier.wheelZ)>149) return;
  const height=pier.deck;
  const queue=[coffeeStand,fishStand,ticketStand];
  for(const [i,p] of queue.entries()) {
    const reach=i===1 ? chowder?.reach??0:0;
    appear({...p,z:p.z+.055+reach*.172,id:76001+i*11,height:height+.17,walking:false,
      facing:Math.PI/2,sheltered:true,speaking:!reach,barista:i===0,drink:i===0 ? "bay":undefined,
      cook:i===1 ? reach:undefined});
    const x=p.x,z=p.z+1.75;
    if (i===0) say({x,z,cafe:"bay",name:"Alder Coffee",line:"Something hot for the sea breeze?",
      action:"Order coffee",reply:"One Bay Blend. Mind the gulls!"});
    if (i===1) {
      const order=chowder?.offer(eye);
      if(order)say(order);
    }
    if (i===2) say({x,z,name:"Wheel attendant",line:"Looking to ride the Eye?",
      action:"Ask about boarding",reply:"Follow the red rails on your right. One lap takes just under two minutes."});
  }
  for(let i=0;i<32;i++) appear(stroller(i,time));
  for(const side of [-1,1]) for(let i=0;i<5;i++) {
    const x=pier.x+side*26,z=harbor-11-i*18;
    for(const f of [-1,1]) appear({x,z:z+f*.72,id:78000+side*30+i*7+f,walking:false,seated:true,
      facing:(side<0 ? 0:Math.PI)+side*f*.57,height,speaking:Math.sin(time*1.4+i)*f>0,coffee:i%2===0});
    const pair=78000+side*30+i*7;
    say({x:x-side*.5,z,name:"On the boardwalk",action:"Listen in",
      replyName:["Tess","Ray","Nick","Mari","Cam"][i],
      locals:{topic:"pier",speaker:pair-1,listener:pair+1},
      line:["I thought they'd cancelled the ferry.","We saw a seal by the pilings.","You can see the airfield from up there.", "The tide is turning.","Did you get a picture?"][i],
      reply:["Not on Saturdays. Let's catch the next one.","That's who keeps taking my bait!","And the red bridge, just past the towers.","We'd better go and tie up the skiff.","Just my thumb. Let's go around again."][i]});
  }
  for(let i=0;i<8;i++) {
    const a=i*Math.PI*.25+time*.052;
    appear({id:79000+i,walking:true,x:pier.x+Math.sin(a)*21,z:harbor-85+Math.cos(a)*8,
      facing:Math.atan2(-8*Math.sin(a),21*Math.cos(a)),height,dog:i===0,coffee:i%3===2});
  }
  if (atGate(eye)) say({...boarding,ride:true,name:"Alder Eye",action:"Ride the wheel",
    line:"One lap over Port Alder. Board the next cabin?",reply:""});
}
