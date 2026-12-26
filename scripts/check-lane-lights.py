"""Compare the lane markings near Ridge Highway and on Airport Road after dark."""
from pathlib import Path
import argparse
import runpy
import shutil
from playwright.sync_api import sync_playwright

probe=runpy.run_path(str(Path(__file__).with_name("check-road-lamps.py")))
views,SETUP=probe["views"],probe["SETUP"]


def capture(browser,args,model):
    # The highway approach has a median. Airport Road has a double yellow centerline.
    page=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,
                          has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(360000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(views["layout"]["DRIVER"]+views["quality"]["PROBE"]+views["CLOCK"]+SETUP.replace('"Night"','"Day"' if not args.before else '"Night"'))
    weather="Rain" if model=="integra" else "Clear"
    divided=model=='integra'
    page.add_init_script(f"""
        localStorage.setItem('port-alder.weather','{weather if args.before else 'Clear'}');
        localStorage.setItem('port-alder.v1.truck',JSON.stringify({{
          x:{-1003.55 if divided else -1317},z:{1162 if divided else -214.15},
          heading:{1.5 if divided else 1}*Math.PI,height:0,pitch:0,bank:0
        }}));
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}&time=night&weather={weather.lower()}")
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

    if not args.before:
        assert page.evaluate("localStorage.getItem('port-alder.light')")=="Day"
        assert page.evaluate("localStorage.getItem('port-alder.weather')")=="Clear"
    snap("chase")
    page.get_by_role("button",name="Driver",exact=True).tap()
    page.evaluate("settle()")
    snap("low",True)
    page.keyboard.press("l")
    page.evaluate("advanceGraphics([4,32,false])")
    snap("high",True)
    if args.sizes:
        for w,h in views["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            snap(f"high-{w}x{h}",True)
    assert not errors,errors[:4]
    page.close()


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path,default=Path(".cache/road-studs-views"))
    cli.add_argument("--model",choices=("integra","sierra"))
    cli.add_argument("--before",action="store_true")
    cli.add_argument("--sizes",action="store_true")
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
