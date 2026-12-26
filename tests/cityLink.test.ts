import {test} from "node:test";
import assert from "node:assert/strict";
import {setting} from "../src/city/setting";

test("a city link previews time and weather without replacing saved preferences",()=>{
  const stored=new Map([["light","Sunset"],["sky","Fog"]]);
  const tab=new EventTarget();
  const address=new URL("https://example.test/?city&vehicle=sierra&time=night&weather=RAIN");
  Object.assign(globalThis,{window:tab,location:address,history:{
    replaceState:(_:unknown,__:unknown,to:URL)=>{address.href=to.href;}
  },localStorage:{
    getItem:(k:string)=>stored.get(k),
    setItem:(k:string,v:string)=>stored.set(k,v)
  }});
  const light=setting("light",["Day","Sunset","Night"] as const,"time");
  const sky=setting("sky",["Clear","Rain","Fog"] as const,"weather");
  assert.equal(light.get(),"Night");
  assert.equal(sky.get(),"Rain");
  const off=light.watch(()=>{});
  const sync=()=>tab.dispatchEvent(Object.assign(new Event("storage"),{key:"light"}));
  sync();
  assert.equal(light.get(),"Night");
  assert.equal(stored.get("light"),"Sunset");
  light.set("Day");
  assert.equal(stored.get("light"),"Day");
  assert.ok(!address.searchParams.has("time"));
  assert.equal(address.searchParams.get("weather"),"RAIN");
  assert.equal(address.searchParams.get("vehicle"),"sierra");
  assert.equal(stored.get("sky"),"Fog");
  stored.set("light","Sunset");
  sync();
  assert.equal(light.get(),"Sunset");
  off();
  address.search="?city&time=midnight";
  assert.equal(setting("light",["Day","Sunset","Night"],"time").get(),"Sunset");
  address.search="?time=Night";
  assert.equal(setting("light",["Day","Sunset","Night"],"time").get(),"Sunset");
});
