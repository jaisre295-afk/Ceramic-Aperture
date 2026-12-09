/**
 * Level registry and all 10 sequentially unlockable puzzle-platformer chambers
 * for Ceramic Aperture.
 *
 * Coordinate convention:
 * - World Y: ~0 (ceiling) to 640 (chasm floor), standard ground top at y = 500
 * - Player radius: 18px; max jump height ~128px; max flat jump span ~250px
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  const TOTAL_CHAMBERS = 10;

  const SKIN_CATALOG = [
    {
      id: 'ceramic',
      name: 'Ceramic Orb',
      rarity: 'BASIC',
      subtitle: 'Original Reliquary',
      powerName: 'Clay Pulse',
      powerDesc: 'Steady stoneware bolt (continuous)',
      cooldown: 0,
      damage: 1,
      requiredLevel: 0,
      cost: 0,
      colors: { light: '#99e6d8', mid: '#3b8c8e', dark: '#143c44', accent: '#f2a444' },
    },
    {
      id: 'fire',
      name: 'Fire Skin',
      rarity: 'RARE',
      subtitle: 'Blazing Kiln Glaze',
      powerName: 'Fireball',
      powerDesc: 'Fast scorching blaze (2 dmg)',
      cooldown: 0,
      damage: 2,
      requiredLevel: 1,
      cost: 30,
      colors: { light: '#ffe29a', mid: '#e86a2c', dark: '#6b1d12', accent: '#ffd56b' },
    },
    {
      id: 'ice',
      name: 'Ice Skin',
      rarity: 'RARE',
      subtitle: 'Frost Porcelain',
      powerName: 'Frost Shard',
      powerDesc: 'Freezes monsters & chills bosses',
      cooldown: 0,
      damage: 1,
      requiredLevel: 2,
      cost: 45,
      colors: { light: '#e2fbff', mid: '#5cc4e8', dark: '#184b6e', accent: '#b3f4ff' },
    },
    {
      id: 'thunder',
      name: 'Thunder Skin',
      rarity: 'RARE',
      subtitle: 'Storm-Fired Seal',
      powerName: 'Lightning Arc',
      powerDesc: 'Instant chain lightning (3 dmg)',
      cooldown: 0,
      damage: 3,
      requiredLevel: 4,
      cost: 65,
      colors: { light: '#fff6b0', mid: '#d9a426', dark: '#2d3561', accent: '#7ce8ff' },
    },
    {
      id: 'shadow',
      name: 'Shadow Skin',
      rarity: 'PREMIUM',
      subtitle: 'Obsidian Kintsugi',
      powerName: 'Shadow Wave',
      powerDesc: 'Wide obsidian crescent (3 dmg)',
      cooldown: 0,
      damage: 3,
      requiredLevel: 6,
      cost: 90,
      colors: { light: '#d6b8ff', mid: '#4b3078', dark: '#110b21', accent: '#f2c15a' },
    },
    {
      id: 'nature',
      name: 'Nature Skin',
      rarity: 'PREMIUM',
      subtitle: 'Imperial Celadon',
      powerName: 'Energy Leaf',
      powerDesc: 'Weaving energy leaf (2 dmg)',
      cooldown: 0,
      damage: 2,
      requiredLevel: 8,
      cost: 115,
      colors: { light: '#d8ffb8', mid: '#3a9c60', dark: '#123823', accent: '#ffe484' },
    },
  ];

  const BOSS_CATALOG = [
    { id: 1, name: 'Sunclay Warden', title: 'Guardian of the Threshold', style: 'warden', maxHp: 10, radius: 34, speed: 95, shotInterval: 2.5, jumpInterval: 3.0, colors: { body: '#d97a46', dark: '#5e2814', accent: '#ffe18c', eye: '#fff7d6' } },
    { id: 2, name: 'Terracotta Colossus', title: 'Stairway Titan', style: 'colossus', maxHp: 12, radius: 36, speed: 102, shotInterval: 2.35, jumpInterval: 2.75, colors: { body: '#c45435', dark: '#4c180f', accent: '#ffb86c', eye: '#e0fbfc' } },
    { id: 3, name: 'Censer Fiend', title: 'Swinging Flame Keeper', style: 'censer', maxHp: 14, radius: 35, speed: 110, shotInterval: 2.2, jumpInterval: 2.6, colors: { body: '#b83b3b', dark: '#450e15', accent: '#ff964f', eye: '#fff08a' } },
    { id: 4, name: 'Twin-Flue Chimera', title: 'Harmonic Kiln Beast', style: 'chimera', maxHp: 16, radius: 36, speed: 118, shotInterval: 2.05, jumpInterval: 2.45, colors: { body: '#2c8c99', dark: '#0e3640', accent: '#ffd166', eye: '#ff7b54' } },
    { id: 5, name: 'Celadon Leviathan', title: 'Aqueduct Drake', style: 'leviathan', maxHp: 18, radius: 37, speed: 124, shotInterval: 1.95, jumpInterval: 2.35, colors: { body: '#2d936c', dark: '#103b2a', accent: '#a8ffdb', eye: '#ffe66d' } },
    { id: 6, name: 'Brazier Warlord', title: 'Master of Cinders', style: 'warlord', maxHp: 20, radius: 38, speed: 130, shotInterval: 1.85, jumpInterval: 2.25, colors: { body: '#8f3929', dark: '#300f0b', accent: '#ff6f3c', eye: '#fff1a8' } },
    { id: 7, name: 'Echo Specter', title: 'Hollow Runic Idol', style: 'specter', maxHp: 22, radius: 36, speed: 138, shotInterval: 1.75, jumpInterval: 2.15, colors: { body: '#5a4b8c', dark: '#1d1538', accent: '#7ce8ff', eye: '#e0d4ff' } },
    { id: 8, name: 'Obsidian Forgemaster', title: 'Molten Heart Golem', style: 'forgemaster', maxHp: 24, radius: 39, speed: 136, shotInterval: 1.65, jumpInterval: 2.05, colors: { body: '#3e3a4a', dark: '#14121a', accent: '#ff5e3a', eye: '#ffd06b' } },
    { id: 9, name: 'Starlit Seraph', title: 'Celestial Kiln Construct', style: 'seraph', maxHp: 26, radius: 38, speed: 146, shotInterval: 1.55, jumpInterval: 1.95, colors: { body: '#4062bb', dark: '#172554', accent: '#fef08a', eye: '#ffffff' } },
    { id: 10, name: 'Kiln Sovereign', title: 'Ancient Aperture Core', style: 'sovereign', maxHp: 30, radius: 42, speed: 155, shotInterval: 1.45, jumpInterval: 1.85, colors: { body: '#9c6326', dark: '#2d1607', accent: '#fff1a6', eye: '#7df9ff' } },
  ];

  const CHAMBER_DEFINITIONS = [
    // LEVEL 1: Sunlit Threshold — Gentle intro: jumping, upper secret shelf, floor switch, first Iris bridge
    {
      id: 1,
      roman: 'I',
      title: 'Sunlit Threshold',
      subtitle: 'Outer Firing Vault',
      objective: 'Awaken the Forest Iris & Ring Trio',
      worldWidth: 2150,
      worldHeight: 640,
      spawn: { x: 110, y: 460 },
      exit: { x: 1990, y: 420 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 520, h: 160, style: 'stone' },
        { id: 'p2', x: 630, y: 460, w: 220, h: 200, style: 'clay' },
        { id: 'p3', x: 950, y: 500, w: 380, h: 160, style: 'stone' },
        { id: 'hb1', x: 1365, y: 470, w: 245, h: 26, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'hb_ring1', x: 500, y: 445, w: 100, h: 20, style: 'goldenBridge', hiddenUntilPuzzle: 'ring_l1' },
        { id: 'p4', x: 1645, y: 500, w: 505, h: 160, style: 'stone' },
        { id: 'p_sec', x: 540, y: 315, w: 190, h: 24, style: 'clay' },
        { id: 'p_step', x: 760, y: 375, w: 120, h: 24, style: 'clay' },
        { id: 'p_high1', x: 280, y: 385, w: 120, h: 22, style: 'clay' },
      ],
      movingPlatforms: [],
      hazards: [],
      gates: [
        { id: 'g1', x: 1180, y: 370, w: 30, h: 130, openedBySwitch: 'sw1' },
      ],
      switches: [
        { id: 'sw1', x: 1030, y: 488, targetGateId: 'g1' },
      ],
      apertures: [
        {
          id: 'ap1',
          x: 1275,
          y: 452,
          initialAngle: -0.9,
          initialFocus: 0.22,
          targetAngle: 0.78,
          targetFocus: 0.64,
          revealsIds: ['hb1'],
          unlocksGateIds: [],
          label: 'Bridge Seal',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 995, y: 452 },
      ],
      symbols: [
        { id: 's1', x: 740, y: 415 },
        { id: 's2', x: 615, y: 270, secret: true },
        { id: 's3', x: 1490, y: 422 },
      ],
      secretZones: [
        { id: 'sec1', x: 525, y: 220, w: 220, h: 105, label: 'Sunlit Ledge' },
      ],
      irisRings: [
        { id: 'r1_1', groupId: 'ring_l1', x: 425, y: 410, revealsIds: ['hb_ring1'] },
        { id: 'r1_2', groupId: 'ring_l1', x: 515, y: 365, revealsIds: ['hb_ring1'] },
        { id: 'r1_3', groupId: 'ring_l1', x: 590, y: 395, revealsIds: ['hb_ring1'] },
      ],
      updraftVents: [
        { id: 'v1_1', x: 470, y: 500, w: 58, h: 200, alwaysOn: true },
      ],
    },

    // LEVEL 2: Terracotta Steps — Ascending Iris staircase + under-overhang secret shelf
    {
      id: 2,
      roman: 'II',
      title: 'Terracotta Steps',
      subtitle: 'Kiln Stairway',
      objective: 'Ring Both Canopy Bells to Ride the Updraft',
      worldWidth: 2350,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 2205, y: 260 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 420, h: 160, style: 'stone' },
        { id: 'p2', x: 520, y: 430, w: 170, h: 230, style: 'clay' },
        { id: 'p3', x: 790, y: 370, w: 190, h: 290, style: 'clay' },
        { id: 'p4', x: 1320, y: 450, w: 360, h: 210, style: 'stone' },
        { id: 'p_sec', x: 1030, y: 525, w: 220, h: 28, style: 'clay' },
        // Two-step golden staircase revealed by ap1 leading up to high exit balcony
        { id: 'hb1', x: 1730, y: 410, w: 115, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'hb2', x: 1875, y: 350, w: 115, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p5', x: 2020, y: 340, w: 330, h: 320, style: 'stone' },
        { id: 'p_high1', x: 560, y: 315, w: 130, h: 22, style: 'clay' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 1020, y: 385, w: 130, h: 24, axis: 'x', range: 165, speed: 1.35, phase: 0.4 },
      ],
      hazards: [
        { id: 'hz1', type: 'emberSpike', x: 1475, y: 434, w: 54, h: 16 },
      ],
      gates: [],
      switches: [],
      apertures: [
        {
          id: 'ap1',
          x: 1615,
          y: 402,
          initialAngle: 1.9,
          initialFocus: 0.85,
          targetAngle: -0.65,
          targetFocus: 0.52,
          revealsIds: ['hb1', 'hb2'],
          unlocksGateIds: [],
          label: 'Stairway Seal',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1375, y: 402 },
      ],
      symbols: [
        { id: 's1', x: 605, y: 385 },
        { id: 's2', x: 1140, y: 480, secret: true },
        { id: 's3', x: 1932, y: 305 },
      ],
      secretZones: [
        { id: 'sec1', x: 1015, y: 450, w: 250, h: 90, label: 'Under-Kiln Shelf' },
      ],
      ceramicBells: [
        { id: 'b2_1', groupId: 'bell_l2', x: 605, y: 345 },
        { id: 'b2_2', groupId: 'bell_l2', x: 885, y: 290 },
      ],
      updraftVents: [
        { id: 'v2_1', x: 1005, y: 525, w: 68, h: 210, alwaysOn: false, activatedBy: 'bell_l2' },
      ],
      bouncePads: [
        { id: 'bp2_1', x: 650, y: 430, power: 780 },
      ],
    },

    // LEVEL 3: Ember Pendulums — Out-of-phase twin pendulums + Iris-revealed backward secret loft
    {
      id: 3,
      roman: 'III',
      title: 'Ember Pendulums',
      subtitle: 'Censer Corridor',
      objective: 'Restore the Frost Relic & Defeat the Frost Sentinel',
      worldWidth: 2450,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 2295, y: 420 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 460, h: 160, style: 'stone' },
        { id: 'p2', x: 580, y: 470, w: 340, h: 190, style: 'clay' },
        { id: 'p3', x: 1040, y: 440, w: 380, h: 220, style: 'stone' },
        { id: 'hb_sec', x: 1125, y: 330, w: 140, h: 22, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'hb_relic3', x: 935, y: 445, w: 95, h: 22, style: 'goldenBridge', hiddenUntilPuzzle: 'relic_l3' },
        { id: 'p_sec', x: 920, y: 250, w: 185, h: 24, style: 'clay' },
        { id: 'p4', x: 1540, y: 470, w: 340, h: 190, style: 'clay' },
        { id: 'p5', x: 1995, y: 500, w: 455, h: 160, style: 'stone' },
        { id: 'p_mid', x: 920, y: 375, w: 95, h: 22, style: 'clay', icy: true },
      ],
      movingPlatforms: [],
      hazards: [
        { id: 'hz1', type: 'pendulum', x: 750, y: 240, length: 170, amplitude: 0.72, speed: 1.95, phase: 0, radius: 19 },
        { id: 'hz2', type: 'pendulum', x: 1710, y: 240, length: 170, amplitude: 0.78, speed: 1.95, phase: Math.PI, radius: 19 },
        { id: 'hz3', type: 'emberSpike', x: 1685, y: 454, w: 46, h: 16 },
      ],
      gates: [
        { id: 'g1', x: 2110, y: 370, w: 30, h: 130, openedBySwitch: 'sw1' },
      ],
      switches: [
        { id: 'sw1', x: 1815, y: 458, targetGateId: 'g1' },
      ],
      apertures: [
        {
          id: 'ap1',
          x: 1345,
          y: 392,
          initialAngle: -1.4,
          initialFocus: 0.16,
          targetAngle: 0.42,
          targetFocus: 0.72,
          revealsIds: ['hb_sec'],
          unlocksGateIds: [],
          label: 'Sanctum Beam',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1095, y: 392 },
      ],
      symbols: [
        { id: 's1', x: 750, y: 418 },
        { id: 's2', x: 1012, y: 205, secret: true },
        { id: 's3', x: 1710, y: 418 },
      ],
      secretZones: [
        { id: 'sec1', x: 905, y: 165, w: 215, h: 95, label: 'Lantern Loft' },
      ],
      relicShards: [
        { id: 'rs3_1', pedestalId: 'relic_l3', x: 390, y: 455 },
        { id: 'rs3_2', pedestalId: 'relic_l3', x: 840, y: 425 },
      ],
      relicPedestals: [
        { id: 'relic_l3', x: 1185, y: 440, label: 'Frost Relic', revealsIds: ['hb_relic3'], unlocksGateIds: [] },
      ],
      miniBoss: {
        id: 'mb_3',
        name: 'Frost Urn Sentinel',
        monsterType: 'kilnHopper',
        x: 1710,
        groundY: 470,
        minX: 1580,
        maxX: 1840,
        speed: 78,
        hp: 6,
        radius: 24,
        bonusCoins: 6,
      },
    },

    // LEVEL 4: Twin Kiln Chambers — Dual Iris seals (first opens secret gate + early bridge) & vertical lift
    {
      id: 4,
      roman: 'IV',
      title: 'Twin Kiln Chambers',
      subtitle: 'Harmonic Flues',
      objective: 'Align the Crystal Mirror & Master Dual Flue Seals',
      worldWidth: 2900,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 2750, y: 360 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 460, h: 160, style: 'stone' },
        { id: 'hb1', x: 515, y: 475, w: 210, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p2', x: 775, y: 460, w: 380, h: 200, style: 'clay' },
        { id: 'p_step', x: 690, y: 385, w: 100, h: 22, style: 'clay' },
        { id: 'p_sec', x: 820, y: 315, w: 240, h: 24, style: 'clay' },
        { id: 'p3', x: 1410, y: 480, w: 420, h: 180, style: 'stone' },
        { id: 'hb2', x: 1885, y: 445, w: 225, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap2' },
        { id: 'p4', x: 2160, y: 440, w: 440, h: 220, style: 'stone' },
        { id: 'p_high1', x: 1525, y: 365, w: 150, h: 22, style: 'clay', icy: true },
        { id: 'hb_ch4', x: 1700, y: 350, w: 110, h: 22, style: 'goldenBridge', hiddenUntilPuzzle: 'ch_l4' },
        { id: 'hb_ring4', x: 2610, y: 430, w: 80, h: 20, style: 'goldenBridge', hiddenUntilPuzzle: 'ring_l4' },
        { id: 'p5', x: 2730, y: 440, w: 170, h: 220, style: 'stone' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 1205, y: 410, w: 130, h: 24, axis: 'y', range: 75, speed: 1.6 },
        { id: 'mp2', x: 2635, y: 420, w: 100, h: 22, axis: 'x', range: 30, speed: 1.5, phase: 0.4 },
      ],
      hazards: [
        { id: 'hz1', type: 'emberSpike', x: 955, y: 444, w: 56, h: 16 },
        { id: 'hz2', type: 'patrolOrb', x: 1620, y: 458, range: 115, speed: 1.85, radius: 17 },
        { id: 'hz3', type: 'emberSpike', x: 1665, y: 464, w: 46, h: 16 },
      ],
      gates: [
        { id: 'g_sec', x: 855, y: 205, w: 26, h: 110, openedByIris: 'ap1' },
        { id: 'g1', x: 2270, y: 310, w: 30, h: 130, openedByIris: 'ap2' },
      ],
      switches: [],
      apertures: [
        {
          id: 'ap1',
          x: 385,
          y: 452,
          initialAngle: 2.1,
          initialFocus: 0.18,
          targetAngle: -0.35,
          targetFocus: 0.56,
          revealsIds: ['hb1'],
          unlocksGateIds: ['g_sec'],
          label: 'West Flue Seal',
        },
        {
          id: 'ap2',
          x: 1765,
          y: 432,
          initialAngle: -1.7,
          initialFocus: 0.88,
          targetAngle: 1.05,
          targetFocus: 0.44,
          revealsIds: ['hb2'],
          unlocksGateIds: ['g1'],
          label: 'East Flue Seal',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1465, y: 432 },
      ],
      symbols: [
        { id: 's1', x: 620, y: 430 },
        { id: 's2', x: 965, y: 270, secret: true },
        { id: 's3', x: 1995, y: 400 },
      ],
      secretZones: [
        { id: 'sec1', x: 875, y: 215, w: 195, h: 98, label: 'Chimney Vault' },
      ],
      energyChannels: [
        {
          id: 'ch_l4',
          emitter: { x: 1430, y: 440, dir: 'right' },
          mirrors: [
            { id: 'm4_1', x: 1505, y: 440, initialState: 1 },
          ],
          receptor: { x: 1505, y: 300, radius: 22 },
          revealsIds: ['hb_ch4'],
          unlocksGateIds: [],
        },
      ],
      irisRings: [
        { id: 'r4_1', groupId: 'ring_l4', x: 2560, y: 365, revealsIds: ['hb_ring4'] },
        { id: 'r4_2', groupId: 'ring_l4', x: 2635, y: 340, revealsIds: ['hb_ring4'] },
        { id: 'r4_3', groupId: 'ring_l4', x: 2710, y: 365, revealsIds: ['hb_ring4'] },
      ],
    },

    // LEVEL 5: Glazed Aqueduct — Raft beneath swinging censer, switch-gated secret lift, upper golden span
    {
      id: 5,
      roman: 'V',
      title: 'Glazed Aqueduct',
      subtitle: 'Celadon Arches',
      objective: 'Chime Bells I-II-III & Defeat the Sandstone Colossus',
      worldWidth: 3250,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 3110, y: 340 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 380, h: 160, style: 'stone' },
        { id: 'p2', x: 490, y: 430, w: 220, h: 230, style: 'clay' },
        { id: 'p3', x: 1120, y: 410, w: 360, h: 250, style: 'stone' },
        { id: 'p4', x: 1590, y: 460, w: 330, h: 200, style: 'clay' },
        { id: 'hb1', x: 1965, y: 425, w: 215, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p5', x: 2230, y: 420, w: 470, h: 240, style: 'stone' },
        { id: 'p_sec', x: 1190, y: 265, w: 210, h: 24, style: 'clay' },
        { id: 'p_arch', x: 1680, y: 345, w: 120, h: 22, style: 'clay', crumble: true },
        { id: 'hb_ring5', x: 2705, y: 405, w: 80, h: 20, style: 'goldenBridge', hiddenUntilPuzzle: 'ring_l5' },
        { id: 'p6', x: 2790, y: 390, w: 220, h: 270, style: 'clay' },
        { id: 'p7', x: 3090, y: 420, w: 160, h: 240, style: 'stone' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 760, y: 390, w: 125, h: 24, axis: 'x', range: 170, speed: 1.55, phase: 0 },
        { id: 'mp2', x: 1370, y: 335, w: 110, h: 22, axis: 'y', range: 55, speed: 1.5, phase: 1.2 },
      ],
      hazards: [
        { id: 'hz1', type: 'pendulum', x: 920, y: 185, length: 165, amplitude: 0.72, speed: 1.9, phase: 0.5, radius: 18 },
        { id: 'hz2', type: 'patrolOrb', x: 1720, y: 438, range: 95, speed: 1.95, radius: 17 },
        { id: 'hz3', type: 'patrolOrb', x: 2450, y: 398, range: 65, speed: 1.75, radius: 16 },
        { id: 'hz4', type: 'pendulum', x: 2900, y: 170, length: 155, amplitude: 0.72, speed: 2.0, phase: 0.3, radius: 18 },
      ],
      gates: [
        { id: 'g1', x: 1410, y: 280, w: 30, h: 130, openedBySwitch: 'sw1' },
        { id: 'g_bells5', x: 1450, y: 280, w: 28, h: 130, openedByPuzzle: 'bell_l5' },
        { id: 'g2', x: 2350, y: 290, w: 30, h: 130, openedByIris: 'ap1' },
      ],
      switches: [
        { id: 'sw1', x: 600, y: 418, targetGateId: 'g1' },
      ],
      apertures: [
        {
          id: 'ap1',
          x: 1860,
          y: 412,
          initialAngle: 1.4,
          initialFocus: 0.2,
          targetAngle: -0.9,
          targetFocus: 0.68,
          revealsIds: ['hb1'],
          unlocksGateIds: ['g2'],
          label: 'Aqueduct Seal',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1185, y: 362 },
        { id: 'cp2', x: 2835, y: 342 },
      ],
      symbols: [
        { id: 's1', x: 890, y: 335 },
        { id: 's2', x: 1295, y: 220, secret: true },
        { id: 's3', x: 2075, y: 380 },
      ],
      secretZones: [
        { id: 'sec1', x: 1175, y: 175, w: 240, h: 100, label: 'Aqueduct Crest' },
      ],
      ceramicBells: [
        { id: 'b5_1', groupId: 'bell_l5', x: 1155, y: 330, order: 1, unlocksGateIds: ['g_bells5'] },
        { id: 'b5_2', groupId: 'bell_l5', x: 1235, y: 330, order: 2, unlocksGateIds: ['g_bells5'] },
        { id: 'b5_3', groupId: 'bell_l5', x: 1315, y: 330, order: 3, unlocksGateIds: ['g_bells5'] },
      ],
      irisRings: [
        { id: 'r5_1', groupId: 'ring_l5', x: 2720, y: 335, revealsIds: ['hb_ring5'] },
        { id: 'r5_2', groupId: 'ring_l5', x: 2800, y: 305, revealsIds: ['hb_ring5'] },
        { id: 'r5_3', groupId: 'ring_l5', x: 2880, y: 335, revealsIds: ['hb_ring5'] },
      ],
      miniBoss: {
        id: 'mb_5',
        name: 'Sandstone Colossus',
        monsterType: 'glazeBeetle',
        x: 2920,
        groundY: 390,
        minX: 2860,
        maxX: 2990,
        speed: 84,
        hp: 8,
        radius: 25,
        bonusCoins: 6,
      },
    },

    // LEVEL 6: Brazier Gauntlet — Mid-level Iris bridge, high-risk Brazier Alcove, final vertical lift exit
    {
      id: 6,
      roman: 'VI',
      title: 'Brazier Gauntlet',
      subtitle: 'Cinder Walk',
      objective: 'Weigh the Urn Plate, Race Rings & Ring Bastion Bells',
      worldWidth: 3550,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 3410, y: 350 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 420, h: 160, style: 'stone' },
        { id: 'p2', x: 520, y: 465, w: 360, h: 195, style: 'clay' },
        { id: 'p3', x: 990, y: 430, w: 360, h: 230, style: 'stone' },
        { id: 'hb1', x: 1400, y: 410, w: 210, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'hb_ring6', x: 1355, y: 425, w: 50, h: 20, style: 'goldenBridge', hiddenUntilPuzzle: 'ring_l6' },
        { id: 'p4', x: 1660, y: 440, w: 410, h: 220, style: 'clay' },
        { id: 'p5', x: 2225, y: 430, w: 525, h: 230, style: 'stone' },
        { id: 'p_sec', x: 1750, y: 280, w: 210, h: 24, style: 'clay' },
        { id: 'p_step', x: 1990, y: 355, w: 100, h: 22, style: 'clay' },
        { id: 'p_high1', x: 630, y: 345, w: 150, h: 22, style: 'clay' },
        { id: 'p6', x: 3040, y: 420, w: 260, h: 240, style: 'clay' },
        { id: 'p7', x: 3380, y: 430, w: 170, h: 230, style: 'stone' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 2095, y: 425, w: 100, h: 22, axis: 'y', range: 52, speed: 1.8 },
        { id: 'mp2', x: 2845, y: 410, w: 120, h: 24, axis: 'x', range: 85, speed: 1.75, phase: 0.5 },
      ],
      hazards: [
        { id: 'hz1', type: 'patrolOrb', x: 700, y: 443, range: 120, speed: 2.1, phase: 0, radius: 17 },
        { id: 'hz2', type: 'emberSpike', x: 1160, y: 414, w: 62, h: 16 },
        { id: 'hz3', type: 'pendulum', x: 1860, y: 215, length: 165, amplitude: 0.78, speed: 2.35, phase: 1.1, radius: 19 },
        { id: 'hz4', type: 'emberSpike', x: 3145, y: 404, w: 46, h: 16 },
      ],
      gates: [
        { id: 'g1', x: 2375, y: 300, w: 30, h: 130, openedBySwitch: 'sw1' },
        { id: 'g_bells6', x: 3270, y: 290, w: 28, h: 130, openedByPuzzle: 'bell_l6' },
      ],
      switches: [
        { id: 'sw1', x: 1705, y: 428, targetGateId: 'g1' },
      ],
      apertures: [
        {
          id: 'ap1',
          x: 1290,
          y: 382,
          initialAngle: -2.2,
          initialFocus: 0.82,
          targetAngle: 0.25,
          targetFocus: 0.58,
          revealsIds: ['hb1'],
          unlocksGateIds: [],
          label: 'Cinder Span',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1045, y: 382 },
        { id: 'cp2', x: 2275, y: 382 },
      ],
      symbols: [
        { id: 's1', x: 700, y: 390 },
        { id: 's2', x: 1505, y: 365 },
        { id: 's3', x: 1855, y: 235, secret: true },
      ],
      secretZones: [
        { id: 'sec1', x: 1735, y: 190, w: 240, h: 98, label: 'Brazier Alcove' },
      ],
      pushUrns: [
        { id: 'u6_1', x: 590, y: 465, platformId: 'p2' },
      ],
      pressurePlates: [
        { id: 'plate_l6', x: 825, y: 465, latch: true },
      ],
      updraftVents: [
        { id: 'v6_1', x: 925, y: 500, w: 66, h: 200, alwaysOn: false, activatedBy: 'plate_l6' },
      ],
      irisRings: [
        { id: 'r6_1', groupId: 'ring_l6', x: 1070, y: 355, timeLimit: 7.5, revealsIds: ['hb_ring6'] },
        { id: 'r6_2', groupId: 'ring_l6', x: 1165, y: 335, timeLimit: 7.5, revealsIds: ['hb_ring6'] },
        { id: 'r6_3', groupId: 'ring_l6', x: 1255, y: 355, timeLimit: 7.5, revealsIds: ['hb_ring6'] },
      ],
      ceramicBells: [
        { id: 'b6_1', groupId: 'bell_l6', x: 3110, y: 340, unlocksGateIds: ['g_bells6'] },
        { id: 'b6_2', groupId: 'bell_l6', x: 3220, y: 340, unlocksGateIds: ['g_bells6'] },
      ],
    },

    // LEVEL 7: Whispering Alcoves — Single Iris aligns TWO separated bridges + sunken cistern secret
    {
      id: 7,
      roman: 'VII',
      title: 'Whispering Alcoves',
      subtitle: 'Echoing Galleries',
      objective: 'Route Dual Mirrors & Defeat the Magma Stalker',
      worldWidth: 3850,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 3705, y: 330 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 390, h: 160, style: 'stone' },
        { id: 'p2', x: 495, y: 430, w: 190, h: 230, style: 'clay' },
        { id: 'p3', x: 785, y: 355, w: 240, h: 305, style: 'stone' },
        { id: 'hb1', x: 1075, y: 355, w: 200, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p4', x: 1325, y: 385, w: 370, h: 275, style: 'clay' },
        { id: 'p_sec', x: 1380, y: 485, w: 240, h: 26, style: 'stone' },
        { id: 'p5', x: 2040, y: 430, w: 320, h: 230, style: 'stone' },
        { id: 'hb2', x: 2390, y: 410, w: 140, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p6', x: 2530, y: 410, w: 270, h: 250, style: 'clay' },
        { id: 'p_high1', x: 2120, y: 335, w: 115, h: 22, style: 'clay' },
        { id: 'p7', x: 2890, y: 390, w: 290, h: 270, style: 'stone' },
        { id: 'hb_ring7', x: 3395, y: 400, w: 85, h: 22, style: 'goldenBridge', hiddenUntilPuzzle: 'ring_l7' },
        { id: 'p8', x: 3490, y: 410, w: 360, h: 250, style: 'clay' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 1750, y: 395, w: 130, h: 24, axis: 'x', range: 170, speed: 1.75 },
        { id: 'mp2', x: 3280, y: 390, w: 120, h: 24, axis: 'x', range: 95, speed: 1.85, phase: 0.8 },
      ],
      hazards: [
        { id: 'hz1', type: 'emberSpike', x: 1500, y: 369, w: 54, h: 16 },
        { id: 'hz2', type: 'pendulum', x: 1875, y: 175, length: 165, amplitude: 0.78, speed: 2.3, phase: 0, radius: 18 },
        { id: 'hz3', type: 'patrolOrb', x: 2195, y: 408, range: 95, speed: 2.2, phase: Math.PI, radius: 17 },
        { id: 'hz4', type: 'patrolOrb', x: 1545, y: 363, range: 70, speed: 1.9, radius: 16 },
        { id: 'hz5', type: 'pendulum', x: 3630, y: 175, length: 165, amplitude: 0.78, speed: 2.25, phase: 0.6, radius: 18 },
      ],
      gates: [
        { id: 'g1', x: 2280, y: 300, w: 30, h: 130, openedBySwitch: 'sw1' },
      ],
      switches: [
        { id: 'sw1', x: 1630, y: 373, targetGateId: 'g1' },
      ],
      apertures: [
        {
          id: 'ap1',
          x: 940,
          y: 307,
          initialAngle: 1.1,
          initialFocus: 0.16,
          targetAngle: -1.15,
          targetFocus: 0.62,
          revealsIds: ['hb1', 'hb2'],
          unlocksGateIds: [],
          label: 'Echo Alignment',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1380, y: 337 },
        { id: 'cp2', x: 2095, y: 382 },
      ],
      symbols: [
        { id: 's1', x: 1175, y: 310 },
        { id: 's2', x: 1500, y: 442, secret: true },
        { id: 's3', x: 2460, y: 365 },
      ],
      secretZones: [
        { id: 'sec1', x: 1365, y: 415, w: 270, h: 95, label: 'Hidden Cistern' },
      ],
      energyChannels: [
        {
          id: 'ch_l7',
          emitter: { x: 1345, y: 340, dir: 'right' },
          mirrors: [
            { id: 'm7_1', x: 1455, y: 340, initialState: 1 },
            { id: 'm7_2', x: 1455, y: 245, initialState: 1 },
          ],
          receptor: { x: 1645, y: 245, radius: 22 },
        },
      ],
      updraftVents: [
        { id: 'v7_1', x: 1720, y: 480, w: 66, h: 210, alwaysOn: false, activatedBy: 'ch_l7' },
      ],
      heatGeysers: [
        { id: 'hg7_1', x: 1410, y: 385, h: 155, period: 3.4, phase: 0 },
        { id: 'hg7_2', x: 2995, y: 390, h: 155, period: 3.4, phase: 1.7 },
      ],
      irisRings: [
        { id: 'r7_1', groupId: 'ring_l7', x: 2945, y: 315, timeLimit: 7.5, revealsIds: ['hb_ring7'] },
        { id: 'r7_2', groupId: 'ring_l7', x: 3035, y: 285, timeLimit: 7.5, revealsIds: ['hb_ring7'] },
        { id: 'r7_3', groupId: 'ring_l7', x: 3125, y: 315, timeLimit: 7.5, revealsIds: ['hb_ring7'] },
      ],
      miniBoss: {
        id: 'mb_7',
        name: 'Magma Kiln Stalker',
        monsterType: 'cinderImp',
        x: 3040,
        groundY: 390,
        minX: 2925,
        maxX: 3150,
        speed: 94,
        hp: 10,
        radius: 25,
        bonusCoins: 6,
      },
    },

    // LEVEL 8: Obsidian Foundry — Alternating out-of-phase twin rafts + dual-lock vault exit
    {
      id: 8,
      roman: 'VIII',
      title: 'Obsidian Foundry',
      subtitle: 'Molten Heart',
      objective: 'Restore Obsidian Core & Power the Forge Channel',
      worldWidth: 4150,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 4000, y: 400 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 360, h: 160, style: 'stone' },
        { id: 'p2', x: 1035, y: 460, w: 350, h: 200, style: 'clay' },
        { id: 'hb_plate8', x: 1395, y: 450, w: 90, h: 22, style: 'goldenBridge', hiddenUntilPuzzle: 'plate_l8' },
        { id: 'p3', x: 1495, y: 440, w: 375, h: 220, style: 'stone' },
        { id: 'hb1', x: 1920, y: 435, w: 210, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p4', x: 2180, y: 480, w: 720, h: 180, style: 'stone' },
        { id: 'p_sec', x: 1560, y: 290, w: 190, h: 24, style: 'clay' },
        { id: 'p_step', x: 1775, y: 365, w: 95, h: 22, style: 'clay' },
        { id: 'p_high1', x: 2330, y: 370, w: 125, h: 22, style: 'clay', crumble: true },
        { id: 'p5', x: 2990, y: 460, w: 380, h: 200, style: 'clay' },
        { id: 'hb_ch8', x: 3415, y: 450, w: 130, h: 22, style: 'goldenBridge', hiddenUntilPuzzle: 'ch_l8' },
        { id: 'p6', x: 3590, y: 460, w: 260, h: 200, style: 'stone' },
        { id: 'p7', x: 3940, y: 480, w: 210, h: 180, style: 'stone' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 490, y: 465, w: 125, h: 24, axis: 'x', range: 105, speed: 1.85, phase: 0 },
        { id: 'mp2', x: 815, y: 445, w: 125, h: 24, axis: 'x', range: 105, speed: 1.85, phase: Math.PI },
      ],
      hazards: [
        { id: 'hz1', type: 'patrolOrb', x: 1210, y: 438, range: 110, speed: 2.35, radius: 17 },
        { id: 'hz2', type: 'pendulum', x: 1650, y: 205, length: 165, amplitude: 0.82, speed: 2.4, phase: 0.7, radius: 19 },
        { id: 'hz3', type: 'emberSpike', x: 2380, y: 464, w: 68, h: 16 },
        { id: 'hz4', type: 'emberSpike', x: 1650, y: 424, w: 48, h: 16 },
        { id: 'hz5', type: 'patrolOrb', x: 3720, y: 438, range: 80, speed: 2.35, radius: 17 },
      ],
      gates: [
        { id: 'g_relic8', x: 2475, y: 350, w: 28, h: 130, openedByPuzzle: 'relic_l8' },
        { id: 'g1', x: 2530, y: 350, w: 30, h: 130, openedBySwitch: 'sw1' },
        { id: 'g2', x: 2605, y: 350, w: 30, h: 130, openedByIris: 'ap1' },
      ],
      switches: [
        { id: 'sw1', x: 2255, y: 468, targetGateId: 'g1' },
      ],
      apertures: [
        {
          id: 'ap1',
          x: 1815,
          y: 392,
          initialAngle: -0.4,
          initialFocus: 0.86,
          targetAngle: 1.45,
          targetFocus: 0.48,
          revealsIds: ['hb1'],
          unlocksGateIds: ['g2'],
          label: 'Foundry Seal',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1085, y: 412 },
        { id: 'cp2', x: 1545, y: 392 },
        { id: 'cp3', x: 3040, y: 412 },
      ],
      symbols: [
        { id: 's1', x: 715, y: 385 },
        { id: 's2', x: 1655, y: 245, secret: true },
        { id: 's3', x: 2020, y: 390 },
      ],
      secretZones: [
        { id: 'sec1', x: 1545, y: 200, w: 220, h: 98, label: 'Foundry Rafters' },
      ],
      pushUrns: [
        { id: 'u8_1', x: 1110, y: 460, platformId: 'p2' },
      ],
      pressurePlates: [
        { id: 'plate_l8', x: 1335, y: 460, latch: true, revealsIds: ['hb_plate8'] },
      ],
      relicShards: [
        { id: 'rs8_1', pedestalId: 'relic_l8', x: 1190, y: 415 },
        { id: 'rs8_2', pedestalId: 'relic_l8', x: 1575, y: 395 },
        { id: 'rs8_3', pedestalId: 'relic_l8', x: 1755, y: 395 },
      ],
      relicPedestals: [
        { id: 'relic_l8', x: 2220, y: 480, label: 'Obsidian Core', unlocksGateIds: ['g_relic8'] },
      ],
      energyChannels: [
        {
          id: 'ch_l8',
          emitter: { x: 3025, y: 415, dir: 'right' },
          mirrors: [
            { id: 'm8_1', x: 3205, y: 415, initialState: 1 },
            { id: 'm8_2', x: 3205, y: 310, initialState: 0 },
          ],
          receptor: { x: 3115, y: 310, radius: 22 },
          revealsIds: ['hb_ch8'],
        },
      ],
      heatGeysers: [
        { id: 'hg8_1', x: 3290, y: 460, h: 155, period: 3.2, phase: 0.6 },
      ],
    },

    // LEVEL 9: Celestial Dome — Skyward stepping-stone ascent, rhythmic upper rafts, starlit secret
    {
      id: 9,
      roman: 'IX',
      title: 'Celestial Dome',
      subtitle: 'Starlit Kiln',
      objective: 'Chime Celestial Bells, Restore Relic & Defeat Guardian',
      worldWidth: 5300,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 5150, y: 260 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 360, h: 160, style: 'stone' },
        { id: 'p2', x: 460, y: 425, w: 200, h: 235, style: 'clay' },
        { id: 'hb1', x: 700, y: 365, w: 110, h: 22, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'hb1b', x: 845, y: 315, w: 110, h: 22, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p3', x: 990, y: 300, w: 320, h: 360, style: 'stone' },
        { id: 'p_step', x: 945, y: 225, w: 90, h: 20, style: 'clay' },
        { id: 'p_sec', x: 1055, y: 165, w: 200, h: 22, style: 'clay' },
        { id: 'p4', x: 1700, y: 350, w: 340, h: 310, style: 'clay' },
        { id: 'hb2', x: 2330, y: 330, w: 180, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap2' },
        { id: 'p5', x: 2560, y: 320, w: 390, h: 340, style: 'stone' },
        { id: 'p_sky1', x: 1810, y: 240, w: 115, h: 22, style: 'clay' },
        { id: 'hb_ring9', x: 1315, y: 295, w: 90, h: 20, style: 'goldenBridge', hiddenUntilPuzzle: 'ring_l9' },
        { id: 'p6', x: 3040, y: 350, w: 280, h: 310, style: 'clay' },
        { id: 'p7', x: 3640, y: 320, w: 320, h: 340, style: 'stone' },
        { id: 'hb_relic9', x: 4005, y: 315, w: 130, h: 22, style: 'goldenBridge', hiddenUntilPuzzle: 'relic_l9' },
        { id: 'p8', x: 4180, y: 320, w: 320, h: 340, style: 'stone' },
        { id: 'p9', x: 4550, y: 320, w: 380, h: 340, style: 'clay' },
        { id: 'p_sec2', x: 4600, y: 185, w: 185, h: 22, style: 'stone' },
        { id: 'p10', x: 4990, y: 340, w: 310, h: 320, style: 'stone' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 1410, y: 320, w: 120, h: 24, axis: 'x', range: 155, speed: 1.95, phase: 0 },
        { id: 'mp2', x: 2100, y: 330, w: 120, h: 24, axis: 'y', range: 65, speed: 1.85, phase: 1.3 },
        { id: 'mp3', x: 3435, y: 330, w: 120, h: 24, axis: 'x', range: 90, speed: 1.95, phase: 0.3 },
      ],
      hazards: [
        { id: 'hz1', type: 'pendulum', x: 1155, y: 125, length: 145, amplitude: 0.72, speed: 2.35, phase: 0, radius: 17 },
        { id: 'hz2', type: 'patrolOrb', x: 1865, y: 328, range: 105, speed: 2.45, radius: 17 },
        { id: 'hz3', type: 'emberSpike', x: 2635, y: 304, w: 52, h: 16 },
        { id: 'hz4', type: 'pendulum', x: 1870, y: 120, length: 145, amplitude: 0.7, speed: 2.15, phase: 1.1, radius: 17 },
        { id: 'hz5', type: 'pendulum', x: 3800, y: 120, length: 145, amplitude: 0.72, speed: 2.3, phase: 0.4, radius: 18 },
        { id: 'hz6', type: 'patrolOrb', x: 5110, y: 318, range: 85, speed: 2.4, radius: 17 },
      ],
      gates: [
        { id: 'g_bells9', x: 2645, y: 190, w: 30, h: 130, openedByPuzzle: 'bell_l9' },
        { id: 'g1', x: 2700, y: 190, w: 30, h: 130, openedByIris: 'ap2' },
      ],
      switches: [],
      apertures: [
        {
          id: 'ap1',
          x: 560,
          y: 377,
          initialAngle: 2.3,
          initialFocus: 0.18,
          targetAngle: -0.75,
          targetFocus: 0.74,
          revealsIds: ['hb1', 'hb1b'],
          unlocksGateIds: [],
          label: 'Dome Arch I',
        },
        {
          id: 'ap2',
          x: 1985,
          y: 302,
          initialAngle: -1.9,
          initialFocus: 0.24,
          targetAngle: 0.62,
          targetFocus: 0.36,
          revealsIds: ['hb2'],
          unlocksGateIds: ['g1'],
          label: 'Dome Arch II',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1035, y: 252 },
        { id: 'cp2', x: 1750, y: 302 },
        { id: 'cp3', x: 3685, y: 272 },
      ],
      symbols: [
        { id: 's1', x: 900, y: 270 },
        { id: 's2', x: 1155, y: 120, secret: true },
        { id: 's3', x: 2420, y: 285 },
        { id: 's4', x: 4690, y: 145, secret: true },
      ],
      secretZones: [
        { id: 'sec1', x: 1040, y: 80, w: 230, h: 92, label: 'Starlit Crown' },
        { id: 'sec2', x: 4585, y: 95, w: 215, h: 90, label: 'Astral Observatory' },
      ],
      irisRings: [
        { id: 'r9_1', groupId: 'ring_l9', x: 1040, y: 230, timeLimit: 8.5, revealsIds: ['hb_ring9'] },
        { id: 'r9_2', groupId: 'ring_l9', x: 1115, y: 190, timeLimit: 8.5, revealsIds: ['hb_ring9'] },
        { id: 'r9_3', groupId: 'ring_l9', x: 1195, y: 190, timeLimit: 8.5, revealsIds: ['hb_ring9'] },
        { id: 'r9_4', groupId: 'ring_l9', x: 1265, y: 230, timeLimit: 8.5, revealsIds: ['hb_ring9'] },
      ],
      ceramicBells: [
        { id: 'b9_1', groupId: 'bell_l9', x: 1750, y: 270, order: 1, unlocksGateIds: ['g_bells9'] },
        { id: 'b9_2', groupId: 'bell_l9', x: 1850, y: 215, order: 2, unlocksGateIds: ['g_bells9'] },
        { id: 'b9_3', groupId: 'bell_l9', x: 1950, y: 270, order: 3, unlocksGateIds: ['g_bells9'] },
      ],
      relicShards: [
        { id: 'rs9_1', pedestalId: 'relic_l9', x: 3180, y: 305 },
        { id: 'rs9_2', pedestalId: 'relic_l9', x: 3495, y: 265 },
        { id: 'rs9_3', pedestalId: 'relic_l9', x: 3790, y: 275 },
      ],
      relicPedestals: [
        { id: 'relic_l9', x: 3910, y: 320, label: 'Starlight Relic', revealsIds: ['hb_relic9'] },
      ],
      bouncePads: [
        { id: 'bp9_1', x: 3115, y: 350, power: 810 },
      ],
      energyChannels: [
        {
          id: 'ch_l9',
          emitter: { x: 4580, y: 260, dir: 'right' },
          mirrors: [
            { id: 'm9_1', x: 4775, y: 260, initialState: 1 },
          ],
          receptor: { x: 4775, y: 125, radius: 22 },
        },
      ],
      updraftVents: [
        { id: 'v9_1', x: 4855, y: 320, w: 66, h: 195, alwaysOn: false, activatedBy: 'ch_l9' },
      ],
      miniBoss: {
        id: 'mb_9',
        name: 'Astral Choir Guardian',
        monsterType: 'kilnHopper',
        x: 3810,
        groundY: 320,
        minX: 3720,
        maxX: 3890,
        speed: 98,
        hp: 12,
        radius: 26,
        bonusCoins: 6,
      },
    },

    // LEVEL 10: Heart of the Ancient Kiln — Grand finale combining all mechanics
    {
      id: 10,
      roman: 'X',
      title: 'Heart of the Kiln',
      subtitle: 'Grand Master Chamber',
      objective: 'Master Mirrors, Relic, Bells & Vanguard Before Sovereign',
      worldWidth: 5800,
      worldHeight: 640,
      spawn: { x: 100, y: 460 },
      exit: { x: 5650, y: 360 },
      platforms: [
        { id: 'p1', x: 0, y: 500, w: 380, h: 160, style: 'stone' },
        { id: 'p2', x: 485, y: 440, w: 280, h: 220, style: 'clay' },
        { id: 'hb1', x: 815, y: 420, w: 195, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap1' },
        { id: 'p3', x: 1060, y: 425, w: 380, h: 235, style: 'stone' },
        { id: 'p_sec', x: 1120, y: 270, w: 220, h: 24, style: 'clay' },
        { id: 'p4', x: 1840, y: 455, w: 390, h: 205, style: 'clay' },
        { id: 'hb2', x: 2285, y: 435, w: 225, h: 24, style: 'goldenBridge', hiddenUntilIris: 'ap2' },
        { id: 'p5', x: 2560, y: 440, w: 590, h: 220, style: 'stone' },
        { id: 'p_high1', x: 1960, y: 340, w: 135, h: 22, style: 'clay', crumble: true },
        { id: 'p6', x: 3240, y: 420, w: 340, h: 240, style: 'clay' },
        { id: 'p7', x: 3905, y: 420, w: 380, h: 240, style: 'stone' },
        { id: 'hb_ring10', x: 4330, y: 425, w: 135, h: 24, style: 'goldenBridge', hiddenUntilPuzzle: 'ring_l10' },
        { id: 'p8', x: 4510, y: 440, w: 390, h: 220, style: 'stone' },
        { id: 'p_step10', x: 4790, y: 365, w: 80, h: 20, style: 'clay' },
        { id: 'p_sec2', x: 4560, y: 295, w: 180, h: 22, style: 'stone' },
        { id: 'p9', x: 4960, y: 420, w: 420, h: 240, style: 'clay' },
        { id: 'p_crumb10a', x: 5405, y: 425, w: 50, h: 20, style: 'clay', crumble: true },
        { id: 'p_crumb10b', x: 5470, y: 432, w: 50, h: 20, style: 'clay', crumble: true },
        { id: 'p10', x: 5535, y: 440, w: 265, h: 220, style: 'stone' },
      ],
      movingPlatforms: [
        { id: 'mp1', x: 1500, y: 405, w: 125, h: 24, axis: 'x', range: 205, speed: 2.0, phase: 0 },
        { id: 'mp2', x: 1270, y: 335, w: 95, h: 22, axis: 'y', range: 52, speed: 1.7, phase: Math.PI * 0.5 },
        { id: 'mp3', x: 3695, y: 400, w: 120, h: 24, axis: 'x', range: 95, speed: 2.05, phase: 0.4 },
      ],
      hazards: [
        { id: 'hz1', type: 'patrolOrb', x: 625, y: 418, range: 95, speed: 2.4, phase: 0, radius: 17 },
        { id: 'hz2', type: 'pendulum', x: 1640, y: 190, length: 170, amplitude: 0.8, speed: 2.45, phase: Math.PI, radius: 19 },
        { id: 'hz3', type: 'emberSpike', x: 2015, y: 439, w: 62, h: 16 },
        { id: 'hz4', type: 'patrolOrb', x: 2710, y: 418, range: 95, speed: 2.5, phase: 1.2, radius: 17 },
        { id: 'hz5', type: 'pendulum', x: 2680, y: 195, length: 165, amplitude: 0.75, speed: 2.25, phase: 0.4, radius: 18 },
        { id: 'hz6', type: 'pendulum', x: 4095, y: 185, length: 165, amplitude: 0.78, speed: 2.35, phase: 0.9, radius: 18 },
        { id: 'hz7', type: 'patrolOrb', x: 4655, y: 418, range: 85, speed: 2.5, radius: 17 },
        { id: 'hz8', type: 'pendulum', x: 5455, y: 200, length: 155, amplitude: 0.72, speed: 2.35, phase: 0.5, radius: 18 },
      ],
      gates: [
        { id: 'g1', x: 1385, y: 295, w: 30, h: 130, openedBySwitch: 'sw1' },
        { id: 'g_relic10', x: 2790, y: 310, w: 30, h: 130, openedByPuzzle: 'relic_l10' },
        { id: 'g2', x: 2845, y: 310, w: 30, h: 130, openedByIris: 'ap2' },
        { id: 'g_bells10', x: 4240, y: 290, w: 28, h: 130, openedByPuzzle: 'bell_l10' },
        { id: 'g_plate10', x: 5335, y: 290, w: 28, h: 130, openedByPuzzle: 'plate_l10' },
      ],
      switches: [
        { id: 'sw1', x: 1120, y: 413, targetGateId: 'g1' },
      ],
      apertures: [
        {
          id: 'ap1',
          x: 700,
          y: 392,
          initialAngle: -2.0,
          initialFocus: 0.2,
          targetAngle: 0.55,
          targetFocus: 0.66,
          revealsIds: ['hb1'],
          unlocksGateIds: [],
          label: 'Outer Heart Seal',
        },
        {
          id: 'ap2',
          x: 2185,
          y: 407,
          initialAngle: 2.1,
          initialFocus: 0.85,
          targetAngle: -0.48,
          targetFocus: 0.54,
          revealsIds: ['hb2'],
          unlocksGateIds: ['g2'],
          label: 'Master Iris Seal',
        },
      ],
      checkpoints: [
        { id: 'cp1', x: 1175, y: 377 },
        { id: 'cp2', x: 1895, y: 407 },
        { id: 'cp3', x: 3950, y: 372 },
      ],
      symbols: [
        { id: 's1', x: 912, y: 375 },
        { id: 's2', x: 1230, y: 225, secret: true },
        { id: 's3', x: 2395, y: 390 },
        { id: 's4', x: 4650, y: 255, secret: true },
      ],
      secretZones: [
        { id: 'sec1', x: 1105, y: 180, w: 250, h: 98, label: 'Heart Relic Vault' },
        { id: 'sec2', x: 4545, y: 205, w: 210, h: 90, label: 'Sovereign Treasury' },
      ],
      energyChannels: [
        {
          id: 'ch_l10',
          emitter: { x: 1865, y: 410, dir: 'right' },
          mirrors: [
            { id: 'm10_1', x: 2105, y: 410, initialState: 1 },
            { id: 'm10_2', x: 2105, y: 295, initialState: 0 },
          ],
          receptor: { x: 2015, y: 295, radius: 22 },
        },
      ],
      updraftVents: [
        { id: 'v10_1', x: 2245, y: 470, w: 68, h: 220, alwaysOn: false, activatedBy: 'ch_l10' },
      ],
      relicShards: [
        { id: 'rs10_1', pedestalId: 'relic_l10', x: 580, y: 395 },
        { id: 'rs10_2', pedestalId: 'relic_l10', x: 1165, y: 225 },
        { id: 'rs10_3', pedestalId: 'relic_l10', x: 1940, y: 410 },
      ],
      relicPedestals: [
        { id: 'relic_l10', x: 2600, y: 440, label: 'Kiln Heart Relic', unlocksGateIds: ['g_relic10'] },
      ],
      ceramicBells: [
        { id: 'b10_1', groupId: 'bell_l10', x: 3300, y: 340, order: 1, unlocksGateIds: ['g_bells10'] },
        { id: 'b10_2', groupId: 'bell_l10', x: 3400, y: 315, order: 2, unlocksGateIds: ['g_bells10'] },
        { id: 'b10_3', groupId: 'bell_l10', x: 3500, y: 340, order: 3, unlocksGateIds: ['g_bells10'] },
      ],
      irisRings: [
        { id: 'r10_1', groupId: 'ring_l10', x: 3960, y: 340, timeLimit: 8.5, revealsIds: ['hb_ring10'] },
        { id: 'r10_2', groupId: 'ring_l10', x: 4035, y: 300, timeLimit: 8.5, revealsIds: ['hb_ring10'] },
        { id: 'r10_3', groupId: 'ring_l10', x: 4110, y: 300, timeLimit: 8.5, revealsIds: ['hb_ring10'] },
        { id: 'r10_4', groupId: 'ring_l10', x: 4185, y: 340, timeLimit: 8.5, revealsIds: ['hb_ring10'] },
      ],
      bouncePads: [
        { id: 'bp10_1', x: 3530, y: 420, power: 800 },
      ],
      pushUrns: [
        { id: 'u10_1', x: 5030, y: 420, platformId: 'p9' },
      ],
      pressurePlates: [
        { id: 'plate_l10', x: 5265, y: 420, latch: true, unlocksGateIds: ['g_plate10'] },
      ],
      miniBoss: {
        id: 'mb_10',
        name: 'Kiln Vanguard',
        monsterType: 'cinderImp',
        x: 4095,
        groundY: 420,
        minX: 3985,
        maxX: 4210,
        speed: 104,
        hp: 14,
        radius: 27,
        bonusCoins: 6,
      },
    },
  ];

  function getTotalChambers() {
    return TOTAL_CHAMBERS;
  }

  function getDefinedLevels() {
    return CHAMBER_DEFINITIONS.slice();
  }

  function getLevelById(levelId) {
    return CHAMBER_DEFINITIONS.find((level) => level.id === levelId) || null;
  }

  function isLevelUnlocked(levelId, highestUnlockedLevel) {
    return (
      Number.isInteger(levelId) &&
      levelId >= 1 &&
      levelId <= TOTAL_CHAMBERS &&
      levelId <= highestUnlockedLevel
    );
  }

  function getNextLevelId(currentLevelId) {
    if (!Number.isInteger(currentLevelId) || currentLevelId >= TOTAL_CHAMBERS) {
      return null;
    }
    return currentLevelId + 1;
  }

  function getSkins() {
    return SKIN_CATALOG.slice();
  }

  function getSkinById(skinId) {
    return SKIN_CATALOG.find((s) => s.id === skinId) || SKIN_CATALOG[0];
  }

  function getCoinsForLevel(levelDef) {
    if (!levelDef) return [];
    if (Array.isArray(levelDef.coins) && levelDef.coins.length > 0) {
      return levelDef.coins;
    }
    // Derive 5 deterministic kiln coin placements along reachable main platforms
    const coins = [];
    const mainPlats = levelDef.platforms.filter(
      (p) => !p.hiddenUntilIris && !p.hiddenUntilPuzzle && p.id !== 'p_sec' && p.id !== 'p_step'
    );
    for (let i = 0; i < mainPlats.length && coins.length < 5; i += 1) {
      const p = mainPlats[i];
      if (p.w < 120) continue;
      const cx = Math.round(p.x + p.w * (i === 0 ? 0.62 : 0.48));
      const cy = Math.round(p.y - 42);
      coins.push({ id: `c_${levelDef.id}_${coins.length + 1}`, x: cx, y: cy });
    }
    return coins;
  }

  function getMonstersForLevel(levelDef) {
    if (!levelDef) return [];
    const archetypes = ['kilnHopper', 'cinderImp', 'glazeBeetle'];
    const monsters = [];
    const mainPlats = levelDef.platforms.filter(
      (p) => !p.hiddenUntilIris && !p.hiddenUntilPuzzle && p.id !== 'p_sec' && p.id !== 'p_step' && p.w >= 190
    );

    const gates = levelDef.gates || [];
    const spikes = (levelDef.hazards || []).filter((h) => h.type === 'emberSpike');
    const apertures = levelDef.apertures || [];
    const checkpoints = levelDef.checkpoints || [];
    const switches = levelDef.switches || [];
    const pedestals = levelDef.relicPedestals || [];
    const plates = levelDef.pressurePlates || [];
    const urns = levelDef.pushUrns || [];
    const mirrors = [];
    (levelDef.energyChannels || []).forEach((ch) => {
      if (Array.isArray(ch.mirrors)) {
        for (let m = 0; m < ch.mirrors.length; m += 1) mirrors.push(ch.mirrors[m]);
      }
    });
    const maxCount = Math.min(6, 2 + Math.floor((levelDef.id - 1) / 2));

    const trimBoundsAround = (left, right, blockLeft, blockRight) => {
      if (blockRight <= left || blockLeft >= right) return [left, right];
      const leftSpan = blockLeft - left;
      const rightSpan = right - blockRight;
      return leftSpan >= rightSpan ? [left, Math.min(right, blockLeft)] : [Math.max(left, blockRight), right];
    };

    for (let i = 0; i < mainPlats.length && monsters.length < maxCount; i += 1) {
      const plat = mainPlats[i];
      // Leave player initial spawn area calm on platform p1
      let safeLeft = i === 0 ? Math.max(plat.x + 260, 280) : plat.x + 36;
      let safeRight = plat.x + plat.w - 36;

      // Keep patrol bounds clear of Golden Iris pedestals, gates, spikes, checkpoints, and switches
      for (let a = 0; a < apertures.length; a += 1) {
        const ap = apertures[a];
        if (ap.x >= plat.x && ap.x <= plat.x + plat.w && Math.abs((plat.y - 48) - ap.y) <= 16) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, ap.x - 68, ap.x + 68);
        }
      }
      for (let g = 0; g < gates.length; g += 1) {
        const gate = gates[g];
        if (gate.x + gate.w >= plat.x && gate.x <= plat.x + plat.w && gate.y + gate.h >= plat.y - 20) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, gate.x - 28, gate.x + gate.w + 28);
        }
      }
      for (let s = 0; s < spikes.length; s += 1) {
        const sp = spikes[s];
        if (sp.x + sp.w >= plat.x && sp.x <= plat.x + plat.w && Math.abs((sp.y + sp.h) - plat.y) <= 16) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, sp.x - 24, sp.x + sp.w + 24);
        }
      }
      for (let c = 0; c < checkpoints.length; c += 1) {
        const cp = checkpoints[c];
        if (cp.x >= plat.x && cp.x <= plat.x + plat.w && Math.abs((plat.y - 48) - cp.y) <= 16) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, cp.x - 40, cp.x + 40);
        }
      }
      for (let swIdx = 0; swIdx < switches.length; swIdx += 1) {
        const sw = switches[swIdx];
        if (sw.x >= plat.x && sw.x <= plat.x + plat.w && Math.abs((plat.y - 12) - sw.y) <= 16) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, sw.x - 38, sw.x + 38);
        }
      }
      for (let pIdx = 0; pIdx < pedestals.length; pIdx += 1) {
        const ped = pedestals[pIdx];
        if (ped.x >= plat.x && ped.x <= plat.x + plat.w && Math.abs(plat.y - ped.y) <= 16) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, ped.x - 42, ped.x + 42);
        }
      }
      for (let plIdx = 0; plIdx < plates.length; plIdx += 1) {
        const pl = plates[plIdx];
        if (pl.x >= plat.x && pl.x <= plat.x + plat.w && Math.abs(plat.y - pl.y) <= 16) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, pl.x - 42, pl.x + 42);
        }
      }
      for (let uIdx = 0; uIdx < urns.length; uIdx += 1) {
        const u = urns[uIdx];
        if (u.x >= plat.x && u.x <= plat.x + plat.w && Math.abs(plat.y - u.y) <= 16) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, u.x - 44, u.x + 44);
        }
      }
      for (let mIdx = 0; mIdx < mirrors.length; mIdx += 1) {
        const mr = mirrors[mIdx];
        if (mr.x >= plat.x && mr.x <= plat.x + plat.w && Math.abs((plat.y - 45) - mr.y) <= 28) {
          [safeLeft, safeRight] = trimBoundsAround(safeLeft, safeRight, mr.x - 40, mr.x + 40);
        }
      }
      if (safeRight - safeLeft < 95) continue;

      const cx = Math.round((safeLeft + safeRight) * 0.5);

      const kind = archetypes[(monsters.length + levelDef.id) % archetypes.length];
      const range = Math.min(82, Math.max(32, (safeRight - safeLeft) * 0.34));
      const radius = kind === 'glazeBeetle' ? 18 : 17;
      const hp = kind === 'glazeBeetle' ? 3 : 2;
      monsters.push({
        id: `mon_${levelDef.id}_${monsters.length + 1}`,
        type: 'monster',
        monsterType: kind,
        x: cx,
        y: plat.y - radius,
        groundY: plat.y,
        minX: safeLeft,
        maxX: safeRight,
        range,
        speed: kind === 'glazeBeetle' ? 72 + levelDef.id * 2.5 : kind === 'cinderImp' ? 82 + levelDef.id * 3 : 66 + levelDef.id * 2.5,
        phase: monsters.length * 1.3,
        radius,
        hp,
        maxHp: hp,
      });
    }
    return monsters;
  }

  function getBossConfigForLevel(levelId) {
    return BOSS_CATALOG.find((b) => b.id === levelId) || BOSS_CATALOG[0];
  }

  CeramicAperture.Levels = {
    TOTAL_CHAMBERS,
    getTotalChambers,
    getDefinedLevels,
    getLevelById,
    isLevelUnlocked,
    getNextLevelId,
    getSkins,
    getSkinById,
    getCoinsForLevel,
    getMonstersForLevel,
    getBossConfigForLevel,
  };
})();
