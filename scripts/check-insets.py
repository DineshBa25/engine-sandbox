"""Test touch controls in Chromium with emulated notches and home indicators."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts = Path(__file__).parent
flight = runpy.run_path(str(scripts / "check-flight-deck.py"))
quality = runpy.run_path(str(scripts / "check-quality.py"))
shifter = runpy.run_path(str(scripts / "check-shifter.py"))
layout = flight["layout"]

# Synthetic insets given as top, right, bottom, left in CSS pixels. Include
# asymmetric cutouts, a change of orientation and a return to a plain screen.
VIEWS = [
    (320, 568, 20, 0, 16, 0),
    (390, 844, 47, 0, 34, 0),
    (844, 390, 0, 47, 21, 47),
    (812, 375, 0, 44, 21, 44),
    (852, 393, 0, 0, 24, 59),
    (932, 430, 0, 59, 21, 0),
    (768, 1024, 24, 0, 20, 0),
    (1366, 768, 0, 0, 0, 0),
]
MEASURE = """([top,right,bottom,left])=>{
  const panel=document.querySelector('dialog[open]');
  const selectors=['.sim-header a','.sim-header .sim-tab','.sim-header button','.sim-restore','.sim-header input',
      '.road-actions button','.road-actions [role=slider]','.sim-camera-row button',
      '.city-toggle','.sim-actions button','.street-actions button','.instrument-strip button',
      '.flight-stick','.flight-pedals [role=slider]','.sim-console button','.sim-console input',
      '.sim-console [role=slider]','.routes button','.glances button'];
  const items=panel ? [panel]:document.querySelectorAll(selectors.join(','));
  const errors=[];
  for(const e of items) {
    const rect=e.getBoundingClientRect();
    if(!rect.width || !rect.height || getComputedStyle(e).visibility==='hidden')continue;
    const label=e.ariaLabel || e.title || e.textContent.trim().slice(0,22) || e.className;
    const gap=[rect.top-top,innerWidth-right-rect.right,innerHeight-bottom-rect.bottom,rect.left-left];
    if(Math.min(...gap)<-1)errors.push([label,'inset',...gap.map(Math.round)]);
    const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    if(!e.disabled && !e.contains(hit))errors.push([label,'covered',hit?.className]);
  }
  return errors;
}"""


HEADER = """([left,right])=>{
  const items=[...document.querySelectorAll('.sim-header :is(.sim-tab,a,button,input)')]
    .filter(e=>e.offsetWidth && getComputedStyle(e).position!=='fixed');
  const box=e=>e.getBoundingClientRect(), label=e=>e.ariaLabel || e.title || e.innerText;
  items.sort((a,b)=>box(a).left-box(b).left);
  const errors=[];
  items.forEach((e,i)=>{
    const rect=box(e);
    if(rect.left<left-1 || rect.right>innerWidth-right+1)errors.push([label(e),'inset']);
    const gap=i && box(items[i-1]).right-rect.left;
    if(gap>1)errors.push([label(items[i-1]),label(e),Math.ceil(gap)]);
  });
  return errors;
}"""


def headers(browser, port):
    # Stop before the first simulation frame. This sweep is for header widths,
    # including the hangar controls and the separate fleet browser.
    errors = []
    for url in ["/?city", "/aircraft.html", "/jet.html", "/fleet.html"]:
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        page.set_default_timeout(180000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        session = page.context.new_cdp_session(page)
        page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"])
        page.goto(f"http://127.0.0.1:{port}{url}")
        page.locator(".sim-header").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        sizes = [(w, h, r, l) for w, h, _, r, _, l in VIEWS] + [
            (378, 720, 0, 0), (379, 720, 0, 0), (568, 320, 0, 0), (611, 360, 0, 0),
            (660, 375, 36, 36), (720, 360, 44, 44), (760, 390, 0, 0), (761, 390, 0, 0),
            (801, 430, 0, 0), (1041, 768, 0, 0), (1080, 512, 55, 55), (1120, 660, 0, 0),
        ]
        for w, h, right, left in sizes:
            page.set_viewport_size({"width": w, "height": h})
            session.send("Emulation.setSafeAreaInsetsOverride", {"insets": {"left": left, "right": right}})
            page.evaluate("settle()")
            issues = page.evaluate(HEADER, [left, right])
            if issues:
                print(url, w, h, issues, flush=True)
                errors.append((url, w, h, issues))
        page.close()
        print(url, len(sizes), "headers checked", flush=True)
    return errors


def check(browser, mode, port, capture):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    session = page.context.new_cdp_session(page)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])
    route = "/?city&vehicle=integra" if mode == "drive" else layout["SCENES"][mode][0]
    page.goto(f"http://127.0.0.1:{port}{route}")
    page.locator(".sim-stage canvas").first.wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def click(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    if mode != "drive":
        click("Runway" if mode == "skyhawk" else "Fly manually")
    page.evaluate("stepFrame()")
    if mode == "drive":
        click("Switch to manual")
        page.evaluate("advanceGraphics([5,50,false])")
        assert page.locator(".clutch").count() == 1

    def measure(group, insets):
        issues = page.evaluate(MEASURE, insets)
        if group == "hidden":
            visible = page.evaluate("""()=>{
              const items=document.querySelectorAll('.sim-shell :is(button,a,input,[role=slider]):not(.sim-restore)');
              return [...items].filter(e=>e.offsetWidth && e.offsetHeight && getComputedStyle(e).visibility!=='hidden')
                  .map(e=>e.ariaLabel || e.textContent.slice(0,16));
            }""")
            if visible:
                issues.append(["still visible", *visible])
        if group == "live":
            issues += page.evaluate(HEADER, [insets[3], insets[1]])
            issues += (page.evaluate(shifter["MEASURE"])["errors"] if mode == "drive"
                       else page.evaluate(flight["MEASURE"]))
        if issues:
            print(mode, group, w, h, issues, flush=True)
            errors.append((mode, group, w, h, issues))

    for w, h, *insets in VIEWS:
        page.set_viewport_size({"width": w, "height": h})
        session.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": dict(zip(["top", "right", "bottom", "left"], insets))
        })
        page.evaluate("settle()")
        measure("live", insets)
        if capture:
            page.evaluate("advanceGraphics([2,16,true])")
            page.screenshot(path=capture / f"{mode}-city-{w}x{h}.png")
        click("Driving controls" if mode == "drive" else "Flight control settings")
        measure("settings", insets)
        if capture and w in (390, 852):
            page.screenshot(path=capture / f"{mode}-settings-{w}x{h}.png")
        click("Done")
        click("Hide UI")
        measure("hidden", insets)
        if capture and w == 844:
            page.evaluate("advanceGraphics([2,16,true])")
            page.screenshot(path=capture / f"{mode}-hidden-{w}x{h}.png")
        click("Show controls")
        print(mode, w, h, "checked", flush=True)
    page.close()
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=layout["SCENES"])
    parser.add_argument("--headers", action="store_true", help="Check navigation on all four entry pages")
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            if args.headers:
                errors.extend(headers(browser, args.port))
            else:
                for mode in [args.mode] if args.mode else ["drive", "skyhawk", "jet"]:
                    errors.extend(check(browser, mode, args.port, args.capture))
        finally:
            browser.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
