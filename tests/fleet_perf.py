"""Sample a full route with real taps, no clock override, no screenshots."""

import json
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

# Taps aim the game through its normal pointer capture handler.
MOVES = [
    (1.5, 71),
    (3.35, 195),
    (6.2, 317),
    (9.8, 195),
    (10.6, 70),
    (12.1, 195),
    (15.7, 314),
    (18.1, 195),
]


def play(browser, source):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(Path(source).resolve().as_uri())
    page.wait_for_function("document.querySelector('#load').textContent === ''")
    page.wait_for_timeout(950)
    page.touchscreen.tap(195, 655)
    page.evaluate("""() => {
      const samples = window.samples = []
      const gl = document.querySelector('#game').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      window.rendererName = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      let t = window.startTime = performance.now()
      function frame(){
        const now = performance.now()
        samples.push(now - t)
        t = now
        if (!document.querySelector('#panel.show')) requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    }""")
    moves = []
    for t, x in MOVES:
        page.wait_for_function(
            "ms => performance.now()-startTime >= ms || !!document.querySelector('#panel.show')",
            arg=t * 1000,
        )
        if page.locator("#panel").is_visible():
            break
        moves.append((page.evaluate("performance.now()-startTime"), x))
        page.touchscreen.tap(x, 655)
    page.wait_for_selector("#panel.show")
    page.wait_for_timeout(150)
    data = page.evaluate("""() => ({renderer:rendererName, intervals:samples,
                         result:document.querySelector('#panel').innerText})""")
    assert not errors, errors
    page.close()
    values = data["intervals"]
    data.update(
        source=source,
        moves=moves,
        fps=1000 * len(values) / sum(values),
        p95=sorted(values)[int(0.95 * len(values))],
    )
    print(data["fps"], data["p95"], data["result"], flush=True)
    return data


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(
            args=[
                "--disable-dev-shm-usage",
                "--use-gl=angle",
                "--use-angle=gl",
                "--ignore-gpu-blocklist",
            ]
        )
        runs = [play(browser, path) for path in sys.argv[1:] or ["docs/index.html"]]
        browser.close()
        Path("full-route.json").write_text(
            json.dumps(runs, ensure_ascii=False, indent=2)
        )
