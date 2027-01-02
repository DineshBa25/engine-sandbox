"""Check road control bounds and overlapping buttons with touch Chromium."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

layout = runpy.run_path(str(Path(__file__).with_name("check-layout.py")))
drive = runpy.run_path(str(Path(__file__).with_name("check-driving.py")))
VIEWS = layout["VIEWS"] + [
    (320, 480), (324, 640), (340, 740), (344, 670), (345, 670), (346, 670),
    (360, 640), (373, 680), (374, 680), (375, 667), (400, 670), (401, 670),
    (409, 740), (410, 740), (399, 540), (400, 541), (400, 320), (412, 320), (430, 320),
    (450, 320), (458, 320), (459, 320), (460, 320), (469, 320), (470, 320), (480, 320), (496, 320), (497, 320), (499, 320), (500, 320),
    (540, 320), (550, 320), (551, 320), (640, 360), (689, 375), (690, 375),
    (704, 375), (711, 375), (723, 375), (724, 375), (760, 390), (932, 430),
]

MEASURE = """() => {
  const items=[...document.querySelectorAll('.road-actions button,.road-actions [role=slider],.road-actions .road-stick')];
  const errors=[];
  const boxes=items.map(e=>e.getBoundingClientRect());
  const label=e=>e.ariaLabel || e.textContent;
  for(const [i,el] of items.entries()){
    const b=boxes[i];
    const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    if (!b.width || b.right>innerWidth+1 || b.left< -1 || b.bottom>innerHeight+1 || b.top<0 ||
        (!el.disabled && !el.contains(hit)))
      errors.push([label(el),Math.floor(b.x),Math.ceil(b.right),hit?.ariaLabel||hit?.className]);
    for(const [j,r] of boxes.entries()){
      if(j<=i)continue;
      const width=Math.min(b.right,r.right)-Math.max(b.x,r.x);
      const height=Math.min(b.bottom,r.bottom)-Math.max(b.y,r.y);
      if(width>1 && height>1)errors.push([label(el),label(items[j]),width,height]);
    }
  }
  const wheel=document.querySelector('.road-wheel').getBoundingClientRect();
  const pedals=document.querySelector('.road-pedals').getBoundingClientRect();
  const panel=document.querySelector('.drive-mode .road-actions').getBoundingClientRect();
  const gas=document.querySelector('.road-pedal.throttle').getBoundingClientRect();
  if(wheel.width<88 || gas.width<44)errors.push("narrow axis");
  const shifter=document.querySelector('.road-actions .gear-buttons');
  const stage=document.querySelector('.vehicle-scene').getBoundingClientRect();
  const manual=!!shifter.querySelector('.clutch');
  const tape=document.querySelector('.road-tape [aria-label="Gear"]');
  const pads=document.querySelector('.drive-pad[data-compact=false]');
  const signals=document.querySelector('.road-actions .signal-buttons');
  if (pads && stage.width>=320) {
    if (innerHeight<=540 && stage.width>=690) {
      const lights=signals.getBoundingClientRect();
      for(const button of pads.querySelectorAll(".pad-tools button")) {
        const r=button.getBoundingClientRect();
        if(r.width<44 || r.height<44 || r.right>lights.right+1 || r.bottom>lights.top)
          errors.push([label(button),"outside the space above the turn signals"]);
      }
    }
    for(const group of [signals,shifter]) {
      for(const button of group.querySelectorAll('button')) {
        const r=button.getBoundingClientRect();
        if(r.height<44) errors.push([label(button),"short button",r.height]);
        if((stage.width>=690 || (manual && tape && group===shifter)) && r.width<44)
          errors.push([label(button),"narrow button",r.width]);
        if(button.scrollWidth>button.clientWidth+1) errors.push([label(button),"text overflow"]);
      }
    }
    if(manual && getComputedStyle(shifter.querySelector('output')).clipPath!=="none" &&
       (!tape || !tape.getBoundingClientRect().width || !tape.textContent.trim()))
      errors.push("missing gear readout");
  }
  if (document.querySelector('.drive-pad[data-compact=false]') && innerHeight<=540 && stage.width>=400 && stage.width<690) {
    const standard=document.querySelector('.drive-pad[data-inset=false][data-large=false]');
    const wide=standard && stage.width>=497;
    const shortRoad=tape && stage.width<=496 && shifter.querySelector('.swap-box');
    if(shortRoad) {
      const settings=document.querySelector('.pad-tools [aria-label="Driving controls"]').getBoundingClientRect();
      const horn=document.querySelector('.pad-tools [aria-label="Horn"]').getBoundingClientRect();
      if(Math.min(settings.width,settings.height,horn.width,horn.height)<44)errors.push("small tool");
      if(shifter.querySelector(".swap-box").getBoundingClientRect().width<44)errors.push("narrow switch");
      if(settings.bottom>Math.min(wheel.top,pedals.top)-4 || settings.right>stage.left+stage.width*.29)
        errors.push("settings cover the wheel or road");
    }
    const minSignal=shortRoad || !shifter.querySelector('.swap-box') || wide ? 44 :
      !standard ? 28 : stage.width>=470 ? 39 : stage.width>=450 ? 35 : stage.width>=430 ? 32 : 28;
    for (const button of document.querySelectorAll('.road-actions .signal-buttons button')) {
      const width=button.getBoundingClientRect().width;
      if (width<minSignal) errors.push([label(button),"narrow signal",width,minSignal]);
    }
    if (standard) {
      const preferred=Math.min(155,Math.max(94,stage.width*.23));
      if (Math.min(wheel.width,pedals.width)<preferred-.1) errors.push("reduced axis width");
    }
    for (const button of shifter.querySelectorAll("button:not(.clutch,.swap-box)")) {
      const target=button.getBoundingClientRect();
      if (target.width < (manual && !wide ? 32 : 44)) errors.push([label(button),"narrow shift",target.width]);
    }
  }
  if (document.querySelector('.drive-pad[data-compact=false]') && panel.width>=300 &&
      (innerWidth<400 || innerHeight>540)) {
    const switchable=!!shifter.querySelector('.swap-box');
    const minimum=panel.width>=354 ? 44 : manual ? 33 : switchable ? 40 : 44;
    for (const button of [...signals.querySelectorAll("button"), ...shifter.querySelectorAll("button")]) {
      const required=button.matches(".clutch,.swap-box") ? 44 : minimum;
      const width=button.getBoundingClientRect().width;
      if (width<required) errors.push([label(button),"narrow portrait button",width,required]);
    }
    const separation=shifter.getBoundingClientRect().left-signals.getBoundingClientRect().right;
    if (separation<7) errors.push(["portrait groups too close",separation]);
  }
  const gaps=[Math.min(wheel.left,pedals.left)-panel.left,panel.right-Math.max(wheel.right,pedals.right)];
  return {errors,left:gas.left<wheel.left,pedal:Math.round(gas.width),wheel:Math.round(wheel.width),gaps};
}"""


def check(browser, port, model, inset=0):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, device_scale_factor=1)
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    # Layout is independent of city drawing. Use the browser's real animation
    # frames for resize and hit testing, and advance physics only for gear changes.
    page.add_init_script(layout["DRIVER"] + drive["DRIVER"])
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle={model}")
    page.wait_for_selector(".road-wheel", state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def click(label):
        page.get_by_role("button", name=label, exact=True).evaluate("e=>e.click()")
        page.evaluate("settle()")

    for mode in (["manual", "auto"] if model == "integra" else ["auto"]):
        if model == "integra":
            click("Switch to manual" if mode == "manual" else "Switch to automatic")
            page.wait_for_timeout(150)
            page.evaluate("stepFrame()")
            page.evaluate("stepFrame()")
            assert page.locator(".gear-buttons .clutch").count() == (mode == "manual")
        for large, left in [(False, False), (False, True), (True, True), (True, False)]:
            click("Driving controls")
            if inset:
                page.get_by_role("slider", name="Distance from edges").fill(str(inset))
            for name, desired in [("Larger controls", large), ("Pedals on left", left)]:
                box = page.get_by_role("checkbox", name=name)
                if box.is_checked() != desired:
                    box.evaluate("e=>e.click()")
            click("Done")
            narrowest = 999
            for w, h in VIEWS:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                result = page.evaluate(MEASURE)
                near, far = result["gaps"]
                if abs(near-far) > 1 or near < -1 or far > inset+1 or (w >= 760 and near < inset-1):
                    result["errors"].append("unexpected edge distance")
                narrowest = min(narrowest, result["pedal"])
                if result["errors"] or result["left"] != left:
                    print("failed", model, mode, large, left, w, result, flush=True)
                    errors.append((model, mode, large, left, w, result))
            print(model, mode, "large", large, "left", left, len(VIEWS), "sizes, minimum pedal", narrowest, flush=True)
    page.close()
    assert not errors, errors


def check_clutch(browser, port):
    page = browser.new_page(viewport={"width": 480, "height": 320}, has_touch=True, is_mobile=True)
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(drive["DRIVER"])
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle=integra", wait_until="domcontentloaded")
    page.wait_for_selector(".road-wheel")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()

    def point(selector, x, y, finger):
        box = page.locator(selector).bounding_box()
        return {"x": box["x"] + box["width"] * x, "y": box["y"] + box["height"] * y, "id": finger}

    session = page.context.new_cdp_session(page)
    tap("Switch to manual")
    tap("Driving controls")
    for label in ["Larger controls", "Pedals on left"]:
        page.get_by_role("checkbox", name=label).check()
    tap("Done")
    tap("Hazard lights")
    page.locator('button[aria-label="Hazard lights"][aria-pressed="true"]').wait_for()
    tap("Hazard lights")
    tap("Upshift")
    page.wait_for_function("car.manual && car.gear===2")
    tap("Downshift")
    page.wait_for_function("car.gear===1")
    print("480 x 320 signals and both gear buttons passed", flush=True)
    page.set_viewport_size({"width": 568, "height": 320})
    page.wait_for_timeout(300)
    pointers = [point(".clutch", .5, .5, 1), point(".road-pedal.throttle", .5, .42, 2),
                point(".road-wheel", .9, .5, 3)]
    session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": pointers})
    page.wait_for_function("car.clutchDown && car.throttle>45 && +document.querySelector('.road-wheel').ariaValueNow>70")
    assert page.evaluate("car.vehicleSpeed<.01")
    print("clutch held", page.evaluate("[car.throttle,car.vehicleSpeed,car.gear]"), flush=True)
    session.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []})
    page.wait_for_function("!car.clutchDown && car.throttle===0 && +document.querySelector('.road-wheel').ariaValueNow===0")
    page.set_viewport_size({"width": 320, "height": 480})
    page.wait_for_timeout(300)
    held = [point(".clutch", .5, .5, 1), point(".road-wheel", .9, .5, 2)]
    session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": held})
    active = "car.clutchDown && +document.querySelector('.road-wheel').ariaValueNow>70"
    page.wait_for_function(active)
    for label, gear in [("Upshift", 2), ("Downshift", 1)]:
        shift = point(f'.gear-buttons [aria-label="{label}"]', .5, .5, 3)
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [*held, shift]})
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [shift]})
        page.wait_for_function(f"car.gear==={gear}")
        assert page.evaluate(active), label
        print("320 x 480", label, "with steering and clutch still held", flush=True)
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_function("!car.clutchDown && +document.querySelector('.road-wheel').ariaValueNow===0")
    assert not errors, errors
    page.close()
    print("three-finger input and interruption passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--model", choices=["integra", "sierra"])
    parser.add_argument("--inset", type=int, choices=range(0, 65, 4), default=0)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for model in [args.model] if args.model else ["integra", "sierra"]:
                check(browser, args.port, model, args.inset)
                if model == "integra":
                    check_clutch(browser, args.port)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
