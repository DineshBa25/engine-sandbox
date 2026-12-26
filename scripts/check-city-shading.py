"""Render the same Port Alder street with repeatable lighting, traffic and camera timing."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]
# Keep the city and the drivetrain clocks together after the loading frame.
# Suppress only the warm-up draws, then finish each comparison frame on WebGL.
CLOCK = """
let seed=421;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
// Keep comparable instance counts, and include ordinary meshes like the road surface.
const frame={draws:0,triangles:0,mirrorDraws:0,allDraws:0,allTriangles:0};
let mirrorFeed=false;
const viewport=WebGL2RenderingContext.prototype.viewport;
WebGL2RenderingContext.prototype.viewport=function(x,y,w,h){
  mirrorFeed=w===512 && h===224;
  return viewport.call(this,x,y,w,h);
};
for(const name of ["drawElementsInstanced","drawArraysInstanced","drawElements","drawArrays"]){
  const submit=WebGL2RenderingContext.prototype[name];
  WebGL2RenderingContext.prototype[name]=function(...args){
    if(present && args[0]===this.TRIANGLES){
      const count=args[name.startsWith("drawElements") ? 1 : 2];
      const instanced=name.endsWith("Instanced");
      const triangles=count*(instanced ? args.at(-1) : 1)/3;
      frame.allDraws++;
      frame.allTriangles+=triangles;
      if(instanced){
        frame.draws++;
        if(mirrorFeed)frame.mirrorDraws++;
        frame.triangles+=triangles;
      }
    }
    return submit.apply(this,args);
  };
}
window.streetFrame=async(driver=false)=>{
  for(const key in frame)frame[key]=0;
  if(!clock) {
    clock=(Math.ceil(performance.now()/1000)+1)*1000;
    performance.now=()=>clock;
  }
  // Use exact binary fractions of a second. With 50 ms steps the third
  // capture could land on either side of a responder light switching.
  if(driver){
    // The mirrors refresh at most once in 80 ms. Make the last frame a
    // refresh and confirm that it really includes the mirror render target.
    await advanceGraphics([2,1000/32,false]);
    await advanceGraphics([1,125,true]);
  }else await advanceGraphics([3,1000/32,true]);
  const gl=document.querySelector('.converter-stage canvas').getContext('webgl2');
  if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR)throw Error("Street render failed");
  return frame;
};
"""


def capture(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + CLOCK)
    if args.forecourt:
        page.add_init_script("""localStorage.setItem("port-alder.v1.truck",JSON.stringify({
            x:-1025,z:-297.8,heading:0,height:0,pitch:0,bank:0
        }))""")
    if args.parked or args.distant:
        # Look across the nose or away from the plane, then into the rear lens.
        args.clear=True
        position="x:-112,z:0,heading:0" if args.distant else "x:-10,z:-4,heading:Math.atan2(-4,-10)"
        page.add_init_script("""localStorage.setItem('port-alder.v1.truck',JSON.stringify({
            %s,height:0,pitch:0,bank:0
        }))""" % position)
    if args.driver or args.clear:
        preference = "clearDriver" if args.clear else "rearCamera"
        page.add_init_script(f'localStorage.setItem("sim.road-controls.v1", JSON.stringify({{{preference}:true}}))')
    page.add_init_script(f"""
        localStorage.setItem("port-alder.light","{args.light}");
        localStorage.setItem("port-alder.weather","{args.weather}");
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={args.vehicle}")
    page.locator(".road-wheel").wait_for(state="visible")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    page.wait_for_load_state("networkidle")
    if args.glasshouse or args.hotel or args.parkade or args.pine or args.ridge:
        page.get_by_role("button", name="Open city map", exact=True).tap()
        page.get_by_role("button", name="Fast travel", exact=True).tap()
        destination="Exchange Parkade" if args.parkade else "Cassia Grand" if args.hotel else "Glasshouse"
        if args.pine:
            page.locator("button[title='Travel here']", has_text="Pine Hills").tap()
        else:
            if args.ridge:
                destination="Ridge Highway"
            page.locator("button.map-stop strong", has_text=destination).first.tap()
        page.evaluate("settle()")
        assert not page.locator(".city-map.expanded,.route-cue").count()
    if args.driver or args.clear:
        page.get_by_role("button", name="Driver", exact=True).tap()
        page.evaluate("settle()")
        for rear in ([False, True] if args.driver or args.distant else [False]):
            if rear:
                page.get_by_role("button", name="Select Reverse", exact=True).tap()
                page.evaluate("settle()")
            scene = "parked" if args.parked else "rear" if rear else "clear" if args.clear else "driver"
            if args.distant:
                scene="behind" if rear else "ahead"
            for w, h in SIZES:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                frame = page.evaluate("streetFrame(true)")
                assert bool(frame["mirrorDraws"]) == (not rear and not args.clear), frame
                assert frame["triangles"] > 0
                assert page.locator("canvas.rear-camera").count() == int(rear)
                page.screenshot(path=args.capture / f"{scene}-{w}x{h}.png")
                print(scene, w, h, frame, flush=True)
                assert not errors, errors[:5]
        page.close()
        return
    if args.walk:
        page.get_by_role("button", name="Walk", exact=True).tap()
        page.evaluate("""async()=>{
            clock=(Math.ceil(performance.now()/1000)+1)*1000;
            performance.now=()=>clock;
            await advanceGraphics([12,1000/32,false]);
        }""")
        assert page.locator(".walk-pad").is_visible()
    for w, h in SIZES:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        frame=page.evaluate("streetFrame()")
        scene="walk" if args.walk else "street"
        if args.walk:
            assert page.locator(".walk-pad").is_visible()
        page.screenshot(path=args.capture/f"{scene}-{w}x{h}.png")
        print(scene,w,h,frame,flush=True)
        assert not errors, errors[:5]
    page.close()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path, default=Path(".cache/shading-views"))
    cli.add_argument("--vehicle", choices=("integra","sierra"), default="integra")
    cli.add_argument("--weather", choices=("Clear","Rain","Fog"), default="Clear")
    cli.add_argument("--light", choices=("Day","Sunset","Night"), default="Day")
    view = cli.add_mutually_exclusive_group()
    view.add_argument("--walk", action="store_true", help="Leave the car before capturing street views")
    view.add_argument("--driver", action="store_true", help="Test active mirrors and full-screen reverse")
    view.add_argument("--distant", action="store_true", help="Put the Skyhawk 112 m behind the car and reverse into view")
    view.add_argument("--parked", action="store_true", help="Inspect the parked Skyhawk from a car on the runway")
    view.add_argument("--clear", action="store_true", help="Test the saved clear seat view without a mirror pass")
    destination=cli.add_mutually_exclusive_group()
    destination.add_argument("--glasshouse", action="store_true", help="Fast travel to the villa before measuring")
    destination.add_argument("--parkade", action="store_true", help="Fast travel to the Exchange Parkade")
    destination.add_argument("--ridge", action="store_true", help="Fast travel to Ridge Highway")
    destination.add_argument("--forecourt", action="store_true", help="View the Library Street forecourt from the entrance")
    destination.add_argument("--pine", action="store_true", help="Fast travel to Pine Hills")
    destination.add_argument("--hotel", action="store_true", help="Fast travel to the Cassia Grand valet entrance")
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            capture(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
