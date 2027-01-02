"""Check all aircraft links on the driving map and exercise paired play."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

qa=runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout=qa["layout"]
sizes=[(400,320),(320,480),*layout["VIEWS"]]


def check(browser,args):
    context=browser.new_context(viewport={"width":400,"height":320},is_mobile=True,
                                has_touch=True,reduced_motion="reduce")
    context.set_default_timeout(240000)
    errors=[]
    context.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    context.on("weberror",lambda e:errors.append(str(e.error)))
    context.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    # A popup may reuse its initial empty document. Install the test driver once.
    context.add_init_script("if (!window.stepFrame) {"+layout["DRIVER"]+qa["PROBE"]+"}")
    page=context.new_page()
    base=f"http://127.0.0.1:{args.port}"
    page.goto(base+"/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    # Cold entry holds touches until the city preview closes.
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button",name=label,exact=True).tap()
        page.evaluate("settle()")

    chart=page.locator(".city-map.expanded")
    picker=page.get_by_role("dialog",name="Choose aircraft")
    tap("Open city map")
    for i,(w,h) in enumerate(sizes):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        chart.evaluate("p=>p.scrollTop=p.scrollHeight")
        page.evaluate("settle()")
        if args.capture:
            page.evaluate("advanceGraphics([1,350,true])")
            page.screenshot(path=args.capture/f"map-{w}x{h}.png")
        assert chart.evaluate("""panel=>{
            const header=panel.querySelector('.city-head').getBoundingClientRect();
            const choices=panel.querySelectorAll('button[aria-haspopup=dialog]');
            return choices.length===2 && [...choices].every(b=>{
                const rect=b.getBoundingClientRect();
                return rect.top>=header.bottom-1 && rect.height>=44 && rect.bottom<=innerHeight &&
                    b.scrollWidth<=b.clientWidth+1 && b.contains(document.elementFromPoint(
                        rect.x+rect.width/2,rect.y+rect.height/2));
            });
        }"""),(w,h)
        new_tab=i%2==1
        opener="Open aircraft in a second tab" if new_tab else "Choose aircraft"
        tap(opener)
        assert picker.get_by_role("status").inner_text()==("Brakes on · New tab" if new_tab else "Brakes on")
        links=picker.get_by_role("link")
        assert links.evaluate_all("""(links,pair)=>{
            const routes=['/aircraft.html?city','/jet.html?city','/a380.html?alder'];
            return links.length===routes.length && links.every((a,i)=>
                a.pathname+a.search===routes[i] &&
                (pair ? a.target==='_blank' && a.rel==='noopener' : !a.target));
        }""",new_tab)
        if args.capture and i<2:
            picker.locator("img").evaluate_all("imgs=>Promise.all(imgs.map(img=>img.decode()))")
            page.screenshot(path=args.capture/f"chooser-{w}x{h}.png")
        page.keyboard.press("Escape")
        picker.wait_for(state="detached")
        assert chart.is_visible()
        assert chart.get_by_role("button",name=opener,exact=True).evaluate("e=>e===document.activeElement")
        print("map",w,h,"pair" if new_tab else "here","passed",flush=True)
    # Dismissing only the chooser keeps its opener in view. Dismissing the
    # whole map and returning in portrait should start the list at the top.
    assert chart.evaluate("e=>e.scrollTop>0")
    page.keyboard.press("Escape")
    chart.wait_for(state="hidden")
    page.set_viewport_size({"width":320,"height":568})
    tap("Open city map")
    assert chart.evaluate("e=>e.scrollTop===0")
    page.set_viewport_size({"width":400,"height":320})
    chart.evaluate("e=>e.scrollTop=e.scrollHeight")
    page.evaluate("settle()")
    tap("Open aircraft in a second tab")
    with context.expect_page() as opened:
        picker.get_by_role("link",name="Alder Air 738").tap()
    paired=opened.value
    paired.wait_for_url(base+"/jet.html?city")
    paired.locator(".flight-hud").wait_for()
    assert paired.evaluate("opener===null")
    assert paired.get_by_role("button",name="Gear UP").is_visible()
    picker.wait_for(state="detached")
    assert chart.is_visible()
    paired.close()
    print("jet opened separately, map stayed open",flush=True)
    tap("Choose aircraft")
    picker.get_by_role("link",name="Cessna 172S").tap()
    page.wait_for_url(base+"/aircraft.html?city")
    page.locator(".flight-hud").wait_for()
    assert page.get_by_role("slider",name="Throttle",exact=True).is_visible()
    assert len(context.pages)==1
    print("Skyhawk opened in the same tab",flush=True)
    context.close()
    assert not errors,errors[:4]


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
