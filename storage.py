"""
ForgeRank Persistent Storage Layer.

- When DATABASE_URL is set (e.g. Neon, Supabase, or Render Postgres), stores
  accounts, sessions, workouts, friends, and DM threads in PostgreSQL so they
  NEVER reset on redeploy and users stay logged in across updates!
- When DATABASE_URL is not set (local PC), falls back seamlessly to local JSON files.
"""

from __future__ import annotations

import json
import os
import threading
from pathlib import Path
from typing import Any

_LOCK = threading.Lock()
_DB_URL = os.environ.get("DATABASE_URL", "").strip()
_PG_READY = False
_PG_MODULE = None

if _DB_URL:
    try:
        import psycopg  # type: ignore

        _PG_MODULE = psycopg
        with psycopg.connect(_DB_URL, autocommit=True) as conn:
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
        print("[ForgeRank] Connected to PostgreSQL persistent storage!")
    except Exception as exc:
        print(f"[ForgeRank] PostgreSQL init failed ({exc}); falling back to local JSON.")
        _PG_READY = False


def storage_backend_name() -> str:
    return "postgres" if _PG_READY else "local_json"


def load_json_doc(key: str, fallback_file: Path, default_factory: Any) -> dict[str, Any]:
    with _LOCK:
        if _PG_READY and _PG_MODULE is not None:
            try:
                with _PG_MODULE.connect(_DB_URL, autocommit=True) as conn:
                    with conn.cursor() as cur:
                        cur.execute("SELECT value FROM forgerank_kv WHERE key = %s", (key,))
                        row = cur.fetchone()
                        if row and row[0]:
                            return json.loads(row[0])
                return default_factory()
            except Exception as exc:
                print(f"[ForgeRank] Postgres load error ({key}): {exc}")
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
        if _PG_READY and _PG_MODULE is not None:
            try:
                with _PG_MODULE.connect(_DB_URL, autocommit=True) as conn:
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
                print(f"[ForgeRank] Postgres save error ({key}): {exc}")

        tmp = fallback_file.with_suffix(".tmp")
        tmp.write_text(payload, encoding="utf-8")
        tmp.replace(fallback_file)
