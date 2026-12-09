/**
 * Sound-ready interaction feedback, adventure-style biome music, ambient soundscape,
 * and balanced SFX module for Ceramic Aperture.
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
  let sharedNoiseBuffer = null;

  let muted = false;
  let lastDetentTime = 0;
  let musicStep = 0;
  let musicStepTimer = 0;
  let ambientAccentTimer = 1.6;
  let currentThemeKey = '';
  let currentBossMode = false;
  const lastSfxMs = {};
  const listeners = [];

  function canPlaySfx(tag, minGapMs) {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = lastSfxMs[tag] || 0;
    if (nowMs - prev < minGapMs) return false;
    lastSfxMs[tag] = nowMs;
    return true;
  }

  // 16-step adventure phrases (null = musical rest for natural phrasing)
  const BIOME_MUSIC = {
    menu: {
      tempo: 0.36,
      wave: 'triangle',
      bassWave: 'sine',
      notes: [261.63, null, 329.63, 392.0, 523.25, null, 493.88, 392.0, 440.0, null, 392.0, 329.63, 293.66, null, 329.63, null],
      bass: [130.81, 130.81, 110.0, 110.0, 87.31, 87.31, 98.0, 98.0],
      ambientFreq: 420,
      ambientQ: 1.2,
      ambientVol: 0.13,
    },
    forest: {
      tempo: 0.32,
      wave: 'sine',
      bassWave: 'triangle',
      notes: [392.0, 440.0, 493.88, null, 587.33, 659.25, 587.33, null, 493.88, 587.33, 440.0, null, 392.0, 329.63, 392.0, null],
      bass: [196.0, 196.0, 146.83, 146.83, 164.81, 164.81, 130.81, 146.83],
      ambientFreq: 680,
      ambientQ: 1.4,
      ambientVol: 0.15,
    },
    crystal: {
      tempo: 0.3,
      wave: 'triangle',
      bassWave: 'sine',
      notes: [659.25, null, 830.61, 987.77, 1244.51, null, 987.77, 830.61, 739.99, null, 830.61, 659.25, 587.33, null, 659.25, null],
      bass: [164.81, 164.81, 123.47, 123.47, 146.83, 146.83, 123.47, 164.81],
      ambientFreq: 1400,
      ambientQ: 2.6,
      ambientVol: 0.13,
    },
    ruins: {
      tempo: 0.34,
      wave: 'triangle',
      bassWave: 'triangle',
      notes: [293.66, 349.23, 440.0, null, 466.16, 440.0, 349.23, null, 329.63, 349.23, 293.66, null, 261.63, 293.66, 329.63, null],
      bass: [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.0, 110.0],
      ambientFreq: 340,
      ambientQ: 2.0,
      ambientVol: 0.14,
    },
    foundry: {
      tempo: 0.28,
      wave: 'sawtooth',
      bassWave: 'triangle',
      notes: [220.0, null, 261.63, 246.94, 220.0, null, 329.63, 293.66, 220.0, 261.63, 293.66, null, 196.0, 220.0, 164.81, null],
      bass: [110.0, 110.0, 87.31, 87.31, 98.0, 98.0, 82.41, 98.0],
      ambientFreq: 185,
      ambientQ: 1.7,
      ambientVol: 0.17,
    },
    celestial: {
      tempo: 0.33,
      wave: 'sine',
      bassWave: 'sine',
      notes: [523.25, 659.25, 783.99, null, 987.77, 880.0, 783.99, null, 659.25, 783.99, 698.46, null, 587.33, 659.25, 523.25, null],
      bass: [174.61, 174.61, 130.81, 130.81, 146.83, 146.83, 196.0, 130.81],
      ambientFreq: 980,
      ambientQ: 2.2,
      ambientVol: 0.14,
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

  function getNoiseBuffer(ctx) {
    if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
      return sharedNoiseBuffer;
    }
    const bufferSize = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.045 * white) / 1.045;
      data[i] = lastOut * 1.85;
    }
    sharedNoiseBuffer = buffer;
    return buffer;
  }

  function initBuses(ctx) {
    if (masterGain) return;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.ratio.setValueAtTime(4.5, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.16, ctx.currentTime);
    compressor.connect(ctx.destination);

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(muted ? 0 : 0.9, ctx.currentTime);
    masterGain.connect(compressor);

    musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(0.26, ctx.currentTime);
    musicGain.connect(masterGain);

    ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.15, ctx.currentTime);
    ambientGain.connect(masterGain);

    sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(0.88, ctx.currentTime);
    sfxGain.connect(masterGain);
  }

  function startAmbientBed(ctx) {
    if (ambientStarted || !ambientGain) return;
    ambientStarted = true;
    try {
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      noise.loop = true;

      ambientFilter = ctx.createBiquadFilter();
      ambientFilter.type = 'bandpass';
      ambientFilter.frequency.setValueAtTime(480, ctx.currentTime);
      ambientFilter.Q.setValueAtTime(1.5, ctx.currentTime);

      ambientLfo = ctx.createOscillator();
      ambientLfo.type = 'sine';
      ambientLfo.frequency.setValueAtTime(0.15, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(95, ctx.currentTime);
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

  function playTone(freq, duration, type, gainPeak, delaySec, targetBus, endFreq) {
    const ctx = ensureContext();
    if (!ctx) return;

    const waveType = type || 'sine';
    const waveScale =
      waveType === 'square'
        ? 0.44
        : waveType === 'sawtooth'
          ? 0.54
          : waveType === 'triangle'
            ? 0.86
            : 1.0;

    const now = ctx.currentTime + (delaySec || 0);
    const dur = Math.max(0.035, duration || 0.08);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 20) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur * 0.92);
    }

    const peak = Math.max(0.0002, (gainPeak || 0.04) * waveScale);
    const attackEnd = now + Math.min(0.015, dur * 0.32);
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

  function playNoiseBurst(duration, filterFreq, q, filterType, gainPeak, delaySec, targetBus) {
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + (delaySec || 0);
      const dur = Math.max(0.03, duration || 0.1);
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 800, now);
      filter.Q.setValueAtTime(q || 1.2, now);

      const gain = ctx.createGain();
      const peak = Math.max(0.0002, gainPeak || 0.03);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(targetBus || sfxGain || ctx.destination);

      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      };

      src.start(now, Math.random() * 0.6, dur + 0.02);
    } catch {
      // Ignore if noise burst fails
    }
  }

  function update(scene, levelId, dt, transitionPhase, transitionAlpha, inBossFight) {
    if (muted || !audioCtx || audioCtx.state !== 'running') return;
    if (!ambientStarted) startAmbientBed(audioCtx);

    const themeKey = getThemeKeyForScene(scene, levelId);
    const bossMode = scene === 'PLAYING' && !!inBossFight;
    const cfg = BIOME_MUSIC[themeKey] || BIOME_MUSIC.menu;
    const now = audioCtx.currentTime;

    if (themeKey !== currentThemeKey) {
      currentThemeKey = themeKey;
      currentBossMode = bossMode;
      musicStep = 0;
      musicStepTimer = 0.22;
      if (musicGain) {
        musicGain.gain.setTargetAtTime(0.02, now, 0.08);
      }
      if (ambientFilter && ambientGain) {
        ambientFilter.frequency.setTargetAtTime(cfg.ambientFreq, now, 0.45);
        ambientFilter.Q.setTargetAtTime(cfg.ambientQ, now, 0.45);
        ambientGain.gain.setTargetAtTime(cfg.ambientVol, now, 0.45);
      }
    } else {
      if (bossMode !== currentBossMode) {
        currentBossMode = bossMode;
      }
      if (musicGain) {
        const duck = transitionPhase === 'out' ? 1 - (transitionAlpha || 0) * 0.72 : 1;
        const targetMusicGain = (bossMode ? 0.31 : 0.26) * duck;
        musicGain.gain.setTargetAtTime(targetMusicGain, now, 0.14);
      }
    }

    musicStepTimer -= dt;
    if (musicStepTimer <= 0) {
      const stepDur = bossMode ? cfg.tempo * 0.78 : cfg.tempo;
      musicStepTimer = stepDur;
      const stepIdx = musicStep % 16;
      const noteFreq = cfg.notes[stepIdx];

      if (noteFreq) {
        const notePeak = themeKey === 'foundry' ? 0.038 : 0.048;
        playTone(noteFreq, stepDur * 1.45, cfg.wave, notePeak, 0, musicGain);
        if (bossMode && stepIdx % 2 === 0) {
          playTone(noteFreq * 0.5, stepDur * 0.9, 'triangle', 0.03, 0, musicGain);
        }
      }

      // Warm bass progression every 2 steps (or driving octave pulse in boss fights)
      if (stepIdx % 2 === 0) {
        const bassFreq = cfg.bass[Math.floor(stepIdx / 2) % cfg.bass.length];
        playTone(bassFreq, stepDur * (bossMode ? 1.1 : 1.9), cfg.bassWave, bossMode ? 0.052 : 0.042, 0, musicGain);
      } else if (bossMode) {
        const bassFreq = cfg.bass[Math.floor(stepIdx / 2) % cfg.bass.length];
        playTone(bassFreq * 1.5, stepDur * 0.65, 'triangle', 0.022, 0, musicGain);
      }

      // Subtle rhythmic percussion / biome texture
      if (stepIdx % 4 === 0 && (themeKey === 'ruins' || themeKey === 'foundry' || bossMode)) {
        playTone(bossMode ? 78 : 92, 0.11, 'sine', bossMode ? 0.045 : 0.03, 0, musicGain, 48);
      } else if (stepIdx % 8 === 4 && (themeKey === 'crystal' || themeKey === 'celestial')) {
        if (noteFreq) playTone(noteFreq * 2, 0.36, 'sine', 0.016, 0.05, musicGain);
      }

      musicStep = (musicStep + 1) % 16;
    }

    // Biome ambient accents (forest chimes, crystal glints, ruins echoes, foundry embers, celestial swells)
    ambientAccentTimer -= dt;
    if (ambientAccentTimer <= 0) {
      ambientAccentTimer = 2.8 + Math.random() * 2.4;
      if (canPlaySfx('ambient_accent', 1200)) {
        if (themeKey === 'forest') {
          const base = 987.77 + Math.random() * 240;
          playTone(base, 0.24, 'sine', 0.014, 0, ambientGain);
          playTone(base * 1.25, 0.28, 'sine', 0.011, 0.11, ambientGain);
        } else if (themeKey === 'crystal') {
          playTone(1480 + Math.random() * 340, 0.42, 'sine', 0.016, 0, ambientGain);
        } else if (themeKey === 'ruins') {
          playTone(220, 0.55, 'triangle', 0.018, 0, ambientGain, 196);
        } else if (themeKey === 'foundry') {
          playNoiseBurst(0.12, 420 + Math.random() * 220, 2.2, 'bandpass', 0.018, 0, ambientGain);
        } else if (themeKey === 'celestial') {
          playTone(1174.66, 0.65, 'sine', 0.015, 0, ambientGain);
        }
      }
    }
  }

  function unlock() {
    ensureContext();
  }

  function playClick() {
    if (!canPlaySfx('ui_click', 35)) return;
    emitCue('ui_click');
    playTone(540, 0.06, 'triangle', 0.032, 0, sfxGain, 660);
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
    if (!canPlaySfx('near_chime', 180)) return;
    emitCue('near_alignment');
    playTone(587.33, 0.24, 'sine', 0.032, 0);
    playTone(880, 0.28, 'triangle', 0.022, 0.06);
  }

  function playCeramicBell(order) {
    if (!canPlaySfx('bell', 80)) return;
    emitCue('ceramic_bell', { order });
    const base = order === 1 ? 523.25 : order === 2 ? 659.25 : order === 3 ? 783.99 : 587.33;
    playTone(base, 0.45, 'sine', 0.044, 0);
    playTone(base * 2.01, 0.3, 'triangle', 0.018, 0.01);
  }

  function playMirrorFlip() {
    if (!canPlaySfx('mirror', 70)) return;
    emitCue('mirror_flip');
    playTone(740, 0.09, 'triangle', 0.03, 0);
    playTone(1108.73, 0.13, 'sine', 0.022, 0.03);
  }

  function playSolveFanfare() {
    if (!canPlaySfx('solve_fanfare', 250)) return;
    emitCue('puzzle_solved');
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i += 1) {
      playTone(notes[i], 0.55, 'sine', 0.04, i * 0.09);
      playTone(notes[i] * 1.5, 0.35, 'triangle', 0.015, i * 0.09 + 0.02);
    }
  }

  function playLevelComplete() {
    if (!canPlaySfx('level_complete', 500)) return;
    emitCue('level_complete');
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1174.66];
    for (let i = 0; i < notes.length; i += 1) {
      playTone(notes[i], 0.62, 'sine', 0.042, i * 0.085);
      playTone(notes[i] * 0.5, 0.5, 'triangle', 0.022, i * 0.085);
    }
  }

  function playJump() {
    if (!canPlaySfx('jump', 55)) return;
    emitCue('player_jump');
    playNoiseBurst(0.08, 950, 1.4, 'bandpass', 0.018, 0);
    playTone(230, 0.13, 'sine', 0.034, 0, sfxGain, 510);
    playTone(345, 0.09, 'triangle', 0.016, 0.01, sfxGain, 680);
  }

  function playLand(impact) {
    if (!canPlaySfx('land', 65)) return;
    const scale = Math.min(1, Math.max(0.25, impact || 0.4));
    emitCue('player_land', { impact: scale });
    playNoiseBurst(0.075, 290 + scale * 120, 1.1, 'lowpass', 0.03 * scale, 0);
    playTone(155 + scale * 25, 0.09, 'sine', 0.032 * scale, 0, sfxGain, 74);
  }

  function playCollectSymbol() {
    if (!canPlaySfx('collect', 45)) return;
    emitCue('collect_symbol');
    playTone(740, 0.16, 'sine', 0.036, 0);
    playTone(987.77, 0.24, 'triangle', 0.026, 0.055);
  }

  function playSwitch() {
    if (!canPlaySfx('switch', 80)) return;
    emitCue('switch_activate');
    playNoiseBurst(0.06, 620, 1.6, 'bandpass', 0.02, 0);
    playTone(330, 0.09, 'triangle', 0.034, 0);
    playTone(494, 0.15, 'sine', 0.03, 0.045);
  }

  function playCheckpoint() {
    if (!canPlaySfx('checkpoint', 150)) return;
    emitCue('checkpoint_activate');
    playTone(440, 0.18, 'sine', 0.034, 0);
    playTone(659.25, 0.24, 'sine', 0.03, 0.07);
    playTone(880, 0.28, 'triangle', 0.018, 0.13);
  }

  function playHurt() {
    if (!canPlaySfx('hurt', 140)) return;
    emitCue('player_hurt');
    playNoiseBurst(0.11, 520, 1.3, 'bandpass', 0.03, 0);
    playTone(230, 0.14, 'sawtooth', 0.026, 0, sfxGain, 110);
    playTone(155, 0.16, 'triangle', 0.026, 0.04, sfxGain, 90);
  }

  function playHazardRespawn() {
    if (!canPlaySfx('respawn', 200)) return;
    emitCue('hazard_respawn');
    playNoiseBurst(0.14, 420, 1.2, 'lowpass', 0.03, 0);
    playTone(210, 0.2, 'sawtooth', 0.024, 0, sfxGain, 115);
    playTone(145, 0.24, 'triangle', 0.024, 0.06, sfxGain, 82);
  }

  function playLocked() {
    if (!canPlaySfx('locked', 120)) return;
    emitCue('locked_tap');
    playTone(170, 0.09, 'triangle', 0.024, 0, sfxGain, 130);
  }

  function playPowerAttack(skinId) {
    if (!canPlaySfx('attack', 60)) return;
    emitCue('power_attack', { skinId });
    playNoiseBurst(0.09, 1100, 1.2, 'bandpass', 0.02, 0);
    if (skinId === 'ceramic') {
      playTone(480, 0.12, 'triangle', 0.028, 0, sfxGain, 680);
      playTone(660, 0.11, 'sine', 0.02, 0.03);
    } else if (skinId === 'fire') {
      playTone(340, 0.16, 'sawtooth', 0.028, 0, sfxGain, 540);
      playTone(220, 0.14, 'triangle', 0.022, 0.03);
    } else if (skinId === 'ice') {
      playTone(920, 0.14, 'sine', 0.028, 0, sfxGain, 1320);
      playTone(1240, 0.18, 'triangle', 0.02, 0.035);
    } else if (skinId === 'thunder') {
      playTone(980, 0.08, 'square', 0.02, 0, sfxGain, 520);
      playTone(620, 0.12, 'sawtooth', 0.022, 0.025, sfxGain, 340);
    } else if (skinId === 'shadow') {
      playTone(220, 0.2, 'triangle', 0.03, 0, sfxGain, 135);
      playTone(150, 0.22, 'sine', 0.026, 0.045);
    } else if (skinId === 'nature') {
      playTone(540, 0.14, 'sine', 0.028, 0, sfxGain, 760);
      playTone(720, 0.16, 'triangle', 0.022, 0.045);
    }
  }

  function playMonsterHit() {
    if (!canPlaySfx('monster_hit', 45)) return;
    emitCue('monster_hit');
    playNoiseBurst(0.07, 1650, 2.0, 'bandpass', 0.034, 0);
    playTone(280, 0.1, 'triangle', 0.03, 0, sfxGain, 125);
    playTone(185, 0.12, 'sine', 0.024, 0.025, sfxGain, 95);
  }

  function playBossAttack(kind) {
    if (!canPlaySfx('boss_attack', 130)) return;
    emitCue('boss_attack', { kind });
    if (kind === 'slam') {
      playNoiseBurst(0.16, 260, 1.0, 'lowpass', 0.045, 0);
      playTone(145, 0.22, 'triangle', 0.042, 0, sfxGain, 58);
    } else if (kind === 'dash') {
      playNoiseBurst(0.14, 720, 1.4, 'bandpass', 0.032, 0);
      playTone(180, 0.18, 'sawtooth', 0.028, 0, sfxGain, 320);
    } else {
      playTone(420, 0.13, 'triangle', 0.028, 0, sfxGain, 260);
      playTone(620, 0.11, 'sine', 0.02, 0.02, sfxGain, 390);
    }
  }

  function playBossDefeat() {
    if (!canPlaySfx('boss_defeat', 400)) return;
    emitCue('boss_defeat');
    playNoiseBurst(0.28, 820, 1.2, 'bandpass', 0.045, 0);
    playTone(150, 0.34, 'sawtooth', 0.036, 0, sfxGain, 62);
    playTone(392.0, 0.24, 'triangle', 0.038, 0.1);
    playTone(523.25, 0.28, 'triangle', 0.038, 0.18);
    playTone(659.25, 0.34, 'sine', 0.036, 0.26);
    playTone(783.99, 0.48, 'sine', 0.034, 0.34);
  }

  function playEquipmentUnlock() {
    if (!canPlaySfx('equip_unlock', 200)) return;
    emitCue('equipment_unlocked');
    playTone(587.33, 0.15, 'sine', 0.034, 0);
    playTone(740.0, 0.16, 'sine', 0.034, 0.07);
    playTone(880.0, 0.26, 'triangle', 0.032, 0.14);
  }

  function playUnlockSkin() {
    if (!canPlaySfx('skin_unlock', 200)) return;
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
    playLevelComplete,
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
    playBossAttack,
    playBossDefeat,
    playEquipmentUnlock,
    playUnlockSkin,
    onCue,
    setMuted,
  };
})();
