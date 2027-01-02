"""Start in Pine Hills, follow the first Harbor drive cue and stop before the turn."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

fuel=runpy.run_path(str(Path(__file__).with_name("check-fuel.py")))
views=fuel["views"]


def check_cue(page,cue,label):
    # A complete textContent check missed the clipped leg distance at 320px.
    # Inspect the name and distance boxes and both controls on this row.
    for w,h in [(320,568), (360,640), (568,320), (844,390)]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        assert cue.evaluate("""(cue,width)=>{
            const leg=cue.querySelector('.route-leg'), street=cue.querySelector('.route-street');
            const visible=e=>e.clientWidth>1 && e.scrollWidth<=e.clientWidth;
            const hit=e=>{
                const r=e.getBoundingClientRect();
                return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            };
            const walk=document.querySelector('.street-switch');
            return leg.children.length===2 && [...leg.children].every(visible) &&
                leg.lastElementChild.textContent.includes('km') &&
                (width<360 || visible(street)) && hit(cue.querySelector('button')) && hit(walk) &&
                cue.getBoundingClientRect().right<=walk.getBoundingClientRect().left;
        }""",w),(w,h,label)


def check(browser,args):
    page=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.set_default_timeout(300000)
    page.add_init_script(views["layout"]["DRIVER"]+views["quality"]["PROBE"]+views["CLOCK"]+fuel["DRIVER"])
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={args.vehicle}")
    page.locator(".road-wheel").wait_for(state="visible")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    page.evaluate("beginRoad()")

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap()

    def tick(count):
        page.evaluate("tickRoad",count)
        return page.evaluate("positionAndSpeed()")

    tap("Open city map")
    tap("Fast travel")
    page.locator("button[title='Travel here']",has_text="Pine Hills").tap()
    page.evaluate("settle()")
    origin=tick(6)
    assert abs(origin[0]+1170)<.02 and abs(origin[1]-398.15)<.02,origin
    tap("Open city map")
    tap("City")
    tap("Directions")
    if args.before:
        page.locator(".city-travel button",has_text="Crown Center").tap()
    else:
        page.locator("button.club-stop",has_text="Harbor drive").tap()
    assert tick(10)[:2]==origin[:2]
    prefix="" if args.before else "2/5 · "
    cue=page.locator(".route-cue")
    page.wait_for_function("v=>document.querySelector('.route-cue')?.innerText.includes(v)",
                           arg=prefix+"Crown Center",polling=80,timeout=20000)
    label=cue.inner_text()
    print("Pine Hills",origin,label.splitlines(),flush=True)
    assert "Turn right 50 m" in label and cue.locator(".route-street").text_content()=="Central Ave",label
    if not args.before:
        check_cue(page,cue,label)
    if args.capture:
        for w,h in ([(844,390)] if args.before else views["SIZES"]):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            counts=page.evaluate("streetFrame()")
            assert counts["allDraws"] and not errors,(counts,errors[:2])
            page.screenshot(path=args.capture/f"tour-{w}x{h}.png")
            print(w,h,counts,flush=True)
    tap("Start engine")
    assert tick(30)[3]
    page.keyboard.down("w")
    for _ in range(90):
        p=tick(2)
        if p[2]>4:
            break
    page.keyboard.up("w")
    for _ in range(85):
        p=tick(3)
        if p[0]<-1192 or p[2]<.05:
            break
    page.keyboard.down("s")
    p=tick(35)
    assert -1201<p[0]<-1192 and p[2]<.05,p
    page.wait_for_function("before=>document.querySelector('.route-cue')?.innerText!==before",
                           arg=label,polling=80,timeout=15000)
    page.wait_for_timeout(350)
    after=cue.inner_text()
    print("before Central Ave",p,after.splitlines(),flush=True)
    assert prefix+"Crown Center" in after and cue.locator(".route-street").text_content()=="Central Ave"
    assert abs(int(after.split("Turn right ")[1].split(" ")[0])-(1220+p[0]))<2,after
    tap("End directions")
    assert not cue.count()
    page.keyboard.up("s")
    assert not errors,errors[:4]
    page.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--vehicle",choices=("integra","sierra"),default="sierra")
    cli.add_argument("--before",action="store_true")
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        chromium=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(chromium,args)
        finally:
            chromium.close()
