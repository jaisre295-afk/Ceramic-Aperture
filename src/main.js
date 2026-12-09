/**
 * Main entry point for Ceramic Aperture.
 * Initializes the HTML5 Canvas, manages responsive resizing, wires input,
 * and drives the requestAnimationFrame game loop.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  function createGame(canvas) {
    const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to initialize 2D Canvas rendering context.');
    }

    const GameState = CeramicAperture.GameState;
    const Input = CeramicAperture.Input;
    const Renderer = CeramicAperture.Renderer;

    const state = GameState.createGameState();
    let rafId = 0;
    let lastTimestamp = 0;
    let isRunning = false;

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      const cssWidth = Math.max(1, Math.round(rect.width || window.innerWidth));
      const cssHeight = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const targetWidth = Math.round(cssWidth * dpr);
      const targetHeight = Math.round(cssHeight * dpr);

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      GameState.setViewport(state, cssWidth, cssHeight, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function frame(timestamp) {
      if (!isRunning) return;

      try {
        if (lastTimestamp === 0) {
          lastTimestamp = timestamp;
        }
        const rawDt = (timestamp - lastTimestamp) / 1000;
        const dt = Number.isFinite(rawDt) && rawDt >= 0 ? Math.min(rawDt, 0.1) : 0;
        lastTimestamp = timestamp;

        GameState.updateGameState(state, dt);

        const dpr = state.viewport.dpr || 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        Renderer.render(ctx, state);
      } finally {
        if (isRunning) {
          rafId = window.requestAnimationFrame(frame);
        }
      }
    }

    const detachInput = Input.attachInput(canvas, state);

    function onVisibilityChange() {
      if (document.hidden) {
        state.controls.left = false;
        state.controls.right = false;
        state.controls.attack = false;
      } else {
        lastTimestamp = 0;
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resizeCanvas);
      resizeObserver.observe(canvas);
    }
    window.addEventListener('resize', resizeCanvas);

    resizeCanvas();

    function start() {
      if (isRunning) return;
      isRunning = true;
      lastTimestamp = 0;
      rafId = window.requestAnimationFrame(frame);
    }

    function stop() {
      isRunning = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function destroy() {
      stop();
      detachInput();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', resizeCanvas);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    }

    return {
      state,
      resizeCanvas,
      start,
      stop,
      destroy,
    };
  }

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    if (!CeramicAperture.GameState || !CeramicAperture.Input || !CeramicAperture.Renderer || !CeramicAperture.Levels) {
      return;
    }

    const game = createGame(canvas);
    CeramicAperture.instance = game;
    game.start();
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
