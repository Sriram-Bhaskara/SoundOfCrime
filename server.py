import argparse
import json
import os
import subprocess
import sys
import webbrowser
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from users import UserStore

ROOT = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(ROOT, "web")
MODELS = os.path.join(ROOT, "models")
TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".json": "application/json; charset=utf-8",
    ".ico": "image/x-icon",
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".fbx": "application/octet-stream",
}
COOKIE = "soc_session"
MAX_BODY = 256 * 1024
MAX_AUDIO = 16000 * 4 * 20
ai = None
users = None


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_json(self, obj, code=200, cookie=None):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if cookie is not None:
            if cookie:
                self.send_header("Set-Cookie", f"{COOKIE}={cookie}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000")
            else:
                self.send_header("Set-Cookie", f"{COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
        self.end_headers()
        self.wfile.write(body)

    def read_body(self, limit):
        n = int(self.headers.get("Content-Length") or 0)
        if not n or n > limit:
            return b""
        return self.rfile.read(n)

    def read_json(self):
        raw = self.read_body(MAX_BODY)
        try:
            data = json.loads(raw) if raw else {}
            return data if isinstance(data, dict) else {}
        except ValueError:
            return {}

    def token(self):
        c = SimpleCookie(self.headers.get("Cookie") or "")
        return c[COOKIE].value if COOKIE in c else None

    def current_user(self):
        return users.user_for(self.token())

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/ai":
            return self.send_json(ai.status() if ai else {"state": "off"})
        if path == "/api/benchmark":
            return self.send_json(ai.bench if ai else {"running": False, "error": "AI is off"})
        if path == "/api/me":
            u = self.current_user()
            return self.send_json({"user": users.public(u)} if u else {"user": None})
        if path == "/":
            path = "/index.html"
        fp = os.path.normpath(os.path.join(WEB, path.lstrip("/")))
        if not fp.startswith(WEB) or not os.path.isfile(fp):
            self.send_error(404)
            return
        with open(fp, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", TYPES.get(os.path.splitext(fp)[1], "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        path = self.path.split("?")[0]
        if path == "/api/stt":
            raw = self.read_body(MAX_AUDIO)
            if not ai:
                return self.send_json({"ok": False, "error": "AI is off"})
            if not raw or len(raw) % 4:
                return self.send_json({"ok": False, "error": "Bad audio"}, 400)
            return self.send_json(ai.transcribe(raw, "hi" if "lang=hi" in self.path else "en"))
        data = self.read_json()
        if path == "/api/match":
            if not ai:
                return self.send_json({"ok": False, "error": "AI is off"})
            return self.send_json(ai.match(str(data.get("suspect", "")), str(data.get("text", ""))[:300]))
        if path == "/api/device":
            if not ai:
                return self.send_json({"ok": False, "error": "AI is off"})
            ok, err = ai.switch(str(data.get("device", "")))
            return self.send_json({"ok": ok, "error": err, "status": ai.status()})
        if path == "/api/benchmark":
            return self.send_json({"ok": bool(ai and ai.start_benchmark(int(data.get("iters", 10))))})
        if path == "/api/signup":
            token, err = users.signup(str(data.get("name", "")), str(data.get("username", "")), str(data.get("password", "")))
            if err:
                return self.send_json({"ok": False, "error": err}, 400)
            return self.send_json({"ok": True, "user": users.public(users.user_for(token))}, cookie=token)
        if path == "/api/login":
            token, err = users.login(str(data.get("username", "")), str(data.get("password", "")))
            if err:
                return self.send_json({"ok": False, "error": err}, 401)
            return self.send_json({"ok": True, "user": users.public(users.user_for(token))}, cookie=token)
        if path == "/api/logout":
            users.logout(self.token())
            return self.send_json({"ok": True}, cookie="")
        if path == "/api/data":
            u = self.current_user()
            if not u:
                return self.send_json({"ok": False, "error": "Not logged in"}, 401)
            users.update_data(u, data)
            return self.send_json({"ok": True})
        self.send_error(404)


def open_browser(url):
    candidates = [
        os.path.join(os.environ.get("ProgramFiles(x86)", ""), "Microsoft", "Edge", "Application", "msedge.exe"),
        os.path.join(os.environ.get("ProgramFiles", ""), "Microsoft", "Edge", "Application", "msedge.exe"),
    ]
    edge = next((c for c in candidates if os.path.isfile(c)), None)
    if edge:
        subprocess.Popen([
            edge, f"--app={url}", f"--user-data-dir={os.path.join(ROOT, '.browser')}",
            "--autoplay-policy=no-user-gesture-required", "--start-maximized", "--no-first-run",
        ])
    else:
        webbrowser.open(url)


def main():
    global ai, users
    ap = argparse.ArgumentParser(description="Sound of the Crime game server")
    ap.add_argument("--device", default="CPU", help="OpenVINO device: CPU, GPU, NPU")
    ap.add_argument("--port", type=int, default=8770)
    ap.add_argument("--no-browser", action="store_true")
    ap.add_argument("--no-ai", action="store_true", help="Run without OpenVINO (typed and numbered questions only)")
    ap.add_argument("--demo", action="store_true", help="Open the fixed demo route: same thief and clue spots every time")
    args = ap.parse_args()
    users = UserStore(os.path.join(ROOT, "data", "users.json"))
    if not args.no_ai:
        have = os.path.isdir(os.path.join(MODELS, "whisper")) and os.path.isdir(os.path.join(MODELS, "embed"))
        if have:
            from ai import AIEngine
            print("Loading OpenVINO models on", args.device, "...")
            ai = AIEngine(MODELS, os.path.join(WEB, "case.json"), args.device)
        else:
            print("Models missing. Run: python download_models.py  (the game still works without voice)")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.daemon_threads = True
    url = f"http://127.0.0.1:{args.port}/"
    print("Sound of the Crime running at", url)
    if not args.no_browser:
        open_browser(url + ("?demo" if args.demo else ""))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
