"""Capture a scripted camera position in a complete, seeded Port Alder scene."""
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
<camera>
camera.updateMatrixWorld();
city.world.position.set(-x,-height,-z);
city.update({x,height,z,pitch:0,bank:0,heading:0},camera);
city.light.illuminate(scene,sky,sun);
<inspect>
window.landmark=([w,h])=>{
  renderer.setSize(w,h);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
  city.prepareWalkView(camera);
  renderer.render(scene,camera);
  const gl=renderer.getContext();
  if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR)throw Error("WebGL failed");
  if(!renderer.info.render.triangles)throw Error("Empty city view");
  const {calls,triangles}=renderer.info.render;
  return {calls,triangles,textures:renderer.info.memory.textures};
};
"""


def capture(browser, root, directory, name, camera, inspect):
    fixture = VIEW.replace("<camera>", camera).replace("<inspect>", inspect)
    code = subprocess.run([root / "node_modules/.bin/esbuild", "--bundle", "--format=esm"],
                          cwd=root, input=fixture, check=True, text=True, stdout=subprocess.PIPE).stdout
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
    page.wait_for_function("!!window.landmark")
    page.wait_for_load_state("networkidle")
    details = page.evaluate("window.viewDetails")
    if details:
        print(name, details, flush=True)
    directory.mkdir(parents=True, exist_ok=True)
    for w, h in SIZES:
        page.set_viewport_size({"width": w, "height": h})
        stats = page.evaluate("v=>landmark(v)", [w, h])
        page.screenshot(path=directory / f"{name}-{w}x{h}.png")
        assert not errors, errors[:5]
        print(directory, w, h, stats, flush=True)
    page.close()


def run(description, name, camera, inspect):
    cli = argparse.ArgumentParser(description=description)
    cli.add_argument("--source", type=Path, default=ROOT)
    cli.add_argument("--capture", type=Path, required=True)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            capture(browser, args.source.resolve(), args.capture, name, camera, inspect)
        finally:
            browser.close()
