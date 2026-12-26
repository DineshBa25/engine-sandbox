"""Open the city directory with a second touch and keep the pedestrian stationary."""
import argparse
from io import BytesIO

from PIL import Image
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + """
      window.addEventListener("engine:drivetrain", e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def advance(n=5, draw=False):
        page.evaluate("v=>advanceGraphics(v)", [n, 50, draw])

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def marker():
        # The live map refreshes the SVG marker every 150 ms, outside the
        # animation loop. Wait for that refresh after each simulated interval.
        page.evaluate("new Promise(resolve=>setTimeout(resolve,190)).then(settle)")
        return page.locator('.city-map circle[r="43"]').evaluate(
            'e=>[Number(e.getAttribute("cx")), Number(e.getAttribute("cy"))]')

    def touch(action, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": list(points)})
        page.evaluate("settle()")

    tap("Walk")
    advance(10)
    opener = page.locator(".door-guide")
    dialog = page.locator("dialog.floor-list")
    picker = dialog.locator(".floor-picker")
    def hold():
        pad = button("Forward").bounding_box()
        contact = {"x":pad["x"]+pad["width"]/2, "y":pad["y"]+pad["height"]/2, "id":1}
        touch("Start", contact)
        return contact

    def second(item, draw=False):
        item.evaluate('e=>e.scrollIntoView({block:"nearest"})')
        flight["tap_while_holding"](page, cdp, [owner], item)
        advance(5, draw)

    def validate():
        assert dialog.is_visible()
        issues = dialog.evaluate("""d=>{
          const bad=[], list=d.querySelector(".floor-picker");
          const close=d.querySelector(".directory-top button");
          const search=d.querySelector("input");
          if(list.clientHeight<124 || list.scrollWidth>list.clientWidth+1)bad.push(["list",list.clientHeight]);
          if(d.scrollHeight>d.clientHeight+1 || d.scrollWidth>d.clientWidth+1)bad.push("overflow");
          if(close.offsetHeight<44 || close.offsetWidth<44)bad.push("close");
          if(search && (search.clientWidth<122 || search.offsetHeight<44))bad.push("search");
          for(const button of d.querySelectorAll("button")){
            const r=button.getBoundingClientRect();
            if(button.scrollWidth>button.clientWidth+1 || button.scrollHeight>button.clientHeight+1 || r.height<44)
              bad.push(button.textContent);
          }
          for(const e of [close,search,list.querySelector("button")]){
            if(!e)continue;
            const r=e.getBoundingClientRect();
            if(!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
              bad.push(["covered",e.tagName]);
          }
          return bad;
        }""")
        assert not issues, (page.viewport_size, issues)

    def capture(name):
        if args.capture:
            data = page.screenshot(path=args.capture/f"{name}-{w}x{h}.png")
            if name=="loft":
                with Image.open(BytesIO(data)) as image:
                    field = image.crop((w//4,h//3,w*3//4,h*2//3))
                    colors = len(field.getcolors(w*h))
                print(w,h,"loft center colors",colors,flush=True)
                assert colors>160

    tap("Open city map")
    initial = marker()
    tap("Close city map")
    print("Street", page.locator(".street-actions").inner_text(), flush=True)
    for w,h in flight["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        advance(2)
        owner = hold()
        second(opener, bool(args.capture))
        if args.baseline:
            assert not dialog.is_visible()
            touch("End")
            opener.tap()
            advance()
            print("Directory after releasing Forward", dialog.is_visible(), flush=True)
            assert dialog.is_visible()
            return
        validate()
        capture("directory")
        rect = picker.bounding_box()
        finger = {"x":rect["x"]+rect["width"]*.5, "y":rect["y"]+rect["height"]-14, "id":4}
        touch("Start", owner, finger)
        finger["y"] -= 80
        touch("Move", owner, finger)
        touch("End", finger)
        assert picker.evaluate("e=>e.scrollTop")>=55
        second(button("Close directory"))
        advance(12)
        touch("End")
        assert not dialog.is_visible() and page.evaluate("car.brake===100 && !car.vehicleSpeed")
        tap("Open city map")
        assert marker() == initial
        tap("Close city map")
        print(w,h,"held walk, scroll, close and no drift",flush=True)

    page.set_viewport_size({"width":400,"height":320})
    page.evaluate("settle()")
    owner = hold()
    second(opener)
    second(button("More addresses"))
    assert picker.locator("button").count() > 30
    touch("End")
    search = dialog.get_by_role("searchbox")
    search.fill("nothing matches this string")
    assert picker.inner_text()=="No matching buildings."
    search.fill("2352 Market St")
    assert picker.evaluate("e=>e.scrollTop") == 0
    stop = picker.locator("button", has_text="Alder Coffee").first
    stop.tap()
    advance(10)
    print("At coffee shop",page.locator(".street-actions").inner_text(),flush=True)
    assert "Alder Coffee" in opener.inner_text()
    owner = hold()
    second(opener)
    assert picker.locator("button").count() == 6
    second(picker.locator("button").nth(1))
    touch("End")
    advance(6, True)
    print("Inside",page.locator(".street-actions").inner_text(),flush=True)
    assert button("Exit building").is_visible()
    for w,h in flight["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        advance(2, bool(args.capture))
        capture("loft")
        owner = hold()
        second(opener, bool(args.capture))
        assert picker.locator("button").nth(1).get_attribute("aria-current")=="true"
        picker.evaluate("e=>e.scrollTop=0")
        validate()
        capture("floor")
        second(button("Close directory"))
        touch("End")
        assert not dialog.is_visible()
        print(w,h,"indoor directory",flush=True)

    owner = hold()
    second(button("Exit building"))
    touch("End")
    assert button("City directory").is_visible()
    tap("City directory")
    advance()
    assert dialog.is_visible()
    page.keyboard.press("Escape")
    advance()
    assert not dialog.is_visible()
    tap("Back to car")
    advance()
    assert page.locator(".road-wheel").is_visible()
    print("Returned to car",flush=True)
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
