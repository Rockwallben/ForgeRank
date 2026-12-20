"""
ForgeRank Progression Engine:
- Daily Quests (3 deterministic daily missions per calendar day, claimable for bonus XP)
- Achievements & Trophies (including All-8-Muscle Ore Mastery & Powerlifting Clubs)
- 25-Tier Strength Battle Pass (Levels 1-25 with Titles, Avatar Frames & Motivational Forge Cards)
- Inventory System (Titles, Avatar Frames, Motivational Cards)
- Muscle Recovery Tracker (Fresh / Recovering / Just Trained)
"""

from __future__ import annotations

import hashlib
from datetime import date, datetime
from typing import Any

from exercises_data import MUSCLE_GROUPS

# ==================== AVATAR FRAMES ====================
AVATAR_FRAMES: list[dict[str, Any]] = [
    {
        "id": "cyan_core",
        "name": "Cyan Core",
        "rarity": "starter",
        "desc": "Default ForgeRank neon energy ring.",
        "unlock_hint": "Unlocked by default",
    },
    {
        "id": "ember_forge",
        "name": "Ember Forge",
        "rarity": "bronze",
        "desc": "Smoldering bronze-ember forge aura.",
        "unlock_hint": "Battle Pass Lv. 3",
    },
    {
        "id": "steel_vanguard",
        "name": "Steel Vanguard",
        "rarity": "iron",
        "desc": "Tempered iron-silver forged bezel.",
        "unlock_hint": "Battle Pass Lv. 6",
    },
    {
        "id": "molten_gold",
        "name": "Molten Gold",
        "rarity": "gold",
        "desc": "Radiant 24k golden halo with warm pulse.",
        "unlock_hint": "Battle Pass Lv. 10",
    },
    {
        "id": "emerald_pulse",
        "name": "Emerald Pulse",
        "rarity": "emerald",
        "desc": "Luminous jewel-green energy ring.",
        "unlock_hint": "Battle Pass Lv. 14",
    },
    {
        "id": "crimson_blaze",
        "name": "Crimson Blaze",
        "rarity": "ruby",
        "desc": "Blazing ruby-red combat aura.",
        "unlock_hint": "Battle Pass Lv. 18",
    },
    {
        "id": "diamond_halo",
        "name": "Diamond Halo",
        "rarity": "diamond",
        "desc": "Crystalline icy-blue apex ring.",
        "unlock_hint": "Battle Pass Lv. 22",
    },
    {
        "id": "prismatic_orbit",
        "name": "Prismatic Orbit",
        "rarity": "prismatic",
        "desc": "Spinning full-spectrum mythic rainbow ring.",
        "unlock_hint": "Battle Pass Lv. 25",
    },
]

# Rarity sort order: weakest at top -> strongest -> Exclusive ALWAYS at the very bottom!
RARITY_ORDER: dict[str, int] = {
    "starter": 0,
    "feather": 1,
    "wood": 2,
    "stone": 3,
    "copper": 4,
    "bronze": 5,
    "silver": 6,
    "iron": 7,
    "gold": 8,
    "emerald": 9,
    "ruby": 10,
    "diamond": 11,
    "prismatic": 12,
    "symetrical": 13,
    "olympic": 14,
    "champion": 15,
    "universal": 16,
    "exclusive": 99,
}

# ==================== SET COMPLETE SOUNDS ====================
SET_SOUNDS_CATALOG: list[dict[str, Any]] = [
    {
        "id": "default_synth",
        "name": "Forge Synth (Default)",
        "desc": "Clean built-in ForgeRank chime when you log a set.",
        "rarity": "starter",
        "audio_url": "",
        "source": "Default Sound",
    },
    {
        "id": "goggins_son",
        "name": "They Don't Know Me Son!",
        "desc": "Blasts David Goggins' iconic 'THEY DON'T KNOW ME SON!' every time you log a set!",
        "rarity": "exclusive",
        "audio_url": "/audio/goggins_son.mp3",
        "source": "David Goggins Bundle (Shop)",
    },
]

# ==================== SHOP BUNDLES ====================
SHOP_BUNDLES: list[dict[str, Any]] = [
    {
        "id": "david_goggins_bundle",
        "name": "David Goggins Bundle",
        "tagline": "Stay hard. Carry the boats every single set.",
        "rarity": "exclusive",
        "streak_cost": 14,
        "preview_audio": "/audio/goggins_son.mp3",
        "items": [
            {"type": "Title", "name": "David Goggins", "desc": "For owning the David Goggins Bundle"},
            {"type": "Title", "name": "Supporter", "desc": "For supporting the ForgeRank Experience!"},
            {"type": "Quote", "name": "Stay Hard — David Goggins", "desc": "WHO'S GONNA CARRY THE BOATS?! THEY DON'T KNOW ME SON!"},
            {"type": "Set Complete Sound", "name": "They Don't Know Me Son!", "desc": "Equippable in Inventory — plays every time you log a set!"},
        ],
    },
]

# ==================== TITLES CATALOG ====================
TITLES_CATALOG: list[dict[str, Any]] = [
    # Starter & Battle Pass Titles
    {"id": "rookie", "name": "Rookie Lifter", "rarity": "wood", "source": "Starter Title"},
    {"id": "iron_initiate", "name": "Iron Initiate", "rarity": "stone", "source": "Battle Pass Lv. 2"},
    {"id": "carpet_warrior", "name": "Carpet Warrior", "rarity": "bronze", "source": "Battle Pass Lv. 4"},
    {"id": "relentless", "name": "Relentless", "rarity": "silver", "source": "Battle Pass Lv. 7"},
    {"id": "the_forged", "name": "The Forged", "rarity": "iron", "source": "Battle Pass Lv. 9"},
    {"id": "gravity_breaker", "name": "Gravity Breaker", "rarity": "gold", "source": "Battle Pass Lv. 12"},
    {"id": "apex_lifter", "name": "Apex Lifter", "rarity": "emerald", "source": "Battle Pass Lv. 16"},
    {"id": "iron_monarch", "name": "Iron Monarch", "rarity": "ruby", "source": "Battle Pass Lv. 20"},
    {"id": "living_legend", "name": "Living Legend", "rarity": "diamond", "source": "Battle Pass Lv. 24"},
    {"id": "mythic_overlord", "name": "Mythic Overlord", "rarity": "prismatic", "source": "Battle Pass Lv. 25"},
    # Shop Bundle Titles (Exclusive Purple Rarity!)
    {"id": "david_goggins", "name": "David Goggins", "rarity": "exclusive", "source": "David Goggins Bundle (Shop)"},
    {"id": "supporter", "name": "Supporter", "rarity": "exclusive", "source": "For supporting the ForgeRank Experience!"},
    # First-Muscle Rank Titles (unlock when ANY 1 muscle reaches that rank!)
    {"id": "first_feather", "name": "First Feather", "rarity": "feather", "source": "First Muscle at Feather"},
    {"id": "first_wood", "name": "Woodbreaker", "rarity": "wood", "source": "First Muscle at Wood"},
    {"id": "first_stone", "name": "Stone Crusher", "rarity": "stone", "source": "First Muscle at Stone"},
    {"id": "first_copper", "name": "Copper Spark", "rarity": "copper", "source": "First Muscle at Copper"},
    {"id": "first_bronze", "name": "Bronze Challenger", "rarity": "bronze", "source": "First Muscle at Bronze"},
    {"id": "first_silver", "name": "Silver Striker", "rarity": "silver", "source": "First Muscle at Silver"},
    {"id": "first_iron", "name": "Ironblooded", "rarity": "iron", "source": "First Muscle at Iron"},
    {"id": "first_gold", "name": "Golden Aura", "rarity": "gold", "source": "First Muscle at Gold"},
    {"id": "first_emerald", "name": "Emerald Fang", "rarity": "emerald", "source": "First Muscle at Emerald"},
    {"id": "first_ruby", "name": "Ruby Fury", "rarity": "ruby", "source": "First Muscle at Ruby"},
    {"id": "first_diamond", "name": "Diamond Edge", "rarity": "diamond", "source": "First Muscle at Diamond"},
    {"id": "first_prismatic", "name": "Prism Touched", "rarity": "prismatic", "source": "First Muscle at Prismatic"},
    {"id": "first_symetrical", "name": "Symetrical Force", "rarity": "symetrical", "source": "First Muscle at Symetrical"},
    {"id": "first_olympic", "name": "Olympian", "rarity": "olympic", "source": "First Muscle at Olympic"},
    {"id": "first_champion", "name": "Contender Crown", "rarity": "champion", "source": "First Muscle at Champion"},
    {"id": "first_universal", "name": "Starborn", "rarity": "universal", "source": "First Muscle at Universal"},
    # All-8-Muscle Ore Mastery Titles
    {"id": "all_feather", "name": "Featherweight", "rarity": "feather", "source": "All 8 Muscles Feather+"},
    {"id": "all_wood", "name": "Timberborn", "rarity": "wood", "source": "All 8 Muscles Wood+"},
    {"id": "all_stone", "name": "Stone Monolith", "rarity": "stone", "source": "All 8 Muscles Stone+"},
    {"id": "all_copper", "name": "Copper Striker", "rarity": "copper", "source": "All 8 Muscles Copper+"},
    {"id": "all_bronze", "name": "Bronze Forgemaster", "rarity": "bronze", "source": "All 8 Muscles Bronze+"},
    {"id": "all_silver", "name": "Silver Sovereign", "rarity": "silver", "source": "All 8 Muscles Silver+"},
    {"id": "all_iron", "name": "Iron Juggernaut", "rarity": "iron", "source": "All 8 Muscles Iron+"},
    {"id": "all_gold", "name": "Gilded Titan", "rarity": "gold", "source": "All 8 Muscles Gold+"},
    {"id": "all_emerald", "name": "Emerald Warden", "rarity": "emerald", "source": "All 8 Muscles Emerald+"},
    {"id": "all_ruby", "name": "Ruby Berserker", "rarity": "ruby", "source": "All 8 Muscles Ruby+"},
    {"id": "all_diamond", "name": "Diamond Unbreakable", "rarity": "diamond", "source": "All 8 Muscles Diamond+"},
    {"id": "all_prismatic", "name": "Prismatic God", "rarity": "prismatic", "source": "All 8 Muscles Prismatic+"},
    {"id": "all_symetrical", "name": "Symetrical Perfection", "rarity": "symetrical", "source": "All 8 Muscles Symetrical+"},
    {"id": "all_olympic", "name": "Mr. Olympia", "rarity": "olympic", "source": "All 8 Muscles Olympic+"},
    {"id": "all_champion", "name": "World Champion", "rarity": "champion", "source": "All 8 Muscles Champion+"},
    {"id": "all_universal", "name": "MR UNIVERSE", "rarity": "universal", "source": "All 8 Muscles Universal"},
    # Special Achievement Titles
    {"id": "streak_demon", "name": "Streak Demon", "rarity": "ruby", "source": "7-Day Workout Streak"},
    {"id": "pushup_machine", "name": "Calisthenics Beast", "rarity": "emerald", "source": "50+ Push-Ups in One Set"},
    {"id": "club_500", "name": "500 lb Club", "rarity": "silver", "source": "500+ lb Big 3 Total"},
    {"id": "club_750", "name": "750 lb Club", "rarity": "gold", "source": "750+ lb Big 3 Total"},
    {"id": "club_1000", "name": "1,000 lb Club", "rarity": "diamond", "source": "1,000+ lb Big 3 Total"},
]

# ==================== MOTIVATIONAL FORGE CARDS ====================
FORGE_CARDS: list[dict[str, Any]] = [
    {
        "id": "card_goggins",
        "title": "Stay Hard — David Goggins",
        "quote": "WHO'S GONNA CARRY THE BOATS?! THEY DON'T KNOW ME SON! When your mind says you're done, you're only at 40%. Stay hard.",
        "rarity": "exclusive",
        "unlock_hint": "14-Day Workout Streak Achievement OR David Goggins Bundle (Shop)",
    },
    {
        "id": "card_day1",
        "title": "Spark of Discipline",
        "quote": "Every Diamond physique started with a single Wood-tier rep. Show up today.",
        "rarity": "wood",
        "unlock_hint": "Battle Pass Tier 1",
    },
    {
        "id": "card_consistency",
        "title": "Unbroken Chain",
        "quote": "Motivation starts the fire—showing up when you're tired forges the steel.",
        "rarity": "bronze",
    },
    {
        "id": "card_progressive",
        "title": "One More Rep",
        "quote": "One extra rep or 2.5 more pounds than last week is how legends are built.",
        "rarity": "silver",
    },
    {
        "id": "card_mindset",
        "title": "Heavy Metal Mind",
        "quote": "The weight never gets lighter. You just become stronger than your excuses.",
        "rarity": "iron",
    },
    {
        "id": "card_gold_standard",
        "title": "The Gold Standard",
        "quote": "Earn the sweat nobody sees so you can wear the strength everybody respects.",
        "rarity": "gold",
    },
    {
        "id": "card_emerald_grit",
        "title": "Rare Breed",
        "quote": "Most people quit before it gets hard. You start counting reps when it burns.",
        "rarity": "emerald",
    },
    {
        "id": "card_ruby_fire",
        "title": "Controlled Fury",
        "quote": "Channel every ounce of doubt into the bar and press it straight into the ceiling.",
        "rarity": "ruby",
    },
    {
        "id": "card_diamond_pressure",
        "title": "Made Under Pressure",
        "quote": "Diamonds aren't wished into existence—they are forged under relentless pressure.",
        "rarity": "diamond",
    },
]

# ==================== 25-TIER STRENGTH BATTLE PASS ====================
BATTLE_PASS_TIERS: list[dict[str, Any]] = [
    {"tier": 1, "level": 1, "reward_type": "card", "reward_id": "card_day1", "label": "Forge Card: Spark of Discipline", "rarity": "wood"},
    {"tier": 2, "level": 2, "reward_type": "title", "reward_id": "iron_initiate", "label": "Title: Iron Initiate", "rarity": "stone"},
    {"tier": 3, "level": 3, "reward_type": "frame", "reward_id": "ember_forge", "label": "Frame: Ember Forge", "rarity": "bronze"},
    {"tier": 4, "level": 4, "reward_type": "title", "reward_id": "carpet_warrior", "label": "Title: Carpet Warrior", "rarity": "bronze"},
    {"tier": 5, "level": 5, "reward_type": "card", "reward_id": "card_consistency", "label": "Forge Card: Unbroken Chain", "rarity": "bronze"},
    {"tier": 6, "level": 6, "reward_type": "frame", "reward_id": "steel_vanguard", "label": "Frame: Steel Vanguard", "rarity": "iron"},
    {"tier": 7, "level": 7, "reward_type": "title", "reward_id": "relentless", "label": "Title: Relentless", "rarity": "silver"},
    {"tier": 8, "level": 8, "reward_type": "card", "reward_id": "card_progressive", "label": "Forge Card: One More Rep", "rarity": "silver"},
    {"tier": 9, "level": 9, "reward_type": "title", "reward_id": "the_forged", "label": "Title: The Forged", "rarity": "iron"},
    {"tier": 10, "level": 10, "reward_type": "frame", "reward_id": "molten_gold", "label": "Frame: Molten Gold", "rarity": "gold"},
    {"tier": 11, "level": 11, "reward_type": "card", "reward_id": "card_mindset", "label": "Forge Card: Heavy Metal Mind", "rarity": "iron"},
    {"tier": 12, "level": 12, "reward_type": "title", "reward_id": "gravity_breaker", "label": "Title: Gravity Breaker", "rarity": "gold"},
    {"tier": 13, "level": 13, "reward_type": "card", "reward_id": "card_gold_standard", "label": "Forge Card: The Gold Standard", "rarity": "gold"},
    {"tier": 14, "level": 14, "reward_type": "frame", "reward_id": "emerald_pulse", "label": "Frame: Emerald Pulse", "rarity": "emerald"},
    {"tier": 15, "level": 15, "reward_type": "xp_bonus", "reward_id": "xp_150", "xp_amount": 150, "label": "+150 Bonus Strength XP", "rarity": "emerald"},
    {"tier": 16, "level": 16, "reward_type": "title", "reward_id": "apex_lifter", "label": "Title: Apex Lifter", "rarity": "emerald"},
    {"tier": 17, "level": 17, "reward_type": "card", "reward_id": "card_emerald_grit", "label": "Forge Card: Rare Breed", "rarity": "emerald"},
    {"tier": 18, "level": 18, "reward_type": "frame", "reward_id": "crimson_blaze", "label": "Frame: Crimson Blaze", "rarity": "ruby"},
    {"tier": 19, "level": 19, "reward_type": "card", "reward_id": "card_ruby_fire", "label": "Forge Card: Controlled Fury", "rarity": "ruby"},
    {"tier": 20, "level": 20, "reward_type": "title", "reward_id": "iron_monarch", "label": "Title: Iron Monarch", "rarity": "ruby"},
    {"tier": 21, "level": 21, "reward_type": "xp_bonus", "reward_id": "xp_250", "xp_amount": 250, "label": "+250 Bonus Strength XP", "rarity": "diamond"},
    {"tier": 22, "level": 22, "reward_type": "frame", "reward_id": "diamond_halo", "label": "Frame: Diamond Halo", "rarity": "diamond"},
    {"tier": 23, "level": 23, "reward_type": "card", "reward_id": "card_diamond_pressure", "label": "Forge Card: Made Under Pressure", "rarity": "diamond"},
    {"tier": 24, "level": 24, "reward_type": "title", "reward_id": "living_legend", "label": "Title: Living Legend", "rarity": "diamond"},
    {"tier": 25, "level": 25, "reward_type": "bundle", "reward_id": "prismatic_final", "title_id": "mythic_overlord", "frame_id": "prismatic_orbit", "label": "Prismatic Orbit Frame + Title: Mythic Overlord", "rarity": "prismatic"},
]


def _day_seed(day_str: str) -> int:
    return int(hashlib.sha256(f"forgerank-{day_str}".encode()).hexdigest()[:8], 16)


def compute_daily_quests(
    enriched_history: list[dict[str, Any]],
    claimed_daily: dict[str, list[str]],
    today_str: str | None = None,
) -> dict[str, Any]:
    """
    Generate 3 deterministic Daily Quests for today and compute live progress.
    Claiming a completed quest grants bonus XP toward Level & Battle Pass!
    """
    today = today_str or date.today().isoformat()
    seed = _day_seed(today)
    focus_muscle = MUSCLE_GROUPS[seed % len(MUSCLE_GROUPS)]

    today_logs = [
        item for item in enriched_history
        if str(item.get("timestamp", "")).startswith(today)
    ]
    unique_exercises = len({item["exercise_id"] for item in today_logs})
    total_sets_today = sum(int(item.get("sets", 1)) for item in today_logs)
    total_reps_today = sum(int(item.get("reps", 0)) * int(item.get("sets", 1)) for item in today_logs)
    focus_logs = sum(1 for item in today_logs if item.get("muscle") == focus_muscle["id"])

    claimed_today = set(claimed_daily.get(today, []))

    quests = [
        {
            "id": "daily_variety",
            "title": "Daily Forge Warmup",
            "desc": "Log 2 different exercises today",
            "current": min(2, unique_exercises),
            "target": 2,
            "xp": 100,
        },
        {
            "id": "daily_focus",
            "title": f"{focus_muscle['name']} Focus Mission",
            "desc": f"Log at least 1 {focus_muscle['name']} exercise today",
            "current": min(1, focus_logs),
            "target": 1,
            "xp": 120,
            "muscle_id": focus_muscle["id"],
        },
        {
            "id": "daily_reps",
            "title": "Rep Grinder",
            "desc": "Complete 60+ total reps across your sets today",
            "current": min(60, total_reps_today),
            "target": 60,
            "xp": 130,
        },
    ]

    for q in quests:
        q["completed"] = q["current"] >= q["target"]
        q["claimed"] = q["id"] in claimed_today
        q["can_claim"] = q["completed"] and not q["claimed"]
        q["pct"] = int(round((q["current"] / max(1, q["target"])) * 100))

    return {
        "date": today,
        "quests": quests,
        "claimable_count": sum(1 for q in quests if q["can_claim"]),
        "today_sets": total_sets_today,
        "today_reps": total_reps_today,
    }


def compute_achievements(
    muscles_out: list[dict[str, Any]],
    best_by_exercise: dict[str, dict[str, Any]],
    enriched_history: list[dict[str, Any]],
    streak: int,
    total_volume: float,
) -> list[dict[str, Any]]:
    """Evaluate all permanent achievements & all-muscle ore mastery trophies."""
    total_logs = len(enriched_history)
    ranked_muscles = [m for m in muscles_out if m["rank"]["ranked"]]
    all_8_ranked = len(ranked_muscles) == len(MUSCLE_GROUPS)
    min_ore_idx = min((m["rank"]["ore_index"] for m in muscles_out), default=-1) if all_8_ranked else -1

    # Powerlifting Big 3 e1RM total
    pl_bench = best_by_exercise.get("pl_bench", {}).get("e1rm_lbs", 0.0)
    pl_squat = best_by_exercise.get("pl_squat", {}).get("e1rm_lbs", 0.0)
    pl_dead = best_by_exercise.get("pl_deadlift", {}).get("e1rm_lbs", 0.0)
    pl_total = round(pl_bench + pl_squat + pl_dead, 1)

    pushup_best_reps = best_by_exercise.get("natural_pushups", {}).get("reps", 0)

    achievements = [
        {
            "id": "ach_first_log",
            "name": "First Forge",
            "desc": "Log your very first workout set",
            "xp": 60,
            "rarity": "wood",
            "unlocked": total_logs >= 1,
            "progress_text": f"{min(1, total_logs)} / 1 log",
        },
        {
            "id": "ach_10_logs",
            "name": "Habit Builder",
            "desc": "Log 10 total workout entries",
            "xp": 120,
            "rarity": "bronze",
            "unlocked": total_logs >= 10,
            "progress_text": f"{min(10, total_logs)} / 10 logs",
        },
        {
            "id": "ach_all_muscles",
            "name": "Full Body Awakened",
            "desc": "Rank all 8 muscle groups (Feather+)",
            "xp": 150,
            "rarity": "feather",
            "title_reward": "all_feather",
            "unlocked": min_ore_idx >= 0,
            "progress_text": f"{len(ranked_muscles)} / {len(MUSCLE_GROUPS)} muscles",
        },
        {
            "id": "ach_streak_3",
            "name": "Spark of Consistency",
            "desc": "Reach a 3-day workout streak",
            "xp": 120,
            "rarity": "silver",
            "unlocked": streak >= 3,
            "progress_text": f"{min(3, streak)} / 3 days",
        },
        {
            "id": "ach_streak_7",
            "name": "Streak Demon",
            "desc": "Reach a 7-day workout streak",
            "xp": 240,
            "rarity": "ruby",
            "title_reward": "streak_demon",
            "unlocked": streak >= 7,
            "progress_text": f"{min(7, streak)} / 7 days",
        },
        {
            "id": "ach_carry_boats",
            "name": "Carry The Boats",
            "desc": "Reach a 14-day workout streak in a row (Unlocks David Goggins Quote)",
            "xp": 350,
            "rarity": "ruby",
            "card_reward": "card_goggins",
            "unlocked": streak >= 14,
            "progress_text": f"{min(14, streak)} / 14 days",
        },
        {
            "id": "ach_vol_10k",
            "name": "10,000 lb Mover",
            "desc": "Lift 10,000 lbs of total workout volume",
            "xp": 140,
            "rarity": "iron",
            "unlocked": total_volume >= 10000,
            "progress_text": f"{int(min(10000, total_volume)):,} / 10,000 lbs",
        },
        {
            "id": "ach_pushup_50",
            "name": "Calisthenics Beast",
            "desc": "Hit 50+ Push-Ups in a single set",
            "xp": 180,
            "rarity": "emerald",
            "title_reward": "pushup_machine",
            "unlocked": pushup_best_reps >= 50,
            "progress_text": f"{min(50, pushup_best_reps)} / 50 reps",
        },
        {
            "id": "ach_pl_500",
            "name": "500 lb Club",
            "desc": "Reach 500+ lbs combined Squat + Bench + Deadlift e1RM",
            "xp": 180,
            "rarity": "silver",
            "title_reward": "club_500",
            "unlocked": pl_total >= 500,
            "progress_text": f"{int(min(500, pl_total))} / 500 lbs",
        },
        {
            "id": "ach_pl_750",
            "name": "750 lb Club",
            "desc": "Reach 750+ lbs combined Squat + Bench + Deadlift e1RM",
            "xp": 260,
            "rarity": "gold",
            "title_reward": "club_750",
            "unlocked": pl_total >= 750,
            "progress_text": f"{int(min(750, pl_total))} / 750 lbs",
        },
        {
            "id": "ach_pl_1000",
            "name": "1,000 lb Club",
            "desc": "Reach 1,000+ lbs combined Squat + Bench + Deadlift e1RM",
            "xp": 400,
            "rarity": "diamond",
            "title_reward": "club_1000",
            "unlocked": pl_total >= 1000,
            "progress_text": f"{int(min(1000, pl_total)):,} / 1,000 lbs",
        },
    ]

    # All-8-Muscle Ore Mastery Achievements (Wood -> Universal, indices 1..15)
    mastery_defs = [
        (1, "wood", "All-Wood Physique", "all_wood", 140),
        (2, "stone", "All-Stone Physique", "all_stone", 160),
        (3, "copper", "All-Copper Physique", "all_copper", 180),
        (4, "bronze", "All-Bronze Physique", "all_bronze", 200),
        (5, "silver", "All-Silver Physique", "all_silver", 240),
        (6, "iron", "All-Iron Physique", "all_iron", 280),
        (7, "gold", "All-Gold Physique", "all_gold", 340),
        (8, "emerald", "All-Emerald Physique", "all_emerald", 420),
        (9, "ruby", "All-Ruby Physique", "all_ruby", 520),
        (10, "diamond", "All-Diamond Physique", "all_diamond", 650),
        (11, "prismatic", "All-Prismatic Mythic", "all_prismatic", 1000),
        (12, "symetrical", "All-Symetrical Physique", "all_symetrical", 1350),
        (13, "olympic", "Mr. Olympia — All-Olympic", "all_olympic", 2000),
        (14, "champion", "World Champion — All-Champion", "all_champion", 2800),
        (15, "universal", "MR UNIVERSE — All-Universal", "all_universal", 5000),
    ]
    for ore_idx, ore_id, label, title_id, xp_val in mastery_defs:
        count_at = sum(1 for m in muscles_out if m["rank"]["ranked"] and m["rank"]["ore_index"] >= ore_idx)
        achievements.append(
            {
                "id": f"ach_mastery_{ore_id}",
                "name": label,
                "desc": f"Get all 8 muscle groups to {ore_id.capitalize()}+",
                "xp": xp_val,
                "rarity": ore_id,
                "title_reward": title_id,
                "unlocked": min_ore_idx >= ore_idx,
                "progress_text": f"{count_at} / {len(MUSCLE_GROUPS)} muscles",
            }
        )

    return achievements


def compute_recovery(
    muscles_out: list[dict[str, Any]],
    enriched_history: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Determine recovery state for each muscle group based on last logged timestamp:
    - fatigued   (< 24h): Just trained
    - recovering (24-48h): Rebuilding
    - fresh      (> 48h or never trained): Ready to train!
    """
    now = datetime.now()
    last_ts_by_muscle: dict[str, datetime] = {}

    for item in enriched_history:
        m_id = item.get("muscle")
        ts = item.get("timestamp", "")
        if not m_id or not ts:
            continue
        try:
            dt = datetime.fromisoformat(ts)
        except ValueError:
            continue
        prev = last_ts_by_muscle.get(m_id)
        if prev is None or dt > prev:
            last_ts_by_muscle[m_id] = dt

    by_muscle: dict[str, dict[str, Any]] = {}
    fresh_candidates: list[str] = []

    for m in muscles_out:
        m_id = m["id"]
        last_dt = last_ts_by_muscle.get(m_id)
        if last_dt is None:
            status = "fresh"
            hours_ago = None
            label = "Fresh — Ready"
            fresh_candidates.append(m["name"])
        else:
            hours_ago = max(0.0, (now - last_dt).total_seconds() / 3600.0)
            if hours_ago < 24.0:
                status = "fatigued"
                label = f"Trained {int(hours_ago)}h ago"
            elif hours_ago < 48.0:
                status = "recovering"
                label = f"Recovering ({int(hours_ago)}h ago)"
            else:
                status = "fresh"
                days = int(hours_ago // 24)
                label = f"Fresh ({days}d rest)"
                fresh_candidates.append(m["name"])

        by_muscle[m_id] = {
            "status": status,
            "hours_ago": round(hours_ago, 1) if hours_ago is not None else None,
            "label": label,
        }

    return {
        "by_muscle": by_muscle,
        "suggested_today": fresh_candidates[:3],
    }


def compute_battle_pass_and_inventory(
    level: int,
    achievements: list[dict[str, Any]],
    muscles_out: list[dict[str, Any]],
    store: dict[str, Any],
    effective_streak: int = 0,
    trial_bundle: str | None = None,
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    """Build Battle Pass tier statuses, Shop bundles, & unlocked Titles / Frames / Sounds / Forge Cards."""
    claimed_tiers = set(store.get("claimed_pass_tiers", []))
    owned_bundles = set(store.get("owned_bundles", []))
    if trial_bundle:
        owned_bundles.add(trial_bundle)
    equipped_title = store.get("settings", {}).get("equipped_title", "rookie")
    equipped_frame = store.get("settings", {}).get("equipped_frame", "cyan_core")
    equipped_sound = store.get("settings", {}).get("equipped_sound", "default_synth")

    unlocked_titles: set[str] = {"rookie"} | set(store.get("admin_titles", []))
    unlocked_frames: set[str] = {"cyan_core"} | set(store.get("admin_frames", []))
    unlocked_cards: set[str] = set(store.get("admin_cards", []))
    unlocked_sounds: set[str] = {"default_synth"} | set(store.get("admin_sounds", []))

    # First-Muscle Rank Titles: unlock as soon as ANY 1 muscle reaches ore_index >= idx!
    max_ore_idx = max(
        (m["rank"]["ore_index"] for m in muscles_out if m["rank"]["ranked"]),
        default=-1,
    )
    first_muscle_title_order = [
        "first_feather", "first_wood", "first_stone", "first_copper",
        "first_bronze", "first_silver", "first_iron", "first_gold",
        "first_emerald", "first_ruby", "first_diamond", "first_prismatic",
        "first_symetrical", "first_olympic", "first_champion", "first_universal",
    ]
    for idx, tid in enumerate(first_muscle_title_order):
        if max_ore_idx >= idx:
            unlocked_titles.add(tid)

    # Shop Bundles unlocked rewards
    if "david_goggins_bundle" in owned_bundles:
        unlocked_titles.add("david_goggins")
        unlocked_titles.add("supporter")
        unlocked_cards.add("card_goggins")
        unlocked_sounds.add("goggins_son")

    # Titles & Forge Cards from unlocked achievements (auto-unlocked!)
    for ach in achievements:
        if ach["unlocked"]:
            if ach.get("title_reward"):
                unlocked_titles.add(ach["title_reward"])
            if ach.get("card_reward"):
                unlocked_cards.add(ach["card_reward"])

    # Battle Pass tiers
    tiers_out: list[dict[str, Any]] = []
    claimable_tiers = 0
    for t in BATTLE_PASS_TIERS:
        tier_num = t["tier"]
        unlocked = level >= t["level"]
        claimed = tier_num in claimed_tiers
        can_claim = unlocked and not claimed
        if can_claim:
            claimable_tiers += 1

        if claimed:
            rtype = t["reward_type"]
            if rtype == "title":
                unlocked_titles.add(t["reward_id"])
            elif rtype == "frame":
                unlocked_frames.add(t["reward_id"])
            elif rtype == "card":
                unlocked_cards.add(t["reward_id"])
            elif rtype == "bundle":
                unlocked_titles.add(t["title_id"])
                unlocked_frames.add(t["frame_id"])

        tiers_out.append(
            {
                **t,
                "unlocked": unlocked,
                "claimed": claimed,
                "can_claim": can_claim,
            }
        )

    if equipped_title not in unlocked_titles:
        equipped_title = "rookie"
    if equipped_frame not in unlocked_frames:
        equipped_frame = "cyan_core"
    if equipped_sound not in unlocked_sounds:
        equipped_sound = "default_synth"

    titles_out = sorted(
        [
            {**t, "unlocked": t["id"] in unlocked_titles, "equipped": t["id"] == equipped_title}
            for t in TITLES_CATALOG
        ],
        key=lambda x: (RARITY_ORDER.get(x["rarity"], 50), x["name"]),
    )
    frames_out = sorted(
        [
            {**f, "unlocked": f["id"] in unlocked_frames, "equipped": f["id"] == equipped_frame}
            for f in AVATAR_FRAMES
        ],
        key=lambda x: (RARITY_ORDER.get(x["rarity"], 50), x["name"]),
    )
    cards_out = sorted(
        [
            {**c, "unlocked": c["id"] in unlocked_cards}
            for c in FORGE_CARDS
        ],
        key=lambda x: (RARITY_ORDER.get(x["rarity"], 50), x["title"]),
    )
    sounds_out = sorted(
        [
            {**s, "unlocked": s["id"] in unlocked_sounds, "equipped": s["id"] == equipped_sound}
            for s in SET_SOUNDS_CATALOG
        ],
        key=lambda x: (RARITY_ORDER.get(x["rarity"], 50), x["name"]),
    )

    equipped_title_obj = next((t for t in titles_out if t["id"] == equipped_title), titles_out[0])
    equipped_frame_obj = next((f for f in frames_out if f["id"] == equipped_frame), frames_out[0])
    equipped_sound_obj = next((s for s in sounds_out if s["id"] == equipped_sound), sounds_out[0])

    battle_pass = {
        "tiers": tiers_out,
        "max_tier": len(BATTLE_PASS_TIERS),
        "current_level": level,
        "claimable_count": claimable_tiers,
    }
    inventory = {
        "equipped_title": equipped_title_obj,
        "equipped_frame": equipped_frame_obj,
        "equipped_sound": equipped_sound_obj,
        "titles": titles_out,
        "frames": frames_out,
        "cards": cards_out,
        "sounds": sounds_out,
        "unlocked_titles_count": len(unlocked_titles),
        "unlocked_frames_count": len(unlocked_frames),
        "unlocked_cards_count": len(unlocked_cards),
        "unlocked_sounds_count": len(unlocked_sounds),
    }
    shop = {
        "available_streak": effective_streak,
        "bundles": [
            {
                **b,
                "owned": b["id"] in owned_bundles,
                "can_buy_streak": (b["id"] not in owned_bundles) and (effective_streak >= b["streak_cost"]),
            }
            for b in SHOP_BUNDLES
        ],
    }
    return battle_pass, inventory, shop
