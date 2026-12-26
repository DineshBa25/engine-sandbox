"""Check the Skyhawk and 738 flight guides without restarting an approach."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width":400, "height":320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    cdp = page.context.new_cdp_session(page)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    mode = "aircraft" if args.skyhawk else "jet"
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").first.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    guide = page.get_by_role("dialog", name="Flight guide")
    article = guide.locator("article")

    def button(label):
        scope = guide if guide.is_visible() else page
        return scope.get_by_role("button", name=label, exact=True)

    def tap(label):
        button(label).tap(timeout=15000)
        page.evaluate("settle()")

    def advance(n=3, draw=False):
        if args.live:
            page.evaluate("v=>advanceGraphics(v)", [n, 70, draw])

    def values():
        return page.locator(".hud-tape span").evaluate_all("items=>items.map(e=>parseInt(e.textContent))")

    def open_guide():
        if button("Flight menu").get_attribute("aria-expanded") != "true":
            tap("Flight menu")
        tap("Guide")
        assert guide.is_visible()

    def touch(event, *points):
        cdp.send("Input.dispatchTouchEvent", {"type":"touch"+event, "touchPoints":list(points)})
        page.evaluate("settle()")

    def second(label):
        flight["tap_while_holding"](page, cdp, [owner], button(label))

    def toolbar():
        for w,h in flight["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            covered = page.locator(".sim-header").evaluate("""panel=>[...panel.querySelectorAll("button,a")].filter(b=>{
                const r=b.getBoundingClientRect();
                return r.width && (r.x<0 || r.right>innerWidth+.5 ||
                    !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)));
              }).map(b=>b.ariaLabel||b.textContent)""")
            assert not covered, (mode, w, h, covered)
        page.set_viewport_size({"width":400, "height":320})
        page.evaluate("settle()")

    if args.skyhawk:
        toolbar()
    tap("Guide")
    start = "Start on runway" if args.skyhawk else "Fly manually"
    assert button(start).is_visible()
    tap(start)
    if args.live:
        page.evaluate("stepFrame()")
    if args.skyhawk:
        open_guide()
        assert button("Takeoff").get_attribute("aria-pressed") == "true"
        assert "55 kt" in article.inner_text()
        tap("Back to flight")
        tap("Open city map")
        tap("Practice landing on runway 36")
    else:
        tap("Flight menu")
        tap("Final")
    advance(3, True)
    open_guide()
    before = values()
    assert before[0] > 55 and before[2] > 100, before
    assert button("Landing").get_attribute("aria-pressed") == "true"
    assert not button(start).is_visible()
    if args.skyhawk:
        assert "65 kt" in article.inner_text() and "10 ft" in article.inner_text()
    print(mode, "Approach", before, flush=True)
    for w,h in flight["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        # A covered flight repaints once after resize. Rasterize that frame.
        advance(1, True)
        for section in ("Controls", "Takeoff", "Keys", "Landing"):
            tap(section)
            assert article.get_attribute("aria-label") == section
            assert article.evaluate("e=>e.scrollTop") == 0
            problems = guide.evaluate("""g=>{
              const issues=[];
              const body=g.querySelector("article");
              if(body.clientHeight<96 || body.scrollWidth>body.clientWidth+1)issues.push("reading area");
              for(const button of g.querySelectorAll("button")){
                const b=button.getBoundingClientRect();
                if(b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth||
                  b.height<40||button.scrollWidth>button.clientWidth+1||
                  !button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
                  issues.push(button.ariaLabel||button.textContent);
              }
              return issues;
            }""")
            if problems:
                errors.append((w,h,section,problems))
            if args.capture and section == "Landing":
                page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
            article.evaluate("e=>e.scrollTop=e.scrollHeight")
        print(w,h,"four sections",flush=True)
    tap("Close")
    assert values()==before and (args.skyhawk or button("Take controls").is_visible())
    page.set_viewport_size({"width":400,"height":320})
    page.evaluate("settle()")
    if button("Flight menu").get_attribute("aria-expanded") == "true":
        tap("Flight menu")
    owner = {"id":1, "x":200, "y":149}
    touch("Start", owner)
    second("Flight menu")
    second("Guide")
    rect = article.bounding_box()
    contact = {"id":7,"x":rect["x"]+rect["width"]/2,"y":rect["y"]+rect["height"]-10}
    touch("Start", owner, contact)
    contact["y"] -= 76
    touch("Move", owner, contact)
    touch("End", contact)
    travel = article.evaluate("e=>e.scrollTop")
    assert travel>45, travel
    second("Back to flight" if args.skyhawk else "Take controls")
    touch("End")
    assert values()==before and page.locator(".flight-stick").is_visible()
    print("Manual", values(), "held scroll", travel, flush=True)
    open_guide()
    tap("Back to flight")
    assert values()==before
    tap("Pause")
    open_guide()
    tap("Back to flight")
    assert values()==before and button("Resume").is_visible()
    tap("Resume")
    if args.skyhawk:
        tap("Flight menu")
        tap("Full panel")
        toolbar()
        tap("Flight control settings")
        tap("Flight guide")
        assert button("Landing").get_attribute("aria-pressed")=="true"
        tap("Back to settings")
        assert page.get_by_role("dialog", name="Flight control settings").is_visible()
        tap("Done")
        tap("Flight view")
        assert values()==before
        print("Full panel and settings preserved the approach",flush=True)
    advance(8)
    if args.live:
        assert 70 < values()[2] < before[2], values()
    print("Resumed", values(), flush=True)
    page.close()
    assert not errors, errors[:6]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--skyhawk", action="store_true", help="Test the Cessna 172S instead of the 738")
    cli.add_argument("--live", action="store_true", help="Render the city and fly the approach")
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
