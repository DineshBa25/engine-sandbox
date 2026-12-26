"""Inspect both sides of the airfield and the access road in rain."""
import argparse
import runpy
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

views = runpy.run_path(str(Path(__file__).with_name("check-city-shading.py")))


def capture(browser, args, site):
    print(site,flush=True)
    gate=site=="gate"
    model="integra" if gate else "sierra"
    page=browser.new_page(viewport={"width":844,"height":390}, is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("console",lambda msg:errors.append(msg.text) if msg.type=="error" else None)
    page.on("response",lambda resp:errors.append(resp.url) if resp.status>=400 else None)
    page.add_init_script(views["layout"]["DRIVER"]+views["quality"]["PROBE"]+views["CLOCK"])
    page.add_init_script(f"""
        localStorage.setItem("port-alder.light","{'Night' if gate else 'Day'}");
        localStorage.setItem("port-alder.weather","{'Rain' if gate else 'Clear'}");
        localStorage.setItem("port-alder.v1.truck",JSON.stringify({{
            x:{-87 if gate else -1206 if site=="birch" else -1317},z:{106.15 if site=="birch" else -214.15},
            heading:{0 if site=="birch" else "Math.PI"},height:0,pitch:0,bank:0
        }}));
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    page.wait_for_load_state("networkidle")

    def shot(name,driver=False):
        frame=page.evaluate("streetFrame",driver)
        assert frame["allDraws"] and bool(frame["mirrorDraws"])==driver,frame
        page.screenshot(path=args.capture/(name+".png"))
        print(name,frame,flush=True)
        assert not errors,errors[:4]

    shot(site+"-chase")
    page.get_by_role("button",name="Driver",exact=True).tap()
    for w,h in (views["SIZES"] if not args.quick and site=="airport" else [(844,390)]):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        shot(f"{site}-{w}x{h}",True)
    page.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--quick",action="store_true")
    cli.add_argument("--capture",type=Path,required=True)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for site in ("airport","gate","birch"):
                capture(browser,args,site)
        finally:
            browser.close()
