"""Inspect light spill around a stationary taxi on Airport Road."""
from pathlib import Path
import argparse
import runpy
import shutil
from playwright.sync_api import sync_playwright

probe=runpy.run_path(str(Path(__file__).with_name("check-road-lamps.py")))
views,SETUP=probe["views"],probe["SETUP"]


def capture(browser,args,model):
    # Both vehicles face the curbside taxi from the same approach.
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
          x:-92.15,z:-209.4,heading:Math.PI,height:0,pitch:0,bank:0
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

    snap("behind")
    page.mouse.move(390,140)
    page.mouse.down()
    page.mouse.move(365,172,steps=4)
    page.mouse.up()
    page.mouse.wheel(0,340)
    page.evaluate("advanceGraphics([40,32,false])")
    snap("side")
    page.keyboard.press("l")
    page.evaluate("advanceGraphics([4,32,false])")
    snap("high")
    assert not errors,errors[:4]
    page.close()


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path,default=Path(".cache/lamp-shadows-views"))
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
