"""
ForgeRank — Multi-User Ore-Ranked Workout Game Server
Run with: python app.py

Pure Python 3 standard library web server with real multi-user accounts,
PBKDF2 password hashing, HttpOnly session cookies, friends, and 2-way DMs.
Binds 0.0.0.0 so friends on your Wi-Fi (or via tunnel/hosting) can sign up and play!
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import socket
import threading
import uuid
import webbrowser
from datetime import date, datetime
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from admin_engine import (
    check_user_moderation,
    clear_effect,
    execute_admin_command,
    get_active_runtime_modifiers,
    get_admin_overview,
    get_user_live_effects,
    inspect_player_snapshot,
    is_admin_user,
    panic_stop_all,
)
from exercises_data import CATEGORIES_BY_ID, MUSCLES_BY_ID
from progression import BATTLE_PASS_TIERS, SHOP_BUNDLES
from ranking import build_game_state, evaluate_set, get_all_exercises
from social import (
    build_social_payload,
    get_session_username,
    get_user_store,
    load_accounts,
    login_user,
    logout_session,
    make_default_user_store,
    save_user_store,
    send_direct_message,
    signup_user,
    toggle_friend,
)
from storage import storage_backend_name, storage_status

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
LEGACY_DATA_FILE = BASE_DIR / "workout_data.json"
ACCOUNTS_FILE = BASE_DIR / "accounts_data.json"
SOCIAL_FILE = BASE_DIR / "social_data.json"
ADMIN_FILE = BASE_DIR / "admin_data.json"

SESSION_COOKIE = "forgerank_session"

ALLOWED_SHOWCASE_STATS = {
    "overall_rank",
    "streak",
    "total_logs",
    "total_volume",
    "pl_total",
    "muscles_ranked",
    "strongest_muscle",
    "strongest_lift",
    "achievements",
    "body_info",
}

CUSTOM_PRESETS: dict[str, dict[str, Any]] = {
    "isolation": {"min_e1rm": 7.0, "max_e1rm": 105.0, "scoring_mode": "e1rm", "bw_factor": 0.0, "allow_zero_weight": False, "default_weight": 15},
    "compound": {"min_e1rm": 14.0, "max_e1rm": 210.0, "scoring_mode": "e1rm", "bw_factor": 0.0, "allow_zero_weight": False, "default_weight": 25},
    "barbell": {"min_e1rm": 75.0, "max_e1rm": 460.0, "scoring_mode": "e1rm", "bw_factor": 0.0, "allow_zero_weight": False, "default_weight": 135},
    "bodyweight": {"min_e1rm": 6.0, "max_e1rm": 165.0, "scoring_mode": "natural_reps", "bw_factor": 0.60, "allow_zero_weight": True, "default_weight": 0},
}


def get_lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"


def extract_youtube_id(url: str) -> str:
    raw = (url or "").strip()
    if not raw:
        return ""
    try:
        parsed = urlparse(raw)
        if "youtu.be" in parsed.netloc:
            return parsed.path.strip("/").split("/")[0][:16]
        qs = parse_qs(parsed.query)
        if "v" in qs and qs["v"]:
            return qs["v"][0][:16]
        if "/embed/" in parsed.path:
            return parsed.path.split("/embed/", 1)[1].split("/")[0][:16]
        if "/shorts/" in parsed.path:
            return parsed.path.split("/shorts/", 1)[1].split("/")[0][:16]
    except Exception:
        pass
    return ""


def load_legacy_store() -> dict[str, Any] | None:
    if not LEGACY_DATA_FILE.exists():
        return None
    try:
        raw = json.loads(LEGACY_DATA_FILE.read_text(encoding="utf-8"))
        return raw if isinstance(raw, dict) else None
    except Exception:
        return None


class WorkoutRequestHandler(BaseHTTPRequestHandler):
    server_version = "ForgeRank/2.0"

    def log_message(self, format: str, *args: Any) -> None:
        pass

    def _get_session_token(self) -> str | None:
        cookie_hdr = self.headers.get("Cookie", "")
        if not cookie_hdr:
            return None
        jar = SimpleCookie()
        try:
            jar.load(cookie_hdr)
        except Exception:
            return None
        morsel = jar.get(SESSION_COOKIE)
        return morsel.value if morsel else None

    def _current_user(self) -> str | None:
        return get_session_username(ACCOUNTS_FILE, self._get_session_token())

    def _send_json(
        self,
        payload: Any,
        status: int = HTTPStatus.OK,
        set_cookie: str | None = None,
    ) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if set_cookie is not None:
            self.send_header("Set-Cookie", set_cookie)
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("JSON body must be an object")
        return data

    def _serve_static(self, rel_path: str) -> None:
        clean = rel_path.lstrip("/") or "index.html"
        target = (STATIC_DIR / clean).resolve()
        if not str(target).startswith(str(STATIC_DIR.resolve())) or not target.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return
        mime, _ = mimetypes.guess_type(str(target))
        if target.suffix == ".js":
            mime = "application/javascript; charset=utf-8"
        elif target.suffix == ".css":
            mime = "text/css; charset=utf-8"
        elif target.suffix == ".html":
            mime = "text/html; charset=utf-8"
        elif target.suffix == ".svg":
            mime = "image/svg+xml"
        elif target.suffix == ".mp3":
            mime = "audio/mpeg"
        elif target.suffix == ".mp4":
            mime = "audio/mp4"
        else:
            mime = mime or "application/octet-stream"

        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _lan_share_url(self) -> str:
        port = self.server.server_address[1]
        return f"http://{get_lan_ip()}:{port}"

    def _require_user(self) -> str | None:
        u = self._current_user()
        if not u:
            self._send_json({"error": "Not signed in", "auth_required": True}, HTTPStatus.UNAUTHORIZED)
            return None
        return u

    def _require_admin(self) -> str | None:
        u = self._require_user()
        if not u:
            return None
        if not is_admin_user(u):
            self._send_json({"error": "Forbidden: Admin Command Deck is restricted to authorized accounts."}, HTTPStatus.FORBIDDEN)
            return None
        return u

    def _build_state(self, store: dict[str, Any]) -> dict[str, Any]:
        return build_game_state(store, get_active_runtime_modifiers(ADMIN_FILE))

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            st = storage_status()
            self._send_json({"ok": True, "storage": st["backend"], **st})
            return

        if path == "/api/auth/me":
            u = self._current_user()
            if not u:
                self._send_json({"authenticated": False, "lan_url": self._lan_share_url()})
                return
            mod = check_user_moderation(ADMIN_FILE, u)
            if mod["banned"]:
                self._send_json(
                    {"authenticated": False, "banned": True, "ban_reason": mod["ban_reason"], "ban_expires_at": mod["ban_expires_at"]},
                    HTTPStatus.FORBIDDEN,
                )
                return
            store = get_user_store(ACCOUNTS_FILE, u)
            self._send_json(
                {
                    "authenticated": True,
                    "username": u,
                    "lan_url": self._lan_share_url(),
                    "state": self._build_state(store),
                    "social": build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, u),
                    "live_effects": get_user_live_effects(ADMIN_FILE, ACCOUNTS_FILE, u),
                }
            )
            return

        if path == "/api/state":
            u = self._require_user()
            if not u:
                return
            store = get_user_store(ACCOUNTS_FILE, u)
            self._send_json(self._build_state(store))
            return

        if path == "/api/effects/poll":
            u = self._require_user()
            if not u:
                return
            self._send_json(get_user_live_effects(ADMIN_FILE, ACCOUNTS_FILE, u))
            return

        if path == "/api/admin/overview":
            u = self._require_admin()
            if not u:
                return
            self._send_json(get_admin_overview(ADMIN_FILE, ACCOUNTS_FILE, SOCIAL_FILE))
            return

        if path.startswith("/api/admin/inspect/"):
            u = self._require_admin()
            if not u:
                return
            target_u = path.split("/api/admin/inspect/", 1)[1].strip()
            snap = inspect_player_snapshot(ADMIN_FILE, ACCOUNTS_FILE, target_u)
            if not snap:
                self._send_json({"error": "Player not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(snap)
            return

        if path == "/api/social":
            u = self._require_user()
            if not u:
                return
            qs = parse_qs(parsed.query)
            q = qs.get("q", [""])[0]
            payload = build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, u, q)
            payload["lan_url"] = self._lan_share_url()
            self._send_json(payload)
            return

        self._serve_static(path)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            body = self._read_json_body()
        except Exception as exc:
            self._send_json({"error": f"Invalid JSON: {exc}"}, HTTPStatus.BAD_REQUEST)
            return

        # ==================== AUTH ROUTES ====================
        if path == "/api/auth/signup":
            ok, msg, token = signup_user(
                ACCOUNTS_FILE,
                username=str(body.get("username", "")),
                display_name=str(body.get("display_name", "")),
                password=str(body.get("password", "")),
                legacy_store=load_legacy_store(),
            )
            if not ok or not token:
                self._send_json({"error": msg}, HTTPStatus.BAD_REQUEST)
                return
            cookie = f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000"
            store = get_user_store(ACCOUNTS_FILE, msg)
            self._send_json(
                {
                    "authenticated": True,
                    "username": msg,
                    "token": token,
                    "lan_url": self._lan_share_url(),
                    "state": build_game_state(store),
                    "social": build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, msg),
                },
                set_cookie=cookie,
            )
            return

        if path == "/api/auth/login":
            ok, msg, token = login_user(
                ACCOUNTS_FILE,
                username=str(body.get("username", "")),
                password=str(body.get("password", "")),
            )
            if not ok or not token:
                self._send_json({"error": msg}, HTTPStatus.UNAUTHORIZED)
                return
            cookie = f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000"
            store = get_user_store(ACCOUNTS_FILE, msg)
            self._send_json(
                {
                    "authenticated": True,
                    "username": msg,
                    "token": token,
                    "lan_url": self._lan_share_url(),
                    "state": build_game_state(store),
                    "social": build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, msg),
                },
                set_cookie=cookie,
            )
            return

        if path == "/api/auth/switch":
            token = str(body.get("token", "")).strip()
            target_u = get_session_username(ACCOUNTS_FILE, token)
            if not target_u:
                self._send_json({"error": "Saved session expired. Please sign in again."}, HTTPStatus.UNAUTHORIZED)
                return
            cookie = f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000"
            store = get_user_store(ACCOUNTS_FILE, target_u)
            self._send_json(
                {
                    "authenticated": True,
                    "username": target_u,
                    "token": token,
                    "lan_url": self._lan_share_url(),
                    "state": build_game_state(store),
                    "social": build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, target_u),
                },
                set_cookie=cookie,
            )
            return

        if path == "/api/auth/logout":
            logout_session(ACCOUNTS_FILE, self._get_session_token())
            clear_cookie = f"{SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"
            self._send_json({"authenticated": False}, set_cookie=clear_cookie)
            return

        # ==================== AUTHENTICATED ROUTES ====================
        u = self._require_user()
        if not u:
            return

        if path == "/api/preview":
            store = get_user_store(ACCOUNTS_FILE, u)
            _, ex_by_id = get_all_exercises(store)
            ex_id = body.get("exercise_id")
            if ex_id not in ex_by_id:
                self._send_json({"error": "Unknown exercise_id"}, HTTPStatus.BAD_REQUEST)
                return
            bw = float(store["settings"].get("bodyweight_lbs", 155.0))
            age = int(store["settings"].get("age", 20))
            try:
                weight = float(body.get("weight_lbs", 0))
                reps = int(body.get("reps", 1))
                sets = int(body.get("sets", 3))
            except (TypeError, ValueError):
                self._send_json({"error": "Invalid weight/reps/sets"}, HTTPStatus.BAD_REQUEST)
                return
            variant = body.get("variant")
            result = evaluate_set(ex_id, weight, reps, sets, bw, variant, age, ex_by_id)
            self._send_json(result)
            return

        if path == "/api/log":
            mods = get_active_runtime_modifiers(ADMIN_FILE)
            if mods["maintenance_lock"].get("enabled") and not is_admin_user(u):
                self._send_json({"error": mods["maintenance_lock"].get("message", "Maintenance in progress.")}, HTTPStatus.SERVICE_UNAVAILABLE)
                return
            store = get_user_store(ACCOUNTS_FILE, u)
            _, ex_by_id = get_all_exercises(store, mods.get("global_exercises"))
            ex_id = body.get("exercise_id")
            if ex_id not in ex_by_id:
                self._send_json({"error": "Unknown exercise_id"}, HTTPStatus.BAD_REQUEST)
                return
            try:
                weight = max(0.0, float(body.get("weight_lbs", 0)))
                reps = max(1, min(600, int(body.get("reps", 1))))
                sets = max(1, min(30, int(body.get("sets", 3))))
            except (TypeError, ValueError):
                self._send_json({"error": "Invalid numeric inputs"}, HTTPStatus.BAD_REQUEST)
                return

            exercise = ex_by_id[ex_id]
            if weight <= 0 and not exercise.get("allow_zero_weight", False):
                self._send_json(
                    {"error": "Enter a weight greater than 0 lbs for this exercise."},
                    HTTPStatus.BAD_REQUEST,
                )
                return

            variant = body.get("variant") or exercise.get("default_variant")

            prev_state = build_game_state(store)
            prev_level = prev_state["player"]["level"]
            prev_ex = next(e for e in prev_state["exercises"] if e["id"] == ex_id)
            prev_muscle = next(m for m in prev_state["muscles"] if m["id"] == exercise["muscle"])
            prev_ex_score = prev_ex["best"]["score"] if prev_ex["best"] else 0.0
            prev_ex_tier = prev_ex["rank"]["tier_index"]
            prev_muscle_tier = prev_muscle["rank"]["tier_index"]
            prev_muscle_ore = prev_muscle["rank"]["ore_index"]

            entry = {
                "id": uuid.uuid4().hex[:12],
                "timestamp": datetime.now().isoformat(timespec="seconds"),
                "exercise_id": ex_id,
                "weight_lbs": round(weight, 2),
                "reps": reps,
                "sets": sets,
                "variant": variant,
                "is_pr_entry": bool(body.get("is_pr_entry", False)),
            }
            store["history"].append(entry)
            save_user_store(ACCOUNTS_FILE, u, store)

            bw = float(store["settings"].get("bodyweight_lbs", 155.0))
            age = int(store["settings"].get("age", 20))
            evaluation = evaluate_set(ex_id, weight, reps, sets, bw, variant, age, ex_by_id)
            new_state = build_game_state(store)
            new_muscle = next(m for m in new_state["muscles"] if m["id"] == exercise["muscle"])
            new_level = new_state["player"]["level"]

            self._send_json(
                {
                    "entry": entry,
                    "evaluation": evaluation,
                    "celebration": {
                        "is_pr": evaluation["score"] > prev_ex_score,
                        "exercise_ranked_up": evaluation["rank"]["tier_index"] > prev_ex_tier,
                        "muscle_ranked_up": new_muscle["rank"]["tier_index"] > prev_muscle_tier,
                        "muscle_ore_up": new_muscle["rank"]["ore_index"] > prev_muscle_ore,
                        "leveled_up": new_level > prev_level,
                        "new_level": new_level,
                        "muscle_name": new_muscle["name"],
                        "muscle_rank_label": new_muscle["rank"]["label"],
                        "muscle_ore_id": new_muscle["rank"]["ore_id"],
                    },
                    "state": new_state,
                }
            )
            return

        if path == "/api/quests/claim":
            quest_id = str(body.get("quest_id", "")).strip()
            store = get_user_store(ACCOUNTS_FILE, u)
            prev_state = build_game_state(store)
            daily = prev_state["daily_quests"]
            target_q = next((q for q in daily["quests"] if q["id"] == quest_id), None)
            if not target_q or not target_q["can_claim"]:
                self._send_json({"error": "Quest is not ready to claim."}, HTTPStatus.BAD_REQUEST)
                return

            day_key = daily["date"]
            claimed = list(store.get("claimed_daily", {}).get(day_key, []))
            if quest_id not in claimed:
                claimed.append(quest_id)
            store.setdefault("claimed_daily", {})[day_key] = claimed
            store["bonus_xp"] = int(store.get("bonus_xp", 0)) + int(target_q["xp"])
            save_user_store(ACCOUNTS_FILE, u, store)

            new_state = build_game_state(store)
            self._send_json(
                {
                    "claimed_quest": target_q,
                    "leveled_up": new_state["player"]["level"] > prev_state["player"]["level"],
                    "new_level": new_state["player"]["level"],
                    "state": new_state,
                }
            )
            return

        if path == "/api/battlepass/claim":
            try:
                tier_num = int(body.get("tier", 0))
            except (TypeError, ValueError):
                self._send_json({"error": "Invalid tier"}, HTTPStatus.BAD_REQUEST)
                return

            store = get_user_store(ACCOUNTS_FILE, u)
            prev_state = build_game_state(store)
            tier_obj = next((t for t in prev_state["battle_pass"]["tiers"] if t["tier"] == tier_num), None)
            if not tier_obj or not tier_obj["can_claim"]:
                self._send_json({"error": "Battle Pass tier is locked or already claimed."}, HTTPStatus.BAD_REQUEST)
                return

            claimed_tiers = list(store.get("claimed_pass_tiers", []))
            if tier_num not in claimed_tiers:
                claimed_tiers.append(tier_num)
            store["claimed_pass_tiers"] = claimed_tiers

            raw_tier = next((t for t in BATTLE_PASS_TIERS if t["tier"] == tier_num), None)
            if raw_tier and raw_tier["reward_type"] == "xp_bonus":
                store["bonus_xp"] = int(store.get("bonus_xp", 0)) + int(raw_tier.get("xp_amount", 100))

            save_user_store(ACCOUNTS_FILE, u, store)
            new_state = build_game_state(store)
            self._send_json(
                {
                    "claimed_tier": tier_obj,
                    "leveled_up": new_state["player"]["level"] > prev_state["player"]["level"],
                    "new_level": new_state["player"]["level"],
                    "state": new_state,
                }
            )
            return

        if path == "/api/inventory/equip":
            store = get_user_store(ACCOUNTS_FILE, u)
            state = build_game_state(store)
            inv = state["inventory"]
            if "title_id" in body:
                tid = str(body["title_id"])
                if any(t["id"] == tid and t["unlocked"] for t in inv["titles"]):
                    store["settings"]["equipped_title"] = tid
            if "frame_id" in body:
                fid = str(body["frame_id"])
                if any(f["id"] == fid and f["unlocked"] for f in inv["frames"]):
                    store["settings"]["equipped_frame"] = fid
            if "sound_id" in body:
                sid = str(body["sound_id"])
                if any(s["id"] == sid and s["unlocked"] for s in inv["sounds"]):
                    store["settings"]["equipped_sound"] = sid
            save_user_store(ACCOUNTS_FILE, u, store)
            self._send_json(build_game_state(store))
            return

        if path == "/api/shop/buy":
            bundle_id = str(body.get("bundle_id", "")).strip()
            bundle = next((b for b in SHOP_BUNDLES if b["id"] == bundle_id), None)
            if not bundle:
                self._send_json({"error": "Unknown bundle."}, HTTPStatus.BAD_REQUEST)
                return

            store = get_user_store(ACCOUNTS_FILE, u)
            owned = list(store.get("owned_bundles", []))
            if bundle_id in owned:
                self._send_json({"error": "You already own this bundle!"}, HTTPStatus.BAD_REQUEST)
                return

            cur_state = build_game_state(store)
            avail = int(cur_state["player"]["streak"])
            cost = int(bundle["streak_cost"])
            if avail < cost:
                self._send_json(
                    {"error": f"You need {cost} streak days (you currently have {avail})."},
                    HTTPStatus.BAD_REQUEST,
                )
                return

            store["streak_spent"] = int(store.get("streak_spent", 0)) + cost
            owned.append(bundle_id)
            store["owned_bundles"] = owned
            if bundle_id == "david_goggins_bundle":
                store["settings"]["equipped_sound"] = "goggins_son"
            save_user_store(ACCOUNTS_FILE, u, store)
            new_state = build_game_state(store)
            self._send_json({"bundle": bundle, "state": new_state})
            return

        if path == "/api/shop/gift":
            bundle_id = str(body.get("bundle_id", "")).strip()
            recipient = str(body.get("recipient", "")).strip().lstrip("@").lower()
            bundle = next((b for b in SHOP_BUNDLES if b["id"] == bundle_id), None)
            if not bundle:
                self._send_json({"error": "Unknown bundle."}, HTTPStatus.BAD_REQUEST)
                return
            if not recipient or recipient == u:
                self._send_json({"error": "Pick a friend's @username to gift this bundle to."}, HTTPStatus.BAD_REQUEST)
                return

            accounts_db = load_accounts(ACCOUNTS_FILE)
            if recipient not in accounts_db["users"]:
                self._send_json({"error": f"Player @{recipient} was not found."}, HTTPStatus.NOT_FOUND)
                return

            sender_store = get_user_store(ACCOUNTS_FILE, u)
            sender_state = build_game_state(sender_store)
            avail = int(sender_state["player"]["streak"])
            cost = int(bundle["streak_cost"])
            if avail < cost:
                self._send_json(
                    {"error": f"You need {cost} streak days to gift this bundle (you have {avail})."},
                    HTTPStatus.BAD_REQUEST,
                )
                return

            recip_store = get_user_store(ACCOUNTS_FILE, recipient)
            recip_owned = list(recip_store.get("owned_bundles", []))
            if bundle_id in recip_owned:
                self._send_json({"error": f"@{recipient} already owns {bundle['name']}!"}, HTTPStatus.BAD_REQUEST)
                return

            # Deduct 14 streak days from sender & deliver bundle to recipient
            sender_store["streak_spent"] = int(sender_store.get("streak_spent", 0)) + cost
            save_user_store(ACCOUNTS_FILE, u, sender_store)

            recip_owned.append(bundle_id)
            recip_store["owned_bundles"] = recip_owned
            save_user_store(ACCOUNTS_FILE, recipient, recip_store)

            # Send automatic DM gift notification
            send_direct_message(
                ACCOUNTS_FILE,
                SOCIAL_FILE,
                u,
                recipient,
                f"🎁 Gifted you the Exclusive {bundle['name']}! Equip your new Titles, Quote & 'They Don't Know Me Son!' sound in Pass & Gear → Inventory!",
            )

            new_state = build_game_state(sender_store)
            social_out = build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, u)
            social_out["lan_url"] = self._lan_share_url()
            self._send_json({"bundle": bundle, "recipient": recipient, "state": new_state, "social": social_out})
            return

        if path == "/api/exercises/custom":
            name = str(body.get("name", "")).strip()[:60]
            category = str(body.get("category", "special")).strip()
            muscle = str(body.get("muscle", "chest")).strip()
            preset_key = str(body.get("preset", "compound")).strip()
            prescription = str(body.get("prescription", "3 Sets x 8–12 Reps | 60s Rest")).strip()[:64]
            description = str(body.get("description", "Custom user exercise.")).strip()[:400]
            video_url = str(body.get("video_url", "")).strip()[:200]

            if not name:
                self._send_json({"error": "Exercise name is required."}, HTTPStatus.BAD_REQUEST)
                return
            if category not in CATEGORIES_BY_ID:
                category = "special"
            if muscle not in MUSCLES_BY_ID:
                muscle = "chest"

            preset = CUSTOM_PRESETS.get(preset_key, CUSTOM_PRESETS["compound"])
            vid_id = extract_youtube_id(video_url)
            new_ex = {
                "id": f"custom_{uuid.uuid4().hex[:8]}",
                "custom": True,
                "category": category,
                "muscle": muscle,
                "name": name,
                "prescription": prescription or "3 Sets x 8–12 Reps",
                "default_sets": 3,
                "default_reps": 10 if preset_key != "barbell" else 5,
                "default_weight": preset["default_weight"],
                "suggested_weights": [0, 10, 20, 35, 50] if preset["allow_zero_weight"] else [10, 20, 35, 50, 75, 100],
                "description": description or "Custom exercise added to your workout plan.",
                "video_url": video_url,
                "video_id": vid_id,
                "scoring_mode": preset["scoring_mode"],
                "min_e1rm": preset["min_e1rm"],
                "max_e1rm": preset["max_e1rm"],
                "bw_factor": preset["bw_factor"],
                "allow_zero_weight": preset["allow_zero_weight"],
                "weight_label": "Added Weight (0 for bodyweight)" if preset["allow_zero_weight"] else "Weight (lbs)",
                "per_side": False,
            }
            store = get_user_store(ACCOUNTS_FILE, u)
            store.setdefault("custom_exercises", []).append(new_ex)
            save_user_store(ACCOUNTS_FILE, u, store)
            self._send_json({"exercise": new_ex, "state": build_game_state(store)})
            return

        if path == "/api/profile":
            store = get_user_store(ACCOUNTS_FILE, u)
            s = store["settings"]

            if isinstance(body.get("display_name"), str):
                dn = body["display_name"].strip()[:28]
                if dn:
                    s["player_name"] = dn

            if body.get("avatar_mode") in ("rank", "upload"):
                s["avatar_mode"] = body["avatar_mode"]
            if isinstance(body.get("avatar_data"), str):
                av = body["avatar_data"].strip()
                if av == "":
                    s["avatar_data"] = ""
                    s["avatar_mode"] = "rank"
                elif av.startswith("data:image/") and len(av) <= 450_000:
                    s["avatar_data"] = av
                    s["avatar_mode"] = "upload"
                else:
                    self._send_json(
                        {"error": "Profile image must be a valid image under 450 KB."},
                        HTTPStatus.BAD_REQUEST,
                    )
                    return

            if isinstance(body.get("selected_quote_card"), str):
                s["selected_quote_card"] = body["selected_quote_card"].strip()[:40]

            if isinstance(body.get("showcase_stats"), list):
                s["showcase_stats"] = [
                    str(k) for k in body["showcase_stats"] if str(k) in ALLOWED_SHOWCASE_STATS
                ][:8]

            if not s.get("member_since"):
                s["member_since"] = date.today().isoformat()

            save_user_store(ACCOUNTS_FILE, u, store)
            self._send_json(build_game_state(store))
            return

        if path == "/api/settings":
            store = get_user_store(ACCOUNTS_FILE, u)
            if "bodyweight_lbs" in body:
                try:
                    bw = float(body["bodyweight_lbs"])
                    store["settings"]["bodyweight_lbs"] = round(max(80.0, min(350.0, bw)), 1)
                except (TypeError, ValueError):
                    pass
            if "age" in body:
                try:
                    age_val = int(body["age"])
                    store["settings"]["age"] = max(10, min(99, age_val))
                except (TypeError, ValueError):
                    pass
            if body.get("unit") in ("lbs", "kg"):
                store["settings"]["unit"] = body["unit"]
            if "sound_enabled" in body:
                store["settings"]["sound_enabled"] = bool(body["sound_enabled"])
            if isinstance(body.get("player_name"), str):
                cleaned = body["player_name"].strip()[:28]
                if cleaned:
                    store["settings"]["player_name"] = cleaned
            save_user_store(ACCOUNTS_FILE, u, store)
            self._send_json(build_game_state(store))
            return

        if path == "/api/social/friend":
            uname = str(body.get("username", "")).strip()
            action = str(body.get("action", "toggle")).strip()
            ok, is_friend = toggle_friend(ACCOUNTS_FILE, SOCIAL_FILE, u, uname, action)
            if not ok:
                self._send_json({"error": "Player not found"}, HTTPStatus.NOT_FOUND)
                return
            social_out = build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, u)
            social_out["lan_url"] = self._lan_share_url()
            self._send_json({"is_friend": is_friend, "social": social_out})
            return

        if path == "/api/social/chat":
            mod = check_user_moderation(ADMIN_FILE, u)
            if mod["muted"]:
                self._send_json({"error": "You are currently muted and cannot send DMs."}, HTTPStatus.FORBIDDEN)
                return
            uname = str(body.get("username", "")).strip()
            text = str(body.get("text", "")).strip()
            ok, thread = send_direct_message(ACCOUNTS_FILE, SOCIAL_FILE, u, uname, text)
            if not ok:
                self._send_json({"error": "Could not send message"}, HTTPStatus.BAD_REQUEST)
                return
            social_out = build_social_payload(ACCOUNTS_FILE, SOCIAL_FILE, u)
            social_out["lan_url"] = self._lan_share_url()
            self._send_json({"thread": thread, "social": social_out})
            return

        if path == "/api/admin/execute":
            adm = self._require_admin()
            if not adm:
                return
            cmd = str(body.get("command", "")).strip()
            target_spec = str(body.get("target", "@me")).strip()
            params = dict(body.get("params")) if isinstance(body.get("params"), dict) else {}
            if "dry_run" in body and "dry_run" not in params:
                params["dry_run"] = bool(body["dry_run"])
            ok, res = execute_admin_command(ADMIN_FILE, ACCOUNTS_FILE, SOCIAL_FILE, adm, cmd, target_spec, params)
            if not ok:
                self._send_json(res, HTTPStatus.BAD_REQUEST)
                return
            res["overview"] = get_admin_overview(ADMIN_FILE, ACCOUNTS_FILE, SOCIAL_FILE)
            res["state"] = self._build_state(get_user_store(ACCOUNTS_FILE, adm))
            self._send_json(res)
            return

        if path == "/api/admin/clear-effect":
            adm = self._require_admin()
            if not adm:
                return
            clear_effect(ADMIN_FILE, adm, body.get("effect_id"), body.get("target"))
            self._send_json({"ok": True, "overview": get_admin_overview(ADMIN_FILE, ACCOUNTS_FILE, SOCIAL_FILE)})
            return

        if path == "/api/admin/panic":
            adm = self._require_admin()
            if not adm:
                return
            out = panic_stop_all(ADMIN_FILE, adm)
            out["overview"] = get_admin_overview(ADMIN_FILE, ACCOUNTS_FILE, SOCIAL_FILE)
            self._send_json(out)
            return

        if path == "/api/reset":
            old_store = get_user_store(ACCOUNTS_FILE, u)
            fresh = make_default_user_store(u, old_store["settings"].get("player_name", u))
            save_user_store(ACCOUNTS_FILE, u, fresh)
            self._send_json(build_game_state(fresh))
            return

        self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)

    def do_DELETE(self) -> None:
        u = self._require_user()
        if not u:
            return
        parsed = urlparse(self.path)
        path = parsed.path

        if path.startswith("/api/log/"):
            entry_id = path.split("/api/log/", 1)[1].strip()
            store = get_user_store(ACCOUNTS_FILE, u)
            before = len(store["history"])
            store["history"] = [e for e in store["history"] if e.get("id") != entry_id]
            if len(store["history"]) == before:
                self._send_json({"error": "Entry not found"}, HTTPStatus.NOT_FOUND)
                return
            save_user_store(ACCOUNTS_FILE, u, store)
            self._send_json(build_game_state(store))
            return

        if path.startswith("/api/exercises/custom/"):
            ex_id = path.split("/api/exercises/custom/", 1)[1].strip()
            store = get_user_store(ACCOUNTS_FILE, u)
            before = len(store.get("custom_exercises", []))
            store["custom_exercises"] = [e for e in store.get("custom_exercises", []) if e.get("id") != ex_id]
            if len(store["custom_exercises"]) == before:
                self._send_json({"error": "Custom exercise not found"}, HTTPStatus.NOT_FOUND)
                return
            save_user_store(ACCOUNTS_FILE, u, store)
            self._send_json(build_game_state(store))
            return

        self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)


def find_open_port(host: str, preferred: int = 8765) -> int:
    for port in (preferred, *range(preferred + 1, preferred + 25)):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind((host, port))
                return port
            except OSError:
                continue
    return 0


def main() -> None:
    env_port = int(os.environ.get("PORT", "8765"))
    parser = argparse.ArgumentParser(description="ForgeRank Multi-User Workout Game Server")
    parser.add_argument("--host", default="0.0.0.0", help="Host interface to bind (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=env_port, help="Port to bind (default: PORT env or 8765)")
    parser.add_argument("--no-browser", action="store_true", help="Do not auto-open browser")
    args = parser.parse_args()

    # In cloud hosting (PORT env set), bind directly to the assigned port
    port = args.port if "PORT" in os.environ else find_open_port(args.host, args.port)
    server = ThreadingHTTPServer((args.host, port), WorkoutRequestHandler)
    actual_port = server.server_address[1]
    local_url = f"http://127.0.0.1:{actual_port}"
    lan_url = f"http://{get_lan_ip()}:{actual_port}"

    print("=" * 60)
    print("  FORGERANK — Multi-User Ore-Ranked Workout Game")
    print(f"  Local URL : {local_url}")
    print(f"  Wi-Fi URL : {lan_url}  (share with friends on same Wi-Fi)")
    print(f"  Accounts  : {ACCOUNTS_FILE}")
    print("  Press Ctrl+C to stop.")
    print("=" * 60)

    if not args.no_browser and "PORT" not in os.environ:
        threading.Timer(0.6, lambda: webbrowser.open(local_url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down ForgeRank. Keep lifting!")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
