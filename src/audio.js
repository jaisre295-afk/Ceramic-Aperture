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
  let sfxGain = null;
  let sharedNoiseBuffer = null;

  let muted = false;
  let musicMuted = false;
  let musicVolume = 0.75;
  let sfxMuted = false;
  let sfxVolume = 0.85;
  let lastDetentTime = 0;
  let musicStep = 0;
  let musicStepTimer = 0;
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

  // Original 32-step cheerful, energetic adventure-platformer themes (null = rest)
  const BIOME_MUSIC = {
    menu: {
      tempo: 0.175,
      wave: 'triangle',
      bassWave: 'triangle',
      notes: [
        392.0, null, 523.25, 587.33, 659.25, null, 587.33, 523.25,
        440.0, null, 523.25, 659.25, 587.33, null, null, null,
        392.0, null, 523.25, 659.25, 783.99, null, 659.25, 587.33,
        523.25, 493.88, 440.0, 493.88, 523.25, null, null, null,
      ],
      bass: [130.81, 196.0, 146.83, 196.0, 110.0, 164.81, 130.81, 196.0],
      ambientFreq: 420,
      ambientQ: 1.2,
      ambientVol: 0.11,
    },
    forest: {
      tempo: 0.16,
      wave: 'triangle',
      bassWave: 'triangle',
      notes: [
        392.0, 493.88, 587.33, null, 783.99, null, 659.25, 587.33,
        659.25, 587.33, 493.88, null, 587.33, null, 440.0, null,
        392.0, 493.88, 587.33, null, 783.99, 880.0, 783.99, 659.25,
        587.33, 659.25, 783.99, null, 587.33, null, 392.0, null,
      ],
      bass: [196.0, 293.66, 164.81, 246.94, 146.83, 220.0, 196.0, 146.83],
      ambientFreq: 680,
      ambientQ: 1.4,
      ambientVol: 0.12,
    },
    crystal: {
      tempo: 0.155,
      wave: 'sine',
      bassWave: 'triangle',
      notes: [
        659.25, null, 830.61, 987.77, 1318.51, null, 1174.66, 987.77,
        830.61, 987.77, 830.61, null, 739.99, null, 659.25, null,
        659.25, 830.61, 987.77, null, 1318.51, 1479.98, 1318.51, 987.77,
        880.0, 987.77, 1174.66, null, 987.77, null, 659.25, null,
      ],
      bass: [164.81, 246.94, 146.83, 220.0, 123.47, 185.0, 164.81, 246.94],
      ambientFreq: 1400,
      ambientQ: 2.6,
      ambientVol: 0.1,
    },
    ruins: {
      tempo: 0.165,
      wave: 'triangle',
      bassWave: 'triangle',
      notes: [
        440.0, 523.25, 587.33, null, 659.25, 587.33, 523.25, 440.0,
        392.0, 440.0, 523.25, null, 440.0, null, 329.63, null,
        440.0, 523.25, 587.33, 659.25, 783.99, null, 659.25, 587.33,
        523.25, 587.33, 493.88, null, 440.0, null, null, null,
      ],
      bass: [146.83, 220.0, 130.81, 196.0, 116.54, 174.61, 146.83, 220.0],
      ambientFreq: 340,
      ambientQ: 2.0,
      ambientVol: 0.11,
    },
    foundry: {
      tempo: 0.155,
      wave: 'triangle',
      bassWave: 'triangle',
      notes: [
        293.66, 392.0, 440.0, null, 523.25, 493.88, 440.0, 392.0,
        329.63, 392.0, 440.0, null, 349.23, null, 293.66, null,
        293.66, 392.0, 440.0, 523.25, 587.33, null, 523.25, 440.0,
        392.0, 440.0, 329.63, null, 293.66, null, null, null,
      ],
      bass: [146.83, 220.0, 130.81, 196.0, 110.0, 164.81, 146.83, 220.0],
    },
    celestial: {
      tempo: 0.16,
      wave: 'triangle',
      bassWave: 'sine',
      notes: [
        523.25, 659.25, 783.99, null, 1046.5, null, 987.77, 783.99,
        880.0, 783.99, 659.25, null, 783.99, null, 587.33, null,
        523.25, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1046.5, 880.0,
        783.99, 880.0, 987.77, null, 1046.5, null, null, null,
      ],
      bass: [174.61, 261.63, 196.0, 293.66, 146.83, 220.0, 174.61, 196.0],
      ambientFreq: 980,
      ambientQ: 2.2,
      ambientVol: 0.11,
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
    musicGain.gain.setValueAtTime(musicMuted ? 0 : 0.36 * musicVolume, ctx.currentTime);
    musicGain.connect(masterGain);

    sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(sfxMuted ? 0 : 0.85 * sfxVolume, ctx.currentTime);
    sfxGain.connect(masterGain);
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
    if (!ctx || ctx.state !== 'running') return;

    try {
      const safeFreq = Math.max(20, Number(freq) || 440);
      const waveType = type || 'sine';
      const waveScale =
        waveType === 'square'
          ? 0.44
          : waveType === 'sawtooth'
            ? 0.54
            : waveType === 'triangle'
              ? 0.86
              : 1.0;

      const now = ctx.currentTime + Math.max(0, delaySec || 0);
      const dur = Math.max(0.035, duration || 0.08);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = waveType;
      osc.frequency.setValueAtTime(safeFreq, now);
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
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  function playNoiseBurst(duration, filterFreq, q, filterType, gainPeak, delaySec, targetBus) {
    const ctx = ensureContext();
    if (!ctx || ctx.state !== 'running') return;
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

    const themeKey = getThemeKeyForScene(scene, levelId);
    const bossMode = scene === 'PLAYING' && !!inBossFight;
    const cfg = BIOME_MUSIC[themeKey] || BIOME_MUSIC.menu;
    const now = audioCtx.currentTime;

    if (themeKey !== currentThemeKey) {
      currentThemeKey = themeKey;
      currentBossMode = bossMode;
      musicStep = 0;
      musicStepTimer = 0.16;
      if (musicGain) {
        musicGain.gain.setTargetAtTime(0.01, now, 0.07);
      }
    } else {
      if (bossMode !== currentBossMode) {
        currentBossMode = bossMode;
      }
      if (musicGain) {
        const duck = transitionPhase === 'out' ? 1 - (transitionAlpha || 0) * 0.72 : 1;
        const targetMusicGain = musicMuted ? 0 : (bossMode ? 0.4 : 0.36) * musicVolume * duck;
        musicGain.gain.setTargetAtTime(targetMusicGain, now, 0.1);
      }
    }

    musicStepTimer -= dt;
    if (musicStepTimer <= 0) {
      const stepDur = bossMode ? cfg.tempo * 0.84 : cfg.tempo;
      musicStepTimer = stepDur;
      const stepIdx = musicStep % 32;
      const noteFreq = cfg.notes[stepIdx];

      if (!musicMuted && musicVolume > 0.01) {
        if (noteFreq) {
          const nextIsRest = cfg.notes[(stepIdx + 1) % 32] === null;
          const noteDur = nextIsRest ? stepDur * 1.45 : stepDur * 0.88;
          // Bright marimba/flute lead melody + clean octave sparkle
          playTone(noteFreq, noteDur, cfg.wave, 0.24, 0, musicGain);
          playTone(noteFreq * 2, noteDur * 0.72, 'sine', 0.065, 0, musicGain);
          if (stepIdx % 8 === 4 && (themeKey === 'crystal' || themeKey === 'celestial' || themeKey === 'forest')) {
            playTone(noteFreq * 1.5, stepDur * 0.8, 'sine', 0.08, 0.02, musicGain);
          }
        }

        // Bouncy alternating root / fifth platformer bassline
        if (stepIdx % 2 === 0) {
          const bassFreq = cfg.bass[Math.floor(stepIdx / 4) % cfg.bass.length];
          const isFifth = stepIdx % 4 === 2;
          const bFreq = isFifth ? bassFreq * 1.5 : bassFreq;
          playTone(bFreq, stepDur * (bossMode ? 0.82 : 1.05), cfg.bassWave, bossMode ? 0.22 : 0.19, 0, musicGain);
        } else if (bossMode) {
          const bassFreq = cfg.bass[Math.floor(stepIdx / 4) % cfg.bass.length];
          playTone(bassFreq * 2, stepDur * 0.5, 'triangle', 0.08, 0, musicGain);
        }

        // Crisp, clean adventure-platformer percussion (punchy kick + light shaker tick)
        const beatMod = stepIdx % 8;
        if (beatMod === 0 || beatMod === 4) {
          playTone(bossMode ? 115 : 128, 0.075, 'sine', bossMode ? 0.2 : 0.16, 0, musicGain, 52);
        } else if (beatMod === 2 || beatMod === 6) {
          playNoiseBurst(0.036, 2200, 1.5, 'bandpass', bossMode ? 0.065 : 0.05, 0, musicGain);
        } else if (stepIdx % 2 === 1) {
          playNoiseBurst(0.018, 4200, 2.2, 'highpass', 0.028, 0, musicGain);
        }
      }

      musicStep = (musicStep + 1) % 32;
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
    playNoiseBurst(0.085, 1350, 1.3, 'bandpass', 0.045, 0);
    if (skinId === 'ceramic') {
      playTone(520, 0.11, 'triangle', 0.065, 0, sfxGain, 760);
      playTone(780, 0.1, 'sine', 0.035, 0.025, sfxGain);
    } else if (skinId === 'fire') {
      playTone(340, 0.15, 'sawtooth', 0.058, 0, sfxGain, 560);
      playTone(220, 0.14, 'triangle', 0.045, 0.025, sfxGain);
    } else if (skinId === 'ice') {
      playTone(940, 0.13, 'sine', 0.06, 0, sfxGain, 1380);
      playTone(1320, 0.16, 'triangle', 0.038, 0.03, sfxGain);
    } else if (skinId === 'thunder') {
      playTone(980, 0.08, 'square', 0.042, 0, sfxGain, 520);
      playTone(620, 0.12, 'sawtooth', 0.045, 0.025, sfxGain, 340);
    } else if (skinId === 'shadow') {
      playTone(230, 0.19, 'triangle', 0.065, 0, sfxGain, 135);
      playTone(155, 0.21, 'sine', 0.05, 0.04, sfxGain);
    } else if (skinId === 'nature') {
      playTone(560, 0.13, 'sine', 0.06, 0, sfxGain, 800);
      playTone(740, 0.15, 'triangle', 0.042, 0.04, sfxGain);
    }
  }

  function playMonsterHit() {
    if (!canPlaySfx('monster_hit', 45)) return;
    emitCue('monster_hit');
    playNoiseBurst(0.065, 1950, 2.2, 'bandpass', 0.065, 0);
    playTone(310, 0.09, 'triangle', 0.07, 0, sfxGain, 130);
    playTone(920, 0.055, 'sine', 0.028, 0.01, sfxGain, 680);
  }

  function playMonsterDefeat() {
    if (!canPlaySfx('monster_defeat', 55)) return;
    emitCue('monster_defeat');
    playNoiseBurst(0.11, 2400, 1.8, 'bandpass', 0.075, 0);
    playNoiseBurst(0.13, 1450, 1.4, 'bandpass', 0.055, 0.04);
    playTone(195, 0.14, 'triangle', 0.075, 0, sfxGain, 76);
    playTone(659.25, 0.15, 'sine', 0.055, 0.04, sfxGain);
    playTone(987.77, 0.22, 'sine', 0.05, 0.1, sfxGain);
  }

  function playBossHit() {
    if (!canPlaySfx('boss_hit', 55)) return;
    emitCue('boss_hit');
    playNoiseBurst(0.09, 1250, 1.6, 'bandpass', 0.07, 0);
    playTone(175, 0.16, 'triangle', 0.09, 0, sfxGain, 72);
    playTone(392.0, 0.13, 'sine', 0.045, 0.015, sfxGain, 293.66);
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
    playNoiseBurst(0.28, 1650, 1.3, 'bandpass', 0.085, 0);
    playNoiseBurst(0.24, 920, 1.1, 'bandpass', 0.065, 0.08);
    playTone(155, 0.36, 'triangle', 0.095, 0, sfxGain, 48);
    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < fanfare.length; i += 1) {
      playTone(fanfare[i], 0.34 + i * 0.05, 'triangle', 0.07, 0.12 + i * 0.085, sfxGain);
      playTone(fanfare[i] * 1.5, 0.24, 'sine', 0.03, 0.13 + i * 0.085, sfxGain);
    }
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
    if (!muted) {
      ensureContext();
    }
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, audioCtx.currentTime, 0.04);
    }
  }

  function setMusicMuted(isMusicMuted) {
    musicMuted = !!isMusicMuted;
    if (musicGain && audioCtx) {
      const target = musicMuted ? 0 : (currentBossMode ? 0.4 : 0.36) * musicVolume;
      musicGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.05);
    }
  }

  function setMusicVolume(vol) {
    const num = Number(vol);
    musicVolume = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0.75;
    if (musicGain && audioCtx) {
      const target = musicMuted ? 0 : (currentBossMode ? 0.4 : 0.36) * musicVolume;
      musicGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.05);
    }
  }

  function setSfxMuted(isSfxMuted) {
    sfxMuted = !!isSfxMuted;
    if (sfxGain && audioCtx) {
      sfxGain.gain.setTargetAtTime(sfxMuted ? 0 : 0.85 * sfxVolume, audioCtx.currentTime, 0.04);
    }
  }

  function setSfxVolume(vol) {
    const num = Number(vol);
    sfxVolume = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0.85;
    if (sfxGain && audioCtx) {
      sfxGain.gain.setTargetAtTime(sfxMuted ? 0 : 0.85 * sfxVolume, audioCtx.currentTime, 0.04);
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
    playMonsterDefeat,
    playBossHit,
    playBossAttack,
    playBossDefeat,
    playEquipmentUnlock,
    playUnlockSkin,
    onCue,
    setMuted,
    setMusicMuted,
    setMusicVolume,
    setSfxMuted,
    setSfxVolume,
  };
})();
