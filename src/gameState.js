/**
 * Game state management for Ceramic Aperture.
 * Tracks active scene, smooth scene transitions, viewport metrics,
 * sequential 10-level progression state, and ambient kiln particles.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  const SCENES = Object.freeze({
    MENU: 'MENU',
    PLAYING: 'PLAYING',
  });

  const TRANSITION_SPEED = 2.15; // Raw progress units per second (~0.93s full crossfade)
  const AMBIENT_PARTICLE_COUNT = 68;
  const FOG_BAND_COUNT = 5;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function damp(current, target, lambda, dt) {
    return current + (target - current) * (1 - Math.exp(-lambda * dt));
  }

  function createFogBands(count) {
    const bands = [];
    for (let i = 0; i < count; i += 1) {
      bands.push({
        x: Math.random(),
        y: i < 3 ? 0.69 + i * 0.07 : 0.24 + (i - 3) * 0.16,
        widthRatio: 0.44 + Math.random() * 0.28,
        heightRatio: 0.11 + Math.random() * 0.08,
        speedX: (i % 2 === 0 ? 1 : -1) * (0.008 + Math.random() * 0.01),
        phase: Math.random() * Math.PI * 2,
        alpha: i < 3 ? 0.095 + Math.random() * 0.05 : 0.055 + Math.random() * 0.035,
        depth: 0.3 + (i / count) * 0.65,
        warmTint: i === 1,
      });
    }
    return bands;
  }

  function createAmbientParticles(count) {
    const particles = [];
    for (let i = 0; i < count; i += 1) {
      const isEmber = i < Math.round(count * 0.56);
      particles.push({
        x: isEmber ? 0.06 + Math.random() * 0.88 : Math.random(),
        y: Math.random(),
        radius: isEmber ? 1.0 + Math.random() * 2.2 : 0.7 + Math.random() * 1.4,
        speedY: isEmber ? 0.018 + Math.random() * 0.032 : 0.004 + Math.random() * 0.011,
        speedX: isEmber ? (Math.random() - 0.5) * 0.006 : (Math.random() - 0.5) * 0.009,
        driftAmp: isEmber ? 0.008 + Math.random() * 0.016 : 0.004 + Math.random() * 0.012,
        driftFreq: isEmber ? 0.65 + Math.random() * 1.15 : 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        twinkleFreq: isEmber ? 2.2 + Math.random() * 3.4 : 0.8 + Math.random() * 1.4,
        twinklePhase: Math.random() * Math.PI * 2,
        alpha: isEmber ? 0.34 + Math.random() * 0.52 : 0.12 + Math.random() * 0.24,
        depth: 0.35 + Math.random() * 0.65,
        isEmber,
        isSparkle: isEmber && i % 5 === 0,
      });
    }
    return particles;
  }

  function createGameState() {
    const Levels = CeramicAperture.Levels;

    return {
      scene: SCENES.MENU,
      pendingScene: null,
      transitionRaw: 0,
      transitionAlpha: 0,
      transitionPhase: 'idle', // 'idle' | 'out' | 'in'
      time: 0,
      viewport: {
        width: 1280,
        height: 720,
        dpr: 1,
      },
      pointer: {
        x: 640,
        y: 360,
        normX: 0,
        normY: 0,
        isDown: false,
        hasMoved: false,
      },
      ui: {
        hoveredId: null,
        pressedId: null,
        controls: {},
        playHover: 0,
        playPress: 0,
        menuHover: 0,
        menuPress: 0,
      },
      menuAnim: {
        irisOpenness: 0.34,
        irisRotation: 0,
        hoverFocus: 0,
        parallaxX: 0,
        parallaxY: 0,
      },
      progression: {
        totalLevels: Levels.getTotalChambers(),
        currentLevelId: 1,
        highestUnlockedLevel: 1,
        completedLevelIds: [],
      },
      particles: createAmbientParticles(AMBIENT_PARTICLE_COUNT),
      fogBands: createFogBands(FOG_BAND_COUNT),
    };
  }

  function setViewport(state, width, height, dpr) {
    state.viewport.width = Math.max(1, width);
    state.viewport.height = Math.max(1, height);
    state.viewport.dpr = Math.max(1, dpr || 1);
  }

  function transitionTo(state, targetScene) {
    if (state.transitionPhase !== 'idle' || state.scene === targetScene) {
      return false;
    }
    state.pendingScene = targetScene;
    state.transitionPhase = 'out';
    state.ui.hoveredId = null;
    state.ui.pressedId = null;
    return true;
  }

  function startPlay(state) {
    const Levels = CeramicAperture.Levels;
    const targetLevelId = Levels.isLevelUnlocked(
      state.progression.currentLevelId,
      state.progression.highestUnlockedLevel
    )
      ? state.progression.currentLevelId
      : 1;

    state.progression.currentLevelId = targetLevelId;
    return transitionTo(state, SCENES.PLAYING);
  }

  function returnToMenu(state) {
    return transitionTo(state, SCENES.MENU);
  }

  function selectLevel(state, levelId) {
    const Levels = CeramicAperture.Levels;
    if (!Levels.isLevelUnlocked(levelId, state.progression.highestUnlockedLevel)) {
      return false;
    }
    if (!Levels.getLevelById(levelId)) {
      return false;
    }
    state.progression.currentLevelId = levelId;
    return true;
  }

  function completeCurrentLevel(state) {
    const Levels = CeramicAperture.Levels;
    const currentId = state.progression.currentLevelId;

    if (!state.progression.completedLevelIds.includes(currentId)) {
      state.progression.completedLevelIds.push(currentId);
    }

    const nextId = Levels.getNextLevelId(currentId);
    if (nextId !== null && nextId > state.progression.highestUnlockedLevel) {
      state.progression.highestUnlockedLevel = nextId;
    }

    return nextId;
  }

  function updateTransition(state, dt) {
    if (state.transitionPhase === 'out') {
      state.transitionRaw = Math.min(1, state.transitionRaw + dt * TRANSITION_SPEED);
      state.transitionAlpha = easeInOutCubic(state.transitionRaw);
      if (state.transitionRaw >= 1) {
        state.transitionRaw = 1;
        state.transitionAlpha = 1;
        state.scene = state.pendingScene || state.scene;
        state.pendingScene = null;
        state.ui.controls = {};
        state.transitionPhase = 'in';
      }
    } else if (state.transitionPhase === 'in') {
      state.transitionRaw = Math.max(0, state.transitionRaw - dt * TRANSITION_SPEED);
      state.transitionAlpha = easeInOutCubic(state.transitionRaw);
      if (state.transitionRaw <= 0) {
        state.transitionRaw = 0;
        state.transitionAlpha = 0;
        state.transitionPhase = 'idle';
      }
    }
  }

  function updateParticles(state, dt) {
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      p.y -= p.speedY * dt;
      p.x += p.speedX * dt;
      if (p.y < -0.05) {
        p.y = 1.05;
        p.x = p.isEmber ? 0.06 + Math.random() * 0.88 : Math.random();
      }
      if (p.x < -0.04) p.x = 1.04;
      if (p.x > 1.04) p.x = -0.04;
    }
  }

  function updateFog(state, dt) {
    for (let i = 0; i < state.fogBands.length; i += 1) {
      const band = state.fogBands[i];
      band.x += band.speedX * dt;
      if (band.x > 1.35) band.x = -0.35;
      if (band.x < -0.35) band.x = 1.35;
    }
  }

  function updateMenuAnimations(state, dt) {
    const isPlayHovered = state.scene === SCENES.MENU && state.ui.hoveredId === 'play';
    const isPlayPressed = state.scene === SCENES.MENU && state.ui.pressedId === 'play';
    const isMenuHovered = state.scene === SCENES.PLAYING && state.ui.hoveredId === 'menu';
    const isMenuPressed = state.scene === SCENES.PLAYING && state.ui.pressedId === 'menu';

    state.ui.playHover = damp(state.ui.playHover, isPlayHovered ? 1 : 0, 10, dt);
    state.ui.playPress = damp(state.ui.playPress, isPlayPressed ? 1 : 0, 18, dt);
    state.ui.menuHover = damp(state.ui.menuHover, isMenuHovered ? 1 : 0, 10, dt);
    state.ui.menuPress = damp(state.ui.menuPress, isMenuPressed ? 1 : 0, 18, dt);

    const anim = state.menuAnim;
    const targetParallaxX = state.pointer.hasMoved ? state.pointer.normX : 0;
    const targetParallaxY = state.pointer.hasMoved ? state.pointer.normY : 0;
    anim.parallaxX = damp(anim.parallaxX, targetParallaxX, 4.5, dt);
    anim.parallaxY = damp(anim.parallaxY, targetParallaxY, 4.5, dt);

    const hoverTarget = isPlayHovered ? 1 : 0;
    anim.hoverFocus = damp(anim.hoverFocus, hoverTarget, 6, dt);

    // Smooth breathing aperture cycle; gracefully widens on Play hover and constricts during transition out
    const breathing = 0.31 + Math.sin(state.time * 0.9) * 0.065 + Math.sin(state.time * 0.37) * 0.025;
    let targetOpenness = breathing + anim.hoverFocus * 0.16;
    if (state.transitionPhase === 'out' && state.scene === SCENES.MENU) {
      targetOpenness = Math.max(0.02, targetOpenness * (1 - state.transitionAlpha * 0.95));
    }
    anim.irisOpenness = damp(anim.irisOpenness, targetOpenness, 7, dt);

    const targetRotation =
      state.time * 0.075 +
      anim.parallaxX * 0.12 +
      anim.hoverFocus * 0.18 +
      (state.transitionPhase !== 'idle' ? state.transitionAlpha * 0.45 : 0);
    anim.irisRotation = damp(anim.irisRotation, targetRotation, 5.5, dt);
  }

  function updateGameState(state, dt) {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    state.time += clampedDt;
    updateTransition(state, clampedDt);
    updateParticles(state, clampedDt);
    updateFog(state, clampedDt);
    updateMenuAnimations(state, clampedDt);
  }

  CeramicAperture.GameState = {
    SCENES,
    createGameState,
    setViewport,
    transitionTo,
    startPlay,
    returnToMenu,
    selectLevel,
    completeCurrentLevel,
    updateGameState,
  };
})();
