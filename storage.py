"""
ForgeRank Persistent Storage Layer.

- When DATABASE_URL is set (Neon, Supabase, or Render Postgres), stores all
  accounts, sessions, workouts, friends, and DM threads in PostgreSQL so they
  NEVER reset on redeploy or Render sleep, and users stay logged in!
- Automatically cleans common pasted formats (e.g. `psql 'postgresql://...'`
  or surrounding quotes) and retries if a free-tier DB is waking from sleep.
- Falls back to local JSON files when DATABASE_URL is not set (local PC).
"""

from __future__ import annotations

import json
import os
import re
import threading
import time
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

_LOCK = threading.Lock()
_PG_READY = False
_PG_MODULE = None
_LAST_ERROR = ""


def _clean_database_url(raw: str) -> str:
    val = (raw or "").strip()
    if not val:
        return ""
    # Strip accidental "psql " prefix copied from Neon UI
    if val.lower().startswith("psql "):
        val = val[5:].strip()
    # Strip surrounding single or double quotes
    if len(val) >= 2 and val[0] == val[-1] and val[0] in ("'", '"'):
        val = val[1:-1].strip()
    # Normalize postgres:// -> postgresql://
    if val.startswith("postgres://"):
        val = "postgresql://" + val[len("postgres://"):]
    # Remove channel_binding param if present (can fail on some libpq builds)
    try:
        parsed = urlparse(val)
        qs = [(k, v) for k, v in parse_qsl(parsed.query) if k.lower() != "channel_binding"]
        val = urlunparse(parsed._replace(query=urlencode(qs)))
    except Exception:
        pass
    return val


def _redact_err(msg: str) -> str:
    return re.sub(r"://[^@]+@", "://***:***@", str(msg))[:220]


_DB_URL = _clean_database_url(os.environ.get("DATABASE_URL", ""))


def _ensure_postgres() -> bool:
    global _PG_READY, _PG_MODULE, _LAST_ERROR
    if _PG_READY and _PG_MODULE is not None:
        return True
    if not _DB_URL:
        _LAST_ERROR = "DATABASE_URL environment variable is not set"
        return False

    try:
        import psycopg  # type: ignore
        _PG_MODULE = psycopg
    except Exception as exc:
        _LAST_ERROR = f"psycopg not installed ({exc}) — set Render Build Command to: pip install -r requirements.txt"
        return False

    for attempt in range(3):
        try:
            with _PG_MODULE.connect(_DB_URL, autocommit=True, connect_timeout=10) as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        CREATE TABLE IF NOT EXISTS forgerank_kv (
                            key TEXT PRIMARY KEY,
                            value TEXT NOT NULL,
                            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                        )
                        """
                    )
            _PG_READY = True
            _LAST_ERROR = ""
            print("[ForgeRank] Connected to PostgreSQL persistent storage!")
            return True
        except Exception as exc:
            _LAST_ERROR = _redact_err(str(exc))
            if attempt < 2:
                time.sleep(1.2)
    print(f"[ForgeRank] PostgreSQL connection failed: {_LAST_ERROR}")
    return False


# Try connecting on startup
if _DB_URL:
    _ensure_postgres()


def storage_status() -> dict[str, Any]:
    if _DB_URL and not _PG_READY:
        _ensure_postgres()
    return {
        "backend": "postgres" if _PG_READY else "local_json",
        "database_url_set": bool(_DB_URL),
        "error": _LAST_ERROR if not _PG_READY else "",
    }


def storage_backend_name() -> str:
    return "postgres" if _ensure_postgres() else "local_json"


def load_json_doc(key: str, fallback_file: Path, default_factory: Any) -> dict[str, Any]:
    with _LOCK:
        if _DB_URL and _ensure_postgres() and _PG_MODULE is not None:
            for attempt in range(2):
                try:
                    with _PG_MODULE.connect(_DB_URL, autocommit=True, connect_timeout=10) as conn:
                        with conn.cursor() as cur:
                            cur.execute("SELECT value FROM forgerank_kv WHERE key = %s", (key,))
                            row = cur.fetchone()
                            if row and row[0]:
                                return json.loads(row[0])
                    return default_factory()
                except Exception as exc:
                    global _LAST_ERROR
                    _LAST_ERROR = _redact_err(str(exc))
                    if attempt == 0:
                        time.sleep(0.8)
            return default_factory()

        if not fallback_file.exists():
            return default_factory()
        try:
            return json.loads(fallback_file.read_text(encoding="utf-8"))
        except Exception:
            return default_factory()


def save_json_doc(key: str, fallback_file: Path, data: dict[str, Any]) -> None:
    payload = json.dumps(data, indent=2)
    with _LOCK:
        if _DB_URL and _ensure_postgres() and _PG_MODULE is not None:
            for attempt in range(2):
                try:
                    with _PG_MODULE.connect(_DB_URL, autocommit=True, connect_timeout=10) as conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                """
                                INSERT INTO forgerank_kv (key, value, updated_at)
                                VALUES (%s, %s, NOW())
                                ON CONFLICT (key)
                                DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
                                """,
                                (key, payload),
                            )
                    return
                except Exception as exc:
                    global _LAST_ERROR
                    _LAST_ERROR = _redact_err(str(exc))
                    if attempt == 0:
                        time.sleep(0.8)

        tmp = fallback_file.with_suffix(".tmp")
        tmp.write_text(payload, encoding="utf-8")
        tmp.replace(fallback_file)
