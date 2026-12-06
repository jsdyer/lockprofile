"""Test a first visit, station selection, URL, boat motion and mobile layout."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    snapshots = ROOT / "browser-checks"
    snapshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        shutil.copytree(ROOT / "dist", Path(temp) / "lockprofile")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch()
                page = browser.new_page(viewport={"width": 1120, "height": 880})
                errors = []
                page.on("pageerror", lambda err: errors.append(str(err)))
                base = f"http://127.0.0.1:{server.server_port}/lockprofile/"
                page.goto(base)
                page.wait_for_selector("#station option", state="attached")
                assert page.locator("#selected").inner_text() == "Peterborough Lift Lock"
                page.locator("#rise").focus()
                page.keyboard.press("End")
                assert page.locator("#motion-value").inner_text() == "19.8 m above lower water"
                assert page.inner_text("#phase")=="Passage complete"
                page.click("#reverse")
                assert "direction=down" in page.url
                page.reload()
                page.wait_for_function("document.querySelector('#direction').textContent.includes('Downhill')")
                page.click("#advance")
                page.click("#advance")
                assert "whole tank" in page.inner_text("#phase")
                assert "9.9 m" in page.inner_text("#motion-value")
                page.screenshot(path=str(snapshots / "desktop.png"))
                page.click("#back")
                page.click("#reset")
                assert page.locator("#rise").input_value()=="0"
                page.click("#play")
                page.wait_for_function("Number(document.querySelector('#rise').value)>1")
                page.click("#play")
                assert "Play crossing" in page.inner_text("#play")
                page.click("#reverse")
                page.locator('.presets a').nth(2).click()
                assert page.locator('#station').input_value()=='11-12'
                for _ in range(4):
                    page.click("#advance")
                assert 'next chamber' in page.inner_text('#phase')
                page.locator('.presets a').first.click()
                assert page.locator('#station').input_value()=='1'
                page.click("#advance")
                page.click("#advance")
                assert 'floor stays fixed' in page.inner_text('#explanation')
                page.set_viewport_size({"width":320,"height":840})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.set_viewport_size({"width": 375, "height": 812})
                page.locator("#station").select_option("44")
                assert page.locator("#kind").inner_text() == "Marine railway"
                assert page.locator("#rail").get_attribute("d")
                assert page.locator("#motion-value").inner_text() == "17.7 m between shores"
                assert "station=44" in page.url
                page.click("#advance")
                page.click("#advance")
                assert 'dry land' in page.inner_text('#phase')
                page.screenshot(path=str(snapshots / "mobile.png"))
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.get_by_role("button", name="Next station").click()
                assert page.locator("#selected").inner_text() == "Port Severn"
                assert page.locator("#next").is_disabled()
                page.goto(base + "stations/kirkfield-lift-lock/")
                page.get_by_role("link", name="Explore this station").click()
                page.wait_for_function("document.querySelector('#station').value === '36'")
                assert page.locator("#selected").inner_text() == "Kirkfield Lift Lock"
                assert not errors, errors
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
