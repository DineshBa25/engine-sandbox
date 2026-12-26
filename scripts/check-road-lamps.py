"""Capture physical light patterns on the same wall and pavement in Chromium."""
from pathlib import Path
import argparse
import runpy
import shutil
from playwright.sync_api import sync_playwright

views=runpy.run_path(str(Path(__file__).with_name("check-city-shading.py")))
SETUP="""
const realNow=performance.now.bind(performance);
window.addEventListener("engine:drivetrain",e=>window.state=e.detail);
window.captureLight=async(driver)=>{
  const elapsed=realNow();
  const count=await streetFrame(driver);
  const gl=document.querySelector('.converter-stage canvas').getContext('webgl2');
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  return {...count,ms:Math.round(realNow()-elapsed)};
};
localStorage.setItem("port-alder.light","Night");
localStorage.setItem("sim.road-controls.v1",JSON.stringify({clearDriver:true}));
"""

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
    weather="Rain" if model=="sierra" else "Clear"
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

    assert page.evaluate("state.brake<2")
    snap("tail")
    page.keyboard.down("s")
    page.evaluate("advanceGraphics([12,50,false])")
    assert page.evaluate("state.brake>95")
    snap("brake")
    page.keyboard.up("s")
    page.evaluate("advanceGraphics([12,50,false])")
    page.get_by_role("button",name="Driver",exact=True).tap()
    page.evaluate("settle()")
    snap("wall",True)
    page.set_viewport_size({"width":320,"height":480})
    page.evaluate("settle()")
    snap("phone",True)
    assert not errors,errors[:4]
    page.close()


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path,default=Path(".cache/paired-lamps-views"))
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
