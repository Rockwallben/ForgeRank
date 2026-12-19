"""
ForgeRank Real Multi-User Accounts, Friends & 2-Way Direct Message Engine.

All accounts, workouts, friends, and DM threads are 100% real users stored in
accounts_data.json and social_data.json. Passwords are salted & hashed with
PBKDF2-HMAC-SHA256.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import re
import secrets
import threading
import uuid
from datetime import date, datetime
from pathlib import Path
from typing import Any

from ranking import build_game_state

ACCOUNTS_LOCK = threading.Lock()
SOCIAL_LOCK = threading.Lock()

USERNAME_RE = re.compile(r"^[a-z0-9_]{3,20}$")


def make_default_user_store(username: str, display_name: str) -> dict[str, Any]:
    return {
        "settings": {
            "player_name": display_name,
            "username": username,
            "member_since": date.today().isoformat(),
            "bodyweight_lbs": 155.0,
            "age": 20,
            "unit": "lbs",
            "equipped_title": "rookie",
            "equipped_frame": "cyan_core",
            "sound_enabled": True,
            "avatar_mode": "rank",
            "avatar_data": "",
            "quote_mode": "bio",
            "selected_quote_card": "",
            "custom_bio": "",
            "showcase_stats": [
                "overall_rank",
                "streak",
                "total_logs",
                "total_volume",
                "strongest_muscle",
                "pl_total",
            ],
        },
        "history": [],
        "custom_exercises": [],
        "claimed_daily": {},
        "claimed_pass_tiers": [],
        "bonus_xp": 0,
    }


def _hash_password(password: str, salt_hex: str | None = None) -> tuple[str, str]:
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return salt.hex(), dk.hex()


def verify_password(password: str, salt_hex: str, hash_hex: str) -> bool:
    _, computed = _hash_password(password, salt_hex)
    return hmac.compare_digest(computed, hash_hex)


def load_accounts(accounts_file: Path) -> dict[str, Any]:
    with ACCOUNTS_LOCK:
        if not accounts_file.exists():
            return {"users": {}, "sessions": {}}
        try:
            raw = json.loads(accounts_file.read_text(encoding="utf-8"))
            return {
                "users": raw.get("users", {}) if isinstance(raw.get("users"), dict) else {},
                "sessions": raw.get("sessions", {}) if isinstance(raw.get("sessions"), dict) else {},
            }
        except Exception:
            return {"users": {}, "sessions": {}}


def save_accounts(accounts_file: Path, db: dict[str, Any]) -> None:
    with ACCOUNTS_LOCK:
        tmp = accounts_file.with_suffix(".tmp")
        tmp.write_text(json.dumps(db, indent=2), encoding="utf-8")
        tmp.replace(accounts_file)


def signup_user(
    accounts_file: Path,
    username: str,
    display_name: str,
    password: str,
    legacy_store: dict[str, Any] | None = None,
) -> tuple[bool, str, str | None]:
    """Create a real user account. Returns (ok, error_or_username, session_token)."""
    u = username.strip().lstrip("@").lower()
    dn = (display_name or "").strip()[:28] or u
    if not USERNAME_RE.match(u):
        return False, "Username must be 3–20 characters (letters, numbers, underscores only).", None
    if len(password or "") < 4:
        return False, "Password must be at least 4 characters.", None

    db = load_accounts(accounts_file)
    if u in db["users"]:
        return False, f"Username @{u} is already taken.", None

    salt_hex, hash_hex = _hash_password(password)
    # If this is the very first account and legacy single-player workout data exists, migrate it!
    if not db["users"] and legacy_store and isinstance(legacy_store.get("history"), list):
        user_store = make_default_user_store(u, dn)
        if isinstance(legacy_store.get("settings"), dict):
            user_store["settings"].update(legacy_store["settings"])
        user_store["settings"]["username"] = u
        user_store["settings"]["player_name"] = dn
        user_store["settings"]["member_since"] = user_store["settings"].get("member_since") or date.today().isoformat()
        user_store["history"] = legacy_store.get("history", [])
        user_store["custom_exercises"] = legacy_store.get("custom_exercises", [])
        user_store["claimed_daily"] = legacy_store.get("claimed_daily", {})
        user_store["claimed_pass_tiers"] = legacy_store.get("claimed_pass_tiers", [])
        user_store["bonus_xp"] = int(legacy_store.get("bonus_xp", 0))
    else:
        user_store = make_default_user_store(u, dn)

    token = secrets.token_hex(24)
    db["users"][u] = {
        "username": u,
        "salt": salt_hex,
        "password_hash": hash_hex,
        "created_at": datetime.now().isoformat(timespec="seconds"),
        "last_seen": datetime.now().isoformat(timespec="seconds"),
        "store": user_store,
    }
    db["sessions"][token] = u
    save_accounts(accounts_file, db)
    return True, u, token


def login_user(accounts_file: Path, username: str, password: str) -> tuple[bool, str, str | None]:
    u = username.strip().lstrip("@").lower()
    db = load_accounts(accounts_file)
    rec = db["users"].get(u)
    if not rec or not verify_password(password or "", rec["salt"], rec["password_hash"]):
        return False, "Invalid username or password.", None

    token = secrets.token_hex(24)
    db["sessions"][token] = u
    rec["last_seen"] = datetime.now().isoformat(timespec="seconds")
    save_accounts(accounts_file, db)
    return True, u, token


def logout_session(accounts_file: Path, token: str | None) -> None:
    if not token:
        return
    db = load_accounts(accounts_file)
    if token in db["sessions"]:
        del db["sessions"][token]
        save_accounts(accounts_file, db)


def get_session_username(accounts_file: Path, token: str | None) -> str | None:
    if not token:
        return None
    db = load_accounts(accounts_file)
    u = db["sessions"].get(token)
    if u and u in db["users"]:
        return u
    return None


def get_user_store(accounts_file: Path, username: str) -> dict[str, Any]:
    db = load_accounts(accounts_file)
    rec = db["users"].get(username)
    if not rec:
        return make_default_user_store(username, username)
    # Touch last_seen
    return rec["store"]


def save_user_store(accounts_file: Path, username: str, user_store: dict[str, Any]) -> None:
    db = load_accounts(accounts_file)
    if username in db["users"]:
        db["users"][username]["store"] = user_store
        db["users"][username]["last_seen"] = datetime.now().isoformat(timespec="seconds")
        save_accounts(accounts_file, db)


# ==================== REAL FRIENDS & 2-WAY DM CHAT ====================

def load_social(social_file: Path) -> dict[str, Any]:
    with SOCIAL_LOCK:
        if not social_file.exists():
            return {"friends_by_user": {}, "threads": {}}
        try:
            raw = json.loads(social_file.read_text(encoding="utf-8"))
            return {
                "friends_by_user": raw.get("friends_by_user", {}) if isinstance(raw.get("friends_by_user"), dict) else {},
                "threads": raw.get("threads", {}) if isinstance(raw.get("threads"), dict) else {},
            }
        except Exception:
            return {"friends_by_user": {}, "threads": {}}


def save_social(social_file: Path, social_db: dict[str, Any]) -> None:
    with SOCIAL_LOCK:
        tmp = social_file.with_suffix(".tmp")
        tmp.write_text(json.dumps(social_db, indent=2), encoding="utf-8")
        tmp.replace(social_file)


def thread_key(u1: str, u2: str) -> str:
    a, b = sorted([u1.lower(), u2.lower()])
    return f"{a}__{b}"


def _build_public_profile(user_rec: dict[str, Any], is_friend: bool) -> dict[str, Any]:
    gs = build_game_state(user_rec["store"])
    p = gs["player"]
    prof = gs["profile"]

    # Consider user "online" if active within last 5 minutes
    online = False
    try:
        last_dt = datetime.fromisoformat(user_rec.get("last_seen", ""))
        online = (datetime.now() - last_dt).total_seconds() < 300
    except Exception:
        pass

    return {
        "username": user_rec["username"],
        "display_name": prof["display_name"],
        "title": p["equipped_title"]["name"],
        "frame": p["equipped_frame"]["id"],
        "avatar_mode": prof["avatar_mode"],
        "avatar_data": prof["avatar_data"],
        "level": p["level"],
        "streak": p["streak"],
        "member_since": prof["member_since"],
        "quote": prof["resolved_quote"],
        "quote_source": prof["resolved_quote_source"],
        "total_logs": p["total_logs"],
        "total_volume_lbs": p["total_volume_lbs"],
        "pl_total_lbs": p["pl_total_lbs"],
        "online": online,
        "is_friend": is_friend,
        "overall_rank": p["overall_rank"],
        "muscles": [
            {"id": m["id"], "name": m["name"], "rank": m["rank"]}
            for m in gs["muscles"]
        ],
    }


def build_social_payload(
    accounts_file: Path,
    social_file: Path,
    me_username: str,
    query: str = "",
) -> dict[str, Any]:
    db = load_accounts(accounts_file)
    social_db = load_social(social_file)
    my_friends = set(social_db["friends_by_user"].get(me_username, []))
    threads = social_db.get("threads", {})
    q = query.strip().lower().lstrip("@")

    all_others: list[dict[str, Any]] = []
    chats_for_me: dict[str, list[dict[str, Any]]] = {}

    for u, rec in db["users"].items():
        if u == me_username:
            continue
        prof = _build_public_profile(rec, u in my_friends)
        all_others.append(prof)
        tkey = thread_key(me_username, u)
        if tkey in threads:
            chats_for_me[u] = [
                {**msg, "is_me": msg.get("sender") == me_username}
                for msg in threads[tkey]
            ]

    all_others.sort(key=lambda x: (not x["is_friend"], -x["level"], x["username"]))

    if q:
        filtered = [
            p for p in all_others
            if q in p["username"].lower() or q in p["display_name"].lower() or q in p["title"].lower()
        ]
    else:
        filtered = all_others

    friends_list = [p for p in all_others if p["is_friend"]]

    return {
        "players": filtered,
        "friends": friends_list,
        "friend_usernames": list(my_friends),
        "chats": chats_for_me,
        "total_registered_users": len(db["users"]),
    }


def toggle_friend(
    accounts_file: Path,
    social_file: Path,
    me_username: str,
    target_username: str,
    action: str = "toggle",
) -> tuple[bool, bool]:
    u = target_username.strip().lstrip("@").lower()
    if not u or u == me_username:
        return False, False
    db = load_accounts(accounts_file)
    if u not in db["users"]:
        return False, False

    social_db = load_social(social_file)
    friends = list(social_db["friends_by_user"].get(me_username, []))
    currently = u in friends
    if action == "add" or (action == "toggle" and not currently):
        if u not in friends:
            friends.append(u)
        social_db["friends_by_user"][me_username] = friends
        save_social(social_file, social_db)
        return True, True
    else:
        friends = [f for f in friends if f != u]
        social_db["friends_by_user"][me_username] = friends
        save_social(social_file, social_db)
        return True, False


def send_direct_message(
    accounts_file: Path,
    social_file: Path,
    me_username: str,
    target_username: str,
    text: str,
) -> tuple[bool, list[dict[str, Any]]]:
    u = target_username.strip().lstrip("@").lower()
    cleaned = (text or "").strip()[:300]
    if not u or u == me_username or not cleaned:
        return False, []

    db = load_accounts(accounts_file)
    if u not in db["users"]:
        return False, []

    social_db = load_social(social_file)
    tkey = thread_key(me_username, u)
    thread = social_db["threads"].setdefault(tkey, [])
    thread.append(
        {
            "id": uuid.uuid4().hex[:10],
            "sender": me_username,
            "text": cleaned,
            "timestamp": datetime.now().isoformat(timespec="seconds"),
        }
    )
    social_db["threads"][tkey] = thread[-100:]
    save_social(social_file, social_db)

    return True, [{**m, "is_me": m["sender"] == me_username} for m in social_db["threads"][tkey]]
