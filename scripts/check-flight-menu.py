"""Check compact flight menus, the saved panel and switching aircraft without a keyboard."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
tap_while_holding = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))["tap_while_holding"]


def check(browser, port, capture):
    page = browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,
                            reduced_motion="reduce")
    page.set_default_timeout(45000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status>=400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(layout["DRIVER"]+quality["PROBE"])

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=14000)
        page.evaluate("settle()")

    def snap(name):
        if capture:
            page.screenshot(path=capture/f"{name}.png")

    def sheet(target, name):
        tap(target)
        pane=page.locator(".hud-sheet:visible")
        assert pane.count()==1
        snap(name)
        assert pane.evaluate("""e=>e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().bottom<=innerHeight"""), name
        assert not page.locator(".city-map:not(.expanded)").is_visible()
        assert pane.evaluate("""e=>[...e.querySelectorAll('a,button')].every(b=>{
          const r=b.getBoundingClientRect();
          if(!r.width||!r.height)return true;
          if(r.height<31 || r.right>innerWidth+.5 || r.left<-.5)return false;
          return r.bottom>e.getBoundingClientRect().bottom ||
            b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        })"""), name

    def ready():
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")

    page.goto(f"http://127.0.0.1:{port}/jet.html")
    ready()
    tap("Fly manually")
    for jet in [True,False]:
        mode="jet" if jet else "skyhawk"
        ready()
        page.locator(".flight-hud").wait_for(timeout=240000)
        # Wait for the live physics loop before testing the filtered flight surfaces.
        page.evaluate("stepFrame()")
        assert button("Extend flaps").is_visible() and button("Retract flaps").is_visible()
        flap = page.get_by_role("meter",name="Flap position")
        start = 5 if jet else 0
        assert float(flap.get_attribute("aria-valuenow"))==start
        pinned = button("Extend flaps").bounding_box()
        tap("Extend flaps")
        assert "Flaps 10" in page.locator(".flap-step").text_content()
        page.evaluate("advanceGraphics([8,50,false])")
        assert start < float(flap.get_attribute("aria-valuenow")) < 10
        assert flap.get_attribute("data-moving")=="true"
        tap("Adjust trim")
        assert button("Extend flaps").bounding_box()==pinned
        tap("Nose down trim")
        changes = page.locator(".hud-adjust").text_content()
        assert "Flaps 10" in changes
        assert ("Trim -0.5" if jet else "Trim -2.75") in changes, changes
        tap("Flaps and trim")
        assert not page.locator(".hud-adjust").count()
        tap("Flaps and trim")
        assert page.locator(".hud-adjust").text_content()==changes
        tap("Retract flaps")
        tap("Nose up trim")
        if not jet:
            assert button("Retract flaps").is_disabled()
        print(mode,"flaps, trim and saved settings passed",flush=True)
        tap("Pause")
        assert not button("Flaps and trim").count()
        assert not button("Extend flaps").count() and not button("Adjust trim").count()
        assert not page.locator(".hud-adjust").count()
        assert not page.locator(".flight-stick").count()
        tap("Resume")
        assert button("Flaps and trim").get_attribute("aria-expanded")=="false"
        assert page.locator(".flight-stick").is_visible()
        for w,h in [(400,320),(320,480),(844,390),(390,844),(768,1024),(1366,768)]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            sheet("Camera views",f"{mode}-cameras-{w}x{h}")
            tap("Nose")
            assert button("Camera views").get_attribute("aria-expanded")=="false"
            sheet("Camera views",f"{mode}-nose-{w}x{h}")
            assert button("Nose").get_attribute("aria-pressed")=="true"
            tap("Cockpit")
            sheet("Camera views",f"{mode}-look-{w}x{h}")
            tap("Forward" if not jet else "forward")
            sheet("Flight menu",f"{mode}-menu-{w}x{h}")
            if jet:
                tap("Lights")
                switches=page.get_by_role("dialog",name="Exterior lights")
                assert switches.is_visible() and not page.locator(".flight-stick").count()
                assert switches.locator("button[aria-pressed]").count()==10
                tap("Left landing light")
                assert button("Left landing light").get_attribute("aria-pressed")=="true"
                assert button("Right landing light").get_attribute("aria-pressed")=="false"
                tap("Auto all")
                assert button("Left landing light").get_attribute("aria-pressed")=="false"
                tap("Done")
                assert page.locator(".flight-stick").is_visible()
                tap("Flight menu")
            tap("Flight control settings")
            tap("Done")
            print(mode,w,h,"menus passed",flush=True)
        # Keep the rudder down while changing panels with a second pointer.
        # The new control must come up neutral before any release event.
        rect=page.locator(".rudder-pedal").bounding_box()
        held=[{"id":1,"x":rect["x"]+rect["width"]*.91,"y":rect["y"]+rect["height"]*.5}]
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":held})
        page.evaluate("settle()")
        assert int(page.locator(".rudder-pedal").get_attribute("aria-valuenow"))>45
        tap_while_holding(page,cdp,held,button("Flight menu"))
        tap_while_holding(page,cdp,held,button("Full panel"))
        page.evaluate("settle()")
        assert page.locator(".rudder-pedal").get_attribute("aria-valuenow")=="0"
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        print(mode,"panel cleared held rudder",flush=True)
        assert page.get_by_role("button",name="Flight view",exact=True).is_visible()
        assert page.locator(".sim-console").is_visible()
        assert page.evaluate("localStorage.getItem('sim.flight-panel.v1')")== "full"
        if not jet:
            # The aircraft selector transferred us to a flyover. Parking
            # is interlocked in the air, so test the switch on the runway.
            assert button("Parking brake").is_disabled()
            tap("Reset flight")
            assert button("Parking brake").is_enabled()
        for w,h in [(320,480),(400,320),(568,320),(716,375),(768,1024),(1366,768)]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            layout["show_panel_cameras"](page)
            tap("Nose")
            layout["show_panel_cameras"](page)
            assert button("Nose").get_attribute("aria-pressed")=="true"
            assert page.locator(".sim-cameras").evaluate("""e=>[...e.querySelectorAll('button')].every(b=>{
              const r=b.getBoundingClientRect();
              return r.left>=0 && r.right<=innerWidth && b.scrollWidth<=b.clientWidth+1 &&
                b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
            })"""),(mode,w,h)
            tap("Cockpit")
        # Use the expanded controls with the yoke still held.
        stick=page.locator(".flight-stick")
        box=stick.bounding_box()
        held=[{"id":1,"x":box["x"]+box["width"]*.85,"y":box["y"]+box["height"]*.7}]
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":held})
        page.evaluate("advanceGraphics([3,50,false])")
        def held_roll():
            return page.locator(".flight-stick i").evaluate("e=>parseFloat(e.style.left)")
        assert held_roll()>60, (mode, held_roll(), box)
        if jet:
            tap_while_holding(page,cdp,held,button("Extend flaps"))
            assert "Flaps 10" in page.locator(".flight .tools").text_content()
            tap_while_holding(page,cdp,held,button("Retract flaps"))
        else:
            tap_while_holding(page,cdp,held,button("10°"))
            assert button("10°").get_attribute("aria-pressed")=="true"
            tap_while_holding(page,cdp,held,button("0°"))
        park=button("Park" if jet else "Parking brake")
        original=park.get_attribute("aria-pressed")
        for undo in [False,True]:
            tap_while_holding(page,cdp,held,park)
            assert (park.get_attribute("aria-pressed")==original)==undo
        assert held_roll()>60
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        # Skyhawk shows the filtered aileron deflection. Allow it to settle.
        page.evaluate("advanceGraphics([12,50,false])")
        assert abs(held_roll()-50)<.5, held_roll()
        print(mode,"expanded flaps and parking brake while steering passed",flush=True)
        tap("Flight view")
        assert page.locator(".flight-hud").is_visible()
        tap("Flight menu")
        tap("Hide UI")
        assert not page.locator(".flight-hud").count()
        tap("Show controls")
        tap("Flight menu")
        tap("Aircraft")
        dialog=page.get_by_role("dialog",name="Choose aircraft")
        assert dialog.is_visible()
        snap(f"{mode}-picker")
        dialog.locator("[aria-current=page]").tap()
        assert page.locator(".flight-hud").is_visible()
        if not button("Aircraft").is_visible():
            tap("Flight menu")
        tap("Aircraft")
        dialog.get_by_role("link",name="Cessna 172S" if jet else "Alder Air 738").tap()
        page.wait_for_url("**/aircraft.html?city" if jet else "**/jet.html?city")
        page.locator(".flight-hud").wait_for(timeout=240000)
        tap("Camera views")
        assert button("Chase").get_attribute("aria-pressed")=="true"
        tap("Chase")
    print("panel, current aircraft, switch and return passed",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args.port,args.capture)
        finally:
            browser.close()
