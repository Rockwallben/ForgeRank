/**
 * ForgeRank — Game Polish Modules:
 * 1. ForgeSFX         — Web Audio API synthesized sound effects (100% offline)
 * 2. ForgeCelebration — Animated Rank-Up / Level-Up / Reward Celebration overlay
 * 3. ForgeCharts      — Dark-mode SVG Strength Curve & 7-Day Volume Bar Charts
 * 4. ForgePlayerCard  — One-click high-res PNG Player Card generator
 */

window.ForgeSFX = (() => {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, startOffset, duration, type = "triangle", gainPeak = 0.14) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    setEnabled(val) {
      enabled = Boolean(val);
    },
    playLog() {
      tone(280, 0, 0.12, "triangle", 0.12);
      tone(420, 0.06, 0.14, "sine", 0.10);
    },
    playClaim() {
      tone(523.25, 0, 0.14, "triangle", 0.12);
      tone(659.25, 0.07, 0.16, "triangle", 0.13);
      tone(1046.5, 0.14, 0.28, "sine", 0.14);
    },
    playPR() {
      tone(440, 0, 0.14, "triangle", 0.12);
      tone(554.37, 0.08, 0.16, "triangle", 0.13);
      tone(659.25, 0.16, 0.28, "sine", 0.15);
    },
    playLevelUp() {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((f, i) => tone(f, i * 0.075, 0.34, "triangle", 0.14));
      tone(1174.66, 0.32, 0.48, "sine", 0.11);
    },
    playOreRankUp(oreId = "gold") {
      const base = oreId === "universal" ? [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0]
        : oreId === "champion" ? [329.63, 440, 554.37, 659.25, 880, 1318.5]
        : oreId === "olympic" ? [293.66, 440, 587.33, 880, 1174.66, 1760]
        : oreId === "symetrical" ? [329.63, 493.88, 659.25, 987.77, 1318.5]
        : oreId === "prismatic" ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : oreId === "diamond" ? [440, 554.37, 659.25, 880, 1108.73]
        : [349.23, 440, 523.25, 698.46, 880];
      base.forEach((f, i) => tone(f, i * 0.065, 0.48, i % 2 === 0 ? "triangle" : "sine", 0.13));
    },
    playAudioFile(url) {
      if (!enabled || !url) return;
      try {
        const audio = new Audio(url);
        audio.volume = 0.9;
        audio.play().catch(() => {});
      } catch {}
    },
  };
})();

window.ForgeCelebration = (() => {
  let hideTimer = null;

  function show({ kicker, title, subtitle, oreId = "gold", badgeHtml = "" }) {
    const overlay = document.getElementById("celebration-overlay");
    if (!overlay) return;

    clearTimeout(hideTimer);
    overlay.dataset.ore = oreId || "gold";
    document.getElementById("cel-kicker").textContent = kicker || "FORGED!";
    document.getElementById("cel-title").textContent = title || "RANK UP";
    document.getElementById("cel-sub").textContent = subtitle || "";
    document.getElementById("cel-emblem").innerHTML = window.ForgeBodygraph.getOreIcon(oreId || "gold");
    document.getElementById("cel-badge-slot").innerHTML = badgeHtml || "";

    // Spawn sparkle particles
    const sparksWrap = document.getElementById("cel-sparks");
    sparksWrap.innerHTML = "";
    for (let i = 0; i < 22; i++) {
      const sp = document.createElement("span");
      sp.className = "cel-spark";
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.25;
      const dist = 70 + Math.random() * 110;
      sp.style.setProperty("--dx", `${Math.round(Math.cos(angle) * dist)}px`);
      sp.style.setProperty("--dy", `${Math.round(Math.sin(angle) * dist)}px`);
      sp.style.setProperty("--delay", `${(Math.random() * 0.18).toFixed(2)}s`);
      sparksWrap.appendChild(sp);
    }

    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("is-visible"));

    hideTimer = setTimeout(hide, 4800);
  }

  function hide() {
    const overlay = document.getElementById("celebration-overlay");
    if (!overlay) return;
    clearTimeout(hideTimer);
    overlay.classList.remove("is-visible");
    setTimeout(() => {
      overlay.hidden = true;
    }, 220);
  }

  return { show, hide };
})();

window.ForgeCharts = (() => {
  function renderExerciseProgressChart(exercise) {
    const pts = exercise?.progress_points || [];
    if (pts.length < 2) {
      return `<div class="chart-empty">Log at least 2 sessions of <strong>${exercise ? exercise.name : "this exercise"}</strong> to unlock its strength trend chart.</div>`;
    }

    const W = 540;
    const H = 190;
    const padL = 42;
    const padR = 16;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const vals = pts.map((p) => Number(p.metric) || 0);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(5, maxV - minV);
    const yMin = Math.max(0, minV - span * 0.18);
    const yMax = maxV + span * 0.18;

    const coords = pts.map((p, i) => {
      const x = padL + (i / (pts.length - 1)) * plotW;
      const y = padT + (1 - ((Number(p.metric) - yMin) / Math.max(1, yMax - yMin))) * plotH;
      return { x, y, p };
    });

    const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

    const gridLines = [0, 0.5, 1].map((f) => {
      const y = padT + f * plotH;
      const val = Math.round(yMax - f * (yMax - yMin));
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.07)" stroke-dasharray="3 4"/>
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#68768f" font-size="10">${val}</text>
      `;
    }).join("");

    const dots = coords.map((c, i) => {
      const labelDate = c.p.timestamp ? c.p.timestamp.slice(5, 10) : `#${i + 1}`;
      const showLabel = i === 0 || i === coords.length - 1 || coords.length <= 6;
      return `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.2" fill="#57e2f8" stroke="#0c111b" stroke-width="2">
          <title>${labelDate}: ${c.p.weight_lbs} lbs × ${c.p.reps} (${c.p.rank_label})</title>
        </circle>
        ${showLabel ? `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#7d8ca6" font-size="10">${labelDate}</text>` : ""}
      `;
    }).join("");

    return `
      <svg viewBox="0 0 ${W} ${H}" class="progress-chart-svg" role="img" aria-label="Strength progress chart">
        <defs>
          <linearGradient id="chart-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#57e2f8" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#57e2f8" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${areaPath}" fill="url(#chart-area-grad)"/>
        <path d="${linePath}" fill="none" stroke="#57e2f8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        ${dots}
      </svg>
    `;
  }

  function renderWeeklyVolumeChart(weekly) {
    if (!weekly || !weekly.length) return "";
    const W = 540;
    const H = 155;
    const maxVol = Math.max(100, ...weekly.map((d) => Number(d.volume_lbs) || 0));
    const barW = 42;
    const gap = (W - 40 - barW * weekly.length) / Math.max(1, weekly.length - 1);

    const bars = weekly.map((d, i) => {
      const x = 20 + i * (barW + gap);
      const h = Math.max(4, Math.round(((Number(d.volume_lbs) || 0) / maxVol) * 96));
      const y = 120 - h;
      const active = d.volume_lbs > 0;
      const volText = d.volume_lbs >= 1000 ? `${(d.volume_lbs / 1000).toFixed(1)}k` : `${Math.round(d.volume_lbs)}`;
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y}" width="${barW}" height="${h}" rx="8"
            fill="${active ? "url(#weekly-bar-grad)" : "rgba(255,255,255,0.06)"}">
            <title>${d.date}: ${Math.round(d.volume_lbs).toLocaleString()} lbs (${d.logs} logs)</title>
          </rect>
          ${active ? `<text x="${(x + barW / 2).toFixed(1)}" y="${y - 6}" text-anchor="middle" fill="#aef4ff" font-size="10" font-weight="700">${volText}</text>` : ""}
          <text x="${(x + barW / 2).toFixed(1)}" y="140" text-anchor="middle" fill="#8d9bb5" font-size="11" font-weight="600">${d.label}</text>
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 ${W} ${H}" class="progress-chart-svg" role="img" aria-label="Last 7 days workout volume">
        <defs>
          <linearGradient id="weekly-bar-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#57e2f8"/>
            <stop offset="100%" stop-color="#3b82f6"/>
          </linearGradient>
        </defs>
        ${bars}
      </svg>
    `;
  }

  return { renderExerciseProgressChart, renderWeeklyVolumeChart };
})();

window.ForgePlayerCard = (() => {
  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.closePath();
  }

  async function exportPlayerCard(gameState) {
    const W = 960;
    const H = 1220;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Deep dark card background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#0b1120");
    bgGrad.addColorStop(0.5, "#070b14");
    bgGrad.addColorStop(1, "#111827");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Glow accents
    const glow1 = ctx.createRadialGradient(W * 0.5, 140, 20, W * 0.5, 140, 420);
    glow1.addColorStop(0, "rgba(87, 226, 248, 0.16)");
    glow1.addColorStop(1, "rgba(87, 226, 248, 0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, 600);

    // Outer frame border
    drawRoundRect(ctx, 22, 22, W - 44, H - 44, 34);
    ctx.strokeStyle = "rgba(87, 226, 248, 0.32)";
    ctx.lineWidth = 3;
    ctx.stroke();

    const p = gameState.player;
    const prof = gameState.profile || {};
    const titleName = p.equipped_title?.name || "Rookie Lifter";
    const handleText = p.username ? `@${p.username}` : "";

    // Header text (shift right slightly if custom avatar photo is drawn)
    let textX = 58;
    if (prof.avatar_mode === "upload" && prof.avatar_data) {
      await new Promise((resolve) => {
        const avImg = new Image();
        avImg.onload = () => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(106, 122, 48, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(avImg, 58, 74, 96, 96);
          ctx.restore();
          ctx.beginPath();
          ctx.arc(106, 122, 49, 0, Math.PI * 2);
          ctx.strokeStyle = "#57e2f8";
          ctx.lineWidth = 3.5;
          ctx.stroke();
          resolve();
        };
        avImg.onerror = () => resolve();
        avImg.src = prof.avatar_data;
      });
      textX = 176;
    }

    ctx.fillStyle = "#57e2f8";
    ctx.font = "800 20px Inter, Segoe UI, sans-serif";
    ctx.fillText(`FORGERANK • PLAYER CARD${handleText ? ` • ${handleText}` : ""}`, textX, 74);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px Inter, Segoe UI, sans-serif";
    ctx.fillText(p.name || "Lifter", textX, 126);

    ctx.fillStyle = "#c084fc";
    ctx.font = "700 22px Inter, Segoe UI, sans-serif";
    ctx.fillText(`« ${titleName} »`, textX, 160);

    if (prof.resolved_quote) {
      ctx.fillStyle = "#cbd5e6";
      ctx.font = "italic 600 17px Inter, Segoe UI, sans-serif";
      const clipped = prof.resolved_quote.length > 74 ? prof.resolved_quote.slice(0, 71) + "..." : prof.resolved_quote;
      ctx.fillText(`"${clipped}"`, 58, 190);
    }

    // Right-side Level & Streak pill
    drawRoundRect(ctx, W - 310, 56, 252, 110, 22);
    ctx.fillStyle = "rgba(20, 28, 44, 0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#57e2f8";
    ctx.font = "800 32px Inter, Segoe UI, sans-serif";
    ctx.fillText(`Lv. ${p.level}`, W - 284, 102);

    ctx.fillStyle = "#9aa7bd";
    ctx.font = "600 19px Inter, Segoe UI, sans-serif";
    ctx.fillText(`Streak: ${p.streak}d  •  ${p.overall_rank.label}`, W - 284, 140);

    // Rasterize live Bodygraph SVG onto the card!
    const svgEl = document.getElementById("bodygraph-svg");
    if (svgEl) {
      drawRoundRect(ctx, 56, 200, W - 112, 500, 26);
      ctx.fillStyle = "rgba(15, 20, 32, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      ctx.stroke();

      const clone = svgEl.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", "760");
      clone.setAttribute("height", "510");
      const svgStr = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);

      await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 100, 205, 760, 490);
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        img.src = url;
      });
    }

    // Muscle Rank Grid (8 muscles, 2 columns x 4 rows)
    ctx.fillStyle = "#9aa7bd";
    ctx.font = "700 18px Inter, Segoe UI, sans-serif";
    ctx.fillText("MUSCLE RANKS", 58, 742);

    const colW = (W - 112 - 20) / 2;
    gameState.muscles.forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 56 + col * (colW + 20);
      const y = 760 + row * 78;

      drawRoundRect(ctx, x, y, colW, 64, 16);
      ctx.fillStyle = "rgba(20, 27, 42, 0.95)";
      ctx.fill();
      ctx.strokeStyle = m.rank.ranked ? m.rank.primary : "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 22px Inter, Segoe UI, sans-serif";
      ctx.fillText(m.name, x + 20, y + 40);

      ctx.fillStyle = m.rank.ranked ? m.rank.highlight : "#68768f";
      ctx.font = "800 20px Inter, Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(m.rank.label, x + colW - 20, y + 40);
      ctx.textAlign = "left";
    });

    // Footer Stats Strip
    const fy = 1094;
    drawRoundRect(ctx, 56, fy, W - 112, 74, 18);
    ctx.fillStyle = "rgba(87, 226, 248, 0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(87, 226, 248, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#e2f7ff";
    ctx.font = "700 20px Inter, Segoe UI, sans-serif";
    const statsLine = `Logs: ${p.total_logs}   •   Volume: ${Math.round(p.total_volume_lbs).toLocaleString()} lbs   •   Big 3 Total: ${Math.round(p.pl_total_lbs)} lbs`;
    ctx.fillText(statsLine, 84, fy + 44);

    // Trigger download
    const safeName = (p.name || "Lifter").replace(/[^a-z0-9_-]/gi, "_");
    const link = document.createElement("a");
    link.download = `ForgeRank_${safeName}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return { exportPlayerCard };
})();
