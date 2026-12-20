/**
 * ForgeRank — Frontend Controller
 * Connects Bodygraph, Recovery View, Exercises & Custom Creator, Daily Quests,
 * Achievements, 25-Tier Strength Battle Pass, Inventory (Titles/Frames/Cards),
 * Progress Charts, PNG Player Card Export, and Forge Celebrations + Web Audio SFX.
 */

(() => {
  const DEMO_ORE_MAP = {
    chest: "universal",
    back: "universal",
    abs: "prismatic",
    shoulders: "champion",
    biceps: "olympic",
    triceps: "symetrical",
    forearms: "diamond",
    legs: "champion",
  };

  let gameState = null;
  let socialState = null;
  let lanShareUrl = "";
  let authMode = "signup";
  let chatPollTimer = null;
  let activeTab = "bodygraph";
  let activePassSub = "battlepass";
  let activeSocialSub = "discover";
  let playerSearchQuery = "";
  let activeChatUsername = "";
  let inspectedUsername = null;
  let selectedCategory = "special";
  let selectedMuscleFilter = "all";
  let selectedChartExId = null;
  let searchQuery = "";
  let demoOresActive = false;
  let recoveryModeActive = false;

  let currentExercise = null;
  let currentVariant = null;
  let currentPlMode = "normal";
  let giftingBundleId = null;
  let previewTimer = null;
  let resetArmed = false;
  let addingAccountMode = false;

  const LINKED_ACCOUNTS_KEY = "forgerank_linked_accounts";

  function loadLinkedAccounts() {
    try {
      const raw = JSON.parse(localStorage.getItem(LINKED_ACCOUNTS_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function saveLinkedAccount(username, displayName, token) {
    if (!username || !token) return;
    const list = loadLinkedAccounts().filter((a) => a.username !== username);
    list.unshift({ username, display_name: displayName || username, token });
    localStorage.setItem(LINKED_ACCOUNTS_KEY, JSON.stringify(list.slice(0, 8)));
  }

  function removeLinkedAccount(username) {
    const list = loadLinkedAccounts().filter((a) => a.username !== username);
    localStorage.setItem(LINKED_ACCOUNTS_KEY, JSON.stringify(list));
  }

  function renderConnectedAccounts() {
    const wrap = $("#settings-accounts-list");
    if (!wrap) return;
    const currentU = gameState?.player?.username || "";
    const linked = loadLinkedAccounts();
    if (!linked.length) {
      wrap.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);">Click <strong>+ Connect Account</strong> to link another account for 1-click switching!</div>`;
      return;
    }
    wrap.innerHTML = linked
      .map((acc) => {
        const isCurrent = acc.username === currentU;
        const rightHtml = isCurrent
          ? `<span class="claimed-tag">Active</span>`
          : `<div style="display:flex;gap:6px;">
               <button type="button" class="mini-log-btn" data-switch-account="${escHtml(acc.username)}">Switch</button>
               <button type="button" class="delete-entry-btn" data-unlink-account="${escHtml(acc.username)}" title="Remove saved account">✕</button>
             </div>`;
        return `
          <div class="connected-acc-row${isCurrent ? " is-active" : ""}">
            <div>
              <div style="font-size:0.86rem;font-weight:700;color:#fff;">${escHtml(acc.display_name || acc.username)}</div>
              <div style="font-size:0.74rem;color:var(--accent-cyan);">@${escHtml(acc.username)}</div>
            </div>
            ${rightHtml}
          </div>
        `;
      })
      .join("");
  }

  // Profile editor local draft state
  let draftAvatarMode = "rank";
  let draftAvatarData = "";
  let draftQuoteMode = "card";
  let draftShowcaseStats = [];

  const SHOWCASE_STAT_DEFS = [
    { id: "overall_rank", label: "Overall Rank" },
    { id: "streak", label: "Daily Streak" },
    { id: "total_logs", label: "Total Workouts" },
    { id: "total_volume", label: "Total Volume" },
    { id: "pl_total", label: "Big 3 Total" },
    { id: "muscles_ranked", label: "Muscles Ranked" },
    { id: "strongest_muscle", label: "Strongest Muscle" },
    { id: "strongest_lift", label: "Strongest Lift" },
    { id: "achievements", label: "Achievements" },
    { id: "body_info", label: "Age & Bodyweight" },
  ];

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function escHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function renderOreBadge(rank, compact = false) {
    const oreId = rank?.ore_id || "unranked";
    const label = rank?.label || "Unranked";
    const icon = window.ForgeBodygraph.getOreIcon(oreId);
    const padStyle = compact ? ' style="padding:3px 9px 3px 6px;font-size:0.75rem;"' : "";
    return `<span class="ore-badge ore-${escHtml(oreId)}"${padStyle}>${icon}<span>${escHtml(label)}</span></span>`;
  }

  function barGradientStyle(rank) {
    if (!rank || !rank.ranked) return "background: rgba(255,255,255,0.18);";
    if (["prismatic", "olympic", "champion", "universal"].includes(rank.ore_id)) return "";
    return `background: linear-gradient(90deg, ${rank.secondary}, ${rank.primary}, ${rank.highlight}); box-shadow: 0 0 10px ${rank.glow};`;
  }

  function showToast(title, sub, isRankUp = false) {
    const container = $("#toast-container");
    const toast = document.createElement("div");
    toast.className = `toast${isRankUp ? " is-rankup" : ""}`;
    toast.innerHTML = `<div class="toast-title">${escHtml(title)}</div><div class="toast-sub">${escHtml(sub)}</div>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 4200);
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  /* ==================== RENDERING ==================== */

  function renderAvatarInner(playerOrProfile, overallOreId) {
    if (playerOrProfile?.avatar_mode === "upload" && playerOrProfile?.avatar_data) {
      return `<img src="${escHtml(playerOrProfile.avatar_data)}" alt="Profile avatar" class="avatar-photo-img" />`;
    }
    return window.ForgeBodygraph.getOreIcon(overallOreId || "unranked");
  }

  function renderHeader() {
    const p = gameState.player;
    window.ForgeSFX.setEnabled(p.sound_enabled !== false);

    const avatar = $("#header-avatar");
    avatar.className = `avatar-ring frame-${p.equipped_frame?.id || "cyan_core"}`;
    avatar.innerHTML = renderAvatarInner(p, p.overall_rank.ore_id);

    $("#header-level").textContent = `Lv. ${p.level}`;
    $("#header-title-pill").textContent = p.equipped_title?.name || "Rookie Lifter";
    $("#header-xp").textContent = `${p.xp_into_level} / ${p.xp_for_next} XP`;
    $("#header-xp-fill").style.width = `${p.level_progress_pct}%`;
    $("#header-xp-bar-wrap").setAttribute("aria-valuenow", String(p.level_progress_pct));
    $("#header-streak").textContent = String(p.streak);

    // Notification dots on Quests & Pass tabs
    const qCount = gameState.daily_quests?.claimable_count || 0;
    const qDot = $("#notif-quests");
    qDot.hidden = qCount <= 0;
    qDot.textContent = String(qCount);

    const bpCount = gameState.battle_pass?.claimable_count || 0;
    const bpDot = $("#notif-pass");
    bpDot.hidden = bpCount <= 0;
    bpDot.textContent = String(bpCount);

    // Admin Command Deck launch button — ONLY visible to rockwallben & tester999
    const adminBtn = $("#open-admin-deck-btn");
    if (adminBtn) {
      const isAdmin = Boolean(p.is_admin);
      adminBtn.hidden = !isAdmin;
      if (isAdmin) {
        adminBtn.textContent = `⚡ ${p.admin_role || "ADMIN"}`;
      } else if (window.ForgeAdminDeck?.isOpen?.()) {
        window.ForgeAdminDeck.close();
      }
    }
  }

  function renderLegend() {
    const legend = $("#ore-mini-legend");
    if (recoveryModeActive) {
      legend.innerHTML = `
        <span class="ore-dot-chip"><span class="ore-dot" style="background:#10b981;"></span>Fresh (Ready)</span>
        <span class="ore-dot-chip"><span class="ore-dot" style="background:#f59e0b;"></span>Recovering (24–48h)</span>
        <span class="ore-dot-chip"><span class="ore-dot" style="background:#a855f7;"></span>Just Trained (&lt;24h)</span>
      `;
      return;
    }
    legend.innerHTML = gameState.ores
      .map((ore) => {
        const dotStyle =
          ore.id === "prismatic"
            ? "background: conic-gradient(#ff3b6b, #ffbe0b, #06d6a0, #38bdf8, #a855f7, #ff3b6b);"
            : ore.id === "olympic"
            ? "background: linear-gradient(135deg, #ef4444 0%, #9333ea 50%, #2563eb 100%);"
            : ore.id === "champion"
            ? "background: linear-gradient(135deg, #fffbeb 0%, #f97316 55%, #451a03 100%);"
            : ore.id === "universal"
            ? "background: conic-gradient(#00f5ff, #090024, #d946ef, #fde047, #00f5ff);"
            : `background: linear-gradient(135deg, ${ore.highlight}, ${ore.primary}, ${ore.secondary});`;
        return `<span class="ore-dot-chip"><span class="ore-dot" style="${dotStyle}"></span>${escHtml(ore.name)}</span>`;
      })
      .join("");
  }

  function renderBodygraphSection() {
    const mount = $("#bodygraph-mount");
    if (!mount.querySelector("#bodygraph-svg")) {
      mount.innerHTML = window.ForgeBodygraph.renderBodygraphSVG();
      wireBodygraphEvents();
    }

    window.ForgeBodygraph.updateBodygraph(
      gameState.muscles,
      demoOresActive ? DEMO_ORE_MAP : null,
      recoveryModeActive
    );

    $("#overall-rank-badge").innerHTML = renderOreBadge(gameState.player.overall_rank);

    const demoBtn = $("#demo-ores-btn");
    demoBtn.classList.toggle("active", demoOresActive);
    demoBtn.textContent = demoOresActive ? "Preview On" : "Ore Preview";

    const recBtn = $("#recovery-mode-btn");
    recBtn.classList.toggle("active", recoveryModeActive);
    recBtn.textContent = recoveryModeActive ? "Showing Recovery" : "Recovery View";

    const suggested = gameState.recovery?.suggested_today || [];
    const suggestBar = $("#recovery-suggest-bar");
    if (suggested.length) {
      suggestBar.hidden = false;
      suggestBar.innerHTML = `<strong>Fresh &amp; Ready Today:</strong> ${escHtml(suggested.join(" • "))}`;
    } else {
      suggestBar.hidden = true;
    }

    renderLegend();
    renderMuscleBreakdown();
  }

  function renderMuscleBreakdown() {
    const container = $("#muscle-breakdown-list");
    const openIds = new Set($$("#muscle-breakdown-list details[open]").map((d) => d.dataset.muscleId));

    container.innerHTML = gameState.muscles
      .map((m) => {
        const rank = m.rank;
        const pct = rank.ranked ? rank.progress_pct : 0;
        const isOpen = openIds.has(m.id) ? " open" : "";
        const fillClass = ["prismatic", "olympic", "champion", "universal"].includes(rank.ore_id)
          ? `progress-fill ore-bar-${rank.ore_id}`
          : "progress-fill";
        const subText = rank.ranked
          ? `${rank.label} • ${m.logged_count}/${m.total_count} exercises logged`
          : `Unranked • 0/${m.total_count} exercises logged`;

        const rec = m.recovery || { status: "fresh", label: "Fresh" };
        const recPill = `<span class="recovery-pill rec-${escHtml(rec.status)}">${escHtml(rec.label)}</span>`;

        const exRows = m.exercises
          .map((ex) => {
            const bestText = ex.best
              ? ex.best.weight_lbs === 0
                ? `Bodyweight × ${ex.best.reps}`
                : `${ex.best.weight_lbs} lbs × ${ex.best.reps} (e1RM ${ex.best.e1rm_lbs} lbs)`
              : ex.prescription;
            const catObj = (gameState.categories || []).find((c) => c.id === ex.category);
            const catPill =
              ex.category && ex.category !== "special" && catObj
                ? `<span class="mini-cat-tag cat-${escHtml(ex.category)}">${escHtml(catObj.name)}</span>`
                : "";
            return `
              <div class="mini-ex-row">
                <div class="mini-ex-info">
                  <div class="mini-ex-name">${escHtml(ex.name)}${catPill}</div>
                  <div class="mini-ex-meta">${escHtml(bestText)}</div>
                </div>
                ${renderOreBadge(ex.rank, true)}
                <button type="button" class="mini-log-btn" data-open-exercise="${escHtml(ex.id)}">Log</button>
              </div>
            `;
          })
          .join("");

        return `
          <details class="muscle-accordion" data-muscle-id="${escHtml(m.id)}"${isOpen}>
            <summary>
              <div class="muscle-summary-top">
                <div class="muscle-title-group">
                  <div class="muscle-name">${escHtml(m.name)}${recPill}</div>
                  <div class="muscle-sublabel">${escHtml(subText)}</div>
                </div>
                <div class="muscle-right-cluster">
                  ${renderOreBadge(rank)}
                  <svg class="chevron-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m6 9 6 6 6-6"/>
                  </svg>
                </div>
              </div>
              <div class="muscle-progress-row">
                <div class="progress-track">
                  <div class="${fillClass}" style="width: ${pct}%; ${barGradientStyle(rank)}"></div>
                </div>
                <span class="pct-pill">${pct}%</span>
              </div>
            </summary>
            <div class="muscle-exercises-body">${exRows}</div>
          </details>
        `;
      })
      .join("");
  }

  function normalizeSearch(text) {
    return String(text || "")
      .toLowerCase()
      .replaceAll("dumbbell", "dumbbell db")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchesSearch(ex, muscleObj, catObj, rawQuery) {
    const qNorm = normalizeSearch(rawQuery);
    if (!qNorm) return true;
    const qCompact = qNorm.replace(/\s+/g, "");
    const haystack = normalizeSearch(
      `${ex.name} ${ex.description} ${muscleObj?.name || ""} ${muscleObj?.short || ""} ${catObj?.name || ""}`
    );
    const hayCompact = haystack.replace(/\s+/g, "");
    if (hayCompact.includes(qCompact)) return true;
    const tokens = qNorm.split(" ").filter(Boolean);
    return tokens.every((tok) => haystack.includes(tok) || hayCompact.includes(tok));
  }

  function renderExercisesTab() {
    const categories = gameState.categories || [];
    const q = searchQuery.trim();
    const isSearching = q.length > 0;

    $("#category-switcher").innerHTML = categories
      .map((cat) => {
        const isActive = selectedCategory === cat.id;
        return `
          <button type="button" class="category-tab${isActive ? " active" : ""}" role="tab" aria-selected="${isActive}" data-category-filter="${escHtml(cat.id)}">
            <span class="category-tab-name">${escHtml(cat.name)}</span>
            <span class="category-tab-count">${cat.count} exercise${cat.count === 1 ? "" : "s"}</span>
          </button>
        `;
      })
      .join("");

    const activeCat = categories.find((c) => c.id === selectedCategory);
    $("#category-banner").textContent = isSearching
      ? `Searching across all categories for "${q}"`
      : activeCat
      ? activeCat.subtitle
      : "";

    const poolExercises = isSearching
      ? gameState.exercises
      : gameState.exercises.filter((ex) => ex.category === selectedCategory);

    const musclesInPool = gameState.muscles.filter((m) =>
      poolExercises.some((ex) => ex.muscle === m.id)
    );

    if (selectedMuscleFilter !== "all" && !musclesInPool.some((m) => m.id === selectedMuscleFilter)) {
      selectedMuscleFilter = "all";
    }

    const chipsWrap = $("#muscle-filter-chips");
    if (!isSearching && musclesInPool.length > 1) {
      chipsWrap.hidden = false;
      const chipItems = [{ id: "all", name: `All (${poolExercises.length})` }].concat(
        musclesInPool.map((m) => ({
          id: m.id,
          name: `${m.short} (${poolExercises.filter((e) => e.muscle === m.id).length})`,
        }))
      );
      chipsWrap.innerHTML = chipItems
        .map(
          (c) =>
            `<button type="button" class="filter-chip${selectedMuscleFilter === c.id ? " active" : ""}" data-muscle-filter="${escHtml(c.id)}">${escHtml(c.name)}</button>`
        )
        .join("");
    } else {
      chipsWrap.hidden = true;
      chipsWrap.innerHTML = "";
    }

    const listWrap = $("#exercises-list-container");
    const groupsHtml = musclesInPool
      .filter((m) => isSearching || selectedMuscleFilter === "all" || m.id === selectedMuscleFilter)
      .map((m) => {
        const matching = poolExercises.filter((ex) => {
          if (ex.muscle !== m.id) return false;
          const catObj = categories.find((c) => c.id === ex.category);
          return matchesSearch(ex, m, catObj, q);
        });
        if (!matching.length) return "";

        const cards = matching
          .map((ex) => {
            const bestLabel = ex.best
              ? ex.best.weight_lbs === 0
                ? `Best: Bodyweight × ${ex.best.reps}`
                : `Best: ${ex.best.weight_lbs} lbs × ${ex.best.reps}`
              : "Tap to log weight & reps";
            const catObj = categories.find((c) => c.id === ex.category);
            const catPill =
              isSearching && catObj
                ? `<span class="mini-cat-tag cat-${escHtml(ex.category)}" style="margin-left:0;margin-bottom:6px;">${escHtml(catObj.name)}</span>`
                : ex.custom
                ? `<span class="mini-cat-tag" style="margin-left:0;margin-bottom:6px;">Custom</span>`
                : "";
            const prBtn =
              ex.category === "powerlifting"
                ? `<span role="button" tabindex="0" class="pr-quick-btn" data-open-exercise-pr="${escHtml(ex.id)}">🏆 Log 1RM PR</span>`
                : "";
            return `
              <button type="button" class="exercise-card" data-open-exercise="${escHtml(ex.id)}">
                <div>
                  ${catPill}
                  <div class="ex-card-title">${escHtml(ex.name)}</div>
                  <div class="ex-card-rx">${escHtml(ex.prescription)}</div>
                  ${prBtn}
                </div>
                <div class="ex-card-bottom">
                  <span class="ex-card-best">${escHtml(bestLabel)}</span>
                  ${renderOreBadge(ex.rank, true)}
                </div>
              </button>
            `;
          })
          .join("");

        return `
          <div class="exercise-group-section">
            <div class="exercise-group-heading">
              <span>${escHtml(m.name)}</span>
              ${renderOreBadge(m.rank, true)}
            </div>
            <div class="exercise-grid">${cards}</div>
          </div>
        `;
      })
      .filter(Boolean)
      .join("");

    listWrap.innerHTML =
      groupsHtml ||
      `<div class="empty-state">No exercises match "${escHtml(searchQuery)}". Try searching by name or muscle (e.g. bench, pushup, curl, plank).</div>`;
  }

  function renderQuestsTab() {
    const daily = gameState.daily_quests;
    $("#daily-quests-subtitle").textContent = `Daily missions for ${daily.date} • Today: ${daily.today_sets} sets, ${daily.today_reps} reps`;

    $("#daily-quests-list").innerHTML = daily.quests
      .map((q) => {
        const rightBtn = q.can_claim
          ? `<button type="button" class="claim-btn" data-claim-quest="${escHtml(q.id)}">Claim +${q.xp} XP</button>`
          : q.claimed
          ? `<span class="claimed-tag">Claimed ✓</span>`
          : `<span class="xp-tag">+${q.xp} XP</span>`;
        return `
          <div class="quest-card${q.can_claim ? " can-claim" : ""}">
            <div class="quest-main">
              <div class="quest-title">${escHtml(q.title)}</div>
              <div class="quest-desc">${escHtml(q.desc)} (${q.current}/${q.target})</div>
              <div class="muscle-progress-row" style="margin-top:8px;">
                <div class="progress-track">
                  <div class="progress-fill" style="width:${q.pct}%;"></div>
                </div>
                <span class="pct-pill">${q.pct}%</span>
              </div>
            </div>
            ${rightBtn}
          </div>
        `;
      })
      .join("");

    const achs = gameState.achievements || [];
    const unlockedCount = achs.filter((a) => a.unlocked).length;
    $("#achievements-count-pill").textContent = `${unlockedCount} / ${achs.length}`;

    $("#achievements-grid").innerHTML = achs
      .map((a) => {
        const rewardHint = a.card_reward
          ? "Unlocks Quote"
          : a.title_reward
          ? "Unlocks Title"
          : "Locked";
        return `
          <div class="ach-card${a.unlocked ? " unlocked" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div class="ach-name">${a.unlocked ? "🏆 " : "🔒 "}${escHtml(a.name)}</div>
              ${renderOreBadge({ ore_id: a.rarity, label: `+${a.xp} XP` }, true)}
            </div>
            <div class="ach-desc">${escHtml(a.desc)}</div>
            <div class="ach-footer">
              <span>${escHtml(a.progress_text)}</span>
              <span>${a.unlocked ? "Unlocked ✓" : escHtml(rewardHint)}</span>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderPassAndInventoryTab() {
    const bp = gameState.battle_pass;
    const inv = gameState.inventory;
    $("#bp-level-pill").textContent = `Lv. ${bp.current_level} / ${bp.max_tier}`;

    $("#bp-track-list").innerHTML = bp.tiers
      .map((t) => {
        const statusEl = t.can_claim
          ? `<button type="button" class="claim-btn" data-claim-tier="${t.tier}">Claim</button>`
          : t.claimed
          ? `<span class="claimed-tag">Claimed ✓</span>`
          : `<span class="xp-tag">Lv. ${t.level}</span>`;
        return `
          <div class="bp-tier-row${t.can_claim ? " can-claim" : ""}${!t.unlocked ? " is-locked" : ""}">
            <span class="bp-tier-num">TIER ${t.tier}</span>
            ${renderOreBadge({ ore_id: t.rarity, label: t.rarity.toUpperCase() }, true)}
            <span class="bp-tier-label">${escHtml(t.label)}</span>
            ${statusEl}
          </div>
        `;
      })
      .join("");

    // Only display UNLOCKED titles in Inventory so your arsenal grows as you earn them!
    const unlockedTitles = inv.titles.filter((t) => t.unlocked);
    $("#inv-titles-count").textContent = `${unlockedTitles.length} Unlocked`;
    $("#inv-titles-grid").innerHTML = unlockedTitles
      .map((t) => {
        const actionBtn = t.equipped
          ? `<span class="claimed-tag">Equipped ✓</span>`
          : `<button type="button" class="equip-btn" data-equip-title="${escHtml(t.id)}">Equip Title</button>`;
        return `
          <div class="inv-item${t.equipped ? " is-equipped" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:0.9rem;">${escHtml(t.name)}</strong>
              ${renderOreBadge({ ore_id: t.rarity, label: t.rarity }, true)}
            </div>
            <div style="font-size:0.75rem;color:var(--text-secondary);">${escHtml(t.source)}</div>
            ${actionBtn}
          </div>
        `;
      })
      .join("");

    // Set Complete Sounds in Inventory (only unlocked sounds shown!)
    const unlockedSounds = (inv.sounds || []).filter((s) => s.unlocked);
    $("#inv-sounds-count").textContent = `${unlockedSounds.length} Unlocked`;
    $("#inv-sounds-grid").innerHTML = unlockedSounds
      .map((s) => {
        const actionBtn = s.equipped
          ? `<span class="claimed-tag">Equipped ✓</span>`
          : `<button type="button" class="equip-btn" data-equip-sound="${escHtml(s.id)}">Equip Sound</button>`;
        const previewBtn = s.audio_url
          ? `<button type="button" class="btn-small" data-preview-sound="${escHtml(s.audio_url)}">▶ Preview</button>`
          : "";
        return `
          <div class="inv-item${s.equipped ? " is-equipped" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:0.9rem;">🔊 ${escHtml(s.name)}</strong>
              ${renderOreBadge({ ore_id: s.rarity, label: s.rarity }, true)}
            </div>
            <div style="font-size:0.75rem;color:var(--text-secondary);">${escHtml(s.desc)}</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              ${actionBtn}
              ${previewBtn}
            </div>
          </div>
        `;
      })
      .join("");

    $("#inv-frames-count").textContent = `${inv.unlocked_frames_count} / ${inv.frames.length}`;
    $("#inv-frames-grid").innerHTML = inv.frames
      .map((f) => {
        const actionBtn = f.equipped
          ? `<span class="claimed-tag">Equipped ✓</span>`
          : f.unlocked
          ? `<button type="button" class="equip-btn" data-equip-frame="${escHtml(f.id)}">Equip Frame</button>`
          : `<span style="font-size:0.74rem;color:var(--text-muted);">🔒 ${escHtml(f.unlock_hint)}</span>`;
        return `
          <div class="inv-item${f.equipped ? " is-equipped" : ""}${!f.unlocked ? " is-locked" : ""}">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="avatar-ring frame-${escHtml(f.id)}" style="width:34px;height:34px;"></div>
              <div>
                <strong style="font-size:0.88rem;">${escHtml(f.name)}</strong>
                <div style="font-size:0.74rem;color:var(--text-secondary);">${escHtml(f.desc)}</div>
              </div>
            </div>
            ${actionBtn}
          </div>
        `;
      })
      .join("");

    $("#inv-cards-count").textContent = `${inv.unlocked_cards_count} / ${inv.cards.length}`;
    $("#inv-cards-grid").innerHTML = inv.cards
      .map((c) => `
        <div class="forge-quote-card${!c.unlocked ? " is-locked" : ""}">
          <div class="forge-quote-title">${c.unlocked ? "🔥 " : "🔒 "}${escHtml(c.title)}</div>
          <p class="forge-quote-text">${c.unlocked ? `"${escHtml(c.quote)}"` : escHtml(c.unlock_hint || "Unlock in the Strength Battle Pass to reveal this Forge Card.")}</p>
        </div>
      `)
      .join("");
  }

  function renderOreRanksTab() {
    $("#ore-ladder-grid").innerHTML = gameState.ores
      .map((ore, idx) => {
        const musclesAtOrAbove = gameState.muscles.filter((m) => m.rank.ranked && m.rank.ore_index >= idx);
        const musclesHere = gameState.muscles.filter((m) => m.rank.ranked && m.rank.ore_index === idx);
        const sampleRank = { ore_id: ore.id, label: `${ore.name} I – III` };
        const statusText = musclesHere.length
          ? `Currently here: ${musclesHere.map((m) => m.short).join(", ")}`
          : musclesAtOrAbove.length
          ? `Surpassed by ${musclesAtOrAbove.length} muscle group${musclesAtOrAbove.length === 1 ? "" : "s"}`
          : "Not yet unlocked";

        return `
          <div class="ore-showcase-card${["prismatic", "symetrical", "olympic", "champion", "universal"].includes(ore.id) ? ` is-${ore.id}-card` : ""}">
            <div class="ore-showcase-top">
              <span class="ore-tier-num">Rank ${ore.order}</span>
              ${renderOreBadge(sampleRank, true)}
            </div>
            <div class="ore-tagline">${escHtml(ore.tagline)}</div>
            <div class="ore-muscles-unlocked">${escHtml(statusText)}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderSummaryTab() {
    const p = gameState.player;
    $("#summary-stats-grid").innerHTML = `
      <div class="stat-tile">
        <div class="stat-label">Workouts Logged</div>
        <div class="stat-value">${p.total_logs}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Exercises Ranked</div>
        <div class="stat-value">${p.exercises_logged} / ${p.exercises_total}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Big 3 Total</div>
        <div class="stat-value">${Math.round(p.pl_total_lbs)} <span style="font-size:0.8rem;color:var(--text-muted)">lbs</span></div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Total Volume</div>
        <div class="stat-value">${Math.round(p.total_volume_lbs).toLocaleString()} <span style="font-size:0.8rem;color:var(--text-muted)">lbs</span></div>
      </div>
    `;

    // Populate Strength Chart selector
    const loggedEx = gameState.exercises.filter((e) => (e.progress_points || []).length > 0);
    const chartSelect = $("#chart-exercise-select");
    const optionsPool = loggedEx.length ? loggedEx : gameState.exercises;
    if (!selectedChartExId || !optionsPool.some((e) => e.id === selectedChartExId)) {
      selectedChartExId = optionsPool[0]?.id || null;
    }
    chartSelect.innerHTML = optionsPool
      .map((e) => `<option value="${escHtml(e.id)}"${e.id === selectedChartExId ? " selected" : ""}>${escHtml(e.name)}</option>`)
      .join("");

    const chosenEx = gameState.exercises.find((e) => e.id === selectedChartExId);
    $("#exercise-chart-mount").innerHTML = window.ForgeCharts.renderExerciseProgressChart(chosenEx);
    $("#weekly-chart-mount").innerHTML = window.ForgeCharts.renderWeeklyVolumeChart(gameState.weekly_chart);

    const historyWrap = $("#history-list");
    if (!gameState.history.length) {
      historyWrap.innerHTML = `<div class="empty-state">No workouts logged yet! Head to <strong>Exercises</strong> to log your first set and start leveling up your Battle Pass.</div>`;
      return;
    }

    historyWrap.innerHTML = gameState.history
      .map((item) => {
        const dt = item.timestamp ? new Date(item.timestamp).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
        const prPill = item.is_pr_entry ? `<span class="pr-entry-pill">🏆 1RM PR</span>` : "";
        const metaTxt = item.is_pr_entry
          ? `1-Rep Max PR @ ${item.weight_lbs} lbs • ${dt}`
          : `${item.sets} sets × ${item.reps} @ ${item.weight_lbs} lbs • ${dt}`;
        return `
          <div class="history-item">
            <div class="history-main">
              <div class="history-title">${escHtml(item.exercise_name)}${prPill}</div>
              <div class="history-meta">${escHtml(metaTxt)}</div>
            </div>
            ${renderOreBadge(item.rank, true)}
            <button type="button" class="delete-entry-btn" data-delete-log="${escHtml(item.id)}" title="Delete entry">✕</button>
          </div>
        `;
      })
      .join("");
  }

  function buildShowcaseStatTile(statId) {
    const p = gameState.player;
    const prof = gameState.profile;
    const s = gameState.settings;
    switch (statId) {
      case "overall_rank":
        return { label: "Overall Rank", value: p.overall_rank.label };
      case "streak":
        return { label: "Daily Streak", value: `${p.streak} day${p.streak === 1 ? "" : "s"}` };
      case "total_logs":
        return { label: "Workouts Logged", value: String(p.total_logs) };
      case "total_volume":
        return { label: "Total Volume", value: `${Math.round(p.total_volume_lbs).toLocaleString()} lbs` };
      case "pl_total":
        return { label: "Big 3 Total", value: `${Math.round(p.pl_total_lbs)} lbs` };
      case "muscles_ranked":
        return { label: "Muscles Ranked", value: `${p.muscles_ranked} / ${p.muscles_total}` };
      case "strongest_muscle":
        return {
          label: "Strongest Muscle",
          value: prof.strongest_muscle ? `${prof.strongest_muscle.name} (${prof.strongest_muscle.rank_label})` : "None yet",
        };
      case "strongest_lift":
        return {
          label: "Top Lift PR",
          value: prof.strongest_lift ? `${prof.strongest_lift.name} (${prof.strongest_lift.rank_label})` : "None yet",
        };
      case "achievements":
        return { label: "Achievements", value: `${prof.achievements_unlocked} / ${prof.achievements_total}` };
      case "body_info":
        return { label: "Profile Stats", value: `Age ${s.age} • ${s.bodyweight_lbs} lbs` };
      default:
        return null;
    }
  }

  function renderProfileTab() {
    const p = gameState.player;
    const prof = gameState.profile;
    if (!prof) return;

    // Live Showcase Card
    const avLg = $("#profile-avatar-lg");
    avLg.className = `profile-avatar-lg frame-${p.equipped_frame?.id || "cyan_core"}`;
    avLg.innerHTML = renderAvatarInner(prof, p.overall_rank.ore_id);

    $("#profile-display-name").textContent = prof.display_name || p.name;
    $("#profile-title-pill").textContent = p.equipped_title?.name || "Rookie Lifter";
    $("#profile-handle").textContent = prof.username ? `@${prof.username}` : "No @username set yet";
    $("#profile-level-chip").textContent = `Lv. ${p.level}`;
    $("#profile-overall-badge").innerHTML = renderOreBadge(p.overall_rank, true);
    $("#profile-xp-fill").style.width = `${p.level_progress_pct}%`;
    $("#profile-xp-sub").textContent = `${p.xp_into_level} / ${p.xp_for_next} XP • Member since ${prof.member_since}`;

    $("#profile-quote-text").textContent = `"${prof.resolved_quote}"`;
    $("#profile-quote-source").textContent = `— ${prof.resolved_quote_source}`;

    const statsGrid = $("#profile-showcase-grid");
    statsGrid.innerHTML = (prof.showcase_stats || [])
      .map((id) => buildShowcaseStatTile(id))
      .filter(Boolean)
      .map(
        (tile) => `
          <div class="stat-tile">
            <div class="stat-label">${escHtml(tile.label)}</div>
            <div class="stat-value" style="font-size:1.05rem;">${escHtml(tile.value)}</div>
          </div>
        `
      )
      .join("");

    // Sync Editor controls
    $("#prof-display-name").value = prof.display_name || "";
    const uInput = $("#prof-username");
    uInput.value = prof.username || "";
    uInput.disabled = Boolean(prof.username_locked);
    $("#prof-username-label").textContent = prof.username_locked
      ? "Account Username (Locked)"
      : "Create Account Username (Set Once)";
    $("#prof-username-hint").textContent = prof.username_locked
      ? `Permanent account handle: @${prof.username}`
      : "Letters, numbers, and underscores (3–20 chars). Locked once created!";

    draftAvatarMode = prof.avatar_mode || "rank";
    draftAvatarData = prof.avatar_data || "";
    $("#prof-avatar-status").textContent =
      draftAvatarMode === "upload" && draftAvatarData
        ? "Using custom uploaded photo"
        : `Using Overall Muscle Rank Emblem (${p.overall_rank.label})`;

    // Quote picker (strictly unlocked quotes only — no custom bio!)
    const unlockedCards = (gameState.inventory?.cards || []).filter((c) => c.unlocked);
    updateQuotePickerUI(unlockedCards, prof.selected_quote_card);

    draftShowcaseStats = [...(prof.showcase_stats || [])];
    renderShowcaseToggles();
  }

  function updateQuotePickerUI(unlockedCards, selectedCardId) {
    const select = $("#prof-quote-card-select");
    if (unlockedCards.length) {
      select.disabled = false;
      select.innerHTML = unlockedCards
        .map(
          (c) =>
            `<option value="${escHtml(c.id)}"${c.id === selectedCardId ? " selected" : ""}>[${c.rarity.toUpperCase()}] ${escHtml(c.title)} — "${escHtml(c.quote.slice(0, 46))}${c.quote.length > 46 ? "..." : ""}"</option>`
        )
        .join("");
      $("#prof-quote-card-hint").textContent = `${unlockedCards.length} quote${unlockedCards.length === 1 ? "" : "s"} unlocked! Earn more via Battle Pass, Achievements, or Shop.`;
    } else {
      select.disabled = true;
      select.innerHTML = `<option value="">No quotes unlocked yet</option>`;
      $("#prof-quote-card-hint").textContent = `Unlock quotes from the Battle Pass (Tier 1+), the 14-day Carry The Boats achievement, or the David Goggins Bundle in the Shop!`;
    }
  }

  function renderShowcaseToggles() {
    $("#prof-showcase-toggles").innerHTML = SHOWCASE_STAT_DEFS.map((st) => {
      const active = draftShowcaseStats.includes(st.id);
      return `<button type="button" class="stat-toggle-chip${active ? " active" : ""}" data-toggle-stat="${escHtml(st.id)}">${active ? "✓ " : ""}${escHtml(st.label)}</button>`;
    }).join("");
  }

  function renderSocialTab() {
    if (!socialState) return;
    const friends = socialState.friends || [];
    const players = socialState.players || [];
    const q = playerSearchQuery.trim().toLowerCase().replace(/^@/, "");

    if (socialState.lan_url) lanShareUrl = socialState.lan_url;
    const isPublicDomain =
      window.location.hostname !== "127.0.0.1" &&
      window.location.hostname !== "localhost" &&
      !/^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname);
    const bestShareUrl = isPublicDomain ? window.location.origin : (lanShareUrl || window.location.origin);
    if ($("#share-lan-url")) {
      $("#share-lan-url").textContent = bestShareUrl;
    }

    $("#social-friends-count").textContent = `${friends.length} Friend${friends.length === 1 ? "" : "s"}`;

    const visiblePlayers = q
      ? players.filter(
          (p) =>
            p.username.toLowerCase().includes(q) ||
            p.display_name.toLowerCase().includes(q) ||
            p.title.toLowerCase().includes(q)
        )
      : players;

    const grid = $("#social-players-grid");
    if (!players.length) {
      grid.innerHTML = `<div class="empty-state">No other players have signed up yet! Share <strong>${escHtml(lanShareUrl || window.location.origin)}</strong> with a friend (or test by logging out &amp; creating a 2nd account) to search, friend, and message real people!</div>`;
    } else if (!visiblePlayers.length) {
      grid.innerHTML = `<div class="empty-state">No players found matching "${escHtml(playerSearchQuery)}".</div>`;
    } else {
      grid.innerHTML = visiblePlayers
        .map((p) => `
          <div class="player-card">
            <div class="player-card-top">
              <div class="player-avatar-wrap">
                <div class="avatar-ring frame-${escHtml(p.frame)}" style="width:48px;height:48px;">
                  ${renderAvatarInner(p, p.overall_rank.ore_id)}
                </div>
                <span class="online-dot${p.online ? "" : " offline"}" title="${p.online ? "Online" : "Offline"}"></span>
              </div>
              <div class="player-card-meta">
                <div class="player-card-name">${escHtml(p.display_name)}</div>
                <div class="player-card-handle">@${escHtml(p.username)} • Lv. ${p.level}</div>
                <div style="margin-top:4px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <span class="equipped-title-pill">${escHtml(p.title)}</span>
                  ${renderOreBadge(p.overall_rank, true)}
                </div>
              </div>
            </div>
            <div style="font-size:0.78rem;color:var(--text-secondary);font-style:italic;">"${escHtml(p.quote.slice(0, 88))}${p.quote.length > 88 ? "..." : ""}"</div>
            <div class="player-card-actions">
              <button type="button" class="btn-small" data-inspect-player="${escHtml(p.username)}">View Profile</button>
              <button type="button" class="${p.is_friend ? "btn-small" : "mini-log-btn"}" data-toggle-friend="${escHtml(p.username)}">${p.is_friend ? "Friends ✓" : "+ Add Friend"}</button>
              <button type="button" class="btn-small" data-chat-player="${escHtml(p.username)}">Chat</button>
            </div>
          </div>
        `)
        .join("");
    }

    renderChatPanel();
  }

  function renderChatPanel() {
    if (!socialState) return;
    const allPlayers = socialState.players || [];
    const chats = socialState.chats || {};
    const contacts = allPlayers.filter((p) => p.is_friend || (chats[p.username] && chats[p.username].length));
    const listWrap = $("#chat-contacts-list");

    if (!contacts.length) {
      listWrap.innerHTML = `<div class="empty-state" style="padding:18px 8px;">Add a friend in Find Real Players to start chatting!</div>`;
      $("#chat-main-header").innerHTML = `<span style="color:var(--text-secondary);font-size:0.86rem;">No conversations yet</span>`;
      $("#chat-messages").innerHTML = `<div class="empty-state">Once a friend signs up and you add them, your live messages will appear right here.</div>`;
      return;
    }

    if (!contacts.some((c) => c.username === activeChatUsername)) {
      activeChatUsername = contacts[0].username;
    }

    listWrap.innerHTML = contacts
      .map((c) => {
        const thread = chats[c.username] || [];
        const last = thread[thread.length - 1];
        const preview = last ? last.text.slice(0, 34) + (last.text.length > 34 ? "..." : "") : "Start a conversation";
        const active = c.username === activeChatUsername;
        return `
          <button type="button" class="chat-contact-btn${active ? " active" : ""}" data-select-chat="${escHtml(c.username)}">
            <div class="player-avatar-wrap">
              <div class="avatar-ring frame-${escHtml(c.frame)}" style="width:36px;height:36px;">
                ${renderAvatarInner(c, c.overall_rank.ore_id)}
              </div>
              <span class="online-dot${c.online ? "" : " offline"}"></span>
            </div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:0.85rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(c.display_name)}</div>
              <div style="font-size:0.73rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(preview)}</div>
            </div>
          </button>
        `;
      })
      .join("");

    const activePlayer = allPlayers.find((p) => p.username === activeChatUsername);
    const header = $("#chat-main-header");
    const msgWrap = $("#chat-messages");
    if (!activePlayer) return;

    header.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="avatar-ring frame-${escHtml(activePlayer.frame)}" style="width:36px;height:36px;">
          ${renderAvatarInner(activePlayer, activePlayer.overall_rank.ore_id)}
        </div>
        <div>
          <div style="font-weight:800;font-size:0.92rem;color:#fff;">${escHtml(activePlayer.display_name)}</div>
          <div style="font-size:0.74rem;color:var(--accent-cyan);">@${escHtml(activePlayer.username)} • ${activePlayer.online ? "Online" : "Offline"}</div>
        </div>
      </div>
      <button type="button" class="btn-small" data-inspect-player="${escHtml(activePlayer.username)}">View Profile</button>
    `;

    const thread = chats[activePlayer.username] || [];
    if (!thread.length) {
      msgWrap.innerHTML = `<div class="empty-state">Say hi to <strong>${escHtml(activePlayer.display_name)}</strong>!</div>`;
    } else {
      msgWrap.innerHTML = thread
        .map((m) => {
          const isMe = Boolean(m.is_me);
          const tStr = m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
          return `
            <div class="chat-bubble ${isMe ? "from-me" : "from-them"}">
              <div>${escHtml(m.text)}</div>
              <div class="chat-bubble-time">${escHtml(tStr)}</div>
            </div>
          `;
        })
        .join("");
      msgWrap.scrollTop = msgWrap.scrollHeight;
    }
  }

  function openInspectPlayerModal(username) {
    if (!socialState) return;
    const p = (socialState.players || []).find((item) => item.username === username);
    if (!p) return;
    inspectedUsername = p.username;

    const av = $("#inspect-avatar");
    av.className = `avatar-ring frame-${p.frame}`;
    av.innerHTML = renderAvatarInner(p, p.overall_rank.ore_id);

    $("#inspect-player-name").textContent = p.display_name;
    $("#inspect-handle").textContent = `@${p.username}`;
    $("#inspect-title").textContent = p.title;
    $("#inspect-level").textContent = `Lv. ${p.level}`;
    $("#inspect-quote").textContent = `"${p.quote}"`;
    $("#inspect-quote-source").textContent = `— ${p.quote_source}`;

    $("#inspect-stats-grid").innerHTML = `
      <div class="stat-tile"><div class="stat-label">Overall Rank</div><div class="stat-value" style="font-size:1.05rem;">${escHtml(p.overall_rank.label)}</div></div>
      <div class="stat-tile"><div class="stat-label">Daily Streak</div><div class="stat-value" style="font-size:1.05rem;">${p.streak} days</div></div>
      <div class="stat-tile"><div class="stat-label">Big 3 Total</div><div class="stat-value" style="font-size:1.05rem;">${p.pl_total_lbs ? `${p.pl_total_lbs} lbs` : "—"}</div></div>
      <div class="stat-tile"><div class="stat-label">Workouts</div><div class="stat-value" style="font-size:1.05rem;">${p.total_logs}</div></div>
    `;

    $("#inspect-muscles-grid").innerHTML = p.muscles
      .map(
        (m) => `
          <div class="inspect-muscle-row">
            <span>${escHtml(m.name)}</span>
            ${renderOreBadge(m.rank, true)}
          </div>
        `
      )
      .join("");

    $("#inspect-friend-btn").textContent = p.is_friend ? "Remove Friend" : "+ Add Friend";
    $("#player-profile-dialog").showModal();
  }

  function renderShopTab() {
    const shop = gameState.shop;
    if (!shop) return;
    $("#shop-streak-balance").textContent = String(shop.available_streak || 0);

    $("#shop-bundles-list").innerHTML = (shop.bundles || [])
      .map((b) => {
        const itemsHtml = b.items
          .map(
            (it) => `
              <div class="bundle-item-row">
                <div class="bundle-item-type">${escHtml(it.type)}</div>
                <div class="bundle-item-name">${escHtml(it.name)}</div>
                <div class="bundle-item-desc">${escHtml(it.desc)}</div>
              </div>
            `
          )
          .join("");

        const canAfford = (shop.available_streak || 0) >= b.streak_cost;
        const buyBtnHtml = b.owned
          ? `<span class="claimed-tag" style="font-size:0.86rem;padding:10px 14px;">Owned ✓ (Equip in Inventory)</span>`
          : `<button type="button" class="bundle-buy-streak" data-buy-bundle="${escHtml(b.id)}" ${canAfford ? "" : "disabled"}>
               🔥 Buy with ${b.streak_cost} Streak Days (${shop.available_streak}/${b.streak_cost})
             </button>`;
        const giftBtnHtml = `<button type="button" class="bundle-buy-usd" data-open-gift="${escHtml(b.id)}" ${canAfford ? "" : "disabled"}>
               🎁 Gift to Friend (${b.streak_cost} Streak Days)
             </button>`;
        const actionHtml = `<div class="bundle-buy-row">${buyBtnHtml}${giftBtnHtml}</div>`;

        return `
          <div class="bundle-card">
            <div class="bundle-header">
              <div>
                <h3 class="bundle-title">${escHtml(b.name)}</h3>
                <p class="bundle-tagline">${escHtml(b.tagline)}</p>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                ${b.preview_audio ? `<button type="button" class="btn-small" data-preview-sound="${escHtml(b.preview_audio)}">▶ Preview Audio</button>` : ""}
                ${renderOreBadge({ ore_id: b.rarity, label: "BUNDLE" }, true)}
              </div>
            </div>
            <div class="bundle-items-list">${itemsHtml}</div>
            ${actionHtml}
          </div>
        `;
      })
      .join("");
  }

  function renderAll() {
    renderHeader();
    renderBodygraphSection();
    renderExercisesTab();
    renderQuestsTab();
    renderPassAndInventoryTab();
    renderShopTab();
    renderSocialTab();
    renderOreRanksTab();
    renderSummaryTab();
    renderProfileTab();
  }

  /* ==================== BODYGRAPH INTERACTION ==================== */

  function wireBodygraphEvents() {
    const svg = $("#bodygraph-svg");
    const stage = $("#bodygraph-stage");
    const tooltip = $("#bodygraph-tooltip");
    if (!svg) return;

    function setHoverMuscle(muscleId, clientX, clientY) {
      svg.querySelectorAll(".muscle-region.is-hovered").forEach((el) => el.classList.remove("is-hovered"));
      if (!muscleId) {
        tooltip.hidden = true;
        return;
      }
      svg.querySelectorAll(`.muscle-region[data-muscle="${muscleId}"]`).forEach((el) => el.classList.add("is-hovered"));

      const m = gameState.muscles.find((item) => item.id === muscleId);
      if (!m) return;

      $("#tooltip-muscle").textContent = m.name;
      if (recoveryModeActive) {
        $("#tooltip-rank").textContent = m.recovery?.label || "Fresh — Ready";
      } else if (demoOresActive) {
        const demoOre = DEMO_ORE_MAP[muscleId] || "unranked";
        $("#tooltip-rank").textContent = `Preview: ${demoOre.charAt(0).toUpperCase() + demoOre.slice(1)}`;
      } else if (m.rank.ranked) {
        $("#tooltip-rank").textContent = `${m.rank.label} • ${m.rank.progress_pct}% to ${m.rank.next_label}`;
      } else {
        $("#tooltip-rank").textContent = "Unranked — Click to log exercises";
      }

      const stageRect = stage.getBoundingClientRect();
      tooltip.style.left = `${clientX - stageRect.left}px`;
      tooltip.style.top = `${clientY - stageRect.top}px`;
      tooltip.hidden = false;
    }

    svg.addEventListener("pointermove", (e) => {
      const region = e.target.closest(".muscle-region");
      if (region) setHoverMuscle(region.dataset.muscle, e.clientX, e.clientY);
      else setHoverMuscle(null);
    });
    svg.addEventListener("pointerleave", () => setHoverMuscle(null));
    svg.addEventListener("click", (e) => {
      const region = e.target.closest(".muscle-region");
      if (!region) return;
      const accordion = document.querySelector(`details.muscle-accordion[data-muscle-id="${region.dataset.muscle}"]`);
      if (accordion) {
        accordion.open = true;
        accordion.classList.add("is-highlighted");
        accordion.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => accordion.classList.remove("is-highlighted"), 1300);
      }
    });
  }

  /* ==================== EXERCISE MODAL & LIVE MATH PREVIEW ==================== */

  function applyPlModeUI(mode) {
    currentPlMode = mode;
    const isPR = mode === "pr1rm";
    $$("#pl-pr-mode-toggle .variant-btn").forEach((b) => b.classList.toggle("active", b.dataset.plMode === mode));
    $("#reps-field-group").hidden = isPR;
    $("#sets-field-group").hidden = isPR;
    if (isPR) {
      $("#input-reps").value = "1";
      $("#input-sets").value = "1";
      $("#label-weight").textContent = "1-Rep Max PR Weight (lbs)";
      $("#save-log-btn").textContent = "🏆 Log 1-Rep Max PR";
    } else {
      $("#label-weight").textContent = currentExercise?.weight_label || "Weight (lbs)";
      $("#save-log-btn").textContent = "Log Set & Claim Rank";
    }
    schedulePreview();
  }

  function openExerciseModal(exerciseId, startInPrMode = false) {
    const ex = gameState.exercises.find((item) => item.id === exerciseId);
    if (!ex) return;
    currentExercise = ex;

    const muscleObj = gameState.muscles.find((m) => m.id === ex.muscle);
    const catObj = (gameState.categories || []).find((c) => c.id === ex.category);
    $("#ex-dialog-title").textContent = ex.name;
    $("#ex-dialog-category").textContent = catObj ? catObj.name : ex.category;
    $("#ex-dialog-muscle").textContent = muscleObj ? muscleObj.name : ex.muscle;
    $("#ex-dialog-rx").textContent = ex.prescription;
    $("#ex-dialog-desc").textContent = ex.description;

    // Video box (hide if custom exercise has no video URL)
    const videoBox = $("#video-box");
    const embedWrap = $("#video-embed-wrap");
    embedWrap.hidden = true;
    embedWrap.innerHTML = "";
    $("#toggle-video-btn").textContent = "Watch Here";
    if (ex.video_url) {
      videoBox.hidden = false;
      $("#open-youtube-link").href = ex.video_url;
      $("#toggle-video-btn").hidden = !ex.video_id;
    } else {
      videoBox.hidden = true;
    }

    // Variant toggle
    const variantGroup = $("#variant-field-group");
    const variantToggle = $("#variant-toggle");
    if (ex.variants && ex.variants.length) {
      variantGroup.hidden = false;
      currentVariant = ex.best?.variant || ex.default_variant || ex.variants[0].id;
      variantToggle.innerHTML = ex.variants
        .map((v) => `<button type="button" class="variant-btn${v.id === currentVariant ? " active" : ""}" data-variant="${escHtml(v.id)}">${escHtml(v.label)}</button>`)
        .join("");
    } else {
      variantGroup.hidden = true;
      variantToggle.innerHTML = "";
      currentVariant = null;
    }

    $("#label-weight").textContent = ex.weight_label || "Weight (lbs)";
    $("#label-reps").textContent = ex.reps_label || "Reps (Best Set)";

    const initWeight = ex.best ? ex.best.weight_lbs : ex.default_weight;
    const initReps = ex.best ? ex.best.reps : ex.default_reps;
    const initSets = ex.best ? ex.best.sets : ex.default_sets;

    $("#input-weight").value = String(initWeight);
    $("#input-reps").value = String(initReps);
    $("#input-sets").value = String(initSets);

    $$("#sets-picker .preset-chip").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.sets) === Number(initSets));
    });

    $("#weight-presets").innerHTML = (ex.suggested_weights || [5, 10, 15, 20, 25])
      .map((w) => `<button type="button" class="preset-chip" data-weight="${w}">${w === 0 ? "BW" : `${w} lb`}</button>`)
      .join("");

    // Mini trend chart if 2+ logs exist
    const miniChart = $("#modal-mini-chart");
    if ((ex.progress_points || []).length >= 2) {
      miniChart.hidden = false;
      miniChart.innerHTML = `<div class="field-label" style="margin-bottom:6px;">Your Progress Trend</div>${window.ForgeCharts.renderExerciseProgressChart(ex)}`;
    } else {
      miniChart.hidden = true;
      miniChart.innerHTML = "";
    }

    $("#delete-custom-ex-btn").hidden = !ex.custom;

    // Powerlifting 1-Rep PR Mode toggle
    const plGroup = $("#pl-pr-mode-group");
    if (ex.category === "powerlifting") {
      plGroup.hidden = false;
      applyPlModeUI(startInPrMode ? "pr1rm" : "normal");
    } else {
      plGroup.hidden = true;
      currentPlMode = "normal";
      $("#reps-field-group").hidden = false;
      $("#sets-field-group").hidden = false;
      $("#save-log-btn").textContent = "Log Set & Claim Rank";
    }

    $("#exercise-dialog").showModal();
    requestLivePreview();
  }

  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(requestLivePreview, 70);
  }

  async function requestLivePreview() {
    if (!currentExercise) return;
    const weight = Math.max(0, parseFloat($("#input-weight").value) || 0);
    const reps = Math.max(1, parseInt($("#input-reps").value, 10) || 1);
    const sets = Math.max(1, parseInt($("#input-sets").value, 10) || 3);

    try {
      const res = await api("/api/preview", {
        method: "POST",
        body: JSON.stringify({
          exercise_id: currentExercise.id,
          weight_lbs: weight,
          reps,
          sets,
          variant: currentVariant,
        }),
      });
      const rank = res.rank;
      if (res.scoring_mode === "natural_reps") {
        const wTxt = res.weight_lbs > 0 ? `+${res.weight_lbs} lbs` : "Bodyweight";
        $("#analyzer-e1rm").textContent = `${wTxt} × ${res.reps} • Power Score: ${res.rep_score}`;
      } else {
        $("#analyzer-e1rm").textContent = `Est. 1RM: ${res.e1rm_lbs} lbs • Set Vol: ${Math.round(res.volume_lbs).toLocaleString()} lbs`;
      }
      $("#analyzer-rank-badge").innerHTML = renderOreBadge(rank);
      const fill = $("#analyzer-progress-fill");
      const pct = rank.ranked ? rank.progress_pct : 0;
      fill.className = ["prismatic", "olympic", "champion", "universal"].includes(rank.ore_id)
        ? `progress-fill ore-bar-${rank.ore_id}`
        : "progress-fill";
      fill.style.cssText = `width: ${pct}%; ${barGradientStyle(rank)}`;
      $("#analyzer-progress-pct").textContent = `${pct}%`;
      $("#analyzer-coach").textContent = res.coach_note;
      $("#analyzer-next-tip").textContent = res.next_tip;
    } catch (err) {
      console.error(err);
    }
  }

  async function submitWorkoutLog() {
    if (!currentExercise) return;
    const weight = Math.max(0, parseFloat($("#input-weight").value) || 0);
    const reps = Math.max(1, parseInt($("#input-reps").value, 10) || 1);
    const sets = Math.max(1, parseInt($("#input-sets").value, 10) || 3);

    const btn = $("#save-log-btn");
    btn.disabled = true;
    btn.textContent = "Forging Rank...";

    try {
      const result = await api("/api/log", {
        method: "POST",
        body: JSON.stringify({
          exercise_id: currentExercise.id,
          weight_lbs: weight,
          reps: currentPlMode === "pr1rm" ? 1 : reps,
          sets: currentPlMode === "pr1rm" ? 1 : sets,
          variant: currentVariant,
          is_pr_entry: currentPlMode === "pr1rm",
        }),
      });

      gameState = result.state;
      demoOresActive = false;
      recoveryModeActive = false;
      renderAll();
      $("#exercise-dialog").close();

      const c = result.celebration;
      const evalRank = result.evaluation.rank;

      // Play equipped custom Set Complete Sound (e.g., David Goggins "THEY DON'T KNOW ME SON!")
      const eqSoundUrl = gameState.player?.equipped_sound?.audio_url;
      if (eqSoundUrl) {
        window.ForgeSFX.playAudioFile(eqSoundUrl);
      }

      if (c.muscle_ore_up) {
        if (!eqSoundUrl) window.ForgeSFX.playOreRankUp(c.muscle_ore_id);
        window.ForgeCelebration.show({
          kicker: "NEW ORE UNLOCKED!",
          title: `${c.muscle_name} → ${c.muscle_rank_label}`,
          subtitle: `${currentExercise.name}: ${evalRank.label}${c.leveled_up ? ` • LEVEL UP to Lv. ${c.new_level}!` : ""}`,
          oreId: c.muscle_ore_id,
          badgeHtml: renderOreBadge(evalRank),
        });
      } else if (c.leveled_up) {
        if (!eqSoundUrl) window.ForgeSFX.playLevelUp();
        window.ForgeCelebration.show({
          kicker: "LEVEL UP!",
          title: `Reached Level ${c.new_level}`,
          subtitle: "Check the Pass & Gear tab to claim your new Battle Pass reward!",
          oreId: gameState.player.overall_rank.ore_id === "unranked" ? "gold" : gameState.player.overall_rank.ore_id,
          badgeHtml: renderOreBadge(evalRank),
        });
      } else if (c.exercise_ranked_up || c.muscle_ranked_up || c.is_pr) {
        if (!eqSoundUrl) window.ForgeSFX.playPR();
        showToast(
          `NEW RECORD! ${currentExercise.name} → ${evalRank.label}`,
          `${c.muscle_name}: ${c.muscle_rank_label} • +25 XP earned!`,
          true
        );
      } else {
        if (!eqSoundUrl) window.ForgeSFX.playLog();
        showToast("Workout Logged (+25 XP)", `${currentExercise.name}: ${weight} lbs × ${reps} (${evalRank.label})`, false);
      }
    } catch (err) {
      showToast("Could not log set", err.message, false);
    } finally {
      btn.disabled = false;
      btn.textContent = "Log Set & Claim Rank";
    }
  }

  /* ==================== GLOBAL EVENTS ==================== */

  function setupLightDismissFallback() {
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of $$('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener("pointerdown", (e) => { pressedOutside = isOutside(e, dialog); });
        dialog.addEventListener("pointerup", (e) => { if (pressedOutside && isOutside(e, dialog)) dialog.close(); });
      }
    }
  }

  function wireUI() {
    setupLightDismissFallback();

    // Main tab switching
    function switchTab(tabName) {
      activeTab = tabName;
      $$(".nav-pill").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tabName)));
      $$(".tab-panel").forEach((panel) => {
        panel.hidden = panel.id !== `panel-${activeTab}`;
      });
    }

    $$(".nav-pill").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    $("#header-avatar").addEventListener("click", () => switchTab("profile"));

    // Pass & Gear sub-tabs
    $$(".sub-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activePassSub = btn.dataset.passSub;
        $$(".sub-tab").forEach((b) => b.classList.toggle("active", b === btn));
        $("#subpanel-battlepass").hidden = activePassSub !== "battlepass";
        $("#subpanel-inventory").hidden = activePassSub !== "inventory";
      });
    });

    // Bodygraph mode toggles & PNG export
    $("#demo-ores-btn").addEventListener("click", () => {
      demoOresActive = !demoOresActive;
      if (demoOresActive) recoveryModeActive = false;
      renderBodygraphSection();
    });
    $("#recovery-mode-btn").addEventListener("click", () => {
      recoveryModeActive = !recoveryModeActive;
      if (recoveryModeActive) demoOresActive = false;
      renderBodygraphSection();
    });

    const handleExportCard = async () => {
      if (!gameState) return;
      try {
        await window.ForgePlayerCard.exportPlayerCard(gameState);
        window.ForgeSFX.playClaim();
        showToast("Player Card Exported!", "Saved as a PNG image in your Downloads folder.", true);
      } catch (err) {
        showToast("Export failed", err.message);
      }
    };
    $("#export-card-btn").addEventListener("click", handleExportCard);
    $("#summary-export-card-btn").addEventListener("click", handleExportCard);
    $("#profile-export-card-btn").addEventListener("click", handleExportCard);

    // Profile Editor Events
    $("#prof-showcase-toggles").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-toggle-stat]");
      if (!chip) return;
      const id = chip.dataset.toggleStat;
      if (draftShowcaseStats.includes(id)) {
        draftShowcaseStats = draftShowcaseStats.filter((x) => x !== id);
      } else if (draftShowcaseStats.length < 8) {
        draftShowcaseStats.push(id);
      } else {
        showToast("Max 8 stats", "Unselect one stat before adding another.");
        return;
      }
      renderShowcaseToggles();
    });

    $("#prof-use-rank-avatar-btn").addEventListener("click", () => {
      draftAvatarMode = "rank";
      draftAvatarData = "";
      $("#prof-avatar-status").textContent = "Will use Overall Muscle Rank Emblem (click Save Profile)";
      const avLg = $("#profile-avatar-lg");
      avLg.innerHTML = window.ForgeBodygraph.getOreIcon(gameState.player.overall_rank.ore_id);
    });

    $("#prof-avatar-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          // Resize/crop cleanly into a 256x256 square JPEG so storage stays tiny & fast
          const size = 256;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          draftAvatarData = canvas.toDataURL("image/jpeg", 0.86);
          draftAvatarMode = "upload";
          $("#prof-avatar-status").textContent = "Photo loaded! Click Save Profile to apply.";
          $("#profile-avatar-lg").innerHTML = `<img src="${draftAvatarData}" alt="Preview" class="avatar-photo-img" />`;
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    $("#save-profile-btn").addEventListener("click", async () => {
      const payload = {
        display_name: $("#prof-display-name").value.trim() || "Lifter",
        avatar_mode: draftAvatarMode,
        avatar_data: draftAvatarMode === "upload" ? draftAvatarData : "",
        selected_quote_card: $("#prof-quote-card-select").value,
        showcase_stats: draftShowcaseStats,
      };
      if (!gameState.profile?.username_locked) {
        const u = $("#prof-username").value.trim();
        if (u) payload.username = u;
      }
      try {
        gameState = await api("/api/profile", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.ForgeSFX.playClaim();
        renderAll();
        showToast("Profile Saved!", "Your profile, avatar, and quote are now live.", true);
      } catch (err) {
        showToast("Could not save profile", err.message);
      }
    });

    // Chart exercise selector
    $("#chart-exercise-select").addEventListener("change", (e) => {
      selectedChartExId = e.target.value;
      const chosen = gameState.exercises.find((ex) => ex.id === selectedChartExId);
      $("#exercise-chart-mount").innerHTML = window.ForgeCharts.renderExerciseProgressChart(chosen);
    });

    // Celebration overlay dismiss
    $("#cel-dismiss-btn").addEventListener("click", () => window.ForgeCelebration.hide());
    $("#celebration-overlay").addEventListener("click", (e) => {
      if (e.target.id === "celebration-overlay") window.ForgeCelebration.hide();
    });

    // Auth Screen (Sign Up / Log In) + Log Out + Copy LAN Share Link
    function setAuthMode(mode) {
      authMode = mode;
      $$("[data-auth-mode]").forEach((b) => b.classList.toggle("active", b.dataset.authMode === mode));
      $("#auth-display-wrap").hidden = mode !== "signup";
      $("#auth-heading").textContent = mode === "signup" ? "Create Your Account" : "Welcome Back";
      $("#auth-sub").textContent =
        mode === "signup"
          ? "Sign up with your own @username so friends can find your profile, add you, and message you."
          : "Log in with your @username and password to load your Bodygraph, ranks, and chats.";
      $("#auth-submit-btn").textContent = mode === "signup" ? "Create Account & Enter ForgeRank" : "Log In";
      $("#auth-error-msg").hidden = true;
    }

    $$("[data-auth-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setAuthMode(btn.dataset.authMode));
    });

    $("#auth-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = $("#auth-error-msg");
      errBox.hidden = true;
      const endpoint = authMode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload = {
        username: $("#auth-username").value.trim(),
        password: $("#auth-password").value,
      };
      if (authMode === "signup") {
        payload.display_name = $("#auth-display-name").value.trim();
      }
      try {
        const res = await api(endpoint, { method: "POST", body: JSON.stringify(payload) });
        gameState = res.state;
        socialState = res.social;
        lanShareUrl = res.lan_url || lanShareUrl;
        if (res.token && res.username) {
          saveLinkedAccount(res.username, res.state?.player?.name || res.username, res.token);
        }
        addingAccountMode = false;
        $("#auth-overlay").hidden = true;
        $("#auth-password").value = "";
        renderAll();
        startSocialPolling();
        window.ForgeLiveEffects?.start?.();
        window.ForgeSFX.playClaim();
        showToast(authMode === "signup" ? `Welcome, @${res.username}!` : `Signed in as @${res.username}`, "Your workouts and friends are synced.", true);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });

    const handleLogout = async () => {
      const prevU = gameState?.player?.username;
      try {
        await api("/api/auth/logout", { method: "POST", body: "{}" });
      } catch {}
      if (prevU) removeLinkedAccount(prevU);
      stopSocialPolling();
      window.ForgeLiveEffects?.stop?.();
      window.ForgeAdminDeck?.close?.();
      const sDlg = $("#settings-dialog");
      if (sDlg?.open) sDlg.close();
      gameState = null;
      socialState = null;
      activeChatUsername = "";
      addingAccountMode = false;
      setAuthMode("login");
      $("#auth-overlay").hidden = false;
    };
    $("#profile-logout-btn").addEventListener("click", handleLogout);
    $("#settings-logout-btn").addEventListener("click", handleLogout);

    // Connect another account WITHOUT logging out / revoking current account's saved session!
    $("#settings-add-account-btn").addEventListener("click", () => {
      const sDlg = $("#settings-dialog");
      if (sDlg?.open) sDlg.close();
      addingAccountMode = true;
      setAuthMode("login");
      $("#auth-heading").textContent = "Connect Another Account";
      $("#auth-sub").textContent = "Log in or sign up to link another account for 1-click switching in Settings.";
      $("#auth-overlay").hidden = false;
    });

    // Powerlifting 1RM PR mode toggle inside Exercise modal
    $("#pl-pr-mode-toggle").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pl-mode]");
      if (!btn) return;
      applyPlModeUI(btn.dataset.plMode);
    });

    $("#copy-share-url-btn").addEventListener("click", async () => {
      const urlToCopy = $("#share-lan-url")?.textContent?.trim() || lanShareUrl || window.location.origin;
      try {
        await navigator.clipboard.writeText(urlToCopy);
        showToast("Link Copied!", `Share ${urlToCopy} with your friends.`);
      } catch {
        showToast("Share Link", urlToCopy);
      }
    });

    // Social sub-tabs, search, chat & profile inspector
    function switchSocialSub(sub) {
      activeSocialSub = sub;
      $$("[data-social-sub]").forEach((b) => b.classList.toggle("active", b.dataset.socialSub === sub));
      $("#subpanel-social-discover").hidden = sub !== "discover";
      $("#subpanel-social-chat").hidden = sub !== "chat";
    }
    $$("[data-social-sub]").forEach((btn) => {
      btn.addEventListener("click", () => switchSocialSub(btn.dataset.socialSub));
    });

    const onPlayerSearch = (e) => {
      playerSearchQuery = e.target.value;
      renderSocialTab();
    };
    $("#player-search-input").addEventListener("input", onPlayerSearch);
    $("#player-search-input").addEventListener("search", onPlayerSearch);

    $("#close-inspect-dialog-btn").addEventListener("click", () => $("#player-profile-dialog").close());
    $("#inspect-friend-btn").addEventListener("click", async () => {
      if (!inspectedUsername) return;
      try {
        const res = await api("/api/social/friend", {
          method: "POST",
          body: JSON.stringify({ username: inspectedUsername, action: "toggle" }),
        });
        socialState = res.social;
        window.ForgeSFX.playClaim();
        renderSocialTab();
        openInspectPlayerModal(inspectedUsername);
        showToast(res.is_friend ? "Friend Added!" : "Friend Removed", `@${inspectedUsername}`);
      } catch (err) {
        showToast("Action failed", err.message);
      }
    });
    $("#inspect-chat-btn").addEventListener("click", () => {
      if (!inspectedUsername) return;
      activeChatUsername = inspectedUsername;
      $("#player-profile-dialog").close();
      switchTab("social");
      switchSocialSub("chat");
      renderChatPanel();
      $("#chat-input").focus();
    });

    $("#chat-composer-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = $("#chat-input");
      const text = input.value.trim();
      if (!text || !activeChatUsername) return;
      input.value = "";
      try {
        const res = await api("/api/social/chat", {
          method: "POST",
          body: JSON.stringify({ username: activeChatUsername, text }),
        });
        socialState = res.social;
        window.ForgeSFX.playLog();
        renderSocialTab();
      } catch (err) {
        showToast("Message failed", err.message);
      }
    });

    // Delegated click handlers
    document.addEventListener("click", async (e) => {
      const inspectBtn = e.target.closest("[data-inspect-player]");
      if (inspectBtn) { openInspectPlayerModal(inspectBtn.dataset.inspectPlayer); return; }

      const friendBtn = e.target.closest("[data-toggle-friend]");
      if (friendBtn) {
        const uname = friendBtn.dataset.toggleFriend;
        try {
          const res = await api("/api/social/friend", {
            method: "POST",
            body: JSON.stringify({ username: uname, action: "toggle" }),
          });
          socialState = res.social;
          window.ForgeSFX.playClaim();
          renderSocialTab();
          showToast(res.is_friend ? "Friend Added!" : "Friend Removed", `@${uname}`);
        } catch (err) {
          showToast("Action failed", err.message);
        }
        return;
      }

      const chatBtn = e.target.closest("[data-chat-player]");
      if (chatBtn) {
        activeChatUsername = chatBtn.dataset.chatPlayer;
        switchTab("social");
        switchSocialSub("chat");
        renderChatPanel();
        $("#chat-input").focus();
        return;
      }

      const selectChatBtn = e.target.closest("[data-select-chat]");
      if (selectChatBtn) {
        activeChatUsername = selectChatBtn.dataset.selectChat;
        renderChatPanel();
        return;
      }
      const prOpenBtn = e.target.closest("[data-open-exercise-pr]");
      if (prOpenBtn) {
        e.stopPropagation();
        openExerciseModal(prOpenBtn.dataset.openExercisePr, true);
        return;
      }

      const openBtn = e.target.closest("[data-open-exercise]");
      if (openBtn) { openExerciseModal(openBtn.dataset.openExercise, false); return; }

      const switchAccBtn = e.target.closest("[data-switch-account]");
      if (switchAccBtn) {
        const targetU = switchAccBtn.dataset.switchAccount;
        const acc = loadLinkedAccounts().find((a) => a.username === targetU);
        if (!acc) return;
        try {
          const res = await api("/api/auth/switch", {
            method: "POST",
            body: JSON.stringify({ token: acc.token }),
          });
          gameState = res.state;
          socialState = res.social;
          saveLinkedAccount(res.username, res.state?.player?.name || res.username, res.token);
          renderAll();
          renderConnectedAccounts();
          $("#settings-dialog").close();
          window.ForgeSFX.playClaim();
          showToast(`Switched to @${res.username}!`, "All stats, ranks, and chats loaded instantly.", true);
        } catch (err) {
          removeLinkedAccount(targetU);
          renderConnectedAccounts();
          showToast("Session expired", `Please sign in to @${targetU} again.`);
        }
        return;
      }

      const unlinkBtn = e.target.closest("[data-unlink-account]");
      if (unlinkBtn) {
        removeLinkedAccount(unlinkBtn.dataset.unlinkAccount);
        renderConnectedAccounts();
        return;
      }

      const catBtn = e.target.closest("[data-category-filter]");
      if (catBtn) {
        selectedCategory = catBtn.dataset.categoryFilter;
        selectedMuscleFilter = "all";
        searchQuery = "";
        $("#exercise-search").value = "";
        renderExercisesTab();
        return;
      }

      const filterBtn = e.target.closest("[data-muscle-filter]");
      if (filterBtn) {
        selectedMuscleFilter = filterBtn.dataset.muscleFilter;
        renderExercisesTab();
        return;
      }

      const claimQuestBtn = e.target.closest("[data-claim-quest]");
      if (claimQuestBtn) {
        try {
          const res = await api("/api/quests/claim", {
            method: "POST",
            body: JSON.stringify({ quest_id: claimQuestBtn.dataset.claimQuest }),
          });
          gameState = res.state;
          renderAll();
          if (res.leveled_up) {
            window.ForgeSFX.playLevelUp();
            window.ForgeCelebration.show({
              kicker: "QUEST LEVEL UP!",
              title: `Level ${res.new_level} Unlocked!`,
              subtitle: `Claimed +${res.claimed_quest.xp} XP! Visit Pass & Gear for your reward.`,
              oreId: "gold",
            });
          } else {
            window.ForgeSFX.playClaim();
            showToast(`Quest Claimed! (+${res.claimed_quest.xp} XP)`, res.claimed_quest.title, true);
          }
        } catch (err) {
          showToast("Claim failed", err.message);
        }
        return;
      }

      const claimTierBtn = e.target.closest("[data-claim-tier]");
      if (claimTierBtn) {
        try {
          const res = await api("/api/battlepass/claim", {
            method: "POST",
            body: JSON.stringify({ tier: Number(claimTierBtn.dataset.claimTier) }),
          });
          gameState = res.state;
          renderAll();
          window.ForgeSFX.playOreRankUp(res.claimed_tier.rarity);
          window.ForgeCelebration.show({
            kicker: `BATTLE PASS TIER ${res.claimed_tier.tier}`,
            title: "REWARD CLAIMED!",
            subtitle: res.claimed_tier.label,
            oreId: res.claimed_tier.rarity,
          });
        } catch (err) {
          showToast("Claim failed", err.message);
        }
        return;
      }

      const equipTitleBtn = e.target.closest("[data-equip-title]");
      if (equipTitleBtn) {
        try {
          gameState = await api("/api/inventory/equip", {
            method: "POST",
            body: JSON.stringify({ title_id: equipTitleBtn.dataset.equipTitle }),
          });
          window.ForgeSFX.playClaim();
          renderAll();
          showToast("Title Equipped!", gameState.player.equipped_title.name);
        } catch (err) {
          showToast("Equip failed", err.message);
        }
        return;
      }

      const equipFrameBtn = e.target.closest("[data-equip-frame]");
      if (equipFrameBtn) {
        try {
          gameState = await api("/api/inventory/equip", {
            method: "POST",
            body: JSON.stringify({ frame_id: equipFrameBtn.dataset.equipFrame }),
          });
          window.ForgeSFX.playClaim();
          renderAll();
          showToast("Avatar Frame Equipped!", gameState.player.equipped_frame.name);
        } catch (err) {
          showToast("Equip failed", err.message);
        }
        return;
      }

      const equipSoundBtn = e.target.closest("[data-equip-sound]");
      if (equipSoundBtn) {
        try {
          gameState = await api("/api/inventory/equip", {
            method: "POST",
            body: JSON.stringify({ sound_id: equipSoundBtn.dataset.equipSound }),
          });
          renderAll();
          const eq = gameState.player.equipped_sound;
          if (eq?.audio_url) window.ForgeSFX.playAudioFile(eq.audio_url);
          else window.ForgeSFX.playClaim();
          showToast("Set Complete Sound Equipped!", eq.name, true);
        } catch (err) {
          showToast("Equip failed", err.message);
        }
        return;
      }

      const previewSoundBtn = e.target.closest("[data-preview-sound]");
      if (previewSoundBtn) {
        window.ForgeSFX.playAudioFile(previewSoundBtn.dataset.previewSound);
        return;
      }

      const buyBundleBtn = e.target.closest("[data-buy-bundle]");
      if (buyBundleBtn) {
        const bundleId = buyBundleBtn.dataset.buyBundle;
        try {
          const res = await api("/api/shop/buy", {
            method: "POST",
            body: JSON.stringify({ bundle_id: bundleId }),
          });
          gameState = res.state;
          renderAll();
          if (res.bundle?.preview_audio) {
            window.ForgeSFX.playAudioFile(res.bundle.preview_audio);
          } else {
            window.ForgeSFX.playOreRankUp("olympic");
          }
          window.ForgeCelebration.show({
            kicker: "EXCLUSIVE BUNDLE UNLOCKED!",
            title: res.bundle.name,
            subtitle: "Unlocked Exclusive Titles (David Goggins & Supporter), Quote, and 'They Don't Know Me Son!' Set Sound!",
            oreId: "exclusive",
          });
        } catch (err) {
          showToast("Purchase failed", err.message);
        }
        return;
      }

      const openGiftBtn = e.target.closest("[data-open-gift]");
      if (openGiftBtn) {
        giftingBundleId = openGiftBtn.dataset.openGift;
        const b = (gameState?.shop?.bundles || []).find((x) => x.id === giftingBundleId);
        $("#gift-dialog-title").textContent = `🎁 Gift ${b ? b.name : "Bundle"}`;
        $("#gift-dialog-sub").textContent = `Spend ${b ? b.streak_cost : 14} Streak Days to gift this Exclusive bundle to a friend!`;
        $("#confirm-gift-btn").textContent = `🎁 Send Gift (${b ? b.streak_cost : 14} Streak Days)`;

        const friends = socialState?.friends || [];
        const sel = $("#gift-friend-select");
        if (friends.length) {
          $("#gift-friend-select-wrap").hidden = false;
          sel.innerHTML =
            `<option value="">— Select a friend —</option>` +
            friends.map((f) => `<option value="${escHtml(f.username)}">${escHtml(f.display_name)} (@${escHtml(f.username)})</option>`).join("");
        } else {
          $("#gift-friend-select-wrap").hidden = true;
          sel.innerHTML = "";
        }
        $("#gift-username-input").value = "";
        $("#gift-bundle-dialog").showModal();
        return;
      }

      const delBtn = e.target.closest("[data-delete-log]");
      if (delBtn) {
        try {
          gameState = await api(`/api/log/${encodeURIComponent(delBtn.dataset.deleteLog)}`, { method: "DELETE" });
          renderAll();
          showToast("Entry removed", "Ranks and stats recalculated.");
        } catch (err) {
          showToast("Delete failed", err.message);
        }
      }
    });

    // Gift Bundle dialog controls
    const giftDialog = $("#gift-bundle-dialog");
    $("#close-gift-dialog-btn").addEventListener("click", () => giftDialog.close());
    $("#confirm-gift-btn").addEventListener("click", async () => {
      if (!giftingBundleId) return;
      const recipient = ($("#gift-username-input").value.trim() || $("#gift-friend-select").value || "").replace(/^@/, "");
      if (!recipient) {
        showToast("Pick a friend", "Select a friend or type their @username first.");
        return;
      }
      try {
        const res = await api("/api/shop/gift", {
          method: "POST",
          body: JSON.stringify({ bundle_id: giftingBundleId, recipient }),
        });
        gameState = res.state;
        socialState = res.social;
        giftDialog.close();
        renderAll();
        window.ForgeSFX.playClaim();
        window.ForgeCelebration.show({
          kicker: "GIFT SENT!",
          title: `Gifted to @${res.recipient}`,
          subtitle: `${res.bundle.name} was delivered straight to @${res.recipient}'s Inventory!`,
          oreId: "exclusive",
        });
      } catch (err) {
        showToast("Gift failed", err.message);
      }
    });

    // Search
    const onSearchChange = (e) => {
      searchQuery = e.target.value;
      renderExercisesTab();
    };
    $("#exercise-search").addEventListener("input", onSearchChange);
    $("#exercise-search").addEventListener("search", onSearchChange);

    // Custom Exercise Creator modal
    const customDialog = $("#custom-ex-dialog");
    $("#open-custom-ex-btn").addEventListener("click", () => {
      $("#ce-name").value = "";
      $("#ce-category").value = selectedCategory;
      $("#ce-video").value = "";
      $("#ce-desc").value = "";
      customDialog.showModal();
    });
    $("#close-custom-ex-btn").addEventListener("click", () => customDialog.close());
    $("#submit-custom-ex-btn").addEventListener("click", async () => {
      const name = $("#ce-name").value.trim();
      if (!name) {
        showToast("Missing name", "Enter an exercise name first.");
        return;
      }
      try {
        const res = await api("/api/exercises/custom", {
          method: "POST",
          body: JSON.stringify({
            name,
            category: $("#ce-category").value,
            muscle: $("#ce-muscle").value,
            preset: $("#ce-preset").value,
            prescription: $("#ce-prescription").value.trim(),
            video_url: $("#ce-video").value.trim(),
            description: $("#ce-desc").value.trim(),
          }),
        });
        gameState = res.state;
        selectedCategory = res.exercise.category;
        renderAll();
        customDialog.close();
        window.ForgeSFX.playClaim();
        showToast("Custom Exercise Added!", `${res.exercise.name} is ready to log.`, true);
      } catch (err) {
        showToast("Could not add exercise", err.message);
      }
    });

    // Exercise dialog controls
    const exDialog = $("#exercise-dialog");
    $("#close-ex-dialog-btn").addEventListener("click", () => exDialog.close());
    exDialog.addEventListener("close", () => {
      const embedWrap = $("#video-embed-wrap");
      embedWrap.innerHTML = "";
      embedWrap.hidden = true;
      exDialog.returnValue = "";
    });

    $("#delete-custom-ex-btn").addEventListener("click", async () => {
      if (!currentExercise?.custom) return;
      try {
        gameState = await api(`/api/exercises/custom/${encodeURIComponent(currentExercise.id)}`, { method: "DELETE" });
        exDialog.close();
        renderAll();
        showToast("Custom Exercise Deleted", currentExercise.name);
      } catch (err) {
        showToast("Delete failed", err.message);
      }
    });

    $("#toggle-video-btn").addEventListener("click", () => {
      if (!currentExercise?.video_id) return;
      const wrap = $("#video-embed-wrap");
      if (wrap.hidden) {
        wrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(currentExercise.video_id)}?rel=0" title="${escHtml(currentExercise.name)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
        wrap.hidden = false;
        $("#toggle-video-btn").textContent = "Hide Video";
      } else {
        wrap.innerHTML = "";
        wrap.hidden = true;
        $("#toggle-video-btn").textContent = "Watch Here";
      }
    });

    $("#variant-toggle").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-variant]");
      if (!btn) return;
      currentVariant = btn.dataset.variant;
      $$("#variant-toggle .variant-btn").forEach((b) => b.classList.toggle("active", b === btn));
      schedulePreview();
    });

    $("#weight-minus").addEventListener("click", () => {
      const cur = parseFloat($("#input-weight").value) || 0;
      const step = cur <= 10 ? 1 : 2.5;
      $("#input-weight").value = String(Math.max(0, Math.round((cur - step) * 10) / 10));
      schedulePreview();
    });
    $("#weight-plus").addEventListener("click", () => {
      const cur = parseFloat($("#input-weight").value) || 0;
      const step = cur < 10 ? 1 : 2.5;
      $("#input-weight").value = String(Math.min(1000, Math.round((cur + step) * 10) / 10));
      schedulePreview();
    });
    $("#reps-minus").addEventListener("click", () => {
      const cur = parseInt($("#input-reps").value, 10) || 1;
      $("#input-reps").value = String(Math.max(1, cur - 1));
      schedulePreview();
    });
    $("#reps-plus").addEventListener("click", () => {
      const cur = parseInt($("#input-reps").value, 10) || 1;
      $("#input-reps").value = String(Math.min(600, cur + 1));
      schedulePreview();
    });

    $("#input-weight").addEventListener("input", schedulePreview);
    $("#input-reps").addEventListener("input", schedulePreview);

    $("#weight-presets").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-weight]");
      if (!chip) return;
      $("#input-weight").value = chip.dataset.weight;
      schedulePreview();
    });
    $("#reps-presets").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-reps]");
      if (!chip) return;
      $("#input-reps").value = chip.dataset.reps;
      schedulePreview();
    });
    $("#sets-picker").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-sets]");
      if (!chip) return;
      $("#input-sets").value = chip.dataset.sets;
      $$("#sets-picker .preset-chip").forEach((b) => b.classList.toggle("active", b === chip));
      schedulePreview();
    });
    $("#save-log-btn").addEventListener("click", submitWorkoutLog);

    // Admin Command Deck launcher (strictly gated by player.is_admin)
    const adminLaunchBtn = $("#open-admin-deck-btn");
    if (adminLaunchBtn) {
      adminLaunchBtn.addEventListener("click", () => {
        if (!gameState?.player?.is_admin) return;
        window.ForgeAdminDeck?.open?.(gameState.player.admin_role || "ADMIN");
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.shiftKey && (e.key === "A" || e.key === "a")) {
        if (!gameState?.player?.is_admin) return;
        e.preventDefault();
        if (window.ForgeAdminDeck?.isOpen?.()) {
          window.ForgeAdminDeck.close();
        } else {
          window.ForgeAdminDeck?.open?.(gameState.player.admin_role || "ADMIN");
        }
      }
    });

    // Expose live refresh hook for Admin Command Deck & Live Effects
    window.ForgeRefreshState = async () => {
      try {
        gameState = await api("/api/state");
        renderAll();
      } catch {}
    };

    // Settings dialog
    function updateAgeBoostPreview(ageVal) {
      const a = Math.max(10, Math.min(99, parseInt(ageVal, 10) || 20));
      let factor = 1.0;
      let tier = "Peak Prime";
      if (a < 20) { factor = Math.max(0.6, 1.0 - (20 - a) * 0.04); tier = "Youth Boost"; }
      else if (a > 35) {
        const over = a - 35;
        factor = Math.max(0.56, Math.min(1.0, 1.0 - over * 0.01 + Math.max(0, over - 30) * 0.002));
        tier = "Masters Boost";
      }
      const boostPct = Math.round((1 / factor - 1) * 100);
      $("#age-boost-preview").textContent =
        boostPct > 0 ? `Age ${a} — ${tier} (+${boostPct}% strength scaling boost)` : `Age ${a} — Peak Prime (Standard difficulty)`;
    }

    const settingsDialog = $("#settings-dialog");
    $("#open-settings-btn").addEventListener("click", () => {
      resetArmed = false;
      $("#reset-data-btn").textContent = "Reset All Data";
      $("#set-player-name").value = gameState.settings.player_name || "Lifter";
      $("#set-bodyweight").value = String(gameState.settings.bodyweight_lbs || 155);
      const curAge = gameState.settings.age || 20;
      $("#set-age").value = String(curAge);
      $("#set-sound-enabled").checked = gameState.settings.sound_enabled !== false;
      updateAgeBoostPreview(curAge);
      renderConnectedAccounts();
      settingsDialog.showModal();
    });
    $("#set-age").addEventListener("input", (e) => updateAgeBoostPreview(e.target.value));
    $("#close-settings-btn").addEventListener("click", () => settingsDialog.close());

    $("#save-settings-btn").addEventListener("click", async () => {
      const player_name = $("#set-player-name").value.trim() || "Lifter";
      const bodyweight_lbs = parseFloat($("#set-bodyweight").value) || 155;
      const age = Math.max(10, Math.min(99, parseInt($("#set-age").value, 10) || 20));
      const sound_enabled = $("#set-sound-enabled").checked;
      try {
        gameState = await api("/api/settings", {
          method: "POST",
          body: JSON.stringify({ player_name, bodyweight_lbs, age, sound_enabled }),
        });
        renderAll();
        settingsDialog.close();
        const boost = gameState.settings.age_boost;
        const boostTxt = boost && boost.boost_pct > 0 ? ` • +${boost.boost_pct}% ${boost.tier}` : "";
        showToast("Settings Saved", `${bodyweight_lbs} lbs • Age ${age}${boostTxt}`);
      } catch (err) {
        showToast("Save failed", err.message);
      }
    });

    $("#reset-data-btn").addEventListener("click", async () => {
      if (!resetArmed) {
        resetArmed = true;
        $("#reset-data-btn").textContent = "Click Again to Confirm Reset";
        return;
      }
      try {
        gameState = await api("/api/reset", { method: "POST", body: "{}" });
        renderAll();
        settingsDialog.close();
        showToast("Data Reset", "All workout logs, quests, and pass progress cleared.");
      } catch (err) {
        showToast("Reset failed", err.message);
      }
    });
  }

  function startSocialPolling() {
    stopSocialPolling();
    chatPollTimer = setInterval(async () => {
      if (!gameState || activeTab !== "social") return;
      try {
        socialState = await api("/api/social");
        renderSocialTab();
      } catch {}
    }, 3000);
  }

  function stopSocialPolling() {
    if (chatPollTimer) {
      clearInterval(chatPollTimer);
      chatPollTimer = null;
    }
  }

  async function init() {
    wireUI();
    try {
      const me = await api("/api/auth/me");
      lanShareUrl = me.lan_url || window.location.origin;
      if (me.banned) {
        $("#auth-overlay").hidden = false;
        const errBox = $("#auth-error-msg");
        if (errBox) {
          errBox.textContent = me.error || "This account is suspended.";
          errBox.hidden = false;
        }
        return;
      }
      if (!me.authenticated) {
        $("#auth-overlay").hidden = false;
        return;
      }
      $("#auth-overlay").hidden = true;
      gameState = me.state;
      socialState = me.social;
      renderAll();
      startSocialPolling();
      window.ForgeLiveEffects?.start?.();
    } catch (err) {
      console.error("Failed to load ForgeRank state:", err);
      showToast("Connection error", "Make sure python app.py is running.");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
