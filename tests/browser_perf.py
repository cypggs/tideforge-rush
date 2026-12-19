"""Sample identical portrait touch input without screen recording."""

import json
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

SAMPLE = """async () => {
  const intervals = [], start = performance.now()
  let t = start
  while (t - start < 9100) {
    await new Promise(requestAnimationFrame)
    const n = performance.now()
    intervals.push(n-t)
    t = n
  }
  const samples = intervals.slice()
  intervals.sort((a,b) => a-b)
  const frames = intervals.length
  return {
    frames, ms:t-start, fps:frames*1000/(t-start),
    p50:intervals[frames >> 1], p95:intervals[Math.floor(frames*.95)], intervals:samples
  }
}"""


def measure(browser, src):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(Path(src).resolve().as_uri())
    page.wait_for_function("document.querySelector('#load').textContent === ''")
    page.wait_for_timeout(950)
    page.touchscreen.tap(195, 655)
    result = page.evaluate(SAMPLE)
    if errors:
        raise RuntimeError(errors)
    result["renderer"] = page.evaluate("""() => {
      const gl = document.querySelector('#game').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    }""")
    page.close()
    print(src, {k:v for k,v in result.items() if k != "intervals"}, flush=True)
    return dict(source=src, **result)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            args=[
                "--disable-dev-shm-usage",
                "--use-gl=angle",
                "--use-angle=gl",
                "--ignore-gpu-blocklist",
            ]
        )
        runs = [measure(browser, path) for path in sys.argv[1:] or ["docs/index.html"]]
        browser.close()
        Path("perflog.json").write_text(json.dumps(runs, indent=2))
