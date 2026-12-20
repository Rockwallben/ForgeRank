"""
Ore Rank system & Strength Math Engine for the Workout Rank Game.

12 Ore Ranks (each with I, II, III sub-tiers -> 36 total ranked tiers):
  1. Wood       (dark brown)
  2. Stone      (grey)
  3. Bronze     (bronze brown)
  4. Silver     (silver)
  5. Iron       (forged steel grey/silver gradient)
  6. Gold       (golden yellow)
  7. Emerald    (vivid emerald green)
  8. Ruby       (crimson ruby red)
  9. Diamond    (icy electric diamond blue)
 10. Prismatic  (full animated rainbow spectrum + holographic effects)
 11. Symetrical (deep abyssal dark blue with cobalt precision sheen)
 12. Olympic    (Gojo-style blazing Red + Hollow Purple core + Limitless Blue)

Uses a steep convex power curve (CURVE_EXP = 1.38) so early ranks reward
consistent training while Diamond, Prismatic, Symetrical, and Olympic
require truly elite / Mr. Olympia strength.
"""

from __future__ import annotations

import math
from datetime import date, datetime, timedelta
from typing import Any

from exercises_data import EXERCISES, EXERCISES_BY_ID, MUSCLE_GROUPS, WORKOUT_CATEGORIES
from progression import (
    compute_achievements,
    compute_battle_pass_and_inventory,
    compute_daily_quests,
    compute_recovery,
)

SUB_TIERS = ["I", "II", "III"]
TOTAL_SUB_TIERS = 16 * len(SUB_TIERS)  # 48 tiers (indices 0..47)
PRISMATIC_START_SCORE = 33.0  # Scores 0..33 = Feather I -> Diamond III; 33..48 = Prismatic I -> Universal III
UNIVERSAL_CEILING_MULT = 2.45  # Weighted lifts top out around ~1,000 lb bench for Universal III
NATURAL_UNIVERSAL_MULT = 1.65  # Natural bodyweight lifts top out with heavy weighted calisthenics

ORE_RANKS: list[dict[str, Any]] = [
    {
        "id": "feather",
        "order": 1,
        "name": "Feather",
        "tagline": "Day one — taking your very first flight",
        "primary": "#F1F5F9",
        "secondary": "#CBD5E1",
        "highlight": "#FFFFFF",
        "glow": "rgba(241, 245, 249, 0.35)",
        "effect": "matte",
    },
    {
        "id": "wood",
        "order": 2,
        "name": "Wood",
        "tagline": "Carving the foundation",
        "primary": "#7A4B2A",
        "secondary": "#4A2A14",
        "highlight": "#A86E44",
        "glow": "rgba(139, 90, 43, 0.35)",
        "effect": "grain",
    },
    {
        "id": "stone",
        "order": 3,
        "name": "Stone",
        "tagline": "Solid and steady",
        "primary": "#788290",
        "secondary": "#4B525D",
        "highlight": "#A5B0BF",
        "glow": "rgba(138, 149, 165, 0.35)",
        "effect": "matte",
    },
    {
        "id": "copper",
        "order": 4,
        "name": "Copper",
        "tagline": "Raw ore heating up",
        "primary": "#D96B27",
        "secondary": "#8A3A12",
        "highlight": "#FDBA74",
        "glow": "rgba(217, 107, 39, 0.45)",
        "effect": "metallic",
    },
    {
        "id": "bronze",
        "order": 5,
        "name": "Bronze",
        "tagline": "Forged under heat",
        "primary": "#C97A3D",
        "secondary": "#7A4119",
        "highlight": "#F0AF73",
        "glow": "rgba(205, 127, 50, 0.45)",
        "effect": "metallic",
    },
    {
        "id": "silver",
        "order": 6,
        "name": "Silver",
        "tagline": "Polished precision",
        "primary": "#C7D2DF",
        "secondary": "#7F8B9B",
        "highlight": "#F4F8FC",
        "glow": "rgba(210, 224, 240, 0.5)",
        "effect": "metallic",
    },
    {
        "id": "iron",
        "order": 7,
        "name": "Iron",
        "tagline": "Tempered steel resolve",
        "primary": "#8D9BAE",
        "secondary": "#343D49",
        "highlight": "#DCE5F0",
        "glow": "rgba(148, 168, 194, 0.55)",
        "effect": "forged",
    },
    {
        "id": "gold",
        "order": 8,
        "name": "Gold",
        "tagline": "Radiant strength",
        "primary": "#F5C518",
        "secondary": "#9E6F00",
        "highlight": "#FFF3A1",
        "glow": "rgba(255, 215, 0, 0.62)",
        "effect": "shimmer",
    },
    {
        "id": "emerald",
        "order": 9,
        "name": "Emerald",
        "tagline": "Rare gem power",
        "primary": "#10B981",
        "secondary": "#045D44",
        "highlight": "#7FFFD4",
        "glow": "rgba(16, 185, 129, 0.68)",
        "effect": "gem",
    },
    {
        "id": "ruby",
        "order": 10,
        "name": "Ruby",
        "tagline": "Blazing crimson might",
        "primary": "#F43F5E",
        "secondary": "#881337",
        "highlight": "#FF9EB5",
        "glow": "rgba(244, 63, 94, 0.72)",
        "effect": "gem-fire",
    },
    {
        "id": "diamond",
        "order": 11,
        "name": "Diamond",
        "tagline": "Unbreakable crystalline peak",
        "primary": "#38BDF8",
        "secondary": "#0369A1",
        "highlight": "#E0F7FF",
        "glow": "rgba(56, 189, 248, 0.80)",
        "effect": "crystal",
    },
    {
        "id": "prismatic",
        "order": 12,
        "name": "Prismatic",
        "tagline": "Mythic spectrum transcendence",
        "primary": "#FF5EEB",
        "secondary": "#38BDF8",
        "highlight": "#FFE66D",
        "glow": "rgba(192, 132, 252, 0.90)",
        "effect": "prismatic",
    },
    {
        "id": "symetrical",
        "order": 13,
        "name": "Symetrical",
        "tagline": "Abyssal dark-blue perfection",
        "primary": "#1E3A8A",
        "secondary": "#091338",
        "highlight": "#60A5FA",
        "glow": "rgba(37, 99, 235, 0.85)",
        "effect": "symetrical",
    },
    {
        "id": "olympic",
        "order": 14,
        "name": "Olympic",
        "tagline": "Hollow Purple convergence — Mr. Olympia tier",
        "primary": "#9333EA",
        "secondary": "#EF4444",
        "highlight": "#3B82F6",
        "glow": "rgba(168, 85, 247, 0.95)",
        "effect": "olympic",
    },
    {
        "id": "champion",
        "order": 15,
        "name": "Champion",
        "tagline": "Solar Crown — undefeated world champion fire",
        "primary": "#F97316",
        "secondary": "#451A03",
        "highlight": "#FEF08A",
        "glow": "rgba(251, 146, 60, 0.95)",
        "effect": "champion",
    },
    {
        "id": "universal",
        "order": 16,
        "name": "Universal",
        "tagline": "Cosmic Supernova — MR UNIVERSE transcendence",
        "primary": "#D946EF",
        "secondary": "#090024",
        "highlight": "#00F5FF",
        "glow": "rgba(0, 245, 255, 0.98)",
        "effect": "universal",
    },
]

UNRANKED_INFO: dict[str, Any] = {
    "ranked": False,
    "score": 0.0,
    "tier_index": -1,
    "ore_index": -1,
    "ore_id": "unranked",
    "ore_name": "Unranked",
    "sub_tier": "",
    "label": "Unranked",
    "next_label": "Feather I",
    "next_ore_name": "Feather",
    "progress_pct": 0,
    "ore_progress_pct": 0,
    "primary": "#475166",
    "secondary": "#2A303E",
    "highlight": "#69758F",
    "glow": "rgba(71, 81, 102, 0.25)",
    "effect": "none",
    "is_max": False,
}


def rep_multiplier(reps: int) -> float:
    """
    Epley 1RM multiplier up to 12 reps, with a strict logarithmic taper above 12
    so high-rep light weights cannot cheese into high ore ranks.
    """
    r = max(1, int(reps))
    if r == 1:
        return 1.0
    if r <= 12:
        return 1.0 + r / 30.0
    return 1.4 + math.log(1.0 + (r - 12) / 14.0) * 0.35


def bw_scale_factor(bodyweight_lbs: float) -> float:
    """Gentle allometric scaling relative to a 155 lb reference lifter."""
    bw = max(80.0, min(350.0, float(bodyweight_lbs)))
    return max(0.80, min(1.35, (bw / 155.0) ** 0.35))


def age_scale_factor(age: int | float = 20) -> float:
    """
    Threshold multiplier based on age (lower multiplier = stronger boost!).
    - Peak prime (20-35): 1.00 (standard thresholds)
    - Younger (<20): smoothly scales down to 0.60 at age 10 (youth boost)
    - Older (>35): smoothly scales down to 0.56 at age 85+ (masters boost)
    """
    a = max(10.0, min(99.0, float(age)))
    if a < 20.0:
        # Smooth curve: 19 -> 0.96, 17 -> 0.88, 15 -> 0.80, 13 -> 0.72, 10 -> 0.60
        return round(max(0.60, 1.0 - (20.0 - a) * 0.04), 4)
    if a <= 35.0:
        return 1.0
    # Masters curve above 35: 45 -> 0.90, 55 -> 0.80, 65 -> 0.70, 75 -> 0.62, 85+ -> 0.56
    years_over = a - 35.0
    factor = 1.0 - (years_over * 0.01) + (max(0.0, years_over - 30.0) * 0.002)
    return round(max(0.56, min(1.0, factor)), 4)


def age_boost_summary(age: int | float = 20) -> dict[str, Any]:
    factor = age_scale_factor(age)
    boost_pct = int(round((1.0 / factor - 1.0) * 100))
    a = int(round(max(10, min(99, float(age)))))
    if a < 20:
        tier = "Youth Boost"
    elif a <= 35:
        tier = "Peak Prime"
    else:
        tier = "Masters Boost"
    return {
        "age": a,
        "factor": factor,
        "boost_pct": boost_pct,
        "tier": tier,
    }


def get_bw_factor(exercise: dict[str, Any], variant: str | None = None) -> float:
    variants = exercise.get("variants")
    if variants:
        chosen = variant or exercise.get("default_variant")
        for v in variants:
            if v["id"] == chosen:
                return float(v["bw_factor"])
    return float(exercise.get("bw_factor", 0.0))


def get_rep_factor(exercise: dict[str, Any], variant: str | None = None) -> float:
    variants = exercise.get("variants")
    if variants:
        chosen = variant or exercise.get("default_variant")
        for v in variants:
            if v["id"] == chosen:
                return float(v.get("rep_factor", 1.0))
    return 1.0


def is_natural_rep_mode(exercise: dict[str, Any]) -> bool:
    return exercise.get("scoring_mode") == "natural_reps"


def compute_metric(
    exercise: dict[str, Any],
    weight_lbs: float,
    reps: int,
    bodyweight_lbs: float = 155.0,
    variant: str | None = None,
) -> float:
    """
    Returns the primary performance metric for the exercise:
    - Standard weighted exercises: Estimated 1RM (lbs)
    - Natural bodyweight exercises: Weighted-equivalent rep score
      = reps * rep_factor * (1 + added_weight / max(25, bw * bw_factor))
    """
    w = max(0.0, float(weight_lbs))
    r = max(1, int(reps))
    bw = max(80.0, float(bodyweight_lbs))
    bw_load = bw * get_bw_factor(exercise, variant)

    if is_natural_rep_mode(exercise):
        rep_factor = get_rep_factor(exercise, variant)
        weight_bonus = 1.0 + (w / max(25.0, bw_load))
        return r * rep_factor * weight_bonus

    total_load = w + bw_load
    if total_load <= 0:
        return 0.0
    return total_load * rep_multiplier(r)


def _exercise_bounds(
    exercise: dict[str, Any], bodyweight_lbs: float, age: int
) -> tuple[float, float, float]:
    """
    Returns (feather_floor, prismatic_start, universal_cap):
    - feather_floor   -> Feather I (starts very accessible for true beginners!)
    - prismatic_start -> Prismatic I (elite human strength: e.g. 100 pushups, 395 lb bench)
    - universal_cap   -> Universal III (~1,000 lb bench / mythic god-tier strength)
    """
    is_nat = is_natural_rep_mode(exercise)
    bw_s = 1.0 if is_nat else bw_scale_factor(bodyweight_lbs)
    scale = bw_s * age_scale_factor(age)
    raw_min = float(exercise["min_e1rm"])
    raw_max = float(exercise["max_e1rm"])

    # Feather starts lower than old Wood so true beginners land in Feather I-III
    lo = raw_min * 0.48 * scale
    # Prismatic I sits at realistic elite human peak (e.g. ~100 pushups, ~385-405 lb bench)
    prismatic_start = (raw_max * 0.57 if is_nat else raw_max * 0.94) * scale
    # Universal III sits at ~1,000 lb bench / cosmic strength
    univ_mult = NATURAL_UNIVERSAL_MULT if is_nat else UNIVERSAL_CEILING_MULT
    hi = raw_max * univ_mult * scale
    return lo, max(lo + 5.0, prismatic_start), max(prismatic_start + 10.0, hi)


def metric_to_score(
    exercise: dict[str, Any],
    metric: float,
    bodyweight_lbs: float = 155.0,
    age: int = 20,
) -> float:
    """
    2-Zone Smooth Curve across 48 sub-tiers (Feather I -> Universal III):
    - Zone 1 (0..33): Feather I -> Diamond III — fair, rewarding human progression.
    - Zone 2 (33..48): Prismatic I -> Universal III — even mythic climb up to ~1,000 lbs.
    """
    if metric <= 0:
        return 0.0
    lo, mid, hi = _exercise_bounds(exercise, bodyweight_lbs, age)
    if metric <= lo:
        return round(max(0.05, (metric / max(0.5, lo)) * 0.95), 3)
    if metric <= mid:
        norm = (metric - lo) / max(1.0, mid - lo)
        score = 1.0 + (norm ** 0.92) * (PRISMATIC_START_SCORE - 1.0)
        return round(min(PRISMATIC_START_SCORE, score), 3)
    norm2 = min(1.0, (metric - mid) / max(1.0, hi - mid))
    score = PRISMATIC_START_SCORE + (norm2 ** 0.95) * (float(TOTAL_SUB_TIERS) - PRISMATIC_START_SCORE)
    return round(min(float(TOTAL_SUB_TIERS), score), 3)


def score_to_required_metric(
    exercise: dict[str, Any],
    target_score: float,
    bodyweight_lbs: float = 155.0,
    age: int = 20,
) -> float:
    """Inverse of metric_to_score: returns metric required to hit target_score."""
    lo, mid, hi = _exercise_bounds(exercise, bodyweight_lbs, age)
    if target_score <= 1.0:
        return lo * max(0.05, target_score)
    if target_score <= PRISMATIC_START_SCORE:
        frac = max(0.0, min(1.0, (target_score - 1.0) / (PRISMATIC_START_SCORE - 1.0)))
        return lo + (frac ** (1.0 / 0.92)) * (mid - lo)
    frac2 = max(0.0, min(1.0, (target_score - PRISMATIC_START_SCORE) / (float(TOTAL_SUB_TIERS) - PRISMATIC_START_SCORE)))
    return mid + (frac2 ** (1.0 / 0.95)) * (hi - mid)


def score_to_rank(score: float | None) -> dict[str, Any]:
    """Convert a continuous score [0..30] into full Ore Rank + Sub-Tier metadata."""
    if score is None or score <= 0:
        return dict(UNRANKED_INFO)

    clamped = max(0.0, min(float(TOTAL_SUB_TIERS), float(score)))
    if clamped >= TOTAL_SUB_TIERS:
        tier_index = TOTAL_SUB_TIERS - 1
        progress_pct = 100
        is_max = True
    else:
        tier_index = int(math.floor(clamped))
        tier_index = max(0, min(TOTAL_SUB_TIERS - 1, tier_index))
        progress_pct = int(round((clamped - tier_index) * 100))
        is_max = False

    ore_index = tier_index // 3
    sub_index = tier_index % 3
    ore = ORE_RANKS[ore_index]
    sub_label = SUB_TIERS[sub_index]
    full_label = f"{ore['name']} {sub_label}"

    ore_start = ore_index * 3.0
    ore_progress_pct = int(round(min(100.0, max(0.0, ((clamped - ore_start) / 3.0) * 100.0))))

    if is_max:
        next_label = "MAX RANK"
        next_ore_name = "Universal"
    else:
        next_tier = tier_index + 1
        if next_tier >= TOTAL_SUB_TIERS:
            next_label = "Universal III (MAX)"
            next_ore_name = "Universal"
        else:
            next_ore = ORE_RANKS[next_tier // 3]
            next_label = f"{next_ore['name']} {SUB_TIERS[next_tier % 3]}"
            next_ore_name = (
                ORE_RANKS[min(len(ORE_RANKS) - 1, ore_index + 1)]["name"]
                if ore_index < len(ORE_RANKS) - 1
                else "Universal"
            )

    return {
        "ranked": True,
        "score": round(clamped, 2),
        "tier_index": tier_index,
        "ore_index": ore_index,
        "ore_id": ore["id"],
        "ore_name": ore["name"],
        "sub_tier": sub_label,
        "label": full_label,
        "tagline": ore["tagline"],
        "next_label": next_label,
        "next_ore_name": next_ore_name,
        "progress_pct": progress_pct,
        "ore_progress_pct": ore_progress_pct,
        "primary": ore["primary"],
        "secondary": ore["secondary"],
        "highlight": ore["highlight"],
        "glow": ore["glow"],
        "effect": ore["effect"],
        "is_max": is_max,
    }


def get_all_exercises(
    store: dict[str, Any] | None = None,
    extra_global: list[dict[str, Any]] | None = None,
) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    """Return built-in exercises plus global admin exercises and user-created custom exercises."""
    globals_list = [g for g in (extra_global or []) if isinstance(g, dict) and g.get("id")]
    customs = store.get("custom_exercises", []) if store else []
    combined = list(EXERCISES) + globals_list + [c for c in customs if isinstance(c, dict) and c.get("id")]
    by_id = {ex["id"]: ex for ex in combined}
    return combined, by_id


def evaluate_set(
    exercise_id: str,
    weight_lbs: float,
    reps: int,
    sets: int = 3,
    bodyweight_lbs: float = 155.0,
    variant: str | None = None,
    age: int = 20,
    exercise_map: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    Evaluate a single exercise entry and generate instant rank, progression %,
    estimated 1RM (or bodyweight rep-score), and exact targets for the next tier.
    """
    ex_lookup = exercise_map or EXERCISES_BY_ID
    exercise = ex_lookup[exercise_id]
    w = max(0.0, float(weight_lbs))
    r = max(1, int(reps))
    s = max(1, int(sets))
    bw = max(80.0, float(bodyweight_lbs))
    age_val = max(10, min(99, int(age)))

    metric = compute_metric(exercise, w, r, bw, variant)
    score = metric_to_score(exercise, metric, bw, age_val)
    rank = score_to_rank(score)

    bw_load = bw * get_bw_factor(exercise, variant)
    total_load = w + bw_load
    volume = round(total_load * r * s, 1)
    # Also compute traditional e1RM for display on weighted lifts
    display_e1rm = round(total_load * rep_multiplier(r), 1) if total_load > 0 else 0.0

    next_tip = ""
    next_weight_lbs: float | None = None
    extra_reps_needed: int | None = None
    next_tier_metric: float | None = None

    if rank["is_max"]:
        next_tip = (
            "UNIVERSAL III ACHIEVED! Cosmic supernova power—you have shattered the laws "
            "of gravity and reached MR UNIVERSE!"
        )
    else:
        target_score = float(rank["tier_index"] + 1)
        req_metric = score_to_required_metric(exercise, target_score, bw, age_val)
        next_tier_metric = round(req_metric, 1)
        next_name = rank["next_label"]

        if is_natural_rep_mode(exercise):
            rep_factor = get_rep_factor(exercise, variant)
            weight_bonus = 1.0 + (w / max(25.0, bw_load))
            # Option A: More reps at same weight
            req_reps = math.ceil(req_metric / max(0.01, rep_factor * weight_bonus))
            if req_reps > r and (req_reps - r) <= 30:
                extra_reps_needed = req_reps - r
            # Option B: Add weight at same reps
            req_bonus = req_metric / max(0.01, r * rep_factor)
            req_added_w = max(0.0, (req_bonus - 1.0) * max(25.0, bw_load))
            step = 2.5 if req_added_w < 30 else 5.0
            cand_w = round(math.ceil(req_added_w / step) * step, 1)
            if cand_w > w:
                next_weight_lbs = cand_w

            parts: list[str] = []
            if extra_reps_needed is not None:
                rep_word = "rep" if extra_reps_needed == 1 else "reps"
                w_txt = "bodyweight" if w == 0 else f"+{w:g} lbs"
                parts.append(f"+{extra_reps_needed} {rep_word} at {w_txt} ({r + extra_reps_needed} reps)")
            if next_weight_lbs is not None:
                parts.append(f"+{next_weight_lbs:g} lbs × {r} reps")

            if parts:
                next_tip = f"To hit {next_name}: aim for {' OR '.join(parts)}."
            else:
                next_tip = f"Add weight or push higher reps to unlock {next_name}."
        else:
            # Option A: Keep weight same, how many more reps needed (up to +14 reps)?
            for test_r in range(r + 1, min(r + 15, 40)):
                if total_load * rep_multiplier(test_r) >= req_metric:
                    extra_reps_needed = test_r - r
                    break

            # Option B: Keep reps same, what weight hits next tier?
            req_total_load = req_metric / rep_multiplier(r)
            req_added_weight = max(0.0, req_total_load - bw_load)
            step = 1.0 if req_added_weight < 10 else (2.5 if req_added_weight < 100 else 5.0)
            next_weight_lbs = round(math.ceil(req_added_weight / step) * step, 1)
            if next_weight_lbs <= w:
                next_weight_lbs = round(w + step, 1)

            parts = []
            if extra_reps_needed is not None:
                rep_word = "rep" if extra_reps_needed == 1 else "reps"
                parts.append(f"+{extra_reps_needed} {rep_word} at {w:g} lbs ({r + extra_reps_needed} reps)")
            if next_weight_lbs is not None:
                parts.append(f"{next_weight_lbs:g} lbs × {r} reps")

            if parts:
                next_tip = f"To hit {next_name}: aim for {' OR '.join(parts)}."
            else:
                next_tip = f"Push your estimated 1RM to {next_tier_metric:g} lbs to unlock {next_name}."

    ore_id = rank["ore_id"]
    coach_lines = {
        "feather": "Day one Feather—you showed up and started the journey! Every rep counts.",
        "wood": "Carving the foundation—lock in clean form and build momentum!",
        "stone": "Stone tier! You're hardening your base strength.",
        "copper": "Copper heated up! Your muscles are starting to forge real power.",
        "bronze": "Bronze forged—real working strength is starting to show.",
        "silver": "Clean Silver power! Above average and climbing steadily.",
        "iron": "Tempered Iron! Serious, battle-tested strength.",
        "gold": "Gold rank! You're lifting heavier than most people in the gym.",
        "emerald": "Emerald tier—rare, standout strength that takes real grit!",
        "ruby": "Blazing Ruby! Elite-level power output—Diamond is in sight.",
        "diamond": "DIAMOND! Unbreakable, freak-tier strength—almost nobody gets here.",
        "prismatic": "PRISMATIC! Radiant mythic power across the entire spectrum!",
        "symetrical": "SYMETRICAL! Deep abyssal dark-blue balance—beyond mortal limits!",
        "olympic": "OLYMPIC! Red + Blue colliding into Hollow Purple—pure Mr. Olympia godhood!",
        "champion": "CHAMPION! Solar crown blazing—undefeated, unmatched world-champion power!",
        "universal": "UNIVERSAL! Cosmic supernova energy—you have transcended into MR UNIVERSE!",
    }

    return {
        "exercise_id": exercise_id,
        "weight_lbs": w,
        "reps": r,
        "sets": s,
        "variant": variant or exercise.get("default_variant"),
        "scoring_mode": exercise.get("scoring_mode", "e1rm"),
        "e1rm_lbs": display_e1rm,
        "rep_score": round(metric, 1) if is_natural_rep_mode(exercise) else None,
        "volume_lbs": volume,
        "score": score,
        "rank": rank,
        "next_tier_e1rm": next_tier_metric,
        "extra_reps_needed": extra_reps_needed,
        "next_weight_lbs": next_weight_lbs,
        "next_tip": next_tip,
        "coach_note": coach_lines.get(ore_id, "Log a set to claim your ore rank!"),
    }


def compute_streak(history: list[dict[str, Any]]) -> int:
    """Compute consecutive-day workout streak ending today or yesterday."""
    if not history:
        return 0
    days: set[date] = set()
    for entry in history:
        ts = entry.get("timestamp", "")
        try:
            d = datetime.fromisoformat(ts).date()
            days.add(d)
        except ValueError:
            continue
    if not days:
        return 0

    today = date.today()
    cursor = today if today in days else (today - timedelta(days=1))
    if cursor not in days:
        return 0

    streak = 0
    while cursor in days:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def build_game_state(
    store: dict[str, Any],
    runtime_mods: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Build the complete computed state returned to the frontend:
    - Player level, XP, overall rank, daily streak
    - Workout categories (Special Workout, Natural, Powerlifting)
    - Per-exercise best record & current rank
    - Per-muscle aggregated rank, progress %, and exercise breakdown
    - Recent log history & overall stats
    """
    mods = runtime_mods or {}
    settings = store.get("settings", {})
    bw = float(settings.get("bodyweight_lbs", 155.0))
    age = int(settings.get("age", 20))
    unit = settings.get("unit", "lbs")
    player_name = settings.get("player_name", "Lifter")
    sound_enabled = bool(settings.get("sound_enabled", True))
    history: list[dict[str, Any]] = store.get("history", [])

    all_exercises, ex_by_id = get_all_exercises(store, mods.get("global_exercises"))

    best_by_exercise: dict[str, dict[str, Any]] = {}
    history_by_exercise: dict[str, list[dict[str, Any]]] = {}
    enriched_history: list[dict[str, Any]] = []
    total_volume = 0.0

    for item in history:
        ex_id = item.get("exercise_id")
        if ex_id not in ex_by_id:
            continue
        eval_res = evaluate_set(
            exercise_id=ex_id,
            weight_lbs=item.get("weight_lbs", 0),
            reps=item.get("reps", 1),
            sets=item.get("sets", 3),
            bodyweight_lbs=bw,
            variant=item.get("variant"),
            age=age,
            exercise_map=ex_by_id,
        )
        total_volume += eval_res["volume_lbs"]
        record = {
            "id": item.get("id"),
            "timestamp": item.get("timestamp"),
            "exercise_name": ex_by_id[ex_id]["name"],
            "muscle": ex_by_id[ex_id]["muscle"],
            "category": ex_by_id[ex_id]["category"],
            "is_pr_entry": bool(item.get("is_pr_entry", False)),
            **eval_res,
        }
        enriched_history.append(record)
        history_by_exercise.setdefault(ex_id, []).append(
            {
                "timestamp": record["timestamp"],
                "weight_lbs": record["weight_lbs"],
                "reps": record["reps"],
                "metric": record["rep_score"] if record["rep_score"] is not None else record["e1rm_lbs"],
                "score": record["score"],
                "rank_label": record["rank"]["label"],
                "ore_id": record["rank"]["ore_id"],
            }
        )

        prev_best = best_by_exercise.get(ex_id)
        if prev_best is None or record["score"] > prev_best["score"]:
            best_by_exercise[ex_id] = record

    exercises_out: list[dict[str, Any]] = []
    by_muscle_exercises: dict[str, list[dict[str, Any]]] = {m["id"]: [] for m in MUSCLE_GROUPS}

    # Consistency / Mastery Grind Bonus (boosted during Grind Bonus Event!)
    grind_mult = max(1.0, float(mods.get("grind_multiplier", 1.0)))
    MAX_MASTERY_BONUS = 1.65 * grind_mult

    for ex in all_exercises:
        best = best_by_exercise.get(ex["id"])
        pts = history_by_exercise.get(ex["id"], [])
        session_count = len(pts)
        mastery_bonus = 0.0
        effective_score = 0.0
        effective_rank = dict(UNRANKED_INFO)

        if best is not None:
            if session_count > 1:
                mastery_bonus = round(MAX_MASTERY_BONUS * (1.0 - math.exp(-0.22 * (session_count - 1))), 3)
            effective_score = round(min(float(TOTAL_SUB_TIERS), float(best["score"]) + mastery_bonus), 3)
            effective_rank = score_to_rank(effective_score)

        ex_obj = {
            **ex,
            "best": best,
            "session_count": session_count,
            "mastery_bonus": mastery_bonus,
            "effective_score": effective_score,
            "rank": effective_rank,
            "progress_points": pts[-20:],
        }
        exercises_out.append(ex_obj)
        if ex["muscle"] in by_muscle_exercises:
            by_muscle_exercises[ex["muscle"]].append(ex_obj)

    muscles_out: list[dict[str, Any]] = []
    ranked_muscle_scores: list[float] = []
    total_rank_xp = 0

    admin_muscle_ov = store.get("admin_muscle_overrides", {})
    for m in MUSCLE_GROUPS:
        m_exercises = by_muscle_exercises[m["id"]]
        logged_scores = [e["effective_score"] for e in m_exercises if e["best"] is not None]
        logged_count = len(logged_scores)
        total_count = len(m_exercises)

        if m["id"] in admin_muscle_ov:
            muscle_score = max(0.0, min(float(TOTAL_SUB_TIERS), float(admin_muscle_ov[m["id"]])))
            muscle_rank = score_to_rank(muscle_score)
            ranked_muscle_scores.append(muscle_score)
        elif logged_count == 0:
            muscle_score = 0.0
            muscle_rank = dict(UNRANKED_INFO)
        else:
            avg_score = sum(logged_scores) / logged_count
            top_score = max(logged_scores)
            muscle_score = min(
                float(TOTAL_SUB_TIERS),
                avg_score * 0.70 + top_score * 0.30,
            )
            muscle_rank = score_to_rank(muscle_score)
            ranked_muscle_scores.append(muscle_score)

        total_rank_xp += int(round(muscle_score * 20))

        muscles_out.append(
            {
                **m,
                "rank": muscle_rank,
                "score": round(muscle_score, 2),
                "logged_count": logged_count,
                "total_count": total_count,
                "exercises": [
                    {
                        "id": e["id"],
                        "name": e["name"],
                        "category": e["category"],
                        "prescription": e["prescription"],
                        "best": e["best"],
                        "rank": e["rank"],
                    }
                    for e in m_exercises
                ],
            }
        )

    if ranked_muscle_scores:
        overall_score = sum(ranked_muscle_scores) / len(ranked_muscle_scores)
        overall_rank = score_to_rank(overall_score)
    else:
        overall_score = 0.0
        overall_rank = dict(UNRANKED_INFO)

    raw_streak = compute_streak(enriched_history)
    if "admin_streak_override" in store and store["admin_streak_override"] is not None:
        raw_streak = max(raw_streak, int(store["admin_streak_override"]))
    streak_spent = max(0, int(store.get("streak_spent", 0)))
    streak = max(0, raw_streak - streak_spent)

    # Progression systems: Recovery, Daily Quests, Achievements, Battle Pass, Inventory & Shop
    recovery = compute_recovery(muscles_out, enriched_history)
    admin_rec_ov = store.get("admin_recovery_overrides", {})
    for m in muscles_out:
        m["recovery"] = admin_rec_ov.get(m["id"], recovery["by_muscle"][m["id"]])

    daily_quests = compute_daily_quests(enriched_history, store.get("claimed_daily", {}))
    achievements = compute_achievements(
        muscles_out, best_by_exercise, enriched_history, raw_streak, total_volume
    )
    admin_achs = set(store.get("admin_achievements", []))
    for a in achievements:
        if a["id"] in admin_achs:
            a["unlocked"] = True
    achievement_xp = sum(a["xp"] for a in achievements if a["unlocked"])
    bonus_xp = int(store.get("bonus_xp", 0))

    # Harder progressive Battle Pass leveling curve (scaled by server XP Multiplier Event!)
    xp_mult = max(1.0, float(mods.get("xp_multiplier", 1.0)))
    workout_xp = int(round(len(enriched_history) * 25 * xp_mult))
    total_xp = total_rank_xp + workout_xp + achievement_xp + bonus_xp
    level = 1
    rem_xp = total_xp
    xp_for_next = 300
    while rem_xp >= xp_for_next:
        rem_xp -= xp_for_next
        level += 1
        xp_for_next = 300 + (level - 1) * 75
    xp_into_level = rem_xp
    level_progress_pct = int(round((xp_into_level / max(1, xp_for_next)) * 100))

    battle_pass, inventory, shop = compute_battle_pass_and_inventory(
        level, achievements, muscles_out, store, streak, mods.get("trial_bundle")
    )

    # Weekly 7-day volume chart data
    today_d = date.today()
    vol_by_day: dict[str, float] = {}
    logs_by_day: dict[str, int] = {}
    for rec in enriched_history:
        day_key = str(rec.get("timestamp", ""))[:10]
        if day_key:
            vol_by_day[day_key] = vol_by_day.get(day_key, 0.0) + float(rec.get("volume_lbs", 0.0))
            logs_by_day[day_key] = logs_by_day.get(day_key, 0) + 1

    weekly_chart = []
    for offset in range(6, -1, -1):
        d = today_d - timedelta(days=offset)
        key = d.isoformat()
        weekly_chart.append(
            {
                "date": key,
                "label": d.strftime("%a"),
                "volume_lbs": round(vol_by_day.get(key, 0.0), 1),
                "logs": logs_by_day.get(key, 0),
            }
        )

    pl_total = round(
        best_by_exercise.get("pl_bench", {}).get("e1rm_lbs", 0.0)
        + best_by_exercise.get("pl_squat", {}).get("e1rm_lbs", 0.0)
        + best_by_exercise.get("pl_deadlift", {}).get("e1rm_lbs", 0.0),
        1,
    )

    # Strongest muscle & strongest logged lift for Profile showcase
    ranked_muscles = [m for m in muscles_out if m["rank"]["ranked"]]
    strongest_muscle = (
        max(ranked_muscles, key=lambda m: m["score"])
        if ranked_muscles
        else None
    )
    strongest_lift = (
        max(best_by_exercise.values(), key=lambda r: r["score"])
        if best_by_exercise
        else None
    )
    achievements_unlocked = sum(1 for a in achievements if a["unlocked"])

    # Profile customization resolution
    username = str(settings.get("username", "") or "").strip()
    member_since = str(settings.get("member_since", "") or date.today().isoformat())
    avatar_mode = settings.get("avatar_mode", "rank")
    avatar_data = settings.get("avatar_data", "") if avatar_mode == "upload" else ""
    if avatar_mode == "upload" and not avatar_data:
        avatar_mode = "rank"

    selected_quote_card = str(settings.get("selected_quote_card", "") or "")
    unlocked_card_objs = [c for c in inventory["cards"] if c["unlocked"]]
    chosen_card = next((c for c in unlocked_card_objs if c["id"] == selected_quote_card), None)
    if not chosen_card and unlocked_card_objs:
        chosen_card = unlocked_card_objs[0]

    if chosen_card:
        resolved_quote = chosen_card["quote"]
        resolved_quote_source = chosen_card["title"]
        selected_quote_card = chosen_card["id"]
    else:
        resolved_quote = "No quote equipped yet — unlock Forge Cards in the Battle Pass, Achievements, or Shop!"
        resolved_quote_source = "ForgeRank"

    default_showcase = [
        "overall_rank",
        "streak",
        "total_logs",
        "total_volume",
        "strongest_muscle",
        "pl_total",
    ]
    showcase_stats = settings.get("showcase_stats")
    if not isinstance(showcase_stats, list):
        showcase_stats = default_showcase

    profile_out = {
        "display_name": player_name,
        "username": username,
        "username_locked": bool(username),
        "member_since": member_since,
        "avatar_mode": avatar_mode,
        "avatar_data": avatar_data,
        "selected_quote_card": selected_quote_card,
        "resolved_quote": resolved_quote,
        "resolved_quote_source": resolved_quote_source,
        "showcase_stats": showcase_stats,
        "strongest_muscle": {
            "name": strongest_muscle["name"],
            "rank_label": strongest_muscle["rank"]["label"],
            "ore_id": strongest_muscle["rank"]["ore_id"],
        } if strongest_muscle else None,
        "strongest_lift": {
            "name": strongest_lift["exercise_name"],
            "rank_label": strongest_lift["rank"]["label"],
            "ore_id": strongest_lift["rank"]["ore_id"],
            "detail": (
                f"Bodyweight × {strongest_lift['reps']}"
                if strongest_lift["weight_lbs"] == 0
                else f"{strongest_lift['weight_lbs']} lbs × {strongest_lift['reps']}"
            ),
        } if strongest_lift else None,
        "achievements_unlocked": achievements_unlocked,
        "achievements_total": len(achievements),
    }

    categories_out = [
        {
            **cat,
            "count": sum(1 for e in all_exercises if e["category"] == cat["id"]),
        }
        for cat in WORKOUT_CATEGORIES
    ]

    u_lower = username.lower()
    is_admin = u_lower in ("rockwallben", "tester999")
    admin_role = "OWNER" if u_lower == "rockwallben" else ("ADMIN" if u_lower == "tester999" else None)

    return {
        "player": {
            "name": player_name,
            "username": username,
            "is_admin": is_admin,
            "admin_role": admin_role,
            "avatar_mode": avatar_mode,
            "avatar_data": avatar_data,
            "level": level,
            "total_xp": total_xp,
            "xp_into_level": xp_into_level,
            "xp_for_next": xp_for_next,
            "level_progress_pct": level_progress_pct,
            "streak": streak,
            "raw_streak": raw_streak,
            "overall_rank": overall_rank,
            "overall_score": round(overall_score, 2),
            "total_logs": len(enriched_history),
            "total_volume_lbs": round(total_volume, 1),
            "pl_total_lbs": pl_total,
            "muscles_ranked": len(ranked_muscle_scores),
            "muscles_total": len(MUSCLE_GROUPS),
            "exercises_logged": len(best_by_exercise),
            "exercises_total": len(all_exercises),
            "equipped_title": inventory["equipped_title"],
            "equipped_frame": inventory["equipped_frame"],
            "equipped_sound": inventory["equipped_sound"],
            "sound_enabled": sound_enabled,
        },
        "profile": profile_out,
        "settings": {
            "bodyweight_lbs": bw,
            "age": age,
            "age_boost": age_boost_summary(age),
            "unit": unit,
            "player_name": player_name,
            "sound_enabled": sound_enabled,
        },
        "categories": categories_out,
        "ores": ORE_RANKS,
        "muscles": muscles_out,
        "exercises": exercises_out,
        "history": list(reversed(enriched_history[-80:])),
        "daily_quests": daily_quests,
        "achievements": achievements,
        "battle_pass": battle_pass,
        "inventory": inventory,
        "shop": shop,
        "recovery": recovery,
        "weekly_chart": weekly_chart,
    }
