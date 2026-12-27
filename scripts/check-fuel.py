"""Enter Alder Fuel from Library Street, drive to a pump and test the interlock."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

views = runpy.run_path(str(Path(__file__).with_name("check-city-shading.py")))
DRIVER = """
window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
const send=BroadcastChannel.prototype.postMessage;
BroadcastChannel.prototype.postMessage=function(data){
  if(data?.vehicle==="truck")window.locationOnRoad=data.pose;
  return send.call(this,data);
};
window.beginRoad=async()=>{
  clock=(Math.ceil(performance.now()/1000)+1)*1000;
  performance.now=()=>clock;
  await tickRoad(3);
};
window.tickRoad=n=>advanceGraphics([n,50,false]);
window.positionAndSpeed=()=>[locationOnRoad.x,locationOnRoad.z,car.vehicleSpeed,car.running];
"""


def check(browser, args, model):
    page = browser.new_page(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(views["layout"]["DRIVER"] + views["quality"]["PROBE"] + views["CLOCK"] + DRIVER)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}")
    page.locator(".road-wheel").wait_for(state="visible")
    page.evaluate("stepFrame()")
    page.evaluate("beginRoad()")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()

    def step(n):
        page.evaluate("tickRoad", n)
        return page.evaluate("positionAndSpeed()")

    def stop():
        page.keyboard.down("s")
        p = step(32)
        page.keyboard.up("s")
        assert p[2] < .05, p
        return p

    tap("Open city map")
    tap("Fast travel")
    page.locator("button.club-stop", has_text="Alder Fuel").tap()
    page.evaluate("settle()")
    assert not page.locator(".city-map.expanded,.route-cue").count()
    origin=step(4)
    print(model,"arrived",origin,page.evaluate("performance.now()"),errors[:2],flush=True)
    assert abs(origin[0]+1025)<.01 and abs(origin[1]+297.8)<.01
    tap("Start engine")
    p=step(35)
    # Follow the signed lane toward the first pair of dispensers.
    page.keyboard.down("w")
    for i in range(150):
        p=step(2)
        if p[2]>4 or p[0]<-1045:
            break
    page.keyboard.up("w")
    for i in range(85):
        p=step(3)
        if p[0]<-1047.6 or p[2]<.05:
            break
    p=stop()
    print(model,"at pump",p,flush=True)
    assert abs(p[0]+1049)<3.3 and abs(p[1]+297.8)<.1 and p[3],p
    note=page.locator(".street-actions .parking-pass")
    page.get_by_text("Turn engine off",exact=True).wait_for(timeout=5000)
    assert note.is_disabled()
    tap("Stop engine")
    step(8)
    page.get_by_role("button", name="Refuel").wait_for(timeout=5000)
    print(model,note.inner_text(),flush=True)
    await_label = lambda value: page.wait_for_function(
        "value=>document.querySelector('.parking-pass')?.textContent.includes(value)",arg=value,polling=80,timeout=8000)
    key="port-alder.fuel.v1."+model
    read=lambda:float(page.evaluate("key=>localStorage.getItem(key)",key))
    note.tap()
    step(40)
    await_label("Stop · ")
    litres=read()
    print(model, "dispensing",litres,note.inner_text(),flush=True)
    if args.capture:
        page.evaluate("streetFrame()")
        page.screenshot(path=args.capture/f"{model}-pump.png")
    page.keyboard.press("e")
    step(8)
    await_label("Resume")
    at_stop=read()
    assert at_stop>=litres and at_stop-litres<.2
    step(10)
    assert read()==at_stop
    note.tap()
    step(20)
    assert read()>at_stop+.45
    page.keyboard.down("s")
    step(4)
    tap("Start engine")
    restarted=step(25)
    print(model,"restart",restarted,flush=True)
    assert restarted[3] and restarted[2]<.05
    await_label("Turn engine off")
    after=read()
    step(10)
    assert read()==after
    page.keyboard.up("s")
    print(model,"restart stopped pump",after,flush=True)
    tap("Stop engine")
    step(8)
    parked=step(2)
    assert not parked[3]
    tap("Walk")
    step(8)
    # Walking away flushes the fuel used during the restart. Until this
    # change of bay, small amounts of idle consumption stay in memory.
    at_exit=read()
    assert 0<=after-at_exit<=.05,(after,at_exit)
    prompt=page.locator(".walk-prompt")
    def door(action):
        if args.capture:
            page.evaluate("streetFrame()")
            page.screenshot(path=args.capture/f"{model}-{action.lower()}-door.png")
        prompt.wait_for(timeout=8000)
        name="GMC Sierra 1500" if model=="sierra" else "Acura Integra"
        assert "Driver door" in prompt.inner_text() and name in prompt.inner_text(),prompt.inner_text()
        prompt.locator("button",has_text=action+" door").tap(timeout=8000)
        step(24)
    door("Open")
    door("Close")
    assert "Open door" in prompt.inner_text()
    tap("Back to car")
    back=step(12)
    page.get_by_role("button",name="Refuel").wait_for(timeout=8000)
    assert not back[3] and abs(parked[0]-back[0])<.01 and abs(parked[1]-back[1])<.01
    assert read()==at_exit,(at_exit,read())
    print(model,"driver door cycled, back at pump",back,"litres",at_exit,read(),flush=True)
    assert not errors,errors[:5]
    page.close()


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--model",choices=("integra","sierra"))
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for model in ([args.model] if args.model else ["integra","sierra"]):
                check(browser,args,model)
        finally:
            browser.close()


if __name__=="__main__":
    main()
