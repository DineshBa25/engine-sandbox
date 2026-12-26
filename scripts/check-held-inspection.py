"""Use the vehicle inspection tools while holding the throttle and clutch."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

keys = runpy.run_path(str(Path(__file__).with_name("check-studio-shifter.py")))
hangar = keys["hangar"]
flight = keys["flight"]


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(180000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(hangar["layout"]["DRIVER"]+hangar["quality"]["PROBE"]+"""
    window.addEventListener("engine:drivetrain",e=>window.drive=e.detail);
    window.taps=[];
    document.addEventListener("click",event=>{
        const key=event.target.closest(".powertrain-viewport button");
        if (key) taps.push(key.ariaLabel || key.innerText.trim());
    },true);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?vehicle=integra")
    page.locator(".studio-shifter").wait_for()
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def advance(n=3,render=False):
        page.evaluate("a=>advanceGraphics(a)",[n,50,render])

    def point(target,identifier):
        box=target.bounding_box()
        return {"id":identifier,"x":box["x"]+box["width"]*.5,"y":box["y"]+box["height"]*.5}

    def touch(kind,*points):
        cdp.send("Input.dispatchTouchEvent",{"type":"touch"+kind,"touchPoints":list(points)})
        page.evaluate("settle()")

    def press(target,held):
        page.evaluate("taps.length=0")
        flight["tap_while_holding"](page,cdp,held,target)
        advance()
        if not args.baseline:
            assert page.evaluate("taps.length")==1, (target,page.evaluate("taps"))
        return page.evaluate("taps")

    advance()
    button("Switch to manual").tap()
    advance()
    for w,h in ([(400,320)] if args.baseline else hangar["SIZES"]):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        advance()
        lever=point(page.get_by_role("slider",name="Throttle",exact=True),1)
        pedal=point(button("Clutch"),2)
        held=[lever,pedal]
        touch("Start",lever)
        touch("Start",*held)
        advance(10)
        value=page.evaluate("drive.throttleTarget")
        print(w,h,"throttle",value,"clutch",page.evaluate("drive.clutchPressure"),flush=True)
        assert 45<=value<=55 and page.evaluate("drive.clutchPressure===1")
        if args.baseline:
            for name in ["Cutaway","Remove body","Labels","Next readings","Drive"]:
                if button(name).is_visible():
                    print(name,press(button(name),held),flush=True)
                    assert not page.evaluate("taps.length")
            touch("End")
            break

        # A slide that comes back to its origin must not toggle the inspection.
        drag=point(button("Cutaway"),7)
        touch("Start",*held,drag)
        touch("Move",*held,dict(drag,x=drag["x"]+35))
        touch("Move",*held,drag)
        touch("End",drag)
        assert button("Cutaway").get_attribute("aria-pressed")=="false"
        press(button("Cutaway"),held)
        assert button("Cutaway").get_attribute("aria-pressed")=="true"
        if args.capture:
            advance(5,True)
            page.screenshot(path=args.capture/f"integra-cutaway-{w}x{h}.png")
        press(button("Labels"),held)
        assert button("Labels").get_attribute("aria-pressed")=="true"
        press(button("Labels"),held)
        press(button("Remove body"),held)
        assert button("Restore body").is_visible()
        press(button("Restore body"),held)
        press(button("Cutaway"),held)
        assert button("Cutaway").get_attribute("aria-pressed")=="false"
        if button("Next readings").is_visible():
            press(button("Next readings"),held)
        assert page.evaluate("drive.throttleTarget") == value
        assert page.evaluate("drive.clutchPressure===1")
        touch("End")
        advance(8)
        assert page.evaluate("drive.clutchPressure===0")
        touch("Start",pedal)
        press(button("Hide telemetry data panel"),[pedal])
        press(button("Show telemetry data panel"),[pedal])
        touch("End")
        advance(8)
        assert page.evaluate("drive.clutchPressure===0")
        print(w,h,"inspection, restore and release passed",flush=True)

    if not args.baseline:
        touch("Start",lever)
        press(button("Hide vehicle tools"),[lever])
        press(button("Show vehicle tools"),[lever])
        assert button("Drive").is_visible()
        press(button("Drive"),[lever])
        touch("End")
        advance(6)
        assert page.locator(".drive-mode").is_visible()
        assert page.evaluate("drive.throttleTarget===0")
        print("Drive reset the held studio throttle",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
