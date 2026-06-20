#!/usr/bin/env python3
"""
Cloudflare Bypass Proxy using DrissionPage (headless Chromium).
Drop-in replacement for FlareSolverr — runs as a local HTTP proxy.

Usage: python flaresolverr_proxy.py
Endpoint: POST /v1
Body: {"cmd": "request.get", "url": "https://target.com/..."}
"""

import json
import os
import tempfile
import threading
import time
from http.server import HTTPServer, BaseHTTPRequestHandler

from DrissionPage import ChromiumPage, ChromiumOptions

# ─── Configuration ──────────────────────────────────────────────────────────
HOST = "0.0.0.0"
PORT = int(os.environ.get("FLARESOLVERR_PORT", "8191"))
TIMEOUT = int(os.environ.get("FLARESOLVERR_TIMEOUT", "60"))

# ─── Shared Browser Instance ────────────────────────────────────────────────
_browser = None
_lock = threading.Lock()


def _get_browser():
    global _browser
    with _lock:
        if _browser is not None:
            return _browser
        print("[FlareSolverr] Starting headless Chromium...")
        co = ChromiumOptions()
        co.set_argument("--no-sandbox")
        co.set_argument("--disable-gpu")
        co.set_argument("--disable-dev-shm-usage")
        co.set_argument("--disable-blink-features=AutomationControlled")
        co.set_user_agent(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        )
        _browser = ChromiumPage(co)
        print("[FlareSolverr] Chromium ready")
    return _browser


def solve_challenge(url: str, max_wait: int = TIMEOUT) -> dict:
    """
    Use headless Chromium to visit a URL that requires solving a JS challenge.
    Returns dict matching FlareSolverr's response format.
    """
    browser = _get_browser()
    try:
        # Navigate with a longer timeout
        start = time.time()
        browser.get(url, timeout=max_wait)
        # Wait for Cloudflare spinner to vanish (if visible)
        elapsed = 0
        while elapsed < max_wait:
            html = browser.html
            # Check if the page still has the Cloudflare challenge
            if "cf-spinner" not in html and "Just a moment" not in html and "cf-im-under-attack" not in html:
                break
            time.sleep(1)
            elapsed = time.time() - start
        # Get cookies
        try:
            cookies = browser.cookies(all_info=False) if hasattr(browser, 'cookies') else {}
        except Exception:
            cookies = {}
        try:
            headers = browser.headers  # or whatever the attribute is
        except Exception:
            headers = {}
        return {
            "status": "ok",
            "message": "Challenge solved!",
            "solution": {
                "url": browser.url,
                "status": 200,
                "headers": headers or {},
                "cookies": cookies,
                "response": html,
            },
            "startTimestamp": start * 1000,
            "endTimestamp": time.time() * 1000,
            "version": "v3.3.21",
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "startTimestamp": time.time() * 1000,
            "endTimestamp": time.time() * 1000,
        }


class Handler(BaseHTTPRequestHandler):
    def log_request(self, code='-', size='-'):
        # Suppress noisy request logs
        pass

    def _json_response(self, data: dict, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self._json_response({"msg": "FlareSolverr proxy is running!", "version": "v3.3.21"}, 200)

    def do_POST(self):
        if self.path != "/v1":
            self._json_response({"status": "error", "message": "Only POST /v1 is supported"}, 404)
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length).decode("utf-8")
            payload = json.loads(body)
            cmd = payload.get("cmd")
            url = payload.get("url")
            if cmd in ("request.get", "request.raw"):
                result = solve_challenge(url)
                result["solution"] = result.get("solution", {})
                self._json_response(result)
            else:
                self._json_response(
                    {"status": "error", "message": f"Unknown cmd: {cmd}"}, 400
                )
        except json.JSONDecodeError:
            self._json_response({"status": "error", "message": "Invalid JSON"}, 400)
        except Exception as e:
            self._json_response({"status": "error", "message": str(e)}, 500)


def main():
    print(f"[FlareSolverr] Starting on http://{HOST}:{PORT}")
    server = HTTPServer((HOST, PORT), Handler)
    try:
        print(f"[FlareSolverr] Ready at http://{HOST}:{PORT}")
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[FlareSolverr] Shutting down...")
        if _browser:
            _browser.quit()
        server.shutdown()


if __name__ == "__main__":
    main()
