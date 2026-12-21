import assert from "node:assert/strict";
import {test} from "node:test";
import * as T from "three";
import {harbor, home, soundPier, inWater, onBoardwalk, onSoundPier, walkableShore} from "../src/city/plan";
import {scenery} from "../src/city/scenery";
import {waterfront} from "../src/city/waterfront";
import {sidewalks} from "../src/city/sidewalks";
import {audience, counter, encore, period, setAt, stage, tracks, validCue, type Cue} from "../src/city/festival/show";
import {festivalGuests} from "../src/city/festival/visitors";
import {bandSound} from "../src/city/festival/music";
import {dogPosition} from "../src/city/people";
import {directions} from "../src/city/navigation";
import {streetSession, walkingCamera} from "../src/city/walk";
import type {createCity} from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{window:handlers,document:{createElement:()=>({getContext:()=>brush})}});
const city=scenery(new T.Group());
const life=sidewalks(city);
const animate=waterfront(city);
city.finish();
const driver={...home.truck,...soundPier};
const eye={...driver,...audience};

test("the Sound Pier route ends in the correct lane and only people can enter the venue",()=>{
  const route=directions(soundPier.name);
  route.update(home.truck);
  assert.ok(route.state.metres>0);
  route.update(driver);
  assert.equal(route.state.instruction,"Arrived");
  for(let z=harbor+3;z>=audience.z;z-=.1) {
    assert.ok(walkableShore(driver.x,z));
    assert.ok(!city.solids.blocked(driver.x,z,0,.4));
  }
  assert.ok(inWater(eye.x,eye.z) && onSoundPier(eye.x,eye.z) && !onBoardwalk(eye.x,eye.z));
  assert.ok(!walkableShore(driver.x,harbor-100) && !walkableShore(driver.x-32,eye.z));
  assert.ok(city.solids.blocked(stage.x,stage.z,0,.39));
});

test("guest circuits, dogs and dancers clear the stalls, desk, tables and each other",()=>{
  for(let t=0;t<136;t+=.31) {
    const guests:{x:number;z:number}[]=[];
    festivalGuests(eye,setAt(t),t,p=>{
      if(!p.walking && p.act!=="dance") return;
      for(const body of p.dog ? [p,dogPosition(p,t)]:[p]) {
        assert.ok(walkableShore(body.x,body.z));
        assert.ok(!city.solids.blocked(body.x,body.z,0,.37));
        for(const v of guests) assert.ok((body.x-v.x)**2+(body.z-v.z)**2>.45);
        guests.push(body);
      }
    },()=>{});
    assert.equal(guests.length,82);
  }
});

test("the entrance, band requests and coffee work through normal walking actions",()=>{
  const session=streetSession();
  const walk=walkingCamera(session,new T.PerspectiveCamera(),handlers as HTMLCanvasElement);
  let cue:Cue|undefined;
  const world={cafes:[{x:-200,z:30,side:1}],seconds:17,blocked:city.solids.blocked,serve(){},
    encore(){cue=encore(17,cue);return tracks[cue.track].title;}} as unknown as ReturnType<typeof createCity>;
  assert.ok(walk.enter(world,driver));
  const step=()=>{
    session.encounter=life.update(session.pose!,17,driver,true,{broadcast:setAt(17,cue)});
    session.action=true;
    walk.update(world,driver,.016);
    return session.encounter;
  };
  assert.equal(step()?.show,"enter");
  assert.equal(session.pose!.z,audience.z);
  assert.equal(step()?.show,"cue");
  assert.deepEqual(cue,{start:17,track:1});
  assert.equal(step()?.show,"watch");
  assert.equal(cue?.track,1);
  Object.assign(session.pose!,counter);
  assert.equal(step()?.cafe,"sound");
  assert.ok(session.brewing);
  session.pending!.ready=0;
  step();
  assert.ok(session.carrying && session.drink==="sound");
  walk.dispose();
});

test("same absolute score and burst windows survive jumps between cameras",()=>{
  const fx=city.world.getObjectByName("Sound Pier / fireworks")!;
  const cue=encore(51.725);
  assert.ok(validCue(cue,52));
  for(const bad of [{...cue,start:53},{...cue,start:NaN},{...cue,track:.25},{...cue,track:tracks.length}])
    assert.ok(!validCue(bad,52));
  for(const t of [0,2,3,13.4,24,35,113,3,6]) {
    const seconds=cue.start+t;
    const set=setAt(seconds,cue,false);
    animate(seconds,set);
    assert.equal(fx.visible,t>1 && t<14);
    assert.equal(set.index,(2+Math.floor(t/period))%tracks.length);
    assert.equal(set.burst,t<period);
    assert.ok(setAt(seconds,cue,true).burst);
  }
});

test("the stage audio is local and never replays a backlog of missed beats",()=>{
  const notes:number[]=[];
  const play=bandSound((_t,hz)=>notes.push(hz));
  play(home.truck,setAt(0));
  assert.equal(notes.length,0);
  play(eye,setAt(0));
  const first=notes.length;
  assert.ok(first>0);
  play(eye,setAt(.18));
  assert.equal(notes.length,first);
  play(eye,setAt(17));
  assert.ok(notes.length>first && notes.length<first+7);
});

test("a car across town receives the same live notes without the local firework sounds",()=>{
  const notes:number[]=[],radio:number[]=[];
  const set=setAt(12,undefined,true);
  bandSound((_t,hz)=>notes.push(hz))(eye,set);
  bandSound((_t,hz)=>radio.push(hz))(home.truck,set,true);
  assert.deepEqual(notes.slice(-2),[130,470]);
  assert.deepEqual(radio,notes.slice(0,-2));
  assert.ok(radio.length>1);
});
