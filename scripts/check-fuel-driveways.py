"""Inspect the approach to Alder Fuel and the far driveway from the pump lane."""
import argparse
import runpy
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

views = runpy.run_path(str(Path(__file__).with_name("check-city-shading.py")))


def capture(browser, args, site):
    print(site,flush=True)
    exit=site=="union"
    model="integra" if exit else "sierra"
    page=browser.new_page(viewport={"width":844,"height":390}, is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("console",lambda msg:errors.append(msg.text) if msg.type=="error" else None)
    page.on("response",lambda resp:errors.append(resp.url) if resp.status>=400 else None)
    page.add_init_script(views["layout"]["DRIVER"]+views["quality"]["PROBE"]+views["CLOCK"])
    page.add_init_script(f"""
        localStorage.setItem("port-alder.light","{'Night' if exit else 'Day'}");
        localStorage.setItem("port-alder.weather","{'Rain' if exit else 'Clear'}");
        localStorage.setItem("port-alder.v1.truck",JSON.stringify({{
            x:{-1081 if exit else -1003.55},z:{-297.8 if exit else -341},
            heading:{0 if exit else "3*Math.PI/2"},height:0,pitch:0,bank:0
        }}));
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    page.wait_for_load_state("networkidle")

    if not exit:
        for label in ["Open city map","City","Directions"]:
            page.get_by_role("button",name=label,exact=True).tap()
        page.locator("button.club-stop",has_text="Alder Fuel").tap()
        page.evaluate("streetFrame()")
        cue=page.locator(".route-cue")
        cue.wait_for()
        label=cue.inner_text()
        print("Library St",label.splitlines(),flush=True)
        assert ("Arrive" if args.before else "Turn right 43 m") in label,label

    def shot(name,driver=False):
        frame=page.evaluate("streetFrame",driver)
        assert frame["allDraws"] and bool(frame["mirrorDraws"])==driver,frame
        page.screenshot(path=args.capture/(name+".png"))
        print(name,frame,flush=True)
        assert not errors,errors[:4]

    shot(site+"-chase")
    page.get_by_role("button",name="Driver",exact=True).tap()
    for w,h in (views["SIZES"] if not args.before and not exit else [(844,390)]):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        shot(f"{site}-{w}x{h}",True)
    page.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--before",action="store_true")
    cli.add_argument("--capture",type=Path,required=True)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for site in ("library","union"):
                capture(browser,args,site)
        finally:
            browser.close()
