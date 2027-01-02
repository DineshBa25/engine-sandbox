"""Use a second finger on the Port Alder map without lifting a pedal."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
layout = flight["layout"]


def check(browser, args, mode):
    drive = mode == "drive"
    jet = mode == "jet"
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.set_default_timeout(300000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + flight["quality"]["PROBE"] +
                         ("" if drive else layout["FULL_PANEL"]) + """
        window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
        window.clicks=[];
        document.addEventListener('click',e=>{
          const b=e.target.closest('.city-map button,.city-map a,[aria-label="Open city map"]');
          if(b)clicks.push(b.ariaLabel||b.innerText.slice(0,20));
        },true);
    """)
    route = "/?city&vehicle=integra" if drive else "/jet.html" if jet else "/aircraft.html?city"
    page.goto(f"http://127.0.0.1:{args.port}" + route)
    panel = page.locator(".city-map.expanded")
    pedal = page.locator(".road-pedal.brake" if drive else ".rudder-pedal")

    def button(name):
        scope = page if name in ("Open city map", "End directions", "Fly manually") else panel
        return scope.get_by_role("button", name=name, exact=True)

    def step(render=False):
        page.evaluate("render=>advanceGraphics([render ? 1:6,80,render])", render)

    def dispatch(event, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+event, "touchPoints": list(points)})
        page.evaluate("settle()")

    def hold():
        rect = pedal.bounding_box()
        owner = {"id": 1, "x": rect["x"]+rect["width"]*(.5 if drive else .84),
                 "y": rect["y"]+rect["height"]*(.22 if drive else .5)}
        dispatch("Start", owner)
        return owner

    def second(target, expect=1):
        control = button(target) if isinstance(target, str) else target
        control.wait_for(state="visible", timeout=10000)
        control.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.evaluate("settle()")
        assert control.evaluate("""e=>{
          const b=e.getBoundingClientRect();
          return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        }"""), target
        before = page.evaluate("clicks.length")
        flight["tap_while_holding"](page, cdp, [owner], control)
        assert page.evaluate("clicks.length") == before+expect, (target, page.evaluate("clicks.slice(-4)"))

    if jet:
        button("Fly manually").tap()
    pedal.wait_for()
    page.evaluate("document.fonts.ready")
    if args.capture or drive:
        page.evaluate("stepFrame()")
    if args.scroll:
        def moved():
            return panel.evaluate("e=>e.scrollTop")

        def swipe(held, interrupted=False):
            box = panel.bounding_box()
            x = box["x"]+box["width"]*.73
            y = box["y"]+box["height"]*.91
            point = {"id": 4, "x": x, "y": y}
            count = page.evaluate("clicks.length")
            dispatch("Start", *held, point)
            if interrupted:
                page.evaluate("screen.orientation.dispatchEvent(new Event('change'))")
            for j in range(1, 9):
                point = dict(point, y=y-j*box["height"]*.05)
                dispatch("Move", *held, point)
            dispatch("End", point)
            assert panel.is_visible() and page.evaluate("clicks.length") == count
            return moved()

        sizes = flight["SIZES"] if args.capture else [(400, 320)]
        for i, (width, height) in enumerate(sizes):
            if i:
                page.set_viewport_size({"width": width, "height": height})
                page.evaluate("settle()")
            if args.capture:
                step(True)
            owner = hold()
            second("Open city map")
            panel.wait_for()
            assert moved()==0, (mode, width, height, moved())
            distance = swipe([owner])
            if args.baseline:
                assert distance==0, distance
            else:
                extent = panel.evaluate("e=>e.scrollHeight-e.clientHeight")
                assert distance>=min(50, extent), (mode, width, height, distance, extent)
            if args.capture:
                page.screenshot(path=args.capture/f"scroll-{mode}-{width}x{height}.png")
            print(mode, width, height, "second finger", distance, flush=True)
            if not i:
                panel.evaluate("e=>e.scrollTop=0")
                assert swipe([owner], True)==0
                dispatch("End")
                normal = swipe([])
                assert normal>30, normal
                print(mode, "single finger", normal, flush=True)
                button("Close city map").tap()
            else:
                second("Close city map")
                dispatch("End")
            page.evaluate("settle()")
            assert not panel.count()
        page.close()
        assert not errors, errors[:4]
        return
    owner = hold()
    second("Open city map")
    panel.wait_for()
    if args.baseline:
        for label in (["Directions", "Estate", "Rain"] if drive else ["Sunset", "Rain"]):
            second(label, 0)
            assert button(label).get_attribute("aria-pressed") == "false"
            print(mode, label, "missed", flush=True)
        dispatch("End")
    else:
        assert panel.get_by_text("Brakes on" if drive else "Flight paused").is_visible()
        for label in ["Sunset", "Rain", "Day", "Clear"]:
            second(label)
            assert button(label).get_attribute("aria-pressed") == "true", label
        if drive:
            # A thumb that slides off Directions and back must leave Fast travel selected.
            b = button("Directions").bounding_box()
            point = {"id": 8, "x": b["x"]+b["width"]/2, "y": b["y"]+b["height"]/2}
            dispatch("Start", owner, point)
            dispatch("Move", owner, dict(point, x=point["x"]-28))
            dispatch("Move", owner, point)
            dispatch("End", point)
            assert button("Fast travel").get_attribute("aria-pressed") == "true"
            for i, (width, height) in enumerate(flight["SIZES"] if args.capture else [(400, 320)]):
                if i:
                    page.set_viewport_size({"width": width, "height": height})
                    page.evaluate("settle()")
                    owner = hold()
                    second("Open city map")
                    second("All")
                second("Directions")
                assert button("Directions").get_attribute("aria-pressed") == "true"
                second("Estate")
                assert button("Estate").get_attribute("aria-pressed") == "true"
                place = panel.locator(".map-stop", has_text="Glasshouse").first
                if args.capture:
                    step()
                    assert page.evaluate("car.brake===100 && car.throttleTarget===0")
                second(place)
                assert not panel.count()
                dispatch("End")
                if not args.capture:
                    continue
                step()
                assert "glasshouse" in page.locator(".route-cue").inner_text(timeout=10000).lower()
                owner = hold()
                pressure = int(pedal.get_attribute("aria-valuenow"))
                assert pressure > 40
                step(True)
                page.screenshot(path=args.capture/f"route-{width}x{height}.png")
                second("End directions")
                assert not page.locator(".route-cue").count()
                assert int(pedal.get_attribute("aria-valuenow")) == pressure
                dispatch("End")
                assert pedal.get_attribute("aria-valuenow") == "0"
                print(width, height, "route selected, stopped guidance, brake", pressure, flush=True)
        else:
            second("Practice landing on runway 36")
            dispatch("End")
            assert not panel.count()
        print(mode, "activated", page.evaluate("clicks"), flush=True)
    page.close()
    assert not errors, errors[:4]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--scroll", action="store_true")
    cli.add_argument("--mode", choices=["drive", "skyhawk", "jet"])
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["drive", "skyhawk", "jet"]:
                check(browser, args, mode)
        finally:
            browser.close()
