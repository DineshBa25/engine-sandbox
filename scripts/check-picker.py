"""Check the two aircraft choices from a car and from both active flights."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

qa = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = qa["layout"]
sizes = [(400,320),(320,480)] + layout["VIEWS"] + [(415,320),(416,320),(520,320),(640,320)]
routes = {"drive":"/?city&vehicle=integra","jet":"/jet.html","skyhawk":"/aircraft.html?city"}


def inspect(browser, mode, args):
    page = browser.new_page(viewport={"width":400,"height":320},is_mobile=True,
                            has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(240000)
    errors = []
    requests = []
    page.on("request",lambda r:requests.append(r.url) if r.url.endswith(".webp") else None)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(layout["DRIVER"]+qa["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}"+routes[mode])
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap()
        page.evaluate("settle()")

    if mode=="jet":
        tap("Fly manually")
    if args.capture:
        page.evaluate("stepFrame()")
        # A paused scene may keep its last frame when the dialog opens.
        page.evaluate("advanceGraphics([1,350,true])")
    drive=mode=="drive"
    tap("Vehicle tools" if drive else "Flight menu")
    assert not requests,requests
    tap("Aircraft")
    picker=page.get_by_role("dialog",name="Choose aircraft")
    images=picker.locator("img")
    assert images.count()==2
    assert images.evaluate_all("""async list=>{
        await Promise.all(list.map(image=>image.decode()));
        return list.every(image=>image.naturalWidth===480 && image.naturalHeight===240);
    }""")
    assert len(requests)==len(set(requests))==2,requests
    print(mode,"loaded two previews on first open",flush=True)
    assert picker.get_by_role("status").inner_text()==("Brakes on" if drive else "Flight paused")
    assert picker.locator("[aria-current=page]").count()==(0 if drive else 1)
    links=picker.locator("a")
    assert links.count()==(2 if drive else 1)
    assert links.evaluate_all('links=>links.every(a=>a.search==="?city")')

    cases=[(w,h,0,0,0) for w,h in sizes]
    cases.extend([(568,320,44,0,21),(480,320,47,0,21),(390,844,0,47,34)])
    for i,(w,h,edge,top,bottom) in enumerate(cases):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("""([edge,top,bottom])=>{
            const style=document.documentElement.style;
            for(const [side,n] of Object.entries({top,bottom,left:edge,right:edge}))
                style.setProperty('--safe-'+side,n+'px');
            return settle();
        }""",[edge,top,bottom])
        # Render each type of scene at representative widths. Exercise the
        # modal at all sizes, including on slower machines without a GPU.
        photo=bool(args.capture) and ((mode=="jet" and i<8) or i<2)
        if photo:
            page.evaluate("advanceGraphics([1,350,true])")
        assert picker.evaluate("""(d,[edge,top,bottom])=>{
            const panel=d.getBoundingClientRect();
            return panel.left>=edge && panel.right<=innerWidth-edge && panel.top>=top &&
              panel.bottom<=innerHeight-bottom && d.scrollWidth<=d.clientWidth+1 &&
              d.scrollHeight<=d.clientHeight+1 && [...d.querySelectorAll('a,button')].every(el=>{
                const r=el.getBoundingClientRect();
                const img=el.querySelector("img")?.getBoundingClientRect();
                if(img && (img.width<90 || img.height<45 || img.left<r.left || img.right>r.right))return false;
                return r.height>=35 && el.scrollWidth<=el.clientWidth+1 &&
                  el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
              });
        }""",[edge,top,bottom]),(mode,w,h,edge,top,bottom)
        if photo:
            page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
        print(mode,w,h,"selector passed",flush=True)
    page.keyboard.press("Escape")
    page.evaluate("settle()")
    assert not picker.is_visible()
    if not drive and not page.get_by_role("button",name="Aircraft",exact=True).is_visible():
        tap("Flight menu")
    tap("Aircraft")
    assert picker.is_visible() and len(requests)==2
    tap("Close aircraft selector")
    if drive:
        tap("Road view")
        assert page.locator(".road-hud").is_visible()
    else:
        assert page.locator(".flight-stick").is_visible()
    page.close()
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
            for mode in routes:
                inspect(browser,mode,args)
        finally:
            browser.close()
