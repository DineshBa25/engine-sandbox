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

    if jet:
        tap("Stop right engine")
        advance(8)
        assert page.get_by_role("button", name="Start right engine").count()
        tap("Start right engine")
    else:
        tap("Start engine")
    page.get_by_role("slider", name="Thrust" if jet else "Throttle", exact=True).tap()
    advance(40)
    if jet:
        assert len(page.locator(".jet-engine .sim-dial").all()) == 2
        assert float(page.locator(".sim-dial").first.get_attribute("aria-valuenow")) > 40
    else:
        assert int(page.locator(".digital-rpm").text_content().split()[0]) > 600
    targets = VIEWS if args.capture else list(dict.fromkeys(VIEWS+deck["VIEWS"]+EXTRA))
    failures = []
    for w, h in targets:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        if args.capture:
            advance(2, True)
            page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        info = page.evaluate(MEASURE, jet)
        assert info["count"] == (8 if jet else 4)
        issues = info["issues"] + page.evaluate(deck["MEASURE"])
        if issues:
            failures.append((w, h, issues))
        print(name, w, h, info["deck"], issues[:12], flush=True)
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
