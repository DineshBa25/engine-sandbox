"""Open the flight menu with both axes held, then tap with a third finger."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))

# Count the actual clicks before allowing the simulator to run a command.
# This lets us test every destination without a navigation between taps.
COUNT = """
window.presses=[];
window.countMenu=true;
document.addEventListener("click",event=>{
  const target=event.target.closest(".hud-menu button");
  if (!target)return;
  presses.push(target.ariaLabel || target.textContent.trim());
  if (countMenu) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
"""


def check(browser,args,jet):
    model="jet" if jet else "aircraft"
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,is_mobile=True,
                          reduced_motion="reduce")
    page.set_default_timeout(180000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(flight["layout"]["DRIVER"]+flight["quality"]["PROBE"]+COUNT)
    page.goto(f"http://127.0.0.1:{args.port}/{model}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def touch(kind,*points):
        cdp.send("Input.dispatchTouchEvent",{"type":"touch"+kind,"touchPoints":list(points)})
        page.evaluate("settle()")

    def point(selector,index):
        box=page.locator(selector).bounding_box()
        return {"x":box["x"]+box["width"]*.73,"y":box["y"]+box["height"]*.6,"id":index}

    def press(target):
        target.scroll_into_view_if_needed()
        flight["tap_while_holding"](page,cdp,axes,target)

    button("Fly manually" if jet else "Runway").tap()
    page.evaluate("settle()")
    if args.capture:
        page.evaluate("stepFrame()")
    menu=page.locator(".hud-menu")
    for w,h in ([(400,320)] if args.baseline else flight["SIZES"]):
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("settle()")
        axes=[point(".flight-stick",1),point(".rudder-pedal",2)]
        touch("Start",*axes)
        if args.capture:
            page.evaluate("advanceGraphics([10,50,true])")
        press(button("Flight menu"))
        assert menu.is_visible()
        if args.capture:
            page.screenshot(path=args.capture/f"{model}-menu-{w}x{h}.png")
        actions=menu.locator(".sim-tools button:visible,.hud-options button:visible").all()
        assert len(actions)>=9, (model,w,h,len(actions))
        missed=[]
        for item in actions:
            label=item.evaluate("e=>e.ariaLabel || e.textContent.trim()")
            page.evaluate("presses.length=0")
            press(item)
            seen=page.evaluate("presses")
            if seen!=[label]:
                missed.append([label,seen])
        print(model,w,h,len(actions)-len(missed),"of",len(actions),"missing",missed,flush=True)
        if args.baseline:
            assert any(label=="Flight control settings" for label,_ in missed)
            touch("End")
            break
        assert not missed,missed
        assert menu.is_visible()
        # Slide off, come back and let go. Do not close or activate.
        target=button("Flight control settings")
        target.scroll_into_view_if_needed()
        box=target.bounding_box()
        contact={"id":7,"x":box["x"]+box["width"]*.5,"y":box["y"]+box["height"]*.5}
        page.evaluate("presses.length=0;countMenu=false")
        touch("Start",*axes,contact)
        touch("Move",*axes,dict(contact,x=contact["x"]-40))
        touch("Move",*axes,contact)
        touch("End",contact)
        assert page.evaluate("presses")==[] and menu.is_visible()
        press(target)
        dialog=page.locator("dialog.flight-settings")
        assert dialog.is_visible() and not menu.is_visible()
        assert page.evaluate("presses")==["Flight control settings"]
        def choose(group, label):
            section=dialog.get_by_role("group",name=group,exact=True)
            item=section.get_by_role("button",name=label,exact=True)
            # Center in the scrolling panel, clear of its fixed header and footer.
            item.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            press(item)
            assert item.get_attribute("aria-pressed")=="true", (model,w,h,group,label)

        choose("Runway camera","Nose")
        if args.capture:
            page.screenshot(path=args.capture/f"{model}-settings-{w}x{h}.png")
        choose("City resolution","Performance")
        press(button("Reset defaults"))
        for group in ["Runway camera","City resolution"]:
            selected=dialog.get_by_role("group",name=group).get_by_role("button",name="Auto",exact=True)
            assert selected.get_attribute("aria-pressed")=="true", (model,w,h,group)
        close="Close flight controls" if w>h else "Done"
        press(button(close))
        assert not dialog.is_visible(), (model,w,h,close)
        assert page.locator(".flight-stick").is_visible()
        assert not menu.is_visible()
        touch("Move",*[dict(p,x=p["x"]+6) for p in axes])
        assert page.locator(".rudder-pedal").get_attribute("aria-valuenow")=="0"
        touch("End")
        print(model,w,h,"Nose, Performance, reset and",close,"with both axes held",flush=True)
        page.evaluate("countMenu=true")
    if not args.baseline:
        page.evaluate("countMenu=false;presses.length=0")
        axes=[point(".flight-stick",1),point(".rudder-pedal",2)]
        touch("Start",*axes)
        press(button("Flight menu"))
        press(button("Hangar"))
        touch("End")
        assert page.evaluate("presses")==["Hangar"]
        assert not page.locator(".flight-hud").count()
        assert button("Fly manually" if jet else "Runway").is_visible()
        print(model,"returned to hangar with both axes held",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for jet in (False,True):
                check(browser,args,jet)
        finally:
            browser.close()
