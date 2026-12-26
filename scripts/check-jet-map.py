"""Reach Port Alder from either jet layout and return with the same flight state."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

chart = runpy.run_path(str(Path(__file__).with_name("check-flight-map.py")))
flight = chart["flight"]


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,
                          has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(chart["layout"]["DRIVER"]+flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    panel=page.locator(".jet-map .city-map.expanded")

    def advance(n=1,render=False):
        page.evaluate("a=>advanceGraphics(a)",[n,100,render])

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def tap(name):
        assert button(name).is_visible(),name
        button(name).tap()
        page.evaluate("settle()")

    def readings():
        return page.locator(".hud-tape span").evaluate_all("values=>values.map(e=>parseInt(e.textContent))")

    def open_map(full=False):
        if not full:
            tap("Flight menu")
        tap("Open city map")
        panel.wait_for(state="visible")
        assert panel.get_by_text("Flight paused").is_visible()
        assert panel.get_by_text("Guided · 137 kt").is_visible()
        assert page.locator(".jet-map").evaluate("d=>d.matches(':modal')")

    def closed():
        page.evaluate("settle()")
        assert not page.locator(".jet-map").count()

    tap("Fly manually")
    page.evaluate("stepFrame()")
    if args.baseline:
        tap("Flight menu")
        assert not button("Open city map").count()
        tap("Full panel")
        assert not button("Open city map").count()
        print("No chart in either jet layout",flush=True)
        page.close()
        assert not errors,errors
        return

    open_map()
    tap("Practice landing on runway 36")
    closed()
    advance(3)
    assert button("Take controls").is_visible()
    if args.capture:
        advance(1,True)
    initial=readings()
    print("guided final",initial,flush=True)
    assert 130<initial[0]<145 and initial[2]>400 and initial[3]<0
    open_map()
    page.keyboard.press("Space")
    page.keyboard.press("g")
    advance(20)
    assert initial==readings()
    cases=flight["SIZES"] if args.capture else chart["VIEWS"]
    for w,h in cases:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        panel.evaluate("p=>p.scrollTop=0")
        if args.capture:
            advance(1,True)
        stats=panel.evaluate(chart["MEASURE"])
        marker=panel.evaluate("""p=>{
            const r=p.querySelector(".city-chart").getBoundingClientRect();
            const b=[...p.querySelectorAll(".map-symbol")].at(-1).getBoundingClientRect();
            return b.width>0 && b.left>=r.left && b.top>=r.top && b.right<=r.right && b.bottom<=r.bottom;
        }""")
        print("chart",w,h,stats,"marker",marker,flush=True)
        if args.capture:
            page.screenshot(path=args.capture/f"jet-map-{w}x{h}.png")
        assert stats["overflow"]<=1 and stats["width"]>=200 and marker
        assert stats["visible"]>=stats["height"]-1 and stats["visible"]>=140
        assert button("Close city map").evaluate(chart["HIT"])
        assert button("Practice landing on runway 36").evaluate(chart["HIT"])
        separated=panel.evaluate("""p=>[...p.querySelectorAll('.runway-final,.club-stop')].every(b=>{
            const [name,detail]=b.children;
            return !detail || detail.getBoundingClientRect().left-name.getBoundingClientRect().right>=7;
        })""")
        assert separated,(w,h,"map labels run together")
    tap("Zoom in on my position")
    tap("Show full map")
    tap("Close city map")
    closed()
    assert initial==readings() and button("Take controls").is_visible()
    advance(4)
    assert initial[2]>readings()[2]
    tap("Pause")
    open_map()
    page.keyboard.press("Escape")
    closed()
    assert button("Resume").is_visible()
    tap("Resume")
    tap("Flight menu")
    tap("Full panel")
    for w,h in (cases if args.capture else flight["deck"]["VIEWS"]):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        routes=page.locator(".routes button")
        assert routes.count()>=7
        blocked=routes.evaluate_all("""items=>items.filter(b=>{
            const r=b.getBoundingClientRect();
            return r.left<0 || r.right>innerWidth || r.top<0 || r.bottom>innerHeight ||
                !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(b=>b.textContent)""")
        assert not blocked,(w,h,blocked)
    open_map(True)
    panel.locator(".city-travel button",has_text="Eagle Lookout").first.tap()
    closed()
    tap("Flight view")
    advance(4)
    print("highlands",readings(),flush=True)
    assert readings()[2]>2400 and button("Gear UP").is_visible()
    open_map()
    panel.locator(".city-travel button",has_text="Harbor Pier").first.tap()
    closed()
    advance(4)
    print("harbor",readings(),flush=True)
    assert 1500<readings()[2]<1600
    open_map()
    panel.locator('[title="Start on runway"]').first.tap()
    closed()
    advance(2)
    assert button("Release park").is_visible() and readings()[2]==0
    print("returned to runway, no pause or input carried over",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
