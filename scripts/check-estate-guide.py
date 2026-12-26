"""Walk at the Glasshouse and inspect the six real estate maps using touch."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts=Path(__file__).parent
lake=runpy.run_path(str(scripts/"check-lakeside.py"))
flight=runpy.run_path(str(scripts/"check-flight-view.py"))
SIZES=flight["SIZES"]
PROBE="""()=>{
  const dialog=document.querySelector('.estate-guide'), plan=dialog.querySelector('.estate-plan');
  const r=plan.getBoundingClientRect(), list=dialog.querySelectorAll('.estate-index button');
  const map=plan.querySelectorAll('g[style] circle');
  const issues=[];
  if(r.width<240||r.height<138)issues.push(["small map",r.width,r.height]);
  if(dialog.scrollWidth>dialog.clientWidth+1)issues.push(["overflow",dialog.scrollWidth,dialog.clientWidth]);
  if(map.length!==list.length || !map.length)issues.push("missing pin");
  const centers=[];
  for(const pin of map){
    const b=pin.getBoundingClientRect();
    const x=b.x+b.width/2,y=b.y+b.height/2;
    if(centers.some(p=>Math.hypot(p.x-x,p.y-y)<b.width*1.1))
      issues.push(["overlapping pin",pin.parentNode.textContent]);
    centers.push({x,y});
    if(b.width<10||b.x<r.left-1||b.right>r.right+1||b.y<r.top-1||b.bottom>r.bottom+1)
      issues.push(["pin",pin.parentNode.textContent,Math.round(b.width)]);
  }
  for(const item of dialog.querySelectorAll('button')) {
    if(item.scrollWidth>item.clientWidth+1||item.scrollHeight>item.clientHeight+1)
      issues.push(["label",item.textContent]);
  }
  return {floor:dialog.querySelector('nav [aria-pressed=true]').innerText,issues,
    box:[Math.round(r.width),Math.round(r.height)],count:list.length};
}"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,is_mobile=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    cdp=page.context.new_cdp_session(page)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(flight["layout"]["DRIVER"]+flight["quality"]["PROBE"]+lake["POSITION"])
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def advance(n=6,draw=False):
        page.evaluate("v=>advanceGraphics(v)",[n,50,draw])

    def touch(kind,*points):
        cdp.send("Input.dispatchTouchEvent",{"type":"touch"+kind,"touchPoints":list(points)})
        page.evaluate("settle()")

    def tap(item):
        item.tap(timeout=20000)
        page.evaluate("settle()")

    def button(label):
        return page.get_by_role("button",name=label,exact=True)

    guide=page.locator(".estate-button")
    dialog=page.locator(".estate-guide")
    floor=dialog.locator("nav button")
    marker=dialog.locator('.estate-plan > g[pointer-events="none"]')
    tap(button("Walk"))
    advance(10)
    print("At the estate",page.locator(".street-actions").inner_text(),flush=True)
    assert guide.is_visible()
    pad=button("Forward").bounding_box()
    owner={"x":pad["x"]+pad["width"]/2,"y":pad["y"]+pad["height"]/2,"id":1}
    touch("Start",owner)
    flight["tap_while_holding"](page,cdp,[owner],guide)
    held=dialog.is_visible()
    if args.baseline:
        touch("End")
        if not held:
            tap(guide)
        before=page.evaluate(PROBE)
        print("Held",held,before,flush=True)
        assert not held and before["box"]==[18,18]
        return
    assert held
    initial=marker.get_attribute("transform")
    advance(15)
    assert marker.get_attribute("transform")==initial
    flight["tap_while_holding"](page,cdp,[owner],button("Close estate guide"))
    assert not dialog.is_visible()
    advance(10)
    touch("End")
    tap(guide)
    assert marker.get_attribute("transform")==initial
    print("No drift during or after a held step",initial,flush=True)
    # Playwright taps can scroll a target into view automatically. Reach the
    # index by swiping up from the drawing as a player on a short phone would.
    for i in range(10):
        cdp.send("Input.dispatchTouchEvent",{
            "type":"touchMove" if i else "touchStart",
            "touchPoints":[{"x":184,"y":260-i*17,"id":2}]})
    touch("End")
    page.wait_for_timeout(850)
    scrolled=dialog.evaluate("e=>e.scrollTop")
    print("Index swipe",scrolled,flush=True)
    assert scrolled>55 and dialog.is_visible()
    dialog.evaluate("e=>e.scrollTop=0")
    problems=[]
    for w,h in SIZES:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        advance(2,True)
        readings=[]
        for idx in (1,0,2,3,4,5):
            dialog.evaluate("el=>el.scrollTop=0")
            tap(floor.nth(idx))
            result=page.evaluate(PROBE)
            if result["issues"]:
                problems.append((w,h,result))
            readings.append((result["box"],result["count"]))
            if idx==1 and args.capture:
                page.screenshot(path=args.capture/f"estate-{w}x{h}.png")
        print(w,h,readings,flush=True)
    page.set_viewport_size({"width":400,"height":320})
    page.evaluate("settle()")
    for idx in range(6):
        dialog.evaluate("el=>el.scrollTop=0")
        tap(floor.nth(idx))
        pin=dialog.locator(".estate-plan g[style]").first
        name=pin.locator("title").text_content()
        tap(pin if idx%2 else dialog.locator(".estate-index button").first)
        assert not dialog.is_visible() and name in page.locator(".estate-heading").inner_text(),name
        print("Route",name,flush=True)
        tap(button("End walking route"))
        tap(guide)
    tap(button("Close estate guide"))
    assert not dialog.is_visible()
    page.keyboard.press("i")
    page.evaluate("settle()")
    assert dialog.is_visible()
    page.keyboard.press("Escape")
    page.evaluate("settle()")
    assert not dialog.is_visible()
    tap(button("Back to car"))
    advance(10)
    assert page.locator(".road-wheel").is_visible()
    page.close()
    assert not errors,errors[:5]
    assert not problems,problems[:6]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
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
