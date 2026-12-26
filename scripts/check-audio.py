"""Check startup with denied Web Audio and a later retry on a local build."""
import argparse
import shutil
from playwright.sync_api import sync_playwright

# Keep the real browser AudioContext for retry. The first request and the first
# resume fail separately. GPU draws are suppressed during the input assertions.
DRIVER = """
for (const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]) {
  WebGL2RenderingContext.prototype[name]=()=>{};
}
const AudioDevice = window.AudioContext;
window.audioMode = "blocked";
window.opens = 0;
window.AudioContext = class extends AudioDevice {
  constructor() {
    opens++;
    if (audioMode==="blocked") throw new DOMException("Output denied","NotAllowedError");
    super();
    window.liveAudio=this;
    if (audioMode==="suspended") {
      Object.defineProperty(this,"state",{get:()=>"suspended"});
      this.resume=()=>Promise.reject(new DOMException("Resume denied","NotAllowedError"));
    }
  }
};
window.addEventListener("engine:drivetrain",e=>window.driveState=e.detail);
"""


def check(browser, base, name, path):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(180000)
    failures = []
    page.on("pageerror", lambda exc: failures.append(str(exc)))
    page.on("response", lambda r: failures.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda msg: failures.append(msg.text) if msg.type == "error" else None)
    page.add_init_script("""
      localStorage.setItem('sim.flight-panel.v1','full');
      localStorage.setItem('sim.road-panel.v1','full');
    """)
    page.add_init_script(DRIVER)
    page.goto(base + path)
    page.wait_for_selector(".sim-stage canvas")

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    if name == "drive":
        # Keep a finger down long enough for the simulation to read the pedal,
        # including on slow software renderers where a tap can fit between frames.
        pedal = page.locator(".road-pedal.throttle")
        pedal.wait_for()
        # The pedals mount behind the opening screen. Wait for the drive
        # and a real hit on the slider before sending a raw touch.
        page.wait_for_function("window.driveState && !document.querySelector('.city-loading')")
        pedal.tap(trial=True)
        box = pedal.bounding_box()
        point = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}
        touch = page.context.new_cdp_session(page)
        touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
        try:
            page.wait_for_function("window.driveState?.running")
        finally:
            touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        attempts = page.evaluate("opens")
        assert attempts > 0
        button("Driver").tap()
        button("Chase").tap()
        assert page.evaluate("opens") == attempts, "An unavailable output retried on ordinary touches"
    else:
        if name == "jet":
            button("Fly manually").tap()
            page.locator(".flight-stick").wait_for()
            button("Extend flaps").tap()
            assert "Flaps 10" in page.locator(".flight .tools").inner_text()
        else:
            button("Unmute").tap()
            button("Start engine").tap()
            page.wait_for_function("parseFloat(document.querySelector('.digital-rpm').textContent)>500")

        retry = button("Retry audio")
        retry.wait_for()
        assert page.evaluate("opens") == 1
        page.evaluate("audioMode='suspended'")
        retry.tap()
        page.wait_for_function("opens===2 && !!document.querySelector('.audio-retry')")
        page.evaluate("audioMode='allowed'")
        retry.tap()
        button("Mute").wait_for()
        page.wait_for_function("liveAudio.state==='running'")
        assert page.evaluate("opens") == 3
        button("Mute").tap()
        button("Unmute").wait_for()
    assert not failures, failures
    print(name, "audio fallback passed", flush=True)
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for name, path in [("skyhawk", "/aircraft.html"), ("jet", "/jet.html"), ("drive", "/?city")]:
                check(browser, f"http://127.0.0.1:{args.port}", name, path)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
