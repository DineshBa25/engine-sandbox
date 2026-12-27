"""Listen to an idling car through a moving shutter at 61 Airport Road."""
import argparse
import json
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

listener=runpy.run_path(str(Path(__file__).with_name("check-engine-listener.py")))
quality=listener["quality"]

def check(browser,args):
    page=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True)
    page.set_default_timeout(180000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    # The truck's chassis origin sits closer to its grille. Leave the
    # longer bed clear of the workbench at the back of the garage.
    depth=-187.045 if args.model=="sierra" else -186.185
    page.add_init_script(quality["layout"]["DRIVER"]+quality["PROBE"]+listener["probe"]+"""
    localStorage.setItem("port-alder.v1.truck",JSON.stringify({
      x:-2669.1,z:DEPTH,heading:Math.PI/2,height:.145,pitch:0,bank:0
    }));
    window.samples=[];
    addEventListener("engine:drivetrain",()=>samples.push(poses.at(-1)));
    """.replace("DEPTH",str(depth)))
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={args.model}&time=night&weather=rain")
    page.locator(".road-wheel").wait_for()
    page.evaluate("stepFrame()")
    door=page.locator("button.house-action")
    def step(n,name=None):
        page.evaluate("n=>advanceGraphics([n,50,false])",n)
        if not name:
            return
        page.evaluate("advanceGraphics([1,50,true])")
        page.screenshot(path=args.capture/f"{args.model}-{name}.png")
        pose=page.evaluate("poses.at(-1)")
        print(args.model,name,door.get_attribute("aria-label",timeout=2500) if door.count() else None,pose,flush=True)
        return pose
    def move(key,n):
        page.keyboard.down(key)
        step(n)
        page.keyboard.up(key)
    step(8)
    assert door.get_attribute("title")=="61 Airport Rd"
    page.get_by_role("button",name="Start engine",exact=True).tap()
    page.keyboard.down("s")
    step(45)
    page.get_by_role("button",name="Driver",exact=True).tap()
    step(8,"driver")
    page.keyboard.press("g")
    step(35,"inside")
    page.keyboard.press("f")
    page.keyboard.up("s")
    step(10,"beside")
    move("w",50 if args.model=="sierra" else 57)
    move("ArrowLeft",35)
    opened=step(3,"open")
    assert door.get_attribute("aria-label")=="Close garage"
    page.evaluate("samples.length=0")
    step(24)
    door.tap()
    closed=step(36,"closed")
    assert door.get_attribute("aria-label")=="Open garage"
    step(34)
    door.tap()
    reopened=step(36,"reopened")
    step(26)
    trace=page.evaluate("samples")
    (args.capture/f"{args.model}.json").write_text(json.dumps(trace))
    assert not errors,errors[:4]
    assert page.evaluate("car.running && received()")
    # The listener never moved after the approach. Only the transmission
    # through the door should change during this part of the recording.
    for field in ("frontL","frontR","tailL","tailR"):
        assert opened[field]==closed[field]==reopened[field],field
    for field in ("frontWall","tailWallL","tailWallR"):
        assert (opened[field],closed[field],reopened[field])==(0,1,0),field
        assert page.evaluate("key=>voice.parameters.get(key).value",field)==0
    assert any(row["frontWall"]!=row["tailWallL"] for row in trace)
    page.close()

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path,default=Path(".cache/garage-sound"))
    cli.add_argument("--model",choices=["integra","sierra"],default="integra")
    args=cli.parse_args()
    args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
