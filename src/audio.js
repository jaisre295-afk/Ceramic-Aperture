/**
 * Sound-ready interaction feedback module for Ceramic Aperture.
 * Uses native Web Audio API synthesis with zero external libraries and
 * gracefully no-ops if audio is unavailable or blocked.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  let audioCtx = null;
  let muted = false;
  let lastDetentTime = 0;
  const listeners = [];

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;

    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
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

  function playTone(freq, duration, type, gainPeak, delaySec) {
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak || 0.04), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function playCollectSymbol() {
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
  }

  CeramicAperture.Audio = {
    unlock,
    playClick,
    playDetent,
    playNearChime,
    playSolveFanfare,
    playJump,
    playCollectSymbol,
    playSwitch,
    playCheckpoint,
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
