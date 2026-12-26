"""Inspect and stop engines, then leave the hangar, with one finger on power."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser,args,jet):
    model="jet" if jet else "aircraft"
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(180000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(flight["layout"]["DRIVER"]+flight["quality"]["PROBE"]+"""
    window.taps=[];
    document.addEventListener("click",event=>{
        const key=event.target.closest("button");
        if (key) taps.push(key.ariaLabel || key.innerText.trim());
    },true);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/{model}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    power=page.get_by_role("slider",name="Thrust" if jet else "Throttle",exact=True)

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def advance(render=False):
        page.evaluate("render=>advanceGraphics([4,50,render])",render)

    def touch(kind,*pts):
        cdp.send("Input.dispatchTouchEvent",{"type":"touch"+kind,"touchPoints":list(pts)})
        page.evaluate("settle()")

    def hold():
        box=power.bounding_box()
        contact={"id":1,"x":box["x"]+box["width"]*.5,"y":box["y"]+box["height"]*.5}
        touch("Start",contact)
        advance()
        assert 47<=int(power.input_value())<=53,power.input_value()
        return contact

    def press(name):
        target=button(name)
        assert target.is_visible(),(model,w,h,name)
        target.scroll_into_view_if_needed()
        page.evaluate("taps.length=0")
        flight["tap_while_holding"](page,cdp,[held],target)
        advance()
        events=page.evaluate("taps")
        if args.baseline:
            print(model,w,h,name,events,flush=True)
            assert not events,(model,name,events)
        else:
            assert len(events)==1,(model,w,h,name,events)

    def toggle(name):
        before=button(name).get_attribute("aria-pressed")
        assert before in ("true","false")
        press(name)
        assert button(name).get_attribute("aria-pressed")!=before,name
        press(name)
        assert button(name).get_attribute("aria-pressed")==before,name

    launch="Fly manually" if jet else "Runway"
    advance()
    for w,h in ([(400,320)] if args.baseline else flight["SIZES"]):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        advance()
        held=hold()
        if args.baseline:
            for name in (["Stop left engine","Stop right engine","Gauges",launch] if jet
                         else ["Open cowling","Smoke",launch]):
                press(name)
            touch("End")
            break
        if jet:
            if button("Gauges").is_visible():
                for open_ in ("true","false"):
                    press("Gauges")
                    assert button("Gauges").get_attribute("aria-expanded")==open_
            for side in ("left","right"):
                press(f"Stop {side} engine")
                assert button(f"Start {side} engine").is_visible()
                press(f"Start {side} engine")
                assert button(f"Stop {side} engine").is_visible()
        else:
            press("Start engine")
            assert button("Stop engine").is_visible()
            press("Open cowling")
            assert button("Close cowling").is_visible()
            toggle("Flow")
            press("Close cowling")
            press("Stop engine")
        press("Engine")
        touch("End")
        held=hold()
        if jet:
            toggle("Airflow")
            toggle("Slow motion")
            press("Freeze")
            assert button("Spin").is_visible()
            press("Spin")
        else:
            toggle("Cutaway")
            toggle("Flow")
            press("Step 15°")
            assert button("Resume").is_visible()
            press("Resume")
        assert 47<=int(power.input_value())<=53
        if args.capture:
            advance(True)
            page.screenshot(path=args.capture/f"{model}-engine-{w}x{h}.png")
        press("Orbit")
        touch("End")
        print(model,w,h,"engine switches and cutaway passed",flush=True)
    if not args.baseline:
        held=hold()
        if jet:
            press("Stop right engine")
        press(launch)
        touch("End")
        advance()
        assert button("Flight menu").is_visible()
        # The Skyhawk keeps the selected power. The jet starts its runway scenario at idle.
        assert int(power.input_value())==(0 if jet else 50),power.input_value()
        if jet:
            assert button("Start right").is_visible()
        print(model,"manual departure accepted with lever held",flush=True)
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
            for jet in (False,True):
                check(browser,args,jet)
        finally:
            browser.close()
