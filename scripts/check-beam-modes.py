"""Compare high and low beams and independent bumper lamps at Alder Fuel."""
from pathlib import Path
import argparse
import runpy
import shutil
from playwright.sync_api import sync_playwright

probe=runpy.run_path(str(Path(__file__).with_name("check-road-lamps.py")))
views,SETUP=probe["views"],probe["SETUP"]


def capture(browser,args,model):
    # Both vehicles face a blank side wall at the fuel station. Leave room
    # behind the car for the camera and for the red reflection on the ground.
    page=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,
                          has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(360000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(views["layout"]["DRIVER"]+views["quality"]["PROBE"]+views["CLOCK"]+SETUP)
    weather="Rain" if model=="integra" else "Clear"
    page.add_init_script(f"""
        localStorage.setItem('port-alder.weather','{weather}');
        localStorage.setItem('port-alder.v1.truck',JSON.stringify({{
          x:-1036.65,z:-275.5,heading:0,height:0,pitch:0,bank:0
        }}));
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}")
    page.locator(".road-wheel").wait_for(state="visible")
    page.evaluate("stepFrame()")
    page.evaluate("document.fonts.ready")
    page.wait_for_load_state("networkidle")

    def snap(name,driver=False):
        count=page.evaluate("captureLight",driver)
        assert count["allTriangles"]>0 and not count["mirrorDraws"],count
        assert not errors,errors[:4]
        page.screenshot(path=args.capture/f"{model}-{name}.png")
        print(model,weather,name,count,flush=True)

    def advance(n=4):
        page.evaluate(f"advanceGraphics([{n},50,false])")
        page.evaluate("settle()")

    def tap(label):
        page.get_by_role("button",name=label,exact=True).tap(timeout=12000)
        page.evaluate("settle()")

    tap("Driver")
    tap("Start engine")
    advance(52)
    assert page.evaluate("state.running")
    snap("auto",True)
    if not args.before:
        button=page.get_by_role("button",name="High beams",exact=True)

        def check(high,mode):
            advance()
            assert button.get_attribute("aria-pressed")==str(high).lower()
            assert button.get_attribute("data-mode")==mode
            assert page.evaluate("""()=>{
                const tape=document.querySelector('.road-tape').getBoundingClientRect();
                return [...document.querySelectorAll('.road-tape > span')].every(cell=>{
                  const r=cell.getBoundingClientRect();
                  return r.top>=tape.top-.5 && r.bottom<=tape.bottom+.5 && r.right<=tape.right+.5;
                });
            }"""),page.viewport_size

        tap("High beams")
        check(True,"high")
        snap("high",True)
        page.keyboard.press("l")
        check(False,"auto")
        tap("Driving controls")
        tap("Low beams")
        page.get_by_role("checkbox",name="Front fog lights").check()
        tap("Done")
        check(False,"fog")
        snap("fog",True)
        page.keyboard.press("l")
        check(True,"high")
        snap("dip-off",True)
        for w,h in (views["SIZES"] if args.sizes else [(320,480)]):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            tap("High beams")
            check(False,"fog")
            snap(f"fog-{w}x{h}",True)
            tap("High beams")
            check(True,"high")
        tap("Driving controls")
        tap("Automatic headlights")
        page.get_by_role("checkbox",name="Front fog lights").uncheck()
        tap("Done")
        check(False,"auto")
    assert not errors,errors[:4]
    page.close()


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path,default=Path(".cache/beam-modes-views"))
    cli.add_argument("--before",action="store_true")
    cli.add_argument("--sizes",action="store_true")
    cli.add_argument("--model",choices=("integra","sierra"))
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for model in ([args.model] if args.model else ["integra","sierra"]):
                capture(browser,args,model)
        finally:
            browser.close()


if __name__=="__main__":
    main()
