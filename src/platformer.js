/**
 * Side-scrolling 2D platformer engine for Ceramic Aperture.
 * Handles rolling ceramic orb physics, jumping, moving platforms, hazards,
 * switches, checkpoints, secret zones, collectibles, and Iris Aperture links.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  const GRAVITY = 1550;
  const MOVE_ACCEL = 2450;
  const AIR_ACCEL = 1850;
  const GROUND_FRICTION = 2350;
  const MAX_SPEED = 320;
  const JUMP_VEL = -630;
  const PLAYER_RADIUS = 18;

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function createWorld(levelDef) {
    const Puzzle = CeramicAperture.Puzzle;
    const Levels = CeramicAperture.Levels;

    const platforms = levelDef.platforms.map((p) => ({
      ...p,
      revealedAlpha: p.hiddenUntilIris || p.hiddenUntilPuzzle ? 0 : 1,
    }));

    // Append dedicated Boss Sanctuary Arena past the original final ledge (preserving all level layouts)
    const arenaStartX = levelDef.worldWidth - 30;
    const arenaGroundY = levelDef.exit.y + 80;
    const extendedWorldWidth = arenaStartX + 690;

    platforms.push(
      {
        id: 'p_boss_arena',
        x: arenaStartX,
        y: arenaGroundY,
        w: 690,
        h: Math.max(160, levelDef.worldHeight - arenaGroundY + 40),
        style: 'stone',
        revealedAlpha: 1,
      },
      {
        id: 'p_boss_step1',
        x: arenaStartX + 75,
        y: arenaGroundY - 96,
        w: 120,
        h: 22,
        style: 'clay',
        revealedAlpha: 1,
      },
      {
        id: 'p_boss_step2',
        x: arenaStartX + 245,
        y: arenaGroundY - 172,
        w: 145,
        h: 22,
        style: 'clay',
        revealedAlpha: 1,
      }
    );

    const movingPlatforms = (levelDef.movingPlatforms || []).map((mp) => ({
      ...mp,
      baseX: mp.x,
      baseY: mp.y,
      dx: 0,
      dy: 0,
    }));

    const hazards = (levelDef.hazards || []).map((h) => ({
      ...h,
      baseX: h.x,
      baseY: h.y,
      curX: h.x,
      curY: h.y,
      angle: 0,
      enemyTime: 0,
      frozenTimer: 0,
      hitFlash: 0,
      defeated: false,
    }));

    // Add 3 cartoon monster types across existing level platforms
    const levelMonsters = Levels.getMonstersForLevel(levelDef);
    for (let i = 0; i < levelMonsters.length; i += 1) {
      const m = levelMonsters[i];
      hazards.push({
        ...m,
        baseX: m.x,
        baseY: m.y,
        curX: m.x,
        curY: m.y,
        vx: (i % 2 === 0 ? 1 : -1) * m.speed * 0.65,
        vy: 0,
        facing: i % 2 === 0 ? 1 : -1,
        hopTimer: 0.9 + (i % 3) * 0.55,
        hopCharge: 0,
        alertTimer: 0,
        wasChasing: false,
        turnPause: 0,
        angle: 0,
        enemyTime: 0,
        frozenTimer: 0,
        hitFlash: 0,
        defeated: false,
      });
    }

    // Mini-mission setup inside the Boss Sanctuary to unlock the Sunstone Aegis Relic
    const missionMod = levelDef.id % 3;
    const missionMode = missionMod === 1 ? 'crystals' : missionMod === 2 ? 'minions' : 'beacon';
    const crystals = [];
    const minionIds = [];
    let beacon = null;

    if (missionMode === 'crystals') {
      crystals.push(
        { id: 'ec1', x: arenaStartX + 135, y: arenaGroundY - 134, collected: false },
        { id: 'ec2', x: arenaStartX + 318, y: arenaGroundY - 210, collected: false },
        { id: 'ec3', x: arenaStartX + 205, y: arenaGroundY - 38, collected: false }
      );
    } else if (missionMode === 'minions') {
      const m1Id = `sanct_m1_${levelDef.id}`;
      const m2Id = `sanct_m2_${levelDef.id}`;
      minionIds.push(m1Id, m2Id);
      hazards.push(
        {
          id: m1Id,
          type: 'monster',
          monsterType: 'kilnHopper',
          isSanctuaryMinion: true,
          x: arenaStartX + 170,
          y: arenaGroundY - 16,
          baseX: arenaStartX + 170,
          baseY: arenaGroundY - 16,
          curX: arenaStartX + 170,
          curY: arenaGroundY - 16,
          groundY: arenaGroundY,
          minX: arenaStartX + 80,
          maxX: arenaStartX + 290,
          range: 75,
          speed: 74,
          vx: 56,
          vy: 0,
          facing: 1,
          hopTimer: 0.85,
          hopCharge: 0,
          alertTimer: 0,
          wasChasing: false,
          turnPause: 0,
          radius: 16,
          hp: 2,
          maxHp: 2,
          angle: 0,
          enemyTime: 0,
          frozenTimer: 0,
          hitFlash: 0,
          defeated: false,
        },
        {
          id: m2Id,
          type: 'monster',
          monsterType: 'cinderImp',
          isSanctuaryMinion: true,
          x: arenaStartX + 305,
          y: arenaGroundY - 190,
          baseX: arenaStartX + 305,
          baseY: arenaGroundY - 190,
          curX: arenaStartX + 305,
          curY: arenaGroundY - 190,
          groundY: arenaGroundY - 172,
          minX: arenaStartX + 255,
          maxX: arenaStartX + 375,
          range: 48,
          speed: 82,
          vx: -54,
          vy: 0,
          facing: -1,
          hopTimer: 1.0,
          hopCharge: 0,
          alertTimer: 0,
          wasChasing: false,
          turnPause: 0,
          radius: 16,
          hp: 2,
          maxHp: 2,
          angle: 0,
          enemyTime: 0,
          frozenTimer: 0,
          hitFlash: 0,
          defeated: false,
        }
      );
    } else {
      beacon = { x: arenaStartX + 318, y: arenaGroundY - 198, activated: false };
    }

    const equipment = {
      name: 'Sunstone Aegis',
      x: arenaStartX + 86,
      y: arenaGroundY - 22,
      missionMode,
      missionTitle:
        missionMode === 'crystals'
          ? 'Collect 3 Energy Crystals'
          : missionMode === 'minions'
            ? 'Defeat 2 Sanctuary Monsters'
            : 'Reach High Relic Beacon',
      crystals,
      minionIds,
      beacon,
      unlocked: false,
    };

    const bossCfg = Levels.getBossConfigForLevel(levelDef.id);
    const boss = {
      ...bossCfg,
      x: arenaStartX + 465,
      y: arenaGroundY - bossCfg.radius,
      groundY: arenaGroundY,
      minX: arenaStartX + 145,
      maxX: arenaStartX + 540,
      vx: -bossCfg.speed * 0.65,
      vy: 0,
      facing: -1,
      hp: bossCfg.maxHp,
      maxHp: bossCfg.maxHp,
      displayHp: bossCfg.maxHp,
      shotTimer: 1.45,
      shotCount: 0,
      jumpTimer: 2.0,
      telegraphTimer: 0,
      telegraphType: 'shot',
      dashTimer: 0,
      dashWindup: 0,
      dashDir: -1,
      dyingTimer: 0,
      wasAirborne: false,
      hitFlash: 0,
      frozenTimer: 0,
      engaged: false,
      defeated: false,
    };

    const gates = (levelDef.gates || []).map((g) => ({
      ...g,
      openProgress: 0,
      isOpen: false,
    }));

    const switches = (levelDef.switches || []).map((s) => ({
      ...s,
      pressed: false,
    }));

    const apertures = (levelDef.apertures || []).map((ap) => Puzzle.createApertureState(ap, levelDef.id));

    const checkpoints = (levelDef.checkpoints || []).map((cp) => ({
      ...cp,
      activated: false,
    }));
    checkpoints.push({
      id: `cp_boss_${levelDef.id}`,
      x: arenaStartX + 36,
      y: arenaGroundY - 48,
      activated: false,
    });

    const symbols = (levelDef.symbols || []).map((sym) => ({
      ...sym,
      collected: false,
    }));

    const secretZones = (levelDef.secretZones || []).map((sec) => ({
      ...sec,
      discovered: false,
      veilAlpha: 1,
    }));

    const coins = Levels.getCoinsForLevel(levelDef).map((c) => ({
      ...c,
      collected: false,
    }));

    const irisRings = (levelDef.irisRings || []).map((r) => ({
      ...r,
      radius: r.radius || 22,
      active: false,
      solved: false,
      timer: 0,
      pulse: 0,
    }));

    const ceramicBells = (levelDef.ceramicBells || []).map((b) => ({
      ...b,
      rung: false,
      solved: false,
      swingTimer: 0,
      ringWave: 0,
      cooldown: 0,
    }));

    const relicShards = (levelDef.relicShards || []).map((s) => ({
      ...s,
      collected: false,
      delivered: false,
    }));

    const relicPedestals = (levelDef.relicPedestals || []).map((rp) => ({
      ...rp,
      restored: false,
      restoreAnim: 0,
    }));

    const energyChannels = (levelDef.energyChannels || []).map((ch) => ({
      ...ch,
      powered: false,
      beamPoints: [],
      mirrors: (ch.mirrors || []).map((m) => ({
        ...m,
        state: m.initialState || 0,
        cooldown: 0,
        flash: 0,
      })),
    }));

    const pushUrns = (levelDef.pushUrns || []).map((u) => ({
      ...u,
      vx: 0,
      vy: 0,
      w: u.w || 30,
      h: u.h || 32,
      onPlateId: null,
    }));

    const pressurePlates = (levelDef.pressurePlates || []).map((pl) => ({
      ...pl,
      pressed: false,
      pressAnim: 0,
    }));

    const updraftVents = (levelDef.updraftVents || []).map((v) => ({
      ...v,
      active: v.alwaysOn !== false,
    }));

    const bouncePads = (levelDef.bouncePads || []).map((bp) => ({
      ...bp,
      w: bp.w || 46,
      power: bp.power || 790,
      bounceAnim: 0,
    }));

    const heatGeysers = (levelDef.heatGeysers || []).map((g) => ({
      ...g,
      w: g.w || 44,
      h: g.h || 155,
      period: g.period || 3.4,
      phase: g.phase || 0,
      state: 'idle',
      activeFrac: 0,
    }));

    if (levelDef.miniBoss) {
      const mb = levelDef.miniBoss;
      const mbRadius = mb.radius || 25;
      hazards.push({
        id: mb.id || `miniboss_${levelDef.id}`,
        type: 'monster',
        monsterType: mb.monsterType || 'cinderImp',
        isMiniBoss: true,
        name: mb.name || 'Chamber Guardian',
        x: mb.x,
        y: mb.groundY - mbRadius,
        baseX: mb.x,
        baseY: mb.groundY - mbRadius,
        curX: mb.x,
        curY: mb.groundY - mbRadius,
        groundY: mb.groundY,
        minX: mb.minX,
        maxX: mb.maxX,
        range: (mb.maxX - mb.minX) * 0.5,
        speed: mb.speed || 95,
        vx: -(mb.speed || 95) * 0.65,
        vy: 0,
        facing: -1,
        hopTimer: 1.0,
        hopCharge: 0,
        alertTimer: 0,
        wasChasing: false,
        turnPause: 0,
        radius: mbRadius,
        hp: mb.hp || 8,
        maxHp: mb.hp || 8,
        bonusCoins: mb.bonusCoins || 6,
        revealsIds: mb.revealsIds || [],
        unlocksGateIds: mb.unlocksGateIds || [],
        angle: 0,
        enemyTime: 0,
        frozenTimer: 0,
        hitFlash: 0,
        defeated: false,
      });
    }

    return {
      levelId: levelDef.id,
      levelDef,
      worldWidth: extendedWorldWidth,
      worldHeight: levelDef.worldHeight,
      arenaStartX,
      arenaGroundY,
      time: 0,
      player: {
        x: levelDef.spawn.x,
        y: levelDef.spawn.y,
        vx: 0,
        vy: 0,
        radius: PLAYER_RADIUS,
        rollAngle: 0,
        facing: 1,
        grounded: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        squashX: 1,
        squashY: 1,
        lookX: 1,
        lookY: 0,
        visualLean: 0,
        rollVel: 0,
        stridePhase: 0,
        runBlend: 0,
        jumpBlend: 0,
        fallBlend: 0,
        landTimer: 0,
        landImpact: 0,
        jumpFlashTimer: 0,
        rollTrailTimer: 0,
        motionTrail: [],
        motionTrailTimer: 0,
        powerCooldown: 0,
        powerMaxCooldown: 0,
        holdFireTimer: 0,
        attackAnimTimer: 0,
        attackSkinId: null,
        attackCombo: 0,
        comboResetTimer: 0,
        hp: 100,
        maxHp: 100,
        displayHp: 100,
        hurtInvuln: 0,
        damageFlash: 0,
        hasRelic: false,
        checkpointX: levelDef.spawn.x,
        checkpointY: levelDef.spawn.y,
        respawnFlash: 0,
      },
      camera: {
        x: 0,
        y: 0,
        lookAhead: 68,
        shake: 0,
        shakeX: 0,
        shakeY: 0,
      },
      hitBursts: [],
      platforms,
      movingPlatforms,
      hazards,
      boss,
      bossShots: [],
      equipment,
      gates,
      switches,
      apertures,
      irisRings,
      ceramicBells,
      relicShards,
      relicPedestals,
      energyChannels,
      pushUrns,
      pressurePlates,
      updraftVents,
      bouncePads,
      heatGeysers,
      solvedPuzzleTriggers: {},
      checkpoints,
      symbols,
      coins,
      secretZones,
      projectiles: [],
      lightningArcs: [],
      exit: { x: arenaStartX + 595, y: levelDef.exit.y, open: false },
      nearbyApertureId: null,
      activeApertureId: null,
      lastActiveApertureId: null,
      tunerOverlayAlpha: 0,
      dismissedApertureId: null,
      tunerAutoCloseTimer: 0,
      collectedCount: 0,
      coinsCollectedInRun: 0,
      pendingBonusCoins: 0,
      totalSymbols: symbols.length,
      deaths: 0,
      damageVignette: 0,
      levelComplete: false,
      completeTimer: 0,
      fxParticles: [],
    };
  }

  function spawnFx(world, x, y, count, color, speedScale, kind) {
    const s = speedScale || 1;
    const fxKind = kind || 'sparkle';
    for (let i = 0; i < count; i += 1) {
      const angle = fxKind === 'dust'
        ? Math.PI + (Math.random() - 0.5) * Math.PI * 0.9
        : Math.random() * Math.PI * 2;
      const spd = (fxKind === 'dust' ? 20 + Math.random() * 65 : 35 + Math.random() * 115) * s;
      world.fxParticles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (fxKind === 'dust' ? 18 : 38) * s,
        radius: fxKind === 'dust' ? 3 + Math.random() * 3.5 : 3 + Math.random() * 4.5,
        life: 0,
        maxLife: fxKind === 'dust' ? 0.35 + Math.random() * 0.25 : 0.45 + Math.random() * 0.45,
        color,
        kind: fxKind,
        gravity: fxKind === 'dust' ? 40 : 240,
        spin: (Math.random() - 0.5) * 4,
      });
    }
    if (world.fxParticles.length > 160) {
      world.fxParticles.splice(0, world.fxParticles.length - 160);
    }
  }

  function isApertureSolved(world, apertureId) {
    if (!apertureId) return true;
    const ap = world.apertures.find((a) => a.id === apertureId);
    return !!(ap && ap.solved);
  }

  function isSwitchPressed(world, switchId) {
    if (!switchId) return false;
    const sw = world.switches.find((s) => s.id === switchId);
    return !!(sw && sw.pressed);
  }

  function unlockPuzzleTrigger(world, triggerId, revealsIds, unlocksGateIds) {
    if (!triggerId) return;
    const already = !!world.solvedPuzzleTriggers[triggerId];
    world.solvedPuzzleTriggers[triggerId] = true;
    if (already) return;
    if (revealsIds && revealsIds.length) {
      for (let i = 0; i < world.platforms.length; i += 1) {
        const plat = world.platforms[i];
        if (plat.hiddenUntilPuzzle === triggerId || revealsIds.indexOf(plat.id) !== -1) {
          spawnFx(world, plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 18, '#7cc9bb', 1.1);
        }
      }
    }
    if (unlocksGateIds && unlocksGateIds.length) {
      for (let i = 0; i < world.gates.length; i += 1) {
        const gate = world.gates[i];
        if (gate.openedByPuzzle === triggerId || unlocksGateIds.indexOf(gate.id) !== -1) {
          spawnFx(world, gate.x + gate.w * 0.5, gate.y + gate.h * 0.5, 16, '#ffe49e', 1.0);
        }
      }
    }
  }

  function isPlatformRevealed(world, plat) {
    if (plat.crumble && plat.crumbleState === 'gone') return false;
    if (!plat.hiddenUntilIris && !plat.hiddenUntilPuzzle) return true;
    if (plat.hiddenUntilIris && isApertureSolved(world, plat.hiddenUntilIris)) return true;
    if (plat.hiddenUntilPuzzle && world.solvedPuzzleTriggers && world.solvedPuzzleTriggers[plat.hiddenUntilPuzzle]) {
      return true;
    }
    for (let i = 0; i < world.apertures.length; i += 1) {
      const ap = world.apertures[i];
      if (ap.solved && ap.revealsIds && ap.revealsIds.indexOf(plat.id) !== -1) {
        return true;
      }
    }
    return false;
  }

  function isGateUnlocked(world, gate) {
    if (gate.openedBySwitch && isSwitchPressed(world, gate.openedBySwitch)) return true;
    if (gate.openedByIris && isApertureSolved(world, gate.openedByIris)) return true;
    if (gate.openedByPuzzle && world.solvedPuzzleTriggers && world.solvedPuzzleTriggers[gate.openedByPuzzle]) {
      return true;
    }
    for (let i = 0; i < world.switches.length; i += 1) {
      const sw = world.switches[i];
      if (sw.pressed && sw.targetGateId === gate.id) return true;
    }
    for (let i = 0; i < world.apertures.length; i += 1) {
      const ap = world.apertures[i];
      if (ap.solved && ap.unlocksGateIds && ap.unlocksGateIds.indexOf(gate.id) !== -1) {
        return true;
      }
    }
    return false;
  }

  function getActiveSolids(world) {
    const solids = [];
    for (let i = 0; i < world.platforms.length; i += 1) {
      const p = world.platforms[i];
      if (isPlatformRevealed(world, p)) {
        solids.push(p);
      }
    }
    for (let i = 0; i < world.movingPlatforms.length; i += 1) {
      solids.push(world.movingPlatforms[i]);
    }
    for (let i = 0; i < world.gates.length; i += 1) {
      const g = world.gates[i];
      if (g.openProgress < 0.85) {
        const currentH = g.h * (1 - g.openProgress);
        if (currentH > 4) {
          solids.push({ id: g.id, x: g.x, y: g.y, w: g.w, h: currentH });
        }
      }
    }
    return solids;
  }

  function getWorldScale(world, viewportHeight) {
    return clamp(viewportHeight / world.worldHeight, 0.52, 1.35);
  }

  function respawnAtCheckpoint(world) {
    const p = world.player;
    const Audio = CeramicAperture.Audio;
    spawnFx(world, p.x, p.y, 16, '#f2a444', 1.1);

    p.x = p.checkpointX;
    p.y = p.checkpointY - 6;
    p.vx = 0;
    p.vy = 0;
    p.grounded = false;
    p.standingSolid = null;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.squashX = 0.8;
    p.squashY = 1.2;
    p.landTimer = 0;
    p.jumpFlashTimer = 0;
    p.motionTrail.length = 0;
    p.respawnFlash = 0.65;
    p.hurtInvuln = 1.0;
    p.damageFlash = 0;
    p.hp = p.maxHp;
    p.displayHp = p.maxHp;
    world.projectiles.length = 0;
    world.lightningArcs.length = 0;
    world.bossShots.length = 0;
    closeApertureTuner(world);
    if (world.boss && !world.boss.defeated) {
      world.boss.hp = world.boss.maxHp;
      world.boss.displayHp = world.boss.maxHp;
      world.boss.frozenTimer = 0;
      world.boss.x = world.arenaStartX + 465;
      world.boss.y = world.arenaGroundY - world.boss.radius;
      world.boss.vx = 0;
      world.boss.vy = 0;
      world.boss.shotTimer = 1.45;
      world.boss.shotCount = 0;
      world.boss.dashTimer = 0;
      world.boss.dashWindup = 0;
      world.boss.dyingTimer = 0;
      world.boss.telegraphTimer = 0;
      world.boss.telegraphType = 'shot';
    }
    world.deaths += 1;

    spawnFx(world, p.x, p.y, 14, '#7cc9bb', 0.9);
    if (Audio) Audio.playHazardRespawn();
  }

  function hurtPlayer(world, amount, knockFromX) {
    const p = world.player;
    const Audio = CeramicAperture.Audio;
    if (p.hurtInvuln > 0) return;

    p.hp = Math.max(0, p.hp - amount);
    p.hurtInvuln = 1.4;
    p.damageFlash = 0.24;
    p.respawnFlash = 1.4;
    world.damageVignette = 0.45;
    const dir = knockFromX !== undefined ? (p.x >= knockFromX ? 1 : -1) : -p.facing;
    p.vx = dir * 205;
    p.vy = -250;
    p.squashX = 1.25;
    p.squashY = 0.78;
    p.grounded = false;
    spawnFx(world, p.x, p.y, 12, '#ff6b4a', 0.95, 'sparkle');

    if (p.hp <= 0) {
      respawnAtCheckpoint(world);
    } else if (Audio) {
      if (Audio.playHurt) Audio.playHurt();
      else Audio.playHazardRespawn();
    }
  }

  function unlockSanctuaryEquipment(world) {
    const eq = world.equipment;
    if (!eq || eq.unlocked) return;
    eq.unlocked = true;
    world.player.hasRelic = true;
    world.player.maxHp = 140;
    world.player.hp = 140;
    world.player.displayHp = 140;
    spawnFx(world, eq.x, eq.y - 16, 26, '#ffe49e', 1.25, 'sparkle');
    spawnFx(world, world.player.x, world.player.y, 20, '#7cc9bb', 1.15, 'sparkle');
    if (CeramicAperture.Audio) {
      CeramicAperture.Audio.playEquipmentUnlock();
    }
  }

  function addCameraShake(world, amount) {
    if (!world || !world.camera) return;
    world.camera.shake = Math.min(12, Math.max(world.camera.shake || 0, amount));
  }

  function addHitBurst(world, x, y, text, color, maxRadius) {
    if (!world || !world.hitBursts) return;
    world.hitBursts.push({
      x,
      y,
      text: text || '',
      color: color || '#ffe49e',
      maxRadius: maxRadius || 34,
      life: 0,
      maxLife: 0.45,
    });
  }

  function damageMonster(world, h, dmg, kind) {
    const Audio = CeramicAperture.Audio;
    const hpVal = h.hp !== undefined ? h.hp : 1;
    let actualDmg = Math.max(1, dmg);
    let hitLabel = `-${actualDmg}`;

    // Unique archetype hit reactions & counter-play
    if (!h.isMiniBoss && h.type === 'monster') {
      const pushDir = Math.sign(h.curX - world.player.x) || world.player.facing || 1;
      const minB = h.minX !== undefined ? h.minX : h.baseX - h.range;
      const maxB = h.maxX !== undefined ? h.maxX : h.baseX + h.range;
      h.curX = clamp(h.curX + pushDir * 6, minB, maxB);

      if (h.monsterType === 'glazeBeetle' && (h.frozenTimer || 0) <= 0) {
        const isBehind = (world.player.x - h.curX) * (h.facing || 1) < 0;
        if (isBehind || (h.turnPause || 0) > 0) {
          actualDmg += 1;
          hitLabel = `CRIT -${actualDmg}`;
        } else if (kind !== 'thunder' && kind !== 'shadow' && actualDmg <= 2) {
          actualDmg = Math.max(1, actualDmg - 1);
          hitLabel = `GUARD -${actualDmg}`;
        }
      } else if (h.monsterType === 'cinderImp') {
        h.vx = pushDir * Math.max(Math.abs(h.vx || 0), 125);
        if ((h.attackWindup || 0) > 0) {
          h.attackWindup = 0;
          h.shotCooldown = 1.25;
          hitLabel = `BREAK -${actualDmg}`;
        }
      } else if (h.monsterType === 'kilnHopper') {
        h.vx = pushDir * Math.max(Math.abs(h.vx || 0), 105);
        const gY = h.groundY !== undefined ? h.groundY : h.baseY + h.radius;
        if (h.curY < gY - h.radius - 2) {
          h.vy = Math.max(h.vy || 0, 60);
          h.hopTimer = 0.9;
        }
      }
    }

    const nextHp = hpVal - actualDmg;
    h.hp = nextHp;
    h.hitFlash = 0.16;

    if (kind === 'ice') {
      h.frozenTimer = 4.2;
      if (nextHp <= 0) {
        h.defeated = true;
        spawnFx(world, h.curX, h.curY, 20, '#b3f4ff', 1.15, 'sparkle');
        addHitBurst(world, h.curX, h.curY - h.radius, hitLabel, '#b3f4ff', 38);
        addCameraShake(world, 3.2);
        if (Audio) {
          if (Audio.playMonsterDefeat) Audio.playMonsterDefeat();
          else Audio.playMonsterHit();
        }
      } else {
        spawnFx(world, h.curX, h.curY, 16, '#b3f4ff', 0.9, 'sparkle');
        addHitBurst(world, h.curX, h.curY - h.radius, 'FROZEN', '#b3f4ff', 32);
        addCameraShake(world, 3.2);
        if (Audio) Audio.playMonsterHit();
      }
      return;
    }
    const burstColor =
      kind === 'fire'
        ? '#ffb347'
        : kind === 'thunder'
          ? '#fff29c'
          : kind === 'shadow'
            ? '#a67cff'
            : kind === 'nature'
              ? '#9df77c'
              : '#99e6d8';

    if (nextHp <= 0) {
      h.defeated = true;
      spawnFx(world, h.curX, h.curY, h.isMiniBoss ? 30 : 20, burstColor, h.isMiniBoss ? 1.4 : 1.15, 'sparkle');
      addHitBurst(world, h.curX, h.curY - h.radius, hitLabel, burstColor, h.isMiniBoss ? 58 : 40);
      addCameraShake(world, h.isMiniBoss ? 8.5 : 4.2);
      if (h.isMiniBoss) {
        unlockPuzzleTrigger(world, h.id, h.revealsIds, h.unlocksGateIds);
        world.pendingBonusCoins = (world.pendingBonusCoins || 0) + (h.bonusCoins || 6);
        if (Audio) Audio.playBossDefeat();
        return;
      }
      if (Audio) {
        if (Audio.playMonsterDefeat) Audio.playMonsterDefeat();
        else Audio.playMonsterHit();
      }
    } else {
      spawnFx(world, h.curX, h.curY, 9, burstColor, 0.75, 'sparkle');
      addHitBurst(world, h.curX, h.curY - h.radius, hitLabel, burstColor, 30);
      addCameraShake(world, h.isMiniBoss ? 4.0 : 2.8);
      if (Audio) Audio.playMonsterHit();
    }
  }

  function damageBoss(world, dmg, kind) {
    const b = world.boss;
    const Audio = CeramicAperture.Audio;
    if (!b || b.defeated || b.dyingTimer > 0) return;

    const effectiveDmg = Math.max(1, dmg) * (world.player.hasRelic ? 2 : 1);
    b.hp = Math.max(0, b.hp - effectiveDmg);
    b.hitFlash = 0.16;

    const fxColor = kind === 'ice' ? '#b3f4ff' : b.colors.accent;
    if (kind === 'ice') {
      b.frozenTimer = 1.8;
      spawnFx(world, b.x, b.y, 14, '#b3f4ff', 0.9, 'sparkle');
    } else {
      spawnFx(world, b.x, b.y, 12, b.colors.accent, 0.95, 'sparkle');
    }
    addHitBurst(world, b.x, b.y - b.radius, `-${effectiveDmg}`, fxColor, 48);

    if (b.hp <= 0) {
      b.dyingTimer = 1.15;
      b.telegraphTimer = 0;
      b.dashTimer = 0;
      b.dashWindup = 0;
      world.bossShots.length = 0;
      spawnFx(world, b.x, b.y, 24, '#ffe49e', 1.25, 'sparkle');
      addCameraShake(world, 10);
      if (Audio) Audio.playBossDefeat();
    } else {
      addCameraShake(world, 4.2);
      if (Audio) {
        if (Audio.playBossHit) Audio.playBossHit();
        else Audio.playMonsterHit();
      }
    }
  }

  function resolvePlayerCollisions(world, solids, prevVy, wasAirborne) {
    const p = world.player;
    const r = p.radius;
    let landedThisFrame = false;

    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < solids.length; i += 1) {
        const box = solids[i];
        const closestX = clamp(p.x, box.x, box.x + box.w);
        const closestY = clamp(p.y, box.y, box.y + box.h);
        const dx = p.x - closestX;
        const dy = p.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq >= r * r) continue;

        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const overlap = r - dist;
          const nx = dx / dist;
          const ny = dy / dist;

          p.x += nx * overlap;
          p.y += ny * overlap;

          if (Math.abs(ny) >= Math.abs(nx)) {
            if (ny < -0.65 && p.vy >= 0) {
              if (wasAirborne && prevVy > 210) {
                landedThisFrame = true;
              }
              p.vy = 0;
              p.grounded = true;
              p.standingSolid = box;
            } else if (ny > 0.65 && p.vy < 0) {
              p.vy = 0;
            }
          } else if (Math.abs(nx) > 0.72 && p.y > box.y - r * 0.35 && p.vx * nx < 0) {
            // Only stop horizontal speed on genuine side walls, not flat floor seam lips
            p.vx = 0;
          }
        } else {
          // Center inside AABB fallback: push out along minimum penetration axis
          const leftPen = p.x - box.x;
          const rightPen = box.x + box.w - p.x;
          const topPen = p.y - box.y;
          const botPen = box.y + box.h - p.y;
          const minPen = Math.min(leftPen, rightPen, topPen, botPen);

          if (minPen === topPen) {
            p.y = box.y - r;
            if (p.vy > 0) p.vy = 0;
            p.grounded = true;
            p.standingSolid = box;
          } else if (minPen === botPen) {
            p.y = box.y + box.h + r;
            if (p.vy < 0) p.vy = 0;
          } else if (minPen === leftPen) {
            p.x = box.x - r;
            if (p.vx > 0) p.vx = 0;
          } else {
            p.x = box.x + box.w + r;
            if (p.vx < 0) p.vx = 0;
          }
        }
      }
    }

    // Clamp to world left/right walls
    if (p.x < r) {
      p.x = r;
      if (p.vx < 0) p.vx = 0;
    } else if (p.x > world.worldWidth - r) {
      p.x = world.worldWidth - r;
      if (p.vx > 0) p.vx = 0;
    }

    return landedThisFrame;
  }

  function updateWorldEntities(world, dt) {
    // Update moving platforms
    for (let i = 0; i < world.movingPlatforms.length; i += 1) {
      const mp = world.movingPlatforms[i];
      const oldX = mp.x;
      const oldY = mp.y;
      const offset = Math.sin(world.time * mp.speed + (mp.phase || 0)) * mp.range;
      if (mp.axis === 'y') {
        mp.y = mp.baseY + offset;
      } else {
        mp.x = mp.baseX + offset;
      }
      mp.dx = mp.x - oldX;
      mp.dy = mp.y - oldY;
    }

    // Update hazards & 3 cartoon monster types (moving foes freeze cleanly on Ice attack)
    for (let i = 0; i < world.hazards.length; i += 1) {
      const h = world.hazards[i];
      if (h.defeated) continue;
      if (h.hitFlash > 0) {
        h.hitFlash = Math.max(0, h.hitFlash - dt);
      }
      if (h.frozenTimer > 0) {
        h.frozenTimer = Math.max(0, h.frozenTimer - dt);
        continue;
      }
      h.enemyTime += dt;
      if (h.type === 'patrolOrb') {
        h.curX = h.baseX + Math.sin(h.enemyTime * h.speed + (h.phase || 0)) * h.range;
        h.curY = h.baseY;
      } else if (h.type === 'pendulum') {
        h.angle = Math.sin(h.enemyTime * h.speed + (h.phase || 0)) * h.amplitude;
        h.curX = h.baseX + Math.sin(h.angle) * h.length;
        h.curY = h.baseY + Math.cos(h.angle) * h.length;
      } else if (h.type === 'monster') {
        const minX = h.minX !== undefined ? h.minX : h.baseX - h.range;
        const maxX = h.maxX !== undefined ? h.maxX : h.baseX + h.range;
        const groundY = h.groundY !== undefined ? h.groundY : h.baseY + h.radius;
        const lvlId = world.levelId || 1;
        const biome = lvlId <= 2 ? 'forest' : lvlId <= 4 ? 'crystal' : lvlId <= 6 ? 'ruins' : lvlId <= 8 ? 'foundry' : 'celestial';
        const shotColor = biome === 'forest' ? '#5ef296' : biome === 'crystal' ? '#67e8f9' : biome === 'ruins' ? '#fbbf24' : biome === 'foundry' ? '#ff7b3b' : '#d8b4fe';
        const dxP = world.player.x - h.curX;
        const dyP = Math.abs(world.player.y - h.curY);
        const canAggro = !world.activeApertureId && Math.abs(dxP) < 250 && dyP < 115;

        if (h.monsterType === 'kilnHopper') {
          // Ancient Leaping Sentinel: coiled rune telegraph, targeted pounce, and shockwave landing in later biomes
          const wasInAir = h.curY < groundY - h.radius - 2;
          const onGround = h.curY >= groundY - h.radius - 1;
          if (onGround) {
            h.hopTimer -= dt;
            if (h.hopTimer <= 0.36 && h.hopTimer > 0) {
              h.hopCharge = clamp(1 - h.hopTimer / 0.36, 0, 1);
              if (canAggro) h.facing = dxP >= 0 ? 1 : -1;
            } else {
              h.hopCharge = 0;
              h.curX += h.vx * 0.55 * dt;
            }
            if (h.hopTimer <= 0) {
              if (canAggro) {
                const pounceMult = (biome === 'forest' || biome === 'crystal') ? 1.22 : 1.02;
                h.vx = Math.sign(dxP || h.facing) * h.speed * pounceMult;
              }
              h.vy = canAggro ? -325 : -300;
              h.hopTimer = h.isMiniBoss ? 1.05 : (1.28 + ((i * 0.37) % 0.55));
              h.hopCharge = 0;
            }
          } else {
            h.hopCharge = 0;
            h.curX += h.vx * dt;
          }
          if (h.curX <= minX) {
            h.curX = minX;
            h.vx = Math.abs(h.vx);
          } else if (h.curX >= maxX) {
            h.curX = maxX;
            h.vx = -Math.abs(h.vx);
          }
          h.facing = h.vx >= 0 ? 1 : -1;
          h.vy += GRAVITY * 0.68 * dt;
          h.curY += h.vy * dt;
          if (h.curY >= groundY - h.radius) {
            h.curY = groundY - h.radius;
            h.vy = 0;
            if (wasInAir && (h.isMiniBoss || biome === 'ruins' || biome === 'foundry' || biome === 'celestial') && Math.abs(dxP) < 270 && dyP < 120 && !world.activeApertureId) {
              spawnFx(world, h.curX, groundY - 4, 6, shotColor, 0.45, 'sparkle');
              for (let dir = -1; dir <= 1; dir += 2) {
                world.bossShots.push({
                  x: h.curX + dir * (h.radius * 0.6),
                  y: groundY - 7,
                  vx: dir * (h.isMiniBoss ? 185 : 160),
                  vy: 0,
                  radius: h.isMiniBoss ? 7 : 5.5,
                  life: 0,
                  maxLife: h.isMiniBoss ? 0.85 : 0.68,
                  color: shotColor,
                  fromMonster: true,
                });
              }
            }
          }
        } else if (h.monsterType === 'cinderImp') {
          // Ancient Ranged/Lunge Stalker: alert telegraph, measured chase, and telegraphed biome ceramic bolts
          const seesPlayer = canAggro;
          if (seesPlayer && !h.wasChasing) {
            h.alertTimer = 0.28;
            if (h.shotCooldown === undefined) h.shotCooldown = 1.15;
          }
          h.wasChasing = seesPlayer;
          h.attackWindup = 0;
          if (h.alertTimer > 0) {
            h.alertTimer = Math.max(0, h.alertTimer - dt);
            h.vx *= Math.exp(-10 * dt);
            h.facing = dxP >= 0 ? 1 : -1;
          } else if (seesPlayer) {
            h.shotCooldown = (h.shotCooldown ?? 1.25) - dt;
            if (h.shotCooldown <= 0.42 && h.shotCooldown > 0) {
              h.attackWindup = clamp(1 - h.shotCooldown / 0.42, 0, 1);
              h.vx *= Math.exp(-10 * dt);
              h.facing = dxP >= 0 ? 1 : -1;
            } else if (h.shotCooldown <= 0) {
              const dist = Math.max(1, Math.hypot(dxP, world.player.y - h.curY));
              const boltSpeed = (h.isMiniBoss ? 255 : 210) + lvlId * 4;
              const baseAngle = Math.atan2(world.player.y - h.curY, dxP);
              const spread = h.isMiniBoss ? [-0.14, 0.14] : [0];
              for (let sIdx = 0; sIdx < spread.length; sIdx += 1) {
                const a = baseAngle + spread[sIdx];
                world.bossShots.push({
                  x: h.curX + Math.cos(a) * (h.radius + 4),
                  y: h.curY + Math.sin(a) * (h.radius + 4),
                  vx: Math.cos(a) * boltSpeed,
                  vy: Math.sin(a) * boltSpeed,
                  radius: h.isMiniBoss ? 7 : 5.5,
                  life: 0,
                  maxLife: 1.45,
                  color: shotColor,
                  fromMonster: true,
                });
              }
              spawnFx(world, h.curX + h.facing * h.radius, h.curY, 5, shotColor, 0.4, 'sparkle');
              h.shotCooldown = h.isMiniBoss ? 1.8 : 2.45;
            } else {
              const targetVx = Math.sign(dxP || h.facing) * h.speed * 0.92;
              h.vx += (targetVx - h.vx) * Math.min(1, dt * 5.2);
            }
          } else {
            const targetVx = h.facing * h.speed * 0.55;
            h.vx += (targetVx - h.vx) * Math.min(1, dt * 5.2);
          }
          h.curX += h.vx * dt;
          if (h.curX <= minX) {
            h.curX = minX;
            h.vx = Math.abs(h.speed * 0.55);
            h.facing = 1;
          } else if (h.curX >= maxX) {
            h.curX = maxX;
            h.vx = -Math.abs(h.speed * 0.55);
            h.facing = -1;
          } else if (Math.abs(h.vx) > 8 && h.alertTimer <= 0 && h.attackWindup <= 0) {
            h.facing = h.vx >= 0 ? 1 : -1;
          }
          h.curY = groundY - h.radius - Math.abs(Math.sin(h.enemyTime * 5.5)) * (seesPlayer ? 5 : 2);
        } else {
          // Heavy Armored Juggernaut: steady march + telegraphed shielded ramming surge
          h.chargeCooldown = Math.max(0, (h.chargeCooldown || 0) - dt);
          if (h.chargeTimer > 0) {
            h.chargeTimer = Math.max(0, h.chargeTimer - dt);
            h.curX += h.facing * h.speed * 1.85 * dt;
            if (h.curX <= minX) {
              h.curX = minX;
              h.chargeTimer = 0;
              h.turnPause = 0.42;
              h.vx = Math.abs(h.speed * 0.78);
            } else if (h.curX >= maxX) {
              h.curX = maxX;
              h.chargeTimer = 0;
              h.turnPause = 0.42;
              h.vx = -Math.abs(h.speed * 0.78);
            }
          } else if (h.chargeWindup > 0) {
            h.chargeWindup = Math.max(0, h.chargeWindup - dt);
            h.attackWindup = 1 - h.chargeWindup / 0.42;
            if (h.chargeWindup <= 0) {
              h.attackWindup = 0;
              h.chargeTimer = 0.65;
              h.chargeCooldown = 2.6;
              spawnFx(world, h.curX, groundY - 4, 6, shotColor, 0.4, 'sparkle');
            }
          } else if (h.turnPause > 0) {
            h.attackWindup = 0;
            h.turnPause = Math.max(0, h.turnPause - dt);
          } else {
            h.attackWindup = 0;
            if (!world.activeApertureId && h.chargeCooldown <= 0 && Math.abs(dxP) < 215 && dyP < 55) {
              h.facing = dxP >= 0 ? 1 : -1;
              h.vx = h.facing * h.speed * 0.78;
              h.chargeWindup = 0.42;
            } else {
              h.curX += h.vx * dt;
              if (h.curX <= minX) {
                h.curX = minX;
                h.vx = Math.abs(h.speed * 0.78);
                h.turnPause = 0.26;
              } else if (h.curX >= maxX) {
                h.curX = maxX;
                h.vx = -Math.abs(h.speed * 0.78);
                h.turnPause = 0.26;
              }
              h.facing = h.vx >= 0 ? 1 : -1;
            }
          }
          h.curY = groundY - h.radius;
        }
      }
    }

    // Update Level Boss AI when player enters Boss Sanctuary
    const boss = world.boss;
    if (boss && !boss.defeated) {
      if (boss.displayHp !== undefined) {
        boss.displayHp += (boss.hp - boss.displayHp) * Math.min(1, dt * 7.5);
      }
      if (boss.hitFlash > 0) {
        boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      }
      if (boss.dyingTimer > 0) {
        boss.dyingTimer = Math.max(0, boss.dyingTimer - dt);
        boss.y -= 18 * dt;
        if (Math.random() < 0.45) {
          spawnFx(
            world,
            boss.x + (Math.random() - 0.5) * boss.radius * 1.4,
            boss.y + (Math.random() - 0.5) * boss.radius * 1.4,
            2,
            '#ffe49e',
            0.85,
            'sparkle'
          );
        }
        if (boss.dyingTimer <= 0) {
          boss.defeated = true;
          world.exit.open = true;
          spawnFx(world, boss.x, boss.y, 44, '#ffe49e', 1.65, 'sparkle');
          spawnFx(world, world.exit.x, world.exit.y, 24, '#7cc9bb', 1.25, 'sparkle');
        }
      } else {
        if (boss.frozenTimer > 0) {
          boss.frozenTimer = Math.max(0, boss.frozenTimer - dt);
        }
        const phaseTwo = boss.hp <= boss.maxHp * 0.5;
        if (phaseTwo && !boss.phaseTwoTriggered) {
          boss.phaseTwoTriggered = true;
          addHitBurst(world, boss.x, boss.y - boss.radius - 16, 'PHASE II', '#ff7b3b', 68);
          addCameraShake(world, 8.5);
          spawnFx(world, boss.x, boss.y, 26, boss.colors.accent, 1.35, 'sparkle');
          if (Audio && Audio.playBossAttack) Audio.playBossAttack('slam');
        }
        const phaseMult = phaseTwo ? 1.18 : 1;
        const speedMult = (boss.frozenTimer > 0 ? 0.38 : 1) * phaseMult;

        if (!boss.engaged && world.player.x >= world.arenaStartX - 110) {
          boss.engaged = true;
        }

        if (boss.engaged) {
          const dxToPlayer = world.player.x - boss.x;
          const desiredDir = dxToPlayer >= 0 ? 1 : -1;

          if (boss.dashWindup > 0) {
            boss.dashWindup = Math.max(0, boss.dashWindup - dt);
            boss.vx *= Math.exp(-10 * dt);
            boss.telegraphTimer = 1 - boss.dashWindup / 0.44;
            boss.telegraphType = 'dash';
            if (boss.dashWindup <= 0) {
              boss.dashTimer = 0.38;
              boss.telegraphTimer = 0;
              boss.vx = boss.dashDir * (295 + world.levelId * 8);
              spawnFx(world, boss.x, boss.y, 12, boss.colors.accent, 1.0, 'sparkle');
              if (Audio && Audio.playBossAttack) Audio.playBossAttack('dash');
            }
          } else if (boss.dashTimer > 0) {
            boss.dashTimer = Math.max(0, boss.dashTimer - dt);
            boss.x += boss.vx * dt;
          } else {
            boss.facing = desiredDir;
            const targetVx = desiredDir * boss.speed * 0.85 * speedMult;
            boss.vx += (targetVx - boss.vx) * Math.min(1, dt * 3.5);
            boss.x += boss.vx * dt;
          }

          if (boss.x < boss.minX) {
            boss.x = boss.minX;
            boss.vx = Math.abs(boss.speed * 0.6);
            boss.dashTimer = 0;
          } else if (boss.x > boss.maxX) {
            boss.x = boss.maxX;
            boss.vx = -Math.abs(boss.speed * 0.6);
            boss.dashTimer = 0;
          }

          boss.jumpTimer -= dt * speedMult;
          if (boss.jumpTimer <= 0 && boss.y >= boss.groundY - boss.radius - 1 && boss.dashWindup <= 0) {
            boss.vy = -440;
            boss.jumpTimer = boss.jumpInterval;
          }
          boss.vy += GRAVITY * 0.78 * dt;
          boss.y += boss.vy * dt;
          if (boss.y >= boss.groundY - boss.radius) {
            if (boss.wasAirborne && (boss.style === 'warden' || boss.style === 'colossus')) {
              // Ground-slam twin shockwave orbs
              const waveSpd = 185 + world.levelId * 10;
              for (let dirW = -1; dirW <= 1; dirW += 2) {
                world.bossShots.push({
                  x: boss.x + dirW * boss.radius * 0.5,
                  y: boss.groundY - 12,
                  vx: dirW * waveSpd,
                  vy: 0,
                  radius: 9,
                  color: boss.colors.accent,
                  life: 0,
                  maxLife: 1.85,
                });
              }
              spawnFx(world, boss.x, boss.groundY - 4, 14, boss.colors.accent, 0.9, 'dust');
              if (Audio && Audio.playBossAttack) Audio.playBossAttack('slam');
            }
            boss.y = boss.groundY - boss.radius;
            boss.vy = 0;
            boss.wasAirborne = false;
          } else {
            boss.wasAirborne = true;
          }

          if (boss.dashWindup <= 0 && boss.dashTimer <= 0) {
            boss.shotTimer -= dt * speedMult;
            if (boss.shotTimer > 0 && boss.shotTimer <= 0.42) {
              boss.telegraphTimer = 1 - boss.shotTimer / 0.42;
              boss.telegraphType = 'shot';
            } else {
              boss.telegraphTimer = 0;
            }

            if (boss.shotTimer <= 0) {
              boss.shotTimer = boss.shotInterval * (phaseTwo ? 0.84 : 1);
              boss.telegraphTimer = 0;
              boss.shotCount = (boss.shotCount || 0) + 1;
              const aimAngle = Math.atan2(world.player.y - boss.y, world.player.x - boss.x);
              const shotSpd = 215 + world.levelId * 9;
              const spawnShot = (vx, vy, rad, grav) => {
                world.bossShots.push({
                  x: boss.x + boss.facing * (boss.radius * 0.65),
                  y: boss.y - 6,
                  vx,
                  vy,
                  gravity: grav || 0,
                  radius: rad || 10,
                  color: boss.colors.accent,
                  life: 0,
                  maxLife: 2.6,
                });
              };

              if (boss.style === 'censer' || boss.style === 'warlord') {
                // Arcing molten ember lob + occasional 2-way fan (twin lobs in Phase II)
                spawnShot(desiredDir * (195 + world.levelId * 8), -330, 11, 520);
                if (phaseTwo) {
                  spawnShot(-desiredDir * (135 + world.levelId * 5), -350, 10, 520);
                }
                if (boss.shotCount % 2 === 0 || phaseTwo) {
                  spawnShot(Math.cos(aimAngle) * shotSpd, Math.sin(aimAngle) * shotSpd, 9, 0);
                }
              } else if (boss.style === 'chimera' || boss.style === 'leviathan') {
                // Twin-stream spread volley (3-way spread in Phase II)
                const spread = 0.16;
                spawnShot(Math.cos(aimAngle - spread) * shotSpd, Math.sin(aimAngle - spread) * shotSpd, 9, 0);
                spawnShot(Math.cos(aimAngle + spread) * shotSpd, Math.sin(aimAngle + spread) * shotSpd, 9, 0);
                if (phaseTwo) {
                  spawnShot(Math.cos(aimAngle) * shotSpd * 1.08, Math.sin(aimAngle) * shotSpd * 1.08, 9, 0);
                }
              } else if (boss.style === 'specter' || boss.style === 'forgemaster') {
                // 3-way fan alternating with telegraphed arena dash
                if (boss.shotCount % 3 === 0) {
                  boss.dashWindup = 0.44;
                  boss.dashDir = desiredDir;
                } else {
                  for (let k = -1; k <= 1; k += 1) {
                    const a = aimAngle + k * 0.26;
                    spawnShot(Math.cos(a) * shotSpd, Math.sin(a) * shotSpd, 9, 0);
                  }
                }
              } else if (boss.style === 'seraph' || boss.style === 'sovereign') {
                // Rotating 4-way astral cross alternating with twin aimed bolts
                if (boss.shotCount % 2 === 0) {
                  const baseA = (boss.shotCount * 0.35) % (Math.PI * 2);
                  for (let k = 0; k < 4; k += 1) {
                    const a = baseA + (k * Math.PI) / 2;
                    spawnShot(Math.cos(a) * (shotSpd * 0.9), Math.sin(a) * (shotSpd * 0.9), 10, 0);
                  }
                } else {
                  spawnShot(Math.cos(aimAngle - 0.12) * shotSpd, Math.sin(aimAngle - 0.12) * shotSpd, 10, 0);
                  spawnShot(Math.cos(aimAngle + 0.12) * shotSpd, Math.sin(aimAngle + 0.12) * shotSpd, 10, 0);
                }
              } else {
                // Warden / Colossus aimed ceramic bolt (paired with ground shockwaves on jump-land)
                spawnShot(Math.cos(aimAngle) * shotSpd, Math.sin(aimAngle) * shotSpd, 10, 0);
              }
              if (boss.dashWindup <= 0 && Audio && Audio.playBossAttack) {
                Audio.playBossAttack('shot');
              }
            }
          }
        }
      }
    }

    // Update Boss Projectiles
    for (let i = world.bossShots.length - 1; i >= 0; i -= 1) {
      const bs = world.bossShots[i];
      bs.life += dt;
      if (bs.gravity) {
        bs.vy += bs.gravity * dt;
      }
      bs.x += bs.vx * dt;
      bs.y += bs.vy * dt;
      const outLeft = bs.fromMonster ? bs.x < 0 : bs.x < world.arenaStartX - 180;
      if (bs.life >= bs.maxLife || outLeft || bs.x > world.worldWidth || bs.y > world.worldHeight) {
        world.bossShots.splice(i, 1);
      }
    }

    // Update player skin projectiles (hit monsters AND boss)
    for (let i = world.projectiles.length - 1; i >= 0; i -= 1) {
      const proj = world.projectiles[i];
      proj.life += dt;
      proj.x += proj.vx * dt;
      proj.angle += 9 * dt;
      if (proj.kind === 'nature') {
        proj.y = proj.baseY + Math.sin(proj.life * 11) * 16;
      }

      if (Math.random() < 0.55) {
        const trailColor =
          proj.kind === 'fire'
            ? '#ff9d47'
            : proj.kind === 'ice'
              ? '#b3f4ff'
              : proj.kind === 'shadow'
                ? '#9e75ff'
                : proj.kind === 'nature'
                  ? '#9df77c'
                  : '#99e6d8';
        spawnFx(world, proj.x, proj.y, 1, trailColor, 0.25, 'sparkle');
      }

      let removeProj = proj.life >= proj.maxLife || proj.x < 0 || proj.x > world.worldWidth;

      if (!removeProj) {
        if (proj.kind === 'nature') {
          let targetY = null;
          let bestDist = 230;
          for (let j = 0; j < world.hazards.length; j += 1) {
            const h = world.hazards[j];
            if (h.defeated || h.type === 'emberSpike') continue;
            const d = Math.hypot(h.curX - proj.x, h.curY - proj.y);
            if (d < bestDist && Math.sign(h.curX - proj.x) === Math.sign(proj.vx)) {
              bestDist = d;
              targetY = h.curY;
            }
          }
          if (targetY !== null) {
            proj.baseY += clamp(targetY - proj.baseY, -140 * dt, 140 * dt);
          }
        }

        for (let j = 0; j < world.hazards.length; j += 1) {
          const h = world.hazards[j];
          if (h.defeated || h.type === 'emberSpike') continue;
          if (proj.piercedIds && proj.piercedIds.indexOf(h.id) !== -1) continue;
          if (Math.hypot(proj.x - h.curX, proj.y - h.curY) <= proj.radius + h.radius + 6) {
            damageMonster(world, h, proj.damage || 1, proj.kind);
            if (proj.kind === 'fire') {
              addHitBurst(world, proj.x, proj.y, '', '#ff9d47', 66);
              for (let k = 0; k < world.hazards.length; k += 1) {
                const near = world.hazards[k];
                if (near === h || near.defeated || near.type === 'emberSpike') continue;
                if (Math.hypot(near.curX - proj.x, near.curY - proj.y) <= 68 + near.radius) {
                  damageMonster(world, near, 1, 'fire');
                }
              }
            }
            if (proj.kind === 'shadow') {
              proj.piercedIds = proj.piercedIds || [];
              proj.piercedIds.push(h.id);
            } else {
              removeProj = true;
              break;
            }
          }
        }
      }

      if (!removeProj && boss && !boss.defeated && !(boss.dyingTimer > 0)) {
        if (Math.hypot(proj.x - boss.x, proj.y - boss.y) <= proj.radius + boss.radius + 6) {
          damageBoss(world, proj.damage || 1, proj.kind);
          removeProj = true;
        }
      }

      if (!removeProj && world.ceramicBells) {
        for (let bIdx = 0; bIdx < world.ceramicBells.length; bIdx += 1) {
          const bell = world.ceramicBells[bIdx];
          if (Math.hypot(proj.x - bell.x, proj.y - bell.y) <= proj.radius + 22) {
            ringCeramicBell(world, bell);
            removeProj = true;
            break;
          }
        }
      }

      if (!removeProj && world.energyChannels) {
        for (let cIdx = 0; cIdx < world.energyChannels.length && !removeProj; cIdx += 1) {
          const ch = world.energyChannels[cIdx];
          for (let mIdx = 0; mIdx < ch.mirrors.length; mIdx += 1) {
            const m = ch.mirrors[mIdx];
            if (Math.hypot(proj.x - m.x, proj.y - m.y) <= proj.radius + 24) {
              flipMirror(world, ch, m);
              removeProj = true;
              break;
            }
          }
        }
      }

      if (removeProj) {
        world.projectiles.splice(i, 1);
      }
    }

    for (let i = world.lightningArcs.length - 1; i >= 0; i -= 1) {
      world.lightningArcs[i].life += dt;
      if (world.lightningArcs[i].life >= world.lightningArcs[i].maxLife) {
        world.lightningArcs.splice(i, 1);
      }
    }

    // Smooth activation/deactivation glow & solve shockwave on all Iris Apertures
    for (let i = 0; i < world.apertures.length; i += 1) {
      const ap = world.apertures[i];
      const targetGlow =
        world.activeApertureId === ap.id ? 1 : world.nearbyApertureId === ap.id ? 0.55 : 0;
      ap.activeGlow = (ap.activeGlow || 0) + (targetGlow - (ap.activeGlow || 0)) * (1 - Math.exp(-10 * dt));
      if (ap.solveBurstTimer > 0) {
        ap.solveBurstTimer = Math.max(0, ap.solveBurstTimer - dt);
      }
    }

    if (world.activeApertureId) {
      world.lastActiveApertureId = world.activeApertureId;
      world.tunerOverlayAlpha = Math.min(1, world.tunerOverlayAlpha + dt * 7.5);
    } else if (world.tunerOverlayAlpha > 0) {
      world.tunerOverlayAlpha = Math.max(0, world.tunerOverlayAlpha - dt * 7.5);
      if (world.tunerOverlayAlpha === 0) {
        world.lastActiveApertureId = null;
      }
    }

    // Update hidden platform reveal/hide fades smoothly
    for (let i = 0; i < world.platforms.length; i += 1) {
      const p = world.platforms[i];
      if (p.hiddenUntilIris || p.hiddenUntilPuzzle) {
        const targetAlpha = isPlatformRevealed(world, p) ? 1 : 0;
        p.revealedAlpha += (targetAlpha - p.revealedAlpha) * (1 - Math.exp(-5.5 * dt));
        if (Math.abs(targetAlpha - p.revealedAlpha) < 0.01) {
          p.revealedAlpha = targetAlpha;
        }
      }
    }

    updateCeramicPuzzles(world, dt);

    // Update gates
    for (let i = 0; i < world.gates.length; i += 1) {
      const g = world.gates[i];
      g.isOpen = isGateUnlocked(world, g);
      const target = g.isOpen ? 1 : 0;
      g.openProgress += (target - g.openProgress) * (1 - Math.exp(-7 * dt));
    }

    // Update secret veil fades
    for (let i = 0; i < world.secretZones.length; i += 1) {
      const sec = world.secretZones[i];
      const target = sec.discovered ? 0 : 1;
      sec.veilAlpha += (target - sec.veilAlpha) * (1 - Math.exp(-6 * dt));
    }

    // Update VFX particles
    for (let i = world.fxParticles.length - 1; i >= 0; i -= 1) {
      const fx = world.fxParticles[i];
      fx.life += dt;
      fx.x += fx.vx * dt;
      fx.y += fx.vy * dt;
      if (fx.kind === 'dust') {
        fx.vx *= Math.exp(-3.5 * dt);
        fx.radius += 5.5 * dt;
      }
      fx.vy += (fx.gravity !== undefined ? fx.gravity : 260) * dt;
      if (fx.life >= fx.maxLife) {
        world.fxParticles.splice(i, 1);
      }
    }
  }

  function ringCeramicBell(world, bell) {
    if (!bell || bell.cooldown > 0) return false;
    bell.cooldown = 0.42;
    bell.swingTimer = 0.75;
    bell.ringWave = 1.0;

    const Audio = CeramicAperture.Audio;
    const groupBells = (world.ceramicBells || []).filter((b) => b.groupId === bell.groupId);
    const hasOrder = groupBells.some((b) => (b.order || 0) > 0);

    if (hasOrder) {
      const nextExpected = groupBells
        .filter((b) => !b.rung)
        .sort((a, b) => (a.order || 0) - (b.order || 0))[0];
      if (!bell.rung && nextExpected && bell.id === nextExpected.id) {
        bell.rung = true;
        spawnFx(world, bell.x, bell.y, 12, '#ffe49e', 0.9, 'sparkle');
        if (Audio) {
          if (Audio.playCeramicBell) Audio.playCeramicBell(bell.order);
          else Audio.playNearChime();
        }
      } else if (!bell.rung) {
        // Out-of-order chime: gently reset sequence so player can retry immediately
        for (let i = 0; i < groupBells.length; i += 1) {
          groupBells[i].rung = false;
        }
        spawnFx(world, bell.x, bell.y, 10, '#ff8e72', 0.75, 'sparkle');
        if (Audio) Audio.playClick();
        return true;
      }
    } else if (!bell.rung) {
      bell.rung = true;
      spawnFx(world, bell.x, bell.y, 12, '#ffe49e', 0.9, 'sparkle');
      if (Audio) {
        if (Audio.playCeramicBell) Audio.playCeramicBell(bell.order);
        else Audio.playNearChime();
      }
    }

    const allRung = groupBells.length > 0 && groupBells.every((b) => b.rung);
    if (allRung) {
      for (let i = 0; i < groupBells.length; i += 1) {
        groupBells[i].solved = true;
      }
      unlockPuzzleTrigger(world, bell.groupId, bell.revealsIds, bell.unlocksGateIds);
      if (Audio) Audio.playSolveFanfare();
    }
    return true;
  }

  function flipMirror(world, ch, mirror) {
    if (!mirror || mirror.cooldown > 0) return false;
    mirror.cooldown = 0.3;
    mirror.flash = 0.45;
    mirror.state = (mirror.state + 1) % 2;
    spawnFx(world, mirror.x, mirror.y, 10, '#7ce8ff', 0.8, 'sparkle');
    if (CeramicAperture.Audio) {
      if (CeramicAperture.Audio.playMirrorFlip) CeramicAperture.Audio.playMirrorFlip();
      else CeramicAperture.Audio.playSwitch();
    }
    recomputeEnergyChannel(world, ch);
    return true;
  }

  function recomputeEnergyChannel(world, ch) {
    if (!ch || !ch.emitter || !ch.receptor) return;
    const pts = [{ x: ch.emitter.x, y: ch.emitter.y }];
    let cx = ch.emitter.x;
    let cy = ch.emitter.y;
    let dir = ch.emitter.dir || 'right';
    let hitReceptor = false;
    const visited = {};

    for (let step = 0; step < 8; step += 1) {
      const dx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
      const dy = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;

      let bestDist = 1400;
      let hitType = null;
      let hitObj = null;

      // Check mirrors along ray
      for (let i = 0; i < ch.mirrors.length; i += 1) {
        const m = ch.mirrors[i];
        const rx = m.x - cx;
        const ry = m.y - cy;
        if (dx !== 0 && Math.abs(ry) <= 18 && rx * dx > 8 && Math.abs(rx) < bestDist) {
          bestDist = Math.abs(rx);
          hitType = 'mirror';
          hitObj = m;
        } else if (dy !== 0 && Math.abs(rx) <= 18 && ry * dy > 8 && Math.abs(ry) < bestDist) {
          bestDist = Math.abs(ry);
          hitType = 'mirror';
          hitObj = m;
        }
      }

      // Check receptor along ray
      const rec = ch.receptor;
      const rrx = rec.x - cx;
      const rry = rec.y - cy;
      const recRad = rec.radius || 22;
      if (dx !== 0 && Math.abs(rry) <= recRad && rrx * dx > 8 && Math.abs(rrx) < bestDist) {
        bestDist = Math.abs(rrx);
        hitType = 'receptor';
        hitObj = rec;
      } else if (dy !== 0 && Math.abs(rrx) <= recRad && rry * dy > 8 && Math.abs(rry) < bestDist) {
        bestDist = Math.abs(rry);
        hitType = 'receptor';
        hitObj = rec;
      }

      if (hitType === 'mirror') {
        pts.push({ x: hitObj.x, y: hitObj.y });
        if (visited[hitObj.id]) break;
        visited[hitObj.id] = true;
        cx = hitObj.x;
        cy = hitObj.y;
        // state 0 = '/', state 1 = '\'
        if (hitObj.state === 0) {
          dir = dir === 'right' ? 'up' : dir === 'left' ? 'down' : dir === 'up' ? 'right' : 'left';
        } else {
          dir = dir === 'right' ? 'down' : dir === 'left' ? 'up' : dir === 'up' ? 'left' : 'right';
        }
      } else if (hitType === 'receptor') {
        pts.push({ x: hitObj.x, y: hitObj.y });
        hitReceptor = true;
        break;
      } else {
        // Terminate beam after a clean distance
        const endDist = Math.min(bestDist, 420);
        pts.push({ x: cx + dx * endDist, y: cy + dy * endDist });
        break;
      }
    }

    ch.beamPoints = pts;
    const wasPowered = ch.powered;
    ch.powered = hitReceptor;
    if (hitReceptor && !wasPowered) {
      spawnFx(world, ch.receptor.x, ch.receptor.y, 18, '#ffe49e', 1.1, 'sparkle');
      unlockPuzzleTrigger(world, ch.id, ch.revealsIds, ch.unlocksGateIds);
      if (CeramicAperture.Audio) CeramicAperture.Audio.playSolveFanfare();
    }
  }

  function interactNearby(world) {
    if (!world || world.levelComplete) return false;
    const p = world.player;
    if (world.energyChannels) {
      for (let i = 0; i < world.energyChannels.length; i += 1) {
        const ch = world.energyChannels[i];
        for (let m = 0; m < ch.mirrors.length; m += 1) {
          const mirror = ch.mirrors[m];
          if (Math.hypot(p.x - mirror.x, p.y - mirror.y) < 74) {
            return flipMirror(world, ch, mirror);
          }
        }
      }
    }
    if (world.ceramicBells) {
      for (let i = 0; i < world.ceramicBells.length; i += 1) {
        const bell = world.ceramicBells[i];
        if (Math.hypot(p.x - bell.x, p.y - bell.y) < 72) {
          return ringCeramicBell(world, bell);
        }
      }
    }
    return false;
  }

  function updateCeramicPuzzles(world, dt) {
    const p = world.player;
    const Audio = CeramicAperture.Audio;

    // 1. Golden Iris Rings
    if (world.irisRings && world.irisRings.length) {
      const groups = {};
      for (let i = 0; i < world.irisRings.length; i += 1) {
        const ring = world.irisRings[i];
        ring.pulse = (ring.pulse || 0) + dt * 3;
        if (!groups[ring.groupId]) groups[ring.groupId] = [];
        groups[ring.groupId].push(ring);

        if (!ring.solved && !ring.active && Math.hypot(p.x - ring.x, p.y - ring.y) <= p.radius + ring.radius) {
          ring.active = true;
          ring.timer = ring.timeLimit || 0;
          spawnFx(world, ring.x, ring.y, 10, '#ffe49e', 0.85, 'sparkle');
          if (Audio) Audio.playNearChime();
        }
      }
      const gKeys = Object.keys(groups);
      for (let k = 0; k < gKeys.length; k += 1) {
        const gId = gKeys[k];
        const list = groups[gId];
        if (list.every((r) => r.solved)) continue;

        if (list.every((r) => r.active)) {
          for (let i = 0; i < list.length; i += 1) {
            list[i].solved = true;
          }
          unlockPuzzleTrigger(world, gId, list[0].revealsIds, list[0].unlocksGateIds);
          if (Audio) Audio.playSolveFanfare();
        } else {
          // Timed ring decay if any active ring has timeLimit > 0
          for (let i = 0; i < list.length; i += 1) {
            const r = list[i];
            if (r.active && r.timeLimit > 0) {
              r.timer -= dt;
              if (r.timer <= 0) {
                for (let j = 0; j < list.length; j += 1) {
                  list[j].active = false;
                  list[j].timer = 0;
                }
                break;
              }
            }
          }
        }
      }
    }

    // 2. Ceramic Bells (cooldown + player touch)
    if (world.ceramicBells && world.ceramicBells.length) {
      for (let i = 0; i < world.ceramicBells.length; i += 1) {
        const bell = world.ceramicBells[i];
        if (bell.cooldown > 0) bell.cooldown = Math.max(0, bell.cooldown - dt);
        if (bell.swingTimer > 0) bell.swingTimer = Math.max(0, bell.swingTimer - dt);
        if (bell.ringWave > 0) bell.ringWave = Math.max(0, bell.ringWave - dt * 1.8);
        if (Math.hypot(p.x - bell.x, p.y - bell.y) <= p.radius + 22) {
          ringCeramicBell(world, bell);
        }
      }
    }

    // 3. Broken Relics (shards + pedestal restoration)
    if (world.relicShards && world.relicShards.length) {
      for (let i = 0; i < world.relicShards.length; i += 1) {
        const sh = world.relicShards[i];
        if (!sh.collected && Math.hypot(p.x - sh.x, p.y - sh.y) < p.radius + 20) {
          sh.collected = true;
          spawnFx(world, sh.x, sh.y, 12, '#ffe49e', 0.9, 'sparkle');
          if (Audio) Audio.playCollectSymbol();
        }
      }
    }
    if (world.relicPedestals && world.relicPedestals.length) {
      for (let i = 0; i < world.relicPedestals.length; i += 1) {
        const ped = world.relicPedestals[i];
        if (ped.restored) {
          ped.restoreAnim = Math.min(1, ped.restoreAnim + dt * 2.5);
          continue;
        }
        const myShards = (world.relicShards || []).filter((s) => s.pedestalId === ped.id);
        const allCollected = myShards.length > 0 && myShards.every((s) => s.collected);
        if (allCollected && Math.hypot(p.x - ped.x, p.y - ped.y) < 52) {
          ped.restored = true;
          for (let j = 0; j < myShards.length; j += 1) {
            myShards[j].delivered = true;
          }
          spawnFx(world, ped.x, ped.y - 16, 22, '#ffe49e', 1.2, 'sparkle');
          unlockPuzzleTrigger(world, ped.id, ped.revealsIds, ped.unlocksGateIds);
          if (Audio) Audio.playSolveFanfare();
        }
      }
    }

    // 4. Magical Mirrors & Energy Channels
    if (world.energyChannels && world.energyChannels.length) {
      for (let i = 0; i < world.energyChannels.length; i += 1) {
        const ch = world.energyChannels[i];
        for (let m = 0; m < ch.mirrors.length; m += 1) {
          const mirror = ch.mirrors[m];
          if (mirror.cooldown > 0) mirror.cooldown = Math.max(0, mirror.cooldown - dt);
          if (mirror.flash > 0) mirror.flash = Math.max(0, mirror.flash - dt);
        }
        if (!ch.beamPoints || ch.beamPoints.length === 0) {
          recomputeEnergyChannel(world, ch);
        }
      }
    }

    // 5. Pushable Ceramic Urns & Pressure Plates
    if (world.pushUrns && world.pushUrns.length) {
      for (let i = 0; i < world.pushUrns.length; i += 1) {
        const u = world.pushUrns[i];
        const halfW = u.w * 0.5;
        // Player nudges urn horizontally when overlapping on same elevation
        if (Math.abs(p.y - (u.y - u.h * 0.5)) < p.radius + u.h * 0.5 && Math.abs(p.x - u.x) < p.radius + halfW + 4) {
          const pushDir = p.x < u.x ? 1 : -1;
          u.vx = pushDir * 125;
        } else {
          u.vx *= Math.exp(-10 * dt);
          if (Math.abs(u.vx) < 4) u.vx = 0;
        }
        u.x += u.vx * dt;

        // Clamp urn onto its supporting platform so it never falls into an unrecoverable pit
        let minBound = u.minX !== undefined ? u.minX : 20;
        let maxBound = u.maxX !== undefined ? u.maxX : world.worldWidth - 20;
        if (u.platformId) {
          const host = world.platforms.find((pl) => pl.id === u.platformId);
          if (host) {
            minBound = host.x + halfW + 8;
            maxBound = host.x + host.w - halfW - 8;
          }
        }
        u.x = clamp(u.x, minBound, maxBound);
      }
    }

    if (world.pressurePlates && world.pressurePlates.length) {
      for (let i = 0; i < world.pressurePlates.length; i += 1) {
        const pl = world.pressurePlates[i];
        const wasPressed = pl.pressed;
        let isDown = false;
        // Pressed by an urn or by the player standing on it
        if (Math.abs(p.x - pl.x) < 28 && Math.abs(p.y + p.radius - pl.y) < 18) {
          isDown = true;
        }
        if (world.pushUrns) {
          for (let j = 0; j < world.pushUrns.length; j += 1) {
            const u = world.pushUrns[j];
            if (Math.abs(u.x - pl.x) < 24 && Math.abs(u.y - pl.y) < 18) {
              isDown = true;
              break;
            }
          }
        }
        pl.pressed = isDown;
        pl.pressAnim += ((isDown ? 1 : 0) - pl.pressAnim) * (1 - Math.exp(-12 * dt));
        if (isDown && !wasPressed) {
          spawnFx(world, pl.x, pl.y - 4, 12, '#7cc9bb', 0.9);
          unlockPuzzleTrigger(world, pl.id, pl.revealsIds, pl.unlocksGateIds);
          if (Audio) Audio.playSwitch();
        }
        if (pl.latch !== true && !isDown && world.solvedPuzzleTriggers[pl.id]) {
          delete world.solvedPuzzleTriggers[pl.id];
        }
      }
    }

    // 6. Updraft Vents
    if (world.updraftVents && world.updraftVents.length) {
      for (let i = 0; i < world.updraftVents.length; i += 1) {
        const v = world.updraftVents[i];
        v.active = v.alwaysOn !== false || !!(v.activatedBy && world.solvedPuzzleTriggers[v.activatedBy]);
      }
    }

    // 7. Crumbling Ceramic Platforms
    for (let i = 0; i < world.platforms.length; i += 1) {
      const plat = world.platforms[i];
      if (!plat.crumble) continue;
      if (plat.crumbleState === 'shaking') {
        plat.crumbleTimer -= dt;
        if (Math.random() < 0.35) {
          spawnFx(world, plat.x + Math.random() * plat.w, plat.y + plat.h, 1, '#e8b07a', 0.35, 'dust');
        }
        if (plat.crumbleTimer <= 0) {
          plat.crumbleState = 'gone';
          plat.crumbleTimer = 2.4;
          spawnFx(world, plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 14, '#d98c5f', 0.9, 'sparkle');
        }
      } else if (plat.crumbleState === 'gone') {
        plat.crumbleTimer -= dt;
        if (plat.crumbleTimer <= 0) {
          plat.crumbleState = 'idle';
          plat.crumbleTimer = 0;
          spawnFx(world, plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 10, '#ffe49e', 0.7, 'sparkle');
        }
      } else if (p.grounded && p.standingSolid && p.standingSolid.id === plat.id) {
        plat.crumbleState = 'shaking';
        plat.crumbleTimer = 0.65;
      }
    }

    // 8. Ceramic Bounce Pads & Rhythmic Heat Geysers
    if (world.bouncePads && world.bouncePads.length) {
      for (let i = 0; i < world.bouncePads.length; i += 1) {
        const bp = world.bouncePads[i];
        if (bp.bounceAnim > 0) bp.bounceAnim = Math.max(0, bp.bounceAnim - dt * 3.5);
        if (Math.abs(p.x - bp.x) <= bp.w * 0.5 + p.radius * 0.5 && Math.abs((p.y + p.radius) - bp.y) <= 18 && p.vy >= -40) {
          p.vy = -(bp.power || 790);
          p.grounded = false;
          p.squashX = 0.72;
          p.squashY = 1.32;
          p.jumpFlashTimer = 0.24;
          bp.bounceAnim = 1;
          spawnFx(world, bp.x, bp.y - 6, 12, '#9af0b0', 0.95, 'sparkle');
          if (Audio) Audio.playJump();
        }
      }
    }

    if (world.heatGeysers && world.heatGeysers.length) {
      for (let i = 0; i < world.heatGeysers.length; i += 1) {
        const g = world.heatGeysers[i];
        const cycle = (world.time + g.phase) % g.period;
        if (cycle < g.period - 1.7) {
          g.state = 'idle';
          g.activeFrac = 0;
        } else if (cycle < g.period - 0.9) {
          g.state = 'warn';
          g.activeFrac = (cycle - (g.period - 1.7)) / 0.8;
        } else {
          g.state = 'erupt';
          g.activeFrac = 1;
          if (Math.abs(p.x - g.x) <= g.w * 0.42 + p.radius * 0.6 && p.y <= g.y && p.y >= g.y - g.h) {
            hurtPlayer(world, 20, g.x);
          }
        }
      }
    }
  }

  function updateInteractions(state, world) {
    const p = world.player;
    const Audio = CeramicAperture.Audio;

    // Switches
    for (let i = 0; i < world.switches.length; i += 1) {
      const sw = world.switches[i];
      if (!sw.pressed && Math.abs(p.x - sw.x) < 28 && Math.abs(p.y + p.radius - sw.y) < 22) {
        sw.pressed = true;
        spawnFx(world, sw.x, sw.y - 4, 14, '#7cc9bb', 0.9);
        for (let gIdx = 0; gIdx < world.gates.length; gIdx += 1) {
          const gate = world.gates[gIdx];
          if (gate.openedBySwitch === sw.id || sw.targetGateId === gate.id) {
            spawnFx(world, gate.x + gate.w * 0.5, gate.y + gate.h * 0.5, 16, '#7cc9bb', 1.0);
          }
        }
        if (Audio) Audio.playSwitch();
      }
    }

    // Checkpoints
    for (let i = 0; i < world.checkpoints.length; i += 1) {
      const cp = world.checkpoints[i];
      if (Math.hypot(p.x - cp.x, p.y - cp.y) < 42) {
        if (!cp.activated) {
          cp.activated = true;
          p.checkpointX = cp.x;
          p.checkpointY = cp.y;
          spawnFx(world, cp.x, cp.y - 16, 16, '#ffd584', 1.0);
          if (Audio) Audio.playCheckpoint();
        }
      }
    }

    // Collectible Ancient Symbols (+4 bonus coins)
    for (let i = 0; i < world.symbols.length; i += 1) {
      const sym = world.symbols[i];
      if (!sym.collected && Math.hypot(p.x - sym.x, p.y - sym.y) < 34) {
        sym.collected = true;
        world.collectedCount += 1;
        CeramicAperture.GameState.addCoins(state, 4);
        spawnFx(world, sym.x, sym.y, 16, '#ffe49e', 1.05);
        if (Audio) Audio.playCollectSymbol();
      }
    }

    // Collectible Kiln Coins & Mini-Boss coin caches
    if (world.pendingBonusCoins > 0) {
      CeramicAperture.GameState.addCoins(state, world.pendingBonusCoins);
      world.pendingBonusCoins = 0;
    }
    for (let i = 0; i < world.coins.length; i += 1) {
      const c = world.coins[i];
      if (!c.collected && Math.hypot(p.x - c.x, p.y - c.y) < 30) {
        c.collected = true;
        world.coinsCollectedInRun += 1;
        CeramicAperture.GameState.addCoins(state, 1);
        spawnFx(world, c.x, c.y, 8, '#ffd584', 0.75, 'sparkle');
        if (Audio) Audio.playCollectSymbol();
      }
    }

    // Secret Areas
    for (let i = 0; i < world.secretZones.length; i += 1) {
      const sec = world.secretZones[i];
      if (
        !sec.discovered &&
        p.x >= sec.x &&
        p.x <= sec.x + sec.w &&
        p.y >= sec.y &&
        p.y <= sec.y + sec.h
      ) {
        sec.discovered = true;
        spawnFx(world, p.x, p.y, 14, '#7cc9bb', 0.85);
      }
    }

    // Auto-open & walk-away auto-close Iris Aperture detection (no E key needed)
    const ENTER_RADIUS = 94;
    const EXIT_RADIUS = 122;
    let closestId = null;
    let closestDist = ENTER_RADIUS;

    for (let i = 0; i < world.apertures.length; i += 1) {
      const ap = world.apertures[i];
      if (ap.solved) continue;
      const d = Math.hypot(p.x - ap.x, p.y - ap.y);
      if (d < closestDist) {
        closestDist = d;
        closestId = ap.id;
      }
    }
    world.nearbyApertureId = closestId;

    if (world.dismissedApertureId) {
      const dismissedAp = world.apertures.find((a) => a.id === world.dismissedApertureId);
      if (!dismissedAp || dismissedAp.solved || Math.hypot(p.x - dismissedAp.x, p.y - dismissedAp.y) > EXIT_RADIUS) {
        world.dismissedApertureId = null;
      }
    }

    if (world.activeApertureId) {
      const activeAp = world.apertures.find((a) => a.id === world.activeApertureId);
      if (!activeAp) {
        closeApertureTuner(world);
      } else {
        const distFromActive = Math.hypot(p.x - activeAp.x, p.y - activeAp.y);
        if (distFromActive > EXIT_RADIUS) {
          closeApertureTuner(world);
        }
      }
    } else if (closestId && closestId !== world.dismissedApertureId) {
      openApertureTuner(world, closestId);
    }

    // Boss Sanctuary Mission & Special Equipment unlock (no Iris puzzle needed)
    const eq = world.equipment;
    if (eq && !eq.unlocked) {
      if (eq.missionMode === 'crystals') {
        let allCollected = true;
        for (let i = 0; i < eq.crystals.length; i += 1) {
          const cr = eq.crystals[i];
          if (!cr.collected && Math.hypot(p.x - cr.x, p.y - cr.y) < 32) {
            cr.collected = true;
            spawnFx(world, cr.x, cr.y, 14, '#7ce8ff', 0.95, 'sparkle');
            if (Audio) Audio.playCollectSymbol();
          }
          if (!cr.collected) allCollected = false;
        }
        if (allCollected && eq.crystals.length > 0) {
          unlockSanctuaryEquipment(world);
        }
      } else if (eq.missionMode === 'minions') {
        let defeatedCount = 0;
        for (let i = 0; i < eq.minionIds.length; i += 1) {
          const m = world.hazards.find((h) => h.id === eq.minionIds[i]);
          if (m && m.defeated) defeatedCount += 1;
        }
        if (defeatedCount >= eq.minionIds.length && eq.minionIds.length > 0) {
          unlockSanctuaryEquipment(world);
        }
      } else if (eq.missionMode === 'beacon' && eq.beacon) {
        if (!eq.beacon.activated && Math.hypot(p.x - eq.beacon.x, p.y - eq.beacon.y) < 36) {
          eq.beacon.activated = true;
          unlockSanctuaryEquipment(world);
        }
      }
    }

    // Hazard & Monster collisions (deals HP damage + knockback; chasm fall respawns directly)
    for (let i = 0; i < world.hazards.length; i += 1) {
      const h = world.hazards[i];
      if (h.defeated || h.frozenTimer > 0) continue;
      if (h.type === 'emberSpike') {
        const hitX = clamp(p.x, h.x + 4, h.x + h.w - 4);
        const hitY = clamp(p.y, h.y + 3, h.y + h.h);
        if (Math.hypot(p.x - hitX, p.y - hitY) < p.radius - 2) {
          hurtPlayer(world, 20, h.x + h.w * 0.5);
          return;
        }
      } else {
        if (Math.hypot(p.x - h.curX, p.y - h.curY) < p.radius + h.radius - 6) {
          hurtPlayer(world, 20, h.curX);
          return;
        }
      }
    }

    // Boss & Enemy Projectile collisions
    if (world.boss && !world.boss.defeated && !(world.boss.dyingTimer > 0)) {
      if (Math.hypot(p.x - world.boss.x, p.y - world.boss.y) < p.radius + world.boss.radius - 5) {
        hurtPlayer(world, 25, world.boss.x);
        return;
      }
    }
    for (let i = world.bossShots.length - 1; i >= 0; i -= 1) {
      const bs = world.bossShots[i];
      if (Math.hypot(p.x - bs.x, p.y - bs.y) < p.radius + bs.radius - 2) {
        world.bossShots.splice(i, 1);
        hurtPlayer(world, bs.fromMonster ? 15 : 20, bs.x);
        return;
      }
    }

    // Bottom chasm fall
    if (p.y - p.radius > world.worldHeight + 36) {
      respawnAtCheckpoint(world);
      return;
    }

    // Exit Portal check (opens after Level Boss is defeated)
    if (!world.levelComplete && world.exit.open && Math.hypot(p.x - world.exit.x, p.y - world.exit.y) < 42) {
      world.levelComplete = true;
      world.completeTimer = 0;
      p.vx = 0;
      spawnFx(world, world.exit.x, world.exit.y, 28, '#ffe49e', 1.35);
      CeramicAperture.GameState.completeCurrentLevel(state, world.collectedCount);
      if (Audio && Audio.playLevelComplete) Audio.playLevelComplete();
      else if (Audio) Audio.playSolveFanfare();
    }
  }

  function updateCamera(world, viewportWidth, viewportHeight, dt) {
    const scale = getWorldScale(world, viewportHeight);
    const visibleWorldW = viewportWidth / scale;
    world.camera.viewW = visibleWorldW;
    const maxCamX = Math.max(0, world.worldWidth - visibleWorldW);

    const desiredLook = world.player.facing * 68 + world.player.vx * 0.14;
    world.camera.lookAhead += (desiredLook - world.camera.lookAhead) * (1 - Math.exp(-3.8 * dt));

    const targetCamX = clamp(
      world.player.x + world.camera.lookAhead - visibleWorldW * 0.44,
      0,
      maxCamX
    );

    const targetCamY = clamp((world.player.y - world.worldHeight * 0.62) * 0.16, -26, 16);

    const dampX = 1 - Math.exp(-6.2 * dt);
    const dampY = 1 - Math.exp(-4.5 * dt);
    world.camera.x += (targetCamX - world.camera.x) * dampX;
    world.camera.y += (targetCamY - world.camera.y) * dampY;

    if ((world.camera.shake || 0) > 0.05) {
      const mag = world.camera.shake;
      world.camera.shakeX = (Math.random() - 0.5) * 2 * mag;
      world.camera.shakeY = (Math.random() - 0.5) * 2 * mag;
      world.camera.shake = Math.max(0, mag - dt * 28);
    } else {
      world.camera.shake = 0;
      world.camera.shakeX = 0;
      world.camera.shakeY = 0;
    }
  }

  function openApertureTuner(world, apertureId) {
    if (!world || world.levelComplete) return false;
    const ap = world.apertures.find((a) => a.id === apertureId && !a.solved);
    if (!ap) return false;
    world.activeApertureId = ap.id;
    world.dismissedApertureId = null;
    world.tunerAutoCloseTimer = 0;
    return true;
  }

  function closeApertureTuner(world, manualDismiss) {
    if (!world) return;
    if (manualDismiss && world.activeApertureId) {
      world.dismissedApertureId = world.activeApertureId;
    }
    world.activeApertureId = null;
    world.tunerAutoCloseTimer = 0;
  }

  function queueJump(world) {
    if (!world || world.levelComplete) return;
    world.player.jumpBufferTimer = 0.15;
  }

  function releaseJump(world) {
    if (!world) return;
    if (world.player.vy < -220) {
      world.player.vy *= 0.54;
    }
  }

  function triggerSpecialPower(state) {
    const world = state.platformer;
    if (!world || world.levelComplete) return false;

    const skinId = state.progression.selectedSkin;
    if (!CeramicAperture.GameState.isSkinUnlocked(state, skinId)) return false;

    const skin = CeramicAperture.Levels.getSkinById(skinId);
    if (!skin) return false;

    const p = world.player;
    // Continuous attack: no cooldown lockouts, prevent instant frame-2 double fire
    p.powerCooldown = 0;
    p.powerMaxCooldown = 0;
    p.holdFireTimer = 0.18;
    p.attackAnimTimer = 0.28;
    p.attackSkinId = skin.id;
    p.attackCombo = ((p.attackCombo || 0) + 1) % 3;
    p.comboResetTimer = 0.65;
    const isFinisher = p.attackCombo === 0;
    if (!p.onGround) {
      p.vx -= p.facing * (isFinisher ? 38 : 28);
    }

    if (CeramicAperture.Audio) {
      CeramicAperture.Audio.playPowerAttack(skin.id);
    }

    const baseDamage = (skin.damage || 1) + (isFinisher ? 1 : 0);
    if (isFinisher) {
      addHitBurst(world, p.x + p.facing * (p.radius + 8), p.y, '', '#ffe49e', 28);
    }

    if (skin.id === 'thunder') {
      const x0 = p.x + p.facing * (p.radius + 4);
      const x1 = x0 + p.facing * 310;
      const minX = Math.min(x0, x1);
      const maxX = Math.max(x0, x1);
      let struckAny = false;

      for (let i = 0; i < world.hazards.length; i += 1) {
        const h = world.hazards[i];
        if (h.defeated || h.type === 'emberSpike') continue;
        if (h.curX >= minX - h.radius && h.curX <= maxX + h.radius && Math.abs(h.curY - p.y) < 92) {
          damageMonster(world, h, baseDamage * (p.hasRelic ? 2 : 1), 'thunder');
          struckAny = true;
          world.lightningArcs.push({
            x0,
            y0: p.y,
            x1: h.curX,
            y1: h.curY,
            life: 0,
            maxLife: 0.24,
          });
        }
      }

      if (world.boss && !world.boss.defeated && !(world.boss.dyingTimer > 0)) {
        const b = world.boss;
        if (b.x >= minX - b.radius && b.x <= maxX + b.radius && Math.abs(b.y - p.y) < 110) {
          damageBoss(world, baseDamage, 'thunder');
          struckAny = true;
          world.lightningArcs.push({
            x0,
            y0: p.y,
            x1: b.x,
            y1: b.y,
            life: 0,
            maxLife: 0.24,
          });
        }
      }

      if (world.ceramicBells) {
        for (let i = 0; i < world.ceramicBells.length; i += 1) {
          const bell = world.ceramicBells[i];
          if (bell.x >= minX - 24 && bell.x <= maxX + 24 && Math.abs(bell.y - p.y) < 105) {
            ringCeramicBell(world, bell);
            struckAny = true;
            world.lightningArcs.push({ x0, y0: p.y, x1: bell.x, y1: bell.y, life: 0, maxLife: 0.22 });
          }
        }
      }

      if (world.energyChannels) {
        for (let i = 0; i < world.energyChannels.length; i += 1) {
          const ch = world.energyChannels[i];
          for (let m = 0; m < ch.mirrors.length; m += 1) {
            const mirror = ch.mirrors[m];
            if (mirror.x >= minX - 24 && mirror.x <= maxX + 24 && Math.abs(mirror.y - p.y) < 105) {
              flipMirror(world, ch, mirror);
              struckAny = true;
              world.lightningArcs.push({ x0, y0: p.y, x1: mirror.x, y1: mirror.y, life: 0, maxLife: 0.22 });
            }
          }
        }
      }

      if (!struckAny) {
        world.lightningArcs.push({
          x0,
          y0: p.y,
          x1,
          y1: p.y,
          life: 0,
          maxLife: 0.24,
        });
      }
      spawnFx(world, x0, p.y, 8, '#7ce8ff', 0.85, 'sparkle');
      return true;
    }

    const speeds = { ceramic: 480, fire: 540, ice: 500, shadow: 485, nature: 465 };
    const spd = (speeds[skin.id] || 480) + (isFinisher ? 45 : 0);
    world.projectiles.push({
      kind: skin.id,
      damage: baseDamage,
      empowered: p.hasRelic || isFinisher,
      comboFinisher: isFinisher,
      x: p.x + p.facing * (p.radius + 6),
      y: p.y,
      baseY: p.y,
      vx: p.facing * spd,
      radius: (p.hasRelic ? 16 : 13) + (isFinisher ? 3 : 0),
      angle: 0,
      life: 0,
      maxLife: 1.05,
    });
    spawnFx(world, p.x + p.facing * (p.radius + 4), p.y, 6, skin.colors.accent, 0.65, 'sparkle');
    return true;
  }

  function updatePlatformer(state, dt) {
    const world = state.platformer;
    if (!world) return;

    world.time += dt;
    updateWorldEntities(world, dt);

    // Update hit bursts (impact shockwave rings + floating damage numbers)
    if (world.hitBursts) {
      for (let i = world.hitBursts.length - 1; i >= 0; i -= 1) {
        const hb = world.hitBursts[i];
        hb.life += dt;
        hb.y -= 28 * dt;
        if (hb.life >= hb.maxLife) {
          world.hitBursts.splice(i, 1);
        }
      }
    }

    // Update active Iris Aperture tuner non-blockingly so player can walk away to auto-close
    if (world.activeApertureId) {
      const ap = world.apertures.find((a) => a.id === world.activeApertureId);
      if (ap) {
        const wasSolved = ap.solved;
        const isDragging = state.ui.activeDragId === 'irisDial' || state.ui.activeDragId === 'focusSlider';
        CeramicAperture.Puzzle.updateAperture(
          ap,
          dt,
          (solvedAp) => {
            solvedAp.solveBurstTimer = 1.15;
            spawnFx(world, solvedAp.x, solvedAp.y - 12, 26, '#ffe49e', 1.3);
            // Sparkle burst on any newly revealed hidden platforms & Iris-unlocked gates
            for (let i = 0; i < world.platforms.length; i += 1) {
              const plat = world.platforms[i];
              if (
                plat.hiddenUntilIris === solvedAp.id ||
                (solvedAp.revealsIds && solvedAp.revealsIds.indexOf(plat.id) !== -1)
              ) {
                spawnFx(world, plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 20, '#7cc9bb', 1.15);
              }
            }
            for (let i = 0; i < world.gates.length; i += 1) {
              const gate = world.gates[i];
              if (
                gate.openedByIris === solvedAp.id ||
                (solvedAp.unlocksGateIds && solvedAp.unlocksGateIds.indexOf(gate.id) !== -1)
              ) {
                spawnFx(world, gate.x + gate.w * 0.5, gate.y + gate.h * 0.5, 16, '#ffe49e', 1.0);
              }
            }
          },
          isDragging
        );
        if (ap.solved) {
          if (!wasSolved) {
            world.tunerAutoCloseTimer = 0.72;
          } else {
            world.tunerAutoCloseTimer -= dt;
            if (world.tunerAutoCloseTimer <= 0) {
              closeApertureTuner(world);
            }
          }
        }
      } else {
        closeApertureTuner(world);
      }
    }

    if (!world.activeApertureId && (state.ui.activeDragId === 'irisDial' || state.ui.activeDragId === 'focusSlider')) {
      state.ui.activeDragId = null;
    }

    // Update all solved apertures' timers gently
    for (let i = 0; i < world.apertures.length; i += 1) {
      if (world.apertures[i].solved && world.apertures[i].id !== world.activeApertureId) {
        world.apertures[i].solveTimer += dt;
      }
    }

    if (world.levelComplete) {
      world.completeTimer += dt;
      updateCamera(world, state.viewport.width, state.viewport.height, dt);
      return;
    }

    const p = world.player;
    const ctrl = state.controls;
    const Audio = CeramicAperture.Audio;

    if (p.powerCooldown > 0) {
      p.powerCooldown = Math.max(0, p.powerCooldown - dt);
    }
    if (p.hurtInvuln > 0) {
      p.hurtInvuln = Math.max(0, p.hurtInvuln - dt);
    }
    if (p.damageFlash > 0) {
      p.damageFlash = Math.max(0, p.damageFlash - dt);
    }
    if (world.damageVignette > 0) {
      world.damageVignette = Math.max(0, world.damageVignette - dt * 1.4);
    }
    if (p.displayHp !== undefined) {
      p.displayHp += (p.hp - p.displayHp) * Math.min(1, dt * 8);
    }
    if (p.attackAnimTimer > 0) {
      p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
    }
    if (p.comboResetTimer > 0) {
      p.comboResetTimer = Math.max(0, p.comboResetTimer - dt);
      if (p.comboResetTimer <= 0) {
        p.attackCombo = 0;
      }
    }
    if (ctrl.attack) {
      p.holdFireTimer -= dt;
      if (p.holdFireTimer <= 0) {
        triggerSpecialPower(state);
        p.holdFireTimer = 0.16;
      }
    } else {
      p.holdFireTimer = 0;
    }

    // Carry player with moving platform if standing on one
    let platformDx = 0;
    if (p.grounded && p.standingSolid && p.standingSolid.dx !== undefined) {
      platformDx = p.standingSolid.dx;
      p.x += p.standingSolid.dx;
      p.y += p.standingSolid.dy;
    }

    const onIce = !!(p.grounded && p.standingSolid && p.standingSolid.icy);
    const dir = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
    if (dir !== 0) {
      p.facing = dir;
      const isReversing = p.vx * dir < 0;
      const baseAccel = p.grounded ? MOVE_ACCEL * (onIce ? 0.62 : 1) : AIR_ACCEL;
      const accel = isReversing ? baseAccel * (p.grounded ? 2.05 : 1.75) : baseAccel;
      p.vx = clamp(p.vx + dir * accel * dt, -MAX_SPEED, MAX_SPEED);
    } else if (p.grounded) {
      const fric = GROUND_FRICTION * (onIce ? 0.28 : 1);
      if (Math.abs(p.vx) <= fric * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * fric * dt;
      }
    } else {
      // Gentle air drag
      p.vx *= Math.exp(-1.75 * dt);
    }

    p.coyoteTimer = p.grounded ? 0.13 : Math.max(0, p.coyoteTimer - dt);
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VEL;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squashX = 0.78;
      p.squashY = 1.26;
      p.jumpFlashTimer = 0.22;
      spawnFx(world, p.x, p.y + p.radius - 2, 6, 'rgba(255, 228, 164, 0.85)', 0.55, 'dust');
      spawnFx(world, p.x, p.y + p.radius - 4, 5, '#ffe49e', 0.6, 'sparkle');
      if (Audio) Audio.playJump();
    }

    if (p.grounded) {
      // Gentle ground-stick without pushing deeply into flat platform seams
      p.vy = Math.min(20, p.vy + GRAVITY * dt);
    } else {
      const gravScale = Math.abs(p.vy) < 95 ? 0.82 : p.vy > 65 ? 1.12 : 1.0;
      p.vy = Math.min(980, p.vy + GRAVITY * gravScale * dt);
    }

    // Active Updraft Vents lift player smoothly upward
    if (world.updraftVents && world.updraftVents.length) {
      for (let i = 0; i < world.updraftVents.length; i += 1) {
        const v = world.updraftVents[i];
        if (!v.active) continue;
        const hw = (v.w || 64) * 0.5;
        const h = v.h || 210;
        if (Math.abs(p.x - v.x) <= hw && p.y <= v.y + 8 && p.y >= v.y - h) {
          p.grounded = false;
          p.vy = Math.max(-410, p.vy - 1850 * dt);
        }
      }
    }

    const prevVy = p.vy;
    const prevX = p.x;
    const wasAirborne = !p.grounded && p.coyoteTimer <= 0.04;
    const totalDx = p.vx * dt;
    const totalDy = p.vy * dt;
    const subSteps = Math.max(1, Math.min(8, Math.ceil(Math.max(Math.abs(totalDx), Math.abs(totalDy)) / 10)));
    const stepDx = totalDx / subSteps;
    const stepDy = totalDy / subSteps;
    const solids = getActiveSolids(world);
    let landedThisFrame = false;

    for (let s = 0; s < subSteps; s += 1) {
      p.x += stepDx;
      p.y += stepDy;
      p.grounded = false;
      p.standingSolid = null;
      if (resolvePlayerCollisions(world, solids, prevVy, wasAirborne && !landedThisFrame)) {
        landedThisFrame = true;
      }
    }

    if (landedThisFrame) {
      const impact = clamp((prevVy - 180) / 560, 0.25, 1);
      p.squashX = 1 + 0.28 * impact;
      p.squashY = 1 - 0.24 * impact;
      p.landTimer = 0.26;
      p.landImpact = impact;
      spawnFx(world, p.x, p.y + p.radius - 2, Math.round(5 + impact * 6), 'rgba(182, 214, 212, 0.9)', 0.58, 'dust');
      if (impact > 0.6) {
        spawnFx(world, p.x, p.y + p.radius - 2, 4, '#ffe49e', 0.5, 'sparkle');
      }
      if (Audio && Audio.playLand) {
        Audio.playLand(impact);
      }
    }

    // Smooth rolling angular velocity & continuous animation state blending (zero physics impact)
    const targetRollVel = p.grounded
      ? (p.x - prevX - platformDx) / (p.radius * Math.max(dt, 0.001))
      : (p.vx * 0.78) / p.radius;
    const rollDamp = 1 - Math.exp(-16 * dt);
    p.rollVel = (p.rollVel || 0) + (targetRollVel - (p.rollVel || 0)) * rollDamp;
    p.rollAngle += p.rollVel * dt;

    if (p.grounded && Math.abs(p.vx) > 8) {
      p.stridePhase = (p.stridePhase || 0) + Math.abs(p.vx) * dt * 0.055;
    }

    // Purely visual rolling dust trail & smooth animation interpolation
    if (p.grounded && Math.abs(p.vx) > 165) {
      p.rollTrailTimer -= dt;
      if (p.rollTrailTimer <= 0) {
        p.rollTrailTimer = 0.08;
        spawnFx(world, p.x - p.facing * 10, p.y + p.radius - 2, 1, 'rgba(174, 212, 208, 0.7)', 0.3, 'dust');
      }
    } else {
      p.rollTrailTimer = 0;
    }

    const animDamp = 1 - Math.exp(-16 * dt);
    const targetRun = p.grounded ? clamp(Math.abs(p.vx) / MAX_SPEED, 0, 1) : 0;
    const targetJump = !p.grounded && p.vy < -30 ? clamp(-p.vy / 520, 0.25, 1) : 0;
    const targetFall = !p.grounded && p.vy > 40 ? clamp(p.vy / 640, 0.25, 1) : 0;

    p.runBlend = (p.runBlend || 0) + (targetRun - (p.runBlend || 0)) * animDamp;
    p.jumpBlend = (p.jumpBlend || 0) + (targetJump - (p.jumpBlend || 0)) * animDamp;
    p.fallBlend = (p.fallBlend || 0) + (targetFall - (p.fallBlend || 0)) * animDamp;
    if (p.landTimer > 0) {
      p.landTimer = Math.max(0, p.landTimer - dt);
    }
    if (p.jumpFlashTimer > 0) {
      p.jumpFlashTimer = Math.max(0, p.jumpFlashTimer - dt);
    }

    // Smooth fading motion trail during fast runs or aerial arcs
    if (p.motionTrail) {
      for (let i = p.motionTrail.length - 1; i >= 0; i -= 1) {
        p.motionTrail[i].life += dt;
        if (p.motionTrail[i].life >= 0.16) {
          p.motionTrail.splice(i, 1);
        }
      }
      if (Math.abs(p.vx) > 190 || (!p.grounded && Math.abs(p.vy) > 220)) {
        p.motionTrailTimer -= dt;
        if (p.motionTrailTimer <= 0) {
          p.motionTrailTimer = 0.028;
          p.motionTrail.push({ x: p.x, y: p.y, life: 0 });
          if (p.motionTrail.length > 6) p.motionTrail.shift();
        }
      } else {
        p.motionTrailTimer = 0;
      }
    }

    p.squashX += (1 - p.squashX) * animDamp;
    p.squashY += (1 - p.squashY) * animDamp;
    p.lookX += (p.facing - p.lookX) * animDamp;
    p.lookY += (clamp(p.vy / 580, -0.85, 0.85) - p.lookY) * animDamp;
    const targetLean = p.grounded
      ? clamp(p.vx / MAX_SPEED, -1, 1) * 0.1
      : clamp(p.vx / MAX_SPEED, -1, 1) * 0.06 - p.jumpBlend * p.facing * 0.04;
    p.visualLean += (targetLean - p.visualLean) * animDamp;
    if (p.respawnFlash > 0) {
      p.respawnFlash = Math.max(0, p.respawnFlash - dt);
    }

    updateInteractions(state, world);
    updateCamera(world, state.viewport.width, state.viewport.height, dt);
  }

  CeramicAperture.Platformer = {
    getWorldScale,
    createWorld,
    openApertureTuner,
    closeApertureTuner,
    interactNearby,
    queueJump,
    releaseJump,
    triggerSpecialPower,
    updatePlatformer,
  };
})();
