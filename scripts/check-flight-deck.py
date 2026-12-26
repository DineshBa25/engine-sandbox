"""Check flight controls, camera changes and gestures from short phones to tall tablets."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

layout = runpy.run_path(str(Path(__file__).with_name("check-layout.py")))
touch = runpy.run_path(str(Path(__file__).with_name("check-centering.py")))
SCENES = ["skyhawk", "jet"]
SHORT_PORTRAIT = [
    (320, 480), (320, 520), (320, 540), (344, 497), (360, 510), (375, 550), (376, 480),
    (390, 550), (399, 558), (399, 559), (399, 580), (399, 581),
]
PORTRAIT = SHORT_PORTRAIT + [
    (761, 900), (800, 1080), (820, 1180), (912, 1368), (960, 1440), (961, 1440),
]
VIEWS = layout["VIEWS"] + PORTRAIT + [
    (400, 320), (412, 320), (420, 320), (421, 320), (430, 320), (439, 320), (440, 320),
    (460, 320), (480, 320), (481, 320), (499, 320), (500, 320), (511, 320), (512, 320),
    (539, 320), (559, 320), (560, 320), (640, 360), (711, 375), (720, 375), (721, 375),
    (760, 390), (920, 430), (375, 630), (711, 860), (1024, 768),
    (500, 340), (568, 350), (720, 400), (721, 401), (390, 581), (710, 581), (711, 581),
]

MEASURE = """() => {
  const rect=e=>e.getBoundingClientRect(), stage=rect(document.querySelector('.sim-stage'));
  const errors=[], name=e=>e.ariaLabel||e.textContent.trim().slice(0,22)||e.className;
  const items=[...document.querySelectorAll('button,input,[role=slider],.flight-stick')]
    .filter(e=>e.offsetWidth && e.offsetHeight && getComputedStyle(e).visibility==="visible" && !e.closest('dialog'));
  const boxes=items.map(rect);
  for(const [i,e] of items.entries()) {
    const b=boxes[i], hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    const surface=e.closest('label.fine-lever') ?? e;
    if(b.left< -1 || b.top< -1 || b.right>innerWidth+1 || b.bottom>innerHeight+1 ||
       (!e.disabled && !surface.contains(hit))) errors.push([name(e),Math.round(b.x),Math.round(b.y),hit?.className]);
    for(let j=i+1;j<items.length;j++){
      const r=boxes[j], x=Math.min(b.right,r.right)-Math.max(b.left,r.left),
            y=Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top);
      if(x>1 && y>1)errors.push([name(e),name(items[j]),Math.ceil(x),Math.ceil(y)]);
    }
  }
  if (document.documentElement.scrollWidth>innerWidth+1) errors.push('horizontal scroll');
  if (document.querySelector('.flight-stick,.use-touch') && stage.height<140)
    errors.push(['flight viewport',Math.round(stage.height)]);
  const look=document.querySelector('.glances');
  if (look?.offsetWidth && document.querySelector('.sim-actions')?.offsetWidth && look.childElementCount===4 && innerWidth>=400 && innerWidth<500 && innerHeight<=580) {
    const gap=rect(look).top-rect(document.querySelector('.sim-actions')).bottom;
    if (gap<44) errors.push(['forward view',Math.round(gap)]);
  }
  // The hangar has no flying controls. Check the actual space for the model
  // and every engine reading between the toolbar and the bottom of the page.
  if (document.querySelector('.jet-deck')) {
    const gap=rect(document.querySelector('.sim-camera-row')).top-rect(document.querySelector('.sim-actions')).bottom;
    const toggle=document.querySelector('.jet-gauges');
    const folded=toggle?.offsetWidth && toggle.getAttribute('aria-expanded')==='false';
    if (gap<(folded ? 118:44)) errors.push(['hangar view',Math.round(gap)]);
    const readings=document.querySelectorAll('.jet-engine .instruments>div');
    if (readings.length!==8) errors.push('missing engine readings');
    for (const e of readings)
      if (folded ? e.offsetWidth : !e.offsetWidth || rect(e).bottom>innerHeight+1)
        errors.push(['engine reading',name(e)]);
  }
  const panel=document.querySelector('.flight-workspace,footer.sim-console');
  if (panel && panel.scrollHeight>panel.clientHeight+1)
    errors.push(['panel scroll',panel.scrollHeight-panel.clientHeight]);
  const map=document.querySelector('.city-toggle'), hint=document.querySelector('.flight-hint');
  if (map && hint && rect(map).right>rect(hint).left && rect(map).bottom>rect(hint).top &&
      rect(map).top<rect(hint).bottom) errors.push('flight hint covered by map');
  const routes=document.querySelector('.routes');
  if (routes?.offsetWidth && innerWidth>760 && innerWidth<=960 && innerHeight>580) {
    const gap=rect(routes).top-rect(document.querySelector('.sim-actions')).bottom;
    if (gap<4) errors.push(['route buttons',gap]);
  }
  for(const el of document.querySelectorAll('.flight-slider,.flaps,.instruments dd,.step'))
    if(el.scrollWidth>el.clientWidth+1)errors.push([el.textContent,el.scrollWidth,el.clientWidth]);
  return errors;
}"""


def exercise(page, scene):
    session = page.context.new_cdp_session(page)

    def point(selector, x, y, finger):
        box = page.locator(selector).bounding_box()
        return {"x": box["x"] + x * box["width"], "y": box["y"] + y * box["height"], "id": finger}

    points = [point(".flight-stick", .82, .82, 1), point(".rudder-pedal", .85, .5, 2)]
    session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
    page.wait_for_timeout(120)
    page.evaluate("stepFrame()")
    axes = page.evaluate("readStick()")
    yaw = int(page.locator(".rudder-pedal").get_attribute("aria-valuenow"))
    print(scene, page.viewport_size, "simultaneous yoke and rudder", axes, yaw, flush=True)
    assert min(axes) > 10 and yaw > 50
    session.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []})
    session.detach()
    page.evaluate("settle()")
    assert page.locator(".rudder-pedal").get_attribute("aria-valuenow") == "0"


def target_sizes(page):
    return page.evaluate("""() => {
      const [stick,pedal,lever]=['.flight-stick','.rudder-pedal','.flight-slider input,.flight .sim-slider input']
        .map(s=>document.querySelector(s).getBoundingClientRect());
      return [stick.width,stick.height,pedal.width,pedal.height,lever.height].map(Math.round);
    }""")


def select_large(page, scene, click, resize, capture):
    sizes = layout['VIEWS'] + [(320, 480), (400, 320)]
    standard = {}
    for w, h in sizes:
        resize(w, h)
        standard[w, h] = target_sizes(page)
    resize(320, 480)
    click("Flight control settings")
    option = page.get_by_role("checkbox", name="Larger flight controls")
    assert not option.is_checked()
    option.evaluate("e=>e.closest('label').scrollIntoView({block:'center'})")
    page.evaluate("settle()")
    box = option.bounding_box()
    page.touchscreen.tap(box['x'] + box['width']/2, box['y'] + box['height']/2)
    page.evaluate("settle()")
    assert option.is_checked()
    if capture:
        page.screenshot(path=capture / f"{scene}-size-setting-320x480.png")
    click("Done")
    for w, h in sizes:
        resize(w, h)
        after = target_sizes(page)
        before = standard[w, h]
        print(scene, w, h, "yoke, pedal and lever height", before, "->", after, flush=True)
        assert all(b <= a for b, a in zip(before, after))
        assert after[1] > before[1] and after[3] > before[3]
    click("Flight control settings")
    assert option.is_checked()
    click("Done")


def check(browser, port, scene, capture, large):
    page = browser.new_page(viewport={"width": 480, "height": 320}, is_mobile=True, has_touch=True)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    # Use full software WebGL for captures. The larger geometry sweep steps the
    # same simulation with GPU draws suppressed.
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + ("" if capture else touch["DRIVER"]))
    page.goto(f"http://127.0.0.1:{port}{layout['SCENES'][scene][0]}")
    page.wait_for_selector(".sim-stage canvas", state="attached")

    def click(label):
        if label in ("Cockpit", "Chase", "Cabin"):
            layout["show_panel_cameras"](page)
        page.get_by_role("button", name=label, exact=True).evaluate("e=>e.click()")
        page.evaluate("settle()")

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    def compact():
        click("Flight control settings")
        click("Connect gamepad")
        page.get_by_role("checkbox", name="Hide touch pads with gamepad").evaluate("e=>e.click()")
        click("Done")
        page.evaluate("stepFrame()")
        page.locator(".use-touch").wait_for(state="attached")

    def sweep(name, views):
        for width, height in views:
            resize(width, height)
            issues = page.evaluate(MEASURE)
            if issues:
                print(scene, name, width, height, issues, flush=True)
                errors.append((name, width, height))
        print(scene, name, len(views), "sizes measured", flush=True)

    piston = scene == "skyhawk"
    narrow = [(w, h) for w, h in VIEWS if 400 <= w < 500] + PORTRAIT
    page.evaluate("document.fonts.ready")
    if capture:
        for width, height in [(400, 320), (320, 480)]:
            resize(width, height)
            page.evaluate("stepFrame()")
            page.screenshot(path=capture / f"{scene}-hangar-{width}x{height}.png")
            errors.extend(page.evaluate(MEASURE))
    else:
        sweep("hangar", narrow)
    click("Runway" if piston else "Fly manually")
    page.evaluate("stepFrame()")
    page.wait_for_selector(".flight-stick", state="attached")

    if large:
        select_large(page, scene, click, resize, capture)
    if capture:
        click("Cockpit")
        for width, height in layout["VIEWS"] + [(400, 320), (480, 320), (320, 480), (360, 510), (820, 1180)]:
            resize(width, height)
            page.evaluate("stepFrame()")
            page.screenshot(path=capture / f"{scene}-cockpit-{width}x{height}.png")
            print(scene, width, height, flush=True)
            errors.extend(page.evaluate(MEASURE))
        resize(400, 320)
        click("Chase" if piston else "Cabin")
        click("Flight control settings")
        page.get_by_role("checkbox", name="Swap yoke side").evaluate("e=>e.click()")
        click("Done")
        for width, height in [(320, 480), (400, 320)]:
            resize(width, height)
            page.evaluate("stepFrame()")
            page.screenshot(path=capture / f"{scene}-swap-{width}x{height}.png")
            errors.extend(page.evaluate(MEASURE))
        compact()
        page.screenshot(path=capture / f"{scene}-compact.png")
        errors.extend(page.evaluate(MEASURE))
        page.close()
        assert not errors, errors
        return

    if piston:
        # A signed quarter-degree trim value is wider than the parked 0°.
        # Keep this value for every size, camera and yoke position below.
        page.keyboard.press("BracketRight")
        page.keyboard.press("BracketRight")
        page.keyboard.press("Shift+BracketRight")
        page.evaluate("stepFrame()")
        assert page.get_by_role("slider", name="Pitch trim").input_value() == "1.25"
    for swap in (False, True):
        if swap:
            click("Flight control settings")
            page.get_by_role("checkbox", name="Swap yoke side").evaluate("e=>e.click()")
            click("Done")
        for camera in ["Cockpit", "Chase" if piston else "Cabin"]:
            click(camera)
            page.wait_for_selector(".flight-stick", state="attached")
            sweep(f"{camera} swap={swap}", VIEWS)
            if piston:
                # Exercise longer airborne prompts with the same compact map.
                hint = page.locator(".flight-hint")
                original = hint.text_content()
                hint.evaluate("e=>e.textContent='Pull down to climb · Drag sideways to bank'")
                sweep(f"{camera} long hint", SHORT_PORTRAIT)
                hint.evaluate("(e,text)=>e.textContent=text", original)
    for width, height in [(400, 320), (320, 480)]:
        resize(width, height)
        exercise(page, scene)
    if not piston:
        click("Day")  # The longer Sunset label takes more space next to settings.
    compact()
    sweep("gamepad", narrow)
    click("Use touch controls")
    assert page.locator(".flight-stick").count() == 1
    if large:
        click("Flight control settings")
        click("Reset defaults")
        assert not page.get_by_role("checkbox", name="Larger flight controls").is_checked()
        click("Done")
        assert page.locator(".flight-deck[data-large=true],main[data-large=true]").count() == 0
    page.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=SCENES)
    parser.add_argument("--large", action="store_true", help="Enable and measure the larger touch controls")
    parser.add_argument("--capture", type=Path, help="Render WebGL screenshots instead of the full sweep")
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for scene in [args.mode] if args.mode else SCENES:
                check(browser, args.port, scene, args.capture, args.large)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
