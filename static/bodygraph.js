/**
 * ForgeRank — Interactive Anatomical Front & Back Bodygraph SVG + Ore Emblem Icons
 *
 * Maps all 8 muscle categories (chest, back, abs, triceps, biceps, forearms, shoulders, legs)
 * onto clean, athletic Front & Back human silhouettes with per-ore SVG gradients,
 * glow filters, and live animated Prismatic rainbow flow.
 */

window.ForgeBodygraph = (() => {
  const ORE_ICON_SVGS = {
    unranked: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#3a4356" stroke="#64748b" stroke-width="1.6"/></svg>`,
    feather: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-feather" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="65%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient></defs>
      <path d="M19.5 4.5C15 4.5 9.5 7.5 6.8 13.5L4.5 19.5l6-2.3c6-2.7 9-8.2 9-12.7z" fill="url(#ico-feather)" stroke="#ffffff" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M5.5 18.5L17.5 6.5" stroke="#64748b" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`,
    wood: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a86e44"/><stop offset="55%" stop-color="#6e4120"/><stop offset="100%" stop-color="#3f220e"/></linearGradient></defs>
      <path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" fill="url(#ico-wood)" stroke="#c78d5f" stroke-width="1.4"/>
      <path d="M8.5 7.5c1.5 1.8 1.5 7.2 0 9M12.5 5.5c1.6 3 1.6 10 0 13M16 8c-1 2.2-1 5.8 0 8" stroke="#3a1e0b" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.75"/>
    </svg>`,
    stone: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-stone" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b4becb"/><stop offset="50%" stop-color="#768190"/><stop offset="100%" stop-color="#454c57"/></linearGradient></defs>
      <polygon points="12,2.5 20.5,8 18.5,18.5 12,21.5 5.5,18.5 3.5,8" fill="url(#ico-stone)" stroke="#cfd8e3" stroke-width="1.3"/>
      <polyline points="5.5,10 12,13 19,9.5" fill="none" stroke="#3b424c" stroke-width="1.2" opacity="0.65"/>
      <line x1="12" y1="13" x2="12" y2="21" stroke="#3b424c" stroke-width="1.2" opacity="0.65"/>
    </svg>`,
    copper: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-copper" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fed7aa"/><stop offset="48%" stop-color="#d96b27"/><stop offset="100%" stop-color="#7c2d12"/></linearGradient></defs>
      <polygon points="7,4 17,4 21,12 17,20 7,20 3,12" fill="url(#ico-copper)" stroke="#fdba74" stroke-width="1.35"/>
      <polygon points="9.2,8 14.8,8 17,12 14.8,16 9.2,16 7,12" fill="#ffedd5" opacity="0.28"/>
    </svg>`,
    bronze: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5be84"/><stop offset="48%" stop-color="#c97a3d"/><stop offset="100%" stop-color="#743a12"/></linearGradient></defs>
      <path d="M12 2L20 6v6.5c0 4.6-3.3 8-8 9.5-4.7-1.5-8-4.9-8-9.5V6l8-4z" fill="url(#ico-bronze)" stroke="#f8cfa1" stroke-width="1.3"/>
      <polygon points="12,6.5 15.5,12 12,17.5 8.5,12" fill="#ffe2c2" opacity="0.4"/>
    </svg>`,
    silver: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#c5d2e1"/><stop offset="100%" stop-color="#6e7c8f"/></linearGradient></defs>
      <path d="M12 2L20 6v6.5c0 4.6-3.3 8-8 9.5-4.7-1.5-8-4.9-8-9.5V6l8-4z" fill="url(#ico-silver)" stroke="#ffffff" stroke-width="1.3"/>
      <path d="M12 4.5v15M6.5 8.5l11 0" stroke="#ffffff" stroke-width="1.1" opacity="0.55"/>
    </svg>`,
    iron: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-iron" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e3ecf6"/><stop offset="35%" stop-color="#7c8b9e"/><stop offset="68%" stop-color="#36404d"/><stop offset="100%" stop-color="#b4c3d4"/></linearGradient></defs>
      <polygon points="12,2 20.5,6.8 20.5,17.2 12,22 3.5,17.2 3.5,6.8" fill="url(#ico-iron)" stroke="#d8e3f0" stroke-width="1.4"/>
      <polygon points="12,6 17,9 17,15 12,18 7,15 7,9" fill="none" stroke="#eef5fc" stroke-width="1.1" opacity="0.7"/>
    </svg>`,
    gold: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff6a9"/><stop offset="45%" stop-color="#ffd026"/><stop offset="100%" stop-color="#a87000"/></linearGradient></defs>
      <polygon points="12,2 21,8.5 18,20.5 6,20.5 3,8.5" fill="url(#ico-gold)" stroke="#fff7bc" stroke-width="1.3"/>
      <polygon points="12,6 16.5,10 14.8,16.8 9.2,16.8 7.5,10" fill="#ffffff" opacity="0.32"/>
    </svg>`,
    emerald: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-emerald" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a7f3d0"/><stop offset="45%" stop-color="#10b981"/><stop offset="100%" stop-color="#04553d"/></linearGradient></defs>
      <polygon points="7.5,2.5 16.5,2.5 21,7.5 21,16.5 16.5,21.5 7.5,21.5 3,16.5 3,7.5" fill="url(#ico-emerald)" stroke="#a7f3d0" stroke-width="1.3"/>
      <polygon points="9,6.5 15,6.5 17.5,9.2 17.5,14.8 15,17.5 9,17.5 6.5,14.8 6.5,9.2" fill="#d1fae5" opacity="0.35"/>
    </svg>`,
    ruby: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-ruby" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fecdd3"/><stop offset="45%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#7f0f30"/></linearGradient></defs>
      <polygon points="12,2 21,9 12,22 3,9" fill="url(#ico-ruby)" stroke="#fda4af" stroke-width="1.3"/>
      <polyline points="3,9 9,10.5 12,2 15,10.5 21,9" fill="none" stroke="#ffe4e6" stroke-width="1" opacity="0.7"/>
      <polyline points="9,10.5 12,22 15,10.5" fill="none" stroke="#ffe4e6" stroke-width="1" opacity="0.55"/>
    </svg>`,
    diamond: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs><linearGradient id="ico-diamond" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f0f9ff"/><stop offset="40%" stop-color="#38bdf8"/><stop offset="75%" stop-color="#0284c7"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs>
      <polygon points="6.5,3 17.5,3 22,9.2 12,21.5 2,9.2" fill="url(#ico-diamond)" stroke="#e0f2fe" stroke-width="1.3"/>
      <polyline points="2,9.2 22,9.2" stroke="#ffffff" stroke-width="1" opacity="0.75"/>
      <polyline points="6.5,3 9,9.2 12,21.5 15,9.2 17.5,3" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.65"/>
    </svg>`,
    prismatic: `<svg viewBox="0 0 24 24" class="ore-emblem ore-emblem-prismatic" aria-hidden="true">
      <defs>
        <linearGradient id="ico-prismatic" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ff4d6d"/>
          <stop offset="22%" stop-color="#ffbe0b"/>
          <stop offset="46%" stop-color="#06d6a0"/>
          <stop offset="72%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#c084fc"/>
        </linearGradient>
      </defs>
      <polygon points="12,1.5 15.2,8.4 22.5,12 15.2,15.6 12,22.5 8.8,15.6 1.5,12 8.8,8.4" fill="url(#ico-prismatic)" stroke="#ffffff" stroke-width="1.3"/>
      <circle cx="12" cy="12" r="3" fill="#ffffff" opacity="0.75"/>
    </svg>`,
    symetrical: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs>
        <linearGradient id="ico-symetrical" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#60a5fa"/>
          <stop offset="45%" stop-color="#1e3a8a"/>
          <stop offset="100%" stop-color="#071133"/>
        </linearGradient>
      </defs>
      <polygon points="12,1.8 21,12 12,22.2 3,12" fill="url(#ico-symetrical)" stroke="#93c5fd" stroke-width="1.35"/>
      <polygon points="12,5.5 17.5,12 12,18.5 6.5,12" fill="none" stroke="#bfdbfe" stroke-width="1.15" opacity="0.85"/>
      <line x1="12" y1="1.8" x2="12" y2="22.2" stroke="#93c5fd" stroke-width="1" opacity="0.65"/>
    </svg>`,
    olympic: `<svg viewBox="0 0 24 24" class="ore-emblem ore-emblem-olympic" aria-hidden="true">
      <defs>
        <linearGradient id="ico-olympic" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stop-color="#ef4444"/>
          <stop offset="50%" stop-color="#a855f7"/>
          <stop offset="100%" stop-color="#2563eb"/>
        </linearGradient>
        <radialGradient id="ico-hollow-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#f5d0fe"/>
          <stop offset="55%" stop-color="#9333ea"/>
          <stop offset="100%" stop-color="#581c87" stop-opacity="0.2"/>
        </radialGradient>
      </defs>
      <circle cx="8" cy="12" r="6.2" fill="#ef4444" opacity="0.72"/>
      <circle cx="16" cy="12" r="6.2" fill="#2563eb" opacity="0.72"/>
      <circle cx="12" cy="12" r="6.8" fill="url(#ico-hollow-core)" stroke="#f5d0fe" stroke-width="1.3"/>
      <circle cx="12" cy="12" r="2.4" fill="#ffffff" opacity="0.9"/>
    </svg>`,
    champion: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs>
        <linearGradient id="ico-champion" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fffbeb"/>
          <stop offset="40%" stop-color="#fbbf24"/>
          <stop offset="78%" stop-color="#ea580c"/>
          <stop offset="100%" stop-color="#451a03"/>
        </linearGradient>
      </defs>
      <path d="M3 17.5L4.5 7l4.5 4.2L12 4l3 7.2L19.5 7 21 17.5H3z" fill="url(#ico-champion)" stroke="#fef08a" stroke-width="1.35" stroke-linejoin="round"/>
      <rect x="3.5" y="18.2" width="17" height="2.6" rx="1.2" fill="#f97316" stroke="#fef08a" stroke-width="0.9"/>
      <circle cx="12" cy="13.5" r="1.6" fill="#ffffff"/>
    </svg>`,
    universal: `<svg viewBox="0 0 24 24" class="ore-emblem ore-emblem-universal" aria-hidden="true">
      <defs>
        <radialGradient id="ico-univ-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="30%" stop-color="#00f5ff"/>
          <stop offset="68%" stop-color="#d946ef"/>
          <stop offset="100%" stop-color="#090024"/>
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="9.8" fill="url(#ico-univ-core)" stroke="#67e8f9" stroke-width="1.2"/>
      <ellipse cx="12" cy="12" rx="10.2" ry="3.8" transform="rotate(-28 12 12)" fill="none" stroke="#fde047" stroke-width="1.35"/>
      <ellipse cx="12" cy="12" rx="10.2" ry="3.8" transform="rotate(32 12 12)" fill="none" stroke="#f0abfc" stroke-width="1.1" opacity="0.9"/>
      <circle cx="12" cy="12" r="2.7" fill="#ffffff"/>
    </svg>`,
    exclusive: `<svg viewBox="0 0 24 24" class="ore-emblem" aria-hidden="true">
      <defs>
        <linearGradient id="ico-exclusive" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f3e8ff"/>
          <stop offset="45%" stop-color="#a855f7"/>
          <stop offset="100%" stop-color="#4c1d95"/>
        </linearGradient>
      </defs>
      <polygon points="12,1.6 15,8.2 22,9.1 16.8,14 18.2,21.2 12,17.6 5.8,21.2 7.2,14 2,9.1 9,8.2" fill="url(#ico-exclusive)" stroke="#e9d5ff" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="2.2" fill="#ffffff" opacity="0.9"/>
    </svg>`,
  };

  function getOreIcon(oreId) {
    return ORE_ICON_SVGS[oreId] || ORE_ICON_SVGS.unranked;
  }

  /**
   * Builds the complete Front & Back SVG anatomy markup.
   * Each interactive muscle polygon/path has `class="muscle-region"` and `data-muscle="<id>"`.
   */
  function renderBodygraphSVG() {
    return `
      <svg id="bodygraph-svg" viewBox="0 0 640 432" role="img" aria-label="Interactive human body muscle rank map showing front and back views">
        <defs>
          <!-- Neutral non-tracked body gradient -->
          <linearGradient id="bg-neutral" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#586375"/>
            <stop offset="100%" stop-color="#3b4352"/>
          </linearGradient>
          <linearGradient id="bg-face" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#e5ebf5"/>
            <stop offset="100%" stop-color="#cbd5e4"/>
          </linearGradient>

          <!-- Ore Rank Fills -->
          <linearGradient id="ore-fill-unranked" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#4e586b"/>
            <stop offset="100%" stop-color="#323949"/>
          </linearGradient>

          <linearGradient id="ore-fill-feather" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#e2e8f0"/>
            <stop offset="100%" stop-color="#cbd5e1"/>
          </linearGradient>

          <linearGradient id="ore-fill-wood" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#9e653b"/>
            <stop offset="50%" stop-color="#6e4120"/>
            <stop offset="100%" stop-color="#472712"/>
          </linearGradient>

          <linearGradient id="ore-fill-stone" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#a2adbc"/>
            <stop offset="50%" stop-color="#747f8e"/>
            <stop offset="100%" stop-color="#4e5663"/>
          </linearGradient>

          <linearGradient id="ore-fill-copper" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fdba74"/>
            <stop offset="48%" stop-color="#d96b27"/>
            <stop offset="100%" stop-color="#8a3a12"/>
          </linearGradient>

          <linearGradient id="ore-fill-bronze" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f2b278"/>
            <stop offset="48%" stop-color="#c67438"/>
            <stop offset="100%" stop-color="#7c4017"/>
          </linearGradient>

          <linearGradient id="ore-fill-silver" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f8fbff"/>
            <stop offset="45%" stop-color="#c4d1e0"/>
            <stop offset="100%" stop-color="#7d8c9e"/>
          </linearGradient>

          <linearGradient id="ore-fill-iron" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#dde6f2"/>
            <stop offset="32%" stop-color="#8595a9"/>
            <stop offset="68%" stop-color="#3b4553"/>
            <stop offset="100%" stop-color="#a7b7ca"/>
          </linearGradient>

          <linearGradient id="ore-fill-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff49c"/>
            <stop offset="45%" stop-color="#f7c519"/>
            <stop offset="100%" stop-color="#a87000"/>
          </linearGradient>

          <linearGradient id="ore-fill-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#7fffd4"/>
            <stop offset="48%" stop-color="#10b981"/>
            <stop offset="100%" stop-color="#045e43"/>
          </linearGradient>

          <linearGradient id="ore-fill-ruby" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff9eb5"/>
            <stop offset="48%" stop-color="#f43f5e"/>
            <stop offset="100%" stop-color="#881337"/>
          </linearGradient>

          <linearGradient id="ore-fill-diamond" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#e8f8ff"/>
            <stop offset="38%" stop-color="#38bdf8"/>
            <stop offset="72%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#a5f3fc"/>
          </linearGradient>

          <!-- Animated full-spectrum Prismatic gradient -->
          <linearGradient id="ore-fill-prismatic" x1="0%" y1="0%" x2="100%" y2="100%" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ff4d6d">
              <animate attributeName="stop-color" values="#ff4d6d;#ffbe0b;#06d6a0;#38bdf8;#a855f7;#ff4d6d" dur="4.2s" repeatCount="indefinite"/>
            </stop>
            <stop offset="33%" stop-color="#ffbe0b">
              <animate attributeName="stop-color" values="#ffbe0b;#06d6a0;#38bdf8;#a855f7;#ff4d6d;#ffbe0b" dur="4.2s" repeatCount="indefinite"/>
            </stop>
            <stop offset="66%" stop-color="#06d6a0">
              <animate attributeName="stop-color" values="#06d6a0;#38bdf8;#a855f7;#ff4d6d;#ffbe0b;#06d6a0" dur="4.2s" repeatCount="indefinite"/>
            </stop>
            <stop offset="100%" stop-color="#a855f7">
              <animate attributeName="stop-color" values="#a855f7;#ff4d6d;#ffbe0b;#06d6a0;#38bdf8;#a855f7" dur="4.2s" repeatCount="indefinite"/>
            </stop>
          </linearGradient>

          <!-- Symetrical — deep abyssal dark blue -->
          <linearGradient id="ore-fill-symetrical" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#3b82f6"/>
            <stop offset="38%" stop-color="#1e3a8a"/>
            <stop offset="75%" stop-color="#0a1647"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>

          <!-- Olympic — Ultimate Gojo Red + Hollow Purple core + Limitless Blue -->
          <linearGradient id="ore-fill-olympic" x1="0%" y1="0%" x2="100%" y2="100%" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ff1e42">
              <animate attributeName="stop-color" values="#ff1e42;#a855f7;#2563eb;#a855f7;#ff1e42" dur="2.8s" repeatCount="indefinite"/>
            </stop>
            <stop offset="35%" stop-color="#c026d3">
              <animate attributeName="stop-color" values="#c026d3;#f0abfc;#7e22ce;#e879f9;#c026d3" dur="2.8s" repeatCount="indefinite"/>
            </stop>
            <stop offset="65%" stop-color="#9333ea">
              <animate attributeName="stop-color" values="#9333ea;#60a5fa;#ef4444;#c084fc;#9333ea" dur="2.8s" repeatCount="indefinite"/>
            </stop>
            <stop offset="100%" stop-color="#2563eb">
              <animate attributeName="stop-color" values="#2563eb;#c026d3;#ff1e42;#9333ea;#2563eb" dur="2.8s" repeatCount="indefinite"/>
            </stop>
          </linearGradient>

          <!-- Champion — Solar Obsidian & Molten Gold-Orange Crown -->
          <linearGradient id="ore-fill-champion" x1="0%" y1="0%" x2="100%" y2="100%" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fffbeb">
              <animate attributeName="stop-color" values="#fffbeb;#f59e0b;#ea580c;#fbbf24;#fffbeb" dur="3.0s" repeatCount="indefinite"/>
            </stop>
            <stop offset="48%" stop-color="#f97316">
              <animate attributeName="stop-color" values="#f97316;#fde047;#b45309;#f97316;#f97316" dur="3.0s" repeatCount="indefinite"/>
            </stop>
            <stop offset="100%" stop-color="#451a03">
              <animate attributeName="stop-color" values="#451a03;#c2410c;#7c2d12;#451a03;#451a03" dur="3.0s" repeatCount="indefinite"/>
            </stop>
          </linearGradient>

          <!-- Universal — INSANE Cosmic Supernova Nebula Plasma -->
          <linearGradient id="ore-fill-universal" x1="0%" y1="0%" x2="100%" y2="100%" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#00f5ff">
              <animate attributeName="stop-color" values="#00f5ff;#d946ef;#fde047;#38bdf8;#00f5ff" dur="2.2s" repeatCount="indefinite"/>
            </stop>
            <stop offset="28%" stop-color="#1e0542">
              <animate attributeName="stop-color" values="#1e0542;#7c3aed;#090024;#c026d3;#1e0542" dur="2.2s" repeatCount="indefinite"/>
            </stop>
            <stop offset="56%" stop-color="#f0abfc">
              <animate attributeName="stop-color" values="#f0abfc;#00f5ff;#f43f5e;#fde047;#f0abfc" dur="2.2s" repeatCount="indefinite"/>
            </stop>
            <stop offset="82%" stop-color="#4c1d95">
              <animate attributeName="stop-color" values="#4c1d95;#0284c7;#a21caf;#090024;#4c1d95" dur="2.2s" repeatCount="indefinite"/>
            </stop>
            <stop offset="100%" stop-color="#fde047">
              <animate attributeName="stop-color" values="#fde047;#00f5ff;#d946ef;#ffffff;#fde047" dur="2.2s" repeatCount="indefinite"/>
            </stop>
          </linearGradient>

          <!-- Recovery Mode Fills -->
          <linearGradient id="rec-fill-fresh" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#34d399"/>
            <stop offset="100%" stop-color="#059669"/>
          </linearGradient>
          <linearGradient id="rec-fill-recovering" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fbbf24"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
          <linearGradient id="rec-fill-fatigued" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#c084fc"/>
            <stop offset="100%" stop-color="#7c3aed"/>
          </linearGradient>

          <!-- Glow Filters for High Tiers -->
          <filter id="glow-soft" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.6" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="glow-gem" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="glow-prismatic" x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="5.5" result="blur"/>
            <feColorMatrix in="blur" type="saturate" values="1.6" result="satBlur"/>
            <feMerge>
              <feMergeNode in="satBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="glow-olympic" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="6.5" result="blur"/>
            <feColorMatrix in="blur" type="saturate" values="2.1" result="satBlur"/>
            <feMerge>
              <feMergeNode in="satBlur"/>
              <feMergeNode in="satBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="glow-universal" x="-55%" y="-55%" width="210%" height="210%">
            <feGaussianBlur stdDeviation="8.5" result="outerBlur"/>
            <feGaussianBlur stdDeviation="3.2" result="innerBlur"/>
            <feColorMatrix in="outerBlur" type="saturate" values="2.6" result="cosmicBlur"/>
            <feMerge>
              <feMergeNode in="cosmicBlur"/>
              <feMergeNode in="cosmicBlur"/>
              <feMergeNode in="innerBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <!-- View Headers -->
        <text x="165" y="22" text-anchor="middle" class="svg-view-label">FRONT</text>
        <text x="475" y="22" text-anchor="middle" class="svg-view-label">BACK</text>

        <!-- ==================== FRONT FIGURE (center x = 165) ==================== -->
        <g id="figure-front" transform="translate(0, 6)">
          <!-- Head & Hair -->
          <path class="body-base" d="M148 44 C148 31 182 31 182 44 C183 58 179 70 165 73 C151 70 147 58 148 44 Z" fill="url(#bg-face)"/>
          <path class="body-hair" d="M147 45 C146 28 160 22 174 26 C183 28 186 38 183 47 C180 41 176 38 171 39 C165 40 158 36 153 40 C150 42 149 44 147 45 Z" fill="#647082"/>
          <!-- Neck -->
          <path class="body-base" d="M155 70 L175 70 L178 84 L152 84 Z" fill="url(#bg-neutral)"/>

          <!-- Upper Traps (Front collar -> Back group) -->
          <path class="muscle-region" data-muscle="back" d="M153 76 L133 88 L155 92 Z"/>
          <path class="muscle-region" data-muscle="back" d="M177 76 L197 88 L175 92 Z"/>

          <!-- SHOULDERS (Front Delts) -->
          <path class="muscle-region" data-muscle="shoulders" d="M133 88 C117 91 107 104 106 123 C114 128 122 127 128 119 L134 102 Z"/>
          <path class="muscle-region" data-muscle="shoulders" d="M197 88 C213 91 223 104 224 123 C216 128 208 127 202 119 L196 102 Z"/>

          <!-- CHEST (Left & Right Pecs) -->
          <path class="muscle-region" data-muscle="chest" d="M164 90 L134 89 L128 119 C132 135 147 141 164 136 Z"/>
          <path class="muscle-region" data-muscle="chest" d="M166 90 L196 89 L202 119 C198 135 183 141 166 136 Z"/>

          <!-- BICEPS (Front Upper Arms) -->
          <path class="muscle-region" data-muscle="biceps" d="M106 123 C101 139 98 154 96 168 L115 171 C120 154 124 138 127 121 C120 127 112 128 106 123 Z"/>
          <path class="muscle-region" data-muscle="biceps" d="M224 123 C229 139 232 154 234 168 L215 171 C210 154 206 138 203 121 C210 127 218 128 224 123 Z"/>

          <!-- FOREARMS (Front) -->
          <path class="muscle-region" data-muscle="forearms" d="M96 169 C88 184 82 203 78 219 L93 223 C102 207 110 190 115 172 Z"/>
          <path class="muscle-region" data-muscle="forearms" d="M234 169 C242 184 248 203 252 219 L237 223 C228 207 220 190 215 172 Z"/>

          <!-- Hands (Neutral) -->
          <path class="body-base" d="M78 220 C70 227 66 237 70 245 C75 251 85 249 91 240 L94 224 Z" fill="url(#bg-neutral)"/>
          <path class="body-base" d="M252 220 C260 227 264 237 260 245 C255 251 245 249 239 240 L236 224 Z" fill="url(#bg-neutral)"/>

          <!-- ABS & CORE (6-Pack + Obliques) -->
          <!-- Obliques -->
          <path class="muscle-region" data-muscle="abs" d="M130 132 L149 140 L149 194 L134 204 C131 180 132 154 130 132 Z"/>
          <path class="muscle-region" data-muscle="abs" d="M200 132 L181 140 L181 194 L196 204 C199 180 198 154 200 132 Z"/>
          <!-- Rectus Abdominis (6 distinct segments) -->
          <path class="muscle-region" data-muscle="abs" d="M150 138 L164 138 L164 156 L150 156 Z"/>
          <path class="muscle-region" data-muscle="abs" d="M166 138 L180 138 L180 156 L166 156 Z"/>
          <path class="muscle-region" data-muscle="abs" d="M150 158 L164 158 L164 176 L150 176 Z"/>
          <path class="muscle-region" data-muscle="abs" d="M166 158 L180 158 L180 176 L166 176 Z"/>
          <path class="muscle-region" data-muscle="abs" d="M150 178 L164 178 L164 208 L152 197 Z"/>
          <path class="muscle-region" data-muscle="abs" d="M166 178 L180 178 L178 197 L166 208 Z"/>

          <!-- Pelvis center (Neutral) -->
          <path class="body-base" d="M134 205 L151 199 L165 215 L179 199 L196 205 L186 225 L165 232 L144 225 Z" fill="url(#bg-neutral)"/>

          <!-- LEGS (Front Quads — Outer Sweep, Rectus Femoris, Inner Teardrop) -->
          <!-- Left Leg Quads -->
          <path class="muscle-region" data-muscle="legs" d="M134 207 C121 232 120 268 128 298 L142 300 C140 272 141 242 146 218 Z"/>
          <path class="muscle-region" data-muscle="legs" d="M146 218 L161 232 C161 260 156 284 151 302 L142 300 C140 272 141 242 146 218 Z"/>
          <!-- Right Leg Quads -->
          <path class="muscle-region" data-muscle="legs" d="M196 207 C209 232 210 268 202 298 L188 300 C190 272 189 242 184 218 Z"/>
          <path class="muscle-region" data-muscle="legs" d="M184 218 L169 232 C169 260 174 284 179 302 L188 300 C190 272 189 242 184 218 Z"/>

          <!-- Knees (Neutral) -->
          <path class="body-base" d="M128 299 L152 302 L150 318 L129 318 Z" fill="url(#bg-neutral)"/>
          <path class="body-base" d="M178 302 L202 299 L201 318 L180 318 Z" fill="url(#bg-neutral)"/>

          <!-- Front Calves / Shins (Legs) -->
          <path class="muscle-region" data-muscle="legs" d="M128 319 C121 339 124 364 132 384 L147 384 C153 364 154 340 150 319 Z"/>
          <path class="muscle-region" data-muscle="legs" d="M180 319 C176 340 177 364 183 384 L198 384 C206 364 209 339 202 319 Z"/>

          <!-- Feet (Neutral) -->
          <path class="body-base" d="M132 385 L147 385 L150 403 C142 409 123 411 116 406 C115 401 124 395 132 385 Z" fill="url(#bg-neutral)"/>
          <path class="body-base" d="M183 385 L198 385 C206 395 215 401 214 406 C207 411 188 409 180 403 Z" fill="url(#bg-neutral)"/>
        </g>

        <!-- Center Subtle Divider -->
        <line x1="320" y1="36" x2="320" y2="412" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 6"/>

        <!-- ==================== BACK FIGURE (center x = 475) ==================== -->
        <g id="figure-back" transform="translate(0, 6)">
          <!-- Back of Head -->
          <path class="body-base" d="M458 44 C458 29 492 29 492 44 C493 58 488 70 475 72 C462 70 457 58 458 44 Z" fill="#596476"/>
          <!-- Back of Neck -->
          <path class="body-base" d="M464 70 L486 70 L489 84 L461 84 Z" fill="url(#bg-neutral)"/>

          <!-- BACK (Upper Traps + Rhomboids Diamond + Sweeping Lats + Lower Back) -->
          <!-- Upper/Mid Traps -->
          <path class="muscle-region" data-muscle="back" d="M462 77 L443 89 L460 116 L474 140 L474 82 Z"/>
          <path class="muscle-region" data-muscle="back" d="M488 77 L507 89 L490 116 L476 140 L476 82 Z"/>
          <!-- Left & Right Lats -->
          <path class="muscle-region" data-muscle="back" d="M438 118 L460 117 L474 143 L463 179 L444 172 C439 154 437 136 438 118 Z"/>
          <path class="muscle-region" data-muscle="back" d="M512 118 L490 117 L476 143 L487 179 L506 172 C511 154 513 136 512 118 Z"/>
          <!-- Lower Back Erectors -->
          <path class="muscle-region" data-muscle="back" d="M445 174 L474 181 L474 206 L446 202 Z"/>
          <path class="muscle-region" data-muscle="back" d="M505 174 L476 181 L476 206 L504 202 Z"/>

          <!-- SHOULDERS (Rear Delts) -->
          <path class="muscle-region" data-muscle="shoulders" d="M443 89 C426 92 417 104 416 123 C424 128 432 125 438 117 L454 109 Z"/>
          <path class="muscle-region" data-muscle="shoulders" d="M507 89 C524 92 533 104 534 123 C526 128 518 125 512 117 L496 109 Z"/>

          <!-- TRICEPS (Back Upper Arms) -->
          <path class="muscle-region" data-muscle="triceps" d="M416 123 C410 139 407 154 406 169 L425 172 C431 154 435 138 438 119 C431 126 423 128 416 123 Z"/>
          <path class="muscle-region" data-muscle="triceps" d="M534 123 C540 139 543 154 544 169 L525 172 C519 154 515 138 512 119 C519 126 527 128 534 123 Z"/>

          <!-- FOREARMS (Back) -->
          <path class="muscle-region" data-muscle="forearms" d="M406 170 C398 185 392 203 388 219 L403 223 C412 207 420 190 425 173 Z"/>
          <path class="muscle-region" data-muscle="forearms" d="M544 170 C552 185 558 203 562 219 L547 223 C538 207 530 190 525 173 Z"/>

          <!-- Hands (Neutral) -->
          <path class="body-base" d="M388 220 C380 227 376 237 380 245 C385 251 395 249 401 240 L404 224 Z" fill="url(#bg-neutral)"/>
          <path class="body-base" d="M562 220 C570 227 574 237 570 245 C565 251 555 249 549 240 L546 224 Z" fill="url(#bg-neutral)"/>

          <!-- LEGS (Back Glutes, Hamstrings, Calves) -->
          <!-- Glutes -->
          <path class="muscle-region" data-muscle="legs" d="M446 203 L474 207 L474 238 C459 242 444 235 440 222 C439 213 441 207 446 203 Z"/>
          <path class="muscle-region" data-muscle="legs" d="M504 203 L476 207 L476 238 C491 242 506 235 510 222 C511 213 509 207 504 203 Z"/>
          <!-- Hamstrings -->
          <path class="muscle-region" data-muscle="legs" d="M440 225 C433 250 434 278 440 302 L463 302 C469 279 472 256 472 240 C458 242 446 236 440 225 Z"/>
          <path class="muscle-region" data-muscle="legs" d="M510 225 C517 250 516 278 510 302 L487 302 C481 279 478 256 478 240 C492 242 504 236 510 225 Z"/>
          <!-- Back of Knees (Neutral) -->
          <path class="body-base" d="M440 303 L463 303 L461 317 L441 317 Z" fill="url(#bg-neutral)"/>
          <path class="body-base" d="M487 303 L510 303 L509 317 L489 317 Z" fill="url(#bg-neutral)"/>
          <!-- Calves (Gastrocnemius) -->
          <path class="muscle-region" data-muscle="legs" d="M440 318 C432 338 434 362 442 384 L457 384 C464 362 466 338 461 318 Z"/>
          <path class="muscle-region" data-muscle="legs" d="M489 318 C484 338 486 362 493 384 L508 384 C516 362 518 338 510 318 Z"/>
          <!-- Heels / Feet (Neutral) -->
          <path class="body-base" d="M442 385 L457 385 L459 403 C452 409 434 410 427 406 C426 401 434 395 442 385 Z" fill="url(#bg-neutral)"/>
          <path class="body-base" d="M493 385 L508 385 C516 395 524 401 523 406 C516 410 498 409 491 403 Z" fill="url(#bg-neutral)"/>
        </g>
      </svg>
    `;
  }

  /**
   * Applies each muscle's current Ore Rank fill, stroke tint, and glow effect
   * onto all corresponding Front & Back regions inside the Bodygraph SVG.
   */
  function updateBodygraph(muscles, demoOreOverride = null, recoveryMode = false) {
    const svg = document.getElementById("bodygraph-svg");
    if (!svg) return;

    const muscleMap = {};
    for (const m of muscles) {
      muscleMap[m.id] = m;
    }

    const regions = svg.querySelectorAll(".muscle-region");
    regions.forEach((el) => {
      const mId = el.dataset.muscle;
      const muscle = muscleMap[mId];

      if (recoveryMode) {
        const st = muscle?.recovery?.status || "fresh";
        el.setAttribute("fill", `url(#rec-fill-${st})`);
        el.dataset.ore = st;
        el.removeAttribute("filter");
        return;
      }

      const oreId = demoOreOverride
        ? demoOreOverride[mId] || "unranked"
        : muscle?.rank?.ore_id || "unranked";

      el.setAttribute("fill", `url(#ore-fill-${oreId})`);
      el.dataset.ore = oreId;

      if (oreId === "universal") {
        el.setAttribute("filter", "url(#glow-universal)");
      } else if (oreId === "olympic" || oreId === "champion") {
        el.setAttribute("filter", "url(#glow-olympic)");
      } else if (oreId === "prismatic") {
        el.setAttribute("filter", "url(#glow-prismatic)");
      } else if (oreId === "symetrical" || oreId === "diamond" || oreId === "ruby" || oreId === "emerald") {
        el.setAttribute("filter", "url(#glow-gem)");
      } else if (oreId === "gold") {
        el.setAttribute("filter", "url(#glow-soft)");
      } else {
        el.removeAttribute("filter");
      }
    });
  }

  return {
    getOreIcon,
    renderBodygraphSVG,
    updateBodygraph,
  };
})();
