"""Check chase views by the house and garage and operate controls under braking."""
import argparse
from io import BytesIO
from pathlib import Path
import runpy
import shutil

from PIL import Image
from playwright.sync_api import sync_playwright

scripts=Path(__file__).parent
grade=runpy.run_path(str(scripts/"check-neutral-grade.py"))
tap_held=runpy.run_path(str(scripts/"check-flight-view.py"))["tap_while_holding"]
POSITION="""
// Restore an Integra facing the street by the house or its garage at 61 Airport Rd.
localStorage.setItem('port-alder.v1.truck',JSON.stringify({
  x:byPorch ? -2678.6 : -2669.1,z:closeToWall ? -193.28 : -198.225,height:.127,heading:Math.PI/2,pitch:0,bank:0
}));
window.clicks=0;
document.addEventListener("click",e=>{
  if(e.target.closest(".house-action,.live-radio"))clicks++;
},true);
"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,
                          is_mobile=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    place="const byPorch="+("true;" if args.porch or args.close else "false;")
    place+="const closeToWall="+("true;" if args.close else "false;")
    page.add_init_script(grade["layout"]["DRIVER"]+grade["quality"]["PROBE"]+grade["ROAD"]+place+POSITION)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    door=page.locator("button.house-action")
    brake=page.locator(".road-pedal.brake")
    radio=page.locator("button.live-radio")
    road=page.get_by_role("button",name="Road view",exact=True)
    tools=page.get_by_role("button",name="Vehicle tools",exact=True)

    def advance(n=6,draw=False):
        return page.evaluate("v=>roll(v)",[n,draw])

    def touch(kind,*points):
        cdp.send("Input.dispatchTouchEvent",{"type":"touch"+kind,"touchPoints":list(points)})
        page.evaluate("settle()")

    def press():
        b=brake.bounding_box()
        point={"x":b["x"]+b["width"]/2,"y":b["y"]+5,"id":1}
        touch("Start",point)
        assert brake.get_attribute("aria-valuenow")=="100"
        return point

    def lift():
        touch("End")
        assert brake.get_attribute("aria-valuenow")=="0"

    def act(held,target):
        count=page.evaluate("clicks")
        tap_held(page,cdp,[held],target)
        state=advance()
        assert page.evaluate("clicks")==count+1,target
        assert brake.get_attribute("aria-valuenow")=="100" and state["speed"]==0

    def key(letter):
        page.keyboard.press(letter)
        advance()

    def inspect(scene,w,h):
        data=page.screenshot()
        if args.capture:
            (args.capture/f"{scene}-{w}x{h}.png").write_bytes(data)
        # In the obstructed view this patch showed a flat soffit or siding.
        with Image.open(BytesIO(data)) as im:
            field=im.crop((int(w*.36),int(h*.32),int(w*.64),int(h*.5)))
            colors=field.getcolors(w*h)
        print(scene,w,h,len(colors),"colors in center",page.evaluate("clicks"),"taps",flush=True)
        if len(colors)<256:
            errors.append((w,h,"obstructed "+scene))

    initial=advance(12)
    if args.porch or args.close:
        assert not door.is_visible()
        expected=-193.28 if args.close else -198.225
        assert abs(initial["pose"]["z"]-expected)<.01
        for w,h in grade["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            advance()
            advance(1,True)
            inspect("close" if args.close else "porch",w,h)
            if args.porch:
                for label in ("Driver","Chase"):
                    page.get_by_role("button",name=label,exact=True).tap()
                    advance()
                    advance(1,True)
                    inspect(label.lower(),w,h)
        page.close()
        assert not errors,errors[:5]
        return

    assert door.get_attribute("title")=="61 Airport Rd"
    assert door.get_attribute("aria-label")=="Open garage"
    held=press()
    b=door.bounding_box()
    point={"id":7,"x":b["x"]+b["width"]/2,"y":b["y"]+b["height"]/2}
    touch("Start",held,point)
    touch("Move",held,{**point,"x":point["x"]-25})
    touch("End",point)
    assert page.evaluate("clicks")==0
    # A held 'open' must not turn into 'close' after using the keyboard.
    touch("Start",held,point)
    key("g")
    touch("End",point)
    advance()
    assert page.evaluate("clicks")==0 and door.get_attribute("aria-label")=="Close garage"
    act(held,door)
    lift()
    print("Cancelled a drag and an obsolete command",flush=True)
    tools.tap()
    advance()
    assert radio.get_attribute("aria-pressed")=="false"
    held=press()
    act(held,radio)
    assert radio.get_attribute("aria-pressed")=="true"
    lift()
    road.tap()
    advance()
    assert radio.is_visible()
    held=press()
    act(held,radio)
    assert radio.get_attribute("aria-pressed")=="false"
    lift()
    print("Radio on in tools and off in Road view",flush=True)

    for w,h in grade["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        advance()
        held=press()
        act(held,door)
        assert door.get_attribute("aria-label")=="Close garage"
        advance(34)
        act(held,door)
        assert door.get_attribute("aria-label")=="Open garage"
        advance(34,True)
        inspect("driveway",w,h)
        lift()

    assert page.evaluate("clicks")==3+2*len(grade["SIZES"])
    door.tap()
    advance()
    assert door.get_attribute("aria-label")=="Close garage"
    key("g")
    assert door.get_attribute("aria-label")=="Open garage"
    key("j")
    assert radio.is_visible()
    key("j")
    assert radio.get_attribute("aria-pressed")=="false"
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    location=cli.add_mutually_exclusive_group()
    location.add_argument("--porch",action="store_true",help="Check the house next to the garage")
    location.add_argument("--close",action="store_true",help="Back up to the edge of the porch")
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
