"""Fly the same runway 36 approach in calm air and a manual crosswind."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
# Observe the public vehicle poses that a second simulator would receive.
TRACK = """
const track=new BroadcastChannel("port-alder.v1");
track.onmessage=({data})=>{if(data.vehicle==="plane")window.pose=data.pose;};
"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,
                          has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(flight["layout"]["DRIVER"]+flight["quality"]["PROBE"]+TRACK)
    group=page.get_by_role("group",name="Practice wind")
    wind=page.locator(".hud-wind")

    def tap(label):
        page.get_by_role("button",name=label,exact=True).tap(timeout=10000)
        page.evaluate("settle()")

    def advance(n,draw=False):
        page.evaluate("p=>advanceGraphics(p)",[n,70,draw])

    def choose(before,after,in_flight=False):
        if in_flight:
            tap("Flight menu")
        tap("Flight control settings")
        picker=page.get_by_role("combobox",name="Go to setting")
        picker.select_option(label="Practice wind",timeout=5000)
        assert group.locator("[aria-pressed=true]").text_content()==before
        sizes=group.locator("button").evaluate_all("""items=>items.map(b=>{
            const r=b.getBoundingClientRect();
            return [r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
          })""")
        assert len(sizes)==3 and all(min(w,h)>=44 and hit for w,h,hit in sizes),sizes
        tap(after)
        assert group.locator("[aria-pressed=true]").text_content()==after
        if args.capture and in_flight:
            page.screenshot(path=args.capture/f"{mode}-setting-400x320.png")
        if not in_flight:
            page.get_by_role("checkbox",name="Larger flight controls").check()
        tap("Done")

    def approach():
        if mode=="jet":
            tap("Flight menu")
            tap("Final")
            assert not wind.count()
            tap("Take controls")
        elif page.get_by_role("button",name="Retry final",include_hidden=True).count():
            tap("Flight menu")
            tap("Retry final")
        else:
            tap("Open city map")
            tap("Practice landing on runway 36")
        advance(30)
        # The shared channel publishes at most once every 50 ms.
        page.wait_for_timeout(65)
        page.evaluate("window.pose=null")
        advance(1)
        page.wait_for_function("window.pose!==null",polling=25,timeout=5000)
        return page.evaluate("window.pose")

    for mode in ["aircraft","jet"]:
        jet=mode=="jet"
        direction="E 6 kt" if jet else "W 6 kt"
        page.set_viewport_size({"width":400,"height":320})
        page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
        page.locator(".sim-stage canvas").first.wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        choose("W 6 kt" if jet else "Calm","Calm")
        tap("Fly manually" if jet else "Runway")
        page.evaluate("stepFrame()")
        # Start the controlled 70 ms clock while still parked. The first
        # callback after city entry can consume a capped 100 ms interval.
        advance(1)
        still=approach()
        assert not wind.count()
        print(mode,"calm",still,flush=True)
        advance(1,bool(args.capture))
        choose("Calm",direction,True)
        moving=approach()
        assert wind.text_content()==direction
        offset=(moving["z"]-still["z"])*(1 if jet else -1)
        print(mode,"wind",moving,"offset",round(offset,2),flush=True)
        assert abs(offset-31*.07*6/1.94384)<.01 and abs(moving["x"]-still["x"])<.01
        assert abs(moving["height"]-still["height"])<.01
        tap("Camera views")
        tap("Nose")
        for w,h in flight["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            advance(1,bool(args.capture))
            view=page.evaluate(flight["SIGHT"],[0]*4)
            hits=page.evaluate(flight["BAR"])
            visible=wind.evaluate("""w=>{
                const r=w.getBoundingClientRect(),b=w.closest(".hud-tape").getBoundingClientRect();
                return r.height>=9 && r.top>=b.top && r.bottom<=b.bottom && w.scrollWidth<=w.clientWidth+1;
            }""")
            print(mode,w,h,view["open"],"percent open",flush=True)
            if not visible or hits or view["errors"] or view["horizon"] or view["open"]<60:
                errors.append((mode,w,h,view,hits,visible))
            if args.capture:
                page.screenshot(path=args.capture/f"{mode}-wind-{w}x{h}.png")
    tap("Flight menu")
    tap("Flight control settings")
    tap("Reset defaults")
    assert group.locator("[aria-pressed=true]").text_content()=="Calm"
    tap("Done")
    assert not wind.count()
    page.close()
    assert not errors,errors[:6]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
