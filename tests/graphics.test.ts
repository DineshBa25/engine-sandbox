import {test} from "node:test";
import assert from "node:assert/strict";
import {graphicsPaused, watchGraphics} from "../src/components/graphics";

test("only loss of the active canvas pauses the session and only its restoration resumes it",()=>{
  const root=new EventTarget(), canvas=new EventTarget(), other=new EventTarget();
  const changes:boolean[]=[];
  const dispose=watchGraphics(root,target=>target===canvas,paused=>changes.push(paused));
  const send=(type:string,target:EventTarget)=>{
    const event=new Event("webglcontext"+type,{cancelable:true});
    Object.defineProperty(event,"target",{value:target});
    root.dispatchEvent(event);
    return event.defaultPrevented;
  };
  assert.equal(send("lost",other),false);
  assert.equal(graphicsPaused(),false);
  assert.equal(send("lost",canvas),true);
  assert.equal(graphicsPaused(),true);
  send("lost",canvas);
  send("restored",other);
  assert.deepEqual(changes,[true]);
  send("restored",canvas);
  assert.equal(graphicsPaused(),false);
  assert.deepEqual(changes,[true,false]);
  send("lost",canvas);
  dispose();
  assert.equal(graphicsPaused(),false);
  send("lost",canvas);
  assert.deepEqual(changes,[true,false,true]);
  assert.equal(graphicsPaused(),false);
});
