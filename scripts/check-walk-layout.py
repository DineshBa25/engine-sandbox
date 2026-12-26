"""Measure walking controls, map and street prompts after leaving the car."""
import argparse
from contextlib import contextmanager
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

road = runpy.run_path(str(Path(__file__).with_name("check-road-view.py")))

MEASURE = """safe=>{
  const [t,r,b,l]=safe, w=innerWidth-r, h=innerHeight-b;
  const rect=e=>e.getBoundingClientRect(), visible=e=>rect(e).width && rect(e).height && getComputedStyle(e).visibility==='visible';
  const by=s=>document.querySelector(s);
  const controls=[...document.querySelectorAll('.sim-header button,.sim-tab,.street-actions button,.on-foot button,.city-toggle')].filter(visible);
  const errors=[];
  for(const el of controls) {
    const box=rect(el), name=el.ariaLabel||el.innerText;
    if(box.top<t-.5||box.left<l-.5||box.bottom>h+.5||box.right>w+.5) errors.push(['outside',name]);
    if(!el.contains(document.elementFromPoint(box.x+box.width*.5,box.y+box.height*.5))) errors.push(['covered',name]);
    if(el.scrollWidth>el.clientWidth+1)errors.push(['overflow',name]);
  }
  const masks=[...document.querySelectorAll('.sim-header,.city-toggle,.street-actions button,.street-actions small,.street-chat,.local-chat button,.walk-pad button,.drawer-rail-toggle')].filter(visible).map(rect);
  if(by('.local-chat')){
    const pad=rect(by('.walk-pad'));
    if(pad.height>93 || pad.bottom<h-35)errors.push(['displaced arrows',pad.height,pad.bottom]);
    for(const el of document.querySelectorAll('.local-chat button')){
      if(rect(el).height<40 || el.scrollHeight>el.clientHeight+1)
        errors.push(['small or clipped',el.innerText]);
    }
  }
  const drawer=rect(by('.drawer-rail-toggle')),header=rect(by('.sim-header'));
  const chat=by('.street-chat');
  const overlap=chat?Math.round(Math.max(0,Math.min(drawer.right,rect(chat).right)-Math.max(drawer.left,rect(chat).left))*
    Math.max(0,Math.min(drawer.bottom,rect(chat).bottom)-Math.max(drawer.top,rect(chat).top))):0;
  const scene=rect(by('.converter-stage canvas'));
  let open=0,total=0,center=0;
  for(let x=l+2;x<w;x+=4)for(let y=t+2;y<h;y+=4){
    total++;
    const blocked=x<scene.left || x>=scene.right || y<scene.top || y>=scene.bottom ||
      masks.some(m=>x>=m.left&&x<m.right&&y>=m.top&&y<m.bottom);
    if(!blocked)open++;
    if(blocked && x>l+(w-l)*.27 && x<l+(w-l)*.73 && y>t+(h-t)*.36 && y<t+(h-t)*.62)center++;
  }
  return {free:Math.round(1000*open/total)/10,center,overlap,inHeader:drawer.bottom<=header.bottom+.5,errors};
}"""


@contextmanager
def forward_taps(page, cdp):
    tap_held = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))["tap_while_holding"]
    forward = page.get_by_role("button", name="Forward", exact=True).bounding_box()
    held = [{"x":forward["x"]+forward["width"]/2, "y":forward["y"]+forward["height"]/2, "id":3}]
    cdp.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":held})

    def choose(button):
        tap_held(page, cdp, held, button)
        page.evaluate("advanceGraphics([2,25,false])")
        # Street controls also refresh on a wall-clock interval.
        page.wait_for_timeout(180)
        page.evaluate("settle()")

    try:
        yield choose
    finally:
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
        page.evaluate("settle()")


def talk(page, cdp, baseline):
    prompt = page.locator(".walk-prompt button")
    chat = page.locator(".local-chat")
    assert "Listen in" in prompt.inner_text()
    with forward_taps(page, cdp) as choose:
        choose(prompt)
        if baseline:
            assert not chat.is_visible() and prompt.is_visible()
        else:
            assert chat.is_visible(), page.locator(".on-foot").inner_text()
            options = chat.locator(".chat-options button")
            choose(options.first)
            assert "Paws Park" in chat.inner_text(), chat.inner_text()
            choose(options.nth(1))
            assert "Alder Motors" in chat.inner_text() and "Set GPS" in options.first.inner_text()
    if baseline:
        prompt.tap()
        page.evaluate("advanceGraphics([3,35,false])")
        chat.wait_for()
        print("Second finger ignored, single tap opened conversation", flush=True)
        return
    print("Held Forward through Listen in and both questions", flush=True)


def route(page, cdp):
    chat = page.locator(".local-chat")
    button = chat.locator(".chat-options button").first
    with forward_taps(page, cdp) as choose:
        choose(button)
        assert "Alder Motors is on your GPS" in chat.inner_text() and "Thanks" in button.inner_text()
        choose(button)
    assert not chat.is_visible()
    print("Selected Alder Motors and closed the conversation with a second finger", flush=True)


def check(browser, args):
    page = browser.new_page(viewport={"width":400, "height":320}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e:errors.append(str(e)))
    page.on("console", lambda m:errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r:errors.append(r.url) if r.status >= 400 else None)
    cdp = page.context.new_cdp_session(page)
    page.add_init_script(road["layout"]["DRIVER"] + road["quality"]["PROBE"] + """
        let seed=421;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    # Drive as far as the coffee stand before walking. At the starting
    # position there need not be a person or a street prompt nearby.
    def pedal(axis, y, frames):
        box = page.locator(".road-pedal."+axis).bounding_box()
        finger = {"x":box["x"]+box["width"]/2, "y":box["y"]+box["height"]*y, "id":1}
        cdp.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[finger]})
        page.evaluate("n=>advanceGraphics([n,60,false])", frames)
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})

    pedal("throttle", .25, 36)
    pedal("brake", .06, 35)
    action = page.locator(".street-actions > button").first
    action.tap()
    page.evaluate("advanceGraphics([12,60,false])")
    page.evaluate("settle()")
    assert page.locator(".walk-pad").is_visible()
    margins = {(390,844):[47,0,34,0], (844,390):[0,47,21,47]}
    assert page.locator(".street-chat").is_visible()
    if args.talk:
        talk(page, cdp, args.baseline)
        if args.baseline:
            assert not errors, errors[:4]
            page.close()
            return
    metrics = []
    for w, h in road["SIZES"]:
        page.set_viewport_size({"width":w, "height":h})
        safe = margins.get((w,h),[0]*4)
        cdp.send("Emulation.setSafeAreaInsetsOverride", {"insets":dict(zip(["top","right","bottom","left"],safe))})
        page.evaluate("settle()")
        page.evaluate("v=>advanceGraphics([2,50,v])", bool(args.capture))
        result = page.evaluate(MEASURE, safe)
        metrics.append(result)
        print(w, h, result, flush=True)
        if args.capture:
            name = "chat" if args.talk else "street"
            page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        if not args.baseline:
            assert not result["errors"] and not result["overlap"] and result["inHeader"], result
            if args.talk:
                assert result["free"] >= 55 and result["center"] < 160, result
            elif w in (320,400,844):
                tap("Open city map")
                tap("Close city map")
                tap("Show simulator panels")
                tap("Hide simulator panels")
                tap("Hide UI")
                assert not page.locator(".walk-pad").is_visible()
                tap("Show controls")
                assert page.locator(".walk-pad").is_visible()
    if args.baseline:
        assert any(r["overlap"] for r in metrics)
    if args.talk:
        route(page, cdp)
    action.tap()
    page.evaluate("advanceGraphics([6,60,false])")
    assert page.locator(".road-wheel").is_visible()
    assert not errors, errors[:4]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--talk", action="store_true")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
