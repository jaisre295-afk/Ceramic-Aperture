/**
 * Side-scrolling 2D platformer engine for Ceramic Aperture.
 * Handles rolling ceramic orb physics, jumping, moving platforms, hazards,
 * switches, checkpoints, secret zones, collectibles, and Iris Aperture links.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  const GRAVITY = 1550;
  const MOVE_ACCEL = 2250;
  const AIR_ACCEL = 1550;
  const GROUND_FRICTION = 1950;
  const MAX_SPEED = 320;
  const JUMP_VEL = -630;
  const PLAYER_RADIUS = 18;

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function createWorld(levelDef) {
    const Puzzle = CeramicAperture.Puzzle;

    const platforms = levelDef.platforms.map((p) => ({
      ...p,
      revealedAlpha: p.hiddenUntilIris ? 0 : 1,
    }));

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
      defeated: false,
    }));

    const gates = (levelDef.gates || []).map((g) => ({
      ...g,
      openProgress: 0,
      isOpen: false,
    }));

    const switches = (levelDef.switches || []).map((s) => ({
      ...s,
      pressed: false,
    }));

    const apertures = (levelDef.apertures || []).map((ap) => Puzzle.createApertureState(ap));

    const checkpoints = (levelDef.checkpoints || []).map((cp) => ({
      ...cp,
      activated: false,
    }));

    const symbols = (levelDef.symbols || []).map((sym) => ({
      ...sym,
      collected: false,
    }));

    const secretZones = (levelDef.secretZones || []).map((sec) => ({
      ...sec,
      discovered: false,
      veilAlpha: 1,
    }));

    const coins = CeramicAperture.Levels.getCoinsForLevel(levelDef).map((c) => ({
      ...c,
      collected: false,
    }));

    return {
      levelId: levelDef.id,
      levelDef,
      worldWidth: levelDef.worldWidth,
      worldHeight: levelDef.worldHeight,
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
        rollTrailTimer: 0,
        powerCooldown: 0,
        powerMaxCooldown: 0,
        attackAnimTimer: 0,
        attackSkinId: null,
        checkpointX: levelDef.spawn.x,
        checkpointY: levelDef.spawn.y,
        respawnFlash: 0,
      },
      camera: {
        x: 0,
        y: 0,
        lookAhead: 68,
      },
      platforms,
      movingPlatforms,
      hazards,
      gates,
      switches,
      apertures,
      checkpoints,
      symbols,
      coins,
      secretZones,
      projectiles: [],
      lightningArcs: [],
      exit: { ...levelDef.exit },
      nearbyApertureId: null,
      activeApertureId: null,
      tunerAutoCloseTimer: 0,
      collectedCount: 0,
      coinsCollectedInRun: 0,
      totalSymbols: symbols.length,
      deaths: 0,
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

  function getActiveSolids(world) {
    const solids = [];
    for (let i = 0; i < world.platforms.length; i += 1) {
      const p = world.platforms[i];
      if (!p.hiddenUntilIris || isApertureSolved(world, p.hiddenUntilIris)) {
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
    p.respawnFlash = 0.55;
    world.projectiles.length = 0;
    world.lightningArcs.length = 0;
    world.deaths += 1;

    spawnFx(world, p.x, p.y, 14, '#7cc9bb', 0.9);
    if (Audio) Audio.playHazardRespawn();
  }

  function resolvePlayerCollisions(world, solids, prevVy, wasAirborne) {
    const p = world.player;
    const r = p.radius;
    let landedThisFrame = false;

    for (let pass = 0; pass < 2; pass += 1) {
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
          } else if (Math.abs(nx) > 0.65 && p.vx * nx < 0) {
            p.vx = 0;
          }
        } else {
          // Center inside AABB fallback: push upward cleanly
          p.y = box.y - r;
          p.vy = 0;
          p.grounded = true;
          p.standingSolid = box;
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

    if (landedThisFrame) {
      const impact = clamp((prevVy - 180) / 560, 0.25, 1);
      p.squashX = 1 + 0.24 * impact;
      p.squashY = 1 - 0.22 * impact;
      spawnFx(world, p.x, p.y + r - 2, Math.round(5 + impact * 5), 'rgba(182, 214, 212, 0.9)', 0.55, 'dust');
    }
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

    // Update hazards (moving enemies freeze cleanly when hit by Ice power)
    for (let i = 0; i < world.hazards.length; i += 1) {
      const h = world.hazards[i];
      if (h.defeated) continue;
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
      }
    }

    // Update elemental projectiles & lightning arcs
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
                : '#9df77c';
        spawnFx(world, proj.x, proj.y, 1, trailColor, 0.25, 'sparkle');
      }

      let removeProj = proj.life >= proj.maxLife || proj.x < 0 || proj.x > world.worldWidth;

      if (!removeProj) {
        for (let j = 0; j < world.hazards.length; j += 1) {
          const h = world.hazards[j];
          if (h.defeated || h.type === 'emberSpike') continue;
          if (Math.hypot(proj.x - h.curX, proj.y - h.curY) <= proj.radius + h.radius + 6) {
            if (proj.kind === 'ice') {
              h.frozenTimer = 4.2;
              spawnFx(world, h.curX, h.curY, 16, '#b3f4ff', 0.9, 'sparkle');
            } else {
              h.defeated = true;
              const burstColor =
                proj.kind === 'fire'
                  ? '#ffb347'
                  : proj.kind === 'shadow'
                    ? '#a67cff'
                    : '#9df77c';
              spawnFx(world, h.curX, h.curY, 20, burstColor, 1.15, 'sparkle');
            }
            removeProj = true;
            break;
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

    // Update hidden platform reveal fades
    for (let i = 0; i < world.platforms.length; i += 1) {
      const p = world.platforms[i];
      if (p.hiddenUntilIris) {
        const targetAlpha = isApertureSolved(world, p.hiddenUntilIris) ? 1 : 0;
        p.revealedAlpha += (targetAlpha - p.revealedAlpha) * (1 - Math.exp(-8 * dt));
      }
    }

    // Update gates
    for (let i = 0; i < world.gates.length; i += 1) {
      const g = world.gates[i];
      const shouldOpen =
        (g.openedBySwitch && isSwitchPressed(world, g.openedBySwitch)) ||
        (g.openedByIris && isApertureSolved(world, g.openedByIris));
      g.isOpen = !!shouldOpen;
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

  function updateInteractions(state, world) {
    const p = world.player;
    const Audio = CeramicAperture.Audio;

    // Switches
    for (let i = 0; i < world.switches.length; i += 1) {
      const sw = world.switches[i];
      if (!sw.pressed && Math.abs(p.x - sw.x) < 28 && Math.abs(p.y + p.radius - sw.y) < 22) {
        sw.pressed = true;
        spawnFx(world, sw.x, sw.y - 4, 14, '#7cc9bb', 0.9);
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

    // Collectible Ancient Symbols (+5 bonus coins)
    for (let i = 0; i < world.symbols.length; i += 1) {
      const sym = world.symbols[i];
      if (!sym.collected && Math.hypot(p.x - sym.x, p.y - sym.y) < 34) {
        sym.collected = true;
        world.collectedCount += 1;
        CeramicAperture.GameState.addCoins(state, 5);
        spawnFx(world, sym.x, sym.y, 16, '#ffe49e', 1.05);
        if (Audio) Audio.playCollectSymbol();
      }
    }

    // Collectible Kiln Coins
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

    // Nearby Iris Aperture detection
    let closestId = null;
    let closestDist = 96;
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

    // Hazard collisions
    for (let i = 0; i < world.hazards.length; i += 1) {
      const h = world.hazards[i];
      if (h.defeated || h.frozenTimer > 0) continue;
      if (h.type === 'emberSpike') {
        const hitX = clamp(p.x, h.x + 4, h.x + h.w - 4);
        const hitY = clamp(p.y, h.y + 3, h.y + h.h);
        if (Math.hypot(p.x - hitX, p.y - hitY) < p.radius - 2) {
          respawnAtCheckpoint(world);
          return;
        }
      } else {
        if (Math.hypot(p.x - h.curX, p.y - h.curY) < p.radius + h.radius - 4) {
          respawnAtCheckpoint(world);
          return;
        }
      }
    }

    // Bottom chasm fall
    if (p.y - p.radius > world.worldHeight + 36) {
      respawnAtCheckpoint(world);
      return;
    }

    // Exit Portal check
    if (!world.levelComplete && Math.hypot(p.x - world.exit.x, p.y - world.exit.y) < 42) {
      world.levelComplete = true;
      world.completeTimer = 0;
      p.vx = 0;
      spawnFx(world, world.exit.x, world.exit.y, 28, '#ffe49e', 1.35);
      CeramicAperture.GameState.completeCurrentLevel(state, world.collectedCount);
      if (Audio) Audio.playSolveFanfare();
    }
  }

  function updateCamera(world, viewportWidth, viewportHeight, dt) {
    const scale = getWorldScale(world, viewportHeight);
    const visibleWorldW = viewportWidth / scale;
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
  }

  function openApertureTuner(world, apertureId) {
    if (!world || world.levelComplete) return false;
    const ap = world.apertures.find((a) => a.id === apertureId && !a.solved);
    if (!ap) return false;
    world.activeApertureId = ap.id;
    world.tunerAutoCloseTimer = 0;
    world.player.vx = 0;
    return true;
  }

  function closeApertureTuner(world) {
    if (!world) return;
    world.activeApertureId = null;
    world.tunerAutoCloseTimer = 0;
  }

  function queueJump(world) {
    if (!world || world.levelComplete || world.activeApertureId) return;
    world.player.jumpBufferTimer = 0.13;
  }

  function releaseJump(world) {
    if (!world) return;
    if (world.player.vy < -220) {
      world.player.vy *= 0.54;
    }
  }

  function triggerSpecialPower(state) {
    const world = state.platformer;
    if (!world || world.levelComplete || world.activeApertureId) return false;

    const skinId = state.progression.selectedSkin;
    if (!CeramicAperture.GameState.isSkinUnlocked(state, skinId)) return false;

    const skin = CeramicAperture.Levels.getSkinById(skinId);
    if (!skin || skin.cooldown <= 0) return false;

    const p = world.player;
    if (p.powerCooldown > 0) return false;

    p.powerCooldown = skin.cooldown;
    p.powerMaxCooldown = skin.cooldown;
    p.attackAnimTimer = 0.28;
    p.attackSkinId = skin.id;

    if (CeramicAperture.Audio) {
      CeramicAperture.Audio.playPowerAttack(skin.id);
    }

    if (skin.id === 'thunder') {
      const x0 = p.x + p.facing * (p.radius + 4);
      const x1 = x0 + p.facing * 290;
      const minX = Math.min(x0, x1);
      const maxX = Math.max(x0, x1);
      let struckAny = false;

      for (let i = 0; i < world.hazards.length; i += 1) {
        const h = world.hazards[i];
        if (h.defeated || h.type === 'emberSpike') continue;
        if (h.curX >= minX - h.radius && h.curX <= maxX + h.radius && Math.abs(h.curY - p.y) < 88) {
          h.defeated = true;
          struckAny = true;
          world.lightningArcs.push({
            x0,
            y0: p.y,
            x1: h.curX,
            y1: h.curY,
            life: 0,
            maxLife: 0.28,
          });
          spawnFx(world, h.curX, h.curY, 20, '#fff29c', 1.2, 'sparkle');
        }
      }

      if (!struckAny) {
        world.lightningArcs.push({
          x0,
          y0: p.y,
          x1,
          y1: p.y,
          life: 0,
          maxLife: 0.28,
        });
      }
      spawnFx(world, x0, p.y, 10, '#7ce8ff', 0.9, 'sparkle');
      return true;
    }

    const speeds = { fire: 520, ice: 490, shadow: 470, nature: 450 };
    const spd = speeds[skin.id] || 480;
    world.projectiles.push({
      kind: skin.id,
      x: p.x + p.facing * (p.radius + 6),
      y: p.y,
      baseY: p.y,
      vx: p.facing * spd,
      radius: 13,
      angle: 0,
      life: 0,
      maxLife: 1.05,
    });
    spawnFx(world, p.x + p.facing * (p.radius + 4), p.y, 8, skin.colors.accent, 0.65, 'sparkle');
    return true;
  }

  function updatePlatformer(state, dt) {
    const world = state.platformer;
    if (!world) return;

    world.time += dt;
    updateWorldEntities(world, dt);

    // Update active Iris Aperture tuner if open
    if (world.activeApertureId) {
      const ap = world.apertures.find((a) => a.id === world.activeApertureId);
      if (ap) {
        const wasSolved = ap.solved;
        CeramicAperture.Puzzle.updateAperture(ap, dt, (solvedAp) => {
          spawnFx(world, solvedAp.x, solvedAp.y - 12, 24, '#ffe49e', 1.25);
          // Sparkle burst on any newly revealed hidden platforms
          for (let i = 0; i < world.platforms.length; i += 1) {
            const plat = world.platforms[i];
            if (plat.hiddenUntilIris === solvedAp.id) {
              spawnFx(world, plat.x + plat.w * 0.5, plat.y, 18, '#7cc9bb', 1.1);
            }
          }
        });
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
      updateCamera(world, state.viewport.width, state.viewport.height, dt);
      return;
    }

    // Update all solved apertures' timers gently
    for (let i = 0; i < world.apertures.length; i += 1) {
      if (world.apertures[i].solved) {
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
    if (p.attackAnimTimer > 0) {
      p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
    }

    // Carry player with moving platform if standing on one
    let platformDx = 0;
    if (p.grounded && p.standingSolid && p.standingSolid.dx !== undefined) {
      platformDx = p.standingSolid.dx;
      p.x += p.standingSolid.dx;
      p.y += p.standingSolid.dy;
    }

    const dir = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
    if (dir !== 0) {
      p.facing = dir;
      const accel = p.grounded ? MOVE_ACCEL : AIR_ACCEL;
      p.vx = clamp(p.vx + dir * accel * dt, -MAX_SPEED, MAX_SPEED);
    } else if (p.grounded) {
      if (Math.abs(p.vx) <= GROUND_FRICTION * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * GROUND_FRICTION * dt;
      }
    } else {
      // Gentle air drag
      p.vx *= Math.exp(-1.5 * dt);
    }

    p.coyoteTimer = p.grounded ? 0.11 : Math.max(0, p.coyoteTimer - dt);
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VEL;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squashX = 0.8;
      p.squashY = 1.24;
      spawnFx(world, p.x, p.y + p.radius - 2, 6, 'rgba(255, 228, 164, 0.85)', 0.55, 'dust');
      spawnFx(world, p.x, p.y + p.radius - 4, 4, '#ffe49e', 0.55, 'sparkle');
      if (Audio) Audio.playJump();
    }

    p.vy = Math.min(980, p.vy + GRAVITY * dt);

    const prevVy = p.vy;
    const prevX = p.x;
    const wasAirborne = !p.grounded && p.coyoteTimer <= 0.04;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.grounded = false;
    p.standingSolid = null;

    const solids = getActiveSolids(world);
    resolvePlayerCollisions(world, solids, prevVy, wasAirborne);
    p.rollAngle += (p.x - prevX - platformDx) / p.radius;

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

    const animDamp = 1 - Math.exp(-12 * dt);
    p.squashX += (1 - p.squashX) * animDamp;
    p.squashY += (1 - p.squashY) * animDamp;
    p.lookX += (p.facing - p.lookX) * animDamp;
    p.lookY += (clamp(p.vy / 650, -0.75, 0.75) - p.lookY) * animDamp;
    p.visualLean += (clamp(p.vx / MAX_SPEED, -1, 1) * 0.08 - p.visualLean) * animDamp;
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
    queueJump,
    releaseJump,
    triggerSpecialPower,
    updatePlatformer,
  };
})();
