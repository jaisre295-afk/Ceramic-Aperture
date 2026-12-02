/**
 * Reusable Golden Iris Aperture tuner logic for Ceramic Aperture.
 * Drives alignment rotation, focus openness, near-alignment resonance,
 * and solve confirmation for any in-world Iris Aperture mechanism.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function normalizeAngle(rad) {
    let a = rad % (Math.PI * 2);
    if (a > Math.PI) a -= Math.PI * 2;
    if (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function shortestAngleDiff(a, b) {
    return normalizeAngle(a - b);
  }

  function createApertureState(apDef) {
    const state = {
      id: apDef.id,
      x: apDef.x,
      y: apDef.y,
      label: apDef.label || 'Iris Seal',
      revealsIds: (apDef.revealsIds || []).slice(),
      unlocksGateIds: (apDef.unlocksGateIds || []).slice(),

      targetAngle: apDef.targetAngle,
      targetFocus: apDef.targetFocus,
      angleTolerance: apDef.angleTolerance || 0.24,
      focusTolerance: apDef.focusTolerance || 0.1,
      nearThreshold: apDef.nearThreshold || 0.68,
      holdDuration: apDef.holdDuration || 0.32,

      angle: apDef.initialAngle,
      displayAngle: apDef.initialAngle,
      focus: apDef.initialFocus,
      displayFocus: apDef.initialFocus,

      angleCloseness: 0,
      focusCloseness: 0,
      resonance: 0,
      isNear: false,
      wasNear: false,
      lockHoldTimer: 0,
      solved: false,
      solveTimer: 0,
    };

    evaluateResonance(state);
    return state;
  }

  function setAlignmentAngle(ap, angleRad) {
    if (!ap || ap.solved) return;
    ap.angle = normalizeAngle(angleRad);
  }

  function adjustAlignment(ap, deltaRad) {
    if (!ap || ap.solved) return;
    ap.angle = normalizeAngle(ap.angle + deltaRad);
  }

  function setFocus(ap, focusVal) {
    if (!ap || ap.solved) return;
    ap.focus = clamp(focusVal, 0.06, 0.94);
  }

  function adjustFocus(ap, deltaFocus) {
    if (!ap || ap.solved) return;
    ap.focus = clamp(ap.focus + deltaFocus, 0.06, 0.94);
  }

  function evaluateResonance(ap) {
    const angleDiff = Math.abs(shortestAngleDiff(ap.angle, ap.targetAngle));
    const focusDiff = Math.abs(ap.focus - ap.targetFocus);

    ap.angleCloseness = clamp(1 - angleDiff / 1.35, 0, 1);
    ap.focusCloseness = clamp(1 - focusDiff / 0.52, 0, 1);

    const combined = ap.angleCloseness * ap.focusCloseness;
    ap.resonance = ap.solved ? 1 : Math.pow(combined, 0.72);
    ap.isNear = !ap.solved && ap.resonance >= ap.nearThreshold;

    return angleDiff <= ap.angleTolerance && focusDiff <= ap.focusTolerance;
  }

  function updateAperture(ap, dt, onSolved) {
    if (!ap) return;

    const dampFactor = 1 - Math.exp(-15 * dt);
    const angleStep = shortestAngleDiff(ap.angle, ap.displayAngle);
    ap.displayAngle = normalizeAngle(ap.displayAngle + angleStep * dampFactor);
    ap.displayFocus += (ap.focus - ap.displayFocus) * dampFactor;

    if (ap.solved) {
      ap.solveTimer += dt;
      return;
    }

    const inWindow = evaluateResonance(ap);
    if (ap.isNear && !ap.wasNear && CeramicAperture.Audio) {
      CeramicAperture.Audio.playNearChime();
    }
    ap.wasNear = ap.isNear;

    if (inWindow) {
      ap.lockHoldTimer += dt;
      if (ap.lockHoldTimer >= ap.holdDuration) {
        ap.solved = true;
        ap.angle = ap.targetAngle;
        ap.focus = ap.targetFocus;
        ap.resonance = 1;
        ap.isNear = false;
        ap.solveTimer = 0;

        if (CeramicAperture.Audio) {
          CeramicAperture.Audio.playSolveFanfare();
        }
        if (typeof onSolved === 'function') {
          onSolved(ap);
        }
      }
    } else {
      ap.lockHoldTimer = Math.max(0, ap.lockHoldTimer - dt * 1.8);
    }
  }

  CeramicAperture.Puzzle = {
    shortestAngleDiff,
    createApertureState,
    setAlignmentAngle,
    adjustAlignment,
    setFocus,
    adjustFocus,
    evaluateResonance,
    updateAperture,
  };
})();
