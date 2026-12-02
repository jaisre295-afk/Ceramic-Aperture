/**
 * Input handling module for Ceramic Aperture.
 * Maps mouse, touch, and keyboard input to canvas coordinates and UI controls.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  function isPointInControl(x, y, control) {
    if (!control) return false;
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
    const { SCENES } = GameState;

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

    function updateHover(x, y) {
      if (state.transitionPhase !== 'idle') {
        state.ui.hoveredId = null;
        canvas.style.cursor = 'default';
        return;
      }
      const hitId = findHitControl(state.ui.controls, x, y);
      state.ui.hoveredId = hitId;
      canvas.style.cursor = hitId ? 'pointer' : 'default';
    }

    function triggerControl(controlId) {
      if (controlId === 'play' && state.scene === SCENES.MENU) {
        GameState.startPlay(state);
      } else if (controlId === 'menu' && state.scene === SCENES.PLAYING) {
        GameState.returnToMenu(state);
      }
    }

    function onPointerMove(event) {
      const pt = getCanvasPoint(event.clientX, event.clientY);
      state.pointer.x = pt.x;
      state.pointer.y = pt.y;
      state.pointer.normX = pt.normX;
      state.pointer.normY = pt.normY;
      state.pointer.hasMoved = true;
      updateHover(pt.x, pt.y);
    }

    function onPointerDown(event) {
      if (event.button !== undefined && event.button !== 0) {
        return;
      }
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
    }

    function onPointerUp(event) {
      const pt = getCanvasPoint(event.clientX, event.clientY);
      state.pointer.x = pt.x;
      state.pointer.y = pt.y;
      state.pointer.isDown = false;

      const hitId = findHitControl(state.ui.controls, pt.x, pt.y);
      const wasPressed = state.ui.pressedId;
      state.ui.pressedId = null;

      if (state.transitionPhase === 'idle' && wasPressed && hitId === wasPressed) {
        triggerControl(hitId);
      }
      updateHover(pt.x, pt.y);
    }

    function onPointerLeave() {
      state.pointer.isDown = false;
      state.ui.hoveredId = null;
      state.ui.pressedId = null;
      canvas.style.cursor = 'default';
    }

    function onKeyDown(event) {
      if (state.transitionPhase !== 'idle') return;

      if (state.scene === SCENES.MENU && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        GameState.startPlay(state);
      } else if (state.scene === SCENES.PLAYING && event.key === 'Escape') {
        event.preventDefault();
        GameState.returnToMenu(state);
      }
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerLeave);
    canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onKeyDown);

    return function detachInput() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerLeave);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);
    };
  }

  CeramicAperture.Input = {
    attachInput,
  };
})();
