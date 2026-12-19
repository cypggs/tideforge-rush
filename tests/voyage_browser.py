"""Play all three ports through the touch UI. Controlled clock, never for FPS."""

from pathlib import Path
import sys
import json
from playwright.sync_api import sync_playwright

source = Path(__file__).resolve().parents[1] / "docs/index.html"
out = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if out:
    out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(
        args=[
            "--use-gl=angle",
            "--use-angle=gl",
            "--ignore-gpu-blocklist",
            "--disable-dev-shm-usage",
        ]
    )
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""
      let frame,now=0
      window.requestAnimationFrame=cb=>{frame=cb;return 1}
      window.step=(n,ms=100)=>{
        if(!now)now=100000
        for(let i=0;i<n;i++){now+=ms;frame(now)}
      }
    """)
    response = page.goto(sys.argv[2] if len(sys.argv) > 2 else source.as_uri())
    if len(sys.argv) > 2:
        assert response.body() == source.read_bytes()
    cdp = page.context.new_cdp_session(page)

    def touch(x, kind="touchMove"):
        points = [dict(x=x, y=645)] if x else []
        cdp.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=points))

    def capture(name):
        assert not errors, errors
        if out:
            page.screenshot(path=out / (name + ".png"))

    def tap(selector):
        page.locator(selector).tap(timeout=4000)
        page.evaluate("step(2)")

    def status():
        return json.loads(page.evaluate("localStorage.tideforgeVoyage"))

    page.evaluate("step(4)")
    capture("ready")
    tap("#dockBtn")
    assert page.locator("#fleet button:disabled").count() == 2
    assert page.locator("#ports button:disabled").count() == 2
    capture("locked")
    tap("#back")
    tap("#pause")
    assert page.locator("h1").inner_text() == "已暂停"
    tap("#next")
    for stage in range(3):
        if stage:
            tap("#shipyard")
            tap(f"#ports button:nth-child({stage + 1})")
            tap(f"#fleet button:nth-child({stage + 1})")
            capture("dock" + str(stage))
            tap("#sail")
            assert status()["kit"] == stage
            page.reload()
            page.evaluate("step(3)")
            assert page.evaluate("Number(localStorage.tideforgeLevel)") == stage
            assert status()["kit"] == stage
        touch(195, "touchStart")
        moves = {
            17: 72,
            36: 195,
            67: 315,
            101: 195,
            105: 72,
            120: 195,
            161: 72,
            187: 195,
            223: 72,
            247: 195,
            280: 72,
        }
        if stage == 1:
            # The bone boss warns first at 5 s, then again around 12 s.
            # Leave center for the drum on the first warning. Reoccupy
            # center before the second lock and dodge left after it.
            moves = {
                10: 72,
                26: 195,
                54: 315,
                82: 195,
                123: 72,
                139: 195,
                172: 315,
                189: 195,
                220: 72,
                252: 195,
            }
        captures = (1, 5, 22, 34, 53, 76, 92, 109, 140, 164) if not stage else (53, 109)
        previous = 0
        for tick in sorted(set(moves) | set(captures) | set(range(10, 361, 10))):
            # Preserve the same touch times. Group idle periods in 150 ms steps.
            ms = (tick - previous - 1) * 100
            if ms:
                page.evaluate(
                    "ms=>{step(Math.floor(ms/150),150);if(ms%150)step(1,ms%150)}", ms
                )
            previous = tick
            if tick in moves:
                touch(moves[tick])
            page.evaluate("step(1)")
            if tick in captures:
                capture(f"port{stage + 1}-{tick}")
            if tick % 10 == 0 and page.locator("#panel").is_visible():
                break
        touch(None, "touchEnd")
        capture("finish" + str(stage + 1))
        print(page.locator("#panel").inner_text(), flush=True)
        assert page.locator("h1").inner_text() == "突破成功"
        assert status()["ports"][stage]["mask"] & 1
    tap("#shipyard")
    capture("all")
    gold = [i + 1 for i, port in enumerate(status()["ports"]) if port["mask"] == 7]
    if gold:
        tap(f"#ports button:nth-child({gold[0]})")
        assert "金翼" in page.locator("#sail").inner_text()
        tap("#sail")
        capture("gold")
        touch(195, "touchStart")
        page.evaluate("step(8)")
        touch(None, "touchEnd")
        capture("gold-run")
        tap("#pause")
        tap("#retry")
        tap("#dockBtn")
    tap("#ports button:nth-child(1)")
    tap("#sail")
    capture("return")
    assert page.evaluate("localStorage.tideforgeLevel") == "0"
    page.set_viewport_size({"width": 320, "height": 568})
    page.evaluate("step(3)")
    tap("#dockBtn")
    capture("narrow")
    assert page.evaluate(
        "document.querySelector('#dock article').scrollWidth<=document.querySelector('#dock article').clientWidth"
    )
    tap("#back")
    assert not errors, errors
    print(status())
    browser.close()
