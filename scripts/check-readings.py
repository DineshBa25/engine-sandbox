"""Check complete drivetrain readings and shifter access on short screens."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
BASE = [(320, 480), (400, 320)] + layout["VIEWS"]
VIEWS = BASE + [(w, 320) for w in [420, 421, 430, 460, 480, 499, 512, 550, 610, 611, 660, 711]] + [
    (345, 670), (376, 575), (760, 390), (761, 390), (812, 375), (960, 400), (1024, 768)]
MEASURE = """()=>{
  const row=document.querySelector('.instrument-strip dl');
  const rect=e=>e.getBoundingClientRect(), viewport=rect(row);
  const errors=[],visible=[];
  for(const cell of row.children) {
    const box=rect(cell);
    const shown=Math.min(box.right,viewport.right)-Math.max(box.left,viewport.left);
    const name=cell.querySelector('dt').textContent;
    if(shown>1) {
      visible.push(name);
      if(shown<box.width-1)errors.push([name,'partial',Math.round(shown),Math.round(box.width)]);
    }
    if(cell.scrollWidth>cell.clientWidth+1)errors.push([name,'overflow',cell.scrollWidth,cell.clientWidth]);
  }
  const items=document.querySelectorAll('.gear-buttons button,.instrument-strip button,.instrument-strip input');
  for(const button of items) {
    const b=rect(button);
    if(!b.width || button.disabled)continue;
    const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    if(!button.contains(hit) || b.x< -1 || b.right>innerWidth+1 || b.top<0 || b.bottom>innerHeight+1)
      errors.push([button.ariaLabel||button.textContent,'covered',hit?.ariaLabel||hit?.className]);
  }
  const gears=document.querySelector('.studio-shifter');
  if(gears) {
    const box=rect(gears), top=rect(document.querySelector('.sim-actions')),
          camera=rect(document.querySelector('.sim-cameras'));
    if(box.bottom>camera.top+1 && box.right>camera.left+1)errors.push(['camera overlap',box.bottom-camera.top]);
    if(box.top<top.bottom-1 && box.right>top.left+1)errors.push(['toolbar overlap',top.bottom-box.top]);
  }
  if(!visible.length)errors.push('no readings');
  return {visible, errors, start:row.scrollLeft, width:row.clientWidth, extent:row.scrollWidth,
          next:!!document.querySelector('.more-readings')?.offsetWidth};
}"""


def run(browser, port, model, drive, capture):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    session = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["ROAD_PANEL"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{port}/?vehicle={model}" + ("&city" if drive else ""))
    page.locator(".instrument-strip dl").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    mode = model + ("-drive" if drive else "-studio")

    def advance(n, draw=False):
        page.evaluate("args=>advanceGraphics(args)", [n, 50, draw])

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def check(w, h):
        data = page.evaluate(MEASURE)
        if data["errors"]:
            print(mode, w, h, data["errors"], flush=True)
            errors.append((mode, w, h, data["errors"]))
        return data

    def swipe():
        row = page.locator(".instrument-strip dl").bounding_box()
        for i in range(9):
            point = {"x": row["x"] + row["width"]*(.92-i/10),
                     "y": row["y"] + row["height"]/2, "id": 1}
            session.send("Input.dispatchTouchEvent", {"type": "touchMove" if i else "touchStart",
                                                       "touchPoints": [point]})
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        page.wait_for_timeout(1000)
        page.evaluate("settle()")

    for manual in [False, True]:
        if manual:
            tap("Switch to manual")
            advance(6)
            assert page.locator(".gear-buttons .clutch").count()
            tap("Start engine")
            advance(56)
        for w, h in BASE if capture else VIEWS:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("document.querySelector('.instrument-strip dl').scrollLeft=0")
            page.evaluate("settle()")
            photo = bool(capture) and (manual or (w, h) in BASE[:2])
            if photo:
                advance(2, True)
            data = check(w, h)
            if photo:
                box = "manual" if manual else "auto"
                page.screenshot(path=capture / f"{mode}-{box}-{w}x{h}.png")
            if not data["next"]:
                if data["extent"] > data["width"] + 1:
                    errors.append((mode, w, h, "missing pager", data))
                continue
            if (w, h) in BASE[:2]:
                assert data["visible"][:2] == ["Speed", "Gear"], (mode,w,h,data)
                seen = list(data["visible"])
                for i in range(8):
                    tap("Next readings")
                    current = check(w, h)
                    if current["start"] < 1:
                        break
                    seen.extend(current["visible"])
                    if photo and manual and i == 0:
                        page.screenshot(path=capture / f"{mode}-more-{w}x{h}.png")
                assert len(set(seen)) == 8 and current["start"] < 1, (mode, w, h, seen, current)
                swipe()
                assert check(w, h)["start"] > 1, (mode, w, h, "swipe")
                print(mode, manual, w, h, "tap and swipe", seen, flush=True)
                tap("Hide telemetry data panel")
                restore = page.get_by_role("button", name="Show telemetry data panel")
                assert restore.evaluate("""e=>{
                  const box=e.getBoundingClientRect();
                  return [.1,.5,.9].every(x=>e.contains(document.elementFromPoint(box.left+box.width*x,box.top+box.height/2)));
                }"""), (mode,w,h,"restore covered")
                tap("Show telemetry data panel")
                assert check(w, h)["visible"][:2] == ["Speed", "Gear"]
        print(mode, manual, "checked", flush=True)
    page.close()
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--mode", choices=["miata", "integra", "drive"])
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["miata", "integra", "drive"]:
                errors.extend(run(browser, args.port, "integra" if mode == "drive" else mode,
                                  mode == "drive", args.capture))
        finally:
            browser.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    main()
