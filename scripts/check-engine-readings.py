"""Exercise the piston and jet engine readouts at rest and under power."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
layout = quality["layout"]
VIEWS = [(320, 480), (400, 320), (500, 320)] + layout["VIEWS"]
SKYHAWK_EXTRA = [(320, 581), (390, 700), (450, 581), (499, 590), (676, 320), (690, 390),
                 (710, 581), (711, 581), (760, 581), (761, 581), (768, 601), (820, 581),
                 (880, 581), (880, 600), (900, 581), (960, 650), (960, 651),
                 (960, 581), (960, 700), (960, 701), (961, 700)]
JET_EXTRA = [(320, 320), (375, 320), (399, 320), (320, 450), (320, 451), (499, 580), (500, 580)]
EXTRA = [(320, 844), (376, 697), (398, 900), (510, 640), (511, 640), (639, 320),
         (640, 320), (761, 365), (960, 580), (961, 580), (1200, 510), (1290, 740), (1291, 740)]
MEASURE = """jet=>{
  const rect=e=>e.getBoundingClientRect(), all=s=>[...document.querySelectorAll(s)];
  const stats=all(jet?'.jet-engine .instruments b':'.engine-stats span');
  const dials=all(jet?'.jet-engine .sim-dial':'.engine-block .tach');
  const deck=document.querySelector(jet?'.jet-deck':'.flight-deck');
  const buttons=all(jet?'.jet-engine button':'.engine-block button');
  // Only replace the numeric node. Both decks render the unit separately.
  const stress=jet?['101.5','941','3220','129.4']:['2700','180','53.0','15.8'];
  const original=stats.map(e=>e.firstChild.textContent);
  const test=()=>{
    const errors=[], boxes=[];
    const check=(e,name)=>{
      const b=rect(e);
      if(!b.width || !b.height) { errors.push(name+' hidden'); return; }
      if(b.top<rect(deck).top-.5 || b.bottom>innerHeight+.5 ||
         b.left<-.5 || b.right>innerWidth+.5 || e.scrollWidth>e.clientWidth+1)
        errors.push(name+' overflow');
      if(boxes.some(p=>Math.min(p.right,b.right)-Math.max(p.left,b.left)>1 &&
         Math.min(p.bottom,b.bottom)-Math.max(p.top,b.top)>1)) errors.push(name+' overlap');
      boxes.push(b);
    };
    const tach=!jet && rect(dials[0]).width;
    if(jet || tach) dials.forEach(e=>check(e,jet?'N1':'RPM'));
    stats.forEach((e,i)=>{
      if(!i && tach && !rect(e).width) return;
      const name=jet?e.previousElementSibling.textContent:e.textContent.split(' ').pop();
      check(e,name);
      if(jet) check(e.previousElementSibling,name+' label');
    });
    for (const e of buttons) check(e,e.ariaLabel);
    if(deck.scrollWidth>deck.clientWidth+1)errors.push('deck overflow');
    return errors;
  };
  const issues=test();
  stats.forEach((e,i)=>e.firstChild.textContent=stress[i%4]);
  if(!jet && stats.map(e=>e.textContent).join('|')!=='2700 RPM|180 HP|53.0 GAL|15.8 GPH')
    throw Error('Unexpected piston instrument markup');
  issues.push(...test());
  stats.forEach((e,i)=>e.firstChild.textContent=original[i]);
  return {issues:[...new Set(issues)], count:stats.length, deck:Math.round(rect(deck).height)};
}"""


def check(browser, args, jet):
    name = "jet" if jet else "skyhawk"
    page = browser.new_page(viewport={"width": 568, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}"+layout["SCENES"][name][0])
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def advance(n, render=False):
        page.evaluate("args=>advanceGraphics(args)", [n, 50, render])

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    label = "Gauges" if jet else "Controls"
    toggle = page.get_by_role("button", name=label, exact=True)
    if jet:
        resize(400, 320)
        assert toggle.get_attribute("aria-expanded") == "false"
        assert page.locator(".jet-engine .instruments:visible").count() == 0
        tap("Stop left engine")
        tap("Gauges")
        assert toggle.get_attribute("aria-expanded") == "true"
        assert page.locator(".jet-engine .instruments:visible").count() == 2
        tap("Start left engine")
        tap("Gauges")
        assert not page.evaluate(deck["MEASURE"])
        tap("Engine")
        assert not toggle.is_visible()
        tap("Orbit")
        assert toggle.get_attribute("aria-expanded") == "false"
        resize(844, 390)
        assert not toggle.is_visible() and page.locator(".jet-engine .instruments:visible").count() == 2
        resize(320, 480)
        assert toggle.get_attribute("aria-expanded") == "false"
        tap("Stop right engine")
        advance(8)
        assert page.get_by_role("button", name="Start right engine").count()
        tap("Start right engine")
        assert not page.evaluate(deck["MEASURE"])
        tap("Gauges")
        resize(568, 320)
    else:
        assert toggle.get_attribute("aria-expanded") == "false"
        tap("Start engine")
        tap("Parking brake")
        tap("Controls")
        assert page.get_by_role("button", name="Parking brake").get_attribute("aria-pressed") == "false"
        tap("Parking brake")
        tap("Controls")
        tap("Open cowling")
        tap("Flow")
        tap("Flow")
        tap("Close cowling")
        tap("Engine")
        assert not toggle.is_visible()
        assert page.get_by_role("slider", name="Mixture").is_visible()
        tap("Orbit")
        assert toggle.get_attribute("aria-expanded") == "false"
        resize(390, 844)
        assert not toggle.is_visible() and page.locator(".flight-stick").is_visible()
        resize(320, 480)
        assert toggle.get_attribute("aria-expanded") == "false"
    page.get_by_role("slider", name="Thrust" if jet else "Throttle", exact=True).tap()
    advance(40)
    if jet:
        assert len(page.locator(".jet-engine .sim-dial").all()) == 2
        assert float(page.locator(".sim-dial").first.get_attribute("aria-valuenow")) > 40
    else:
        assert int(page.locator(".digital-rpm").text_content().split()[0]) > 600
        tap("Controls")
    targets = VIEWS if args.capture else list(dict.fromkeys(VIEWS+deck["VIEWS"]+EXTRA+(JET_EXTRA if jet else SKYHAWK_EXTRA)))
    if jet and args.capture:
        targets = [*targets, (320, 320)]
    failures = []
    for w, h in targets:
        resize(w, h)
        compact = (w <= 499 and h <= 580) if jet else (w <= 960 and h <= 700)
        assert toggle.is_visible() == compact, (w, h)
        if compact:
            tap(label)
            assert toggle.get_attribute("aria-expanded") == "false"
            if jet:
                assert page.locator(".jet-deck .sim-slider:visible").count() == 1
                assert page.locator(".jet-engine button:visible").count() == 2
            else:
                assert page.get_by_role("slider", name="Throttle").is_visible()
                assert page.locator(".engine-block button:visible").count() == 2
                assert page.locator(".digital-rpm").is_visible()
                assert not page.locator(".flight-stick").is_visible()
                assert page.locator(".flight-slider:visible").count() == 1
                # Starting the engine changes the RPM digit count while a
                # pilot may already be holding the throttle.
                assert page.evaluate("""()=>{
                  const rpm=document.querySelector('.digital-rpm').firstChild;
                  const slider=document.querySelector('.levers input');
                  const original=rpm.textContent;
                  const x=value=>{rpm.textContent=value; return slider.getBoundingClientRect().x};
                  const stable=x('0')===x('2700');
                  rpm.textContent=original;
                  return stable;
                }"""), (w, h, "throttle moved with RPM")
            issues = page.evaluate(deck["MEASURE"])
            if issues:
                failures.append((w, h, "folded", issues))
            tap(label)
            assert toggle.get_attribute("aria-expanded") == "true"
        if args.capture:
            advance(2, True)
            page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        info = page.evaluate(MEASURE, jet)
        assert info["count"] == (8 if jet else 4)
        issues = info["issues"] + page.evaluate(deck["MEASURE"])
        if issues:
            failures.append((w, h, issues))
        print(name, w, h, info["deck"], issues[:12], flush=True)
    if not jet and not args.capture:
        resize(390, 844)
        tap("Flight control settings")
        page.get_by_role("checkbox", name="Larger flight controls").check()
        tap("Done")
        for w, h in SKYHAWK_EXTRA:
            resize(w, h)
            issues = page.evaluate(MEASURE, False)["issues"] + page.evaluate(deck["MEASURE"])
            if issues:
                failures.append((w, h, "large", issues))
        print(name, "large", len(SKYHAWK_EXTRA), flush=True)
    print(name, "sizes", len(targets), "failures", len(failures), flush=True)
    page.close()
    assert not errors, errors[:5]
    if args.baseline:
        assert failures
    else:
        assert not failures, failures[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--mode", choices=["jet", "skyhawk"])
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for jet in [args.mode == "jet"] if args.mode else [False, True]:
                check(browser, args, jet)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
