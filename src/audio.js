/**
 * Sound-ready interaction feedback, biome-matched music, and ambient soundscape
 * module for Ceramic Aperture.
 * Uses native Web Audio API synthesis with zero external libraries and
 * gracefully no-ops if audio is unavailable or blocked.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  let audioCtx = null;
  let masterGain = null;
  let musicGain = null;
  let ambientGain = null;
  let sfxGain = null;
  let ambientFilter = null;
  let ambientLfo = null;
  let ambientStarted = false;

  let muted = false;
  let lastDetentTime = 0;
  let musicStep = 0;
  let musicStepTimer = 0;
  let ambientAccentTimer = 1.6;
  let currentThemeKey = '';
  const lastSfxMs = {};
  const listeners = [];

  function canPlaySfx(tag, minGapMs) {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = lastSfxMs[tag] || 0;
    if (nowMs - prev < minGapMs) return false;
    lastSfxMs[tag] = nowMs;
    return true;
  }

  const BIOME_MUSIC = {
    menu: {
      tempo: 0.62,
      wave: 'sine',
      padFreq: 130.81, // C3
      padWave: 'sine',
      notes: [261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63],
      ambientFreq: 420,
      ambientQ: 1.2,
      ambientVol: 0.14,
    },
    forest: {
      tempo: 0.52,
      wave: 'sine',
      padFreq: 196.0, // G3
      padWave: 'sine',
      notes: [392.0, 440.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0],
      ambientFreq: 680,
      ambientQ: 1.5,
      ambientVol: 0.16,
    },
    crystal: {
      tempo: 0.48,
      wave: 'triangle',
      padFreq: 164.81, // E3
      padWave: 'sine',
      notes: [659.25, 830.61, 987.77, 1244.51, 987.77, 830.61, 739.99, 659.25],
      ambientFreq: 1450,
      ambientQ: 2.8,
      ambientVol: 0.14,
    },
    ruins: {
      tempo: 0.56,
      wave: 'triangle',
      padFreq: 146.83, // D3
      padWave: 'triangle',
      notes: [293.66, 311.13, 369.99, 440.0, 466.16, 440.0, 369.99, 311.13],
      ambientFreq: 340,
      ambientQ: 2.2,
      ambientVol: 0.15,
    },
    foundry: {
      tempo: 0.44,
      wave: 'sawtooth',
      padFreq: 110.0, // A2
      padWave: 'triangle',
      notes: [110.0, 164.81, 130.81, 174.61, 110.0, 196.0, 164.81, 130.81],
      ambientFreq: 185,
      ambientQ: 1.8,
      ambientVol: 0.18,
    },
    celestial: {
      tempo: 0.54,
      wave: 'sine',
      padFreq: 174.61, // F3
      padWave: 'sine',
      notes: [523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33],
      ambientFreq: 980,
      ambientQ: 2.4,
      ambientVol: 0.15,
    },
  };

  function getThemeKeyForScene(scene, levelId) {
    if (scene !== 'PLAYING') return 'menu';
    const lvl = levelId || 1;
    if (lvl <= 2) return 'forest';
    if (lvl <= 4) return 'crystal';
    if (lvl <= 6) return 'ruins';
    if (lvl <= 8) return 'foundry';
    return 'celestial';
  }

  function initBuses(ctx) {
    if (masterGain) return;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.connect(ctx.destination);

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(muted ? 0 : 0.9, ctx.currentTime);
    masterGain.connect(compressor);

    musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(0.28, ctx.currentTime);
    musicGain.connect(masterGain);

    ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.16, ctx.currentTime);
    ambientGain.connect(masterGain);

    sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(0.85, ctx.currentTime);
    sfxGain.connect(masterGain);
  }

  function startAmbientBed(ctx) {
    if (ambientStarted || !ambientGain) return;
    ambientStarted = true;
    try {
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 1.8;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      ambientFilter = ctx.createBiquadFilter();
      ambientFilter.type = 'bandpass';
      ambientFilter.frequency.setValueAtTime(480, ctx.currentTime);
      ambientFilter.Q.setValueAtTime(1.5, ctx.currentTime);

      ambientLfo = ctx.createOscillator();
      ambientLfo.type = 'sine';
      ambientLfo.frequency.setValueAtTime(0.16, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(90, ctx.currentTime);
      ambientLfo.connect(lfoGain);
      lfoGain.connect(ambientFilter.frequency);

      noise.connect(ambientFilter);
      ambientFilter.connect(ambientGain);
      noise.start();
      ambientLfo.start();
    } catch {
      // Ignore if audio buffer setup fails
    }
  }

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;

    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
        initBuses(audioCtx);
      } catch {
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (!ambientStarted && audioCtx.state === 'running') {
      startAmbientBed(audioCtx);
    }
    return audioCtx;
  }

  function emitCue(name, detail) {
    for (let i = 0; i < listeners.length; i += 1) {
      try {
        listeners[i](name, detail);
      } catch {
        // Ignore listener errors to keep audio hooks non-blocking
      }
    }
  }

  function playTone(freq, duration, type, gainPeak, delaySec, targetBus) {
    const ctx = ensureContext();
    if (!ctx) return;

    const waveType = type || 'sine';
    const waveScale =
      waveType === 'square'
        ? 0.48
        : waveType === 'sawtooth'
          ? 0.58
          : waveType === 'triangle'
            ? 0.88
            : 1.0;

    const now = ctx.currentTime + (delaySec || 0);
    const dur = Math.max(0.035, duration || 0.08);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now);

    const peak = Math.max(0.0002, (gainPeak || 0.04) * waveScale);
    const attackEnd = now + Math.min(0.015, dur * 0.35);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(targetBus || sfxGain || ctx.destination);

    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };

    osc.start(now);
    osc.stop(now + dur + 0.025);
  }

  function update(scene, levelId, dt, transitionPhase, transitionAlpha) {
    if (muted || !audioCtx || audioCtx.state !== 'running') return;
    if (!ambientStarted) startAmbientBed(audioCtx);

    const themeKey = getThemeKeyForScene(scene, levelId);
    const cfg = BIOME_MUSIC[themeKey] || BIOME_MUSIC.menu;
    const now = audioCtx.currentTime;

    if (themeKey !== currentThemeKey) {
      currentThemeKey = themeKey;
      musicStep = 0;
      musicStepTimer = 0.24;
      if (musicGain) {
        musicGain.gain.setTargetAtTime(0.02, now, 0.08);
      }
      if (ambientFilter && ambientGain) {
        ambientFilter.frequency.setTargetAtTime(cfg.ambientFreq, now, 0.45);
        ambientFilter.Q.setTargetAtTime(cfg.ambientQ, now, 0.45);
        ambientGain.gain.setTargetAtTime(cfg.ambientVol, now, 0.45);
      }
    } else if (musicGain) {
      const duck = transitionPhase === 'out' ? 1 - (transitionAlpha || 0) * 0.72 : 1;
      musicGain.gain.setTargetAtTime(0.28 * duck, now, 0.14);
    }

    musicStepTimer -= dt;
    if (musicStepTimer <= 0) {
      musicStepTimer = cfg.tempo;
      const noteFreq = cfg.notes[musicStep % cfg.notes.length];
      const notePeak = themeKey === 'foundry' ? 0.042 : 0.055;
      playTone(noteFreq, cfg.tempo * 1.35, cfg.wave, notePeak, 0, musicGain);

      // Warm harmonic pad on bar downbeat
      if (musicStep % 4 === 0) {
        playTone(cfg.padFreq, cfg.tempo * 3.8, cfg.padWave, 0.045, 0, musicGain);
      }
      // Subtle forge anvil or crystal sparkle accent
      if (musicStep % 8 === 4 && (themeKey === 'crystal' || themeKey === 'celestial')) {
        playTone(noteFreq * 2, 0.45, 'sine', 0.02, 0.08, musicGain);
      } else if (musicStep % 4 === 2 && themeKey === 'foundry') {
        playTone(73.42, 0.25, 'triangle', 0.045, 0, musicGain);
      }
      musicStep = (musicStep + 1) % cfg.notes.length;
    }

    // Subtle biome ambient accents (forest chimes, crystal glints, ruins echoes, foundry embers)
    ambientAccentTimer -= dt;
    if (ambientAccentTimer <= 0) {
      ambientAccentTimer = 2.6 + Math.random() * 2.4;
      if (themeKey === 'forest') {
        playTone(1046.5 + Math.random() * 220, 0.28, 'sine', 0.016, 0, ambientGain);
      } else if (themeKey === 'crystal') {
        playTone(1480 + Math.random() * 320, 0.42, 'sine', 0.018, 0, ambientGain);
      } else if (themeKey === 'ruins') {
        playTone(220, 0.55, 'triangle', 0.02, 0, ambientGain);
      } else if (themeKey === 'foundry') {
        playTone(130 + Math.random() * 40, 0.16, 'sawtooth', 0.014, 0, ambientGain);
      } else if (themeKey === 'celestial') {
        playTone(1174.66, 0.65, 'sine', 0.018, 0, ambientGain);
      }
    }
  }

  function unlock() {
    ensureContext();
  }

  function playClick() {
    emitCue('ui_click');
    playTone(520, 0.07, 'triangle', 0.035, 0);
  }

  function playDetent(resonance) {
    const nowMs = performance.now();
    if (nowMs - lastDetentTime < 90) return;
    lastDetentTime = nowMs;

    const pitch = 240 + (resonance || 0) * 260;
    emitCue('aperture_detent', { resonance });
    playTone(pitch, 0.045, 'sine', 0.018, 0);
  }

  function playNearChime() {
    emitCue('near_alignment');
    playTone(587.33, 0.24, 'sine', 0.032, 0);
    playTone(880, 0.28, 'triangle', 0.022, 0.06);
  }

  function playCeramicBell(order) {
    emitCue('ceramic_bell', { order });
    const base = order === 1 ? 523.25 : order === 2 ? 659.25 : order === 3 ? 783.99 : 587.33;
    playTone(base, 0.42, 'sine', 0.042, 0);
    playTone(base * 2.01, 0.28, 'triangle', 0.018, 0.01);
  }

  function playMirrorFlip() {
    emitCue('mirror_flip');
    playTone(720, 0.09, 'triangle', 0.032, 0);
    playTone(1080, 0.12, 'sine', 0.022, 0.03);
  }

  function playSolveFanfare() {
    emitCue('puzzle_solved');
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i += 1) {
      playTone(notes[i], 0.55, 'sine', 0.04, i * 0.09);
      playTone(notes[i] * 1.5, 0.35, 'triangle', 0.015, i * 0.09 + 0.02);
    }
  }

  function playJump() {
    emitCue('player_jump');
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.12);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(sfxGain || ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function playLand(impact) {
    if (!canPlaySfx('land', 65)) return;
    const scale = Math.min(1, Math.max(0.25, impact || 0.4));
    emitCue('player_land', { impact: scale });
    playTone(135 + scale * 30, 0.08, 'sine', 0.022 * scale, 0);
  }

  function playCollectSymbol() {
    if (!canPlaySfx('collect', 40)) return;
    emitCue('collect_symbol');
    playTone(740, 0.16, 'sine', 0.036, 0);
    playTone(987.77, 0.24, 'triangle', 0.028, 0.06);
  }

  function playSwitch() {
    emitCue('switch_activate');
    playTone(330, 0.08, 'triangle', 0.035, 0);
    playTone(494, 0.14, 'sine', 0.03, 0.05);
  }

  function playCheckpoint() {
    emitCue('checkpoint_activate');
    playTone(440, 0.18, 'sine', 0.032, 0);
    playTone(659.25, 0.22, 'sine', 0.028, 0.07);
  }

  function playHurt() {
    emitCue('player_hurt');
    playTone(230, 0.12, 'sawtooth', 0.024, 0);
    playTone(165, 0.14, 'triangle', 0.024, 0.04);
  }

  function playHazardRespawn() {
    emitCue('hazard_respawn');
    playTone(210, 0.18, 'sawtooth', 0.022, 0);
    playTone(150, 0.22, 'triangle', 0.024, 0.07);
  }

  function playLocked() {
    emitCue('locked_tap');
    playTone(170, 0.09, 'triangle', 0.024, 0);
  }

  function playPowerAttack(skinId) {
    if (!canPlaySfx('attack', 55)) return;
    emitCue('power_attack', { skinId });
    if (skinId === 'ceramic') {
      playTone(460, 0.11, 'triangle', 0.024, 0);
      playTone(620, 0.1, 'sine', 0.018, 0.03);
    } else if (skinId === 'fire') {
      playTone(320, 0.16, 'sawtooth', 0.028, 0);
      playTone(480, 0.14, 'triangle', 0.022, 0.04);
    } else if (skinId === 'ice') {
      playTone(880, 0.14, 'sine', 0.028, 0);
      playTone(1174, 0.18, 'triangle', 0.02, 0.04);
    } else if (skinId === 'thunder') {
      playTone(960, 0.07, 'square', 0.018, 0);
      playTone(620, 0.12, 'sawtooth', 0.02, 0.03);
    } else if (skinId === 'shadow') {
      playTone(210, 0.2, 'triangle', 0.03, 0);
      playTone(145, 0.22, 'sine', 0.026, 0.05);
    } else if (skinId === 'nature') {
      playTone(540, 0.14, 'sine', 0.028, 0);
      playTone(720, 0.16, 'triangle', 0.022, 0.05);
    }
  }

  function playMonsterHit() {
    if (!canPlaySfx('monster_hit', 45)) return;
    emitCue('monster_hit');
    playTone(290, 0.09, 'triangle', 0.026, 0);
    playTone(190, 0.11, 'sine', 0.022, 0.03);
  }

  function playBossDefeat() {
    emitCue('boss_defeat');
    playTone(392.0, 0.2, 'triangle', 0.036, 0);
    playTone(523.25, 0.24, 'triangle', 0.036, 0.08);
    playTone(659.25, 0.3, 'sine', 0.034, 0.16);
    playTone(783.99, 0.42, 'sine', 0.032, 0.24);
  }

  function playEquipmentUnlock() {
    emitCue('equipment_unlocked');
    playTone(587.33, 0.15, 'sine', 0.034, 0);
    playTone(740.0, 0.16, 'sine', 0.034, 0.07);
    playTone(880.0, 0.26, 'triangle', 0.032, 0.14);
  }

  function playUnlockSkin() {
    emitCue('skin_unlocked');
    playTone(523.25, 0.14, 'sine', 0.034, 0);
    playTone(659.25, 0.16, 'sine', 0.034, 0.07);
    playTone(783.99, 0.24, 'triangle', 0.032, 0.14);
  }

  function onCue(callback) {
    if (typeof callback === 'function') {
      listeners.push(callback);
    }
  }

  function setMuted(isMuted) {
    muted = !!isMuted;
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, audioCtx.currentTime, 0.04);
    }
  }

  CeramicAperture.Audio = {
    unlock,
    update,
    playClick,
    playDetent,
    playNearChime,
    playCeramicBell,
    playMirrorFlip,
    playSolveFanfare,
    playJump,
    playLand,
    playCollectSymbol,
    playSwitch,
    playCheckpoint,
    playHurt,
    playHazardRespawn,
    playLocked,
    playPowerAttack,
    playMonsterHit,
    playBossDefeat,
    playEquipmentUnlock,
    playUnlockSkin,
    onCue,
    setMuted,
  };
})();
