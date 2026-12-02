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

  const TRANSITION_SPEED = 2.6; // Alpha units per second
  const AMBIENT_PARTICLE_COUNT = 38;

  function createAmbientParticles(count) {
    const particles = [];
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        radius: 0.9 + Math.random() * 2.1,
        speedY: 0.012 + Math.random() * 0.026,
        driftAmp: 0.006 + Math.random() * 0.014,
        driftFreq: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.16 + Math.random() * 0.48,
        // Warm amber embers vs cool teal kiln dust
        isEmber: Math.random() < 0.62,
      });
    }
    return particles;
  }

  function createGameState() {
    const Levels = CeramicAperture.Levels;

    return {
      scene: SCENES.MENU,
      pendingScene: null,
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
      },
      progression: {
        totalLevels: Levels.getTotalChambers(),
        currentLevelId: 1,
        highestUnlockedLevel: 1,
        completedLevelIds: [],
      },
      particles: createAmbientParticles(AMBIENT_PARTICLE_COUNT),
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
      state.transitionAlpha = Math.min(1, state.transitionAlpha + dt * TRANSITION_SPEED);
      if (state.transitionAlpha >= 1) {
        state.scene = state.pendingScene || state.scene;
        state.pendingScene = null;
        state.ui.controls = {};
        state.transitionPhase = 'in';
      }
    } else if (state.transitionPhase === 'in') {
      state.transitionAlpha = Math.max(0, state.transitionAlpha - dt * TRANSITION_SPEED);
      if (state.transitionAlpha <= 0) {
        state.transitionAlpha = 0;
        state.transitionPhase = 'idle';
      }
    }
  }

  function updateParticles(state, dt) {
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      p.y -= p.speedY * dt;
      if (p.y < -0.04) {
        p.y = 1.04;
        p.x = Math.random();
      }
    }
  }

  function updateGameState(state, dt) {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    state.time += clampedDt;
    updateTransition(state, clampedDt);
    updateParticles(state, clampedDt);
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
