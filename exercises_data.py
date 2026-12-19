"""
Exercise catalog, workout categories, and muscle group definitions for ForgeRank.

Workout Categories:
  1. special      — Special Workout (all 27 original home/dumbbell exercises)
  2. natural      — Natural (Push-Ups, Sit-Ups)
  3. powerlifting — Powerlifting (Barbell Squat, Barbell Deadlift, Barbell Bench Press)

Strength ceilings (max_e1rm / max_score_units) are calibrated for a 155 lb lifter so that
Diamond and Prismatic require truly elite / mythic strength.
"""

WORKOUT_CATEGORIES = [
    {
        "id": "special",
        "name": "Special Workout",
        "subtitle": "26 home & dumbbell exercises across all 8 muscle groups",
    },
    {
        "id": "natural",
        "name": "Natural",
        "subtitle": "Bodyweight staples — Push-Ups, Sit-Ups, Pull-Ups, Dips, Lunges & Plank",
    },
    {
        "id": "powerlifting",
        "name": "Powerlifting",
        "subtitle": "The Big 3 barbell lifts — Squat, Deadlift & Bench Press",
    },
]

MUSCLE_GROUPS = [
    {
        "id": "chest",
        "name": "Chest",
        "short": "Chest",
        "region": "Upper Push",
        "description": "Pectorals (upper, mid, and lower chest)",
    },
    {
        "id": "back",
        "name": "Back",
        "short": "Back",
        "region": "Upper Pull",
        "description": "Lats, rhomboids, traps, and posterior chain",
    },
    {
        "id": "abs",
        "name": "Abs & Core",
        "short": "Abs",
        "region": "Core",
        "description": "Rectus abdominis, obliques, and rotational core",
    },
    {
        "id": "triceps",
        "name": "Triceps",
        "short": "Triceps",
        "region": "Arms",
        "description": "Long, lateral, and medial tricep heads",
    },
    {
        "id": "biceps",
        "name": "Biceps",
        "short": "Biceps",
        "region": "Arms",
        "description": "Biceps brachii and brachialis",
    },
    {
        "id": "forearms",
        "name": "Forearms",
        "short": "Forearms",
        "region": "Arms",
        "description": "Grip, wrist flexors, extensors, rotators, and brachioradialis",
    },
    {
        "id": "shoulders",
        "name": "Shoulders",
        "short": "Shoulders",
        "region": "Upper Push",
        "description": "Front, lateral, and rear deltoids",
    },
    {
        "id": "legs",
        "name": "Legs",
        "short": "Legs",
        "region": "Lower Body",
        "description": "Quads, glutes, hamstrings, and calves",
    },
]

# Calibrated e1RM bounds (in lbs, normalized to a 155 lb lifter) — NERFED so
# Diamond & Prismatic demand genuine elite / world-class strength.
# For Natural bodyweight exercises (`scoring_mode: "natural_reps"`), min_e1rm/max_e1rm
# represent "effective bodyweight-equivalent rep-score" (reps * (1 + added_weight / (bw * 0.55))).
EXERCISES = [
    # =========================================================================
    # CATEGORY 1: SPECIAL WORKOUT (All 27 original exercises)
    # =========================================================================

    # ===================== CHEST (3) =====================
    {
        "id": "chest_floor_press",
        "category": "special",
        "muscle": "chest",
        "name": "Single-Arm Dumbbell Floor Press",
        "prescription": "3 Sets x 8–12 Reps Each Arm | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 25, 40, 60],
        "description": (
            "Lie flat on the open carpet with your knees bent. Press the dumbbell (15–25 lbs) "
            "straight up with one arm, lower until the back of your upper arm rests on the carpet, "
            "pause 1 second, and press back up."
        ),
        "video_url": "https://www.youtube.com/watch?v=k8fvMnz42-g",
        "video_id": "k8fvMnz42-g",
        "min_e1rm": 12.0,
        "max_e1rm": 185.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "chest_pullover",
        "category": "special",
        "muscle": "chest",
        "name": "Carpet Dumbbell Pullover",
        "prescription": "3 Sets x 10–12 Reps | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 25, 40, 60],
        "description": (
            "Lie flat on your back on the carpet with plenty of space behind your head. Hold one "
            "end of a 15–20 lb dumbbell with both hands, lower it behind your head until your "
            "thumbs lightly tap the carpet, and pull it back over your chest."
        ),
        "video_url": "https://www.youtube.com/watch?v=ieFKuQAGYIA",
        "video_id": "ieFKuQAGYIA",
        "min_e1rm": 12.0,
        "max_e1rm": 165.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": False,
    },

    # ===================== BACK (3) =====================
    {
        "id": "back_single_row",
        "category": "special",
        "muscle": "back",
        "name": "Thigh-Braced Single-Arm Dumbbell Row",
        "prescription": "3 Sets x 10–12 Reps Each Arm | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 20,
        "suggested_weights": [15, 20, 25, 40, 60, 80],
        "description": (
            "Stand in your open carpet space, stagger your feet, hinge forward slightly at your "
            "hips, and rest your free forearm on your front thigh for support. Pull the dumbbell "
            "(15–25 lbs) toward your hip pocket, squeezing your back at the top."
        ),
        "video_url": "https://www.youtube.com/watch?v=dD-jK2l_zQE",
        "video_id": "dD-jK2l_zQE",
        "min_e1rm": 15.0,
        "max_e1rm": 215.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "back_two_hand_row",
        "category": "special",
        "muscle": "back",
        "name": "Two-Handed Bent-Over Dumbbell Row",
        "prescription": "3 Sets x 10–12 Reps | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 20,
        "suggested_weights": [15, 20, 25, 45, 70, 100],
        "description": (
            "Stand with your feet shoulder-width apart, push your hips back with a flat back, "
            "and hold one heavy dumbbell (20–25 lbs) by both ends with both hands. Pull the "
            "weight up toward your stomach/ribs, pause 1 second, and lower smoothly."
        ),
        "video_url": "https://www.youtube.com/watch?v=vN8xskk-7G8",
        "video_id": "vN8xskk-7G8",
        "min_e1rm": 18.0,
        "max_e1rm": 260.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": False,
    },
    {
        "id": "back_reverse_fly",
        "category": "special",
        "muscle": "back",
        "name": "Single-Arm Bent-Over Reverse Fly",
        "prescription": "3 Sets x 10–12 Reps Each Arm | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 10,
        "suggested_weights": [5, 10, 15, 20, 30, 40],
        "description": (
            "Set the dumbbell light (5–10 lbs), hinge forward slightly in the center of your "
            "room, and rest your free hand on your thigh. Raise the weight out to your side until "
            "your arm is level with your shoulder, squeezing between your shoulder blades."
        ),
        "video_url": "https://www.youtube.com/watch?v=xvEkgGUrGPM",
        "video_id": "xvEkgGUrGPM",
        "min_e1rm": 6.0,
        "max_e1rm": 85.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },

    # ===================== ABS & CORE (3) =====================
    {
        "id": "abs_crunch",
        "category": "special",
        "muscle": "abs",
        "name": "Carpet Dumbbell Crunch / Sit-Up",
        "prescription": "3 Sets x 10–15 Reps | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 10,
        "suggested_weights": [0, 10, 15, 25, 35, 50],
        "description": (
            "Lie on your back on the carpet with your knees bent and hold a 10–15 lb dumbbell "
            "against your chest (or do bodyweight sit-ups first). Curl your shoulders and upper "
            "back off the carpet, then lower down slowly."
        ),
        "video_url": "https://www.youtube.com/watch?v=ige7ROqxvjU",
        "video_id": "ige7ROqxvjU",
        "scoring_mode": "natural_reps",
        "min_e1rm": 10.0,
        "max_e1rm": 210.0,
        "bw_factor": 0.20,
        "allow_zero_weight": True,
        "weight_label": "Dumbbell Weight (0 for bodyweight)",
        "per_side": False,
    },
    {
        "id": "abs_russian_twist",
        "category": "special",
        "muscle": "abs",
        "name": "Carpet Russian Twist",
        "prescription": "3 Sets x 12–16 Total Twists | 45s Rest",
        "default_sets": 3,
        "default_reps": 14,
        "default_weight": 10,
        "suggested_weights": [0, 10, 15, 25, 35, 50],
        "description": (
            "Sit on the carpet with your knees bent and heels resting on the floor for balance. "
            "Hold a 10–15 lb dumbbell with both hands and rotate your torso smoothly from side "
            "to side, tapping the weight near each hip."
        ),
        "video_url": "https://www.youtube.com/watch?v=MKfv0WiTeEQ",
        "video_id": "MKfv0WiTeEQ",
        "scoring_mode": "natural_reps",
        "min_e1rm": 12.0,
        "max_e1rm": 220.0,
        "bw_factor": 0.15,
        "allow_zero_weight": True,
        "weight_label": "Dumbbell Weight (0 for bodyweight)",
        "per_side": False,
    },
    {
        "id": "abs_side_bend",
        "category": "special",
        "muscle": "abs",
        "name": "Standing Suitcase Side Bend",
        "prescription": "3 Sets x 10–12 Reps Each Side | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 20,
        "suggested_weights": [15, 20, 25, 45, 65, 90],
        "description": (
            "Stand upright in the open floor area holding a 15–25 lb dumbbell at your side in "
            "one hand. Dip the weight a few inches down the outside of your thigh without leaning "
            "forward, then pull back upright."
        ),
        "video_url": "https://www.youtube.com/watch?v=t2eI6W2r4C0",
        "video_id": "t2eI6W2r4C0",
        "min_e1rm": 15.0,
        "max_e1rm": 205.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },

    # ===================== TRICEPS (3) =====================
    {
        "id": "triceps_overhead_ext",
        "category": "special",
        "muscle": "triceps",
        "name": "Seated Overhead Tricep Extension",
        "prescription": "3 Sets x 10–12 Reps | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 35, 50, 75],
        "description": (
            "Sit upright in your desk chair (clear of the ceiling fan) holding one end of a "
            "10–15 lb dumbbell overhead with both hands. Keep your elbows pointed forward, lower "
            "the weight behind your head, and press straight back up."
        ),
        "video_url": "https://www.youtube.com/watch?v=ekEo-BSg0_U",
        "video_id": "ekEo-BSg0_U",
        "min_e1rm": 12.0,
        "max_e1rm": 175.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": False,
    },
    {
        "id": "triceps_skull_crusher",
        "category": "special",
        "muscle": "triceps",
        "name": "Carpet Single-Arm Skull Crusher",
        "prescription": "3 Sets x 10–12 Reps Each Arm | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 12.5,
        "suggested_weights": [10, 15, 20, 30, 45, 60],
        "description": (
            "Lie flat on the carpet holding a 10–15 lb dumbbell straight above your shoulder. "
            "Keep your upper arm still, bend your elbow to lower the dumbbell toward your "
            "opposite shoulder, and press back up."
        ),
        "video_url": "https://www.youtube.com/watch?v=h4l3cpeNtbE",
        "video_id": "h4l3cpeNtbE",
        "min_e1rm": 8.0,
        "max_e1rm": 115.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "triceps_kickback",
        "category": "special",
        "muscle": "triceps",
        "name": "Standing Single-Arm Tricep Kickback",
        "prescription": "3 Sets x 10–12 Reps Each Arm | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 10,
        "suggested_weights": [5, 10, 15, 20, 30, 45],
        "description": (
            "Stand in a staggered stance, hinge forward slightly, and brace your free forearm "
            "on your front thigh. Hold a light dumbbell (5–10 lbs) in the other hand with your "
            "elbow pinned to your side, and straighten your arm behind you."
        ),
        "video_url": "https://www.youtube.com/watch?v=3Bv1n7-DN7c",
        "video_id": "3Bv1n7-DN7c",
        "min_e1rm": 6.0,
        "max_e1rm": 88.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },

    # ===================== BICEPS (3) =====================
    {
        "id": "biceps_standing_curl",
        "category": "special",
        "muscle": "biceps",
        "name": "Standing Dumbbell Bicep Curl",
        "prescription": "3 Sets x 8–12 Reps Each Arm | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 30, 45, 65],
        "description": (
            "Stand tall in the open floor area with your elbow pinned tight to your side and "
            "palm facing forward. Curl the dumbbell up smoothly without swinging your torso, "
            "squeeze at the top, and lower under control."
        ),
        "video_url": "https://www.youtube.com/watch?v=M7ncFUo09eI",
        "video_id": "M7ncFUo09eI",
        "min_e1rm": 9.0,
        "max_e1rm": 135.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "biceps_hammer_curl",
        "category": "special",
        "muscle": "biceps",
        "name": "Dumbbell Hammer Curl",
        "prescription": "3 Sets x 8–12 Reps Each Arm | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 35, 50, 70],
        "description": (
            "Hold the dumbbell with your palm facing inward toward your body (thumb pointing up) "
            "and your elbow locked at your side. Curl straight up toward your shoulder and lower "
            "slowly—building both bicep thickness and outer forearm strength."
        ),
        "video_url": "https://www.youtube.com/watch?v=BRVDS6HVR9Q",
        "video_id": "BRVDS6HVR9Q",
        "min_e1rm": 10.0,
        "max_e1rm": 148.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "biceps_preacher_curl",
        "category": "special",
        "muscle": "biceps",
        "name": "Carpet Shin-Braced Preacher Curl",
        "prescription": "3 Sets x 10–12 Reps Each Arm | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 30, 45, 60],
        "description": (
            "Sit low on the carpet with one knee bent and your foot flat on the floor. Brace "
            "the back of your working upper arm flat against your shin/knee, lower smoothly "
            "until your arm is nearly straight without locking out hard, and curl back up."
        ),
        "video_url": "https://www.youtube.com/watch?v=RT5LFzBUvno",
        "video_id": "RT5LFzBUvno",
        "min_e1rm": 8.0,
        "max_e1rm": 122.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },

    # ===================== FOREARMS (6) =====================
    {
        "id": "forearms_finger_curls",
        "category": "special",
        "muscle": "forearms",
        "name": "1. Finger Curls",
        "prescription": "3 Sets x 12–15 Reps Each | 45s Rest",
        "default_sets": 3,
        "default_reps": 15,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 35, 50, 75],
        "description": (
            "Sit in your desk chair with your forearm braced on your thigh, palm facing up. "
            "Let the dumbbell roll down to your fingertips, then curl your fingers and wrist "
            "all the way up under control."
        ),
        "video_url": "https://www.youtube.com/watch?v=sKXqNO2KQp8",
        "video_id": "sKXqNO2KQp8",
        "min_e1rm": 10.0,
        "max_e1rm": 150.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "forearms_reverse_wrist_curls",
        "category": "special",
        "muscle": "forearms",
        "name": "2. Reverse Wrist Curls",
        "prescription": "3 Sets x 12–15 Reps Each | 45s Rest",
        "default_sets": 3,
        "default_reps": 14,
        "default_weight": 8,
        "suggested_weights": [5, 8, 10, 15, 25, 35],
        "description": (
            "Sit in your desk chair with your forearm braced on your thigh, palm facing down "
            "with 5–10 lbs. Pull your knuckles upward toward the ceiling and lower smoothly."
        ),
        "video_url": "https://www.youtube.com/watch?v=sKXqNO2KQp8",
        "video_id": "sKXqNO2KQp8",
        "min_e1rm": 5.0,
        "max_e1rm": 75.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "forearms_ulnar_deviation",
        "category": "special",
        "muscle": "forearms",
        "name": "3. Ulnar Deviation",
        "prescription": "3 Sets x 12–15 Reps Each | 45s Rest",
        "default_sets": 3,
        "default_reps": 14,
        "default_weight": 10,
        "suggested_weights": [5, 10, 15, 25, 35, 50],
        "description": (
            "Stand in a slight squat/hinge with your back flat. Hold the dumbbell at your side "
            "and push/tilt your wrist backward behind you, isolating the ulnar side of your forearm."
        ),
        "video_url": "https://www.youtube.com/watch?v=6eAuMx5M0ho",
        "video_id": "6eAuMx5M0ho",
        "min_e1rm": 6.0,
        "max_e1rm": 92.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "forearms_radial_deviation",
        "category": "special",
        "muscle": "forearms",
        "name": "4. Radial Deviation",
        "prescription": "3 Sets x 12–15 Reps Each | 45s Rest",
        "default_sets": 3,
        "default_reps": 14,
        "default_weight": 10,
        "suggested_weights": [5, 10, 15, 25, 35, 45],
        "description": (
            "Stand tall holding one end of the dumbbell in front of your body and tilt the "
            "thumb side upward, strengthening wrist stability and radial forearm muscles."
        ),
        "video_url": "https://www.youtube.com/watch?v=6eAuMx5M0ho",
        "video_id": "6eAuMx5M0ho",
        "min_e1rm": 6.0,
        "max_e1rm": 85.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "forearms_wrist_rotations",
        "category": "special",
        "muscle": "forearms",
        "name": "5. Wrist Rotations",
        "prescription": "3 Sets x 10–15 Reps Each | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 8,
        "suggested_weights": [5, 8, 10, 15, 25, 35],
        "description": (
            "Sit in your chair with your forearm braced on your thigh, holding one end of a "
            "light dumbbell like a hammer, and rotate your palm all the way up and down under control."
        ),
        "video_url": "https://www.youtube.com/watch?v=sKXqNO2KQp8",
        "video_id": "sKXqNO2KQp8",
        "min_e1rm": 5.0,
        "max_e1rm": 70.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "forearms_reverse_curls",
        "category": "special",
        "muscle": "forearms",
        "name": "6. Reverse Dumbbell Curls",
        "prescription": "3 Sets x 10–15 Reps Each | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 12.5,
        "suggested_weights": [10, 15, 20, 30, 45, 60],
        "description": (
            "Stand tall with palms facing down (overhand grip) and elbows pinned to your sides. "
            "Curl the dumbbells up toward your shoulders and lower slowly to hit the brachioradialis "
            "and upper forearms."
        ),
        "video_url": "https://www.youtube.com/watch?v=sKXqNO2KQp8",
        "video_id": "sKXqNO2KQp8",
        "min_e1rm": 8.0,
        "max_e1rm": 110.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },

    # ===================== SHOULDERS (3) =====================
    {
        "id": "shoulders_overhead_press",
        "category": "special",
        "muscle": "shoulders",
        "name": "Seated Single-Arm Overhead Press",
        "prescription": "3 Sets x 8–12 Reps Each Arm | 60s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 15,
        "suggested_weights": [10, 15, 20, 35, 55, 75],
        "description": (
            "Sit upright in your desk chair (clear of the ceiling fan) with your abs tight and "
            "a 15–20 lb dumbbell at shoulder height. Press straight overhead until your arm locks "
            "out, then lower under control."
        ),
        "video_url": "https://www.youtube.com/watch?v=OLePvpxQEGk",
        "video_id": "OLePvpxQEGk",
        "min_e1rm": 10.0,
        "max_e1rm": 155.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "shoulders_lateral_raise",
        "category": "special",
        "muscle": "shoulders",
        "name": "Seated Dumbbell Lateral Raise",
        "prescription": "3 Sets x 10–15 Reps Each Arm | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 10,
        "suggested_weights": [5, 10, 15, 20, 30, 45],
        "description": (
            "Sit upright in your desk chair with a light dumbbell (5–10 lbs) at your side—sitting "
            "stops you from swinging your body. Raise the weight out to your side to shoulder "
            "height, leading with your elbow, and lower slowly."
        ),
        "video_url": "https://www.youtube.com/watch?v=QbDNpyucYGc",
        "video_id": "QbDNpyucYGc",
        "min_e1rm": 6.0,
        "max_e1rm": 88.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },
    {
        "id": "shoulders_front_raise",
        "category": "special",
        "muscle": "shoulders",
        "name": "Standing Front Raise",
        "prescription": "3 Sets x 10–12 Reps Each Arm | 45s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 10,
        "suggested_weights": [5, 10, 15, 25, 35, 50],
        "description": (
            "Stand in your open carpet space with a 5–10 lb dumbbell in front of your thigh, "
            "palm down. Raise the weight straight out in front of you to shoulder height without "
            "leaning back, then lower smoothly."
        ),
        "video_url": "https://www.youtube.com/watch?v=xDt3VzkSsl8",
        "video_id": "xDt3VzkSsl8",
        "min_e1rm": 6.5,
        "max_e1rm": 95.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": True,
    },

    # ===================== LEGS (3) =====================
    {
        "id": "legs_goblet_squat",
        "category": "special",
        "muscle": "legs",
        "name": "Carpet Goblet Squat",
        "prescription": "3 Sets x 10–15 Reps | 60s Rest",
        "default_sets": 3,
        "default_reps": 12,
        "default_weight": 20,
        "suggested_weights": [0, 15, 25, 45, 70, 100],
        "description": (
            "Stand in the middle of the carpet holding a 15–25 lb dumbbell vertically against "
            "your chest with both hands. Sit your hips back and down as deep as feels comfortable, "
            "then drive through your heels to stand back up."
        ),
        "video_url": "https://www.youtube.com/watch?v=lRYBbchqxtI",
        "video_id": "lRYBbchqxtI",
        "min_e1rm": 55.0,
        "max_e1rm": 360.0,
        "bw_factor": 0.25,
        "allow_zero_weight": True,
        "weight_label": "Dumbbell Weight (lbs)",
        "per_side": False,
    },
    {
        "id": "legs_glute_bridge",
        "category": "special",
        "muscle": "legs",
        "name": "Carpet Dumbbell Glute Bridge",
        "prescription": "3 Sets x 12–15 Reps | 45s Rest",
        "default_sets": 3,
        "default_reps": 15,
        "default_weight": 20,
        "suggested_weights": [0, 15, 25, 45, 75, 110],
        "description": (
            "Lie flat on your back on the carpet with your knees bent, feet flat on the floor, "
            "and a 15–25 lb dumbbell resting across your hips (hold it steady with both hands). "
            "Drive through your heels to lift your hips until your body forms a straight line "
            "from shoulders to knees, squeeze at the top, and lower down."
        ),
        "video_url": "https://www.youtube.com/watch?v=PSMW7iSi2BU",
        "video_id": "PSMW7iSi2BU",
        "min_e1rm": 48.0,
        "max_e1rm": 350.0,
        "bw_factor": 0.20,
        "allow_zero_weight": True,
        "weight_label": "Dumbbell Weight (lbs)",
        "per_side": False,
    },
    {
        "id": "legs_calf_raise",
        "category": "special",
        "muscle": "legs",
        "name": "Standing Dumbbell Calf Raise",
        "prescription": "3 Sets x 15–20 Reps | 45s Rest",
        "default_sets": 3,
        "default_reps": 18,
        "default_weight": 25,
        "suggested_weights": [0, 15, 25, 45, 70, 100],
        "description": (
            "Stand tall on the carpet holding the 25 lb dumbbell in one hand (you can lightly "
            "touch the wall or desk with your free hand if needed). Push straight up onto your "
            "tiptoes as high as possible, pause 1 second at the top, and lower your heels slowly "
            "to the floor."
        ),
        "video_url": "https://www.youtube.com/watch?v=ADITZCcUyVo",
        "video_id": "ADITZCcUyVo",
        "min_e1rm": 65.0,
        "max_e1rm": 370.0,
        "bw_factor": 0.30,
        "allow_zero_weight": True,
        "weight_label": "Dumbbell Weight (lbs)",
        "per_side": False,
    },

    # =========================================================================
    # CATEGORY 2: NATURAL (Bodyweight Staples — Push-Ups & Sit-Ups)
    # =========================================================================
    {
        "id": "natural_pushups",
        "category": "natural",
        "muscle": "chest",
        "name": "Push-Ups",
        "prescription": "Max Clean Reps or Weighted Sets | 60–90s Rest",
        "default_sets": 3,
        "default_reps": 15,
        "default_weight": 0,
        "suggested_weights": [0, 15, 25, 45, 70, 90],
        "description": (
            "Hands slightly wider than shoulder-width, core braced, body in a straight rigid line "
            "from head to heels. Lower your chest all the way down until it nearly touches the "
            "floor, then press back up to full lockout. Leave weight at 0 for pure bodyweight, or "
            "add vest/plate weight to push into Diamond & Prismatic."
        ),
        "video_url": "https://www.youtube.com/watch?v=IODxDxX7oi4",
        "video_id": "IODxDxX7oi4",
        "scoring_mode": "natural_reps",
        "min_e1rm": 6.0,
        "max_e1rm": 175.0,
        "bw_factor": 0.64,
        "allow_zero_weight": True,
        "weight_label": "Added Weight (0 for bodyweight)",
        "per_side": False,
    },
    {
        "id": "natural_situps",
        "category": "natural",
        "muscle": "abs",
        "name": "Sit-Ups",
        "prescription": "Max Clean Reps or Weighted Sets | 45–60s Rest",
        "default_sets": 3,
        "default_reps": 20,
        "default_weight": 0,
        "suggested_weights": [0, 10, 20, 35, 45, 65],
        "description": (
            "Lie on your back with knees bent and feet planted. Brace your core, curl your torso "
            "all the way up toward your knees without jerking your neck, and lower back down under "
            "control. Leave weight at 0 for pure bodyweight or hold a plate/dumbbell on your chest."
        ),
        "video_url": "https://www.youtube.com/watch?v=1fbU_MkV7NE",
        "video_id": "1fbU_MkV7NE",
        "scoring_mode": "natural_reps",
        "min_e1rm": 10.0,
        "max_e1rm": 215.0,
        "bw_factor": 0.20,
        "allow_zero_weight": True,
        "weight_label": "Added Weight (0 for bodyweight)",
        "per_side": False,
    },
    {
        "id": "natural_pullups",
        "category": "natural",
        "muscle": "back",
        "name": "Pull-Ups",
        "prescription": "Max Clean Reps or Weighted Sets | 90s Rest",
        "default_sets": 3,
        "default_reps": 6,
        "default_weight": 0,
        "suggested_weights": [0, 10, 25, 45, 70, 90],
        "description": (
            "Grip the bar slightly wider than shoulder-width with palms facing away. Start from "
            "a full dead hang, pull your chest up until your chin clears the bar, and lower under "
            "full control. Leave weight at 0 for bodyweight or add a dip belt/backpack."
        ),
        "video_url": "https://www.youtube.com/watch?v=eGo4IYlbE5g",
        "video_id": "eGo4IYlbE5g",
        "scoring_mode": "natural_reps",
        "min_e1rm": 2.0,
        "max_e1rm": 62.0,
        "bw_factor": 1.0,
        "allow_zero_weight": True,
        "weight_label": "Added Weight (0 for bodyweight)",
        "per_side": False,
    },
    {
        "id": "natural_dips",
        "category": "natural",
        "muscle": "triceps",
        "name": "Bodyweight Dips",
        "prescription": "3–4 Sets x Max Clean Reps | 90s Rest",
        "default_sets": 3,
        "default_reps": 10,
        "default_weight": 0,
        "suggested_weights": [0, 15, 25, 45, 70, 100],
        "description": (
            "Support yourself on parallel bars or sturdy chairs/counters with arms locked out. "
            "Lower under control until your upper arms reach parallel, then press back up "
            "explosively. Add weight with a belt or backpack to push into higher ore tiers."
        ),
        "video_url": "https://www.youtube.com/watch?v=2z8JmcrW-As",
        "video_id": "2z8JmcrW-As",
        "scoring_mode": "natural_reps",
        "min_e1rm": 3.0,
        "max_e1rm": 90.0,
        "bw_factor": 0.90,
        "allow_zero_weight": True,
        "weight_label": "Added Weight (0 for bodyweight)",
        "per_side": False,
    },
    {
        "id": "natural_lunges",
        "category": "natural",
        "muscle": "legs",
        "name": "Bodyweight Lunges",
        "prescription": "3 Sets x 12–20 Reps Each Leg | 60s Rest",
        "default_sets": 3,
        "default_reps": 15,
        "default_weight": 0,
        "suggested_weights": [0, 15, 25, 40, 60, 80],
        "description": (
            "Step forward with one leg and lower your hips until both knees bend to about 90 "
            "degrees, keeping your torso tall. Push through your front heel to return to standing. "
            "Leave weight at 0 for bodyweight or hold dumbbells at your sides."
        ),
        "video_url": "https://www.youtube.com/watch?v=QOVaHwm-Q6U",
        "video_id": "QOVaHwm-Q6U",
        "scoring_mode": "natural_reps",
        "min_e1rm": 8.0,
        "max_e1rm": 165.0,
        "bw_factor": 0.55,
        "allow_zero_weight": True,
        "weight_label": "Added Weight (0 for bodyweight)",
        "per_side": True,
    },
    {
        "id": "natural_plank",
        "category": "natural",
        "muscle": "abs",
        "name": "Plank Hold (Seconds)",
        "prescription": "3 Sets x Max Seconds Held | 60s Rest",
        "default_sets": 3,
        "default_reps": 60,
        "default_weight": 0,
        "suggested_weights": [0, 10, 25, 45, 70, 90],
        "description": (
            "Brace your forearms on the carpet with elbows directly under your shoulders and "
            "your body in a rigid straight line. Enter the number of SECONDS held in the Reps "
            "box! Add a plate on your back to push into Ruby, Diamond, and Prismatic."
        ),
        "video_url": "https://www.youtube.com/watch?v=pSHjTRCQxIw",
        "video_id": "pSHjTRCQxIw",
        "scoring_mode": "natural_reps",
        "reps_label": "Seconds Held",
        "min_e1rm": 25.0,
        "max_e1rm": 520.0,
        "bw_factor": 0.35,
        "allow_zero_weight": True,
        "weight_label": "Added Weight (0 for bodyweight)",
        "per_side": False,
    },

    # =========================================================================
    # CATEGORY 3: POWERLIFTING (Squat, Deadlift, Bench Press)
    # =========================================================================
    {
        "id": "pl_bench",
        "category": "powerlifting",
        "muscle": "chest",
        "name": "Barbell Bench Press",
        "prescription": "3–5 Sets x 1–8 Reps | 2–3m Rest",
        "default_sets": 3,
        "default_reps": 5,
        "default_weight": 135,
        "suggested_weights": [95, 135, 185, 225, 275, 315],
        "description": (
            "Plant your feet firmly, retract and depress your shoulder blades into the bench, "
            "and grip the barbell slightly wider than shoulder-width. Lower the bar with control "
            "to your mid/lower chest, pause briefly, and drive explosively back to lockout."
        ),
        "video_url": "https://www.youtube.com/watch?v=rT7DgCr-3pg",
        "video_id": "rT7DgCr-3pg",
        "min_e1rm": 65.0,
        "max_e1rm": 405.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": False,
    },
    {
        "id": "pl_squat",
        "category": "powerlifting",
        "muscle": "legs",
        "name": "Barbell Back Squat",
        "prescription": "3–5 Sets x 1–8 Reps | 2–3m Rest",
        "default_sets": 3,
        "default_reps": 5,
        "default_weight": 135,
        "suggested_weights": [135, 185, 225, 315, 405, 495],
        "description": (
            "Set the barbell securely across your upper traps/rear delts, brace your core hard, "
            "and sit your hips back and down until your hip crease drops below parallel. Drive "
            "through your mid-foot to stand tall with full control."
        ),
        "video_url": "https://www.youtube.com/watch?v=ultWZbUMPL8",
        "video_id": "ultWZbUMPL8",
        "min_e1rm": 95.0,
        "max_e1rm": 565.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": False,
    },
    {
        "id": "pl_deadlift",
        "category": "powerlifting",
        "muscle": "back",
        "name": "Barbell Deadlift",
        "prescription": "3–5 Sets x 1–5 Reps | 2–4m Rest",
        "default_sets": 3,
        "default_reps": 5,
        "default_weight": 185,
        "suggested_weights": [135, 225, 315, 405, 495, 585],
        "description": (
            "Stand with the barbell over mid-foot, hinge at the hips, grip just outside your "
            "knees, pull the slack out of the bar with lats tight and chest proud, then push the "
            "floor away to lock out your hips and knees together."
        ),
        "video_url": "https://www.youtube.com/watch?v=op9kVnSso6Q",
        "video_id": "op9kVnSso6Q",
        "min_e1rm": 115.0,
        "max_e1rm": 655.0,
        "bw_factor": 0.0,
        "allow_zero_weight": False,
        "per_side": False,
    },
]

EXERCISES_BY_ID = {ex["id"]: ex for ex in EXERCISES}
MUSCLES_BY_ID = {m["id"]: m for m in MUSCLE_GROUPS}
CATEGORIES_BY_ID = {c["id"]: c for c in WORKOUT_CATEGORIES}
