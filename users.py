import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time

ITERATIONS = 200_000
DATA_KEYS = ("settings", "stats", "save", "saves")


def hash_password(password, salt_hex):
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), ITERATIONS).hex()


class UserStore:
    def __init__(self, path):
        self.path = path
        self.lock = threading.Lock()
        self.sessions = {}
        self.users = {}
        if os.path.isfile(path):
            with open(path, encoding="utf-8") as f:
                self.users = json.load(f).get("users", {})
        self.dummy_salt = secrets.token_hex(16)

    def save(self):
        os.makedirs(os.path.dirname(self.path), exist_ok=True)
        tmp = self.path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump({"users": self.users}, f, indent=1)
        os.replace(tmp, self.path)

    def signup(self, name, username, password):
        name = (name or "").strip()[:40]
        username = (username or "").strip().lower()
        password = password or ""
        if not name:
            return None, "Please enter a name."
        if not re.fullmatch(r"[a-z0-9_]{3,20}", username):
            return None, "Username must be 3 to 20 letters, numbers or _."
        if len(password) < 6:
            return None, "Password must be at least 6 characters."
        with self.lock:
            if username in self.users:
                return None, "That username is already taken."
            salt = secrets.token_hex(16)
            self.users[username] = {
                "name": name,
                "salt": salt,
                "hash": hash_password(password, salt),
                "created": time.strftime("%Y-%m-%d %H:%M:%S"),
                "data": {},
            }
            self.save()
        return self.new_session(username), None

    def login(self, username, password):
        username = (username or "").strip().lower()
        u = self.users.get(username)
        if not u:
            hash_password(password or "", self.dummy_salt)
            return None, "Wrong username or password."
        if not hmac.compare_digest(u["hash"], hash_password(password or "", u["salt"])):
            return None, "Wrong username or password."
        return self.new_session(username), None

    def new_session(self, username):
        token = secrets.token_urlsafe(32)
        self.sessions[token] = username
        return token

    def logout(self, token):
        self.sessions.pop(token, None)

    def user_for(self, token):
        username = self.sessions.get(token or "")
        return username if username in self.users else None

    def public(self, username):
        u = self.users[username]
        return {"username": username, "name": u["name"], "data": u.get("data", {})}

    def update_data(self, username, patch):
        with self.lock:
            d = self.users[username].setdefault("data", {})
            for k in DATA_KEYS:
                if isinstance(patch.get(k), dict):
                    d[k] = patch[k]
            self.save()
