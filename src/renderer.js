/**
 * HTML5 Canvas 2D renderer for Ceramic Aperture.
 * Visual direction: handcrafted ceramic chambers, deep teal shadows,
 * warm amber kiln light, and mysterious ancient architecture.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  const PALETTE = Object.freeze({
    voidTeal: '#051013',
    deepTeal: '#091d22',
    kilnTeal: '#113038',
    celadon: '#1f4e56',
    glazedRim: '#376f74',
    clayDark: '#3d2218',
    clayMid: '#6e3e29',
    clayWarm: '#9c5c3b',
    amberDeep: '#b85c1b',
    amber: '#f2a444',
    amberBright: '#ffd584',
    ivory: '#f6e4c1',
    mutedText: '#9bbab8',
  });

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function computeScale(width, height) {
    return clamp(Math.min(width / 1280, height / 720), 0.52, 1.35);
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function drawKilnBackdrop(ctx, width, height, time, hearthYRatio) {
    // Base deep teal chamber wash
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, PALETTE.voidTeal);
    bgGrad.addColorStop(0.5, PALETTE.deepTeal);
    bgGrad.addColorStop(1, '#040c0f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle vaulted ceramic rib bands across the chamber wall
    const archCount = 5;
    const baseSpan = Math.max(width, height) * 0.65;
    ctx.save();
    for (let i = 0; i < archCount; i += 1) {
      const r = baseSpan * (0.34 + i * 0.16);
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.62, r, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(42, 95, 102, 0.14)' : 'rgba(196, 122, 62, 0.08)';
      ctx.lineWidth = 2 + (archCount - i) * 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // Vertical masonry flute lines in deep shadow
    const columnStep = clamp(width / 10, 72, 160);
    ctx.save();
    ctx.strokeStyle = 'rgba(26, 67, 74, 0.16)';
    ctx.lineWidth = 1;
    for (let x = (width % columnStep) * 0.5; x < width; x += columnStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    ctx.restore();

    // Warm flickering hearth radiance
    const flicker = 1 + Math.sin(time * 2.1) * 0.04 + Math.sin(time * 5.3) * 0.02;
    const glowX = width * 0.5;
    const glowY = height * hearthYRatio;
    const glowRadius = Math.max(width, height) * 0.55 * flicker;

    const hearthGrad = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
    hearthGrad.addColorStop(0, 'rgba(242, 164, 68, 0.24)');
    hearthGrad.addColorStop(0.28, 'rgba(184, 92, 27, 0.12)');
    hearthGrad.addColorStop(0.65, 'rgba(17, 48, 56, 0.08)');
    hearthGrad.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = hearthGrad;
    ctx.fillRect(0, 0, width, height);

    // Outer vignette to anchor deep teal corners
    const vigRadius = Math.hypot(width, height) * 0.62;
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      vigRadius * 0.28,
      width * 0.5,
      height * 0.48,
      vigRadius
    );
    vignette.addColorStop(0, 'rgba(5, 16, 19, 0)');
    vignette.addColorStop(1, 'rgba(3, 9, 11, 0.78)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  function drawParticles(ctx, particles, width, height, time) {
    ctx.save();
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const sway = Math.sin(time * p.driftFreq + p.phase) * p.driftAmp;
      const px = (p.x + sway) * width;
      const py = p.y * height;

      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      if (p.isEmber) {
        ctx.fillStyle = `rgba(255, 196, 108, ${p.alpha.toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(92, 165, 168, ${(p.alpha * 0.65).toFixed(3)})`;
      }
      ctx.fill();
    }
    ctx.restore();
  }

  function drawIrisEmblem(ctx, cx, cy, radius, rotation, openness, glowIntensity) {
    ctx.save();
    ctx.translate(cx, cy);

    // Soft halo behind ceramic aperture housing
    const halo = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 1.45);
    halo.addColorStop(0, `rgba(242, 164, 68, ${0.32 * glowIntensity})`);
    halo.addColorStop(0.55, `rgba(31, 78, 86, ${0.22 * glowIntensity})`);
    halo.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Outer fired-clay ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    const outerRingGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    outerRingGrad.addColorStop(0, PALETTE.clayWarm);
    outerRingGrad.addColorStop(0.5, PALETTE.clayMid);
    outerRingGrad.addColorStop(1, PALETTE.clayDark);
    ctx.fillStyle = outerRingGrad;
    ctx.fill();
    ctx.lineWidth = Math.max(2, radius * 0.025);
    ctx.strokeStyle = 'rgba(255, 213, 132, 0.35)';
    ctx.stroke();

    // Incised degree ticks on ceramic bezel
    const tickCount = 24;
    ctx.save();
    ctx.rotate(rotation * 0.25);
    for (let i = 0; i < tickCount; i += 1) {
      const angle = (i / tickCount) * Math.PI * 2;
      const inner = radius * (i % 3 === 0 ? 0.84 : 0.89);
      const outer = radius * 0.96;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 213, 132, 0.45)' : 'rgba(13, 38, 44, 0.65)';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // Recessed celadon chamber ring
    const innerRadius = radius * 0.81;
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.voidTeal;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, radius * 0.02);
    ctx.strokeStyle = PALETTE.celadon;
    ctx.stroke();

    // Clipped iris-blade interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius * 0.97, 0, Math.PI * 2);
    ctx.clip();

    // Warm inner aperture core light
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, innerRadius);
    coreGrad.addColorStop(0, `rgba(255, 224, 152, ${0.85 * glowIntensity})`);
    coreGrad.addColorStop(0.42, `rgba(242, 164, 68, ${0.42 * glowIntensity})`);
    coreGrad.addColorStop(1, 'rgba(9, 29, 34, 0.95)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(-innerRadius, -innerRadius, innerRadius * 2, innerRadius * 2);

    // 8 curved ceramic shutter blades
    const bladeCount = 8;
    const pivotRadius = innerRadius * 0.94;
    const bladeTilt = 0.42 + openness * 0.62;

    for (let i = 0; i < bladeCount; i += 1) {
      const a = rotation + (i / bladeCount) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(pivotRadius, 0);
      ctx.rotate(bladeTilt);

      ctx.beginPath();
      ctx.moveTo(0, -innerRadius * 0.12);
      ctx.quadraticCurveTo(
        -innerRadius * 0.55,
        -innerRadius * 0.48,
        -innerRadius * 1.15,
        -innerRadius * 0.04
      );
      ctx.lineTo(-innerRadius * 1.05, innerRadius * 0.45);
      ctx.quadraticCurveTo(
        -innerRadius * 0.45,
        innerRadius * 0.25,
        0,
        innerRadius * 0.28
      );
      ctx.closePath();

      const bladeGrad = ctx.createLinearGradient(0, -innerRadius * 0.3, -innerRadius, innerRadius * 0.3);
      bladeGrad.addColorStop(0, '#183c43');
      bladeGrad.addColorStop(0.6, '#10292f');
      bladeGrad.addColorStop(1, '#08181c');
      ctx.fillStyle = bladeGrad;
      ctx.fill();

      // Warm amber glaze edge catching the kiln light
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(242, 164, 68, 0.38)';
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();

    // Inner bronze-amber bezel rim
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius * 0.97, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.5)';
    ctx.stroke();

    ctx.restore();
  }

  function drawCeramicButton(ctx, rect, label, options) {
    const { isHovered, isPressed, fontSize, subtle } = options;
    const yOffset = isPressed ? 2 : 0;
    const x = rect.x;
    const y = rect.y + yOffset;
    const w = rect.width;
    const h = rect.height;

    ctx.save();

    // Ambient amber halo on hover
    if (isHovered && !isPressed) {
      ctx.shadowColor = 'rgba(242, 164, 68, 0.42)';
      ctx.shadowBlur = 22;
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
    }

    drawRoundedRectPath(ctx, x, y, w, h, 8);
    const fillGrad = ctx.createLinearGradient(x, y, x, y + h);
    if (subtle) {
      fillGrad.addColorStop(0, isHovered ? '#1d464d' : '#133239');
      fillGrad.addColorStop(1, isHovered ? '#102b30' : '#0b1e23');
    } else {
      fillGrad.addColorStop(0, isHovered ? '#8c4e31' : '#6c3b25');
      fillGrad.addColorStop(1, isHovered ? '#4c2819' : '#3a1e13');
    }
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Reset shadow for crisp strokes and typography
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.lineWidth = isHovered ? 2 : 1.5;
    ctx.strokeStyle = isHovered
      ? PALETTE.amberBright
      : subtle
        ? 'rgba(155, 186, 184, 0.45)'
        : 'rgba(242, 164, 68, 0.62)';
    ctx.stroke();

    // Inner recessed ceramic trim line
    drawRoundedRectPath(ctx, x + 5, y + 5, w - 10, h - 10, 5);
    ctx.lineWidth = 1;
    ctx.strokeStyle = isHovered
      ? 'rgba(255, 213, 132, 0.35)'
      : 'rgba(255, 213, 132, 0.14)';
    ctx.stroke();

    // Button label
    ctx.fillStyle = isHovered ? '#fff2d6' : PALETTE.ivory;
    ctx.font = `600 ${fontSize}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w * 0.5, y + h * 0.52);

    ctx.restore();
  }

  function renderMainMenu(ctx, state, width, height, scale) {
    drawKilnBackdrop(ctx, width, height, state.time, 0.45);

    const cx = width * 0.5;
    const isCompact = height < 520 || width < 600;
    const emblemRadius = clamp(Math.min(width, height) * 0.21, 74, 168);
    const emblemY = isCompact ? height * 0.32 : height * 0.34;

    // Gentle iris breathing + subtle pointer curiosity
    const pointerOffset = state.pointer.hasMoved ? state.pointer.normX * 0.08 : 0;
    const openness = 0.32 + Math.sin(state.time * 0.85) * 0.09;
    const rotation = state.time * 0.08 + pointerOffset;
    drawIrisEmblem(ctx, cx, emblemY, emblemRadius, rotation, openness, 1);

    drawParticles(ctx, state.particles, width, height, state.time);

    // Title block
    const titleSize = Math.round(clamp(54 * scale, 26, Math.min(62, width * 0.085)));
    const titleY = emblemY + emblemRadius + clamp(52 * scale, 34, 62);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Decorative carved hairline above title
    const ruleHalf = Math.min(width * 0.34, 210 * scale);
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - ruleHalf, titleY - titleSize * 0.72);
    ctx.lineTo(cx + ruleHalf, titleY - titleSize * 0.72);
    ctx.stroke();

    // Title shadow & metallic ivory gradient
    ctx.shadowColor = 'rgba(3, 9, 11, 0.9)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;

    const titleGrad = ctx.createLinearGradient(0, titleY - titleSize * 0.5, 0, titleY + titleSize * 0.5);
    titleGrad.addColorStop(0, '#fff4dc');
    titleGrad.addColorStop(0.55, PALETTE.ivory);
    titleGrad.addColorStop(1, '#d89f5c');
    ctx.fillStyle = titleGrad;
    ctx.font = `700 ${titleSize}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    ctx.fillText('CERAMIC APERTURE', cx, titleY);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Subtitle
    const subtitleSize = Math.round(clamp(14 * scale, 10, 16));
    const subtitleY = titleY + titleSize * 0.74;
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `500 ${subtitleSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    ctx.fillText('ANCIENT KILN PUZZLE CHAMBER', cx, subtitleY);

    // Play button
    const btnWidth = Math.round(clamp(224 * scale, 156, 260));
    const btnHeight = Math.round(clamp(56 * scale, 42, 64));
    const btnX = cx - btnWidth * 0.5;
    const btnY = Math.min(height - btnHeight - 54 * scale, subtitleY + clamp(36 * scale, 22, 48));

    const playRect = { x: btnX, y: btnY, width: btnWidth, height: btnHeight };
    state.ui.controls = { play: playRect };

    drawCeramicButton(ctx, playRect, 'PLAY', {
      isHovered: state.ui.hoveredId === 'play',
      isPressed: state.ui.pressedId === 'play',
      fontSize: Math.round(clamp(20 * scale, 15, 22)),
      subtle: false,
    });

    // Footer hint
    const footerSize = Math.round(clamp(12 * scale, 10, 13));
    ctx.fillStyle = 'rgba(155, 186, 184, 0.58)';
    ctx.font = `400 ${footerSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      'PRESS ENTER OR CLICK PLAY  ·  PHASE I FOUNDATION',
      cx,
      Math.min(height - 22, btnY + btnHeight + 28 * scale)
    );

    ctx.restore();
  }

  function drawChamberArchitecture(ctx, width, height, scale, time) {
    const cx = width * 0.5;
    const floorY = height * 0.76;

    // Stone & fired-brick floor plane
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
    floorGrad.addColorStop(0, '#0c2329');
    floorGrad.addColorStop(0.35, '#07161a');
    floorGrad.addColorStop(1, '#030a0c');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, width, height - floorY);

    // Perspective floor radial ring lines centered around the dormant pedestal
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.14)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx, floorY + 24 * scale, 120 * i * scale, 24 * i * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Recessed arched kiln alcove behind the pedestal
    const archW = clamp(width * 0.34, 210, 380);
    const archH = clamp(height * 0.44, 180, 340);
    const archX = cx - archW * 0.5;
    const archBottom = floorY;
    const archTop = archBottom - archH;
    const archRadius = archW * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(archX, archBottom);
    ctx.lineTo(archX, archTop + archRadius);
    ctx.arc(cx, archTop + archRadius, archRadius, Math.PI, 0);
    ctx.lineTo(archX + archW, archBottom);
    ctx.closePath();

    const alcoveGrad = ctx.createLinearGradient(0, archTop, 0, archBottom);
    alcoveGrad.addColorStop(0, '#040d10');
    alcoveGrad.addColorStop(0.65, '#0c252b');
    alcoveGrad.addColorStop(1, '#1c3b3d');
    ctx.fillStyle = alcoveGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(156, 92, 59, 0.42)';
    ctx.stroke();

    // Faint veiled silhouette hint inside the alcove (foreshadowing later phases)
    const silhouettePulse = 0.12 + Math.sin(time * 1.4) * 0.04;
    ctx.fillStyle = `rgba(242, 164, 68, ${silhouettePulse.toFixed(3)})`;
    const silCenterY = archTop + archH * 0.52;
    ctx.beginPath();
    ctx.ellipse(cx, silCenterY + 34 * scale, 26 * scale, 42 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, silCenterY - 22 * scale, 16 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Flanking fluted ceramic kiln pillars
    const pillarOffset = clamp(width * 0.29, 170, 390);
    const pillarW = clamp(46 * scale, 26, 56);
    const pillarPositions = [cx - pillarOffset - pillarW * 0.5, cx + pillarOffset - pillarW * 0.5];

    for (let i = 0; i < pillarPositions.length; i += 1) {
      const px = pillarPositions[i];
      if (px + pillarW < 0 || px > width) continue;

      const pGrad = ctx.createLinearGradient(px, 0, px + pillarW, 0);
      pGrad.addColorStop(0, '#091b20');
      pGrad.addColorStop(0.5, '#173a41');
      pGrad.addColorStop(1, '#071418');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px, height * 0.1, pillarW, floorY - height * 0.1 + 10);

      // Warm amber edge highlight facing the central kiln hearth
      const innerEdgeX = i === 0 ? px + pillarW : px;
      ctx.strokeStyle = 'rgba(242, 164, 68, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(innerEdgeX, height * 0.14);
      ctx.lineTo(innerEdgeX, floorY);
      ctx.stroke();
    }

    // Twin warm amber kiln vents casting low light across the stone floor
    const ventOffset = clamp(width * 0.18, 95, 220);
    const flicker = 0.88 + Math.sin(time * 4.2) * 0.08 + Math.sin(time * 7.1) * 0.04;
    for (let dir = -1; dir <= 1; dir += 2) {
      const vx = cx + dir * ventOffset;
      const vy = floorY + 6 * scale;
      const ventGrad = ctx.createRadialGradient(vx, vy, 2, vx, vy, 90 * scale * flicker);
      ventGrad.addColorStop(0, 'rgba(255, 213, 132, 0.55)');
      ventGrad.addColorStop(0.35, 'rgba(242, 164, 68, 0.2)');
      ventGrad.addColorStop(1, 'rgba(242, 164, 68, 0)');
      ctx.fillStyle = ventGrad;
      ctx.beginPath();
      ctx.arc(vx, vy, 90 * scale * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd584';
      ctx.beginPath();
      ctx.ellipse(vx, vy, 12 * scale, 4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central dormant aperture pedestal
    const pedW = clamp(104 * scale, 72, 124);
    const pedH = clamp(76 * scale, 54, 92);
    const pedX = cx - pedW * 0.5;
    const pedY = floorY - pedH + 14 * scale;

    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX + pedW, pedY + pedH);
    pedGrad.addColorStop(0, PALETTE.clayMid);
    pedGrad.addColorStop(0.5, '#4b2a1c');
    pedGrad.addColorStop(1, '#26150e');
    ctx.fillStyle = pedGrad;
    drawRoundedRectPath(ctx, pedX, pedY, pedW, pedH, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Dormant mini iris mechanism resting on the pedestal
    drawIrisEmblem(
      ctx,
      cx,
      pedY - 22 * scale,
      clamp(38 * scale, 26, 46),
      Math.sin(time * 0.35) * 0.12,
      0.16,
      0.65
    );
  }

  function renderPlaceholderChamber(ctx, state, width, height, scale) {
    const Levels = CeramicAperture.Levels;
    const currentLevel = Levels.getLevelById(state.progression.currentLevelId);

    drawKilnBackdrop(ctx, width, height, state.time, 0.62);
    drawChamberArchitecture(ctx, width, height, scale, state.time);
    drawParticles(ctx, state.particles, width, height, state.time);

    // Top HUD bar
    const padX = clamp(28 * scale, 16, 40);
    const padY = clamp(24 * scale, 14, 32);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const chamberRoman = currentLevel ? currentLevel.roman : 'I';
    const chamberTitle = currentLevel ? currentLevel.title.toUpperCase() : 'THRESHOLD KILN';

    const headerSize = Math.round(clamp(18 * scale, 14, 22));
    ctx.fillStyle = PALETTE.amberBright;
    ctx.font = `700 ${headerSize}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    ctx.fillText(`CHAMBER ${chamberRoman}  ·  ${chamberTitle}`, padX, padY);

    const progressSize = Math.round(clamp(12 * scale, 10, 14));
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `500 ${progressSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      `UNLOCKED ${state.progression.highestUnlockedLevel} / ${state.progression.totalLevels} CHAMBERS`,
      padX,
      padY + headerSize + 6
    );
    ctx.restore();

    // Top-right Menu button
    const menuBtnW = Math.round(clamp(108 * scale, 84, 126));
    const menuBtnH = Math.round(clamp(38 * scale, 32, 44));
    const menuRect = {
      x: width - padX - menuBtnW,
      y: padY,
      width: menuBtnW,
      height: menuBtnH,
    };
    state.ui.controls = { menu: menuRect };

    drawCeramicButton(ctx, menuRect, 'MENU', {
      isHovered: state.ui.hoveredId === 'menu',
      isPressed: state.ui.pressedId === 'menu',
      fontSize: Math.round(clamp(14 * scale, 12, 16)),
      subtle: true,
    });

    // Bottom atmospheric placeholder plaque
    ctx.save();
    const bannerText =
      width < 460
        ? 'KILN CHAMBER  ·  PHASE I  ·  ESC: MENU'
        : 'ANCIENT KILN CHAMBER  ·  PHASE I PLACEHOLDER  ·  ESC FOR MENU';
    const bannerTextSize = Math.round(clamp(12 * scale, 10, 14));
    ctx.font = `500 ${bannerTextSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    const measuredBannerW = ctx.measureText(bannerText).width + 48;
    const bannerW = clamp(Math.max(measuredBannerW, 380 * scale), 220, width - padX * 2);
    const bannerH = Math.round(clamp(44 * scale, 36, 50));
    const bannerX = width * 0.5 - bannerW * 0.5;
    const bannerY = height - bannerH - clamp(22 * scale, 14, 30);

    drawRoundedRectPath(ctx, bannerX, bannerY, bannerW, bannerH, 8);
    ctx.fillStyle = 'rgba(6, 17, 20, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = PALETTE.ivory;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bannerText, width * 0.5, bannerY + bannerH * 0.52);
    ctx.restore();
  }

  function renderTransitionVeil(ctx, width, height, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(4, 11, 14, ${clamp(alpha, 0, 1).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  function render(ctx, state) {
    const { width, height } = state.viewport;
    const scale = computeScale(width, height);
    const { SCENES } = CeramicAperture.GameState;

    if (state.scene === SCENES.MENU) {
      renderMainMenu(ctx, state, width, height, scale);
    } else if (state.scene === SCENES.PLAYING) {
      renderPlaceholderChamber(ctx, state, width, height, scale);
    }

    renderTransitionVeil(ctx, width, height, state.transitionAlpha);
  }

  CeramicAperture.Renderer = {
    PALETTE,
    render,
  };
})();
