"""Reproduce the chase camera facing out of a garage and operate controls under braking."""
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
// Restore an Integra 8 m outside 61 Airport Rd, pointing back to the street.
localStorage.setItem('port-alder.v1.truck',JSON.stringify({
  x:-2669.1,z:-198.225,height:.127,heading:Math.PI/2,pitch:0,bank:0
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
    page.add_init_script(grade["layout"]["DRIVER"]+grade["quality"]["PROBE"]+grade["ROAD"]+POSITION)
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

    advance(12)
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
        data=page.screenshot()
        if args.capture:
            (args.capture/f"driveway-{w}x{h}.png").write_bytes(data)
        # In the obstructed view this patch showed a flat soffit or siding.
        with Image.open(BytesIO(data)) as im:
            field=im.crop((int(w*.36),int(h*.32),int(w*.64),int(h*.5)))
            colors=field.getcolors(w*h)
        print(w,h,len(colors),"colors in center",page.evaluate("clicks"),"taps",flush=True)
        if len(colors)<256:
            errors.append((w,h,"obstructed driveway"))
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
