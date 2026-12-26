"""Render the roof pond in the real Port Alder scene at a fixed eye height."""
import argparse
from pathlib import Path
import runpy
import shutil
import subprocess

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SIZES = runpy.run_path(str(ROOT / "scripts/check-city-shading.py"))["SIZES"]
VIEW = """
import * as T from "three";
import {createCity} from "./src/city/world";
import {groundAt,lodge} from "./src/city/highlands/route";
import {rooftop} from "./src/city/highlands/floors";
import {basin} from "./src/city/highlands/koi";
import {studioEnvironment} from "./src/components/studioEnvironment";

let seed=421;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=T.NeutralToneMapping;
renderer.toneMappingExposure=.94;
document.body.appendChild(renderer.domElement);
const scene=new T.Scene();
studioEnvironment(scene,renderer);
scene.fog=new T.FogExp2("#c1d9ed",.00034);
const sky=new T.HemisphereLight(),sun=new T.DirectionalLight();
const city=createCity("plane",new T.Group());
scene.add(city.world,sky,sun);
const camera=new T.PerspectiveCamera(59,1,.08,14000);
const x=lodge.x+basin.x,z=lodge.z+basin.z+basin.width/2+1.12;
const height=groundAt(lodge.x,lodge.z)+rooftop+1.65;
camera.lookAt(0,basin.surface-rooftop-1.65,lodge.z+basin.z-z);
camera.updateMatrixWorld();
city.world.position.set(-x,-height,-z);
city.update({x,height,z,pitch:0,bank:0,heading:0},camera);
city.light.illuminate(scene,sky,sun);
const fish=city.world.getObjectByName("Koi garden / butterfly carp");
if(!fish?.count)throw Error("No koi after loading the house");
window.pond=([w,h])=>{
  renderer.setSize(w,h);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
  city.prepareWalkView(camera);
  renderer.render(scene,camera);
  const gl=renderer.getContext();
  if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR)throw Error("WebGL failed");
  if(!renderer.info.render.triangles)throw Error("Empty pond view");
  return renderer.info.render.triangles;
};
"""


def capture(browser, root, directory):
    code = subprocess.run([root / "node_modules/.bin/esbuild", "--bundle", "--format=esm"],
                          cwd=root, input=VIEW, check=True, text=True, stdout=subprocess.PIPE).stdout
    errors = []
    page = browser.new_page(has_touch=True, is_mobile=True)
    page.set_default_timeout(300000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    def serve(route):
        path = route.request.url.split("/", 3)[-1]
        if path == "":
            route.fulfill(content_type="text/html", body="""<!doctype html>
                <meta name="viewport" content="width=device-width,initial-scale=1">
                <style>body { margin:0; overflow:hidden }</style><body></body>""")
        elif path in ("models/traffic/integra.glb", "models/traffic/sierra.glb"):
            route.fulfill(path=root / path)
        else:
            route.abort()

    page.route("**/*", serve)
    page.goto("http://localhost/")
    page.add_script_tag(content=code, type="module")
    page.wait_for_function("!!window.pond")
    page.wait_for_load_state("networkidle")
    directory.mkdir(parents=True, exist_ok=True)
    for w, h in SIZES:
        page.set_viewport_size({"width": w, "height": h})
        triangles = page.evaluate("v=>pond(v)", [w, h])
        page.screenshot(path=directory / f"pond-{w}x{h}.png")
        assert not errors, errors[:5]
        print(directory, w, h, triangles, flush=True)
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--source", type=Path, default=ROOT)
    cli.add_argument("--capture", type=Path, required=True)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            capture(browser, args.source.resolve(), args.capture)
        finally:
            browser.close()
