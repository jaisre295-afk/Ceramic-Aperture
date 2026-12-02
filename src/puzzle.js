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

  const LEVEL_PUZZLE_PROFILES = [
    { tier: 1, label: 'VERY EASY', angleTol: 0.42, focusTol: 0.18, hold: 0.14, near: 0.50, drift: 0, coupled: 0, guideOpacity: 1.0, stepsTotal: 1, mechanicHint: 'WIDE SEAL \u00b7 ALIGN RING & FOCUS' },
    { tier: 2, label: 'VERY EASY', angleTol: 0.38, focusTol: 0.16, hold: 0.16, near: 0.54, drift: 0, coupled: 0, guideOpacity: 0.95, stepsTotal: 1, mechanicHint: 'STAIRWAY SEAL \u00b7 ALIGN RING & FOCUS' },
    { tier: 3, label: 'EASY', angleTol: 0.32, focusTol: 0.13, hold: 0.24, near: 0.60, drift: 0.04, coupled: 0, guideOpacity: 0.85, stepsTotal: 1, mechanicHint: 'LIGHT KILN DRIFT \u00b7 STEADY RING' },
    { tier: 4, label: 'EASY', angleTol: 0.29, focusTol: 0.12, hold: 0.28, near: 0.64, drift: 0.08, coupled: 0, guideOpacity: 0.78, stepsTotal: 1, mechanicHint: 'DUAL SEALS \u00b7 GENTLE FLUE DRIFT' },
    { tier: 5, label: 'MEDIUM', angleTol: 0.24, focusTol: 0.10, hold: 0.36, near: 0.68, drift: 0.06, coupled: 0.14, guideOpacity: 0.62, stepsTotal: 1, mechanicHint: 'COUPLED RING \u00b7 ALIGN THEN FINE-TUNE FOCUS' },
    { tier: 6, label: 'MEDIUM', angleTol: 0.21, focusTol: 0.09, hold: 0.42, near: 0.72, drift: 0.16, coupled: 0, guideOpacity: 0.55, stepsTotal: 1, mechanicHint: 'THERMAL PULL \u00b7 COUNTER RING DRIFT' },
    { tier: 7, label: 'HARD', angleTol: 0.175, focusTol: 0.078, hold: 0.46, near: 0.76, drift: 0.14, coupled: 0, guideOpacity: 0.38, stepsTotal: 2, mechanicHint: '2-STEP SEAL \u00b7 LOCK TWO HARMONICS' },
    { tier: 8, label: 'HARD', angleTol: 0.155, focusTol: 0.068, hold: 0.52, near: 0.79, drift: 0.21, coupled: 0.1, guideOpacity: 0.32, stepsTotal: 2, mechanicHint: '2-STEP COUPLED SEAL \u00b7 FOUNDRY DRIFT' },
    { tier: 9, label: 'CHALLENGING', angleTol: 0.135, focusTol: 0.060, hold: 0.58, near: 0.82, drift: 0.18, coupled: 0.12, guideOpacity: 0, stepsTotal: 2, mechanicHint: 'HIDDEN TARGET \u00b7 READ RESONANCE BARS (2 STEPS)' },
    { tier: 10, label: 'MASTER', angleTol: 0.12, focusTol: 0.052, hold: 0.64, near: 0.85, drift: 0.24, coupled: 0.16, guideOpacity: 0, stepsTotal: 3, mechanicHint: 'HIDDEN TARGET \u00b7 3-STEP MASTER RESONANCE' },
  ];

  function buildPuzzleSteps(apDef, stepsTotal) {
    if (stepsTotal <= 1) {
      return [{ angle: apDef.targetAngle, focus: apDef.targetFocus }];
    }
    if (stepsTotal === 2) {
      return [
        {
          angle: normalizeAngle(apDef.targetAngle + 1.85),
          focus: clamp(1 - apDef.targetFocus, 0.22, 0.82),
        },
        { angle: apDef.targetAngle, focus: apDef.targetFocus },
      ];
    }
    return [
      {
        angle: normalizeAngle(apDef.targetAngle + 2.05),
        focus: clamp(1 - apDef.targetFocus, 0.2, 0.82),
      },
      {
        angle: normalizeAngle(apDef.targetAngle - 1.55),
        focus: clamp(apDef.targetFocus > 0.5 ? apDef.targetFocus - 0.28 : apDef.targetFocus + 0.28, 0.2, 0.84),
      },
      { angle: apDef.targetAngle, focus: apDef.targetFocus },
    ];
  }

  function createApertureState(apDef, levelId) {
    const lvl = clamp(levelId || apDef.levelId || 1, 1, 10);
    const prof = LEVEL_PUZZLE_PROFILES[lvl - 1] || LEVEL_PUZZLE_PROFILES[0];
    const stepsTotal = apDef.stepsTotal || prof.stepsTotal;
    const steps = buildPuzzleSteps(apDef, stepsTotal);

    const state = {
      id: apDef.id,
      levelTier: lvl,
      difficultyLabel: prof.label,
      mechanicHint: prof.mechanicHint,
      x: apDef.x,
      y: apDef.y,
      label: apDef.label || 'Iris Seal',
      revealsIds: (apDef.revealsIds || []).slice(),
      unlocksGateIds: (apDef.unlocksGateIds || []).slice(),

      steps,
      stepsTotal,
      currentStep: 0,
      stepFlash: 0,

      targetAngle: steps[0].angle,
      targetFocus: steps[0].focus,
      angleTolerance: apDef.angleTolerance || prof.angleTol,
      focusTolerance: apDef.focusTolerance || prof.focusTol,
      nearThreshold: apDef.nearThreshold || prof.near,
      holdDuration: apDef.holdDuration || prof.hold,
      driftSpeed: prof.drift,
      coupledFactor: prof.coupled,
      guideOpacity: prof.guideOpacity,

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
    const nextAngle = normalizeAngle(angleRad);
    const delta = shortestAngleDiff(nextAngle, ap.angle);
    ap.angle = nextAngle;
    if (ap.coupledFactor > 0) {
      ap.focus = clamp(ap.focus + delta * ap.coupledFactor * 0.12, 0.06, 0.94);
    }
  }

  function adjustAlignment(ap, deltaRad) {
    if (!ap || ap.solved) return;
    setAlignmentAngle(ap, ap.angle + deltaRad);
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

  function updateAperture(ap, dt, onSolved, isInteracting) {
    if (!ap) return;

    if (ap.stepFlash > 0) {
      ap.stepFlash = Math.max(0, ap.stepFlash - dt);
    }

    // Gentle thermal drift on higher-tier levels when player is not actively gripping/locking
    if (!ap.solved && ap.driftSpeed > 0 && !isInteracting && ap.lockHoldTimer <= 0) {
      ap.angle = normalizeAngle(ap.angle + ap.driftSpeed * dt);
    }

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
        if (ap.currentStep < ap.stepsTotal - 1) {
          ap.currentStep += 1;
          ap.targetAngle = ap.steps[ap.currentStep].angle;
          ap.targetFocus = ap.steps[ap.currentStep].focus;
          ap.lockHoldTimer = 0;
          ap.wasNear = false;
          ap.stepFlash = 0.55;
          evaluateResonance(ap);
          if (CeramicAperture.Audio) {
            CeramicAperture.Audio.playCheckpoint();
          }
          return;
        }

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
      ap.lockHoldTimer = Math.max(0, ap.lockHoldTimer - dt * 0.85);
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
