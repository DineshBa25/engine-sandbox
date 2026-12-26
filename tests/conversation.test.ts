import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { ask, join, leaveChat, shopTopics, talk, type Locals } from "../src/city/conversation";
import { home } from "../src/city/plan";
import { streetSession, walkingCamera } from "../src/city/walk";
import type { createCity } from "../src/city/world";
import { match } from "../src/city/ballpark/shootout";

function table(topic:Locals["topic"]) {
  return {x:-380,z:-433,action:"Listen in",name:"Maya",replyName:"Jo",line:"Want the shady table?",
    reply:"Only if we're splitting a cinnamon roll.",locals:{topic,listener:23,speaker:25}};
}
const pose={...home.truck,x:-380,z:-431};
const topics:Locals["topic"][]=[...shopTopics,"pier","sky","park","cars","match","music"];

test("both answers at each kind of meeting lead to valid, distinct street destinations",()=>{
  for(const topic of topics) {
    const s=streetSession();
    s.pose={...pose};
    s.encounter=table(topic);
    join(s,"integra",23,[]);
    assert.equal(s.chat?.name,"Jo");
    assert.equal(s.chat?.line,s.encounter.reply);
    assert.notEqual(s.chat?.options[0].place,s.chat?.options[1].place);
    for(const i of [0,1] as const) {
      ask(s,i);
      assert.ok(!s.chat?.routed);
      const place=s.chat?.place;
      if(place==="Ballpark") {
        const [a,b]=match(23).score;
        assert.ok(s.chat?.line.includes("Alder "+a+", Rovers "+b));
      }
      if(place==="Alder Motors") assert.match(s.chat!.line,/Integra A-Spec/);
      s.action=true;
      talk(s,pose);
      assert.ok(!s.action && s.chat?.routed);
      assert.equal(s.guidance?.state.destination,place);
      s.guidance!.update(home.truck);
      assert.ok(Number.isFinite(s.guidance?.state.metres));
    }
    s.action=true;
    talk(s,pose);
    assert.ok(!s.chat && !s.action);
  }
});

test("the on-foot action joins the same pair as they swap lines, sends a route to the car and lets you walk away",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const city={blocked:()=>false,cafes:[],stadium:{decisions:[]},seconds:20} as unknown as ReturnType<typeof createCity>;
  const s=streetSession();
  const walk=walkingCamera(s,new T.PerspectiveCamera(),handlers as HTMLCanvasElement,"integra");
  s.pose={...pose};
  const step=()=>{s.action=true;walk.update(city,home.truck,.016);};
  s.encounter=table("coffee");
  step();
  s.encounter={...table("coffee"),replyName:"Maya"};
  step();
  assert.equal(s.chat?.name,"Jo");
  assert.equal(s.chat?.place,"Paws Park");
  assert.equal(s.guidance,undefined);
  step();
  assert.ok(s.chat?.routed);
  s.pose.z+=6;
  walk.update(city,home.truck,.016);
  assert.equal(s.chat,undefined);
  walk.exit();
  assert.equal(s.guidance?.state.destination,"Paws Park");
  walk.dispose();
});

test("walking out of a conversation consumes its pending action before the next encounter",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const city={blocked:()=>false,cafes:[],stadium:{decisions:[]},seconds:20} as unknown as ReturnType<typeof createCity>;
  const s=streetSession();
  const walk=walkingCamera(s,new T.PerspectiveCamera(),handlers as HTMLCanvasElement,"integra");
  s.pose={...pose};
  s.encounter=table("coffee");
  join(s,"integra",city.seconds,[]);
  ask(s,0);
  assert.ok(s.chat?.place);
  s.action=true;
  s.pose.z+=6;
  let used=0;
  s.encounter={...s.pose,name:"Next stop",line:"Push",action:"Push",reply:"",use:()=>{used++;return "Pushed";}};
  walk.update(city,home.truck,.016);
  assert.ok(!s.chat && !s.action && !s.guidance);
  assert.equal(used,0);
  s.action=true;
  walk.update(city,home.truck,.016);
  assert.equal(used,1);
  walk.dispose();
});

test("closing or changing the topic cancels a pending GPS request",()=>{
  const s=streetSession();
  s.pose={...pose};
  s.encounter=table("coffee");
  join(s,"integra",23,[]);
  ask(s,0);
  s.action=true;
  ask(s,1);
  talk(s,pose);
  assert.equal(s.guidance,undefined);
  assert.equal(s.chat?.routed,false);
  s.action=true;
  leaveChat(s);
  assert.ok(!s.chat && !s.action);
  join(s,"integra",23,[]);
  ask(s,1);
  s.action=true;
  talk(s,pose);
  assert.ok(s.chat?.routed);
  const route=s.guidance;
  s.action=true;
  leaveChat(s);
  assert.ok(!s.chat && !s.action && route===s.guidance);
});

test("leaving a chat does not change a route unless the player chooses Set GPS",()=>{
  const s=streetSession();
  s.pose={...pose};
  s.encounter=table("park");
  join(s,"miata",12,[]);
  ask(s,0);
  assert.match(s.chat!.line,/Mazda MX-5/);
  s.taxiMenu=true;
  talk(s,pose);
  assert.ok(!s.chat && !s.guidance);
});
