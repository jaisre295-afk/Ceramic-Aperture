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
        checkpointX: levelDef.spawn.x,
        checkpointY: levelDef.spawn.y,
        respawnFlash: 0,
      },
      camera: {
        x: 0,
        y: 0,
      },
      platforms,
      movingPlatforms,
      hazards,
      gates,
      switches,
      apertures,
      checkpoints,
      symbols,
      secretZones,
      exit: { ...levelDef.exit },
      nearbyApertureId: null,
      activeApertureId: null,
      tunerAutoCloseTimer: 0,
      collectedCount: 0,
      totalSymbols: symbols.length,
      deaths: 0,
      levelComplete: false,
      completeTimer: 0,
      fxParticles: [],
    };
  }

  function spawnFx(world, x, y, count, color, speedScale) {
    const s = speedScale || 1;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (35 + Math.random() * 110) * s;
      world.fxParticles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35 * s,
        radius: 2 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.45,
        color,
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
      p.squashX = 1.22;
      p.squashY = 0.78;
      spawnFx(world, p.x, p.y + r - 2, 6, '#9bbab8', 0.45);
    }
  }

  function updateWorldEntities(world, dt) {
    // Update moving platforms
    for (let i = 0; i < world.movingPlatforms.length; i += 1) {
      const mp = world.movingPlatforms[i];
      const oldX = mp.x;
      const oldY = mp.y;
      const offset = Math.sin(world.time * mp.speed) * mp.range;
      if (mp.axis === 'y') {
        mp.y = mp.baseY + offset;
      } else {
        mp.x = mp.baseX + offset;
      }
      mp.dx = mp.x - oldX;
      mp.dy = mp.y - oldY;
    }

    // Update hazards
    for (let i = 0; i < world.hazards.length; i += 1) {
      const h = world.hazards[i];
      if (h.type === 'patrolOrb') {
        h.curX = h.baseX + Math.sin(world.time * h.speed) * h.range;
        h.curY = h.baseY;
      } else if (h.type === 'pendulum') {
        h.angle = Math.sin(world.time * h.speed) * h.amplitude;
        h.curX = h.baseX + Math.sin(h.angle) * h.length;
        h.curY = h.baseY + Math.cos(h.angle) * h.length;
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
      fx.vy += 320 * dt;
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

    // Collectible Ancient Symbols
    for (let i = 0; i < world.symbols.length; i += 1) {
      const sym = world.symbols[i];
      if (!sym.collected && Math.hypot(p.x - sym.x, p.y - sym.y) < 34) {
        sym.collected = true;
        world.collectedCount += 1;
        spawnFx(world, sym.x, sym.y, 16, '#ffe49e', 1.05);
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
    const targetCamX = clamp(
      world.player.x + world.player.facing * 60 - visibleWorldW * 0.42,
      0,
      maxCamX
    );

    const damp = 1 - Math.exp(-7.5 * dt);
    world.camera.x += (targetCamX - world.camera.x) * damp;
    world.camera.y = 0;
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
      p.squashX = 0.82;
      p.squashY = 1.2;
      spawnFx(world, p.x, p.y + p.radius - 2, 7, '#ffe49e', 0.55);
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

    // Recover squash & stretch smoothly
    const sqDamp = 1 - Math.exp(-12 * dt);
    p.squashX += (1 - p.squashX) * sqDamp;
    p.squashY += (1 - p.squashY) * sqDamp;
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
    updatePlatformer,
  };
})();
