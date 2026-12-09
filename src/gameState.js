/**
 * Game state management for Ceramic Aperture.
 * Tracks active scene (MENU, LEVEL_SELECT, PLAYING), smooth scene transitions,
 * persistent 10-level sequential unlock progression, and platformer world state.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  const SCENES = Object.freeze({
    MENU: 'MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    SKIN_SELECT: 'SKIN_SELECT',
    PLAYING: 'PLAYING',
  });

  const SAVE_KEY = 'ceramic_aperture_save_v1';
  const TRANSITION_SPEED = 2.4;
  const AMBIENT_PARTICLE_COUNT = 64;
  const FOG_BAND_COUNT = 5;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function damp(current, target, lambda, dt) {
    return current + (target - current) * (1 - Math.exp(-lambda * dt));
  }

  function loadProgression(totalLevels) {
    const fallback = {
      totalLevels,
      currentLevelId: 1,
      highestUnlockedLevel: 1,
      completedLevelIds: [],
      bestSymbolsByLevel: {},
      coins: 0,
      unlockedSkins: ['ceramic'],
      selectedSkin: 'ceramic',
      muted: false,
      musicMuted: false,
      musicVolume: 0.75,
      sfxMuted: false,
      sfxVolume: 0.85,
    };
    try {
      const raw = window.localStorage && window.localStorage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const completed = Array.isArray(parsed.completedLevelIds)
        ? Array.from(new Set(parsed.completedLevelIds.filter((id) => Number.isInteger(id) && id >= 1 && id <= totalLevels)))
        : [];
      const highestCompletedNext = completed.length > 0 ? Math.min(totalLevels, Math.max(...completed) + 1) : 1;
      const highest = Math.min(
        Math.max(1, highestCompletedNext, Number.isInteger(parsed.highestUnlockedLevel) ? parsed.highestUnlockedLevel : 1),
        totalLevels
      );
      const currentLevelId =
        Number.isInteger(parsed.currentLevelId) && parsed.currentLevelId >= 1 && parsed.currentLevelId <= highest
          ? parsed.currentLevelId
          : highest;
      const bestSymbols =
        parsed.bestSymbolsByLevel && typeof parsed.bestSymbolsByLevel === 'object'
          ? parsed.bestSymbolsByLevel
          : {};
      const coins = Number.isFinite(parsed.coins) && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0;
      const rawSkins = Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : ['ceramic'];
      const unlockedSkins = Array.from(new Set(['ceramic', ...rawSkins.filter((s) => typeof s === 'string')]));
      const selectedSkin =
        typeof parsed.selectedSkin === 'string' && unlockedSkins.includes(parsed.selectedSkin)
          ? parsed.selectedSkin
          : 'ceramic';

      const musicVol = Number.isFinite(parsed.musicVolume)
        ? Math.max(0, Math.min(1, parsed.musicVolume))
        : 0.75;
      const sfxVol = Number.isFinite(parsed.sfxVolume)
        ? Math.max(0, Math.min(1, parsed.sfxVolume))
        : 0.85;

      return {
        totalLevels,
        currentLevelId,
        highestUnlockedLevel: highest,
        completedLevelIds: completed,
        bestSymbolsByLevel: bestSymbols,
        coins,
        unlockedSkins,
        selectedSkin,
        muted: !!parsed.muted,
        musicMuted: !!parsed.musicMuted,
        musicVolume: musicVol,
        sfxMuted: !!parsed.sfxMuted,
        sfxVolume: sfxVol,
      };
    } catch {
      return fallback;
    }
  }

  function saveProgression(prog) {
    try {
      if (!window.localStorage) return;
      window.localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          currentLevelId: prog.currentLevelId,
          highestUnlockedLevel: prog.highestUnlockedLevel,
          completedLevelIds: prog.completedLevelIds,
          bestSymbolsByLevel: prog.bestSymbolsByLevel,
          coins: prog.coins,
          unlockedSkins: prog.unlockedSkins,
          selectedSkin: prog.selectedSkin,
          muted: !!prog.muted,
          musicMuted: !!prog.musicMuted,
          musicVolume: Number.isFinite(prog.musicVolume) ? prog.musicVolume : 0.75,
          sfxMuted: !!prog.sfxMuted,
          sfxVolume: Number.isFinite(prog.sfxVolume) ? prog.sfxVolume : 0.85,
        })
      );
    } catch {
      // Ignore storage quota / privacy errors
    }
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
    const progression = loadProgression(Levels.getTotalChambers());
    if (CeramicAperture.Audio && CeramicAperture.Audio.setMuted) {
      CeramicAperture.Audio.setMuted(!!progression.muted);
    }
    if (CeramicAperture.Audio && CeramicAperture.Audio.setMusicMuted) {
      CeramicAperture.Audio.setMusicMuted(!!progression.musicMuted);
    }
    if (CeramicAperture.Audio && CeramicAperture.Audio.setMusicVolume) {
      CeramicAperture.Audio.setMusicVolume(progression.musicVolume);
    }
    if (CeramicAperture.Audio && CeramicAperture.Audio.setSfxMuted) {
      CeramicAperture.Audio.setSfxMuted(!!progression.sfxMuted);
    }
    if (CeramicAperture.Audio && CeramicAperture.Audio.setSfxVolume) {
      CeramicAperture.Audio.setSfxVolume(progression.sfxVolume);
    }

    return {
      scene: SCENES.MENU,
      paused: false,
      pendingScene: null,
      pendingLevelId: null,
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
      controls: {
        left: false,
        right: false,
        attack: false,
      },
      ui: {
        hoveredId: null,
        pressedId: null,
        controls: {},
        playHover: 0,
        playPress: 0,
        levelsHover: 0,
        levelsPress: 0,
        skinsHover: 0,
        skinsPress: 0,
        backHover: 0,
        backPress: 0,
        menuHover: 0,
        menuPress: 0,
        retryHover: 0,
        retryPress: 0,
        nextHover: 0,
        nextPress: 0,
        powerHover: 0,
        powerPress: 0,
        closeTunerHover: 0,
        closeTunerPress: 0,
        pauseHover: 0,
        pausePress: 0,
        resumeHover: 0,
        resumePress: 0,
        muteHover: 0,
        mutePress: 0,
        activeDragId: null,
        lockedShakeId: null,
        lockedShakeTimer: 0,
      },
      menuAnim: {
        irisOpenness: 0.34,
        irisRotation: 0,
        hoverFocus: 0,
        parallaxX: 0,
        parallaxY: 0,
      },
      progression,
      platformer: null,
      particles: createAmbientParticles(AMBIENT_PARTICLE_COUNT),
      fogBands: createFogBands(FOG_BAND_COUNT),
    };
  }

  function setViewport(state, width, height, dpr) {
    state.viewport.width = Math.max(1, width);
    state.viewport.height = Math.max(1, height);
    state.viewport.dpr = Math.max(1, dpr || 1);
  }

  function loadLevelIntoWorld(state, levelId) {
    const Levels = CeramicAperture.Levels;
    const Platformer = CeramicAperture.Platformer;
    const levelDef = Levels.getLevelById(levelId) || Levels.getLevelById(1);
    if (state.progression.currentLevelId !== levelDef.id) {
      state.progression.currentLevelId = levelDef.id;
      saveProgression(state.progression);
    } else {
      state.progression.currentLevelId = levelDef.id;
    }
    state.paused = false;
    state.controls.left = false;
    state.controls.right = false;
    state.controls.attack = false;
    state.ui.hoveredId = null;
    state.ui.pressedId = null;
    state.ui.activeDragId = null;
    state.platformer = Platformer.createWorld(levelDef);
  }

  function transitionTo(state, targetScene, targetLevelId) {
    if (state.transitionPhase !== 'idle') {
      return false;
    }
    if (state.scene === targetScene && !targetLevelId) {
      return false;
    }
    state.pendingScene = targetScene;
    state.pendingLevelId = targetLevelId || null;
    state.paused = false;
    state.transitionPhase = 'out';
    state.ui.hoveredId = null;
    state.ui.pressedId = null;
    state.ui.activeDragId = null;
    state.controls.left = false;
    state.controls.right = false;
    state.controls.attack = false;
    return true;
  }

  function startPlay(state) {
    const Levels = CeramicAperture.Levels;
    const targetId = Levels.isLevelUnlocked(
      state.progression.currentLevelId,
      state.progression.highestUnlockedLevel
    )
      ? state.progression.currentLevelId
      : 1;
    return transitionTo(state, SCENES.PLAYING, targetId);
  }

  function openLevelSelect(state) {
    return transitionTo(state, SCENES.LEVEL_SELECT);
  }

  function openSkinSelect(state) {
    return transitionTo(state, SCENES.SKIN_SELECT);
  }

  function returnToMenu(state) {
    return transitionTo(state, SCENES.MENU);
  }

  function setPaused(state, flag) {
    if (state.scene !== SCENES.PLAYING) return false;
    state.paused = !!flag;
    if (state.paused) {
      state.controls.left = false;
      state.controls.right = false;
      state.controls.attack = false;
    }
    return state.paused;
  }

  function togglePause(state) {
    return setPaused(state, !state.paused);
  }

  function toggleMute(state) {
    state.progression.muted = !state.progression.muted;
    if (CeramicAperture.Audio && CeramicAperture.Audio.setMuted) {
      CeramicAperture.Audio.setMuted(state.progression.muted);
    }
    saveProgression(state.progression);
    return state.progression.muted;
  }

  function toggleMusicMute(state) {
    state.progression.musicMuted = !state.progression.musicMuted;
    if (CeramicAperture.Audio && CeramicAperture.Audio.setMusicMuted) {
      CeramicAperture.Audio.setMusicMuted(state.progression.musicMuted);
    }
    saveProgression(state.progression);
    return state.progression.musicMuted;
  }

  function adjustMusicVolume(state, delta) {
    const cur = Number.isFinite(state.progression.musicVolume) ? state.progression.musicVolume : 0.75;
    const next = Math.round(Math.max(0, Math.min(1, cur + delta)) * 20) / 20;
    state.progression.musicVolume = next;
    if (next > 0 && state.progression.musicMuted) {
      state.progression.musicMuted = false;
      if (CeramicAperture.Audio && CeramicAperture.Audio.setMusicMuted) {
        CeramicAperture.Audio.setMusicMuted(false);
      }
    }
    if (CeramicAperture.Audio && CeramicAperture.Audio.setMusicVolume) {
      CeramicAperture.Audio.setMusicVolume(next);
    }
    saveProgression(state.progression);
    return next;
  }

  function toggleSfxMute(state) {
    state.progression.sfxMuted = !state.progression.sfxMuted;
    if (CeramicAperture.Audio && CeramicAperture.Audio.setSfxMuted) {
      CeramicAperture.Audio.setSfxMuted(state.progression.sfxMuted);
    }
    saveProgression(state.progression);
    return state.progression.sfxMuted;
  }

  function adjustSfxVolume(state, delta) {
    const cur = Number.isFinite(state.progression.sfxVolume) ? state.progression.sfxVolume : 0.85;
    const next = Math.round(Math.max(0, Math.min(1, cur + delta)) * 20) / 20;
    state.progression.sfxVolume = next;
    if (next > 0 && state.progression.sfxMuted) {
      state.progression.sfxMuted = false;
      if (CeramicAperture.Audio && CeramicAperture.Audio.setSfxMuted) {
        CeramicAperture.Audio.setSfxMuted(false);
      }
    }
    if (CeramicAperture.Audio && CeramicAperture.Audio.setSfxVolume) {
      CeramicAperture.Audio.setSfxVolume(next);
    }
    saveProgression(state.progression);
    return next;
  }

  function addCoins(state, amount) {
    if (!amount || amount <= 0) return;
    state.progression.coins += amount;
    saveProgression(state.progression);
  }

  function isSkinUnlocked(state, skinId) {
    return state.progression.unlockedSkins.includes(skinId);
  }

  function canUnlockSkin(state, skinId) {
    const skin = CeramicAperture.Levels.getSkinById(skinId);
    if (!skin || isSkinUnlocked(state, skin.id)) return false;
    const metLevel =
      skin.requiredLevel <= 0 || state.progression.completedLevelIds.includes(skin.requiredLevel);
    const metCoins = state.progression.coins >= skin.cost;
    return metLevel && metCoins;
  }

  function selectOrUnlockSkin(state, skinId) {
    const skin = CeramicAperture.Levels.getSkinById(skinId);
    if (!skin || skin.id !== skinId) return { ok: false, reason: 'missing' };

    if (isSkinUnlocked(state, skin.id)) {
      state.progression.selectedSkin = skin.id;
      saveProgression(state.progression);
      return { ok: true, action: 'equipped' };
    }

    if (!canUnlockSkin(state, skin.id)) {
      state.ui.lockedShakeId = skin.id;
      state.ui.lockedShakeTimer = 0.4;
      return { ok: false, reason: 'locked' };
    }

    state.progression.coins -= skin.cost;
    state.progression.unlockedSkins.push(skin.id);
    state.progression.selectedSkin = skin.id;
    saveProgression(state.progression);
    return { ok: true, action: 'unlocked' };
  }

  function selectAndStartLevel(state, levelId) {
    const Levels = CeramicAperture.Levels;
    if (!Levels.isLevelUnlocked(levelId, state.progression.highestUnlockedLevel)) {
      state.ui.lockedShakeId = levelId;
      state.ui.lockedShakeTimer = 0.4;
      return false;
    }
    if (!Levels.getLevelById(levelId)) {
      return false;
    }
    return transitionTo(state, SCENES.PLAYING, levelId);
  }

  function retryCurrentLevel(state) {
    if (state.scene !== SCENES.PLAYING || state.transitionPhase !== 'idle') return false;
    loadLevelIntoWorld(state, state.progression.currentLevelId);
    return true;
  }

  function goToNextLevel(state) {
    const Levels = CeramicAperture.Levels;
    const nextId = Levels.getNextLevelId(state.progression.currentLevelId);
    if (!nextId || !Levels.isLevelUnlocked(nextId, state.progression.highestUnlockedLevel)) {
      return false;
    }
    return transitionTo(state, SCENES.PLAYING, nextId);
  }

  function completeCurrentLevel(state, collectedSymbols) {
    const Levels = CeramicAperture.Levels;
    const currentId = state.progression.currentLevelId;
    const isFirstClear = !state.progression.completedLevelIds.includes(currentId);

    if (isFirstClear) {
      state.progression.completedLevelIds.push(currentId);
    }

    const firstClearBonus = 12 + currentId * 2;
    const replayBonus = 6 + Math.floor(currentId / 2);
    state.progression.coins += isFirstClear ? firstClearBonus : replayBonus;

    const prevBest = state.progression.bestSymbolsByLevel[currentId] || 0;
    if (typeof collectedSymbols === 'number' && collectedSymbols > prevBest) {
      state.progression.bestSymbolsByLevel[currentId] = collectedSymbols;
    }

    const nextId = Levels.getNextLevelId(currentId);
    if (nextId !== null && nextId > state.progression.highestUnlockedLevel) {
      state.progression.highestUnlockedLevel = nextId;
    }

    saveProgression(state.progression);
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
        if (state.scene === SCENES.PLAYING) {
          loadLevelIntoWorld(state, state.pendingLevelId || state.progression.currentLevelId);
        }
        state.pendingScene = null;
        state.pendingLevelId = null;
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

  function updateUiDamping(state, dt) {
    const hover = state.ui.hoveredId;
    const press = state.ui.pressedId;

    const pairs = [
      ['play', 'playHover', 'playPress'],
      ['levels', 'levelsHover', 'levelsPress'],
      ['skins', 'skinsHover', 'skinsPress'],
      ['back', 'backHover', 'backPress'],
      ['menu', 'menuHover', 'menuPress'],
      ['retry', 'retryHover', 'retryPress'],
      ['nextLevel', 'nextHover', 'nextPress'],
      ['powerAttack', 'powerHover', 'powerPress'],
      ['closeTuner', 'closeTunerHover', 'closeTunerPress'],
      ['pause', 'pauseHover', 'pausePress'],
      ['resume', 'resumeHover', 'resumePress'],
      ['mute', 'muteHover', 'mutePress'],
    ];

    for (let i = 0; i < pairs.length; i += 1) {
      const [id, hKey, pKey] = pairs[i];
      state.ui[hKey] = damp(state.ui[hKey], hover === id ? 1 : 0, 10, dt);
      state.ui[pKey] = damp(state.ui[pKey], press === id ? 1 : 0, 18, dt);
    }

    if (state.ui.lockedShakeTimer > 0) {
      state.ui.lockedShakeTimer = Math.max(0, state.ui.lockedShakeTimer - dt);
      if (state.ui.lockedShakeTimer === 0) {
        state.ui.lockedShakeId = null;
      }
    }

    const anim = state.menuAnim;
    const targetParallaxX = state.pointer.hasMoved ? state.pointer.normX : 0;
    const targetParallaxY = state.pointer.hasMoved ? state.pointer.normY : 0;
    anim.parallaxX = damp(anim.parallaxX, targetParallaxX, 4.5, dt);
    anim.parallaxY = damp(anim.parallaxY, targetParallaxY, 4.5, dt);

    const isPlayHovered = state.scene === SCENES.MENU && hover === 'play';
    anim.hoverFocus = damp(anim.hoverFocus, isPlayHovered ? 1 : 0, 6, dt);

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
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    state.time += clampedDt;
    updateTransition(state, clampedDt);
    updateParticles(state, clampedDt);
    updateFog(state, clampedDt);
    updateUiDamping(state, clampedDt);

    if (state.scene === SCENES.PLAYING && !state.paused && CeramicAperture.Platformer) {
      CeramicAperture.Platformer.updatePlatformer(state, clampedDt);
    }
    if (CeramicAperture.Audio && CeramicAperture.Audio.update) {
      const inBossFight = Boolean(
        state.scene === SCENES.PLAYING &&
          state.world &&
          state.world.boss &&
          !state.world.boss.defeated &&
          state.world.boss.engaged
      );
      CeramicAperture.Audio.update(
        state.scene,
        state.progression.currentLevelId,
        clampedDt,
        state.transitionPhase,
        state.transitionAlpha,
        inBossFight
      );
    }
  }

  CeramicAperture.GameState = {
    SCENES,
    createGameState,
    setViewport,
    transitionTo,
    startPlay,
    openLevelSelect,
    openSkinSelect,
    returnToMenu,
    setPaused,
    togglePause,
    toggleMute,
    toggleMusicMute,
    adjustMusicVolume,
    toggleSfxMute,
    adjustSfxVolume,
    selectAndStartLevel,
    retryCurrentLevel,
    goToNextLevel,
    completeCurrentLevel,
    addCoins,
    isSkinUnlocked,
    canUnlockSkin,
    selectOrUnlockSkin,
    updateGameState,
  };
})();
