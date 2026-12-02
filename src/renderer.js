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

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function computeScale(width, height) {
    return clamp(Math.min(width / 1280, height / 720), 0.52, 1.35);
  }

  function drawTrackedText(ctx, text, cx, y, spacing) {
    if (!spacing) {
      ctx.fillText(text, cx, y);
      return;
    }
    const chars = Array.from(text);
    let totalWidth = 0;
    const widths = new Array(chars.length);
    for (let i = 0; i < chars.length; i += 1) {
      const w = ctx.measureText(chars[i]).width;
      widths[i] = w;
      totalWidth += w + (i < chars.length - 1 ? spacing : 0);
    }
    let cursorX = cx - totalWidth * 0.5;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    for (let i = 0; i < chars.length; i += 1) {
      ctx.fillText(chars[i], cursorX, y);
      cursorX += widths[i] + spacing;
    }
    ctx.textAlign = prevAlign;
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

  function drawMenuKilnAtmosphere(ctx, width, height, scale, time, parallaxX, parallaxY) {
    const cx = width * 0.5 + parallaxX * 8;
    const vaultOriginY = height * 0.64 + parallaxY * 5;

    // Concentric brick kiln dome courses
    ctx.save();
    const maxRadius = Math.hypot(width, height) * 0.68;
    const courseStep = clamp(44 * scale, 28, 54);
    let courseIndex = 0;
    for (let r = maxRadius * 0.32; r < maxRadius; r += courseStep) {
      courseIndex += 1;
      ctx.beginPath();
      ctx.arc(cx, vaultOriginY, r, Math.PI * 1.04, Math.PI * 1.96);
      ctx.strokeStyle =
        courseIndex % 2 === 0 ? 'rgba(31, 78, 86, 0.22)' : 'rgba(130, 74, 45, 0.12)';
      ctx.lineWidth = courseStep * 0.72;
      ctx.stroke();

      // Subtle staggered radial mortar joints
      const jointCount = 14 + courseIndex * 2;
      const offsetAngle = (courseIndex % 2) * (Math.PI / jointCount);
      ctx.strokeStyle = 'rgba(4, 12, 15, 0.45)';
      ctx.lineWidth = 1.2;
      for (let j = 1; j < jointCount; j += 1) {
        const angle = Math.PI * 1.05 + (j / jointCount) * Math.PI * 0.9 + offsetAngle * 0.25;
        const inner = r - courseStep * 0.36;
        const outer = r + courseStep * 0.36;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * inner, vaultOriginY + Math.sin(angle) * inner);
        ctx.lineTo(cx + Math.cos(angle) * outer, vaultOriginY + Math.sin(angle) * outer);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Flanking terracotta-and-teal kiln buttresses & recessed wall niches
    if (width >= 520) {
      const sideOffset = clamp(width * 0.37, 210, 480);
      const pilasterW = clamp(68 * scale, 36, 86);
      for (let dir = -1; dir <= 1; dir += 2) {
        const px = width * 0.5 + dir * sideOffset - pilasterW * 0.5 + parallaxX * 12;
        const pGrad = ctx.createLinearGradient(px, 0, px + pilasterW, 0);
        if (dir < 0) {
          pGrad.addColorStop(0, '#040c0f');
          pGrad.addColorStop(0.7, '#0f2c33');
          pGrad.addColorStop(1, '#1d464d');
        } else {
          pGrad.addColorStop(0, '#1d464d');
          pGrad.addColorStop(0.3, '#0f2c33');
          pGrad.addColorStop(1, '#040c0f');
        }
        ctx.fillStyle = pGrad;
        ctx.fillRect(px, 0, pilasterW, height);

        // Warm amber edge highlight catching kiln firelight
        const rimX = dir < 0 ? px + pilasterW : px;
        const rimGrad = ctx.createLinearGradient(0, height * 0.15, 0, height * 0.92);
        rimGrad.addColorStop(0, 'rgba(242, 164, 68, 0)');
        rimGrad.addColorStop(0.5, 'rgba(242, 164, 68, 0.24)');
        rimGrad.addColorStop(1, 'rgba(242, 164, 68, 0.06)');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rimX, height * 0.12);
        ctx.lineTo(rimX, height * 0.94);
        ctx.stroke();
      }
    }

    // Soft upward volumetric amber light shafts from the lower kiln hearth
    const flicker = 0.92 + Math.sin(time * 2.4) * 0.05 + Math.sin(time * 5.7) * 0.03;
    ctx.save();
    const beamTopY = height * 0.12;
    const beamBottomY = height * 1.02;
    const beamGrad = ctx.createLinearGradient(0, beamBottomY, 0, beamTopY);
    beamGrad.addColorStop(0, `rgba(242, 164, 68, ${(0.18 * flicker).toFixed(3)})`);
    beamGrad.addColorStop(0.45, `rgba(210, 118, 42, ${(0.07 * flicker).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(242, 164, 68, 0)');

    ctx.beginPath();
    ctx.moveTo(width * 0.5 - width * 0.18, beamBottomY);
    ctx.lineTo(width * 0.5 + width * 0.18, beamBottomY);
    ctx.lineTo(width * 0.5 + width * 0.34, beamTopY);
    ctx.lineTo(width * 0.5 - width * 0.34, beamTopY);
    ctx.closePath();
    ctx.fillStyle = beamGrad;
    ctx.fill();

    // Subtle sunken kiln hearth glow along the bottom horizon
    const hearthPool = ctx.createRadialGradient(
      width * 0.5,
      height * 1.03,
      0,
      width * 0.5,
      height * 1.03,
      Math.max(width, height) * 0.44 * flicker
    );
    hearthPool.addColorStop(0, 'rgba(255, 208, 125, 0.34)');
    hearthPool.addColorStop(0.35, 'rgba(217, 121, 37, 0.14)');
    hearthPool.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = hearthPool;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);
    ctx.restore();
  }

  function drawParticles(ctx, particles, width, height, time, parallaxX, parallaxY) {
    const pxBias = (parallaxX || 0) * 18;
    const pyBias = (parallaxY || 0) * 10;

    ctx.save();
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const sway = Math.sin(time * p.driftFreq + p.phase) * p.driftAmp;
      const px = (p.x + sway) * width + pxBias * p.depth;
      const py = p.y * height + pyBias * p.depth;

      // Soft vertical edge fade so particles never pop in or out
      const verticalFade = clamp(Math.min(p.y / 0.12, (1 - p.y) / 0.12), 0, 1);
      const twinkle = 0.68 + 0.32 * Math.sin(time * p.twinkleFreq + p.twinklePhase);
      const finalAlpha = p.alpha * verticalFade * twinkle;
      if (finalAlpha <= 0.01) continue;

      if (p.isEmber) {
        // Warm golden ember halo + bright ember core
        const glowR = p.radius * 3.4;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, glowR);
        glow.addColorStop(0, `rgba(255, 232, 168, ${finalAlpha.toFixed(3)})`);
        glow.addColorStop(0.4, `rgba(242, 164, 68, ${(finalAlpha * 0.48).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(242, 164, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 240, 196, ${Math.min(1, finalAlpha * 1.15).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Fine drifting kiln dust
        ctx.fillStyle = `rgba(148, 194, 192, ${finalAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawIrisEmblem(ctx, cx, cy, radius, rotation, openness, glowIntensity) {
    ctx.save();
    ctx.translate(cx, cy);

    // Soft halo behind ceramic aperture housing
    const halo = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 1.55);
    halo.addColorStop(0, `rgba(242, 164, 68, ${0.38 * glowIntensity})`);
    halo.addColorStop(0.5, `rgba(31, 78, 86, ${0.24 * glowIntensity})`);
    halo.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.55, 0, Math.PI * 2);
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
    ctx.strokeStyle = 'rgba(255, 213, 132, 0.42)';
    ctx.stroke();

    // Incised degree ticks & bronze pins on ceramic bezel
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
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 213, 132, 0.52)' : 'rgba(13, 38, 44, 0.65)';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1.2;
      ctx.stroke();

      if (i % 6 === 0) {
        const pinR = radius * 0.905;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * pinR, Math.sin(angle) * pinR, Math.max(1.5, radius * 0.02), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 218, 148, 0.7)';
        ctx.fill();
      }
    }
    ctx.restore();

    // Counter-rotating celadon vernier ring
    const vernierRadius = radius * 0.84;
    ctx.save();
    ctx.rotate(-rotation * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, vernierRadius, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.2, radius * 0.015);
    ctx.strokeStyle = 'rgba(55, 111, 116, 0.55)';
    ctx.setLineDash([radius * 0.08, radius * 0.05]);
    ctx.stroke();
    ctx.restore();

    // Recessed celadon chamber ring
    const innerRadius = radius * 0.805;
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
    coreGrad.addColorStop(0, `rgba(255, 236, 184, ${Math.min(1, 0.92 * glowIntensity)})`);
    coreGrad.addColorStop(0.38, `rgba(242, 164, 68, ${Math.min(1, 0.52 * glowIntensity)})`);
    coreGrad.addColorStop(1, 'rgba(9, 29, 34, 0.96)');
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
      bladeGrad.addColorStop(0, '#1b444b');
      bladeGrad.addColorStop(0.55, '#10292f');
      bladeGrad.addColorStop(1, '#071519');
      ctx.fillStyle = bladeGrad;
      ctx.fill();

      // Warm amber glaze edge catching the kiln light
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = `rgba(242, 164, 68, ${lerp(0.34, 0.58, clamp(glowIntensity - 0.8, 0, 1))})`;
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();

    // Inner bronze-amber bezel rim
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius * 0.97, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.55)';
    ctx.stroke();

    ctx.restore();
  }

  function drawCeramicButton(ctx, rect, label, options) {
    const {
      hoverProgress = options.isHovered ? 1 : 0,
      pressProgress = options.isPressed ? 1 : 0,
      fontSize,
      subtle,
      time = 0,
      letterSpacing = 0,
    } = options;

    const liftY = lerp(0, -1.5, hoverProgress) + lerp(0, 2.5, pressProgress);
    const x = rect.x;
    const y = rect.y + liftY;
    const w = rect.width;
    const h = rect.height;

    ctx.save();

    // Smooth ambient amber halo on hover
    const glowAlpha = lerp(0, 0.5, hoverProgress) * (1 - pressProgress * 0.5);
    if (glowAlpha > 0.01) {
      ctx.shadowColor = `rgba(242, 164, 68, ${glowAlpha.toFixed(3)})`;
      ctx.shadowBlur = lerp(12, 28, hoverProgress);
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
    }

    drawRoundedRectPath(ctx, x, y, w, h, 8);
    const fillGrad = ctx.createLinearGradient(x, y, x, y + h);
    if (subtle) {
      fillGrad.addColorStop(0, hoverProgress > 0.5 ? '#1c444b' : '#133239');
      fillGrad.addColorStop(1, hoverProgress > 0.5 ? '#0f282d' : '#0b1e23');
    } else {
      const topR = Math.round(lerp(108, 148, hoverProgress));
      const topG = Math.round(lerp(59, 84, hoverProgress));
      const topB = Math.round(lerp(37, 46, hoverProgress));
      const botR = Math.round(lerp(56, 82, hoverProgress));
      const botG = Math.round(lerp(29, 43, hoverProgress));
      const botB = Math.round(lerp(19, 25, hoverProgress));
      fillGrad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
      fillGrad.addColorStop(1, `rgb(${botR}, ${botG}, ${botB})`);
    }
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Reset shadow for crisp strokes and sheen
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Animated diagonal ceramic-glaze shimmer sweep on hover
    if (hoverProgress > 0.03 && !subtle) {
      ctx.save();
      drawRoundedRectPath(ctx, x, y, w, h, 8);
      ctx.clip();
      const sweepPhase = (time * 0.85) % 2.2;
      const sweepX = x - w * 0.4 + sweepPhase * w * 1.15;
      const sheen = ctx.createLinearGradient(sweepX - 36, y, sweepX + 36, y + h);
      sheen.addColorStop(0, 'rgba(255, 224, 160, 0)');
      sheen.addColorStop(0.5, `rgba(255, 224, 160, ${(0.18 * hoverProgress).toFixed(3)})`);
      sheen.addColorStop(1, 'rgba(255, 224, 160, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    ctx.lineWidth = lerp(1.5, 2.1, hoverProgress);
    const borderAlpha = subtle
      ? lerp(0.45, 0.85, hoverProgress)
      : lerp(0.62, 0.98, hoverProgress);
    ctx.strokeStyle = subtle
      ? `rgba(176, 206, 204, ${borderAlpha.toFixed(3)})`
      : `rgba(255, 213, 132, ${borderAlpha.toFixed(3)})`;
    ctx.stroke();

    // Inner recessed ceramic trim line
    drawRoundedRectPath(ctx, x + 5, y + 5, w - 10, h - 10, 5);
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(255, 213, 132, ${lerp(0.14, 0.42, hoverProgress).toFixed(3)})`;
    ctx.stroke();

    // Corner filigree ticks on primary button
    if (!subtle) {
      const tickLen = lerp(6, 9, hoverProgress);
      ctx.strokeStyle = `rgba(255, 224, 160, ${lerp(0.35, 0.9, hoverProgress).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      const inset = 3;
      const corners = [
        [x + inset, y + inset, 1, 1],
        [x + w - inset, y + inset, -1, 1],
        [x + inset, y + h - inset, 1, -1],
        [x + w - inset, y + h - inset, -1, -1],
      ];
      for (let i = 0; i < corners.length; i += 1) {
        const [cxCorner, cyCorner, dx, dy] = corners[i];
        ctx.beginPath();
        ctx.moveTo(cxCorner, cyCorner + dy * tickLen);
        ctx.lineTo(cxCorner, cyCorner);
        ctx.lineTo(cxCorner + dx * tickLen, cyCorner);
        ctx.stroke();
      }
    }

    // Button label
    ctx.fillStyle = hoverProgress > 0.4 ? '#fff6df' : PALETTE.ivory;
    ctx.font = `600 ${fontSize}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTrackedText(ctx, label, x + w * 0.5, y + h * 0.52, letterSpacing);

    ctx.restore();
  }

  function renderMainMenu(ctx, state, width, height, scale) {
    const anim = state.menuAnim;

    drawKilnBackdrop(ctx, width, height, state.time, 0.46);
    drawMenuKilnAtmosphere(ctx, width, height, scale, state.time, anim.parallaxX, anim.parallaxY);

    const cx = width * 0.5;
    const isCompact = height < 520 || width < 600;
    const emblemRadius = clamp(Math.min(width, height) * 0.205, 72, 164);
    const emblemY = isCompact ? height * 0.31 : height * 0.335;

    const glowBoost = 1 + anim.hoverFocus * 0.32;
    drawIrisEmblem(
      ctx,
      cx + anim.parallaxX * 4,
      emblemY + anim.parallaxY * 3,
      emblemRadius,
      anim.irisRotation,
      anim.irisOpenness,
      glowBoost
    );

    drawParticles(ctx, state.particles, width, height, state.time, anim.parallaxX, anim.parallaxY);

    // Title block
    const titleSize = Math.round(clamp(50 * scale, 24, Math.min(58, width * 0.072)));
    const titleTracking = clamp(titleSize * 0.085, 1.5, 5.5);
    const titleY = emblemY + emblemRadius + clamp(54 * scale, 34, 64);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Ornamental carved hairline + central diamond sigil above title
    const ruleHalf = Math.min(width * 0.36, 232 * scale);
    const ruleY = titleY - titleSize * 0.78;
    const ruleGrad = ctx.createLinearGradient(cx - ruleHalf, ruleY, cx + ruleHalf, ruleY);
    ruleGrad.addColorStop(0, 'rgba(242, 164, 68, 0)');
    ruleGrad.addColorStop(0.5, 'rgba(242, 164, 68, 0.55)');
    ruleGrad.addColorStop(1, 'rgba(242, 164, 68, 0)');
    ctx.strokeStyle = ruleGrad;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - ruleHalf, ruleY);
    ctx.lineTo(cx - 8, ruleY);
    ctx.moveTo(cx + 8, ruleY);
    ctx.lineTo(cx + ruleHalf, ruleY);
    ctx.stroke();

    // Central diamond pip
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(cx, ruleY - 4);
    ctx.lineTo(cx + 4, ruleY);
    ctx.lineTo(cx, ruleY + 4);
    ctx.lineTo(cx - 4, ruleY);
    ctx.closePath();
    ctx.fill();

    // Title shadow & sculpted metallic-ivory gradient
    ctx.shadowColor = 'rgba(2, 8, 10, 0.92)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 5;

    const titleGrad = ctx.createLinearGradient(0, titleY - titleSize * 0.55, 0, titleY + titleSize * 0.55);
    titleGrad.addColorStop(0, '#fff7e5');
    titleGrad.addColorStop(0.48, PALETTE.ivory);
    titleGrad.addColorStop(1, '#d3944e');
    ctx.fillStyle = titleGrad;
    ctx.font = `700 ${titleSize}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    drawTrackedText(ctx, 'CERAMIC APERTURE', cx, titleY, titleTracking);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Subtitle with refined wide tracking
    const subtitleSize = Math.round(clamp(13 * scale, 10, 15));
    const subtitleY = titleY + titleSize * 0.72;
    ctx.fillStyle = 'rgba(167, 200, 198, 0.88)';
    ctx.font = `500 ${subtitleSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    drawTrackedText(ctx, 'ANCIENT KILN PUZZLE CHAMBER', cx, subtitleY, clamp(subtitleSize * 0.24, 1.8, 3.6));

    // Play button
    const btnWidth = Math.round(clamp(236 * scale, 164, 272));
    const btnHeight = Math.round(clamp(56 * scale, 44, 64));
    const btnX = cx - btnWidth * 0.5;
    const btnY = Math.min(height - btnHeight - 54 * scale, subtitleY + clamp(38 * scale, 24, 50));

    const playRect = { x: btnX, y: btnY, width: btnWidth, height: btnHeight };
    state.ui.controls = { play: playRect };

    const playFontSize = Math.round(clamp(19 * scale, 15, 21));
    drawCeramicButton(ctx, playRect, 'PLAY', {
      hoverProgress: state.ui.playHover,
      pressProgress: state.ui.playPress,
      fontSize: playFontSize,
      subtle: false,
      time: state.time,
      letterSpacing: clamp(playFontSize * 0.18, 2, 4),
    });

    // Footer hint
    const footerSize = Math.round(clamp(11.5 * scale, 9.5, 13));
    ctx.fillStyle = 'rgba(155, 186, 184, 0.56)';
    ctx.font = `400 ${footerSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    drawTrackedText(
      ctx,
      'PRESS ENTER OR CLICK PLAY  ·  PHASE I FOUNDATION',
      cx,
      Math.min(height - 22, btnY + btnHeight + 28 * scale),
      1.1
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
      hoverProgress: state.ui.menuHover,
      pressProgress: state.ui.menuPress,
      fontSize: Math.round(clamp(14 * scale, 12, 16)),
      subtle: true,
      time: state.time,
      letterSpacing: 1.4,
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

    const clamped = clamp(alpha, 0, 1);
    const maxRadius = Math.hypot(width, height) * 0.58;
    const irisOpenRadius = maxRadius * (1 - clamped);

    ctx.save();
    // Base smooth kiln fade
    ctx.fillStyle = `rgba(4, 11, 14, ${(clamped * 0.92).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    // Contracting / dilating iris ring mask during transition
    if (irisOpenRadius > 1 && clamped < 0.995) {
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.arc(width * 0.5, height * 0.5, irisOpenRadius, 0, Math.PI * 2, true);
      ctx.fillStyle = `rgba(3, 9, 12, ${(0.88 * clamped).toFixed(3)})`;
      ctx.fill();

      // Subtle warm amber aperture ring edge
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, irisOpenRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242, 164, 68, ${(0.45 * (1 - Math.abs(clamped * 2 - 1))).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (clamped >= 0.995) {
      ctx.fillStyle = '#03090c';
      ctx.fillRect(0, 0, width, height);
    }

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
