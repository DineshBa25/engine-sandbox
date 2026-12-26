"""Drive north on Airport Road past a left turn onto Laurel Street."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

road=runpy.run_path(str(Path(__file__).with_name("check-fuel.py")))
views=road["views"]


def check(browser, args, model):
    page=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=="error" else None)
    page.on('response',lambda resp:errors.append(resp.url) if resp.status>=400 else None)
    page.add_init_script(views["layout"]["DRIVER"]+views["quality"]["PROBE"]+views["CLOCK"]+road["DRIVER"])
    page.add_init_script("""
        localStorage.setItem("port-alder.light","Day");
        localStorage.setItem("port-alder.weather","Clear");
        localStorage.setItem("port-alder.v1.truck",JSON.stringify({
            x:-1559,z:-217.85,heading:0,height:0,pitch:0,bank:0
        }));
        window.contacts=0;
        window.addEventListener("engine:drive-input",e=>{
          if(e.detail.blockedTravel)contacts++;
        });
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    page.evaluate("beginRoad()")
    page.get_by_role("button",name="Start engine",exact=True).tap()
    page.evaluate("tickRoad(36)")

    def shot(label):
        frame=page.evaluate("streetFrame()")
        page.screenshot(path=args.capture/(label+".png"))
        print(label,page.evaluate("positionAndSpeed()"),page.evaluate("contacts"),frame,flush=True)
        assert not errors,errors[:4]

    page.keyboard.down("w")
    speed=0
    def until(bound):
        nonlocal speed
        for _ in range(100):
            page.evaluate("tickRoad(2)")
            x,z,speed,running=page.evaluate("positionAndSpeed()")
            assert running and abs(z+217.85)<.1
            if speed>10:
                page.keyboard.up("w")
            if x<=bound or page.evaluate("contacts"):
                return x
        raise AssertionError((bound,x,speed))
    until(-1599)
    shot("approach")
    until(-1606)
    shot("turn")
    end=until(-1620)
    page.keyboard.up("w")
    page.keyboard.down("s")
    page.evaluate("tickRoad(40)")
    print("stopped",page.evaluate("positionAndSpeed()"),page.evaluate("contacts"),flush=True)
    page.keyboard.up("s")
    if not args.before:
        assert page.evaluate("contacts")==0 and end<=-1620,end
    assert not errors,errors[:4]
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
            check(browser,args,"integra")
        finally:
            browser.close()
