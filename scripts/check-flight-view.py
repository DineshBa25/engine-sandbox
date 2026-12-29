"""Measure the open view and fly with simultaneous inputs on both aircraft."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

insets = runpy.run_path(str(Path(__file__).with_name("check-insets.py")))
deck = insets["flight"]
quality = insets["quality"]
layout = deck["layout"]
SIZES = [(400, 320), (320, 480)] + layout["VIEWS"]
# Measure the visible scene separately from the surface reserved for touch.
# A clear yoke still owns its entire rectangle for hit tests and gestures.
SIGHT = """safe=>{
  const rect=e=>e.getBoundingClientRect(), canvas=rect(document.querySelector('.sim-stage canvas'));
  const [t,r,b,l]=safe, w=innerWidth, h=innerHeight;
  const items=[...document.querySelectorAll('.sim-stage button,.sim-stage input,.sim-stage [role=slider],.flight-stick,.sim-slider,.hud-tape,.hud-surfaces .step,.jet-ils,.hud-mixture,.hud-message,.sim-camera-row,.routes,.glances,.flight-hint,.look-tools,.hud-power>span,.city-toggle')].filter(e=>rect(e).width && rect(e).height && getComputedStyle(e).visibility!=="hidden");
  const masks=[], guides=[], errors=[];
  for(const e of items) {
    const box=rect(e), x=box.x+box.width*.5, y=box.y+box.height*.5;
    const clear=e.matches('.flight-stick,.flight-pedals [role=slider]') &&
      e.closest('.flight-hud[data-translucent=true]') && matchMedia('(pointer:coarse)').matches;
    if(clear) {
      const style=getComputedStyle(e);
      if(style.backgroundColor!=='rgba(0, 0, 0, 0)' ||
         (e.matches('.flight-stick') ? style.backgroundImage.includes('radial-gradient') : style.backgroundImage!=='none'))
        errors.push(['pad fill',e.className]);
      // Count the moving indicators as obstructions. Include direction
      // labels in the occupied area even when the runway shows through.
      masks.push(...Array.from(e.querySelectorAll('i'),rect));
      guides.push(...Array.from(e.querySelectorAll('span'),rect));
    }else masks.push(box);
    if(box.left<l-.5 || box.right>w-r+.5 || box.top<t-.5 || box.bottom>h-b+.5)
      errors.push(['outside',e.className, e.textContent.slice(0,30)]);
    if(e.matches('button,input,[role=slider],.flight-stick') && !e.closest('.fine-lever') && !e.contains(document.elementFromPoint(x,y)))
      errors.push(['covered',e.className,e.ariaLabel]);
    if(e.matches('.sim-slider input,.flight-slider input')) {
      const style=getComputedStyle(e);
      if(style.backgroundImage==='none' || style.backgroundColor==='rgba(0, 0, 0, 0)' ||
         box.height-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth)<3)
        errors.push(['missing slider track', e.ariaLabel]);
    }
    if(e.matches('.flight-hud[data-large=true] .hud-surfaces button') && Math.min(box.width,box.height)<44)
      errors.push(['small target',e.ariaLabel,box.width,box.height]);
    if(e.matches('button,.sim-slider,.step') && e.scrollWidth>e.clientWidth+1)
      errors.push(['overflow',e.textContent,e.scrollWidth,e.clientWidth]);
  }
  for(const el of document.querySelectorAll('.hud-tape span')) {
    const style=getComputedStyle(el);
    if(style.display==='none')continue;
    const expected=el.matches(':nth-child(2)') ? 'rgb(172, 229, 255)' : 'rgb(255, 255, 255)';
    if(style.color!==expected || Number(style.fontWeight)<600)
      errors.push(['dim flight reading',el.ariaLabel,style.color,style.fontWeight]);
  }
  let open=0, total=0, horizon=0, guidePixels=0;
  for(let y=t+2;y<h-b;y+=4)for(let x=l+2;x<w-r;x+=4) {
    total++;
    const outside=m=>x<m.left||x>=m.right||y<m.top||y>=m.bottom;
    const visible=x>=canvas.left&&x<canvas.right&&y>=canvas.top&&y<canvas.bottom&&masks.every(outside);
    const label=!guides.every(outside);
    if(visible&&!label)open++;
    if(x>w*.25 && x<w*.75 && y>h*.28 && y<h*.6){
      if(!visible)horizon++;
      if(label)guidePixels+=16;
    }
  }
  if(guidePixels>total*16*.01)errors.push(["direction labels over horizon",guidePixels]);
  return {canvas:[canvas.width,canvas.height],open:Math.round(1000*open/total)/10,horizon,guidePixels,errors};
}"""


# Probe the hit areas independently of the visible background. Reserve space
# for the largest readings even when the current flight is still at rest.
BAR = """()=>{
  const cells = Array.from(document.querySelectorAll('.hud-tape span'),s=>s.firstChild);
  const old = cells.map(n=>n.data);
  const errors=[];
  for (const sample of [old,['298','359°','35000','-2300']]) {
    cells.forEach((n,i)=>n.data=sample[i]);
    for (const button of document.querySelectorAll('.hud-bar button')) {
      const r=button.getBoundingClientRect(), name=button.ariaLabel;
      if (button.scrollWidth>button.clientWidth+1) errors.push([name,'clipped']);
      for (const dx of [-21,0,21]) for (const dy of [-21,0,21]) {
        const hit=document.elementFromPoint(r.x+r.width/2+dx,r.y+r.height/2+dy);
        if (!button.contains(hit)) errors.push([name,dx,dy]);
      }
    }
  }
  cells.forEach((n,i)=>n.data=old[i]);
  return errors;
}"""


def check_warning_tools(page, kind, expected, draw, capture=None):
    """Check a live approach warning with each toolbar open and both yoke sizes."""
    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    session = page.context.new_cdp_session(page)
    probe = """()=>{
        const message=document.querySelector('.hud-message');
        const box=message.getBoundingClientRect(), hud=document.querySelector('.flight-hud').getBoundingClientRect();
        const overlaps=[];
        for (const e of document.querySelectorAll('.flight-hud button,.hud-inputs>*,.hud-mixture,.hud-adjust,.hud-bar')) {
            const b=e.getBoundingClientRect();
            if(b.width && b.height && box.top<b.bottom-.5 && box.bottom>b.top+.5 &&
               box.right>b.left+.5 && box.left<b.right-.5) overlaps.push(e.ariaLabel || e.className);
        }
        return {start:Math.round(box.top),end:Math.round(box.bottom),text:message.textContent,
            over:box.top<innerHeight*.56 && box.bottom>innerHeight*.32,
            outside:box.left<hud.left-.5 || box.right>hud.right+.5 || box.top<hud.top-.5 || box.bottom>hud.bottom+.5,
            overlaps};
    }"""
    actions = [("Flaps and trim", ".hud-adjust"), ("Camera views", ".hud-views")]
    if kind == "skyhawk":
        actions.append(("Adjust mixture", ".hud-mixture"))
    for large in [False, True]:
        if large:
            tap("Flight menu")
            tap("Flight control settings")
            page.get_by_role("checkbox", name="Larger flight controls").check()
            page.get_by_role("slider", name="Raise flight controls").press("End")
            tap("Done")
        for w, h, *safe in [*SIZES, (812, 375, 0, 44, 21, 44), (852, 393, 0, 0, 24, 59)]:
            page.set_viewport_size({"width": w, "height": h})
            session.send("Emulation.setSafeAreaInsetsOverride", {
                "insets": dict(zip(["top","right","bottom","left"], safe or [0]*4))})
            page.evaluate("settle()")
            pads = page.locator(".hud-inputs")
            original = pads.bounding_box()
            for action, selector in actions:
                if action == "Adjust mixture":
                    tap("Flight menu")
                tap(action)
                assert page.locator(selector).is_visible()
                if capture and not large and not safe and action == "Flaps and trim":
                    draw()
                    page.screenshot(path=capture / f"{kind}-alert-{w}x{h}.png")
                result = page.evaluate(probe)
                print(kind, w, h, large, action, result, flush=True)
                assert result["text"] == expected and not result["overlaps"], result
                assert not result["over"] and not result["outside"], result
                current = pads.bounding_box()
                assert all(abs(original[k]-current[k]) < .5 for k in original), (original,current)
                tap("Close mixture" if action == "Adjust mixture" else action)


def tap_while_holding(page, cdp, points, button, offset=(0, 0)):
    """Release just the button finger. Keep all the other contacts down."""
    assert button.is_visible() and button.is_enabled(), button
    rect = button.bounding_box()
    contact = {"x": rect["x"] + rect["width"]*.5 + offset[0],
               "y": rect["y"] + rect["height"]*.5 + offset[1], "id": 7}
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [*points, contact]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [contact]})
    page.evaluate("settle()")


def check(browser, args, jet):
    mode = "jet" if jet else "aircraft"
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"])
    suffix = "?city" if args.city else ""
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html{suffix}")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap(timeout=18000)
        page.evaluate("settle()")

    def advance(render=False, n=3):
        page.evaluate("v=>advanceGraphics(v)", [n, 80, render])

    def adjust():
        page.locator("button.hud-tape").evaluate("e=>{e.click();return settle()}")

    def resize(w, h, safe):
        page.set_viewport_size({"width": w, "height": h})
        cdp.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": dict(zip(["top", "right", "bottom", "left"], safe))})
        page.evaluate("settle()")

    def exercise(w, h):
        def point(selector, index):
            box = page.locator(selector).bounding_box()
            return {"x": box["x"] + box["width"]*.82, "id": index,
                    "y": box["y"] + box["height"]*(.8 if index == 1 else .5)}
        points = [point(".flight-stick", 1), point(".rudder-pedal", 2)]
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
        if not args.baseline:
            # Touch feedback must arrive before the next instrument tick.
            page.evaluate("settle()")
            assert page.locator(".flight-stick i").evaluate("e=>parseFloat(e.style.top)>55")
        if args.adjust:
            # Exercise a moving yoke. A stationary hold misses browsers
            # suppressing other fingers' button taps after repeated moves.
            for dx in (-14, -28, -42, -20, 0):
                contact = {**points[0], "x": points[0]["x"] + dx}
                cdp.send("Input.dispatchTouchEvent", {"type":"touchMove", "touchPoints":[contact,points[1]]})
        advance(True, 5)
        x, y = page.locator(".flight-stick i").evaluate("e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")
        yaw = page.locator(".rudder-pedal").get_attribute("aria-valuenow")
        print(mode,w,h,"axes",x,y,yaw,flush=True)
        if args.adjust:
            def third_finger(name, offset=(0, 0)):
                tap_while_holding(page, cdp, points, page.get_by_role("button", name=name, exact=True), offset)
                assert page.locator(".rudder-pedal").get_attribute("aria-valuenow") == yaw
                stick = page.locator(".flight-stick i").evaluate("e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")
                assert stick == [x, y], (name, stick, x, y)

            if not args.focus:
                third_finger("Flight menu", (-20, 0))
                assert page.locator(".hud-menu").is_visible()
                third_finger("Flight menu", (0, -20))
                assert not page.locator(".hud-menu").is_visible()
                third_finger("Camera views", (20, 0))
                assert page.locator(".hud-views").is_visible()
                third_finger("Camera views", (-20, 0))
                assert not page.locator(".hud-views").is_visible()
            # Flaps must be reachable in the default view, before opening any tools.
            third_finger("Extend flaps", (20, 0))
            assert "Flaps 10" in page.locator(".flap-step").text_content()
            third_finger("Retract flaps", (-20, 0))
            third_finger("Adjust trim", (0, 20))
            assert page.locator(".hud-adjust").is_visible(), "Third finger could not open flap controls"
            original = page.locator(".hud-adjust").text_content()
            # Regrip the rudder with the yoke still held.
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [points[1]]})
            page.evaluate("settle()")
            assert page.locator(".rudder-pedal").get_attribute("aria-valuenow") == "0"
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
            page.evaluate("settle()")
            assert page.locator(".hud-adjust").is_visible(), "Rudder closed the flap controls"
            # Two pixels from each outer edge of the larger 44px buttons.
            third_finger("Extend flaps", (20, 0))
            third_finger("Nose up trim", (0, -20))
            settings = page.locator(".hud-adjust").text_content()
            assert ("Flaps 10" in settings and ("Trim 0.5" if jet else "Trim 0.25") in settings), settings
            assert page.locator(".rudder-pedal").get_attribute("aria-valuenow") == yaw
            view = page.evaluate(SIGHT, [0]*4)
            assert not view["errors"] and not view["horizon"], view
        page.screenshot(path=args.capture / f"{mode}-{w}x{h}.png")
        if args.adjust:
            third_finger("Retract flaps", (-20, 0))
            third_finger("Nose down trim", (0, 20))
            assert page.locator(".hud-adjust").text_content() == original
            third_finger("Flaps and trim", (0, -20))
            assert not page.locator(".hud-adjust").count()
        assert min(x,y)>55 and int(yaw)>40
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        if not args.baseline:
            page.evaluate("settle()")
            assert page.locator(".flight-stick i").evaluate("e=>e.style.top==='50%' && e.style.left==='50%'")
        advance()
        assert page.locator(".rudder-pedal").get_attribute("aria-valuenow") == "0"
        if args.adjust:
            for name, offset, paused in [("Pause", (20, 0), True), ("Resume", (0, -20), False)]:
                target = page.get_by_role("button", name=name, exact=True)
                tap_while_holding(page, cdp, [], target, offset)
                assert page.locator(".flight-stick").is_visible() != paused, (w, h, name)
                assert page.locator(".flap-step").is_visible() != paused, (w, h, name, "flaps")
            if args.focus:
                # Pause unmounts the flight inputs. Keep checking identity
                # through tool toggles against the newly resumed yoke.
                page.locator(".flight-stick").evaluate("e=>window.yokeBeforeHide=e")

    def hide_tools():
        page.locator(".flight-stick").evaluate("e=>window.yokeBeforeHide=e")
        tap("Flight menu")
        tap("Hide UI")
        assert page.get_by_role("button",name="Show tools").is_visible()
        assert not page.get_by_role("button",name="Camera views").is_visible()
        assert not page.locator(".sim-console").is_visible()
        assert page.locator(".flight-stick").evaluate("e=>e===window.yokeBeforeHide")

    if args.start_nose:
        if args.capture:
            advance(True)
        tap("Flight control settings")
        group = page.get_by_role("group", name="Runway camera")
        group.get_by_role("button", name="Nose", exact=True).tap()
        page.evaluate("settle()")
        if args.capture:
            group.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            page.screenshot(path=args.capture / f"{mode}-settings-400x320.png")
        tap("Done")
        advance()
    if args.city:
        page.locator(".flight-hud").wait_for()
        tap("Camera views")
        assert page.locator('.sim-cameras [aria-pressed=true]').text_content()=="Chase"
        tap("Chase")
    else:
        tap("Fly manually" if jet else "Runway")
    if args.nose:
        tap("Camera views")
        tap("Nose")
        assert page.locator('.sim-cameras [aria-pressed=true]').text_content()=="Nose"
    elif not jet and not args.city and not args.start_nose:
        if not args.baseline:
            tap("Camera views")
        tap("Cockpit")
    if args.capture:
        page.evaluate("stepFrame()")
    if args.start_nose:
        tap("Camera views")
        assert page.locator('.sim-cameras [aria-pressed=true]').text_content()=="Nose"
        tap("Nose")
    sizes = SIZES if args.capture else [*deck["VIEWS"], *insets["VIEWS"]]
    for large in ([True] if args.capture else [False, True]):
        if large or args.focus or args.raised:
            if not args.baseline:
                tap("Flight menu")
            tap("Flight control settings")
            if large:
                for key in ["Larger flight controls", "Swap yoke side"]:
                    page.get_by_role("checkbox", name=key, exact=True).check()
                if jet or not args.baseline:
                    page.get_by_role("slider", name="Distance from edges").press("End")
            if args.raised:
                setting=page.get_by_role("slider", name="Raise flight controls", exact=True)
                if not large or args.capture:
                    assert setting.input_value()=="0"
                    setting.tap()
                    assert 24 <= int(setting.input_value()) <= 40
                    setting.fill("64")
                assert setting.input_value()=="64"
            if args.focus:
                page.get_by_role("checkbox", name="Keep flight controls visible").check()
            tap("Done")
            if args.focus:
                hide_tools()
        seen = []
        for w, h, *safe in sizes:
            safe = safe or [0]*4
            resize(w, h, safe)
            view = page.evaluate(SIGHT, safe)
            if not args.baseline:
                lift=page.locator(".hud-inputs").evaluate("""row=>
                    row.parentElement.getBoundingClientRect().bottom-row.getBoundingClientRect().bottom""")
                view["lift"]=round(lift,1)
                if args.raised:
                    assert 0 <= lift <= 64.5 and (h>400 or lift<64), (w,h,safe,view)
                    if h>=760:
                        assert abs(lift-64)<1, (w,h,safe,view)
                    if (w,h)==(400,320) and not any(safe):
                        assert lift>0, (w,h,safe,view)
                else:
                    assert abs(lift)<1, (w,h,safe,view)
            if large and not args.baseline:
                misses = page.evaluate(BAR)
                if misses:
                    errors.append((mode,w,h,safe,"instruments or top buttons",misses[:4]))
            if (w,h) in SIZES or view["errors"]:
                print(mode, large, w, h, safe, view, flush=True)
            if not args.baseline and (view["errors"] or view["canvas"] != [w,h] or view["horizon"] or view["open"]<60):
                errors.append((mode, large, w,h,safe,view))
            if args.adjust and not args.capture:
                adjust()
                assert page.locator(".hud-adjust").is_visible()
                panel = page.evaluate(SIGHT, safe)
                if panel["errors"] or panel["horizon"]:
                    errors.append((mode,large,w,h,safe,panel))
                if (w,h) == (400,320):
                    print(mode,"open controls",w,h,panel,flush=True)
                adjust()
                assert not page.locator(".hud-adjust").count()
            seen.append(view["open"])
            if args.capture:
                exercise(w, h)
        if args.focus:
            tap("Show tools")
            assert page.locator(".flight-stick").evaluate("e=>e===window.yokeBeforeHide")
            assert page.locator(".flap-step").is_visible()
            assert page.get_by_role("button",name="Camera views").is_visible()
            assert not page.locator(".hud-menu").is_visible()
            hide_tools()
            tap("Pause")
            assert not page.locator(".flight-stick").is_visible()
            tap("Resume")
            assert page.locator(".flight-stick").is_visible()
            tap("Show tools")
        print(mode,large,"checked",len(seen),"minimum",min(seen),"errors",len(errors),flush=True)
    if args.raised and not args.city:
        resize(390,844,[0]*4)
        page.reload()
        page.locator(".sim-stage canvas").wait_for(state="attached")
        tap("Fly manually" if jet else "Runway")
        tap("Flight menu")
        tap("Flight control settings")
        setting=page.get_by_role("slider", name="Raise flight controls", exact=True)
        assert setting.input_value()=="64"
        tap("Reset defaults")
        assert setting.input_value()=="0"
        tap("Done")
        row=page.locator(".hud-inputs")
        assert row.evaluate("e=>getComputedStyle(e).marginBottom")=="0px"
    page.close()
    assert not errors,errors[:5]


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--city", action="store_true", help="Start in the air over Port Alder")
    cli.add_argument("--nose", action="store_true", help="Use the unobstructed forward camera")
    cli.add_argument("--start-nose", action="store_true", help="Choose Nose in the hangar before manual entry")
    cli.add_argument("--adjust", action="store_true", help="Exercise flaps and trim in flight view")
    cli.add_argument("--raised", action="store_true", help="Check the highest requested control position")
    cli.add_argument("--focus", action="store_true", help="Hide tools and keep the compact flight controls")
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--mode", choices=["jet","aircraft"])
    args=cli.parse_args()
    if args.start_nose and (args.city or args.nose or args.baseline):
        cli.error("--start-nose requires a manual runway start without a camera override")
    if (args.focus or args.raised) and args.baseline:
        cli.error("--focus and --raised require the compact flight view")
    if args.city and (args.adjust or args.baseline):
        cli.error("--adjust and --baseline require a runway start")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["jet","aircraft"]:
                check(browser,args,mode=="jet")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
