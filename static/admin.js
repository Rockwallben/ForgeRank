/**
 * ForgeRank — Modular Admin Command Deck & Live Effects Runtime
 * Command Deck strictly restricted to @rockwallben (OWNER) & @tester999 (ADMIN).
 */

(() => {
  const DECK_PREFS_KEY = "forgerank_admin_deck_prefs_v1";

  const CATEGORIES = [
    { id: "accounts", icon: "🛡️", label: "Accounts & Mod" },
    { id: "ranks", icon: "🧬", label: "Ranks & Body" },
    { id: "workouts", icon: "🏋️", label: "Workouts & PRs" },
    { id: "pass", icon: "🎟️", label: "Pass & Shop" },
    { id: "social", icon: "💬", label: "Social & Cast" },
    { id: "dev", icon: "⚙️", label: "Dev & System" },
    { id: "chaos", icon: "🌈", label: "Body Chaos" },
    { id: "audio", icon: "🔊", label: "Audio & Goggins" },
    { id: "trolls", icon: "💥", label: "UI, Profile & Events" },
  ];

  // Every single command from Part 2 with its custom Live Config Drawer controls
  const COMMANDS = [
    // 1. Accounts & Moderation
    { id: "inspect_player", cat: "accounts", name: "Inspect Player", desc: "Full read-only snapshot of stats, streaks, PRs, inventory, timers & recovery.", fields: [] },
    { id: "warn_player", cat: "accounts", name: "Warn Player", desc: "Send private warning popup with custom reason & record in mod log.", fields: ["text"] },
    { id: "mute_player", cat: "accounts", name: "Mute / Unmute Player", desc: "Block DMs & profile edits for custom duration (or toggle off).", fields: ["duration", "toggle_off"] },
    { id: "ban_player", cat: "accounts", name: "Ban / Unban Player", desc: "Suspend an account with custom reason & duration, or lift ban.", fields: ["text", "duration", "toggle_off"] },
    { id: "reset_pfp", cat: "accounts", name: "Reset Profile Picture", desc: "Clear target's uploaded photo back to default rank emblem.", fields: [] },
    { id: "force_rename", cat: "accounts", name: "Force Rename", desc: "Change target player's @username to a new handle.", fields: ["text"] },
    { id: "view_flagged", cat: "accounts", name: "View Flagged Accounts", desc: "Show accounts flagged for suspicious PR jumps or reports.", fields: [] },
    { id: "view_logs", cat: "accounts", name: "View Admin Logs", desc: "Display full audit feed of recent admin commands.", fields: [] },

    // 2. Ranks & Bodygraph
    { id: "set_muscle_rank", cat: "ranks", name: "Set Muscle Rank", desc: "Set chosen muscle(s) or All 8 straight to any rank & sub-tier.", fields: ["rank", "muscles"] },
    { id: "add_xp", cat: "ranks", name: "Add XP", desc: "Grant custom amount of raw RPG / Battle Pass XP.", fields: ["amount"] },
    { id: "reset_ranks", cat: "ranks", name: "Reset Ranks", desc: "Wipe chosen muscle(s) or all 8 back to Feather/Unranked.", fields: ["muscles"] },
    { id: "instant_fresh", cat: "ranks", name: "Instant Fresh", desc: "Clear Recovering status on chosen muscle(s) → Fresh.", fields: ["muscles"] },
    { id: "set_recovery_timer", cat: "ranks", name: "Set Recovery Timer", desc: "Assign custom recovery hours to chosen muscle(s).", fields: ["muscles", "amount"] },
    { id: "preview_rank_fx", cat: "ranks", name: "Preview Rank FX", desc: "Play any rank's emblem, gradient & celebration locally.", fields: ["rank", "dry_run"] },

    // 3. Workouts, PRs & Scaling
    { id: "set_1rm_pr", cat: "workouts", name: "Set 1-Rep Max PR", desc: "Set Powerlifting PR (Bench, Squat, Deadlift) to exact weight.", fields: ["exercise", "weight"] },
    { id: "inject_set", cat: "workouts", name: "Inject / Log Set", desc: "Log custom exercise, weight & reps for target player.", fields: ["exercise", "weight", "reps"] },
    { id: "delete_latest_set", cat: "workouts", name: "Delete Set", desc: "Remove target's latest glitched/invalid set & roll back impact.", fields: [] },
    { id: "recalculate_ranks", cat: "workouts", name: "Recalculate Ranks", desc: "Clear manual overrides & force full rank-math recalculation.", fields: [] },
    { id: "override_player_stats", cat: "workouts", name: "Override Player Stats", desc: "Edit target's age or bodyweight to test scaling math.", fields: ["age", "bodyweight"] },
    { id: "add_global_exercise", cat: "workouts", name: "Add Global Exercise", desc: "Create a new exercise for all players in any category.", fields: ["text", "category", "muscles"] },

    // 4. Battle Pass, Quests & Streak Shop
    { id: "set_streak_days", cat: "pass", name: "Set Streak Days", desc: "Set target's Streak Days balance to any exact number.", fields: ["amount"] },
    { id: "adjust_streak_days", cat: "pass", name: "Add / Subtract Streak Days", desc: "Increase or decrease target's Streak Days by custom amount.", fields: ["amount"] },
    { id: "set_battle_pass_tier", cat: "pass", name: "Set Battle Pass Tier", desc: "Boost target directly to any Battle Pass tier (1–25).", fields: ["amount"] },
    { id: "complete_daily_quest", cat: "pass", name: "Complete Daily Quest", desc: "Complete all active Daily Quests & grant +350 XP.", fields: [] },
    { id: "unlock_achievement", cat: "pass", name: "Unlock Achievement", desc: "Grant any specific achievement directly to target.", fields: ["text"] },
    { id: "grant_inventory_item", cat: "pass", name: "Grant Inventory Item", desc: "Grant any Title, Frame, Quote Card, or Set Sound.", fields: ["item_type", "item_id"] },
    { id: "revoke_inventory_item", cat: "pass", name: "Revoke Inventory Item", desc: "Remove an admin-granted item from target's Inventory.", fields: ["item_type", "item_id"] },
    { id: "admin_gift_bundle", cat: "pass", name: "Gift Bundle", desc: "Deliver Exclusive David Goggins Bundle + gift notification.", fields: ["bundle"] },

    // 5. Social & Broadcasts
    { id: "global_announcement", cat: "social", name: "Global Announcement", desc: "Broadcast a custom banner across every active user's screen.", fields: ["text", "duration"] },
    { id: "send_system_dm", cat: "social", name: "Send System DM", desc: "Send official [SYSTEM] message into target's DMs.", fields: ["text"] },
    { id: "clear_dm_thread", cat: "social", name: "Clear DM Thread", desc: "Wipe DM conversation between target & 2nd @username.", fields: ["other_user"] },
    { id: "force_friend", cat: "social", name: "Force Friend / Unfriend", desc: "Connect or disconnect target & 2nd @username as friends.", fields: ["other_user", "toggle_off"] },
    { id: "refresh_player_card", cat: "social", name: "Refresh Player Card", desc: "Export fresh PNG Player Card after edits.", fields: [] },

    // 6. Dev & System
    { id: "simulate_rank_math", cat: "dev", name: "Simulate Rank Math", desc: "Dry-run rank math with custom age, BW, exercise, weight & reps.", fields: ["exercise", "weight", "reps", "age", "bodyweight"] },
    { id: "xp_multiplier_event", cat: "dev", name: "XP Multiplier Event", desc: "Turn on server-wide 2x–10x XP multiplier for custom duration.", fields: ["intensity", "duration", "toggle_off"] },
    { id: "maintenance_lock", cat: "dev", name: "Maintenance Lock", desc: "Toggle maintenance mode (blocks non-admin set logging).", fields: ["text", "toggle_off"] },
    { id: "export_snapshot", cat: "dev", name: "Export Player Snapshot", desc: "Copy target's full JSON save data to your clipboard.", fields: [] },
    { id: "wipe_user_account", cat: "dev", name: "Wipe User Account", desc: "Hard-reset target account back to brand new (confirm required).", fields: [] },

    // 7. Bodygraph & Rank Chaos
    { id: "fake_custom_rank", cat: "chaos", name: "Fake Custom Rank", desc: "Temporarily light up target's muscle(s) as any rank/sub-tier.", fields: ["rank", "muscles", "duration", "dry_run"] },
    { id: "reverse_bodygraph", cat: "chaos", name: "Reverse Bodygraph", desc: "Flip target's muscle ranks upside down (strongest ↔ weakest).", fields: ["duration", "dry_run"] },
    { id: "rgb_disco_body", cat: "chaos", name: "RGB Disco Body", desc: "Cycle chosen muscles rapidly through rank gradients.", fields: ["muscles", "intensity", "duration", "dry_run"] },
    { id: "soreness_prank", cat: "chaos", name: "Soreness Prank", desc: "Show fake 'Recovering' red soreness on chosen muscles.", fields: ["muscles", "text", "duration", "dry_run"] },
    { id: "one_muscle_giant", cat: "chaos", name: "One Muscle Giant", desc: "Make 1 muscle glow high-tier while others drop low-tier.", fields: ["rank", "muscles", "duration", "dry_run"] },
    { id: "force_rank_animation", cat: "chaos", name: "Force Rank Animation", desc: "Fire full-screen rank-up celebration on target's screen.", fields: ["rank", "text", "dry_run"] },
    { id: "gravity_crush", cat: "chaos", name: "Gravity Crush", desc: "Temporarily show heavy gravity multiplier banner & HUD.", fields: ["intensity", "duration", "dry_run"] },

    // 8. Audio & Goggins Abuse
    { id: "goggins_jumpscare", cat: "audio", name: "Goggins Jumpscare", desc: "Blast 'THEY DON'T KNOW ME SON!' + screen flash + quote!", fields: ["text", "color", "intensity", "dry_run"] },
    { id: "quote_card_spam", cat: "audio", name: "Quote Card Spam", desc: "Flood target's screen with floating dismissible quote cards.", fields: ["text", "intensity", "dry_run"] },
    { id: "replace_every_sound", cat: "audio", name: "Replace Every Sound", desc: "Override target's set/UI sounds with Goggins clip temporarily.", fields: ["duration", "dry_run"] },
    { id: "forced_soundboard", cat: "audio", name: "Forced Soundboard", desc: "Play chosen audio/fanfare immediately on target's device.", fields: ["sound_id", "intensity", "dry_run"] },
    { id: "mute_everything_troll", cat: "audio", name: "Mute Everything Troll", desc: "Temporarily mute target's audio effects.", fields: ["duration", "dry_run"] },

    // 9. Screen, UI Trolls, Profile Pranks & Server-Wide Events
    { id: "flashbang", cat: "trolls", name: "Flashbang", desc: "Flash target's screen with chosen color or Champion gold.", fields: ["color", "duration", "dry_run"] },
    { id: "upside_down_app", cat: "trolls", name: "Upside-Down App", desc: "Flip the entire ForgeRank UI upside down for target.", fields: ["duration", "dry_run"] },
    { id: "shaky_screen", cat: "trolls", name: "Shaky Screen", desc: "Trigger earthquake screen-shake on target's screen.", fields: ["intensity", "duration", "dry_run"] },
    { id: "confetti_bomb", cat: "trolls", name: "Confetti & Emblem Bomb", desc: "Drop a wave of confetti & rank emblems over target's screen.", fields: ["rank", "intensity", "duration", "dry_run"] },
    { id: "fake_ban_screen", cat: "trolls", name: "Fake Ban Screen", desc: "Dramatic fake ban popup (e.g. 'BANNED FOR SKIPPING LEG DAY').", fields: ["text", "duration", "dry_run"] },
    { id: "custom_shame_stamp", cat: "trolls", name: "Custom Shame Stamp", desc: "Slap a glowing badge ('SKIPPED LEGS') across target's screen.", fields: ["text", "duration", "dry_run"] },
    { id: "cursor_trails", cat: "trolls", name: "Cursor Trails", desc: "Make dumbbells or rank emblems trail behind target's cursor.", fields: ["text", "duration", "dry_run"] },
    { id: "silly_title_swap", cat: "trolls", name: "Silly Title Swap", desc: "Temporarily replace target's displayed title with custom text.", fields: ["text", "duration", "dry_run"] },
    { id: "swap_profiles", cat: "trolls", name: "Swap Two Profiles", desc: "Swap Bodygraphs & stats between target and 2nd @username.", fields: ["other_user", "duration"] },
    { id: "fake_character_dm", cat: "trolls", name: "Fake Character DM", desc: "Drop a realistic fake DM popup from David Goggins or custom.", fields: ["other_user", "text"] },
    { id: "fake_gift_popup", cat: "trolls", name: "Fake Gift Popup", desc: "Realistic bundle gift popup that reveals your troll message on Claim!", fields: ["text", "dry_run"] },
    { id: "global_spotlight", cat: "trolls", name: "Global Spotlight", desc: "Pin target's Player Card onto every online user's screen.", fields: ["text", "duration"] },
    { id: "themed_fever_event", cat: "trolls", name: "Themed Fever Event", desc: "Server-wide rank theme + custom XP multiplier event.", fields: ["rank", "intensity", "text", "duration"] },
    { id: "emblem_rain", cat: "trolls", name: "Emblem Rain / Meteor Shower", desc: "Rain chosen rank emblems across every online player's screen.", fields: ["rank", "intensity", "duration", "dry_run"] },
    { id: "grind_bonus_event", cat: "trolls", name: "Grind Bonus Event", desc: "Crank consistency grind bonus up by custom multiplier.", fields: ["intensity", "duration"] },
    { id: "free_streak_rain", cat: "trolls", name: "Free Streak Rain", desc: "Drop free Streak Days into every account with celebration banner!", fields: ["amount"] },
    { id: "bundle_trial_event", cat: "trolls", name: "Everyone Gets Bundle Trial", desc: "Unlock temporary David Goggins Bundle trial for everyone!", fields: ["bundle", "duration"] },
    { id: "global_pr_hype_siren", cat: "trolls", name: "Global PR Hype Siren", desc: "Enable server-wide hype siren on 1RM PRs.", fields: ["duration"] },
    { id: "boss_quest_drop", cat: "trolls", name: "Boss Quest Drop", desc: "Launch a limited-time global Boss Quest banner & reward.", fields: ["text", "amount", "duration"] },
    { id: "chaos_mode", cat: "trolls", name: "Chaos Mode", desc: "Fire random harmless pranks every X seconds across server!", fields: ["amount", "duration", "toggle_off"] },
  ];

  /* ==========================================================================
     LIVE CLIENT EFFECTS RUNTIME (runs for ALL users so pranks/events work live!)
     ========================================================================== */
  const ForgeLiveEffects = (() => {
    let pollTimer = null;
    let discoTimer = null;
    let chaosTimer = null;
    let cursorHandler = null;
    const seenOneShots = new Set();
    let activeEffects = [];
    let activeEvents = {};

    function esc(s) {
      return String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    }

    function playFlashbang(color = "#ffffff", durSec = 2) {
      const el = document.createElement("div");
      el.className = "fx-flashbang";
      el.style.background = color || "#ffffff";
      document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = "0.96"; });
      setTimeout(() => {
        el.style.opacity = "0";
        setTimeout(() => el.remove(), 900);
      }, Math.min(4000, Math.max(450, (durSec || 1.5) * 350)));
    }

    function spawnFallingRain(oreId = "universal", density = 24, durSec = 5) {
      const count = Math.min(60, Math.max(10, Math.round(density)));
      const iconHtml = window.ForgeBodygraph ? window.ForgeBodygraph.getOreIcon(oreId) : "⭐";
      for (let i = 0; i < count; i++) {
        const node = document.createElement("div");
        node.className = "fx-falling-item";
        node.style.left = `${Math.random() * 96}vw`;
        node.style.width = `${22 + Math.random() * 18}px`;
        node.style.animationDuration = `${2.2 + Math.random() * 2.5}s`;
        node.style.animationDelay = `${Math.random() * Math.min(3, durSec * 0.4)}s`;
        node.innerHTML = i % 3 === 0 ? "🎉" : iconHtml;
        document.body.appendChild(node);
        setTimeout(() => node.remove(), 6000);
      }
    }

    function spawnQuoteSpam(text, count = 6) {
      const n = Math.min(14, Math.max(2, Math.round(count)));
      const msg = text || "WHO'S GONNA CARRY THE BOATS?! THEY DON'T KNOW ME SON!";
      for (let i = 0; i < n; i++) {
        const card = document.createElement("div");
        card.className = "fx-floating-quote";
        card.style.left = `${8 + Math.random() * 68}vw`;
        card.style.top = `${10 + Math.random() * 68}vh`;
        card.innerHTML = `<div style="font-size:0.7rem;color:#f0abfc;margin-bottom:4px;">TAP TO DISMISS</div>"${esc(msg)}"`;
        card.addEventListener("click", () => card.remove());
        document.body.appendChild(card);
        setTimeout(() => card.remove(), 18000);
      }
    }

    function showFakeBan(reason, seconds = 8) {
      const existing = document.getElementById("fx-fake-ban");
      if (existing) existing.remove();
      let left = Math.min(30, Math.max(3, Math.round(seconds)));
      const wrap = document.createElement("div");
      wrap.id = "fx-fake-ban";
      wrap.className = "fx-fake-ban-overlay";
      wrap.innerHTML = `
        <div class="fx-fake-ban-card">
          <div style="font-size:2.4rem;">🔨</div>
          <h2 style="margin:8px 0 6px;color:#fda4af;font-size:1.5rem;">ACCOUNT BANNED</h2>
          <p style="color:#fff;font-weight:700;margin:0 0 12px;">${esc(reason || "BANNED FOR SKIPPING LEG DAY")}</p>
          <p id="fx-ban-cd" style="color:#9aa7bd;font-size:0.86rem;">Dismissing in ${left}s... (just a prank lol)</p>
        </div>
      `;
      document.body.appendChild(wrap);
      const iv = setInterval(() => {
        left -= 1;
        const cd = document.getElementById("fx-ban-cd");
        if (left <= 0) {
          clearInterval(iv);
          wrap.remove();
        } else if (cd) {
          cd.textContent = `Dismissing in ${left}s... (just a prank lol)`;
        }
      }, 1000);
    }

    function showFakeGift(trollText) {
      const wrap = document.createElement("div");
      wrap.className = "fx-fake-ban-overlay";
      wrap.innerHTML = `
        <div class="fx-fake-ban-card" style="border-color:#c084fc;background:#150c24;">
          <div style="font-size:2.4rem;">🎁</div>
          <h2 style="margin:8px 0 6px;color:#e9d5ff;">YOU RECEIVED A GIFT!</h2>
          <p id="fake-gift-body" style="color:#cbd5e6;margin:0 0 16px;">Someone gifted you the <strong>Exclusive David Goggins Bundle</strong>!</p>
          <button type="button" id="fake-gift-claim" class="primary-cta">Claim Gift!</button>
        </div>
      `;
      document.body.appendChild(wrap);
      wrap.querySelector("#fake-gift-claim").addEventListener("click", (e) => {
        if (e.target.dataset.trolled) {
          wrap.remove();
          return;
        }
        e.target.dataset.trolled = "1";
        e.target.textContent = "Close 😂";
        wrap.querySelector("#fake-gift-body").innerHTML = `<strong style="color:#f43f5e;font-size:1.05rem;">${esc(trollText || "GOTCHA! Now go do 20 push-ups! 💪")}</strong>`;
        window.ForgeSFX?.playAudioFile("/audio/goggins_son.mp3");
      });
    }

    function triggerOneShot(ef) {
      const p = ef.params || {};
      switch (ef.command) {
        case "warn_popup":
          alert(`⚠️ ForgeRank Moderator Warning (from @${p.admin || "admin"}):\n\n${p.text}`);
          break;
        case "fake_character_dm":
          if (window.ForgeSFX) window.ForgeSFX.playClaim();
          window.ForgeCelebration?.show({
            kicker: `NEW DM FROM ${(p.sender_name || "DAVID GOGGINS").toUpperCase()}`,
            title: p.sender_name || "David Goggins",
            subtitle: p.text || "WHO'S GONNA CARRY THE BOATS?!",
            oreId: "exclusive",
          });
          break;
        case "goggins_jumpscare":
          window.ForgeSFX?.playAudioFile("/audio/goggins_son.mp3");
          playFlashbang(p.color || "#ef4444", 1.5);
          window.ForgeCelebration?.show({
            kicker: "STAY HARD!!",
            title: "THEY DON'T KNOW ME SON!",
            subtitle: p.text || "WHO'S GONNA CARRY THE BOATS?!",
            oreId: "exclusive",
          });
          break;
        case "quote_card_spam":
          spawnQuoteSpam(p.text, Math.max(3, Math.round((p.intensity || 2) * 3)));
          break;
        case "forced_soundboard":
          if (p.sound_id === "goggins_son") window.ForgeSFX?.playAudioFile("/audio/goggins_son.mp3");
          else window.ForgeSFX?.playOreRankUp(p.rank_id || "universal");
          break;
        case "flashbang":
          playFlashbang(p.color || "#ffffff", p.duration_seconds || 2);
          break;
        case "confetti_bomb":
        case "emblem_rain":
          spawnFallingRain(p.rank_id || "universal", (p.intensity || 2) * 14, p.duration_seconds || 6);
          break;
        case "fake_ban_screen":
          showFakeBan(p.text, p.duration_seconds || 8);
          break;
        case "fake_gift_popup":
          showFakeGift(p.text);
          break;
        case "force_rank_animation":
        case "preview_rank_fx":
          window.ForgeSFX?.playOreRankUp(p.rank_id || "olympic");
          window.ForgeCelebration?.show({
            kicker: ef.command === "preview_rank_fx" ? "RANK FX PREVIEW" : "RANK UP!",
            title: `${(p.rank_id || "olympic").toUpperCase()} ${p.sub_tier || "I"}`,
            subtitle: p.text || "Forged with unstoppable strength!",
            oreId: p.rank_id || "olympic",
          });
          break;
      }
    }

    function applyContinuousEffects(effects, events) {
      const cmds = new Set(effects.map((e) => e.command));

      // Upside down & shaky screen
      document.body.classList.toggle("fx-upside-down", cmds.has("upside_down_app"));
      document.body.classList.toggle("fx-shaky", cmds.has("shaky_screen"));

      // Shame stamp
      const stampEf = effects.find((e) => e.command === "custom_shame_stamp");
      let stampEl = document.getElementById("fx-shame-stamp");
      if (stampEf) {
        if (!stampEl) {
          stampEl = document.createElement("div");
          stampEl.id = "fx-shame-stamp";
          stampEl.className = "fx-shame-stamp";
          document.body.appendChild(stampEl);
        }
        stampEl.textContent = stampEf.params?.text || "SKIPPED LEGS";
      } else if (stampEl) {
        stampEl.remove();
      }

      // Silly title swap
      const titleEf = effects.find((e) => e.command === "silly_title_swap");
      const titlePill = document.getElementById("header-title-pill");
      if (titleEf && titlePill) {
        titlePill.textContent = titleEf.params?.text || "Cardio Bunny";
      }

      // Cursor trails
      const trailEf = effects.find((e) => e.command === "cursor_trails");
      if (trailEf && !cursorHandler) {
        const iconTxt = trailEf.params?.text || "🏋️";
        let lastT = 0;
        cursorHandler = (e) => {
          const now = Date.now();
          if (now - lastT < 75) return;
          lastT = now;
          const sp = document.createElement("span");
          sp.className = "fx-cursor-trail";
          sp.textContent = iconTxt;
          sp.style.left = `${e.clientX}px`;
          sp.style.top = `${e.clientY}px`;
          document.body.appendChild(sp);
          setTimeout(() => sp.remove(), 700);
        };
        document.addEventListener("pointermove", cursorHandler);
      } else if (!trailEf && cursorHandler) {
        document.removeEventListener("pointermove", cursorHandler);
        cursorHandler = null;
      }

      // Bodygraph visual overrides (Fake Custom Rank, Reverse, One Muscle Giant, RGB Disco, Soreness Prank)
      const svg = document.getElementById("bodygraph-svg");
      if (svg) {
        const discoEf = effects.find((e) => e.command === "rgb_disco_body");
        if (discoEf && !discoTimer) {
          const ores = ["gold", "emerald", "ruby", "diamond", "prismatic", "olympic", "champion", "universal"];
          let step = 0;
          discoTimer = setInterval(() => {
            step += 1;
            svg.querySelectorAll(".muscle-region").forEach((el, idx) => {
              const ore = ores[(step + idx) % ores.length];
              el.setAttribute("fill", `url(#ore-fill-${ore})`);
            });
          }, Math.max(120, Math.round(600 / Math.max(1, discoEf.params?.intensity || 2))));
        } else if (!discoEf && discoTimer) {
          clearInterval(discoTimer);
          discoTimer = null;
        }

        const fakeRankEf = effects.find((e) => e.command === "fake_custom_rank");
        const giantEf = effects.find((e) => e.command === "one_muscle_giant");
        const soreEf = effects.find((e) => e.command === "soreness_prank");
        if (fakeRankEf) {
          const targetMuscles = new Set(fakeRankEf.params?.muscles || []);
          const ore = fakeRankEf.params?.rank_id || "universal";
          svg.querySelectorAll(".muscle-region").forEach((el) => {
            if (!targetMuscles.size || targetMuscles.has(el.dataset.muscle)) {
              el.setAttribute("fill", `url(#ore-fill-${ore})`);
            }
          });
        } else if (giantEf) {
          const focus = (giantEf.params?.muscles || ["biceps"])[0];
          const hiOre = giantEf.params?.rank_id || "universal";
          svg.querySelectorAll(".muscle-region").forEach((el) => {
            el.setAttribute("fill", `url(#ore-fill-${el.dataset.muscle === focus ? hiOre : "feather"})`);
          });
        } else if (soreEf) {
          const targetMuscles = new Set(soreEf.params?.muscles || []);
          svg.querySelectorAll(".muscle-region").forEach((el) => {
            if (!targetMuscles.size || targetMuscles.has(el.dataset.muscle)) {
              el.setAttribute("fill", "url(#ore-fill-ruby)");
            }
          });
        }
      }

      // Global Announcement / Boss Quest / XP Multiplier Banner
      const banner = document.getElementById("global-event-banner");
      if (banner) {
        const parts = [];
        if (events?.announcement?.text) parts.push(`📢 ${events.announcement.text}`);
        if (events?.themed_fever) parts.push(`🔥 ${events.themed_fever.title} (${events.themed_fever.multiplier}x XP)`);
        if (events?.xp_multiplier) parts.push(`⚡ ${events.xp_multiplier.multiplier}x XP EVENT ACTIVE`);
        if (events?.boss_quest) parts.push(`🐉 ${events.boss_quest.title}`);
        if (events?.bundle_trial) parts.push(`🎁 FREE BUNDLE TRIAL ACTIVE!`);
        if (parts.length) {
          banner.hidden = false;
          banner.textContent = parts.join("   •   ");
        } else {
          banner.hidden = true;
        }
      }

      // Global Spotlight floating card
      let spotEl = document.getElementById("fx-spotlight-toast");
      if (events?.spotlight) {
        const sp = events.spotlight;
        if (!spotEl) {
          spotEl = document.createElement("div");
          spotEl.id = "fx-spotlight-toast";
          spotEl.className = "fx-spotlight-toast";
          document.body.appendChild(spotEl);
        }
        spotEl.innerHTML = `
          <div style="font-size:0.7rem;font-weight:800;color:#fbbf24;letter-spacing:0.08em;">⭐ GLOBAL SPOTLIGHT</div>
          <div style="font-size:1rem;font-weight:900;color:#fff;margin-top:2px;">${esc(sp.display_name)} <span style="color:#57e2f8;font-size:0.8rem;">@${esc(sp.username)}</span></div>
          <div style="font-size:0.78rem;color:#cbd5e6;margin-top:3px;">Lv. ${sp.level} • ${esc(sp.overall_rank?.label || "")} • 🔥 ${sp.streak}d</div>
          <div style="font-size:0.76rem;color:#fde047;margin-top:4px;font-style:italic;">"${esc(sp.caption)}"</div>
        `;
      } else if (spotEl) {
        spotEl.remove();
      }

      // Chaos Mode random harmless ticks
      if (events?.chaos_mode && !chaosTimer) {
        const ivMs = Math.max(5000, (events.chaos_mode.interval || 20) * 1000);
        chaosTimer = setInterval(() => {
          const picks = [
            () => spawnFallingRain("universal", 18, 4),
            () => playFlashbang("#a855f7", 1),
            () => spawnQuoteSpam("CHAOS MODE! DO 10 PUSH-UPS RIGHT NOW!", 2),
          ];
          picks[Math.floor(Math.random() * picks.length)]();
        }, ivMs);
      } else if (!events?.chaos_mode && chaosTimer) {
        clearInterval(chaosTimer);
        chaosTimer = null;
      }
    }

    function applyPayload(data) {
      if (!data) return;
      activeEffects = data.effects || [];
      activeEvents = data.events || {};

      for (const ef of activeEffects) {
        if (ef.one_shot && !seenOneShots.has(ef.id)) {
          seenOneShots.add(ef.id);
          triggerOneShot(ef);
        }
      }
      applyContinuousEffects(activeEffects, activeEvents);
    }

    function runLocalPreview(effectObj) {
      if (!effectObj) return;
      if (
        [
          "goggins_jumpscare", "quote_card_spam", "forced_soundboard", "flashbang",
          "confetti_bomb", "emblem_rain", "fake_ban_screen", "fake_gift_popup",
          "force_rank_animation", "preview_rank_fx",
        ].includes(effectObj.command)
      ) {
        triggerOneShot(effectObj);
      } else {
        const tempList = [...activeEffects, effectObj];
        applyContinuousEffects(tempList, activeEvents);
        setTimeout(() => applyContinuousEffects(activeEffects, activeEvents), 7000);
      }
    }

    function start() {
      stop();
      const doPoll = async () => {
        try {
          const res = await fetch("/api/effects/poll");
          if (!res.ok) return;
          const data = await res.json();
          applyPayload(data);
        } catch {}
      };
      doPoll();
      pollTimer = setInterval(doPoll, 2500);
    }

    function stop() {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      if (discoTimer) { clearInterval(discoTimer); discoTimer = null; }
      if (chaosTimer) { clearInterval(chaosTimer); chaosTimer = null; }
      if (cursorHandler) { document.removeEventListener("pointermove", cursorHandler); cursorHandler = null; }
      document.body.classList.remove("fx-upside-down", "fx-shaky");
    }

    return { start, stop, applyPayload, runLocalPreview };
  })();

  /* ==========================================================================
     MODULAR ADMIN COMMAND DECK UI (ONLY @rockwallben & @tester999)
     ========================================================================== */
  const ForgeAdminDeck = (() => {
    let overview = null;
    let selectedCat = "accounts";
    let selectedCmdId = null;
    let searchQ = "";
    let selectedTarget = "@me";
    let selectedMuscles = ["chest", "back", "abs", "triceps", "biceps", "forearms", "shoulders", "legs"];
    let dryRunEnabled = false;
    let mounted = false;

    const defaultPrefs = {
      theme: "olympic",
      opacity: 94,
      blur: 16,
      accent: "#c084fc",
      sharp: false,
      windowMode: "full", // full | dock | mini
      viewMode: "tile",   // tile | list
      railCollapsed: false,
      inspectorOpen: true,
      clickSound: true,
      favorites: ["goggins_jumpscare", "set_muscle_rank", "global_announcement", "flashbang", "free_streak_rain"],
    };

    function loadPrefs() {
      try {
        return { ...defaultPrefs, ...JSON.parse(localStorage.getItem(DECK_PREFS_KEY) || "{}") };
      } catch {
        return { ...defaultPrefs };
      }
    }

    let prefs = loadPrefs();
    function savePrefs() {
      localStorage.setItem(DECK_PREFS_KEY, JSON.stringify(prefs));
    }

    function esc(s) {
      return String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    }

    async function api(url, opts = {}) {
      const r = await fetch(url, { headers: { "Content-Type": "application/json" }, ...opts });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Admin request failed");
      return d;
    }

    function applyDeckVisualPrefs() {
      const bd = document.getElementById("admin-deck-backdrop");
      if (!bd) return;
      bd.className = `admin-deck-backdrop deck-theme-${prefs.theme} mode-${prefs.windowMode}`;
      bd.style.setProperty("--deck-opacity", String((prefs.opacity || 94) / 100));
      bd.style.setProperty("--deck-blur", `${prefs.blur || 16}px`);
      bd.style.setProperty("--deck-radius", prefs.sharp ? "4px" : "20px");
      if (prefs.accent) bd.style.setProperty("--deck-accent", prefs.accent);

      const body = document.getElementById("deck-body");
      if (body) {
        body.classList.toggle("rail-collapsed", Boolean(prefs.railCollapsed));
        body.classList.toggle("inspector-hidden", !prefs.inspectorOpen);
      }
    }

    function mountDOM(role) {
      if (mounted) return;
      mounted = true;

      const wrap = document.createElement("div");
      wrap.id = "admin-deck-backdrop";
      wrap.className = "admin-deck-backdrop";
      wrap.hidden = true;
      wrap.innerHTML = `
        <div class="admin-deck" role="dialog" aria-label="ForgeRank Admin Command Deck">
          <!-- Top Command Strip -->
          <div class="deck-top-strip">
            <span class="deck-role-badge" id="deck-role-badge">${esc(role || "ADMIN")}</span>
            <input type="search" id="deck-search" class="deck-search" placeholder="Search 65+ admin commands..." />
            <select id="deck-target-select" class="deck-target-select" title="Target Picker"></select>
            <button type="button" class="deck-tool-btn" id="deck-rail-toggle" title="Collapse/Expand Left Rail">☰</button>
            <button type="button" class="deck-tool-btn" id="deck-view-toggle" title="Tile / List View">Tiles</button>
            <button type="button" class="deck-tool-btn" id="deck-mode-toggle" title="Full / Side Dock / Mini Pill">Full</button>
            <button type="button" class="deck-tool-btn" id="deck-inspector-toggle" title="Toggle Right Inspector">Inspector</button>
            <button type="button" class="deck-tool-btn" id="deck-theme-toggle" title="Deck Theme & Opacity">⚙</button>
            <button type="button" class="deck-tool-btn" id="deck-close-btn" title="Close Command Deck">✕</button>
          </div>

          <!-- Theme & Customization Drawer -->
          <div class="deck-settings-drawer" id="deck-settings-drawer" hidden>
            <div class="deck-set-item">
              <label>Theme:</label>
              <select id="dset-theme" class="cfg-input">
                <option value="obsidian">Obsidian Dark</option>
                <option value="olympic">Hollow Purple Olympic</option>
                <option value="champion">Solar Crown Champion</option>
                <option value="universal">Cosmic Supernova Universal</option>
                <option value="emerald">Emerald Matrix</option>
              </select>
            </div>
            <div class="deck-set-item">
              <label>Opacity:</label>
              <input type="range" id="dset-opacity" min="15" max="100" value="94" />
            </div>
            <div class="deck-set-item">
              <label>Blur:</label>
              <input type="range" id="dset-blur" min="0" max="28" value="16" />
            </div>
            <div class="deck-set-item">
              <label>Accent:</label>
              <input type="color" id="dset-accent" value="#c084fc" />
            </div>
            <label class="deck-set-item"><input type="checkbox" id="dset-sharp" /> Sharp Corners</label>
            <label class="deck-set-item"><input type="checkbox" id="dset-sound" checked /> Click SFX</label>
          </div>

          <!-- 3-Pane Body -->
          <div class="deck-body" id="deck-body">
            <aside class="deck-rail" id="deck-rail"></aside>
            <section class="deck-center">
              <div class="deck-cmd-scroll">
                <div class="deck-cmd-grid" id="deck-cmd-grid"></div>
              </div>
              <div class="deck-config-drawer" id="deck-config-drawer" hidden></div>
            </section>
            <aside class="deck-inspector" id="deck-inspector"></aside>
          </div>

          <!-- Bottom Quick Bar + Panic Stop All + Live Feed -->
          <div class="deck-bottom-bar">
            <div class="deck-favorites-bar" id="deck-favorites-bar"></div>
            <button type="button" class="panic-btn" id="deck-panic-btn">🛑 PANIC STOP ALL</button>
          </div>
          <div class="deck-live-feed" id="deck-live-feed">Ready — select a command above.</div>
        </div>
      `;
      document.body.appendChild(wrap);
      wireDeckEvents();
      applyDeckVisualPrefs();
    }

    function renderRail() {
      const rail = document.getElementById("deck-rail");
      rail.innerHTML = CATEGORIES.map(
        (c) => `
          <button type="button" class="rail-btn${selectedCat === c.id ? " active" : ""}" data-deck-cat="${c.id}" title="${esc(c.label)}">
            <span>${c.icon}</span>
            <span class="rail-label">${esc(c.label)}</span>
          </button>
        `
      ).join("");
    }

    function renderTargets() {
      const sel = document.getElementById("deck-target-select");
      const players = overview?.players || [];
      const opts = [
        `<option value="@me">@me (Yourself)</option>`,
        `<option value="@all">@all (Whole Server)</option>`,
        `<option value="@friends">@friends (Your Friends)</option>`,
      ].concat(
        players.map((p) => `<option value="@${esc(p.username)}">@${esc(p.username)} — ${esc(p.display_name)} (Lv.${p.level})</option>`)
      );
      sel.innerHTML = opts.join("");
      sel.value = selectedTarget;
    }

    function renderCommands() {
      const grid = document.getElementById("deck-cmd-grid");
      grid.className = `deck-cmd-grid${prefs.viewMode === "list" ? " view-list" : ""}`;
      const q = searchQ.trim().toLowerCase();
      const list = COMMANDS.filter((c) => {
        if (q) return c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q);
        return c.cat === selectedCat;
      });

      grid.innerHTML = list
        .map((c) => {
          const pinned = prefs.favorites.includes(c.id);
          return `
            <div class="cmd-card${selectedCmdId === c.id ? " is-selected" : ""}" data-select-cmd="${c.id}">
              <div class="cmd-card-head">
                <span class="cmd-card-name">${esc(c.name)}</span>
                <button type="button" class="pin-star-btn${pinned ? " is-pinned" : ""}" data-pin-cmd="${c.id}" title="Pin to Quick Bar">★</button>
              </div>
              <div class="cmd-card-desc">${esc(c.desc)}</div>
            </div>
          `;
        })
        .join("") || `<div style="color:#9aa7bd;padding:20px;">No commands match "${esc(searchQ)}".</div>`;
    }

    function renderFavorites() {
      const bar = document.getElementById("deck-favorites-bar");
      const pills = prefs.favorites
        .map((id) => COMMANDS.find((c) => c.id === id))
        .filter(Boolean)
        .map((c) => `<button type="button" class="fav-pill" data-select-cmd="${c.id}">⭐ ${esc(c.name)}</button>`)
        .join("");
      bar.innerHTML = pills || `<span style="font-size:0.74rem;color:#64748b;">Star (★) commands to pin them here for 1-click access</span>`;
    }

    function renderConfigDrawer() {
      const drawer = document.getElementById("deck-config-drawer");
      const cmd = COMMANDS.find((c) => c.id === selectedCmdId);
      if (!cmd) {
        drawer.hidden = true;
        return;
      }
      drawer.hidden = false;
      const f = new Set(cmd.fields || []);
      const ores = overview?.ores || [];
      const muscles = overview?.muscles || [];

      let controlsHtml = "";

      if (f.has("rank")) {
        controlsHtml += `
          <div class="cfg-field">
            <label>Rank (16 Tiers)</label>
            <select id="cfg-rank" class="cfg-input">
              ${ores.map((o) => `<option value="${o.id}"${o.id === "universal" ? " selected" : ""}>${o.order}. ${esc(o.name)}</option>`).join("")}
            </select>
          </div>
          <div class="cfg-field" style="max-width:110px;">
            <label>Sub-Tier</label>
            <select id="cfg-subtier" class="cfg-input">
              <option value="I">I</option><option value="II">II</option><option value="III" selected>III</option>
            </select>
          </div>`;
      }

      if (f.has("duration")) {
        controlsHtml += `
          <div class="cfg-field" style="max-width:110px;">
            <label>Duration</label>
            <input type="number" id="cfg-dur-val" class="cfg-input" value="20" min="1" max="999" />
          </div>
          <div class="cfg-field" style="max-width:145px;">
            <label>Unit</label>
            <select id="cfg-dur-unit" class="cfg-input">
              <option value="seconds" selected>Seconds</option>
              <option value="minutes">Minutes</option>
              <option value="hours">Hours</option>
              <option value="days">Days</option>
              <option value="until_off">Until Toggled Off</option>
            </select>
          </div>`;
      }

      if (f.has("intensity")) {
        controlsHtml += `
          <div class="cfg-field">
            <label>Intensity / Multiplier (<span id="cfg-int-val">2.0</span>x)</label>
            <input type="range" id="cfg-intensity" min="1" max="10" step="0.5" value="2" />
          </div>`;
      }

      if (f.has("amount")) {
        controlsHtml += `
          <div class="cfg-field" style="max-width:140px;">
            <label>Amount / Value</label>
            <input type="number" id="cfg-amount" class="cfg-input" value="14" />
          </div>`;
      }

      if (f.has("exercise")) {
        controlsHtml += `
          <div class="cfg-field">
            <label>Exercise</label>
            <select id="cfg-exercise" class="cfg-input">
              <option value="pl_bench">Barbell Bench Press</option>
              <option value="pl_squat">Barbell Back Squat</option>
              <option value="pl_deadlift">Barbell Deadlift</option>
              <option value="natural_pushups">Push-Ups</option>
              <option value="chest_floor_press">Single-Arm DB Floor Press</option>
              <option value="biceps_standing_curl">Standing DB Bicep Curl</option>
            </select>
          </div>`;
      }
      if (f.has("weight")) {
        controlsHtml += `<div class="cfg-field" style="max-width:120px;"><label>Weight (lbs)</label><input type="number" id="cfg-weight" class="cfg-input" value="225" /></div>`;
      }
      if (f.has("reps")) {
        controlsHtml += `<div class="cfg-field" style="max-width:100px;"><label>Reps</label><input type="number" id="cfg-reps" class="cfg-input" value="10" /></div>`;
      }
      if (f.has("age")) {
        controlsHtml += `<div class="cfg-field" style="max-width:100px;"><label>Age</label><input type="number" id="cfg-age" class="cfg-input" value="16" /></div>`;
      }
      if (f.has("bodyweight")) {
        controlsHtml += `<div class="cfg-field" style="max-width:120px;"><label>Bodyweight</label><input type="number" id="cfg-bw" class="cfg-input" value="155" /></div>`;
      }
      if (f.has("category")) {
        controlsHtml += `<div class="cfg-field"><label>Category</label><select id="cfg-category" class="cfg-input"><option value="special">Special Workout</option><option value="natural">Natural</option><option value="powerlifting">Powerlifting</option></select></div>`;
      }
      if (f.has("item_type")) {
        controlsHtml += `
          <div class="cfg-field"><label>Item Type</label>
            <select id="cfg-item-type" class="cfg-input">
              <option value="title">Title</option><option value="frame">Avatar Frame</option>
              <option value="card">Quote Card</option><option value="sound">Set Complete Sound</option>
            </select>
          </div>
          <div class="cfg-field"><label>Item</label>
            <select id="cfg-item-id" class="cfg-input">
              ${(overview?.titles || []).map((t) => `<option value="${t.id}">${esc(t.name)} (${t.rarity})</option>`).join("")}
            </select>
          </div>`;
      }
      if (f.has("bundle")) {
        controlsHtml += `<div class="cfg-field"><label>Bundle</label><select id="cfg-bundle" class="cfg-input"><option value="david_goggins_bundle">David Goggins Bundle (Exclusive)</option></select></div>`;
      }
      if (f.has("sound_id")) {
        controlsHtml += `<div class="cfg-field"><label>Sound Clip</label><select id="cfg-sound-id" class="cfg-input"><option value="goggins_son">They Don't Know Me Son!</option><option value="universal">Universal Cosmic Fanfare</option></select></div>`;
      }
      if (f.has("color")) {
        controlsHtml += `<div class="cfg-field" style="max-width:100px;"><label>Flash Color</label><input type="color" id="cfg-color" class="cfg-input" value="#ffffff" style="height:34px;padding:2px;" /></div>`;
      }
      if (f.has("other_user")) {
        controlsHtml += `<div class="cfg-field"><label>2nd @username / Sender Name</label><input type="text" id="cfg-other-user" class="cfg-input" placeholder="e.g. David Goggins or @username" /></div>`;
      }
      if (f.has("text")) {
        controlsHtml += `<div class="cfg-field" style="min-width:220px;"><label>Message / Reason / Text</label><input type="text" id="cfg-text" class="cfg-input" placeholder="Enter custom text..." /></div>`;
      }

      const musclesHtml = f.has("muscles")
        ? `
          <div class="cfg-field" style="flex-basis:100%;">
            <label>Muscles (Click to toggle — or All 8)</label>
            <div class="muscle-multi-chips">
              <button type="button" class="m-chip" id="cfg-all-muscles-btn">All 8</button>
              ${muscles.map((m) => `<button type="button" class="m-chip${selectedMuscles.includes(m.id) ? " active" : ""}" data-cfg-muscle="${m.id}">${esc(m.short)}</button>`).join("")}
            </div>
          </div>`
        : "";

      drawer.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:0.94rem;color:#fff;">⚡ ${esc(cmd.name)} <span style="color:var(--deck-accent);font-size:0.78rem;">→ ${esc(selectedTarget)}</span></strong>
          <span style="font-size:0.74rem;color:#9aa7bd;">${esc(cmd.desc)}</span>
        </div>
        <div class="cfg-row">${controlsHtml}${musclesHtml}</div>
        <div class="cfg-actions-bar">
          <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:0.78rem;">
            ${f.has("dry_run") ? `<label><input type="checkbox" id="cfg-dry-run" ${dryRunEnabled ? "checked" : ""}/> Dry Run (Preview on my screen only)</label>` : ""}
            ${f.has("toggle_off") ? `<label><input type="checkbox" id="cfg-toggle-off"/> Turn Off / Lift / Undo</label>` : ""}
          </div>
          <button type="button" class="deck-fire-btn" id="cfg-execute-btn">⚡ Execute Command</button>
        </div>
      `;

      const intSlider = document.getElementById("cfg-intensity");
      if (intSlider) {
        intSlider.addEventListener("input", () => {
          document.getElementById("cfg-int-val").textContent = Number(intSlider.value).toFixed(1);
        });
      }
      const itemTypeSel = document.getElementById("cfg-item-type");
      if (itemTypeSel) {
        itemTypeSel.addEventListener("change", () => {
          const map = { title: overview?.titles, frame: overview?.frames, card: overview?.cards, sound: overview?.sounds };
          const items = map[itemTypeSel.value] || [];
          document.getElementById("cfg-item-id").innerHTML = items.map((it) => `<option value="${it.id}">${esc(it.name)} (${it.rarity})</option>`).join("");
        });
      }
    }

    async function renderInspector() {
      const panel = document.getElementById("deck-inspector");
      if (!panel || !overview) return;
      const targetU = selectedTarget.startsWith("@") && !["@me", "@all", "@friends"].includes(selectedTarget)
        ? selectedTarget.slice(1)
        : (overview.players[0]?.username || "");

      const activeEfs = overview.active_effects || [];
      const activeHtml = activeEfs.length
        ? activeEfs.map(
            (ef) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                <span style="font-size:0.74rem;"><strong>${esc(ef.command)}</strong> (${esc(ef.target)})</span>
                <button type="button" class="deck-tool-btn" data-clear-ef="${esc(ef.id)}" style="padding:2px 7px;font-size:0.68rem;">Clear</button>
              </div>`
          ).join("")
        : `<div style="color:#64748b;font-size:0.74rem;">No active prank timers</div>`;

      let snapHtml = `<div style="color:#9aa7bd;">Select a player in Target Picker to inspect.</div>`;
      if (targetU) {
        try {
          const snap = await api(`/api/admin/inspect/${encodeURIComponent(targetU)}`);
          const p = snap.state.player;
          snapHtml = `
            <div style="font-weight:800;font-size:0.94rem;color:#fff;">${esc(p.name)} <span style="color:var(--deck-accent);">@${esc(p.username)}</span></div>
            <div style="font-size:0.75rem;color:#9aa7bd;margin:3px 0 8px;">Lv.${p.level} • 🔥 ${p.streak}d • ${esc(p.overall_rank.label)} • ${p.total_logs} logs</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
              ${snap.state.muscles.map((m) => `<div style="font-size:0.71rem;padding:4px 6px;border-radius:7px;background:rgba(255,255,255,0.04);display:flex;justify-content:space-between;"><span>${esc(m.short)}</span><strong style="color:${m.rank.highlight};">${esc(m.rank.label)}</strong></div>`).join("")}
            </div>
          `;
        } catch {}
      }

      panel.innerHTML = `
        <div class="inspector-box">
          <div style="font-size:0.7rem;font-weight:800;color:var(--deck-accent);letter-spacing:0.08em;margin-bottom:6px;">LIVE TARGET INSPECTOR</div>
          ${snapHtml}
        </div>
        <div class="inspector-box">
          <div style="font-size:0.7rem;font-weight:800;color:#fda4af;letter-spacing:0.08em;margin-bottom:6px;">ACTIVE EFFECTS (${activeEfs.length})</div>
          ${activeHtml}
        </div>
        <div class="inspector-box">
          <div style="font-size:0.7rem;font-weight:800;color:#9aa7bd;letter-spacing:0.08em;margin-bottom:6px;">RECENT ADMIN LOGS</div>
          ${(overview.logs || []).slice(0, 6).map((l) => `<div style="font-size:0.71rem;color:#cbd5e6;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);"><strong>@${esc(l.admin)}</strong>: ${esc(l.summary)}</div>`).join("") || `<div style="color:#64748b;font-size:0.73rem;">No logs yet</div>`}
        </div>
      `;

      const latest = (overview.logs || [])[0];
      if (latest) {
        document.getElementById("deck-live-feed").textContent = `[${latest.timestamp.slice(11)}] @${latest.admin} (${latest.role}) → ${latest.summary}`;
      }
    }

    async function executeSelectedCommand() {
      const cmd = COMMANDS.find((c) => c.id === selectedCmdId);
      if (!cmd) return;
      if (prefs.clickSound) window.ForgeSFX?.playLog();

      // Client-only convenience commands
      if (cmd.id === "inspect_player") {
        prefs.inspectorOpen = true;
        applyDeckVisualPrefs();
        renderInspector();
        return;
      }
      if (cmd.id === "view_flagged") {
        const fl = overview?.flagged || [];
        alert(fl.length ? fl.map((f) => `@${f.username}: ${f.flag_reason}`).join("\n") : "No flagged accounts right now!");
        return;
      }
      if (cmd.id === "view_logs") {
        const ls = overview?.logs || [];
        alert(ls.slice(0, 20).map((l) => `[${l.timestamp}] @${l.admin}: ${l.summary}`).join("\n") || "No admin logs yet.");
        return;
      }
      if (cmd.id === "export_snapshot") {
        const u = selectedTarget.replace(/^@/, "");
        const targetU = ["me", "all", "friends"].includes(u) ? (overview.players[0]?.username || "") : u;
        const snap = await api(`/api/admin/inspect/${encodeURIComponent(targetU)}`);
        await navigator.clipboard.writeText(JSON.stringify(snap.raw_store, null, 2));
        document.getElementById("deck-live-feed").textContent = `Copied @${targetU}'s full JSON save snapshot to clipboard!`;
        return;
      }
      if (cmd.id === "refresh_player_card") {
        document.getElementById("export-card-btn")?.click();
        return;
      }
      if (cmd.id === "wipe_user_account") {
        if (!confirm(`WARNING: Permanently hard-wipe ${selectedTarget}? This cannot be undone!`)) return;
      }

      const params = {
        rank_id: document.getElementById("cfg-rank")?.value || "universal",
        sub_tier: document.getElementById("cfg-subtier")?.value || "III",
        muscles: selectedMuscles,
        duration_value: document.getElementById("cfg-dur-val")?.value || 20,
        duration_unit: document.getElementById("cfg-dur-unit")?.value || "seconds",
        intensity: parseFloat(document.getElementById("cfg-intensity")?.value || "2"),
        amount: parseFloat(document.getElementById("cfg-amount")?.value || "14"),
        exercise_id: document.getElementById("cfg-exercise")?.value || "pl_bench",
        weight_lbs: parseFloat(document.getElementById("cfg-weight")?.value || "225"),
        reps: parseInt(document.getElementById("cfg-reps")?.value || "10", 10),
        age: document.getElementById("cfg-age")?.value || undefined,
        bodyweight_lbs: document.getElementById("cfg-bw")?.value || undefined,
        category: document.getElementById("cfg-category")?.value || "special",
        item_type: document.getElementById("cfg-item-type")?.value || "title",
        item_id: document.getElementById("cfg-item-id")?.value || "all_universal",
        bundle_id: document.getElementById("cfg-bundle")?.value || "david_goggins_bundle",
        sound_id: document.getElementById("cfg-sound-id")?.value || "goggins_son",
        color: document.getElementById("cfg-color")?.value || "#ffffff",
        other_user: document.getElementById("cfg-other-user")?.value || "",
        sender_name: document.getElementById("cfg-other-user")?.value || "David Goggins",
        text: document.getElementById("cfg-text")?.value || "",
        dry_run: Boolean(document.getElementById("cfg-dry-run")?.checked),
        toggle_off: Boolean(document.getElementById("cfg-toggle-off")?.checked),
      };

      try {
        const res = await api("/api/admin/execute", {
          method: "POST",
          body: JSON.stringify({ command: cmd.id, target: selectedTarget, params }),
        });
        if (res.preview_effect) {
          ForgeLiveEffects.runLocalPreview(res.preview_effect);
        }
        if (res.overview) overview = res.overview;
        document.getElementById("deck-live-feed").textContent = `✅ ${res.message}`;
        renderInspector();
        if (window.ForgeRefreshState) window.ForgeRefreshState();
      } catch (err) {
        document.getElementById("deck-live-feed").textContent = `❌ ${err.message}`;
      }
    }

    function wireDeckEvents() {
      const bd = document.getElementById("admin-deck-backdrop");

      document.getElementById("deck-close-btn").addEventListener("click", () => { bd.hidden = true; });
      document.getElementById("deck-search").addEventListener("input", (e) => { searchQ = e.target.value; renderCommands(); });
      document.getElementById("deck-target-select").addEventListener("change", (e) => {
        selectedTarget = e.target.value;
        renderConfigDrawer();
        renderInspector();
      });

      document.getElementById("deck-rail-toggle").addEventListener("click", () => {
        prefs.railCollapsed = !prefs.railCollapsed;
        savePrefs();
        applyDeckVisualPrefs();
      });
      document.getElementById("deck-view-toggle").addEventListener("click", (e) => {
        prefs.viewMode = prefs.viewMode === "tile" ? "list" : "tile";
        e.target.textContent = prefs.viewMode === "tile" ? "Tiles" : "List";
        savePrefs();
        renderCommands();
      });
      document.getElementById("deck-mode-toggle").addEventListener("click", (e) => {
        const order = ["full", "dock", "mini"];
        prefs.windowMode = order[(order.indexOf(prefs.windowMode) + 1) % order.length];
        e.target.textContent = prefs.windowMode === "full" ? "Full" : prefs.windowMode === "dock" ? "Side Dock" : "Mini Pill";
        savePrefs();
        applyDeckVisualPrefs();
      });
      document.getElementById("deck-inspector-toggle").addEventListener("click", () => {
        prefs.inspectorOpen = !prefs.inspectorOpen;
        savePrefs();
        applyDeckVisualPrefs();
      });
      document.getElementById("deck-theme-toggle").addEventListener("click", () => {
        const dr = document.getElementById("deck-settings-drawer");
        dr.hidden = !dr.hidden;
      });

      // Theme & Customization Controls
      document.getElementById("dset-theme").value = prefs.theme;
      document.getElementById("dset-opacity").value = prefs.opacity;
      document.getElementById("dset-blur").value = prefs.blur;
      document.getElementById("dset-accent").value = prefs.accent;
      document.getElementById("dset-sharp").checked = prefs.sharp;
      document.getElementById("dset-sound").checked = prefs.clickSound;

      document.getElementById("dset-theme").addEventListener("change", (e) => { prefs.theme = e.target.value; savePrefs(); applyDeckVisualPrefs(); });
      document.getElementById("dset-opacity").addEventListener("input", (e) => { prefs.opacity = Number(e.target.value); savePrefs(); applyDeckVisualPrefs(); });
      document.getElementById("dset-blur").addEventListener("input", (e) => { prefs.blur = Number(e.target.value); savePrefs(); applyDeckVisualPrefs(); });
      document.getElementById("dset-accent").addEventListener("input", (e) => { prefs.accent = e.target.value; savePrefs(); applyDeckVisualPrefs(); });
      document.getElementById("dset-sharp").addEventListener("change", (e) => { prefs.sharp = e.target.checked; savePrefs(); applyDeckVisualPrefs(); });
      document.getElementById("dset-sound").addEventListener("change", (e) => { prefs.clickSound = e.target.checked; savePrefs(); });

      // Panic Stop All
      document.getElementById("deck-panic-btn").addEventListener("click", async () => {
        try {
          const res = await api("/api/admin/panic", { method: "POST", body: "{}" });
          overview = res.overview;
          document.getElementById("deck-live-feed").textContent = `🛑 PANIC STOP ALL — Cleared ${res.cleared_effects} active effects & all server events!`;
          renderInspector();
          ForgeLiveEffects.applyPayload({ effects: [], events: {} });
        } catch (err) {
          document.getElementById("deck-live-feed").textContent = `❌ ${err.message}`;
        }
      });

      bd.addEventListener("click", async (e) => {
        const catBtn = e.target.closest("[data-deck-cat]");
        if (catBtn) { selectedCat = catBtn.dataset.deckCat; searchQ = ""; document.getElementById("deck-search").value = ""; renderRail(); renderCommands(); return; }

        const pinBtn = e.target.closest("[data-pin-cmd]");
        if (pinBtn) {
          e.stopPropagation();
          const cid = pinBtn.dataset.pinCmd;
          if (prefs.favorites.includes(cid)) prefs.favorites = prefs.favorites.filter((x) => x !== cid);
          else prefs.favorites.push(cid);
          savePrefs();
          renderCommands();
          renderFavorites();
          return;
        }

        const cmdBtn = e.target.closest("[data-select-cmd]");
        if (cmdBtn) { selectedCmdId = cmdBtn.dataset.selectCmd; renderCommands(); renderConfigDrawer(); return; }

        if (e.target.id === "cfg-all-muscles-btn") {
          selectedMuscles = (overview?.muscles || []).map((m) => m.id);
          renderConfigDrawer();
          return;
        }
        const mChip = e.target.closest("[data-cfg-muscle]");
        if (mChip) {
          const mid = mChip.dataset.cfgMuscle;
          if (selectedMuscles.includes(mid)) selectedMuscles = selectedMuscles.filter((x) => x !== mid);
          else selectedMuscles.push(mid);
          renderConfigDrawer();
          return;
        }
        if (e.target.id === "cfg-execute-btn") {
          executeSelectedCommand();
          return;
        }
        const clrBtn = e.target.closest("[data-clear-ef]");
        if (clrBtn) {
          const res = await api("/api/admin/clear-effect", { method: "POST", body: JSON.stringify({ effect_id: clrBtn.dataset.clearEf }) });
          overview = res.overview;
          renderInspector();
        }
      });
    }

    async function open(role) {
      mountDOM(role);
      const bd = document.getElementById("admin-deck-backdrop");
      document.getElementById("deck-role-badge").textContent = role || "ADMIN";
      bd.hidden = false;
      try {
        overview = await api("/api/admin/overview");
        renderRail();
        renderTargets();
        renderCommands();
        renderFavorites();
        renderConfigDrawer();
        renderInspector();
      } catch (err) {
        document.getElementById("deck-live-feed").textContent = `❌ ${err.message}`;
      }
    }

    return { open };
  })();

  window.ForgeLiveEffects = ForgeLiveEffects;
  window.ForgeAdminDeck = ForgeAdminDeck;
})();
