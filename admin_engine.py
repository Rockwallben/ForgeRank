"""
ForgeRank Admin Command Deck Engine.
Strictly restricted to accounts: `rockwallben` (OWNER) and `tester999` (ADMIN).

Handles:
- Persistent admin audit logs, moderation (warn/mute/ban/flagged), global exercises
- Server-wide events (XP Multiplier, Maintenance Lock, Themed Fever, Grind Bonus,
  Bundle Trial, PR Hype Siren, Boss Quest Drop, Chaos Mode, Global Spotlight)
- Live per-user & global visual/audio prank effects with expiration & Panic Stop All
- Direct stat, rank, PR, streak, Battle Pass, achievement & inventory manipulation
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from exercises_data import CATEGORIES_BY_ID, MUSCLES_BY_ID, MUSCLE_GROUPS
from progression import (
    AVATAR_FRAMES,
    BATTLE_PASS_TIERS,
    FORGE_CARDS,
    SET_SOUNDS_CATALOG,
    SHOP_BUNDLES,
    TITLES_CATALOG,
)
from ranking import (
    ORE_RANKS,
    build_game_state,
    evaluate_set,
    get_all_exercises,
    score_to_required_metric,
)
from social import (
    build_social_payload,
    get_user_store,
    load_accounts,
    load_social,
    make_default_user_store,
    save_accounts,
    save_social,
    save_user_store,
    send_direct_message,
    thread_key,
    toggle_friend,
)
from storage import load_json_doc, save_json_doc

ADMIN_ACCOUNTS: dict[str, str] = {
    "rockwallben": "OWNER",
    "tester999": "ADMIN",
}


def is_admin_user(username: str | None) -> bool:
    return bool(username and username.strip().lower() in ADMIN_ACCOUNTS)


def get_admin_role(username: str | None) -> str | None:
    if not username:
        return None
    return ADMIN_ACCOUNTS.get(username.strip().lower())


def _default_admin_db() -> dict[str, Any]:
    return {
        "logs": [],
        "moderation": {},
        "active_effects": [],
        "events": {
            "announcement": None,
            "xp_multiplier": None,
            "maintenance_lock": {"enabled": False, "message": "ForgeRank is updating — logging paused briefly!"},
            "themed_fever": None,
            "grind_bonus": None,
            "bundle_trial": None,
            "pr_hype_siren": None,
            "boss_quest": None,
            "chaos_mode": None,
            "spotlight": None,
        },
        "global_exercises": [],
        "flagged": {},
    }


def load_admin_db(admin_file: Path) -> dict[str, Any]:
    raw = load_json_doc("admin", admin_file, _default_admin_db)
    base = _default_admin_db()
    for k in base:
        if k in raw:
            if isinstance(base[k], dict) and isinstance(raw[k], dict):
                base[k].update(raw[k])
            else:
                base[k] = raw[k]
    return base


def save_admin_db(admin_file: Path, db: dict[str, Any]) -> None:
    save_json_doc("admin", admin_file, db)


def _now() -> datetime:
    return datetime.now()


def _parse_duration_seconds(params: dict[str, Any]) -> int | None:
    """Convert duration value + unit into seconds, or None for 'until_off'."""
    unit = str(params.get("duration_unit", "seconds")).lower()
    if unit in ("until_off", "permanent", "infinite"):
        return None
    try:
        val = max(1, float(params.get("duration_value", 30)))
    except (TypeError, ValueError):
        val = 30.0
    mult = {"seconds": 1, "minutes": 60, "hours": 3600, "days": 86400}.get(unit, 1)
    return int(val * mult)


def _expires_iso(seconds: int | None) -> str | None:
    if seconds is None:
        return None
    return (_now() + timedelta(seconds=seconds)).isoformat(timespec="seconds")


def _is_active_time(expires_at: str | None) -> bool:
    if expires_at is None:
        return True
    try:
        return datetime.fromisoformat(expires_at) > _now()
    except Exception:
        return False


def prune_expired(admin_db: dict[str, Any]) -> bool:
    """Remove expired effects & events. Returns True if anything changed."""
    changed = False
    before = len(admin_db.get("active_effects", []))
    admin_db["active_effects"] = [
        ef for ef in admin_db.get("active_effects", [])
        if _is_active_time(ef.get("expires_at"))
    ]
    if len(admin_db["active_effects"]) != before:
        changed = True

    events = admin_db.get("events", {})
    for key in (
        "announcement", "xp_multiplier", "themed_fever", "grind_bonus",
        "bundle_trial", "pr_hype_siren", "boss_quest", "chaos_mode", "spotlight",
    ):
        ev = events.get(key)
        if isinstance(ev, dict) and ev.get("expires_at") and not _is_active_time(ev.get("expires_at")):
            events[key] = None
            changed = True

    return changed


def get_active_runtime_modifiers(admin_file: Path) -> dict[str, Any]:
    """Return active global modifiers used by ranking.py & app.py."""
    db = load_admin_db(admin_file)
    if prune_expired(db):
        save_admin_db(admin_file, db)

    events = db["events"]
    xp_mult = 1.0
    if events.get("xp_multiplier"):
        xp_mult *= float(events["xp_multiplier"].get("multiplier", 1.0))
    if events.get("themed_fever"):
        xp_mult *= float(events["themed_fever"].get("multiplier", 1.0))

    grind_mult = 1.0
    if events.get("grind_bonus"):
        grind_mult = float(events["grind_bonus"].get("multiplier", 1.0))

    trial_bundle = events["bundle_trial"]["bundle_id"] if events.get("bundle_trial") else None
    maint = events.get("maintenance_lock") or {"enabled": False, "message": ""}

    return {
        "xp_multiplier": round(xp_mult, 2),
        "grind_multiplier": round(grind_mult, 2),
        "trial_bundle": trial_bundle,
        "maintenance_lock": maint,
        "global_exercises": db.get("global_exercises", []),
        "events": events,
    }


def check_user_moderation(admin_file: Path, username: str) -> dict[str, Any]:
    db = load_admin_db(admin_file)
    mod = db.get("moderation", {}).get(username.lower(), {})
    banned = False
    ban_reason = ""
    if mod.get("banned"):
        if _is_active_time(mod.get("ban_expires_at")):
            banned = True
            ban_reason = mod.get("ban_reason", "Account suspended by an administrator.")
    muted = False
    if mod.get("muted"):
        if _is_active_time(mod.get("mute_expires_at")):
            muted = True
    return {
        "banned": banned,
        "ban_reason": ban_reason,
        "ban_expires_at": mod.get("ban_expires_at"),
        "muted": muted,
        "mute_expires_at": mod.get("mute_expires_at"),
        "warnings": mod.get("warnings", []),
    }


def get_user_live_effects(admin_file: Path, accounts_file: Path, username: str) -> dict[str, Any]:
    """Return active visual/audio pranks, events, warnings & moderation for a logged-in user."""
    db = load_admin_db(admin_file)
    if prune_expired(db):
        save_admin_db(admin_file, db)

    u = username.lower()
    matching = [
        ef for ef in db.get("active_effects", [])
        if ef.get("target") in ("@all", u) or (isinstance(ef.get("targets"), list) and u in ef["targets"])
    ]
    mod = check_user_moderation(admin_file, u)

    # Check if profile swap is active for this user
    swapped_profile_data = None
    for ef in matching:
        if ef.get("command") == "swap_profiles":
            other_u = ef["params"].get("other_user")
            if other_u:
                acc_db = load_accounts(accounts_file)
                if other_u in acc_db["users"]:
                    other_gs = build_game_state(acc_db["users"][other_u]["store"])
                    swapped_profile_data = {
                        "username": other_u,
                        "display_name": other_gs["player"]["name"],
                        "muscles": other_gs["muscles"],
                        "overall_rank": other_gs["player"]["overall_rank"],
                        "frame": other_gs["player"]["equipped_frame"],
                        "title": other_gs["player"]["equipped_title"],
                        "level": other_gs["player"]["level"],
                        "streak": other_gs["player"]["streak"],
                    }

    return {
        "effects": matching,
        "events": db.get("events", {}),
        "moderation": mod,
        "swapped_profile": swapped_profile_data,
        "server_time": _now().isoformat(timespec="seconds"),
    }


def _resolve_targets(
    accounts_db: dict[str, Any],
    social_file: Path,
    admin_user: str,
    target_spec: str,
) -> list[str]:
    spec = (target_spec or "@me").strip().lower()
    all_users = list(accounts_db["users"].keys())
    if spec == "@me":
        return [admin_user] if admin_user in accounts_db["users"] else []
    if spec == "@all":
        return all_users
    if spec == "@friends":
        sdb = load_social(social_file)
        fr = sdb.get("friends_by_user", {}).get(admin_user, [])
        return [u for u in fr if u in accounts_db["users"]]
    clean = spec.lstrip("@")
    return [clean] if clean in accounts_db["users"] else []


def _append_log(
    admin_db: dict[str, Any],
    admin_user: str,
    command: str,
    target: str,
    summary: str,
    params: dict[str, Any] | None = None,
) -> dict[str, Any]:
    entry = {
        "id": uuid.uuid4().hex[:10],
        "timestamp": _now().isoformat(timespec="seconds"),
        "admin": admin_user,
        "role": get_admin_role(admin_user) or "ADMIN",
        "command": command,
        "target": target,
        "summary": summary,
        "params": params or {},
    }
    admin_db.setdefault("logs", []).insert(0, entry)
    admin_db["logs"] = admin_db["logs"][:200]
    return entry


def get_admin_overview(admin_file: Path, accounts_file: Path, social_file: Path) -> dict[str, Any]:
    db = load_admin_db(admin_file)
    if prune_expired(db):
        save_admin_db(admin_file, db)

    acc_db = load_accounts(accounts_file)
    players = []
    flagged = []
    for u, rec in acc_db["users"].items():
        gs = build_game_state(rec["store"])
        mod = check_user_moderation(admin_file, u)
        # Auto-flag check: suspiciously huge jump (Universal on >1 muscle with <3 logs)
        suspicious = gs["player"]["total_logs"] < 3 and any(
            m["rank"]["ore_index"] >= 14 for m in gs["muscles"] if m["rank"]["ranked"]
        )
        p_info = {
            "username": u,
            "display_name": gs["player"]["name"],
            "level": gs["player"]["level"],
            "streak": gs["player"]["streak"],
            "overall_rank": gs["player"]["overall_rank"],
            "total_logs": gs["player"]["total_logs"],
            "banned": mod["banned"],
            "muted": mod["muted"],
            "warnings_count": len(mod["warnings"]),
            "flagged": suspicious or bool(db.get("flagged", {}).get(u)),
            "flag_reason": db.get("flagged", {}).get(u) or ("Rapid Champion/Universal PR jump" if suspicious else ""),
        }
        players.append(p_info)
        if p_info["flagged"]:
            flagged.append(p_info)

    players.sort(key=lambda x: (-x["level"], x["username"]))

    return {
        "players": players,
        "flagged": flagged,
        "active_effects": db.get("active_effects", []),
        "events": db.get("events", {}),
        "logs": db.get("logs", [])[:80],
        "ores": ORE_RANKS,
        "muscles": MUSCLE_GROUPS,
        "titles": [{"id": t["id"], "name": t["name"], "rarity": t["rarity"]} for t in TITLES_CATALOG],
        "frames": [{"id": f["id"], "name": f["name"], "rarity": f["rarity"]} for f in AVATAR_FRAMES],
        "cards": [{"id": c["id"], "name": c["title"], "rarity": c["rarity"]} for c in FORGE_CARDS],
        "sounds": [{"id": s["id"], "name": s["name"], "rarity": s["rarity"]} for s in SET_SOUNDS_CATALOG],
        "bundles": [{"id": b["id"], "name": b["name"]} for b in SHOP_BUNDLES],
    }


def inspect_player_snapshot(admin_file: Path, accounts_file: Path, username: str) -> dict[str, Any] | None:
    u = username.strip().lstrip("@").lower()
    acc_db = load_accounts(accounts_file)
    rec = acc_db["users"].get(u)
    if not rec:
        return None
    gs = build_game_state(rec["store"])
    db = load_admin_db(admin_file)
    prune_expired(db)
    mod = check_user_moderation(admin_file, u)
    effects = [
        ef for ef in db.get("active_effects", [])
        if ef.get("target") in ("@all", u) or (isinstance(ef.get("targets"), list) and u in ef["targets"])
    ]
    return {
        "username": u,
        "state": gs,
        "raw_store": rec["store"],
        "moderation": mod,
        "active_effects": effects,
    }


def clear_effect(admin_file: Path, admin_user: str, effect_id: str | None = None, target: str | None = None) -> dict[str, Any]:
    db = load_admin_db(admin_file)
    if effect_id:
        db["active_effects"] = [ef for ef in db.get("active_effects", []) if ef.get("id") != effect_id]
        _append_log(db, admin_user, "clear_effect", target or effect_id, f"Cleared effect {effect_id}")
    elif target:
        t = target.strip().lstrip("@").lower()
        db["active_effects"] = [ef for ef in db.get("active_effects", []) if ef.get("target") != t]
        _append_log(db, admin_user, "clear_target_effects", f"@{t}", f"Cleared all active effects on @{t}")
    save_admin_db(admin_file, db)
    return db


def panic_stop_all(admin_file: Path, admin_user: str) -> dict[str, Any]:
    db = load_admin_db(admin_file)
    count = len(db.get("active_effects", []))
    db["active_effects"] = []
    ev = db["events"]
    for k in (
        "announcement", "xp_multiplier", "themed_fever", "grind_bonus",
        "bundle_trial", "pr_hype_siren", "boss_quest", "chaos_mode", "spotlight",
    ):
        ev[k] = None
    _append_log(db, admin_user, "panic_stop_all", "@all", f"PANIC STOP ALL — cleared {count} active effects and all events!")
    save_admin_db(admin_file, db)
    return {"cleared_effects": count}


def execute_admin_command(
    admin_file: Path,
    accounts_file: Path,
    social_file: Path,
    admin_user: str,
    command: str,
    target_spec: str,
    params: dict[str, Any],
) -> tuple[bool, dict[str, Any]]:
    """Execute any ForgeRank Admin Command Deck command."""
    db = load_admin_db(admin_file)
    prune_expired(db)
    acc_db = load_accounts(accounts_file)
    targets = _resolve_targets(acc_db, social_file, admin_user, target_spec)
    dry_run = bool(params.get("dry_run", False))

    dur_sec = _parse_duration_seconds(params)
    exp_iso = _expires_iso(dur_sec)
    muscles_sel = params.get("muscles") or [m["id"] for m in MUSCLE_GROUPS]
    if not isinstance(muscles_sel, list) or not muscles_sel:
        muscles_sel = [m["id"] for m in MUSCLE_GROUPS]
    rank_id = str(params.get("rank_id", "diamond"))
    sub_tier = str(params.get("sub_tier", "I")).upper()
    sub_idx = {"I": 0, "II": 1, "III": 2}.get(sub_tier, 0)
    ore_idx = next((i for i, o in enumerate(ORE_RANKS) if o["id"] == rank_id), 0)
    target_tier_score = float(ore_idx * 3 + sub_idx) + 0.5
    text = str(params.get("text", "") or "").strip()[:260]
    intensity = float(params.get("intensity", 1.0) or 1.0)

    # ==================== DRY RUN PREVIEW FOR VISUAL/AUDIO COMMANDS ====================
    VISUAL_PRANK_CMDS = {
        "preview_rank_fx", "fake_custom_rank", "reverse_bodygraph", "rgb_disco_body",
        "soreness_prank", "one_muscle_giant", "force_rank_animation", "gravity_crush",
        "goggins_jumpscare", "quote_card_spam", "replace_every_sound", "forced_soundboard",
        "mute_everything_troll", "flashbang", "upside_down_app", "shaky_screen",
        "confetti_bomb", "fake_ban_screen", "custom_shame_stamp", "cursor_trails",
        "silly_title_swap", "fake_gift_popup", "forced_player_card_edit", "emblem_rain",
    }

    if dry_run and command in VISUAL_PRANK_CMDS:
        preview_effect = {
            "id": f"dry_{uuid.uuid4().hex[:8]}",
            "command": command,
            "target": admin_user,
            "dry_run": True,
            "created_at": _now().isoformat(timespec="seconds"),
            "expires_at": _expires_iso(min(dur_sec or 12, 15)),
            "params": {
                "rank_id": rank_id,
                "sub_tier": sub_tier,
                "muscles": muscles_sel,
                "intensity": intensity,
                "text": text,
                "secondary_rank_id": params.get("secondary_rank_id", "feather"),
                "sound_id": params.get("sound_id", "goggins_son"),
                "bundle_id": params.get("bundle_id", "david_goggins_bundle"),
                "color": params.get("color", "#ffffff"),
                "duration_seconds": min(dur_sec or 12, 15),
            },
        }
        return True, {"message": f"Dry-run preview fired locally for {command}!", "preview_effect": preview_effect}

    # ==================== 1. ACCOUNTS & MODERATION ====================
    if command == "warn_player":
        if not targets:
            return False, {"error": "No valid target found."}
        reason = text or "Please follow ForgeRank community guidelines."
        for u in targets:
            mod = db["moderation"].setdefault(u, {"warnings": []})
            mod.setdefault("warnings", []).append(
                {"id": uuid.uuid4().hex[:8], "reason": reason, "admin": admin_user, "timestamp": _now().isoformat(timespec="seconds")}
            )
            db["active_effects"].append(
                {
                    "id": uuid.uuid4().hex[:10],
                    "command": "warn_popup",
                    "target": u,
                    "one_shot": True,
                    "created_at": _now().isoformat(timespec="seconds"),
                    "expires_at": _expires_iso(120),
                    "params": {"text": reason, "admin": admin_user},
                }
            )
        _append_log(db, admin_user, command, target_spec, f"Warned {len(targets)} player(s): {reason}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Warning sent to {', '.join('@'+u for u in targets)}."}

    if command == "mute_player":
        if not targets:
            return False, {"error": "No valid target found."}
        unmute = bool(params.get("toggle_off", False))
        for u in targets:
            mod = db["moderation"].setdefault(u, {"warnings": []})
            mod["muted"] = not unmute
            mod["mute_expires_at"] = None if unmute else exp_iso
        verb = "Unmuted" if unmute else "Muted"
        _append_log(db, admin_user, command, target_spec, f"{verb} {', '.join('@'+u for u in targets)}")
        save_admin_db(admin_file, db)
        return True, {"message": f"{verb} {', '.join('@'+u for u in targets)}."}

    if command == "ban_player":
        if not targets:
            return False, {"error": "No valid target found."}
        unban = bool(params.get("toggle_off", False))
        reason = text or "Suspended by ForgeRank Admin."
        for u in targets:
            if u in ADMIN_ACCOUNTS and not unban:
                continue
            mod = db["moderation"].setdefault(u, {"warnings": []})
            mod["banned"] = not unban
            mod["ban_reason"] = "" if unban else reason
            mod["ban_expires_at"] = None if unban else exp_iso
        verb = "Unbanned" if unban else "Banned"
        _append_log(db, admin_user, command, target_spec, f"{verb} {', '.join('@'+u for u in targets)}: {reason}")
        save_admin_db(admin_file, db)
        return True, {"message": f"{verb} {', '.join('@'+u for u in targets)}."}

    if command == "reset_pfp":
        if not targets:
            return False, {"error": "No valid target found."}
        for u in targets:
            st = get_user_store(accounts_file, u)
            st["settings"]["avatar_mode"] = "rank"
            st["settings"]["avatar_data"] = ""
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Reset profile picture for {', '.join('@'+u for u in targets)}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Reset profile picture for {len(targets)} player(s)."}

    if command == "force_rename":
        if len(targets) != 1:
            return False, {"error": "Select 1 specific player to rename."}
        old_u = targets[0]
        new_u = text.lstrip("@").lower()
        if len(new_u) < 3 or len(new_u) > 20 or not new_u.replace("_", "").isalnum():
            return False, {"error": "New username must be 3–20 letters, numbers, or underscores."}
        if new_u in acc_db["users"]:
            return False, {"error": f"@{new_u} is already taken."}
        rec = acc_db["users"].pop(old_u)
        rec["username"] = new_u
        rec["store"]["settings"]["username"] = new_u
        acc_db["users"][new_u] = rec
        for tok, owner in list(acc_db["sessions"].items()):
            if owner == old_u:
                acc_db["sessions"][tok] = new_u
        save_accounts(accounts_file, acc_db)
        _append_log(db, admin_user, command, f"@{old_u}", f"Renamed @{old_u} → @{new_u}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Renamed @{old_u} → @{new_u}!"}

    # ==================== 2. RANKS & BODYGRAPH ====================
    if command == "set_muscle_rank":
        if not targets:
            return False, {"error": "No valid target found."}
        for u in targets:
            st = get_user_store(accounts_file, u)
            ov = st.setdefault("admin_muscle_overrides", {})
            for m_id in muscles_sel:
                if m_id in MUSCLES_BY_ID:
                    ov[m_id] = target_tier_score
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Set {len(muscles_sel)} muscle(s) to {rank_id.title()} {sub_tier}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Set {len(muscles_sel)} muscle(s) to {rank_id.title()} {sub_tier}!"}

    if command == "add_xp":
        if not targets:
            return False, {"error": "No valid target found."}
        xp_amt = int(params.get("amount", 500) or 500)
        for u in targets:
            st = get_user_store(accounts_file, u)
            st["bonus_xp"] = max(0, int(st.get("bonus_xp", 0)) + xp_amt)
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Granted {xp_amt:+d} XP to {', '.join('@'+u for u in targets)}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Granted {xp_amt:+d} XP to {len(targets)} player(s)!"}

    if command == "reset_ranks":
        if not targets:
            return False, {"error": "No valid target found."}
        for u in targets:
            st = get_user_store(accounts_file, u)
            ov = st.setdefault("admin_muscle_overrides", {})
            for m_id in muscles_sel:
                ov.pop(m_id, None)
            st["history"] = [
                h for h in st.get("history", [])
                if get_all_exercises(st)[1].get(h.get("exercise_id"), {}).get("muscle") not in muscles_sel
            ]
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Reset {len(muscles_sel)} muscle rank(s) to Feather/Unranked")
        save_admin_db(admin_file, db)
        return True, {"message": f"Reset {len(muscles_sel)} muscle(s) for {len(targets)} player(s)."}

    if command == "instant_fresh":
        if not targets:
            return False, {"error": "No valid target found."}
        for u in targets:
            st = get_user_store(accounts_file, u)
            rec_ov = st.setdefault("admin_recovery_overrides", {})
            for m_id in muscles_sel:
                rec_ov[m_id] = {"status": "fresh", "label": "Fresh — Ready (Admin)"}
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Set {len(muscles_sel)} muscle(s) to Instant Fresh")
        save_admin_db(admin_file, db)
        return True, {"message": f"Set {len(muscles_sel)} muscle(s) to Instant Fresh!"}

    if command == "set_recovery_timer":
        if not targets:
            return False, {"error": "No valid target found."}
        hrs = float(params.get("amount", 24) or 24)
        st_name = "fatigued" if hrs < 24 else ("recovering" if hrs < 48 else "fresh")
        for u in targets:
            st = get_user_store(accounts_file, u)
            rec_ov = st.setdefault("admin_recovery_overrides", {})
            for m_id in muscles_sel:
                rec_ov[m_id] = {"status": st_name, "label": f"Recovering ({int(hrs)}h left)"}
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Set recovery timer ({hrs}h) on {len(muscles_sel)} muscle(s)")
        save_admin_db(admin_file, db)
        return True, {"message": f"Recovery timer set to {hrs}h on {len(muscles_sel)} muscle(s)."}

    # ==================== 3. WORKOUTS, PRS & SCALING ====================
    if command == "set_1rm_pr":
        if not targets:
            return False, {"error": "No valid target found."}
        ex_id = str(params.get("exercise_id", "pl_bench"))
        weight = max(1.0, float(params.get("weight_lbs", 225) or 225))
        for u in targets:
            st = get_user_store(accounts_file, u)
            st.setdefault("history", []).append(
                {
                    "id": uuid.uuid4().hex[:12],
                    "timestamp": _now().isoformat(timespec="seconds"),
                    "exercise_id": ex_id,
                    "weight_lbs": round(weight, 1),
                    "reps": 1,
                    "sets": 1,
                    "is_pr_entry": True,
                }
            )
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Set 1RM PR {ex_id} = {weight} lbs")
        save_admin_db(admin_file, db)
        return True, {"message": f"Set 1RM PR ({ex_id}) to {weight} lbs!"}

    if command == "inject_set":
        if not targets:
            return False, {"error": "No valid target found."}
        ex_id = str(params.get("exercise_id", "chest_floor_press"))
        weight = max(0.0, float(params.get("weight_lbs", 25) or 0))
        reps = max(1, int(params.get("reps", 10) or 10))
        sets = max(1, int(params.get("sets", 3) or 3))
        for u in targets:
            st = get_user_store(accounts_file, u)
            st.setdefault("history", []).append(
                {
                    "id": uuid.uuid4().hex[:12],
                    "timestamp": _now().isoformat(timespec="seconds"),
                    "exercise_id": ex_id,
                    "weight_lbs": round(weight, 1),
                    "reps": reps,
                    "sets": sets,
                }
            )
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Injected {ex_id}: {weight}lb x {reps} ({sets} sets)")
        save_admin_db(admin_file, db)
        return True, {"message": f"Injected set ({weight} lb × {reps}) for {len(targets)} player(s)!"}

    if command == "delete_latest_set":
        if not targets:
            return False, {"error": "No valid target found."}
        removed = 0
        for u in targets:
            st = get_user_store(accounts_file, u)
            if st.get("history"):
                st["history"].pop()
                removed += 1
                save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Deleted latest set for {removed} player(s)")
        save_admin_db(admin_file, db)
        return True, {"message": f"Deleted latest set for {removed} player(s)."}

    if command == "recalculate_ranks":
        for u in targets:
            st = get_user_store(accounts_file, u)
            st.pop("admin_muscle_overrides", None)
            st.pop("admin_recovery_overrides", None)
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Recalculated ranks for {len(targets)} player(s)")
        save_admin_db(admin_file, db)
        return True, {"message": f"Recalculated ranks & cleared manual overrides for {len(targets)} player(s)."}

    if command == "override_player_stats":
        if not targets:
            return False, {"error": "No valid target found."}
        new_age = params.get("age")
        new_bw = params.get("bodyweight_lbs")
        for u in targets:
            st = get_user_store(accounts_file, u)
            if new_age:
                st["settings"]["age"] = max(10, min(99, int(new_age)))
            if new_bw:
                st["settings"]["bodyweight_lbs"] = round(max(80.0, min(350.0, float(new_bw))), 1)
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Overrode age={new_age}, bw={new_bw}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Updated stats for {len(targets)} player(s)."}

    if command == "add_global_exercise":
        name = text or "Admin Custom Lift"
        cat = str(params.get("category", "special"))
        mus = muscles_sel[0] if muscles_sel and muscles_sel[0] in MUSCLES_BY_ID else "chest"
        if cat not in CATEGORIES_BY_ID:
            cat = "special"
        new_ex = {
            "id": f"global_{uuid.uuid4().hex[:8]}",
            "category": cat,
            "muscle": mus,
            "name": name,
            "prescription": "3 Sets x 8–12 Reps | 60s Rest",
            "default_sets": 3,
            "default_reps": 10,
            "default_weight": 20,
            "suggested_weights": [10, 20, 35, 50, 75],
            "description": str(params.get("description", "Global exercise added by ForgeRank Admin.")),
            "video_url": "",
            "video_id": "",
            "min_e1rm": 12.0,
            "max_e1rm": 180.0,
            "bw_factor": 0.0,
            "allow_zero_weight": cat == "natural",
            "per_side": False,
        }
        db.setdefault("global_exercises", []).append(new_ex)
        _append_log(db, admin_user, command, "@all", f"Added global exercise: {name} ({cat} / {mus})")
        save_admin_db(admin_file, db)
        return True, {"message": f"Added global exercise '{name}' for all players!"}

    # ==================== 4. BATTLE PASS, QUESTS & STREAK SHOP ====================
    if command in ("set_streak_days", "adjust_streak_days"):
        if not targets:
            return False, {"error": "No valid target found."}
        amt = int(params.get("amount", 14) or 0)
        for u in targets:
            st = get_user_store(accounts_file, u)
            if command == "set_streak_days":
                st["admin_streak_override"] = max(0, amt)
                st["streak_spent"] = 0
            else:
                cur_gs = build_game_state(st)
                st["admin_streak_override"] = max(0, int(cur_gs["player"]["streak"]) + amt)
                st["streak_spent"] = 0
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Streak update ({amt}) on {', '.join('@'+u for u in targets)}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Updated Streak Days for {len(targets)} player(s)!"}

    if command == "set_battle_pass_tier":
        if not targets:
            return False, {"error": "No valid target found."}
        tier = max(1, min(25, int(params.get("amount", 10) or 10)))
        # Compute exact XP needed to reach `tier`
        req_xp = sum(300 + (lvl - 1) * 75 for lvl in range(1, tier))
        for u in targets:
            st = get_user_store(accounts_file, u)
            cur_gs = build_game_state(st)
            diff = req_xp - cur_gs["player"]["total_xp"] + 5
            if diff > 0:
                st["bonus_xp"] = int(st.get("bonus_xp", 0)) + diff
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Set Battle Pass to Level/Tier {tier}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Boosted {len(targets)} player(s) to Battle Pass Tier {tier}!"}

    if command == "complete_daily_quest":
        if not targets:
            return False, {"error": "No valid target found."}
        today = _now().date().isoformat()
        for u in targets:
            st = get_user_store(accounts_file, u)
            st.setdefault("claimed_daily", {})[today] = ["daily_variety", "daily_focus", "daily_reps"]
            st["bonus_xp"] = int(st.get("bonus_xp", 0)) + 350
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, "Completed & rewarded all Daily Quests (+350 XP)")
        save_admin_db(admin_file, db)
        return True, {"message": f"Completed all Daily Quests (+350 XP) for {len(targets)} player(s)!"}

    if command == "unlock_achievement":
        if not targets:
            return False, {"error": "No valid target found."}
        ach_id = str(params.get("item_id", "ach_carry_boats"))
        for u in targets:
            st = get_user_store(accounts_file, u)
            granted = set(st.get("admin_achievements", []))
            granted.add(ach_id)
            st["admin_achievements"] = list(granted)
            save_user_store(accounts_file, u, st)
        _append_log(db, admin_user, command, target_spec, f"Unlocked achievement {ach_id}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Unlocked achievement '{ach_id}' for {len(targets)} player(s)!"}

    if command in ("grant_inventory_item", "revoke_inventory_item"):
        if not targets:
            return False, {"error": "No valid target found."}
        item_type = str(params.get("item_type", "title"))
        item_id = str(params.get("item_id", "all_universal"))
        is_grant = command == "grant_inventory_item"
        field_map = {
            "title": "admin_titles",
            "frame": "admin_frames",
            "card": "admin_cards",
            "sound": "admin_sounds",
        }
        key = field_map.get(item_type, "admin_titles")
        for u in targets:
            st = get_user_store(accounts_file, u)
            items = set(st.get(key, []))
            if is_grant:
                items.add(item_id)
            else:
                items.discard(item_id)
            st[key] = list(items)
            save_user_store(accounts_file, u, st)
        verb = "Granted" if is_grant else "Revoked"
        _append_log(db, admin_user, command, target_spec, f"{verb} {item_type}:{item_id}")
        save_admin_db(admin_file, db)
        return True, {"message": f"{verb} {item_type} '{item_id}' for {len(targets)} player(s)!"}

    if command == "admin_gift_bundle":
        if not targets:
            return False, {"error": "No valid target found."}
        bundle_id = str(params.get("bundle_id", "david_goggins_bundle"))
        for u in targets:
            st = get_user_store(accounts_file, u)
            owned = set(st.get("owned_bundles", []))
            owned.add(bundle_id)
            st["owned_bundles"] = list(owned)
            save_user_store(accounts_file, u, st)
            if u != admin_user:
                send_direct_message(accounts_file, social_file, admin_user, u, f"🎁 Admin gifted you the Exclusive {bundle_id.replace('_', ' ').title()}!")
        _append_log(db, admin_user, command, target_spec, f"Gifted bundle {bundle_id} to {len(targets)} player(s)")
        save_admin_db(admin_file, db)
        return True, {"message": f"Gifted '{bundle_id}' to {len(targets)} player(s)!"}

    # ==================== 5. SOCIAL & BROADCASTS ====================
    if command == "global_announcement":
        msg = text or "ForgeRank Global Event Live!"
        db["events"]["announcement"] = {
            "id": uuid.uuid4().hex[:8],
            "text": msg,
            "admin": admin_user,
            "expires_at": exp_iso,
        }
        _append_log(db, admin_user, command, "@all", f"Announcement: {msg}")
        save_admin_db(admin_file, db)
        return True, {"message": "Global Announcement broadcasted!"}

    if command == "send_system_dm":
        if not targets:
            return False, {"error": "No valid target found."}
        msg = text or "Official ForgeRank System Notice."
        for u in targets:
            if u != admin_user:
                send_direct_message(accounts_file, social_file, admin_user, u, f"[SYSTEM] {msg}")
        _append_log(db, admin_user, command, target_spec, f"System DM: {msg}")
        save_admin_db(admin_file, db)
        return True, {"message": f"System DM delivered to {len(targets)} player(s)."}

    if command == "clear_dm_thread":
        u1 = targets[0] if targets else admin_user
        u2 = str(params.get("other_user", "")).strip().lstrip("@").lower()
        if not u2:
            return False, {"error": "Enter the second player's @username."}
        sdb = load_social(social_file)
        tk = thread_key(u1, u2)
        sdb.get("threads", {}).pop(tk, None)
        save_social(social_file, sdb)
        _append_log(db, admin_user, command, f"@{u1} <-> @{u2}", f"Cleared DM thread between @{u1} and @{u2}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Cleared DM thread between @{u1} and @{u2}."}

    if command == "force_friend":
        u1 = targets[0] if targets else admin_user
        u2 = str(params.get("other_user", "")).strip().lstrip("@").lower()
        action = "remove" if params.get("toggle_off") else "add"
        if not u2 or u2 not in acc_db["users"]:
            return False, {"error": "Enter a valid second @username."}
        toggle_friend(accounts_file, social_file, u1, u2, action)
        toggle_friend(accounts_file, social_file, u2, u1, action)
        _append_log(db, admin_user, command, f"@{u1} <-> @{u2}", f"Force {action} friend between @{u1} and @{u2}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Force {action} friend applied between @{u1} and @{u2}!"}

    # ==================== 6. DEV & SYSTEM ====================
    if command == "simulate_rank_math":
        ex_id = str(params.get("exercise_id", "pl_bench"))
        weight = float(params.get("weight_lbs", 225) or 225)
        reps = int(params.get("reps", 5) or 5)
        bw = float(params.get("bodyweight_lbs", 155) or 155)
        age = int(params.get("age", 20) or 20)
        res = evaluate_set(ex_id, weight, reps, 3, bw, None, age)
        return True, {
            "message": f"Sim: {res['rank']['label']} ({res['rank']['progress_pct']}%) | e1RM {res['e1rm_lbs']} lb | {res['next_tip']}",
            "simulation": res,
        }

    if command == "xp_multiplier_event":
        if params.get("toggle_off"):
            db["events"]["xp_multiplier"] = None
            _append_log(db, admin_user, command, "@all", "Ended XP Multiplier Event")
            save_admin_db(admin_file, db)
            return True, {"message": "XP Multiplier Event ended."}
        mult = max(1.0, min(20.0, intensity))
        db["events"]["xp_multiplier"] = {"multiplier": mult, "expires_at": exp_iso, "admin": admin_user}
        _append_log(db, admin_user, command, "@all", f"Started {mult}x XP Multiplier Event")
        save_admin_db(admin_file, db)
        return True, {"message": f"Server-wide {mult}x XP Event is LIVE!"}

    if command == "maintenance_lock":
        cur = db["events"].get("maintenance_lock", {}).get("enabled", False)
        new_val = not cur if "toggle_off" not in params else (not bool(params["toggle_off"]))
        db["events"]["maintenance_lock"] = {
            "enabled": new_val,
            "message": text or "ForgeRank is under quick maintenance—set logging paused briefly!",
        }
        _append_log(db, admin_user, command, "@all", f"Maintenance Lock {'ENABLED' if new_val else 'DISABLED'}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Maintenance Lock {'ENABLED' if new_val else 'DISABLED'}."}

    if command == "wipe_user_account":
        if len(targets) != 1:
            return False, {"error": "Select 1 specific player to wipe."}
        u = targets[0]
        old = get_user_store(accounts_file, u)
        fresh = make_default_user_store(u, old["settings"].get("player_name", u))
        save_user_store(accounts_file, u, fresh)
        _append_log(db, admin_user, command, f"@{u}", f"Hard-wiped account @{u}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Account @{u} has been wiped clean."}

    # ==================== 7, 8, 9. PRANKS, AUDIO, UI TROLLS & SERVER EVENTS ====================
    if command == "swap_profiles":
        if len(targets) != 1:
            return False, {"error": "Select 1 target player + enter 2nd @username in text box."}
        u1 = targets[0]
        u2 = str(params.get("other_user") or text).strip().lstrip("@").lower()
        if not u2 or u2 not in acc_db["users"]:
            return False, {"error": "Enter a valid second @username to swap with."}
        for a, b in ((u1, u2), (u2, u1)):
            db["active_effects"].append(
                {
                    "id": uuid.uuid4().hex[:10],
                    "command": "swap_profiles",
                    "target": a,
                    "created_at": _now().isoformat(timespec="seconds"),
                    "expires_at": exp_iso,
                    "params": {"other_user": b},
                }
            )
        _append_log(db, admin_user, command, f"@{u1} <-> @{u2}", f"Swapped profiles of @{u1} & @{u2}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Swapped @{u1} and @{u2}'s profiles!"}

    if command == "fake_character_dm":
        if not targets:
            return False, {"error": "No valid target found."}
        sender_name = str(params.get("sender_name", "David Goggins")).strip() or "David Goggins"
        msg = text or "WHO'S GONNA CARRY THE BOATS?! GET BACK IN THE GYM!"
        for u in targets:
            db["active_effects"].append(
                {
                    "id": uuid.uuid4().hex[:10],
                    "command": "fake_character_dm",
                    "target": u,
                    "one_shot": True,
                    "created_at": _now().isoformat(timespec="seconds"),
                    "expires_at": _expires_iso(90),
                    "params": {"sender_name": sender_name, "text": msg},
                }
            )
        _append_log(db, admin_user, command, target_spec, f"Fake DM from '{sender_name}': {msg}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Sent Fake Character DM from '{sender_name}'!"}

    if command == "global_spotlight":
        u = targets[0] if targets else admin_user
        st = get_user_store(accounts_file, u)
        gs = build_game_state(st)
        db["events"]["spotlight"] = {
            "username": u,
            "display_name": gs["player"]["name"],
            "overall_rank": gs["player"]["overall_rank"],
            "level": gs["player"]["level"],
            "streak": gs["player"]["streak"],
            "title": gs["player"]["equipped_title"]["name"],
            "caption": text or f"Spotlight on @{u}!",
            "expires_at": exp_iso,
        }
        _append_log(db, admin_user, command, f"@{u}", f"Pinned Global Spotlight on @{u}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Global Spotlight pinned on @{u}!"}

    if command == "themed_fever_event":
        db["events"]["themed_fever"] = {
            "rank_id": rank_id,
            "multiplier": max(1.0, min(10.0, intensity)),
            "expires_at": exp_iso,
            "title": text or f"{rank_id.title()} Fever Event!",
        }
        _append_log(db, admin_user, command, "@all", f"Started {rank_id.title()} Fever Event ({intensity}x XP)")
        save_admin_db(admin_file, db)
        return True, {"message": f"{rank_id.title()} Fever Event activated server-wide!"}

    if command == "grind_bonus_event":
        mult = max(1.0, min(10.0, intensity))
        db["events"]["grind_bonus"] = {"multiplier": mult, "expires_at": exp_iso}
        _append_log(db, admin_user, command, "@all", f"Grind Bonus Event ({mult}x consistency)")
        save_admin_db(admin_file, db)
        return True, {"message": f"{mult}x Grind Bonus Event activated!"}

    if command == "free_streak_rain":
        amt = max(1, int(params.get("amount", 3) or 3))
        for u in acc_db["users"]:
            st = get_user_store(accounts_file, u)
            cur_gs = build_game_state(st)
            st["admin_streak_override"] = int(cur_gs["player"]["streak"]) + amt
            st["streak_spent"] = 0
            save_user_store(accounts_file, u, st)
        db["events"]["announcement"] = {
            "id": uuid.uuid4().hex[:8],
            "text": f"🔥 FREE STREAK RAIN! Everyone just received +{amt} Streak Days!",
            "admin": admin_user,
            "expires_at": _expires_iso(45),
        }
        _append_log(db, admin_user, command, "@all", f"Dropped +{amt} free Streak Days to every player!")
        save_admin_db(admin_file, db)
        return True, {"message": f"Dropped +{amt} Streak Days to all {len(acc_db['users'])} accounts!"}

    if command == "bundle_trial_event":
        b_id = str(params.get("bundle_id", "david_goggins_bundle"))
        db["events"]["bundle_trial"] = {"bundle_id": b_id, "expires_at": exp_iso}
        _append_log(db, admin_user, command, "@all", f"Started server-wide Bundle Trial ({b_id})")
        save_admin_db(admin_file, db)
        return True, {"message": f"Server-wide Bundle Trial ({b_id}) is LIVE!"}

    if command == "global_pr_hype_siren":
        db["events"]["pr_hype_siren"] = {"enabled": True, "expires_at": exp_iso, "sound_id": params.get("sound_id", "goggins_son")}
        _append_log(db, admin_user, command, "@all", "Enabled Global PR Hype Siren")
        save_admin_db(admin_file, db)
        return True, {"message": "Global PR Hype Siren enabled!"}

    if command == "boss_quest_drop":
        db["events"]["boss_quest"] = {
            "id": uuid.uuid4().hex[:8],
            "title": text or "GLOBAL BOSS QUEST: Crush 500 Reps Together!",
            "goal": int(params.get("amount", 500) or 500),
            "reward_xp": int(params.get("reward_xp", 500) or 500),
            "expires_at": exp_iso,
        }
        _append_log(db, admin_user, command, "@all", f"Dropped Boss Quest: {db['events']['boss_quest']['title']}")
        save_admin_db(admin_file, db)
        return True, {"message": "Global Boss Quest dropped!"}

    if command == "chaos_mode":
        if params.get("toggle_off"):
            db["events"]["chaos_mode"] = None
            _append_log(db, admin_user, command, "@all", "Stopped Chaos Mode")
            save_admin_db(admin_file, db)
            return True, {"message": "Chaos Mode stopped."}
        interval = max(5, int(params.get("interval", 20) or 20))
        db["events"]["chaos_mode"] = {"interval": interval, "expires_at": exp_iso}
        _append_log(db, admin_user, command, "@all", f"Started Chaos Mode (every {interval}s)")
        save_admin_db(admin_file, db)
        return True, {"message": f"Chaos Mode active (random pranks every {interval}s)!"}

    # Generic Live Visual / Audio / UI Prank Dispatch (covers all remaining commands!)
    if command in VISUAL_PRANK_CMDS:
        is_global = target_spec.strip().lower() == "@all"
        effect_obj = {
            "id": uuid.uuid4().hex[:10],
            "command": command,
            "target": "@all" if is_global else (targets[0] if len(targets) == 1 else "multi"),
            "targets": targets if not is_global else [],
            "one_shot": command in (
                "goggins_jumpscare", "quote_card_spam", "forced_soundboard",
                "flashbang", "confetti_bomb", "fake_ban_screen", "fake_gift_popup",
                "force_rank_animation", "preview_rank_fx",
            ),
            "created_at": _now().isoformat(timespec="seconds"),
            "expires_at": exp_iso or _expires_iso(60 if command in ("goggins_jumpscare", "flashbang", "confetti_bomb", "force_rank_animation") else None),
            "params": {
                "rank_id": rank_id,
                "sub_tier": sub_tier,
                "muscles": muscles_sel,
                "intensity": intensity,
                "text": text,
                "secondary_rank_id": params.get("secondary_rank_id", "feather"),
                "sound_id": params.get("sound_id", "goggins_son"),
                "bundle_id": params.get("bundle_id", "david_goggins_bundle"),
                "color": params.get("color", "#ffffff"),
                "duration_seconds": dur_sec or 30,
            },
        }
        db["active_effects"].append(effect_obj)
        _append_log(db, admin_user, command, target_spec, f"Fired {command} on {target_spec}")
        save_admin_db(admin_file, db)
        return True, {"message": f"Fired '{command}' on {target_spec}!", "effect": effect_obj}

    return False, {"error": f"Unknown command: {command}"}
