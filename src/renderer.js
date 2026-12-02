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
    clayWarm: '#a96340',
    amberDeep: '#b85c1b',
    amber: '#f2a444',
    amberBright: '#ffd584',
    ivory: '#f6e4c1',
    mutedText: '#9bbab8',
    pastelMint: '#7cc9bb',
    pastelPeach: '#f0b191',
    pastelGold: '#ffe49e',
    inkStroke: '#040d10',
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

  function drawStarSparkle(ctx, x, y, radius, alpha, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.quadraticCurveTo(0, 0, 0, radius);
    ctx.quadraticCurveTo(0, 0, -radius, 0);
    ctx.quadraticCurveTo(0, 0, 0, -radius);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlumpBrickCourses(ctx, cx, vaultY, startR, maxR, step, scale) {
    ctx.save();
    let courseIdx = 0;
    for (let r = startR; r < maxR; r += step) {
      courseIdx += 1;
      const brickThickness = step * 0.68;
      const count = 11 + courseIdx * 2;
      const arcSpan = Math.PI * 0.92;
      const startAngle = Math.PI * 1.04 + ((courseIdx % 2) * 0.45 * arcSpan) / count;
      const stepAngle = arcSpan / count;
      const gapAngle = stepAngle * 0.14;

      for (let i = 0; i < count; i += 1) {
        const a0 = startAngle + i * stepAngle + gapAngle;
        const a1 = startAngle + (i + 1) * stepAngle - gapAngle;
        if (a1 <= a0 || a0 > Math.PI * 1.98) continue;

        const innerR = r - brickThickness * 0.46;
        const outerR = r + brickThickness * 0.46;

        ctx.beginPath();
        ctx.arc(cx, vaultY, outerR, a0, a1);
        ctx.arc(cx, vaultY, innerR, a1, a0, true);
        ctx.closePath();

        if (courseIdx % 3 === 0) {
          ctx.fillStyle = 'rgba(126, 74, 48, 0.17)';
        } else if (courseIdx % 2 === 0) {
          ctx.fillStyle = 'rgba(34, 86, 94, 0.24)';
        } else {
          ctx.fillStyle = 'rgba(20, 52, 58, 0.24)';
        }
        ctx.fill();

        ctx.strokeStyle = 'rgba(4, 12, 15, 0.46)';
        ctx.lineWidth = Math.max(1.2, 1.4 * scale);
        ctx.stroke();

        // Soft top-edge ceramic glaze sheen on select bricks
        if ((i + courseIdx) % 3 === 0) {
          ctx.beginPath();
          ctx.arc(cx, vaultY, outerR - 2, a0 + 0.01, a1 - 0.01);
          ctx.strokeStyle = 'rgba(124, 201, 187, 0.12)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawChubbyCeramicPot(ctx, x, y, w, h, bodyColor, stripeColor, hasOwlFace) {
    ctx.save();
    ctx.beginPath();
    // Rounded hand-thrown lip
    ctx.moveTo(x - w * 0.3, y - h * 0.46);
    ctx.quadraticCurveTo(x, y - h * 0.54, x + w * 0.3, y - h * 0.46);
    ctx.quadraticCurveTo(x + w * 0.24, y - h * 0.28, x + w * 0.52, y + h * 0.02);
    ctx.quadraticCurveTo(x + w * 0.54, y + h * 0.42, x + w * 0.26, y + h * 0.5);
    ctx.quadraticCurveTo(x, y + h * 0.54, x - w * 0.26, y + h * 0.5);
    ctx.quadraticCurveTo(x - w * 0.54, y + h * 0.42, x - w * 0.52, y + h * 0.02);
    ctx.quadraticCurveTo(x - w * 0.24, y - h * 0.28, x - w * 0.3, y - h * 0.46);
    ctx.closePath();

    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Decorative pastel glaze band
    if (stripeColor) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = stripeColor;
      ctx.fillRect(x - w * 0.6, y - h * 0.08, w * 1.2, h * 0.16);
      ctx.restore();
    }

    // Glossy ceramic highlight crescent
    ctx.beginPath();
    ctx.ellipse(x - w * 0.22, y + h * 0.04, w * 0.09, h * 0.19, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 244, 224, 0.22)';
    ctx.fill();

    // Cute carved owl-spirit motif if enabled
    if (hasOwlFace) {
      ctx.fillStyle = 'rgba(255, 228, 158, 0.65)';
      ctx.beginPath();
      ctx.arc(x - w * 0.14, y - h * 0.16, w * 0.065, 0, Math.PI * 2);
      ctx.arc(x + w * 0.14, y - h * 0.16, w * 0.065, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCeramicLantern(ctx, anchorX, anchorY, len, scale, time, phase) {
    const sway = Math.sin(time * 1.25 + phase) * 0.08;
    const flicker = 0.9 + Math.sin(time * 3.6 + phase) * 0.07 + Math.sin(time * 6.4) * 0.03;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.rotate(sway);

    // Cord / chain
    ctx.strokeStyle = 'rgba(240, 177, 145, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, len);
    ctx.stroke();

    ctx.translate(0, len);

    // Soft warm lantern aura
    const auraR = 68 * scale * flicker;
    const aura = ctx.createRadialGradient(0, 14 * scale, 2, 0, 14 * scale, auraR);
    aura.addColorStop(0, 'rgba(255, 228, 158, 0.44)');
    aura.addColorStop(0.45, 'rgba(242, 164, 68, 0.16)');
    aura.addColorStop(1, 'rgba(242, 164, 68, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 14 * scale, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Glowing rounded belly
    const bodyW = 14 * scale;
    const bodyH = 16 * scale;
    ctx.fillStyle = '#ffe39c';
    ctx.beginPath();
    ctx.ellipse(0, 15 * scale, bodyW * 0.72, bodyH * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Scalloped celadon ceramic cap
    ctx.fillStyle = PALETTE.celadon;
    ctx.beginPath();
    ctx.ellipse(0, 5 * scale, bodyW * 0.92, 5.5 * scale, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Pastel mint highlight on cap & finial bead
    ctx.fillStyle = PALETTE.pastelMint;
    ctx.beginPath();
    ctx.arc(0, 0, 3 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Hanging bead tassel underneath
    ctx.fillStyle = PALETTE.pastelPeach;
    ctx.beginPath();
    ctx.arc(0, 29 * scale, 2.8 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawKilnSprite(ctx, x, y, scale, time, phase, variant) {
    const bob = Math.sin(time * 2.4 + phase) * 5 * scale;
    const squash = 1 + Math.sin(time * 2.4 + phase + 0.5) * 0.04;
    const blinkCycle = (time * 0.32 + phase * 0.4) % 1;
    const isBlinking = blinkCycle > 0.94;
    const isMint = variant === 'mint';

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(1 / squash, squash);

    const r = 14 * scale;

    // Soft magical wisp aura
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.4);
    aura.addColorStop(0, isMint ? 'rgba(124, 201, 187, 0.34)' : 'rgba(255, 213, 132, 0.4)');
    aura.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Plump teardrop ceramic-spirit body
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.18);
    ctx.quadraticCurveTo(r * 1.05, -r * 0.35, r * 0.92, r * 0.55);
    ctx.quadraticCurveTo(r * 0.72, r * 1.02, 0, r * 0.98);
    ctx.quadraticCurveTo(-r * 0.72, r * 1.02, -r * 0.92, r * 0.55);
    ctx.quadraticCurveTo(-r * 1.05, -r * 0.35, 0, -r * 1.18);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, -r, 0, r);
    if (isMint) {
      bodyGrad.addColorStop(0, '#b5efe2');
      bodyGrad.addColorStop(0.55, '#6ec4b4');
      bodyGrad.addColorStop(1, '#26696e');
    } else {
      bodyGrad.addColorStop(0, '#fff0c2');
      bodyGrad.addColorStop(0.55, '#f5b864');
      bodyGrad.addColorStop(1, '#c96f32');
    }
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Little ceramic ear buds
    ctx.fillStyle = isMint ? '#8ee3d2' : '#ffd584';
    ctx.beginPath();
    ctx.ellipse(-r * 0.52, -r * 0.78, r * 0.22, r * 0.34, -0.45, 0, Math.PI * 2);
    ctx.ellipse(r * 0.52, -r * 0.78, r * 0.22, r * 0.34, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute expressive eyes & rosy cheeks
    const eyeY = r * 0.05;
    const eyeX = r * 0.34;
    if (isBlinking) {
      ctx.strokeStyle = '#12282d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-eyeX - 2.5 * scale, eyeY);
      ctx.lineTo(-eyeX + 2.5 * scale, eyeY);
      ctx.moveTo(eyeX - 2.5 * scale, eyeY);
      ctx.lineTo(eyeX + 2.5 * scale, eyeY);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#10262b';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY, 2.5 * scale, 0, Math.PI * 2);
      ctx.arc(eyeX, eyeY, 2.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-eyeX - 0.8 * scale, eyeY - 0.8 * scale, 0.9 * scale, 0, Math.PI * 2);
      ctx.arc(eyeX - 0.8 * scale, eyeY - 0.8 * scale, 0.9 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy pastel cheeks
    ctx.fillStyle = 'rgba(240, 145, 130, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-eyeX - 2.2 * scale, eyeY + 4 * scale, 2.8 * scale, 1.6 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeX + 2.2 * scale, eyeY + 4 * scale, 2.8 * scale, 1.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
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

    // Rounded storybook ceramic brick kiln dome courses
    const maxRadius = Math.hypot(width, height) * 0.68;
    const courseStep = clamp(44 * scale, 28, 54);
    drawPlumpBrickCourses(ctx, cx, vaultOriginY, maxRadius * 0.32, maxRadius, courseStep, scale);

    // Flanking rounded ceramic temple pilasters with pastel glaze collars
    if (width >= 520) {
      const sideOffset = clamp(width * 0.37, 210, 480);
      const pilasterW = clamp(64 * scale, 34, 82);
      for (let dir = -1; dir <= 1; dir += 2) {
        const px = width * 0.5 + dir * sideOffset - pilasterW * 0.5 + parallaxX * 12;
        const pGrad = ctx.createLinearGradient(px, 0, px + pilasterW, 0);
        if (dir < 0) {
          pGrad.addColorStop(0, '#040d10');
          pGrad.addColorStop(0.68, '#12363e');
          pGrad.addColorStop(1, '#235961');
        } else {
          pGrad.addColorStop(0, '#235961');
          pGrad.addColorStop(0.32, '#12363e');
          pGrad.addColorStop(1, '#040d10');
        }
        ctx.fillStyle = pGrad;
        drawRoundedRectPath(ctx, px, -10, pilasterW, height + 20, 14);
        ctx.fill();
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Rounded pastel-peach & terracotta decorative collar bands
        const collarYs = [height * 0.22, height * 0.78];
        for (let c = 0; c < collarYs.length; c += 1) {
          ctx.fillStyle = c === 0 ? PALETTE.clayWarm : PALETTE.celadon;
          drawRoundedRectPath(ctx, px - 5, collarYs[c], pilasterW + 10, 14 * scale, 6);
          ctx.fill();
          ctx.strokeStyle = PALETTE.inkStroke;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Warm amber edge highlight catching kiln firelight
        const rimX = dir < 0 ? px + pilasterW - 2 : px + 2;
        const rimGrad = ctx.createLinearGradient(0, height * 0.15, 0, height * 0.92);
        rimGrad.addColorStop(0, 'rgba(242, 164, 68, 0)');
        rimGrad.addColorStop(0.5, 'rgba(255, 224, 160, 0.34)');
        rimGrad.addColorStop(1, 'rgba(242, 164, 68, 0.08)');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rimX, height * 0.12);
        ctx.lineTo(rimX, height * 0.94);
        ctx.stroke();
      }
    }

    // Hanging swaying ceramic bell-lanterns on wider viewports
    if (width >= 700) {
      const lanternOffset = clamp(width * 0.27, 190, 340);
      drawCeramicLantern(ctx, width * 0.5 - lanternOffset + parallaxX * 10, 0, height * 0.18, scale, time, 0.3);
      drawCeramicLantern(ctx, width * 0.5 + lanternOffset + parallaxX * 10, 0, height * 0.21, scale, time, 2.2);
    }

    // Soft upward volumetric amber light shafts from the lower kiln hearth
    const flicker = 0.92 + Math.sin(time * 2.4) * 0.05 + Math.sin(time * 5.7) * 0.03;
    ctx.save();
    const beamTopY = height * 0.12;
    const beamBottomY = height * 1.02;
    const beamGrad = ctx.createLinearGradient(0, beamBottomY, 0, beamTopY);
    beamGrad.addColorStop(0, `rgba(242, 164, 68, ${(0.2 * flicker).toFixed(3)})`);
    beamGrad.addColorStop(0.45, `rgba(240, 177, 145, ${(0.08 * flicker).toFixed(3)})`);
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
    hearthPool.addColorStop(0, 'rgba(255, 224, 148, 0.36)');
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

      if (p.isSparkle) {
        drawStarSparkle(
          ctx,
          px,
          py,
          p.radius * 2.5,
          finalAlpha * 1.1,
          i % 2 === 0 ? PALETTE.pastelGold : PALETTE.pastelMint
        );
      } else if (p.isEmber) {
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
        // Fine drifting pastel-celadon kiln dust
        ctx.fillStyle = `rgba(164, 218, 208, ${finalAlpha.toFixed(3)})`;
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

    // Soft magical halo behind ceramic aperture artifact
    const halo = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 1.6);
    halo.addColorStop(0, `rgba(255, 224, 152, ${Math.min(1, 0.44 * glowIntensity)})`);
    halo.addColorStop(0.45, `rgba(124, 201, 187, ${Math.min(1, 0.22 * glowIntensity)})`);
    halo.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Outer rounded stoneware bezel with cartoon ink outline
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    const outerRingGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    outerRingGrad.addColorStop(0, '#be744d');
    outerRingGrad.addColorStop(0.5, PALETTE.clayMid);
    outerRingGrad.addColorStop(1, PALETTE.clayDark);
    ctx.fillStyle = outerRingGrad;
    ctx.fill();
    ctx.lineWidth = Math.max(2.2, radius * 0.03);
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Glossy ceramic rim specular highlight arc
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.96, Math.PI * 1.12, Math.PI * 1.68);
    ctx.strokeStyle = 'rgba(255, 240, 212, 0.36)';
    ctx.lineWidth = Math.max(1.8, radius * 0.025);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Incised degree ticks & pastel-mint / amber cabochon gems on bezel
    const tickCount = 24;
    ctx.save();
    ctx.rotate(rotation * 0.25);
    for (let i = 0; i < tickCount; i += 1) {
      const angle = (i / tickCount) * Math.PI * 2;
      const inner = radius * (i % 3 === 0 ? 0.84 : 0.89);
      const outer = radius * 0.95;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 224, 158, 0.65)' : 'rgba(13, 38, 44, 0.65)';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1.2;
      ctx.stroke();

      if (i % 3 === 0) {
        const gemR = radius * 0.905;
        const gx = Math.cos(angle) * gemR;
        const gy = Math.sin(angle) * gemR;
        const gemSize = Math.max(2, radius * 0.034);
        ctx.beginPath();
        ctx.arc(gx, gy, gemSize, 0, Math.PI * 2);
        ctx.fillStyle = i % 6 === 0 ? PALETTE.amberBright : PALETTE.pastelMint;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.stroke();
      }
    }
    ctx.restore();

    // Counter-rotating celadon-mint rune ring
    const vernierRadius = radius * 0.84;
    ctx.save();
    ctx.rotate(-rotation * 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, vernierRadius, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, radius * 0.018);
    ctx.strokeStyle = 'rgba(124, 201, 187, 0.62)';
    ctx.setLineDash([radius * 0.09, radius * 0.05]);
    ctx.stroke();
    ctx.restore();

    // Recessed celadon chamber ring
    const innerRadius = radius * 0.805;
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.voidTeal;
    ctx.fill();
    ctx.lineWidth = Math.max(1.8, radius * 0.022);
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Clipped iris-blade interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius * 0.97, 0, Math.PI * 2);
    ctx.clip();

    // Warm magical core light
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, innerRadius);
    coreGrad.addColorStop(0, `rgba(255, 244, 204, ${Math.min(1, 0.96 * glowIntensity)})`);
    coreGrad.addColorStop(0.38, `rgba(242, 164, 68, ${Math.min(1, 0.56 * glowIntensity)})`);
    coreGrad.addColorStop(1, 'rgba(9, 29, 34, 0.96)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(-innerRadius, -innerRadius, innerRadius * 2, innerRadius * 2);

    // Subtle magical star bloom inside the aperture core
    drawStarSparkle(ctx, 0, 0, innerRadius * (0.28 + openness * 0.22), 0.45 * glowIntensity, '#fff6da');

    // 8 curved stylized ceramic shutter blades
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
      bladeGrad.addColorStop(0, '#255c63');
      bladeGrad.addColorStop(0.55, '#13333b');
      bladeGrad.addColorStop(1, '#08181d');
      ctx.fillStyle = bladeGrad;
      ctx.fill();

      // Pastel-gold & amber glaze edge catching magical kiln light
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = `rgba(255, 213, 132, ${lerp(0.42, 0.72, clamp(glowIntensity - 0.8, 0, 1))})`;
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();

    // Inner bronze-amber bezel rim
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius * 0.97, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.64)';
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
    drawKilnFog(ctx, state.fogBands, width, height, state.time, anim.parallaxX, anim.parallaxY);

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

    // Friendly little Kiln Pip spirit keeping watch beside the menu hearth
    if (width >= 680) {
      drawKilnSprite(
        ctx,
        cx + clamp(width * 0.24, 175, 290),
        btnY + btnHeight * 0.55,
        clamp(scale * 0.9, 0.72, 1.05),
        state.time,
        0.8,
        'amber'
      );
    }

    ctx.restore();
  }

  function drawKilnFog(ctx, fogBands, width, height, time, parallaxX, parallaxY) {
    if (!fogBands || fogBands.length === 0) return;
    ctx.save();
    for (let i = 0; i < fogBands.length; i += 1) {
      const band = fogBands[i];
      const cx = (band.x + Math.sin(time * 0.14 + band.phase) * 0.04) * width + parallaxX * 14 * band.depth;
      const cy = band.y * height + Math.cos(time * 0.18 + band.phase) * 4 + parallaxY * 6 * band.depth;
      const rx = width * band.widthRatio;
      const ry = height * band.heightRatio;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / Math.max(1, rx));
      const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      if (band.warmTint) {
        grad.addColorStop(0, `rgba(196, 128, 66, ${(band.alpha * 0.9).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(38, 82, 88, ${(band.alpha * 0.55).toFixed(3)})`);
      } else {
        grad.addColorStop(0, `rgba(34, 86, 92, ${band.alpha.toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(14, 40, 46, ${(band.alpha * 0.45).toFixed(3)})`);
      }
      grad.addColorStop(1, 'rgba(5, 16, 19, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChamberFarLayer(ctx, width, height, scale, parallaxX, parallaxY) {
    const cx = width * 0.5 + parallaxX * 5;
    const vaultY = height * 0.68 + parallaxY * 3;
    const maxR = Math.hypot(width, height) * 0.66;
    const step = clamp(42 * scale, 26, 52);

    // Distant rounded storybook kiln brick dome courses
    drawPlumpBrickCourses(ctx, cx, vaultY, maxR * 0.34, maxR, step, scale);

    ctx.save();
    // Carved rounded stone temple frieze lintel spanning upper chamber
    const friezeY = height * 0.13 + parallaxY * 2;
    const friezeH = clamp(26 * scale, 18, 30);
    ctx.fillStyle = 'rgba(13, 38, 45, 0.82)';
    ctx.fillRect(0, friezeY, width, friezeH);
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, friezeY);
    ctx.lineTo(width, friezeY);
    ctx.moveTo(0, friezeY + friezeH);
    ctx.lineTo(width, friezeY + friezeH);
    ctx.stroke();

    // Repeating rounded ceramic tile medallions along frieze
    const motifStep = clamp(38 * scale, 24, 46);
    for (let x = ((width * 0.5) % motifStep) - motifStep; x < width + motifStep; x += motifStep) {
      const mx = x + parallaxX * 5;
      drawRoundedRectPath(ctx, mx + 5, friezeY + 5, motifStep - 10, friezeH - 10, 5);
      ctx.fillStyle = 'rgba(31, 78, 86, 0.45)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(124, 201, 187, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChamberMidLayer(ctx, width, height, scale, time, parallaxX, parallaxY) {
    const cx = width * 0.5 + parallaxX * 10;
    const floorY = height * 0.76 + parallaxY * 3;
    const archW = clamp(width * 0.34, 210, 380);
    const archH = clamp(height * 0.45, 184, 348);
    const archX = cx - archW * 0.5;
    const archBottom = floorY;
    const archTop = archBottom - archH;
    const archRadius = archW * 0.5;

    ctx.save();
    // Rounded terracotta voussoir frame around the central kiln sanctum arch
    const framePad = clamp(18 * scale, 12, 22);
    ctx.beginPath();
    ctx.moveTo(archX - framePad, archBottom);
    ctx.lineTo(archX - framePad, archTop + archRadius);
    ctx.arc(cx, archTop + archRadius, archRadius + framePad, Math.PI, 0);
    ctx.lineTo(archX + archW + framePad, archBottom);
    ctx.closePath();
    ctx.fillStyle = '#1b3136';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Soft pastel-peach glaze rim on the outer arch frame
    ctx.beginPath();
    ctx.arc(cx, archTop + archRadius, archRadius + framePad - 3, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = 'rgba(240, 177, 145, 0.32)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Recessed sanctum alcove interior
    ctx.beginPath();
    ctx.moveTo(archX, archBottom);
    ctx.lineTo(archX, archTop + archRadius);
    ctx.arc(cx, archTop + archRadius, archRadius, Math.PI, 0);
    ctx.lineTo(archX + archW, archBottom);
    ctx.closePath();

    const alcoveGrad = ctx.createLinearGradient(0, archTop, 0, archBottom);
    alcoveGrad.addColorStop(0, '#040e12');
    alcoveGrad.addColorStop(0.55, '#0d2930');
    alcoveGrad.addColorStop(1, '#20494b');
    ctx.fillStyle = alcoveGrad;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.42)';
    ctx.stroke();

    // Plump rounded ceramic keystone with pastel-mint cabochon gem
    const keyW = clamp(28 * scale, 18, 34);
    const keyH = clamp(28 * scale, 18, 34);
    drawRoundedRectPath(ctx, cx - keyW * 0.5, archTop - framePad * 0.78, keyW, keyH, 8);
    ctx.fillStyle = PALETTE.clayWarm;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, archTop - framePad * 0.78 + keyH * 0.5, keyW * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.pastelMint;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle concentric sanctuary grooves & veiled cute ceramic guardian silhouette inside the alcove
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(archX, archBottom);
    ctx.lineTo(archX, archTop + archRadius);
    ctx.arc(cx, archTop + archRadius, archRadius, Math.PI, 0);
    ctx.lineTo(archX + archW, archBottom);
    ctx.closePath();
    ctx.clip();

    const silCenterY = archTop + archH * 0.46;
    ctx.strokeStyle = 'rgba(124, 201, 187, 0.1)';
    ctx.lineWidth = 1.2;
    for (let r = 1; r <= 3; r += 1) {
      ctx.beginPath();
      ctx.arc(cx, silCenterY, 38 * r * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    const silhouettePulse = 0.16 + Math.sin(time * 1.4) * 0.04;
    drawChubbyCeramicPot(
      ctx,
      cx,
      silCenterY + 6 * scale,
      58 * scale,
      86 * scale,
      `rgba(242, 164, 68, ${silhouettePulse.toFixed(3)})`,
      `rgba(124, 201, 187, ${(silhouettePulse * 0.8).toFixed(3)})`,
      true
    );
    ctx.restore();

    // Flanking rounded temple niches with hand-painted chubby ceramic pots (wide/medium screens)
    if (width >= 680) {
      const nicheOffset = clamp(width * 0.39, 240, 500);
      const nicheW = clamp(78 * scale, 50, 96);
      const nicheH = clamp(128 * scale, 84, 152);
      for (let dir = -1; dir <= 1; dir += 2) {
        const nx = cx + dir * nicheOffset;
        const ny = floorY - nicheH - 26 * scale;
        const nr = nicheW * 0.5;

        ctx.beginPath();
        ctx.moveTo(nx - nr, ny + nicheH);
        ctx.lineTo(nx - nr, ny + nr);
        ctx.arc(nx, ny + nr, nr, Math.PI, 0);
        ctx.lineTo(nx + nr, ny + nicheH);
        ctx.closePath();
        ctx.fillStyle = 'rgba(4, 12, 15, 0.86)';
        ctx.fill();
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(nx, ny + nr, nr - 3, Math.PI, 0);
        ctx.strokeStyle = 'rgba(124, 201, 187, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Cute glazed ceramic pot guardian resting in the niche
        drawChubbyCeramicPot(
          ctx,
          nx,
          ny + nicheH - 28 * scale,
          34 * scale,
          50 * scale,
          dir < 0 ? '#235962' : '#6c3e2c',
          dir < 0 ? 'rgba(240, 177, 145, 0.45)' : 'rgba(124, 201, 187, 0.45)',
          true
        );
      }
    }

    // Hanging swaying magical ceramic bell-lanterns beside the central arch
    const sconceOffset = archW * 0.5 + clamp(42 * scale, 24, 54);
    const lanternAnchorY = height * 0.13 + parallaxY * 2 + clamp(26 * scale, 18, 30);
    const lanternLen = Math.max(24 * scale, archTop + archH * 0.27 - lanternAnchorY);
    for (let dir = -1; dir <= 1; dir += 2) {
      const sx = cx + dir * sconceOffset;
      if (sx < 24 || sx > width - 24) continue;
      drawCeramicLantern(ctx, sx, lanternAnchorY, lanternLen, scale, time, dir < 0 ? 0.4 : 2.1);
    }
    ctx.restore();
  }

  function drawApertureLightRays(ctx, cx, cy, irisRadius, scale, time) {
    const rayCount = 8;
    const baseLen = clamp(240 * scale, 150, 310);
    const shimmer = 0.88 + Math.sin(time * 2.1) * 0.08 + Math.sin(time * 4.7) * 0.04;

    ctx.save();
    ctx.translate(cx, cy);

    // Warm radial aureole centered behind the iris
    const aureole = ctx.createRadialGradient(0, 0, irisRadius * 0.4, 0, 0, baseLen * 0.85);
    aureole.addColorStop(0, `rgba(255, 220, 146, ${(0.26 * shimmer).toFixed(3)})`);
    aureole.addColorStop(0.4, `rgba(242, 164, 68, ${(0.12 * shimmer).toFixed(3)})`);
    aureole.addColorStop(1, 'rgba(242, 164, 68, 0)');
    ctx.fillStyle = aureole;
    ctx.beginPath();
    ctx.arc(0, 0, baseLen * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Soft rotating golden-amber light rays fanning around the iris aperture
    for (let i = 0; i < rayCount; i += 1) {
      const angle = time * 0.06 + (i / rayCount) * Math.PI * 2;
      const spread = 0.14 + (i % 2) * 0.05;
      const len = baseLen * (i % 2 === 0 ? 1 : 0.78) * shimmer;

      const rayGrad = ctx.createRadialGradient(0, 0, irisRadius * 0.5, 0, 0, len);
      rayGrad.addColorStop(0, `rgba(255, 228, 164, ${(0.18 * shimmer).toFixed(3)})`);
      rayGrad.addColorStop(0.45, `rgba(242, 164, 68, ${(0.07 * shimmer).toFixed(3)})`);
      rayGrad.addColorStop(1, 'rgba(242, 164, 68, 0)');

      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - spread) * len, Math.sin(angle - spread) * len);
      ctx.lineTo(Math.cos(angle + spread) * len, Math.sin(angle + spread) * len);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawChamberForegroundLayer(ctx, width, height, scale, time, parallaxX, parallaxY) {
    const cx = width * 0.5 + parallaxX * 16;
    const floorY = height * 0.76 + parallaxY * 4;

    // Carved charcoal-teal stone slab floor
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
    floorGrad.addColorStop(0, '#0d262d');
    floorGrad.addColorStop(0.32, '#07171c');
    floorGrad.addColorStop(1, '#030a0c');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, width, height - floorY);

    // Subtle stone floor rim & perspective slab lines
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(31, 78, 86, 0.22)';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i += 1) {
      if (i === 0) continue;
      ctx.beginPath();
      ctx.moveTo(cx + i * 74 * scale, floorY);
      ctx.lineTo(cx + i * 168 * scale, height);
      ctx.stroke();
    }

    // Inlaid golden-amber ritual rings centered around the pedestal
    ctx.strokeStyle = 'rgba(242, 164, 68, 0.17)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx, floorY + 24 * scale, 118 * i * scale, 22 * i * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Flanking handcrafted rounded stone & ceramic temple columns
    const pillarOffset = clamp(width * 0.29, 168, 392);
    const pillarW = clamp(52 * scale, 30, 62);
    const pillarTop = height * 0.08 + parallaxY * 4;
    const pillarPositions = [cx - pillarOffset - pillarW * 0.5, cx + pillarOffset - pillarW * 0.5];

    for (let i = 0; i < pillarPositions.length; i += 1) {
      const px = pillarPositions[i];
      if (px + pillarW < 0 || px > width) continue;

      const pGrad = ctx.createLinearGradient(px, 0, px + pillarW, 0);
      pGrad.addColorStop(0, '#08181d');
      pGrad.addColorStop(0.45, '#1d4951');
      pGrad.addColorStop(0.78, '#113037');
      pGrad.addColorStop(1, '#061114');
      ctx.fillStyle = pGrad;
      drawRoundedRectPath(ctx, px, pillarTop, pillarW, floorY - pillarTop + 8, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rounded cushion capital & terracotta glaze collar bands on each column
      const bandYs = [pillarTop + 42 * scale, floorY - 52 * scale];
      for (let b = 0; b < bandYs.length; b += 1) {
        ctx.fillStyle = b === 0 ? PALETTE.clayWarm : PALETTE.clayMid;
        drawRoundedRectPath(ctx, px - 4, bandYs[b], pillarW + 8, 12 * scale, 5);
        ctx.fill();
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Glowing pastel-mint spirit rune dot on column shaft
      const runePulse = 0.45 + Math.sin(time * 1.8 + i * 1.4) * 0.25;
      ctx.fillStyle = `rgba(124, 201, 187, ${runePulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px + pillarW * 0.5, (pillarTop + floorY) * 0.52, 4 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Plump rounded stone column plinth base
      const baseW = pillarW + 18 * scale;
      const baseH = 18 * scale;
      ctx.fillStyle = '#14343c';
      drawRoundedRectPath(ctx, px - 9 * scale, floorY - baseH + 8, baseW, baseH, 7);
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Warm amber edge highlight facing the central kiln hearth
      const innerEdgeX = i === 0 ? px + pillarW - 2 : px + 2;
      ctx.strokeStyle = 'rgba(255, 224, 158, 0.34)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(innerEdgeX, pillarTop + 14);
      ctx.lineTo(innerEdgeX, floorY - 12);
      ctx.stroke();
    }

    // Twin cute rounded ceramic brazier vents casting warm firelight
    const ventOffset = clamp(width * 0.18, 92, 224);
    const flicker = 0.88 + Math.sin(time * 4.2) * 0.08 + Math.sin(time * 7.1) * 0.04;
    for (let dir = -1; dir <= 1; dir += 2) {
      const vx = cx + dir * ventOffset;
      const vy = floorY + 8 * scale;
      const ventGrad = ctx.createRadialGradient(vx, vy, 2, vx, vy, 102 * scale * flicker);
      ventGrad.addColorStop(0, 'rgba(255, 224, 156, 0.66)');
      ventGrad.addColorStop(0.32, 'rgba(242, 164, 68, 0.24)');
      ventGrad.addColorStop(1, 'rgba(242, 164, 68, 0)');
      ctx.fillStyle = ventGrad;
      ctx.beginPath();
      ctx.arc(vx, vy, 102 * scale * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Plump clay brazier rim & glowing ember heart
      ctx.fillStyle = PALETTE.clayMid;
      ctx.beginPath();
      ctx.ellipse(vx, vy, 20 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#ffe59c';
      ctx.beginPath();
      ctx.ellipse(vx, vy - 0.5 * scale, 13 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Plump stepped ceramic & carved-stone aperture altar pedestal
    const plinthW = clamp(148 * scale, 100, 178);
    const plinthH = clamp(22 * scale, 15, 26);
    const pedW = clamp(110 * scale, 76, 132);
    const pedH = clamp(76 * scale, 54, 92);
    const pedX = cx - pedW * 0.5;
    const pedY = floorY - pedH + 8 * scale;

    // Lower rounded stone cushion plinth
    ctx.fillStyle = '#183940';
    drawRoundedRectPath(ctx, cx - plinthW * 0.5, floorY - plinthH + 12 * scale, plinthW, plinthH, 9);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rounded terracotta altar body with glossy pastel-peach highlight
    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX + pedW, pedY + pedH);
    pedGrad.addColorStop(0, '#c0764e');
    pedGrad.addColorStop(0.48, PALETTE.clayMid);
    pedGrad.addColorStop(1, '#2b160e');
    ctx.fillStyle = pedGrad;
    drawRoundedRectPath(ctx, pedX, pedY, pedW, pedH, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Incised rounded inlay frame & pastel-mint center gem on pedestal front
    drawRoundedRectPath(ctx, pedX + 10 * scale, pedY + 12 * scale, pedW - 20 * scale, pedH - 28 * scale, 6);
    ctx.strokeStyle = 'rgba(255, 224, 158, 0.36)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = PALETTE.pastelMint;
    ctx.beginPath();
    ctx.arc(cx, pedY + pedH * 0.45, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Warm amber light rays radiating around the central magical iris artifact
    const irisY = pedY - 24 * scale;
    const irisRadius = clamp(42 * scale, 29, 50);
    drawApertureLightRays(ctx, cx, irisY, irisRadius, scale, time);

    // Central magical iris aperture artifact resting on the pedestal
    drawIrisEmblem(
      ctx,
      cx,
      irisY,
      irisRadius,
      Math.sin(time * 0.4) * 0.14,
      0.21 + Math.sin(time * 0.85) * 0.035,
      0.92
    );

    // Friendly animated Kiln Pip spirits inhabiting the chamber
    drawKilnSprite(
      ctx,
      cx - ventOffset - 44 * scale,
      floorY - 16 * scale,
      clamp(scale * 0.88, 0.68, 1.05),
      time,
      0.2,
      'amber'
    );
    drawKilnSprite(
      ctx,
      cx + pillarOffset - pillarW * 0.8,
      floorY - 20 * scale,
      clamp(scale * 0.82, 0.64, 0.98),
      time,
      2.6,
      'mint'
    );
  }

  function drawChamberArchitecture(ctx, state, width, height, scale) {
    const px = state.menuAnim.parallaxX;
    const py = state.menuAnim.parallaxY;

    // Layered depth composition: far vault -> mid alcove/sconces -> fog -> foreground floor/pedestal
    drawChamberFarLayer(ctx, width, height, scale, px, py);
    drawChamberMidLayer(ctx, width, height, scale, state.time, px, py);
    drawKilnFog(ctx, state.fogBands, width, height, state.time, px, py);
    drawChamberForegroundLayer(ctx, width, height, scale, state.time, px, py);
  }

  function renderPlaceholderChamber(ctx, state, width, height, scale) {
    const Levels = CeramicAperture.Levels;
    const currentLevel = Levels.getLevelById(state.progression.currentLevelId);

    drawKilnBackdrop(ctx, width, height, state.time, 0.62);
    drawChamberArchitecture(ctx, state, width, height, scale);
    drawParticles(
      ctx,
      state.particles,
      width,
      height,
      state.time,
      state.menuAnim.parallaxX,
      state.menuAnim.parallaxY
    );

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
    const maxRadius = Math.hypot(width, height) * 0.62;
    const irisOpenRadius = maxRadius * Math.pow(1 - clamped, 1.15);

    ctx.save();
    // Subtle darkening inside the closing aperture window
    ctx.fillStyle = `rgba(4, 11, 14, ${(clamped * 0.28).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    if (irisOpenRadius > 2 && clamped < 0.992) {
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.arc(width * 0.5, height * 0.48, irisOpenRadius, 0, Math.PI * 2, true);
      ctx.fillStyle = `rgba(3, 9, 12, ${clamp(0.55 + clamped * 0.45, 0, 1).toFixed(3)})`;
      ctx.fill();

      // Warm amber ceramic aperture ring rim along the wipe edge
      const ringAlpha = 0.68 * Math.sin(clamped * Math.PI);
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.48, irisOpenRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242, 164, 68, ${ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (clamped >= 0.992) {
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
