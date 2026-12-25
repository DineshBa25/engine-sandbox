"""Fit the live studio and engineering drawer in the same touch viewport."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
PORTRAIT = (320, 480)
LANDSCAPE = (400, 320)
SIZES = [PORTRAIT, LANDSCAPE] + layout["VIEWS"]
INSETS = [(320, 568, 20, 0, 16, 0), (390, 844, 47, 0, 34, 0),
          (568, 320, 0, 36, 16, 36), (568, 320, 0, 44, 21, 44),
          (760, 390, 0, 44, 21, 44), (768, 1024, 24, 0, 20, 0)]
MEASURE = """([top,right,bottom,left])=>{
  const rect=e=>e.getBoundingClientRect();
  const canvas=document.querySelector('.converter-stage canvas'), view=rect(canvas);
  const panel=document.querySelector('.dashboard-drawers'), drawer=rect(panel);
  const w=Math.min(drawer.right,view.right)-Math.max(drawer.left,view.left);
  const h=Math.min(drawer.bottom,view.bottom)-Math.max(drawer.top,view.top);
  const errors=[];
  for(const b of [view,drawer])
    if(b.left<left-1 || b.right>innerWidth-right+1 || b.top<top-1 || b.bottom>innerHeight-bottom+1)
      errors.push('outside safe area');
  if(view.width<154 || view.height<90) errors.push('model viewport');
  if(!canvas.contains(document.elementFromPoint(view.x+view.width/2,view.y+view.height/2)))
    errors.push('hidden center');
  const bar = document.querySelector('.sim-camera-row');
  if (bar?.offsetHeight && innerWidth<=760) {
    const b=rect(bar);
    if (b.top<view.bottom-1 || b.right>innerWidth-right || b.left<left) errors.push('camera row');
  }
  if(drawer.width<270 || drawer.height<140)errors.push('small drawer');
  for(const e of panel.querySelectorAll('.panel-pedal,#engineStart')) {
    const b=rect(e);
    if(b.width<44 || b.height<44 || !e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
      errors.push(e.id);
  }
  return {view:[view.width,view.height].map(Math.round),drawer:[drawer.width,drawer.height].map(Math.round),
    overlap:Math.round(Math.max(0,w)*Math.max(0,h)),errors};
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(quality["layout"]["DRIVER"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/?vehicle=integra")
    canvas = page.locator(".converter-stage canvas")
    canvas.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("advanceGraphics([2,100,false])")
    toggle = page.locator(".drawer-rail-toggle")
    toggle.tap()
    page.wait_for_timeout(250)
    primary = page.locator(".controls-primary")
    cases = [(w, h, 0, 0, 0, 0) for w, h in SIZES] + INSETS
    for i, (w, h, *insets) in enumerate(cases):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("""values=>['top','right','bottom','left'].forEach((side,i)=>
          document.documentElement.style.setProperty('--safe-'+side,values[i]+'px'))""", insets)
        page.evaluate("settle()")
        primary.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")
        measure = page.evaluate(MEASURE, insets)
        print(w, h, insets, measure, flush=True)
        if args.baseline:
            if w <= 760:
                assert measure["overlap"] > 0
            continue
        assert not measure["errors"] and not measure["overlap"], measure
        if i >= len(SIZES):
            continue
        slider = page.locator("#brakePedal")
        slider.focus()
        page.keyboard.down("End")
        page.evaluate("render=>advanceGraphics([7,100,render])", bool(args.capture))
        page.wait_for_timeout(200)
        assert page.locator("#brakeValue").text_content() == "100"
        gap = page.locator("#brakeFace").evaluate("e=>e.parentElement.getBoundingClientRect().bottom-e.getBoundingClientRect().bottom")
        assert gap > 2, gap
        if args.capture:
            page.screenshot(path=args.capture/f"studio-{w}x{h}.png")
        page.keyboard.up("End")
        page.evaluate("advanceGraphics([6,100,false])")
        assert page.locator("#brakeValue").text_content() == "0"
        if (w, h) in (PORTRAIT, LANDSCAPE, (390, 844), (568, 320)):
            advanced = page.locator(".advanced-title")
            advanced.tap()
            speed = page.locator("#timeScale")
            speed.scroll_into_view_if_needed()
            speed.press("Home")
            assert speed.input_value() == speed.get_attribute("min")
            speed.press("End")
            advanced.tap()
            toggle.tap()
            assert page.get_by_role("button", name="Drive", exact=True).is_visible()
            assert page.locator(".instrument-strip").is_visible()
            toggle.tap()
            page.wait_for_timeout(250)
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
