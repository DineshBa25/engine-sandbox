"""Drive toward a pedestrian crossing the west exit of Alder Fuel."""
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
            x:-1086.75,z:-297.8,heading:0,height:0,pitch:0,bank:0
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
    # A walker heads across the exit toward the waterfront at about 35 s.
    page.evaluate("advanceGraphics([310,100,false])")
    page.get_by_role("button",name="Start engine",exact=True).tap()
    page.evaluate("tickRoad(36)")
    print(model,"start",page.evaluate("positionAndSpeed()"),errors[:2],flush=True)
    page.keyboard.down("w")
    def state():
        return page.evaluate("""()=>[locationOnRoad.x,car.vehicleSpeed,car.throttle,car.brake,
            document.querySelector('.road-tape [data-front]')?.dataset.front,contacts]""")
    def capture(label,driver=False):
        frame=page.evaluate("streetFrame",driver)
        page.screenshot(path=args.capture/f"{model}-{label}.png")
        print(model,label,state(),frame,flush=True)
    alerts=set()
    for i in range(42):
        page.evaluate("tickRoad(2)")
        x,s,gas,brake,alert,contacts=state()
        if alert:
            alerts.add(alert)
        if i%3==0 or alert or contacts:
            print(model,i,round(x,3),round(s,2),gas,brake,alert,contacts,flush=True)
        if contacts or (brake>90 and s<.05) or x<-1099:
            break
    capture("crossing")
    x,s,gas,brake,alert,contacts=state()
    print(model,"stopped",state(),alerts,flush=True)
    if args.before:
        assert contacts and not alerts, (model,state(),alerts)
    else:
        assert not contacts and alert=="Brake" and brake>98 and s<.05,(model,state(),alerts)
        assert "Ahead" in alerts,alerts
        assert -1097.35<x<-1090,x
        # Continued pressure on the accelerator must not launch the car
        # when the walker moves out of the lane.
        page.evaluate("tickRoad(66)")
        print(model,"clear",state(),flush=True)
        assert state()[2]<1 and state()[3]<1 and state()[-1]==0,state()
        assert state()[0]>x-2.5,state()
        capture("clear")
        page.keyboard.up("w")
        page.keyboard.down("w")
        page.evaluate("tickRoad(19)")
        assert state()[1]>1.2 and state()[-1]==0,state()
        print(model,"fresh throttle",state(),flush=True)
    page.keyboard.up("w")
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
            for model in ("integra","sierra"):
                check(browser,args,model)
        finally:
            browser.close()
