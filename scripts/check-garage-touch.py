"""Take a parking ticket and open the garage plan without releasing the brake."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts=Path(__file__).parent
grade=runpy.run_path(str(scripts/"check-neutral-grade.py"))
tap_held=runpy.run_path(str(scripts/"check-flight-view.py"))["tap_while_holding"]
POSITION="""
localStorage.setItem('port-alder.v1.truck',JSON.stringify({
  x:-1563.6,z:-602,height:0,heading:-Math.PI/2,pitch:0,bank:0
}));
window.passClicks=0;
document.addEventListener("click",e=>{
  if(e.target.closest(".parking-pass"))passClicks++;
},true);
"""


PLAN="""()=>{
    const box=el=>el.getBoundingClientRect(), plan=document.querySelector(".deck-plan");
    const bounds=box(plan), diagram=box(plan.querySelector("svg"));
    const errors=[];
    if(bounds.left<0||bounds.top<0||bounds.right>innerWidth||bounds.bottom>innerHeight)
      errors.push("outside screen");
    if(diagram.height<88||diagram.width<88)errors.push("small diagram");
    if(plan.scrollWidth>plan.clientWidth+1 || plan.scrollHeight>plan.clientHeight+1)
      errors.push("overflow");
    const hud=box(document.querySelector(".road-hud"));
    if(bounds.top<hud.bottom)errors.push("gauges");
    const touchTargets=document.querySelectorAll(".street-actions button,.deck-plan select,.road-pedal,.road-wheel,.road-hud button,.signal-buttons button,.gear-buttons button,.pad-tools button");
    for(const el of touchTargets){
      const b=box(el);
      if(!b.width||el.disabled||getComputedStyle(el).visibility==="hidden")continue;
      const label=el.ariaLabel||el.textContent;
      if(!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
        errors.push(["miss",label]);
      if(!plan.contains(el) && Math.min(bounds.right,b.right)-Math.max(bounds.left,b.left)>.5 &&
              Math.min(bounds.bottom,b.bottom)-Math.max(bounds.top,b.top)>.5)
        errors.push(["overlap",label]);
    }
    return {errors,diagram:[diagram.width,diagram.height]};
}"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,
                          is_mobile=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(grade["layout"]["DRIVER"]+grade["quality"]["PROBE"]+grade["ROAD"]+POSITION)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    initial=page.evaluate("roll([12,false])")
    ticket=page.locator("button.parking-pass")
    brake=page.locator(".road-pedal.brake")
    plan=page.locator(".deck-plan")
    print("Arrival",initial,page.locator(".street-actions").inner_text(),flush=True)
    assert ticket.is_visible() and "Take ticket" in ticket.text_content()
    assert ticket.get_attribute("title")=="Orchard House"

    def press():
        b=brake.bounding_box()
        point={"x":b["x"]+b["width"]/2,"y":b["y"]+5,"id":1}
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
        page.evaluate("settle()")
        assert brake.get_attribute("aria-valuenow")=="100"
        return [point]

    def lift():
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        page.evaluate("settle()")
        assert brake.get_attribute("aria-valuenow")=="0"

    def act(held):
        count=page.evaluate("passClicks")
        tap_held(page,cdp,held,ticket)
        state=page.evaluate("roll([6,false])")
        actual=page.evaluate("passClicks")
        print(count,actual,ticket.text_content(),state["brake"],flush=True)
        assert actual==count+1,"The parking action needs exactly one click with the brake held"
        assert brake.get_attribute("aria-valuenow")=="100" and state["speed"]==0

    held=press()
    act(held)
    page.evaluate("roll([15,false])")
    assert "Ticket 001" in ticket.text_content(),ticket.text_content()
    lift()
    issues=[]
    for w,h in grade["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        held=press()
        act(held)
        assert plan.is_visible() and "Ticket 001" in plan.inner_text()
        page.evaluate("roll([4,true])")
        view=page.evaluate(PLAN)
        print(w,h,"plan",plan.bounding_box(),view,flush=True)
        if view["errors"]:
            issues.append((w,h,view))
        if w==400:
            picker=plan.get_by_role("combobox")
            picker.evaluate("""el=>{
                window.levelPicker=0;
                el.showPicker=()=>{window.levelPicker++};
            }""")
            tap_held(page,cdp,held,picker)
            assert page.evaluate("levelPicker")==1
            picker.select_option(value="2")
            assert plan.get_by_role("img").get_attribute("aria-label").startswith("B2 ")
            picker.select_option(value="1")
            assert brake.get_attribute("aria-valuenow")=="100"
        if args.capture:
            page.screenshot(path=args.capture/f"pass-{w}x{h}.png")
        act(held)
        assert not plan.is_visible()
        lift()
    ticket.tap()
    assert plan.is_visible()
    ticket.tap()
    assert not plan.is_visible()
    page.keyboard.press("p")
    page.evaluate("settle()")
    assert plan.is_visible()
    page.keyboard.press("p")
    page.evaluate("settle()")
    assert not plan.is_visible()
    page.close()
    assert not errors,errors[:5]
    assert not issues,issues


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
