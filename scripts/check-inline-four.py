"""Exercise the engine camera, starter, crank motion, and shutdown in both cutaways."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

views=runpy.run_path(str(Path(__file__).with_name("check-city-shading.py")))


def check(browser,args,model):
    page=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,
                          has_touch=True,reduced_motion="reduce")
    errors=[]
    page.set_default_timeout(160000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(views["layout"]["DRIVER"]+views["quality"]["PROBE"]+views["CLOCK"]+"""
      window.addEventListener("engine:drivetrain",e=>window.drive=e.detail);
      const original=OscillatorNode.prototype.setPeriodicWave;
      window.sources=0;
      OscillatorNode.prototype.setPeriodicWave=function(w){sources++;original.call(this,w)};
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?vehicle={model}")
    page.locator(".converter-stage canvas").wait_for()
    page.evaluate("document.fonts.ready")

    def step(n):
        page.evaluate("n=>advanceGraphics([n,50,false])",n)

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap()

    step(4)
    tap("Engine")
    step(32)
    assert page.get_by_role("button",name="Cutaway",exact=True).get_attribute("aria-pressed")=="true"
    tap("Start engine")
    step(35)
    assert page.evaluate("drive.running && drive.engineRpm>550")
    if not args.before:
        assert page.evaluate("sources>=2")
    previous=-1
    for w,h in ([(844,390)] if args.before else views["SIZES"]):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        step(5)
        counts=page.evaluate("streetFrame()")
        angle=page.evaluate("drive.crankAngle")
        print(model,w,h,round(angle,3),counts,flush=True)
        assert angle>previous and counts["allTriangles"]>0 and not errors,errors[:3]
        previous=angle
        page.screenshot(path=args.capture/f"{model}-{w}x{h}.png")
    if not args.before:
        # The Sierra door outlines can cross the cylinder bank. Also verify
        # the unobstructed inspection and the return to the body shell.
        page.set_viewport_size({"width":844,"height":390})
        page.evaluate("settle()")
        tap("Remove body")
        step(6)
        bare=page.evaluate("streetFrame()")
        assert bare["allTriangles"]>0 and page.evaluate("drive.crankAngle")>previous
        page.screenshot(path=args.capture/f"{model}-bare.png")
        tap("Restore body")
        step(3)
        assert page.get_by_role("button",name="Remove body",exact=True).is_visible()
        print(model,"restored",bare,flush=True)
    tap("Stop engine")
    step(20)
    assert not page.evaluate("drive.running")
    assert not errors,errors[:3]
    page.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path,default=Path(".cache/inline-four-views"))
    cli.add_argument("--before",action="store_true")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for model in ("integra","sierra"):
                check(browser,args,model)
        finally:
            browser.close()
