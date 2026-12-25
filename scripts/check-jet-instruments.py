"""Verify that the jet shows seven complete readings, including bank and remaining fuel."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
layout = quality["layout"]
VIEWS = [(320, 480), (400, 320)] + layout["VIEWS"]
WIDTHS = [(320, 844), (360, 740), (384, 732), (385, 730), (386, 730), (412, 914),
          (480, 790), (501, 790), (559, 790), (620, 960), (720, 960), (760, 960)]
# Change the text nodes only for the fit test. Restore the live readouts
# before touching the controls, drawing a frame or taking a screenshot.
MEASURE = """()=>{
  const bar=document.querySelector('.flight .instruments'), rect=e=>e.getBoundingClientRect();
  const values=[...bar.querySelectorAll('b')], names=values.map(e=>e.previousElementSibling.textContent);
  const full=['340','35000','-12000','359','-179','101/100','6450'];
  const inspect=()=>{
    const hidden=[], clipped=[];
    let prev=rect(bar).left;
    for(const [i,v] of values.entries()) {
      const b=rect(v), label=rect(v.previousElementSibling);
      if(!b.width || !label.width) {hidden.push(names[i]);continue;}
      const left=Math.min(b.left,label.left), right=Math.max(b.right,label.right);
      if(left<prev-.5 || right>rect(bar).right+.5 || v.scrollWidth>v.clientWidth+1)
        clipped.push(names[i]);
      prev=right;
    }
    return {hidden,clipped,overflow:Math.max(0,bar.scrollWidth-bar.clientWidth)};
  };
  const live=inspect(), x=values.map(v=>rect(v).x);
  const initial=values.map(v=>v.firstChild.textContent);
  values.forEach((v,i)=>v.firstChild.textContent=full[i]);
  const stress=inspect(), drift=Math.round(Math.max(...values.map((v,i)=>Math.abs(rect(v).x-x[i]))));
  values.forEach((v,i)=>v.firstChild.textContent=initial[i]);
  return {names,live,stress,drift,height:Math.round(rect(bar).height)};
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).evaluate("e=>e.click()")
        page.evaluate("settle()")

    tap("Fly manually")
    if args.capture:
        tap("City")
        page.evaluate("stepFrame()")
        if page.get_by_role("button", name="Take controls", exact=True).count():
            tap("Take controls")
        tap("Chase")
        page.evaluate("advanceGraphics([35,50,false])")
    dims = VIEWS if args.capture else list(dict.fromkeys(VIEWS + deck["VIEWS"] + WIDTHS))
    failures = 0
    for w, h in dims:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        if args.capture:
            page.evaluate("advanceGraphics([4,50,true])")
            page.screenshot(path=args.capture/f"gauges-{w}x{h}.png")
        frame = page.evaluate(MEASURE)
        problems = page.evaluate(deck["MEASURE"])
        assert frame.pop("names") == ["IAS", "Height", "V/S", "HDG", "Bank", "N1", "Fuel"]
        if not args.baseline:
            assert frame["drift"] == 0, (w, h, frame)
        if problems or any(any(frame[s].values()) for s in ("live", "stress")):
            failures += 1
        print(w, h, frame, problems, flush=True)
    print("sizes", len(dims), "failures", failures, flush=True)
    page.close()
    assert (failures > 0 if args.baseline else failures == 0) and not errors, errors[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
