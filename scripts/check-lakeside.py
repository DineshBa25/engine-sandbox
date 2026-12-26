"""Load Port Alder from a saved pose above Lake Alder and view the planted bank."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

grade = runpy.run_path(str(Path(__file__).with_name("check-neutral-grade.py")))
# Park on the level ground above the east path. The scene and terrain
# sampler handle the camera and road height exactly as on a normal return.
POSITION = """
localStorage.setItem('port-alder.v1.truck',JSON.stringify({
  x:-923,z:1692.22,height:27,heading:Math.PI,pitch:0,bank:0
}));
window.lakeAreas=[];
new MutationObserver(()=>{
  const label=document.querySelector('.city-loading')?.textContent;
  if(label && lakeAreas.at(-1)!==label)lakeAreas.push(label);
}).observe(document,{childList:true,subtree:true,characterData:true});
"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,is_mobile=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status>=400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(grade["layout"]["DRIVER"]+grade["quality"]["PROBE"]+grade["ROAD"]+POSITION)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    steps=page.evaluate("lakeAreas")
    assert steps.count("Loading lakeside")==1,steps
    assert steps.index("Loading estate")<steps.index("Loading lakeside")<steps.index("Loading garages")
    assert not page.locator(".city-loading").count()
    page.get_by_role("button",name="Parking brake",exact=True).tap()
    state=page.evaluate("roll([12,false])")
    assert abs(state["pose"]["x"]+923)<.05 and abs(state["pose"]["z"]-1692.22)<1,state
    print("Lake Alder",state,flush=True)
    for w,h in grade["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        frame=page.evaluate("roll([4,true])")
        view=page.evaluate(grade["sight"],[0]*4)
        assert not view["errors"] and not view["center"],view
        assert frame["speed"]==0 and abs(frame["grade"])<.01,frame
        if args.capture:
            page.screenshot(path=args.capture/f"lake-{w}x{h}.png")
        print("Lake",w,h,view,flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
