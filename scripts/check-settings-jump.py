"""Reach controls below the fold with a native picker in all three simulators."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
SAFE = {(w,h): values for w,h,*values in flight["insets"]["VIEWS"]}
ROAD = ["Top", "Headlights", "One-thumb driving", "Driver cameras", "Vehicle tuning", "Tilt", "Gamepad",
        "Layout and size", "Pedal hold", "Pedal response", "Translucent controls", "Distance from edges",
        "Raise road controls", "Steering response", "City graphics"]
FLIGHT = ["Top", "Runway camera", "Practice wind", "Yoke and rudder", "Fine lever control", "Tilt", "Gamepad",
          "Layout and size", "Translucent controls", "Distance from edges", "Raise flight controls",
          "Roll and pitch", "Rudder response", "Brake response", "City graphics"]
TUNING = ["Top", "Steering", "Power and braking", "Throttle response"]
TARGET = """(panel,name)=>{
  const box=panel.getBoundingClientRect(), footer=panel.querySelector('footer').getBoundingClientRect();
  const active=document.activeElement,r=active.getBoundingClientRect();
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  const target=active.closest('[data-setting]')?.dataset.setting;
  return {target,scroll:panel.scrollTop,
    visible:target===name && r.top>=box.top && r.bottom<=footer.top &&
            r.left>=box.left && r.right<=box.right && active.contains(hit),
    rect:[r.left,r.top,r.width,r.height],limit:footer.top};
}"""
FOOTER = """(panel,[top,right,bottom,left])=>{
  const box=panel.getBoundingClientRect(),footer=panel.querySelector("footer");
  const row=[...footer.children].map(e=>{
    const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return [r.width,r.height,e.contains(hit) && r.left>=box.left && r.right<=box.right &&
      r.top>=box.top && r.bottom<=box.bottom && e.scrollWidth<=e.clientWidth+1];
  });
  return {height:footer.offsetHeight,row,window:panel.clientHeight,content:panel.scrollHeight,
    safe:box.left>=left-1 && box.right<=innerWidth-right+1 && box.top>=top-1 &&
         box.bottom<=innerHeight-bottom+1 && panel.scrollWidth<=panel.clientWidth+1};
}"""


def check(browser,args):
    mode = args.mode
    desktop = mode == "desktop"
    road = mode in ("road","desktop")
    size = {"width":1366,"height":768} if desktop else {"width":400,"height":320}
    page = browser.new_page(viewport=size, is_mobile=not desktop, has_touch=not desktop,
                            reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("response",lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console",lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    route = "?city&vehicle=integra" if road else mode+".html"
    page.goto(f"http://127.0.0.1:{args.port}/{route}")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    dialog = page.locator("dialog.pad-settings[open]")
    picker = dialog.get_by_role("combobox", name="Go to setting")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap(timeout=25000)
        page.evaluate("settle()")

    def options():
        items = picker.locator("option:not([disabled])")
        items.first.wait_for(state="attached",timeout=5000)
        return items.all_inner_texts()

    def jump(name):
        picker.select_option(label=name,timeout=5000)
        result = dialog.evaluate(TARGET, name)
        assert result["visible"] and picker.input_value()=="", (mode,name,result)
        if name=="Top":
            assert result["scroll"]==0, result
        return result["scroll"]

    def inspect(names,insets):
        assert options()==names, options()
        before = page.evaluate("JSON.stringify(localStorage)")
        for name in names:
            jump(name)
        assert before == page.evaluate("JSON.stringify(localStorage)")
        measures = dialog.evaluate(FOOTER,insets)
        assert measures["safe"] and measures["height"]==58, measures
        assert len(measures["row"])==3 and all(w>=44 and h>=44 and hit
                                              for w,h,hit in measures["row"]), measures
        return measures

    def photo(key):
        if args.capture:
            page.screenshot(path=args.capture/f"{key}-{w}x{h}.png")

    if desktop:
        page.evaluate("stepFrame()")
        page.evaluate("render=>advanceGraphics([4,80,render])",bool(args.capture))
        page.get_by_role("button",name="Driving controls",exact=True).click()
        for w,h in [(1366,768),(740,768),(1366,768)]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            expected = ROAD if w==740 else ["Top","Headlights","Driver cameras","Vehicle tuning","Gamepad",
                                           "Steering response","City graphics"]
            inspect(expected,[0]*4)
            jump("Driver cameras")
            if w==1366:
                photo(mode)
            print(mode,w,"available",options(),flush=True)
        checkbox = dialog.get_by_role("checkbox",name="Rear camera in Reverse")
        checkbox.check()
        dialog.get_by_role("button",name="Done",exact=True).click()
        assert page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1')).rearCamera")
        page.close()
        assert not errors, errors[:5]
        return

    flight_settings = ["Top", "Flare assist", *FLIGHT[1:]] if mode=="jet" else FLIGHT
    if not road:
        tap("Flight control settings")
        expected = [name for name in flight_settings if mode!="jet" or name not in ("Tilt","Gamepad")]
        inspect(expected,[0]*4)
        tap("Done")
        tap("Fly manually" if mode=="jet" else "Runway")
    page.evaluate("stepFrame()")
    for i,(w,h) in enumerate(flight["SIZES"]):
        page.set_viewport_size({"width":w,"height":h})
        insets = SAFE.get((w,h), [0]*4)
        cdp.send("Emulation.setSafeAreaInsetsOverride",{
            "insets":dict(zip(["top","right","bottom","left"],insets))})
        page.evaluate("settle()")
        page.evaluate("render=>advanceGraphics([4,80,render])",bool(args.capture))
        if not road:
            tap("Flight menu")
        tap("Driving controls" if road else "Flight control settings")
        m = inspect(ROAD if road else flight_settings, insets)
        jump("Top")
        # Open the real browser picker by touch or keyboard. Confirm the
        # last item with the keyboard, then visit a setting a second time.
        if i%2:
            picker.focus()
            page.keyboard.press("ArrowDown")
        else:
            picker.tap()
        page.keyboard.press("End")
        page.keyboard.press("Enter")
        result = dialog.evaluate(TARGET,"City graphics")
        assert result["visible"], (mode,w,h,result)
        if i>0:
            jump(["City graphics","Distance from edges","Layout and size","Tilt",
                  "Gamepad","Translucent controls","Steering response" if road else "Roll and pitch",
                  "Driver cameras" if road else "Runway camera"][i])
        photo(mode)
        if road and i<2:
            jump("Vehicle tuning")
            tap("Vehicle tuning")
            inspect(TUNING,insets)
            jump("Power and braking")
            assert dialog.evaluate("""panel=>{
              const top=panel.querySelector('header').getBoundingClientRect();
              const action=panel.querySelector('.tuning-back'),b=action.getBoundingClientRect();
              return top.bottom <= document.activeElement.getBoundingClientRect().top &&
                b.width>=44 && b.height>=44 && action.contains(document.elementFromPoint(b.x+10,b.y+10));
            }""")
            photo("tuning")
            tap("Back to driving controls")
            assert options()==ROAD, options()
            assert dialog.evaluate(TARGET,"Vehicle tuning")["visible"]
        jump("Distance from edges")
        slider = dialog.get_by_role("slider",name="Distance from edges")
        start = int(slider.input_value())
        page.keyboard.press("ArrowRight")
        assert int(slider.input_value())==start+4
        label = "Raise road controls" if road else "Raise flight controls"
        jump(label)
        height = dialog.get_by_role("slider", name=label)
        page.keyboard.press("End")
        assert height.input_value()=="64" and int(slider.input_value())==start+4
        tap("Reset defaults")
        assert int(slider.input_value())==start and height.input_value()=="0"
        tap("Done")
        assert not dialog.count()
        print(mode,w,h,"jump",result["scroll"],"footer",m["row"],"height",m["height"],flush=True)
    page.close()
    assert not errors, errors[:5]


if __name__=="__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--mode",choices=["road","aircraft","jet","desktop"],required=True)
    cli.add_argument("--capture",type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
