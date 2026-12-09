/**
 * Input handling module for Ceramic Aperture.
 * Supports MENU, LEVEL_SELECT, side-scrolling platformer movement/jumping,
 * and interactive Golden Iris Aperture tuning via mouse, touch, wheel, and keyboard.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  function isPointInControl(x, y, control) {
    if (!control) return false;
    if (control.type === 'circle') {
      return Math.hypot(x - control.cx, y - control.cy) <= control.radius;
    }
    return (
      x >= control.x &&
      x <= control.x + control.width &&
      y >= control.y &&
      y <= control.y + control.height
    );
  }

  function findHitControl(controls, x, y) {
    const keys = Object.keys(controls);
    for (let i = 0; i < keys.length; i += 1) {
      const id = keys[i];
      if (isPointInControl(x, y, controls[id])) {
        return id;
      }
    }
    return null;
  }

  function attachInput(canvas, state) {
    const GameState = CeramicAperture.GameState;
    const Puzzle = CeramicAperture.Puzzle;
    const Platformer = CeramicAperture.Platformer;
    const Audio = CeramicAperture.Audio;
    const { SCENES } = GameState;

    let dragStartPointerAngle = 0;
    let dragStartPuzzleAngle = 0;

    function getActiveAperture() {
      const world = state.platformer;
      if (!world || !world.activeApertureId) return null;
      return world.apertures.find((a) => a.id === world.activeApertureId) || null;
    }

    function getCanvasPoint(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      return {
        x,
        y,
        normX: (x / width) * 2 - 1,
        normY: (y / height) * 2 - 1,
      };
    }

    function updateCursor(hitId) {
      if (state.ui.activeDragId === 'irisDial' || state.ui.activeDragId === 'focusSlider') {
        canvas.style.cursor = 'grabbing';
        return;
      }
      if (hitId === 'irisDial' || hitId === 'focusSlider') {
        canvas.style.cursor = 'grab';
      } else if (hitId && hitId.startsWith('level_')) {
        const levelId = parseInt(hitId.slice(6), 10);
        const unlocked = CeramicAperture.Levels.isLevelUnlocked(
          levelId,
          state.progression.highestUnlockedLevel
        );
        canvas.style.cursor = unlocked ? 'pointer' : 'not-allowed';
      } else if (hitId && hitId.startsWith('skin_')) {
        const skinId = hitId.slice(5);
        const usable = GameState.isSkinUnlocked(state, skinId) || GameState.canUnlockSkin(state, skinId);
        canvas.style.cursor = usable ? 'pointer' : 'not-allowed';
      } else if (hitId === 'powerAttack') {
        const skin = CeramicAperture.Levels.getSkinById(state.progression.selectedSkin);
        const ready = skin && GameState.isSkinUnlocked(state, skin.id);
        canvas.style.cursor = ready ? 'pointer' : 'not-allowed';
      } else if (hitId) {
        canvas.style.cursor = 'pointer';
      } else {
        canvas.style.cursor = 'default';
      }
    }

    function updateHover(x, y) {
      if (state.transitionPhase !== 'idle') {
        state.ui.hoveredId = null;
        canvas.style.cursor = 'default';
        return;
      }
      const hitId = findHitControl(state.ui.controls, x, y);
      state.ui.hoveredId = hitId;
      updateCursor(hitId);
    }

    function applyFocusSliderDrag(x) {
      const slider = state.ui.controls.focusSlider;
      const ap = getActiveAperture();
      if (!slider || !ap || ap.solved) return;
      const ratio = (x - slider.trackX) / Math.max(1, slider.trackWidth);
      Puzzle.setFocus(ap, 0.06 + Math.min(Math.max(ratio, 0), 1) * 0.88);
      if (Audio) Audio.playDetent(ap.resonance);
    }

    function applyIrisDialDrag(x, y) {
      const dial = state.ui.controls.irisDial;
      const ap = getActiveAperture();
      if (!dial || !ap || ap.solved) return;
      const pointerAngle = Math.atan2(y - dial.cy, x - dial.cx);
      const delta = Puzzle.shortestAngleDiff(pointerAngle, dragStartPointerAngle);
      Puzzle.setAlignmentAngle(ap, dragStartPuzzleAngle + delta);
      if (Audio) Audio.playDetent(ap.resonance);
    }

    function triggerControl(controlId) {
      if (Audio) Audio.unlock();

      if (state.scene === SCENES.MENU) {
        if (controlId === 'play') {
          if (Audio) Audio.playClick();
          GameState.startPlay(state);
        } else if (controlId === 'levels') {
          if (Audio) Audio.playClick();
          GameState.openLevelSelect(state);
        } else if (controlId === 'skins') {
          if (Audio) Audio.playClick();
          GameState.openSkinSelect(state);
        } else if (controlId === 'mute') {
          GameState.toggleMute(state);
          if (Audio) Audio.playClick();
        } else if (controlId === 'musicMute') {
          GameState.toggleMusicMute(state);
          if (Audio) Audio.playClick();
        } else if (controlId === 'musicVolDown') {
          GameState.adjustMusicVolume(state, -0.15);
          if (Audio) Audio.playClick();
        } else if (controlId === 'musicVolUp') {
          GameState.adjustMusicVolume(state, 0.15);
          if (Audio) Audio.playClick();
        } else if (controlId === 'sfxMute') {
          GameState.toggleSfxMute(state);
          if (Audio) Audio.playClick();
        } else if (controlId === 'sfxVolDown') {
          GameState.adjustSfxVolume(state, -0.15);
          if (Audio) Audio.playClick();
        } else if (controlId === 'sfxVolUp') {
          GameState.adjustSfxVolume(state, 0.15);
          if (Audio) Audio.playClick();
        }
        return;
      }

      if (state.scene === SCENES.LEVEL_SELECT) {
        if (controlId === 'mute') {
          GameState.toggleMute(state);
          if (Audio) Audio.playClick();
          return;
        }
        if (controlId === 'back') {
          if (Audio) Audio.playClick();
          GameState.returnToMenu(state);
          return;
        }
        if (controlId === 'skins') {
          if (Audio) Audio.playClick();
          GameState.openSkinSelect(state);
          return;
        }
        if (controlId && controlId.startsWith('level_')) {
          const levelId = parseInt(controlId.slice(6), 10);
          const started = GameState.selectAndStartLevel(state, levelId);
          if (Audio) {
            if (started) Audio.playClick();
            else Audio.playLocked();
          }
        }
        return;
      }

      if (state.scene === SCENES.SKIN_SELECT) {
        if (controlId === 'back') {
          if (Audio) Audio.playClick();
          GameState.returnToMenu(state);
          return;
        }
        if (controlId && controlId.startsWith('skin_')) {
          const skinId = controlId.slice(5);
          const result = GameState.selectOrUnlockSkin(state, skinId);
          if (Audio) {
            if (result.ok && result.action === 'unlocked') Audio.playUnlockSkin();
            else if (result.ok) Audio.playClick();
            else Audio.playLocked();
          }
        }
        return;
      }

      if (state.scene === SCENES.PLAYING) {
        if (controlId === 'menu') {
          if (Audio) Audio.playClick();
          GameState.returnToMenu(state);
        } else if (controlId === 'pause') {
          if (Audio) Audio.playClick();
          GameState.togglePause(state);
        } else if (controlId === 'resume') {
          if (Audio) Audio.playClick();
          GameState.setPaused(state, false);
        } else if (controlId === 'mute') {
          GameState.toggleMute(state);
          if (Audio) Audio.playClick();
        } else if (controlId === 'musicMute') {
          GameState.toggleMusicMute(state);
          if (Audio) Audio.playClick();
        } else if (controlId === 'musicVolDown') {
          GameState.adjustMusicVolume(state, -0.15);
          if (Audio) Audio.playClick();
        } else if (controlId === 'musicVolUp') {
          GameState.adjustMusicVolume(state, 0.15);
          if (Audio) Audio.playClick();
        } else if (controlId === 'sfxMute') {
          GameState.toggleSfxMute(state);
          if (Audio) Audio.playClick();
        } else if (controlId === 'sfxVolDown') {
          GameState.adjustSfxVolume(state, -0.15);
          if (Audio) Audio.playClick();
        } else if (controlId === 'sfxVolUp') {
          GameState.adjustSfxVolume(state, 0.15);
          if (Audio) Audio.playClick();
        } else if (controlId === 'levels') {
          if (Audio) Audio.playClick();
          GameState.openLevelSelect(state);
        } else if (controlId === 'retry') {
          if (Audio) Audio.playClick();
          GameState.retryCurrentLevel(state);
        } else if (controlId === 'nextLevel') {
          if (Audio) Audio.playClick();
          GameState.goToNextLevel(state);
        } else if (controlId === 'powerAttack') {
          Platformer.triggerSpecialPower(state);
        } else if (controlId === 'closeTuner') {
          if (Audio) Audio.playClick();
          Platformer.closeApertureTuner(state.platformer, true);
        } else if (controlId && controlId.startsWith('aperture_')) {
          const apId = controlId.slice(9);
          if (Platformer.openApertureTuner(state.platformer, apId)) {
            if (Audio) Audio.playClick();
          }
        }
      }
    }

    function onPointerMove(event) {
      const pt = getCanvasPoint(event.clientX, event.clientY);
      state.pointer.x = pt.x;
      state.pointer.y = pt.y;
      state.pointer.normX = pt.normX;
      state.pointer.normY = pt.normY;
      state.pointer.hasMoved = true;

      if (state.transitionPhase === 'idle' && state.scene === SCENES.PLAYING && state.ui.activeDragId) {
        if (state.ui.activeDragId === 'irisDial') {
          applyIrisDialDrag(pt.x, pt.y);
        } else if (state.ui.activeDragId === 'focusSlider') {
          applyFocusSliderDrag(pt.x);
        }
        updateCursor(state.ui.activeDragId);
        return;
      }

      updateHover(pt.x, pt.y);
    }

    function onPointerDown(event) {
      if (event.button !== undefined && event.button !== 0) {
        return;
      }
      if (Audio) Audio.unlock();
      canvas.focus({ preventScroll: true });

      const pt = getCanvasPoint(event.clientX, event.clientY);
      state.pointer.x = pt.x;
      state.pointer.y = pt.y;
      state.pointer.normX = pt.normX;
      state.pointer.normY = pt.normY;
      state.pointer.isDown = true;
      state.pointer.hasMoved = true;

      if (state.transitionPhase !== 'idle') return;
      const hitId = findHitControl(state.ui.controls, pt.x, pt.y);
      state.ui.hoveredId = hitId;
      state.ui.pressedId = hitId;

      if (state.scene === SCENES.PLAYING) {
        const ap = getActiveAperture();
        if (hitId === 'powerAttack') {
          state.controls.attack = true;
          Platformer.triggerSpecialPower(state);
        } else if (ap && !ap.solved) {
          if (hitId === 'irisDial') {
            const dial = state.ui.controls.irisDial;
            state.ui.activeDragId = 'irisDial';
            dragStartPointerAngle = Math.atan2(pt.y - dial.cy, pt.x - dial.cx);
            dragStartPuzzleAngle = ap.angle;
            updateCursor('irisDial');
          } else if (hitId === 'focusSlider') {
            state.ui.activeDragId = 'focusSlider';
            applyFocusSliderDrag(pt.x);
            updateCursor('focusSlider');
          }
        }
      }
    }

    function onPointerUp(event) {
      const pt = getCanvasPoint(event.clientX, event.clientY);
      state.pointer.x = pt.x;
      state.pointer.y = pt.y;
      state.pointer.isDown = false;
      state.controls.attack = false;

      const wasDragging = state.ui.activeDragId;
      state.ui.activeDragId = null;

      const hitId = findHitControl(state.ui.controls, pt.x, pt.y);
      const wasPressed = state.ui.pressedId;
      state.ui.pressedId = null;

      if (!wasDragging && state.transitionPhase === 'idle' && wasPressed && hitId === wasPressed && hitId !== 'powerAttack') {
        triggerControl(hitId);
      }
      updateHover(pt.x, pt.y);
    }

    function onPointerLeave() {
      state.pointer.isDown = false;
      state.controls.attack = false;
      state.ui.hoveredId = null;
      state.ui.pressedId = null;
      state.ui.activeDragId = null;
      canvas.style.cursor = 'default';
    }

    function onWheel(event) {
      if (state.transitionPhase !== 'idle' || state.scene !== SCENES.PLAYING) return;
      const ap = getActiveAperture();
      if (!ap || ap.solved) return;
      event.preventDefault();
      if (Audio) Audio.unlock();

      const step = -Math.sign(event.deltaY) * 0.045;
      Puzzle.adjustFocus(ap, step);
      if (Audio) Audio.playDetent(ap.resonance);
    }

    function onKeyDown(event) {
      if (state.transitionPhase !== 'idle') return;
      if (Audio) Audio.unlock();

      if (state.scene === SCENES.MENU) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (Audio) Audio.playClick();
          GameState.startPlay(state);
        }
        return;
      }

      if (state.scene === SCENES.LEVEL_SELECT || state.scene === SCENES.SKIN_SELECT) {
        if (event.key === 'Escape') {
          event.preventDefault();
          if (Audio) Audio.playClick();
          GameState.returnToMenu(state);
        }
        return;
      }

      if (state.scene !== SCENES.PLAYING || !state.platformer) return;

      const world = state.platformer;
      const activeAp = getActiveAperture();

      if ((event.key === 'Escape' || event.key === 'p' || event.key === 'P') && !event.repeat) {
        event.preventDefault();
        if (Audio) Audio.playClick();
        if (activeAp && event.key === 'Escape') {
          Platformer.closeApertureTuner(world, true);
        } else {
          GameState.togglePause(state);
        }
        return;
      }

      if ((event.key === 'r' || event.key === 'R') && !event.repeat) {
        event.preventDefault();
        if (Audio) Audio.playClick();
        GameState.retryCurrentLevel(state);
        return;
      }

      if ((event.key === 'm' || event.key === 'M') && !event.repeat) {
        event.preventDefault();
        GameState.toggleMusicMute(state);
        if (Audio) Audio.playClick();
        return;
      }

      if (state.paused) return;

      if (event.key === 'e' || event.key === 'E') {
        event.preventDefault();
        if (activeAp) {
          if (Audio) Audio.playClick();
          Platformer.closeApertureTuner(world, true);
        } else if (Platformer.interactNearby && Platformer.interactNearby(world)) {
          return;
        } else if (world.nearbyApertureId) {
          if (Audio) Audio.playClick();
          Platformer.openApertureTuner(world, world.nearbyApertureId);
        }
        return;
      }

      // Dedicated keyboard Iris tuning controls (keeps WASD / Arrows free for walking away)
      if (activeAp && !activeAp.solved) {
        if (event.key === 'j' || event.key === 'J' || event.key === 'q' || event.key === 'Q') {
          event.preventDefault();
          Puzzle.adjustAlignment(activeAp, -0.09);
          if (Audio) Audio.playDetent(activeAp.resonance);
          return;
        }
        if (event.key === 'l' || event.key === 'L' || event.key === ']') {
          event.preventDefault();
          Puzzle.adjustAlignment(activeAp, 0.09);
          if (Audio) Audio.playDetent(activeAp.resonance);
          return;
        }
        if (event.key === 'i' || event.key === 'I') {
          event.preventDefault();
          Puzzle.adjustFocus(activeAp, 0.045);
          if (Audio) Audio.playDetent(activeAp.resonance);
          return;
        }
        if (event.key === 'k' || event.key === 'K' || event.key === 's' || event.key === 'S' || event.key === 'ArrowDown') {
          event.preventDefault();
          Puzzle.adjustFocus(activeAp, -0.045);
          if (Audio) Audio.playDetent(activeAp.resonance);
          return;
        }
      }

      if ((event.key === 'm' || event.key === 'M') && !event.repeat) {
        event.preventDefault();
        GameState.toggleMusicMute(state);
        if (Audio) Audio.playClick();
        return;
      }

      // Platformer movement, jump & special power controls
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        event.preventDefault();
        state.controls.left = true;
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        event.preventDefault();
        state.controls.right = true;
      } else if ((event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W' || event.key === ' ') && !event.repeat) {
        event.preventDefault();
        Platformer.queueJump(world);
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        if (!event.repeat) {
          Platformer.triggerSpecialPower(state);
        }
        state.controls.attack = true;
      }
    }

    function onKeyUp(event) {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        state.controls.left = false;
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        state.controls.right = false;
      } else if (event.key === 'f' || event.key === 'F') {
        state.controls.attack = false;
      } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W' || event.key === ' ') {
        if (state.platformer) {
          Platformer.releaseJump(state.platformer);
        }
      }
    }

    function onBlur() {
      state.controls.left = false;
      state.controls.right = false;
      state.controls.attack = false;
      state.ui.activeDragId = null;
      state.ui.pressedId = null;
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerLeave);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return function detachInput() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerLeave);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }

  CeramicAperture.Input = {
    attachInput,
  };
})();
