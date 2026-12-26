"""Exercise saved runway views, manual starts and aircraft changes by touch."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, port):
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True, is_mobile=True,
                            reduced_motion="reduce")
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    # Freeze the scene while checking the selected controls before the first
    # animation callback. check-flight-view renders the actual flights.
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def ready():
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")

    def expect_camera(name):
        tap("Camera views")
        active = page.locator(".sim-cameras [aria-pressed=true]").text_content()
        assert active == name, (active, name)
        tap(name)

    def return_to_hangar():
        tap("Flight menu")
        tap("Hangar")

    def choose(previous, desired, sizes):
        for w, h in sizes:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            # The Skyhawk shows the full deck on tall screens. The 738 trades
            # its duplicate Engine shortcut for Gauges on the smallest phones.
            missing = page.locator(".sim-actions").evaluate("""e=>{
              function reachable(b){
                if(!b)return false;
                const r=b.getBoundingClientRect();
                return r.width>0 && r.height>0 && r.left>=0 && r.right<=innerWidth &&
                  r.top>=0 && r.bottom<=innerHeight && b.scrollWidth<=b.clientWidth+1 &&
                  b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
              }
              return [...e.querySelectorAll("button")].filter(b=>{
                if(b.getClientRects().length)return !reachable(b);
                if(b.matches(".hangar-panel"))return !reachable(document.querySelector("#skyhawk-deck .flight-stick"));
                if(b.matches(".jet-gauges")){
                  const gauges=document.querySelectorAll("#jet-engines .instruments");
                  return gauges.length!==2 || ![...gauges].every(reachable);
                }
                if(b.matches(".jet-cutaway"))return !reachable([...document.querySelectorAll(".sim-cameras button")]
                  .find(c=>c.textContent.trim()==="Engine"));
                return true;
              }).map(b=>b.ariaLabel||b.textContent);
            }""")
            assert not missing, (w,h,missing)
        tap("Flight control settings")
        group = page.get_by_role("group", name="Runway camera")
        assert group.locator("[aria-pressed=true]").inner_text() == previous
        for w, h in sizes:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            group.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            assert group.evaluate("""g=>[...g.querySelectorAll("button")].every(b=>{
              const r=b.getBoundingClientRect();
              return r.height>=44 && r.width>=44 && b.scrollWidth<=b.clientWidth+1 &&
                b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            }) && g.closest('dialog').scrollWidth<=g.closest('dialog').clientWidth+1"""), (w,h)
        group.get_by_role("button", name=desired, exact=True).tap()
        assert group.locator("[aria-pressed=true]").inner_text() == desired
        tap("Done")

    page.goto(f"http://127.0.0.1:{port}/aircraft.html")
    ready()
    choose("Auto", "Nose", flight["SIZES"])
    page.reload()
    ready()
    tap("Runway")
    expect_camera("Nose")
    tap("Flight menu")
    tap("Aircraft")
    page.get_by_role("link", name="Alder Air 738").tap()
    page.wait_for_url("**/jet.html?city")
    ready()
    expect_camera("Chase")
    return_to_hangar()
    tap("Fly manually")
    expect_camera("Nose")
    tap("Flight menu")
    tap("Board flight")
    expect_camera("Cabin")
    return_to_hangar()
    choose("Nose", "Chase", flight["SIZES"])
    tap("Guide")
    page.get_by_role("dialog", name="Flight guide").get_by_role("button", name="Fly manually").tap()
    page.evaluate("settle()")
    expect_camera("Chase")
    return_to_hangar()
    choose("Chase", "Cockpit", [(400,320)])
    tap("Aircraft")
    page.get_by_role("link", name="Cessna 172S").tap()
    page.wait_for_url("**/aircraft.html")
    ready()
    tap("Take off")
    expect_camera("Chase")
    return_to_hangar()
    tap("Runway")
    expect_camera("Cockpit")
    return_to_hangar()
    tap("Flight control settings")
    tap("Reset defaults")
    assert page.get_by_role("group", name="Runway camera").locator("[aria-pressed=true]").inner_text() == "Auto"
    tap("Done")
    tap("Runway")
    expect_camera("Chase")
    print("Both aircraft passed manual starts, reload, switching, guide, city, assisted starts and reset", flush=True)
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser, parser.parse_args().port)
        finally:
            browser.close()
