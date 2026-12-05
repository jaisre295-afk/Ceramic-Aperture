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

    // Play, Level Select & Skins buttons
    const btnWidth = Math.round(clamp(236 * scale, 168, 272));
    const btnHeight = Math.round(clamp(50 * scale, 40, 58));
    const secWidth = Math.round(clamp(206 * scale, 152, 236));
    const secHeight = Math.round(clamp(38 * scale, 32, 44));
    const btnGap = clamp(10 * scale, 8, 14);
    const btnX = cx - btnWidth * 0.5;
    const btnY = Math.min(height - btnHeight - secHeight * 2 - btnGap * 2 - 42 * scale, subtitleY + clamp(24 * scale, 14, 38));
    const levelsX = cx - secWidth * 0.5;
    const levelsY = btnY + btnHeight + btnGap;
    const skinsX = cx - secWidth * 0.5;
    const skinsY = levelsY + secHeight + btnGap;

    const playRect = { type: 'rect', x: btnX, y: btnY, width: btnWidth, height: btnHeight };
    const levelsRect = { type: 'rect', x: levelsX, y: levelsY, width: secWidth, height: secHeight };
    const skinsRect = { type: 'rect', x: skinsX, y: skinsY, width: secWidth, height: secHeight };
    state.ui.controls = { play: playRect, levels: levelsRect, skins: skinsRect };

    const playFontSize = Math.round(clamp(19 * scale, 15, 21));
    drawCeramicButton(ctx, playRect, 'PLAY', {
      hoverProgress: state.ui.playHover,
      pressProgress: state.ui.playPress,
      fontSize: playFontSize,
      subtle: false,
      time: state.time,
      letterSpacing: clamp(playFontSize * 0.18, 2, 4),
    });

    const levelsFontSize = Math.round(clamp(13 * scale, 11, 14.5));
    drawCeramicButton(ctx, levelsRect, 'SELECT CHAMBER', {
      hoverProgress: state.ui.levelsHover,
      pressProgress: state.ui.levelsPress,
      fontSize: levelsFontSize,
      subtle: true,
      time: state.time,
      letterSpacing: 1.4,
    });

    const activeSkin = CeramicAperture.Levels.getSkinById(state.progression.selectedSkin);
    drawCeramicButton(ctx, skinsRect, `SKINS (${state.progression.coins} COINS)`, {
      hoverProgress: state.ui.skinsHover,
      pressProgress: state.ui.skinsPress,
      fontSize: Math.round(clamp(12.5 * scale, 10.5, 14)),
      subtle: true,
      time: state.time,
      letterSpacing: 1.2,
    });

    // Footer hint
    const footerSize = Math.round(clamp(11 * scale, 9.5, 12.5));
    ctx.fillStyle = 'rgba(155, 186, 184, 0.56)';
    ctx.font = `400 ${footerSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    drawTrackedText(
      ctx,
      `ENTER TO PLAY  \u00b7  ACTIVE: ${activeSkin.name.toUpperCase()}  \u00b7  10 ANCIENT KILN CHAMBERS`,
      cx,
      Math.min(height - 14, skinsY + secHeight + 18 * scale),
      1.0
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

  function drawPadlockIcon(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.8, size * 0.14);

    // Shackle
    ctx.beginPath();
    ctx.arc(0, -size * 0.22, size * 0.34, Math.PI, 0);
    ctx.stroke();

    // Lock body
    drawRoundedRectPath(ctx, -size * 0.48, -size * 0.12, size * 0.96, size * 0.74, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Keyhole
    ctx.fillStyle = PALETTE.voidTeal;
    ctx.beginPath();
    ctx.arc(0, size * 0.2, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderLevelSelect(ctx, state, width, height, scale) {
    const Levels = CeramicAperture.Levels;
    const levels = Levels.getDefinedLevels();
    const anim = state.menuAnim;

    drawKilnBackdrop(ctx, width, height, state.time, 0.45);
    drawMenuKilnAtmosphere(ctx, width, height, scale, state.time, anim.parallaxX, anim.parallaxY);
    drawKilnFog(ctx, state.fogBands, width, height, state.time, anim.parallaxX, anim.parallaxY);
    drawParticles(ctx, state.particles, width, height, state.time, anim.parallaxX, anim.parallaxY);

    const padX = clamp(28 * scale, 16, 40);
    const padY = clamp(24 * scale, 14, 32);

    // Back button top-left & Skins button top-right
    const backW = Math.round(clamp(108 * scale, 84, 124));
    const backH = Math.round(clamp(38 * scale, 32, 44));
    const backRect = { type: 'rect', x: padX, y: padY, width: backW, height: backH };
    const skinsBtnW = Math.round(clamp(132 * scale, 102, 154));
    const skinsRect = { type: 'rect', x: width - padX - skinsBtnW, y: padY, width: skinsBtnW, height: backH };
    const controls = { back: backRect, skins: skinsRect };

    drawCeramicButton(ctx, backRect, 'BACK', {
      hoverProgress: state.ui.backHover,
      pressProgress: state.ui.backPress,
      fontSize: Math.round(clamp(13.5 * scale, 11.5, 15)),
      subtle: true,
      time: state.time,
      letterSpacing: 1.5,
    });
    drawCeramicButton(ctx, skinsRect, 'SKINS', {
      hoverProgress: state.ui.skinsHover,
      pressProgress: state.ui.skinsPress,
      fontSize: Math.round(clamp(13.5 * scale, 11.5, 15)),
      subtle: true,
      time: state.time,
      letterSpacing: 1.4,
    });

    // Header title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleSize = Math.round(clamp(30 * scale, 20, 36));
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = `700 ${titleSize}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    drawTrackedText(ctx, 'SELECT CHAMBER', width * 0.5, padY + backH * 0.5, 2.4);

    let totalBestSymbols = 0;
    for (let i = 0; i < levels.length; i += 1) {
      totalBestSymbols += state.progression.bestSymbolsByLevel[levels[i].id] || 0;
    }
    const subSize = Math.round(clamp(12 * scale, 10, 14));
    ctx.fillStyle = PALETTE.pastelMint;
    ctx.font = `500 ${subSize}px "Segoe UI", system-ui, sans-serif`;
    drawTrackedText(
      ctx,
      `UNLOCKED ${state.progression.highestUnlockedLevel} / 10  \u00b7  SYMBOLS ${totalBestSymbols} / 30  \u00b7  COINS ${state.progression.coins}`,
      width * 0.5,
      padY + backH + 14 * scale,
      1.2
    );

    // Responsive 5x2 (wide) or 2x5 (narrow) grid of all 10 chambers
    const cols = width >= 740 ? 5 : 2;
    const rows = Math.ceil(levels.length / cols);
    const gridTop = padY + backH + 42 * scale;
    const gridBottom = height - 26 * scale;
    const availW = Math.min(width - padX * 2, cols === 5 ? 980 : 480);
    const availH = Math.max(220, gridBottom - gridTop);
    const gapX = clamp(16 * scale, 10, 22);
    const gapY = clamp(16 * scale, 10, 22);
    const cardW = (availW - gapX * (cols - 1)) / cols;
    const cardH = Math.min((availH - gapY * (rows - 1)) / rows, cols === 5 ? 195 * scale : 112 * scale);
    const gridStartX = width * 0.5 - availW * 0.5;
    const gridStartY = gridTop + Math.max(0, (availH - (cardH * rows + gapY * (rows - 1))) * 0.45);

    for (let i = 0; i < levels.length; i += 1) {
      const lvl = levels[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      let cxCard = gridStartX + col * (cardW + gapX);
      const cyCard = gridStartY + row * (cardH + gapY);

      if (state.ui.lockedShakeId === lvl.id && state.ui.lockedShakeTimer > 0) {
        cxCard += Math.sin(state.ui.lockedShakeTimer * 48) * 6;
      }

      const unlocked = Levels.isLevelUnlocked(lvl.id, state.progression.highestUnlockedLevel);
      const completed = state.progression.completedLevelIds.includes(lvl.id);
      const bestSymbols = state.progression.bestSymbolsByLevel[lvl.id] || 0;
      const ctrlId = `level_${lvl.id}`;
      const isHovered = state.ui.hoveredId === ctrlId;

      controls[ctrlId] = {
        type: 'rect',
        x: cxCard,
        y: cyCard,
        width: cardW,
        height: cardH,
      };

      ctx.save();
      drawRoundedRectPath(ctx, cxCard, cyCard, cardW, cardH, 12);
      if (unlocked) {
        const cardGrad = ctx.createLinearGradient(cxCard, cyCard, cxCard, cyCard + cardH);
        cardGrad.addColorStop(0, isHovered ? '#8f5032' : '#5f3422');
        cardGrad.addColorStop(1, isHovered ? '#3d2015' : '#26140e');
        ctx.fillStyle = cardGrad;
      } else {
        ctx.fillStyle = 'rgba(8, 22, 26, 0.85)';
      }
      ctx.fill();

      ctx.lineWidth = unlocked && isHovered ? 2.4 : 1.8;
      ctx.strokeStyle = unlocked
        ? isHovered
          ? PALETTE.amberBright
          : completed
            ? PALETTE.pastelMint
            : 'rgba(242, 164, 68, 0.6)'
        : 'rgba(55, 111, 116, 0.32)';
      ctx.stroke();

      // Inner trim
      drawRoundedRectPath(ctx, cxCard + 5, cyCard + 5, cardW - 10, cardH - 10, 8);
      ctx.lineWidth = 1;
      ctx.strokeStyle = unlocked ? 'rgba(255, 224, 158, 0.22)' : 'rgba(55, 111, 116, 0.14)';
      ctx.stroke();

      const midX = cxCard + cardW * 0.5;
      if (unlocked) {
        // Level number badge
        ctx.fillStyle = completed ? PALETTE.pastelMint : PALETTE.amberBright;
        ctx.font = `700 ${Math.round(clamp(22 * scale, 16, 26))}px "Palatino Linotype", Georgia, serif`;
        ctx.fillText(`${lvl.id}`, midX, cyCard + cardH * 0.26);

        // Chamber title
        ctx.fillStyle = PALETTE.ivory;
        ctx.font = `600 ${Math.round(clamp(12 * scale, 9.5, 13.5))}px "Segoe UI", system-ui, sans-serif`;
        ctx.fillText(lvl.title.toUpperCase(), midX, cyCard + cardH * 0.52);

        // 3 collectible Ancient Symbol pips
        const pipGap = clamp(16 * scale, 12, 20);
        const pipY = cyCard + cardH * 0.76;
        for (let s = 0; s < 3; s += 1) {
          const sx = midX + (s - 1) * pipGap;
          const earned = s < bestSymbols;
          drawStarSparkle(
            ctx,
            sx,
            pipY,
            clamp(7 * scale, 5, 8.5),
            earned ? 1 : 0.24,
            earned ? PALETTE.pastelGold : PALETTE.mutedText
          );
        }
      } else {
        drawPadlockIcon(ctx, midX, cyCard + cardH * 0.36, clamp(18 * scale, 13, 22), 'rgba(124, 201, 187, 0.45)');
        ctx.fillStyle = 'rgba(155, 186, 184, 0.45)';
        ctx.font = `600 ${Math.round(clamp(12 * scale, 9.5, 13))}px "Segoe UI", system-ui, sans-serif`;
        ctx.fillText(`CHAMBER ${lvl.id} \u00b7 LOCKED`, midX, cyCard + cardH * 0.74);
      }

      ctx.restore();
    }

    ctx.restore();
    state.ui.controls = controls;
  }

  function drawSkinEmblem(ctx, r, skinId) {
    ctx.save();
    if (skinId === 'fire') {
      ctx.fillStyle = '#ffe59c';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.56);
      ctx.quadraticCurveTo(r * 0.36, -r * 0.08, 0, r * 0.46);
      ctx.quadraticCurveTo(-r * 0.36, -r * 0.08, 0, -r * 0.56);
      ctx.fill();
    } else if (skinId === 'ice') {
      ctx.strokeStyle = '#e8fbff';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      for (let i = 0; i < 3; i += 1) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -r * 0.52, Math.sin(a) * -r * 0.52);
        ctx.lineTo(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52);
        ctx.stroke();
      }
    } else if (skinId === 'thunder') {
      ctx.fillStyle = '#fff9be';
      ctx.beginPath();
      ctx.moveTo(r * 0.12, -r * 0.54);
      ctx.lineTo(-r * 0.22, r * 0.02);
      ctx.lineTo(r * 0.05, r * 0.02);
      ctx.lineTo(-r * 0.14, r * 0.54);
      ctx.lineTo(r * 0.25, -r * 0.05);
      ctx.lineTo(-r * 0.02, -r * 0.05);
      ctx.closePath();
      ctx.fill();
    } else if (skinId === 'shadow') {
      ctx.fillStyle = '#d6b4ff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, -Math.PI * 0.3, Math.PI * 1.15);
      ctx.arc(r * 0.16, -r * 0.06, r * 0.34, Math.PI * 1.15, -Math.PI * 0.3, true);
      ctx.closePath();
      ctx.fill();
    } else if (skinId === 'nature') {
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.52);
      ctx.quadraticCurveTo(r * 0.46, -r * 0.05, 0, r * 0.48);
      ctx.quadraticCurveTo(-r * 0.46, -r * 0.05, 0, -r * 0.52);
      ctx.fill();
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.36);
      ctx.lineTo(0, r * 0.44);
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderSkinSelect(ctx, state, width, height, scale) {
    const Levels = CeramicAperture.Levels;
    const GameState = CeramicAperture.GameState;
    const skins = Levels.getSkins();
    const anim = state.menuAnim;

    drawKilnBackdrop(ctx, width, height, state.time, 0.45);
    drawMenuKilnAtmosphere(ctx, width, height, scale, state.time, anim.parallaxX, anim.parallaxY);
    drawKilnFog(ctx, state.fogBands, width, height, state.time, anim.parallaxX, anim.parallaxY);
    drawParticles(ctx, state.particles, width, height, state.time, anim.parallaxX, anim.parallaxY);

    const padX = clamp(28 * scale, 16, 40);
    const padY = clamp(22 * scale, 14, 30);

    const backW = Math.round(clamp(108 * scale, 84, 124));
    const backH = Math.round(clamp(38 * scale, 32, 44));
    const backRect = { type: 'rect', x: padX, y: padY, width: backW, height: backH };
    const controls = { back: backRect };

    drawCeramicButton(ctx, backRect, 'BACK', {
      hoverProgress: state.ui.backHover,
      pressProgress: state.ui.backPress,
      fontSize: Math.round(clamp(13.5 * scale, 11.5, 15)),
      subtle: true,
      time: state.time,
      letterSpacing: 1.5,
    });

    // Header & resource summary
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleSize = Math.round(clamp(28 * scale, 19, 34));
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = `700 ${titleSize}px "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    drawTrackedText(ctx, 'CHAMBER SKINS', width * 0.5, padY + backH * 0.5, 2.2);

    const completedCount = state.progression.completedLevelIds.length;
    const subSize = Math.round(clamp(12 * scale, 10, 14));
    ctx.fillStyle = PALETTE.amberBright;
    ctx.font = `600 ${subSize}px "Segoe UI", system-ui, sans-serif`;
    drawTrackedText(
      ctx,
      `COINS: ${state.progression.coins}  \u00b7  CHAMBERS CLEARED: ${completedCount} / 10  \u00b7  PRESS F IN-GAME TO CAST`,
      width * 0.5,
      padY + backH + 14 * scale,
      1.0
    );

    // Responsive 3x2 (wide) or 2x3 (narrow) skin grid
    const cols = width >= 720 ? 3 : 2;
    const rows = Math.ceil(skins.length / cols);
    const gridTop = padY + backH + 40 * scale;
    const gridBottom = height - 22 * scale;
    const availW = Math.min(width - padX * 2, cols === 3 ? 960 : 540);
    const availH = Math.max(240, gridBottom - gridTop);
    const gapX = clamp(16 * scale, 10, 22);
    const gapY = clamp(14 * scale, 8, 18);
    const cardW = (availW - gapX * (cols - 1)) / cols;
    const cardH = Math.min((availH - gapY * (rows - 1)) / rows, cols === 3 ? 215 * scale : 178 * scale);
    const gridStartX = width * 0.5 - availW * 0.5;
    const gridStartY = gridTop + Math.max(0, (availH - (cardH * rows + gapY * (rows - 1))) * 0.42);

    for (let i = 0; i < skins.length; i += 1) {
      const skin = skins[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      let cxCard = gridStartX + col * (cardW + gapX);
      const cyCard = gridStartY + row * (cardH + gapY);

      if (state.ui.lockedShakeId === skin.id && state.ui.lockedShakeTimer > 0) {
        cxCard += Math.sin(state.ui.lockedShakeTimer * 48) * 6;
      }

      const unlocked = GameState.isSkinUnlocked(state, skin.id);
      const canUnlock = GameState.canUnlockSkin(state, skin.id);
      const selected = state.progression.selectedSkin === skin.id;
      const ctrlId = `skin_${skin.id}`;
      const isHovered = state.ui.hoveredId === ctrlId;

      controls[ctrlId] = {
        type: 'rect',
        x: cxCard,
        y: cyCard,
        width: cardW,
        height: cardH,
      };

      ctx.save();
      drawRoundedRectPath(ctx, cxCard, cyCard, cardW, cardH, 13);
      if (selected) {
        const cardGrad = ctx.createLinearGradient(cxCard, cyCard, cxCard, cyCard + cardH);
        cardGrad.addColorStop(0, '#784826');
        cardGrad.addColorStop(1, '#2b1b12');
        ctx.fillStyle = cardGrad;
      } else if (unlocked || canUnlock) {
        const cardGrad = ctx.createLinearGradient(cxCard, cyCard, cxCard, cyCard + cardH);
        cardGrad.addColorStop(0, isHovered ? '#29575f' : '#1b3e46');
        cardGrad.addColorStop(1, isHovered ? '#12292f' : '#0b1c21');
        ctx.fillStyle = cardGrad;
      } else {
        ctx.fillStyle = 'rgba(7, 20, 24, 0.88)';
      }
      ctx.fill();

      ctx.lineWidth = selected ? 2.8 : isHovered ? 2.2 : 1.6;
      ctx.strokeStyle = selected
        ? PALETTE.amberBright
        : unlocked
          ? isHovered
            ? PALETTE.pastelMint
            : 'rgba(124, 201, 187, 0.55)'
          : canUnlock
            ? '#ffe078'
            : 'rgba(55, 111, 116, 0.34)';
      ctx.stroke();

      const midX = cxCard + cardW * 0.5;
      const orbR = clamp(Math.min(cardW, cardH) * 0.175, 15, 25);
      const orbY = cyCard + cardH * 0.25;

      // Skin orb preview
      ctx.save();
      ctx.translate(midX, orbY);
      if (!unlocked && !canUnlock) ctx.globalAlpha = 0.45;
      const orbGrad = ctx.createRadialGradient(-orbR * 0.3, -orbR * 0.32, orbR * 0.12, 0, 0, orbR);
      orbGrad.addColorStop(0, skin.colors.light);
      orbGrad.addColorStop(0.5, skin.colors.mid);
      orbGrad.addColorStop(1, skin.colors.dark);
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(0, 0, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = skin.colors.accent;
      ctx.stroke();
      drawSkinEmblem(ctx, orbR, skin.id);
      ctx.restore();

      // Skin name & power title
      ctx.fillStyle = unlocked ? PALETTE.ivory : 'rgba(210, 224, 222, 0.78)';
      ctx.font = `700 ${Math.round(clamp(13.5 * scale, 10.5, 15.5))}px "Palatino Linotype", Georgia, serif`;
      ctx.fillText(skin.name.toUpperCase(), midX, cyCard + cardH * 0.49);

      ctx.fillStyle = skin.id === 'ceramic' ? PALETTE.pastelMint : skin.colors.light;
      ctx.font = `600 ${Math.round(clamp(11 * scale, 9, 12.5))}px "Segoe UI", system-ui, sans-serif`;
      const powerLine = `${skin.powerName} \u00b7 Continuous (${skin.damage || 1} DMG)`;
      ctx.fillText(powerLine, midX, cyCard + cardH * 0.62);

      // Power short description
      ctx.fillStyle = 'rgba(182, 210, 206, 0.72)';
      ctx.font = `400 ${Math.round(clamp(10 * scale, 8.5, 11.5))}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(skin.powerDesc, midX, cyCard + cardH * 0.73);

      // Action / status pill at bottom
      const statusY = cyCard + cardH * 0.87;
      ctx.font = `700 ${Math.round(clamp(10.5 * scale, 8.8, 12))}px "Segoe UI", system-ui, sans-serif`;
      if (selected) {
        ctx.fillStyle = PALETTE.amberBright;
        ctx.fillText('EQUIPPED', midX, statusY);
      } else if (unlocked) {
        ctx.fillStyle = PALETTE.pastelMint;
        ctx.fillText('CLICK TO EQUIP', midX, statusY);
      } else if (canUnlock) {
        ctx.fillStyle = '#ffe58c';
        ctx.fillText(`UNLOCK \u00b7 ${skin.cost} COINS`, midX, statusY);
      } else {
        const hasLevel = state.progression.completedLevelIds.includes(skin.requiredLevel);
        const reqLabel = hasLevel
          ? `NEED ${skin.cost} COINS`
          : `CLEAR LVL ${skin.requiredLevel} + ${skin.cost} COINS`;
        drawPadlockIcon(ctx, cxCard + 22, statusY - 1, clamp(10 * scale, 8, 12), 'rgba(242, 164, 68, 0.65)');
        ctx.fillStyle = 'rgba(242, 164, 68, 0.85)';
        ctx.fillText(reqLabel, midX + 6, statusY);
      }

      ctx.restore();
    }

    ctx.restore();
    state.ui.controls = controls;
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

  function drawCeramicAdventurer(ctx, player, time, skinDef) {
    const r = player.radius;
    const blinkCycle = (time * 0.35 + 0.2) % 1;
    const isBlinking = blinkCycle > 0.95;
    const activeSkin = skinDef || CeramicAperture.Levels.getSkinById('ceramic');
    const colors = activeSkin.colors;

    // Smooth blended animation states (purely visual, zero hitbox effect)
    const runBlend = player.runBlend || 0;
    const jumpBlend = player.jumpBlend || 0;
    const fallBlend = player.fallBlend || 0;
    const isIdle = player.grounded && runBlend < 0.08;
    const idlePulse = isIdle ? Math.sin(time * 3.2) * 0.018 : 0;
    const runBounce = player.grounded ? Math.abs(Math.sin(player.stridePhase || 0)) * 2.4 * runBlend : 0;
    const landWave = player.landTimer > 0 ? Math.sin((player.landTimer / 0.26) * Math.PI * 2) * 0.045 * (player.landTimer / 0.26) : 0;
    const castKick = player.attackAnimTimer > 0 ? Math.sin((player.attackAnimTimer / 0.28) * Math.PI) * 0.14 : 0;

    // Distinct Jump (tall stretch) vs Fall (wide brace) + natural landing rebound
    const stateScaleX = 1 - idlePulse * 0.6 - jumpBlend * 0.11 + fallBlend * 0.08 + landWave + castKick * 0.7;
    const stateScaleY = 1 + idlePulse + jumpBlend * 0.14 - fallBlend * 0.07 - landWave + runBlend * 0.025 - castKick * 0.4;
    const renderScaleX = player.squashX * stateScaleX;
    const renderScaleY = player.squashY * stateScaleY;

    // Ground contact shadow when grounded or landing
    if (player.grounded) {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 12, 15, 0.34)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + r + 1, r * 0.85 * renderScaleX, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle sprint speed lines behind runner
    if (player.grounded && runBlend > 0.55) {
      ctx.save();
      ctx.strokeStyle = activeSkin.id === 'ceramic' ? 'rgba(153, 230, 216, 0.42)' : `${colors.light}66`;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (let s = 0; s < 2; s += 1) {
        const sy = player.y - 6 + s * 11;
        const sx = player.x - player.facing * (r + 5 + s * 4);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - player.facing * (8 + runBlend * 9), sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Falling vertical wind streaks above orb to distinguish falling from jumping
    if (fallBlend > 0.35) {
      ctx.save();
      ctx.globalAlpha = fallBlend * 0.45;
      ctx.strokeStyle = '#cfeae6';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (let side = -1; side <= 1; side += 2) {
        const wx = player.x + side * (r * 0.72);
        const wy = player.y - r - 4;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx, wy - 10 - fallBlend * 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(player.x, player.y - runBounce + r * (1 - renderScaleY));
    ctx.rotate(player.visualLean || 0);
    ctx.scale(renderScaleX, renderScaleY);

    if (player.hurtInvuln > 0 || player.respawnFlash > 0) {
      ctx.globalAlpha = 0.58 + Math.sin(time * 26) * 0.34;
    }

    // Invulnerability protection shield bubble during recovery
    if (player.hurtInvuln > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(time * 16) * 0.25;
      ctx.strokeStyle = '#7ce8ff';
      ctx.fillStyle = 'rgba(124, 232, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Soft skin-tinted aura around adventurer
    const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.8);
    aura.addColorStop(0, activeSkin.id === 'ceramic' ? 'rgba(255, 218, 148, 0.26)' : `${colors.light}55`);
    aura.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Sunstone Aegis Relic protective ring + orbiting runes when Boss Sanctuary mission is completed
    if (player.hasRelic) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 122, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 24;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Attack cast flare wave on cast
    if (player.attackAnimTimer > 0) {
      const castProgress = 1 - player.attackAnimTimer / 0.28;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - castProgress);
      ctx.strokeStyle = colors.light;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.facing * r * 0.4, 0, r * (1.1 + castProgress * 1.15), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Glazed ceramic sphere body with active skin palette (and brief coral damage flash)
    const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
    if (player.damageFlash > 0) {
      bodyGrad.addColorStop(0, '#ffd6cc');
      bodyGrad.addColorStop(0.5, '#ff5e3a');
      bodyGrad.addColorStop(1, '#7a1911');
    } else {
      bodyGrad.addColorStop(0, colors.light);
      bodyGrad.addColorStop(0.45, colors.mid);
      bodyGrad.addColorStop(1, colors.dark);
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating engraved skin band & motif showing roll motion
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(player.rollAngle);

    ctx.strokeStyle = colors.accent;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();

    ctx.strokeStyle = colors.light;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    if (activeSkin.id !== 'ceramic') {
      ctx.globalAlpha = 0.45;
      drawSkinEmblem(ctx, r * 0.95, activeSkin.id);
    }
    ctx.restore();

    // Crisp cartoon ink outline
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = activeSkin.id === 'shadow' ? '#3d245e' : PALETTE.inkStroke;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Fixed glossy ceramic specular glint so spherical rolling looks smooth
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.4, r * 0.22, r * 0.12, -0.55, 0, Math.PI * 2);
    ctx.fill();

    // Expressive cartoon eyes smoothly tracking facing & vertical velocity
    const lookX = player.lookX !== undefined ? player.lookX : player.facing;
    const lookY = player.lookY !== undefined ? player.lookY : 0;
    const eyeOffsetX = lookX * 3.8;
    const eyeY = -2.8 + lookY * 2.2;
    const eyeSpacing = 5.2;
    if (isBlinking) {
      ctx.strokeStyle = '#07171b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eyeOffsetX - eyeSpacing - 2.5, eyeY);
      ctx.lineTo(eyeOffsetX - eyeSpacing + 2.5, eyeY);
      ctx.moveTo(eyeOffsetX + eyeSpacing - 2.5, eyeY);
      ctx.lineTo(eyeOffsetX + eyeSpacing + 2.5, eyeY);
      ctx.stroke();
    } else {
      for (let side = -1; side <= 1; side += 2) {
        const ex = eyeOffsetX + side * eyeSpacing;
        ctx.fillStyle = '#fff9eb';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 3.6, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.stroke();

        ctx.fillStyle = '#0b1e23';
        ctx.beginPath();
        ctx.arc(ex + lookX * 0.9, eyeY + 0.4 + lookY * 0.8, 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + lookX * 0.4 - 0.6, eyeY - 0.8, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Glossy porcelain highlight crescent
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, Math.PI * 1.15, Math.PI * 1.55);
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.48)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.restore();
  }

  function drawPlatformerBackground(ctx, world, width, height, scale) {
    drawKilnBackdrop(ctx, width, height, world.time, 0.56);
    const camX = world.camera.x;

    // Far parallax masonry dome arches
    const farSpan = 720;
    const farScroll = -(camX * 0.16) % farSpan;
    for (let x = farScroll - farSpan; x < width + farSpan; x += farSpan) {
      drawPlumpBrickCourses(ctx, x + farSpan * 0.5, height * 0.76, 140 * scale, 420 * scale, 46 * scale, scale);
    }

    // Midground parallax temple pillars, niches & hanging swaying lanterns
    const midSpan = 480 * scale;
    const midScroll = -(camX * 0.42) % midSpan;
    for (let x = midScroll - midSpan; x < width + midSpan; x += midSpan) {
      const px = x + midSpan * 0.18;
      ctx.fillStyle = 'rgba(12, 34, 40, 0.65)';
      drawRoundedRectPath(ctx, px, height * 0.08, 36 * scale, height * 0.82, 8);
      ctx.fill();

      drawCeramicLantern(
        ctx,
        x + midSpan * 0.62,
        0,
        height * 0.16,
        scale * 0.85,
        world.time,
        (x + camX) * 0.01
      );
    }

    drawKilnFog(ctx, CeramicAperture.instance ? CeramicAperture.instance.state.fogBands : [], width, height, world.time, 0, 0);
  }

  function drawWorldPlatform(ctx, plat, time) {
    if (plat.hiddenUntilIris) {
      const rev = clamp(plat.revealedAlpha, 0, 1);

      // Shimmering dashed blueprint outline fading smoothly as the bridge materializes
      if (rev < 0.96) {
        ctx.save();
        ctx.globalAlpha = (1 - rev * 0.85) * (0.32 + Math.sin(time * 2.5) * 0.08);
        ctx.setLineDash([7, 6]);
        drawRoundedRectPath(ctx, plat.x, plat.y, plat.w, plat.h, 8);
        ctx.strokeStyle = '#7cc9bb';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      if (rev <= 0.02) {
        return;
      }

      // Luminous revealed golden bridge with smooth scale & glow transition
      ctx.save();
      const midX = plat.x + plat.w * 0.5;
      const midY = plat.y + plat.h * 0.5;
      const scaleY = 0.78 + 0.22 * rev;
      ctx.translate(midX, midY);
      ctx.scale(0.95 + 0.05 * rev, scaleY);
      ctx.translate(-midX, -midY);
      ctx.globalAlpha = rev;

      // Soft golden aura around revealed bridge so hidden paths are clearly visible
      ctx.fillStyle = `rgba(255, 224, 130, ${(0.22 * rev).toFixed(3)})`;
      drawRoundedRectPath(ctx, plat.x - 4, plat.y - 4, plat.w + 8, plat.h + 8, 10);
      ctx.fill();

      const gGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.h);
      gGrad.addColorStop(0, '#ffe8a6');
      gGrad.addColorStop(0.55, '#e89d3e');
      gGrad.addColorStop(1, '#8c4b22');
      ctx.fillStyle = gGrad;
      drawRoundedRectPath(ctx, plat.x, plat.y, plat.w, plat.h, 8);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 248, 220, 0.55)';
      drawRoundedRectPath(ctx, plat.x + 6, plat.y + 3, plat.w - 12, 4, 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const isClay = plat.style === 'clay';
    const bodyGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.h);
    if (isClay) {
      bodyGrad.addColorStop(0, '#965436');
      bodyGrad.addColorStop(0.35, '#623522');
      bodyGrad.addColorStop(1, '#26140d');
    } else {
      bodyGrad.addColorStop(0, '#224e56');
      bodyGrad.addColorStop(0.3, '#123139');
      bodyGrad.addColorStop(1, '#061216');
    }

    ctx.save();
    drawRoundedRectPath(ctx, plat.x, plat.y, plat.w, plat.h, 10);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Glazed top lip cap
    drawRoundedRectPath(ctx, plat.x + 2, plat.y + 2, plat.w - 4, Math.min(12, plat.h * 0.45), 6);
    ctx.fillStyle = isClay ? 'rgba(240, 177, 145, 0.36)' : 'rgba(124, 201, 187, 0.28)';
    ctx.fill();
    ctx.restore();
  }

  function drawCartoonMonster(ctx, h, time) {
    const r = h.radius;
    const isFrozen = (h.frozenTimer || 0) > 0;
    const facing = h.facing || 1;

    ctx.save();
    ctx.translate(h.curX, h.curY);

    if (h.monsterType === 'kilnHopper') {
      // Monster 1: Bouncy rounded jade-gold Kiln Slime Hopper
      const hopStretch = Math.abs(h.vy || 0) > 30 ? 1.12 : 1 + Math.sin(time * 6) * 0.04;
      ctx.scale(1 / Math.sqrt(hopStretch) * facing, hopStretch);
      const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, r);
      grad.addColorStop(0, isFrozen ? '#e0f7ff' : '#94f7d8');
      grad.addColorStop(0.55, isFrozen ? '#38bdf8' : '#26897f');
      grad.addColorStop(1, isFrozen ? '#0c4a6e' : '#0f3f3c');
      ctx.fillStyle = h.hitFlash > 0 ? '#ffffff' : grad;
      ctx.beginPath();
      ctx.arc(0, 2, r * 0.92, Math.PI, 0);
      ctx.quadraticCurveTo(r, r * 0.95, 0, r * 0.95);
      ctx.quadraticCurveTo(-r, r * 0.95, -r * 0.92, 2);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      // Golden ear nubs
      ctx.fillStyle = isFrozen ? '#bae6fd' : '#f2a444';
      ctx.beginPath();
      ctx.arc(-r * 0.55, -r * 0.65, 4.5, 0, Math.PI * 2);
      ctx.arc(r * 0.55, -r * 0.65, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Expressive wide eyes
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(4, -2, 4.4, 0, Math.PI * 2);
      ctx.arc(-5, -2, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#07171b';
      ctx.beginPath();
      ctx.arc(5.2, -2, 2.0, 0, Math.PI * 2);
      ctx.arc(-3.8, -2, 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.monsterType === 'cinderImp') {
      // Monster 2: Horned Terracotta Cinder Chaser
      ctx.scale(facing, 1);
      const grad = ctx.createRadialGradient(-4, -4, 2, 0, 0, r);
      grad.addColorStop(0, isFrozen ? '#e0f7ff' : '#ffb076');
      grad.addColorStop(0.55, isFrozen ? '#38bdf8' : '#d64532');
      grad.addColorStop(1, isFrozen ? '#0c4a6e' : '#571216');
      ctx.fillStyle = h.hitFlash > 0 ? '#ffffff' : grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      // Twin curved imp horns
      ctx.fillStyle = isFrozen ? '#bae6fd' : '#ffe082';
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 6, -r * 0.72);
        ctx.quadraticCurveTo(side * 15, -r * 1.45, side * 3, -r * 1.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Angry glowing eyes & fang grin
      ctx.fillStyle = '#fff5b0';
      ctx.beginPath();
      ctx.arc(6, -3, 3.6, 0, Math.PI * 2);
      ctx.arc(-2, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#240808';
      ctx.beginPath();
      ctx.arc(7, -3, 1.6, 0, Math.PI * 2);
      ctx.arc(-1, -3, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fff5e0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(8, 5);
      ctx.stroke();
    } else {
      // Monster 3: Armored Glaze Beetle Patrol
      ctx.scale(facing, 1);
      const grad = ctx.createLinearGradient(0, -r, 0, r);
      grad.addColorStop(0, isFrozen ? '#bae6fd' : '#b89eff');
      grad.addColorStop(0.55, isFrozen ? '#38bdf8' : '#4a3c8c');
      grad.addColorStop(1, isFrozen ? '#0c4a6e' : '#1b143b');
      ctx.fillStyle = h.hitFlash > 0 ? '#ffffff' : grad;
      ctx.beginPath();
      ctx.arc(0, 3, r * 0.98, Math.PI, 0);
      ctx.lineTo(r * 0.98, r * 0.75);
      ctx.lineTo(-r * 0.98, r * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      // Golden dorsal ridge & horn
      ctx.strokeStyle = isFrozen ? '#e0f7ff' : '#f2a444';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.75, 0);
      ctx.quadraticCurveTo(r * 1.25, -8, r * 1.15, -15);
      ctx.stroke();

      // Scuttling little feet
      const step = Math.sin(time * 16) * 3;
      ctx.fillStyle = '#ffe09e';
      ctx.beginPath();
      ctx.arc(-8 + step, r * 0.85, 3.5, 0, Math.PI * 2);
      ctx.arc(6 - step, r * 0.85, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Visor eye
      ctx.fillStyle = '#ffe58c';
      ctx.beginPath();
      ctx.arc(7, -2, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Ice freeze overlay & mini HP bar above monster
    if (isFrozen) {
      ctx.save();
      ctx.translate(h.curX, h.curY);
      ctx.fillStyle = 'rgba(186, 244, 255, 0.42)';
      ctx.strokeStyle = '#e0f7ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2;
        const cr = r * (k % 2 === 0 ? 1.3 : 1.05);
        if (k === 0) ctx.moveTo(Math.cos(a) * cr, Math.sin(a) * cr);
        else ctx.lineTo(Math.cos(a) * cr, Math.sin(a) * cr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (h.maxHp > 1 && h.hp < h.maxHp) {
      const bw = 28;
      const ratio = clamp(h.hp / h.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(5, 16, 19, 0.85)';
      ctx.fillRect(h.curX - bw * 0.5, h.curY - r - 12, bw, 5);
      ctx.fillStyle = '#ff6b4a';
      ctx.fillRect(h.curX - bw * 0.5 + 1, h.curY - r - 11, (bw - 2) * ratio, 3);
    }
  }

  function drawLevelBoss(ctx, boss, time) {
    if (!boss || boss.defeated) return;
    const r = boss.radius;
    const isChilled = (boss.frozenTimer || 0) > 0;
    const colors = boss.colors;

    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Boss mystical aura
    const aura = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.9);
    aura.addColorStop(0, isChilled ? 'rgba(125, 211, 252, 0.45)' : `${colors.accent}44`);
    aura.addColorStop(1, 'rgba(5, 16, 19, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Level-specific outer ornaments (wings, halo, spikes, fins)
    if (boss.style === 'seraph' || boss.style === 'specter' || boss.style === 'sovereign') {
      const flap = Math.sin(time * 5.2) * 8;
      ctx.fillStyle = isChilled ? '#bae6fd' : colors.accent;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.lineWidth = 2;
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.55, -6);
        ctx.quadraticCurveTo(side * (r + 24), -r * 0.9 + flap, side * (r + 14), 8 + flap * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (boss.style === 'leviathan' || boss.style === 'chimera') {
      ctx.fillStyle = isChilled ? '#7dd3fc' : colors.accent;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.lineWidth = 2;
      for (let k = -2; k <= 2; k += 1) {
        const a = -Math.PI * 0.5 + k * 0.42;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
        ctx.lineTo(Math.cos(a) * (r + 16), Math.sin(a) * (r + 16));
        ctx.lineTo(Math.cos(a + 0.18) * r * 0.85, Math.sin(a + 0.18) * r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.scale(boss.facing || -1, 1);

    // Main Boss Ceramic Vessel Body
    const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.15, 0, 0, r);
    bodyGrad.addColorStop(0, boss.hitFlash > 0 ? '#ffffff' : isChilled ? '#e0f7ff' : colors.accent);
    bodyGrad.addColorStop(0.5, boss.hitFlash > 0 ? '#fff5d6' : isChilled ? '#38bdf8' : colors.body);
    bodyGrad.addColorStop(1, isChilled ? '#0c4a6e' : colors.dark);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    // Boss Crown / Horns / Helm by tier
    ctx.fillStyle = isChilled ? '#bae6fd' : colors.accent;
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = PALETTE.inkStroke;
    if (boss.style === 'warden' || boss.style === 'colossus' || boss.style === 'sovereign') {
      // Three-point royal kiln crown
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.72);
      ctx.lineTo(-r * 0.42, -r * 1.28);
      ctx.lineTo(-r * 0.15, -r * 0.92);
      ctx.lineTo(0, -r * 1.38);
      ctx.lineTo(r * 0.15, -r * 0.92);
      ctx.lineTo(r * 0.42, -r * 1.28);
      ctx.lineTo(r * 0.55, -r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Heavy Demon / Forge Horns
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.36, -r * 0.78);
        ctx.quadraticCurveTo(side * (r * 0.95), -r * 1.48, side * r * 0.22, -r * 1.24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Glowing Chest Core Ring
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, r * 0.28, r * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    // Expressive Fierce Boss Eyes
    ctx.fillStyle = colors.eye;
    ctx.beginPath();
    ctx.arc(r * 0.28, -r * 0.14, 6.2, 0, Math.PI * 2);
    ctx.arc(-r * 0.16, -r * 0.14, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#091519';
    ctx.beginPath();
    ctx.arc(r * 0.33, -r * 0.14, 2.8, 0, Math.PI * 2);
    ctx.arc(-r * 0.11, -r * 0.14, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Scowling brow
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, -r * 0.34);
    ctx.lineTo(r * 0.05, -r * 0.24);
    ctx.lineTo(r * 0.46, -r * 0.34);
    ctx.stroke();

    ctx.restore();

    // Above-boss Name & Health Bar
    const barW = 74;
    const ratio = clamp(boss.hp / boss.maxHp, 0, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(5, 16, 19, 0.88)';
    drawRoundedRectPath(ctx, boss.x - barW * 0.5, boss.y - r - 24, barW, 8, 3);
    ctx.fill();
    ctx.fillStyle = isChilled ? '#7dd3fc' : '#ff5e3a';
    drawRoundedRectPath(ctx, boss.x - barW * 0.5 + 1.5, boss.y - r - 22.5, (barW - 3) * ratio, 5, 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWorldEntities(ctx, world, worldScale, camX, offsetY, hoveredId, skinDef) {
    const time = world.time;

    // Secret Zones (render alcoves + fading shadow veil)
    for (let i = 0; i < world.secretZones.length; i += 1) {
      const sec = world.secretZones[i];
      ctx.save();
      drawRoundedRectPath(ctx, sec.x, sec.y, sec.w, sec.h, 16);
      ctx.fillStyle = 'rgba(12, 34, 38, 0.55)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(124, 201, 187, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (sec.veilAlpha > 0.03) {
        drawRoundedRectPath(ctx, sec.x, sec.y, sec.w, sec.h, 16);
        ctx.fillStyle = `rgba(4, 12, 15, ${(sec.veilAlpha * 0.78).toFixed(3)})`;
        ctx.fill();
        drawStarSparkle(
          ctx,
          sec.x + sec.w * 0.5,
          sec.y + sec.h * 0.48,
          10,
          sec.veilAlpha * (0.45 + Math.sin(time * 2.5) * 0.2),
          PALETTE.pastelMint
        );
      } else {
        ctx.fillStyle = 'rgba(124, 201, 187, 0.6)';
        ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`SECRET: ${sec.label.toUpperCase()}`, sec.x + sec.w * 0.5, sec.y + 20);
      }
      ctx.restore();
    }

    // Platforms
    for (let i = 0; i < world.platforms.length; i += 1) {
      drawWorldPlatform(ctx, world.platforms[i], time);
    }

    // Moving Platforms
    for (let i = 0; i < world.movingPlatforms.length; i += 1) {
      const mp = world.movingPlatforms[i];
      ctx.save();
      // Amber hovering glow beneath raft
      const thruster = ctx.createRadialGradient(
        mp.x + mp.w * 0.5,
        mp.y + mp.h + 4,
        2,
        mp.x + mp.w * 0.5,
        mp.y + mp.h + 4,
        mp.w * 0.55
      );
      thruster.addColorStop(0, 'rgba(255, 213, 132, 0.38)');
      thruster.addColorStop(1, 'rgba(242, 164, 68, 0)');
      ctx.fillStyle = thruster;
      ctx.beginPath();
      ctx.arc(mp.x + mp.w * 0.5, mp.y + mp.h + 4, mp.w * 0.55, 0, Math.PI * 2);
      ctx.fill();

      drawRoundedRectPath(ctx, mp.x, mp.y, mp.w, mp.h, 8);
      ctx.fillStyle = '#8b4e32';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      ctx.fillStyle = PALETTE.pastelGold;
      drawRoundedRectPath(ctx, mp.x + 8, mp.y + 4, mp.w - 16, 4, 2);
      ctx.fill();
      ctx.restore();
    }

    // Gates
    for (let i = 0; i < world.gates.length; i += 1) {
      const g = world.gates[i];
      const curH = g.h * (1 - g.openProgress);
      if (curH <= 2) continue;
      ctx.save();
      drawRoundedRectPath(ctx, g.x, g.y, g.w, curH, 6);
      ctx.fillStyle = '#1b4149';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      ctx.fillStyle = g.openedByIris ? PALETTE.amberBright : PALETTE.pastelMint;
      ctx.beginPath();
      ctx.arc(g.x + g.w * 0.5, g.y + curH * 0.5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Switches
    for (let i = 0; i < world.switches.length; i += 1) {
      const sw = world.switches[i];
      const h = sw.pressed ? 6 : 12;
      ctx.save();
      drawRoundedRectPath(ctx, sw.x - 20, sw.y + (12 - h), 40, h, 4);
      ctx.fillStyle = sw.pressed ? PALETTE.pastelMint : PALETTE.amber;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();
      ctx.restore();
    }

    // Checkpoints
    for (let i = 0; i < world.checkpoints.length; i += 1) {
      const cp = world.checkpoints[i];
      ctx.save();
      drawRoundedRectPath(ctx, cp.x - 10, cp.y, 20, 48, 6);
      ctx.fillStyle = '#1f4950';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      if (cp.activated) {
        const glow = ctx.createRadialGradient(cp.x, cp.y - 6, 2, cp.x, cp.y - 6, 36);
        glow.addColorStop(0, 'rgba(255, 228, 158, 0.72)');
        glow.addColorStop(1, 'rgba(242, 164, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y - 6, 36, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = cp.activated ? '#ffe8a8' : '#3a5f64';
      ctx.beginPath();
      ctx.arc(cp.x, cp.y - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // Collectible Ancient Symbols
    for (let i = 0; i < world.symbols.length; i += 1) {
      const sym = world.symbols[i];
      if (sym.collected) continue;
      const bobY = sym.y + Math.sin(time * 2.8 + i) * 5;
      ctx.save();
      ctx.translate(sym.x, bobY);

      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      halo.addColorStop(0, 'rgba(255, 224, 152, 0.55)');
      halo.addColorStop(1, 'rgba(124, 201, 187, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(Math.sin(time * 1.8 + i) * 0.16);
      ctx.fillStyle = PALETTE.pastelGold;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      ctx.fillStyle = PALETTE.pastelMint;
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Collectible Kiln Coins
    if (world.coins && world.coins.length > 0) {
      for (let i = 0; i < world.coins.length; i += 1) {
        const coin = world.coins[i];
        if (coin.collected) continue;
        const bobY = coin.y + Math.sin(time * 3.4 + i * 1.1) * 3.5;
        ctx.save();
        ctx.translate(coin.x, bobY);

        const coinGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 17);
        coinGlow.addColorStop(0, 'rgba(255, 224, 128, 0.45)');
        coinGlow.addColorStop(1, 'rgba(242, 164, 68, 0)');
        ctx.fillStyle = coinGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();

        const spinW = 0.72 + Math.abs(Math.cos(time * 3.2 + i)) * 0.28;
        ctx.scale(spinW, 1);
        const coinGrad = ctx.createRadialGradient(-3, -3, 1.5, 0, 0, 10);
        coinGrad.addColorStop(0, '#fff3b8');
        coinGrad.addColorStop(0.55, '#f2a444');
        coinGrad.addColorStop(1, '#9c5616');
        ctx.fillStyle = coinGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 245, 200, 0.78)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Hazards & Cartoon Monsters
    for (let i = 0; i < world.hazards.length; i += 1) {
      const h = world.hazards[i];
      if (h.defeated) continue;
      if (h.type === 'monster') {
        drawCartoonMonster(ctx, h, time);
        continue;
      }
      const isFrozen = (h.frozenTimer || 0) > 0;
      ctx.save();
      if (h.type === 'emberSpike') {
        const count = Math.max(3, Math.floor(h.w / 14));
        const step = h.w / count;
        for (let s = 0; s < count; s += 1) {
          const sx = h.x + s * step;
          ctx.fillStyle = '#ff7b47';
          ctx.beginPath();
          ctx.moveTo(sx, h.y + h.h);
          ctx.lineTo(sx + step * 0.5, h.y);
          ctx.lineTo(sx + step, h.y + h.h);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = PALETTE.inkStroke;
          ctx.stroke();
        }
      } else {
        if (h.type === 'pendulum') {
          ctx.strokeStyle = isFrozen ? 'rgba(165, 243, 252, 0.75)' : 'rgba(240, 177, 145, 0.6)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(h.baseX, h.baseY);
          ctx.lineTo(h.curX, h.curY);
          ctx.stroke();
        }
        ctx.translate(h.curX, h.curY);
        ctx.rotate(isFrozen ? (h.enemyTime || 0) * 3.4 : time * 3.4);
        const spikes = 8;
        ctx.fillStyle = isFrozen ? '#38bdf8' : '#e85d3f';
        ctx.beginPath();
        for (let k = 0; k < spikes * 2; k += 1) {
          const a = (k / (spikes * 2)) * Math.PI * 2;
          const rad = k % 2 === 0 ? h.radius + 3 : h.radius * 0.68;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.stroke();

        ctx.fillStyle = isFrozen ? '#e0f7ff' : '#ffd584';
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();

        if (isFrozen) {
          ctx.rotate(-((h.enemyTime || 0) * 3.4));
          ctx.fillStyle = 'rgba(186, 244, 255, 0.42)';
          ctx.strokeStyle = '#e0f7ff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let k = 0; k < 6; k += 1) {
            const a = (k / 6) * Math.PI * 2;
            const cr = h.radius * (k % 2 === 0 ? 1.32 : 1.06);
            if (k === 0) ctx.moveTo(Math.cos(a) * cr, Math.sin(a) * cr);
            else ctx.lineTo(Math.cos(a) * cr, Math.sin(a) * cr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Boss Sanctuary Special Equipment Pedestal & Mission Objectives
    const eq = world.equipment;
    if (eq) {
      ctx.save();
      drawRoundedRectPath(ctx, eq.x - 18, eq.y + 4, 36, 18, 6);
      ctx.fillStyle = eq.unlocked ? '#8f5524' : '#214850';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      if (!eq.unlocked) {
        const hoverY = eq.y - 12 + Math.sin(time * 3) * 3;
        ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
        ctx.beginPath();
        ctx.arc(eq.x, hoverY, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe58c';
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(eq.x, hoverY - 11);
        ctx.lineTo(eq.x + 10, hoverY);
        ctx.lineTo(eq.x, hoverY + 11);
        ctx.lineTo(eq.x - 10, hoverY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = PALETTE.pastelGold;
        ctx.font = '700 9.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RELIC SEALED', eq.x, eq.y - 32);
      } else {
        drawStarSparkle(ctx, eq.x, eq.y - 10, 12 + Math.sin(time * 4) * 2, 0.85, '#ffe58c');
      }

      // Energy crystals (if crystal mission)
      for (let i = 0; i < eq.crystals.length; i += 1) {
        const cr = eq.crystals[i];
        if (cr.collected) continue;
        const cy = cr.y + Math.sin(time * 3.4 + i) * 4;
        ctx.save();
        ctx.translate(cr.x, cy);
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
        cg.addColorStop(0, 'rgba(124, 232, 255, 0.65)');
        cg.addColorStop(1, 'rgba(124, 232, 255, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#7ce8ff';
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-9, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // High Relic Beacon (if platform challenge mission)
      if (eq.beacon && !eq.beacon.activated) {
        const bx = eq.beacon.x;
        const by = eq.beacon.y;
        const bg = ctx.createRadialGradient(bx, by, 3, bx, by, 28);
        bg.addColorStop(0, 'rgba(255, 224, 130, 0.75)');
        bg.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe078';
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 12 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.ivory;
        ctx.font = '700 9.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TOUCH BEACON', bx, by - 20);
      }
      ctx.restore();
    }

    // Golden Iris Aperture Pedestals in world
    const apertureZones = {};
    for (let i = 0; i < world.apertures.length; i += 1) {
      const ap = world.apertures[i];
      ctx.save();
      drawRoundedRectPath(ctx, ap.x - 24, ap.y + 12, 48, 36, 8);
      ctx.fillStyle = '#75412b';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();

      const isNearby = world.nearbyApertureId === ap.id;
      const smoothGlow = ap.activeGlow || 0;
      const apGlow = ap.solved ? 1.15 : 0.78 + smoothGlow * 0.35;

      // Smooth pedestal halo on approach / activation
      if (smoothGlow > 0.02 || ap.solved) {
        const haloR = 34 + smoothGlow * 14;
        const pHalo = ctx.createRadialGradient(ap.x, ap.y - 6, 4, ap.x, ap.y - 6, haloR);
        pHalo.addColorStop(0, ap.solved ? 'rgba(124, 201, 187, 0.42)' : `rgba(255, 216, 128, ${(0.35 * smoothGlow).toFixed(3)})`);
        pHalo.addColorStop(1, 'rgba(5, 16, 19, 0)');
        ctx.fillStyle = pHalo;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y - 6, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      drawIrisEmblem(ctx, ap.x, ap.y - 6, 26, ap.displayAngle, ap.displayFocus, apGlow);

      // Clear Golden Iris activation shockwave + connecting light beams to revealed objects
      if (ap.solveBurstTimer > 0) {
        const pBurst = 1 - clamp(ap.solveBurstTimer / 1.15, 0, 1);
        const burstAlpha = (1 - pBurst) * 0.85;
        ctx.save();
        ctx.globalAlpha = burstAlpha;
        ctx.strokeStyle = '#ffe8a6';
        ctx.lineWidth = 3.2 * (1 - pBurst * 0.5);
        ctx.beginPath();
        ctx.arc(ap.x, ap.y - 6, 26 + pBurst * 92, 0, Math.PI * 2);
        ctx.stroke();

        // Connecting golden beams to revealed hidden platforms & gates
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.72)';
        ctx.lineWidth = 2.4;
        for (let k = 0; k < world.platforms.length; k += 1) {
          const plat = world.platforms[k];
          if (plat.hiddenUntilIris === ap.id || (ap.revealsIds && ap.revealsIds.indexOf(plat.id) !== -1)) {
            ctx.beginPath();
            ctx.moveTo(ap.x, ap.y - 6);
            ctx.lineTo(plat.x + plat.w * 0.5, plat.y + plat.h * 0.5);
            ctx.stroke();
          }
        }
        for (let k = 0; k < world.gates.length; k += 1) {
          const gate = world.gates[k];
          if (gate.openedByIris === ap.id || (ap.unlocksGateIds && ap.unlocksGateIds.indexOf(gate.id) !== -1)) {
            ctx.beginPath();
            ctx.moveTo(ap.x, ap.y - 6);
            ctx.lineTo(gate.x + gate.w * 0.5, gate.y + gate.h * 0.5);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      if (!ap.solved && isNearby) {
        const isDismissed = world.dismissedApertureId === ap.id;
        const tipText = isDismissed ? 'CLICK TO REOPEN' : 'AUTO-OPENED NEARBY';
        ctx.fillStyle = 'rgba(6, 18, 22, 0.9)';
        drawRoundedRectPath(ctx, ap.x - 58, ap.y - 58, 116, 22, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.amberBright;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = PALETTE.pastelGold;
        ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tipText, ap.x, ap.y - 47);
      }
      ctx.restore();

      if (!ap.solved) {
        const sx = (ap.x - camX) * worldScale;
        const sy = (ap.y - 6) * worldScale + offsetY;
        apertureZones[`aperture_${ap.id}`] = {
          type: 'circle',
          cx: sx,
          cy: sy,
          radius: 44 * worldScale,
        };
      }
    }

    // Exit Portal (sealed until Level Boss is defeated)
    ctx.save();
    const ex = world.exit.x;
    const ey = world.exit.y;
    const portalR = 34;
    ctx.beginPath();
    ctx.moveTo(ex - portalR, ey + 80);
    ctx.lineTo(ex - portalR, ey);
    ctx.arc(ex, ey, portalR, Math.PI, 0);
    ctx.lineTo(ex + portalR, ey + 80);
    ctx.closePath();

    const pGrad = ctx.createRadialGradient(ex, ey + 15, 4, ex, ey + 15, 62);
    if (world.exit.open) {
      pGrad.addColorStop(0, '#fff5d1');
      pGrad.addColorStop(0.45, '#7cc9bb');
      pGrad.addColorStop(1, '#18444b');
    } else {
      pGrad.addColorStop(0, '#4f352e');
      pGrad.addColorStop(0.6, '#231819');
      pGrad.addColorStop(1, '#091114');
    }
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    if (world.exit.open) {
      drawStarSparkle(ctx, ex, ey + 12, 14 + Math.sin(time * 3) * 3, 0.9, '#fff9e2');
    } else {
      ctx.strokeStyle = 'rgba(242, 164, 68, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - 24, ey + 10);
      ctx.lineTo(ex + 24, ey + 55);
      ctx.moveTo(ex + 24, ey + 10);
      ctx.lineTo(ex - 24, ey + 55);
      ctx.stroke();
      drawPadlockIcon(ctx, ex, ey + 32, 18, '#f2a444');
    }
    ctx.restore();

    // Level Boss & Boss Projectiles
    drawLevelBoss(ctx, world.boss, time);
    if (world.bossShots && world.bossShots.length > 0) {
      for (let i = 0; i < world.bossShots.length; i += 1) {
        const bs = world.bossShots[i];
        ctx.save();
        ctx.translate(bs.x, bs.y);
        const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, bs.radius * 1.8);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.45, bs.color || '#ff6b4a');
        sg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, bs.radius * 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bs.color || '#ff6b4a';
        ctx.beginPath();
        ctx.arc(0, 0, bs.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = PALETTE.inkStroke;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Special skin attack projectiles (Ceramic Pulse, Fireball, Frost Shard, Shadow Wave, Energy Leaf)
    if (world.projectiles && world.projectiles.length > 0) {
      for (let i = 0; i < world.projectiles.length; i += 1) {
        const proj = world.projectiles[i];
        const lifeRatio = clamp(proj.life / Math.max(0.01, proj.maxLife), 0, 1);
        ctx.save();
        ctx.translate(proj.x, proj.y);
        if (proj.vx < 0) ctx.scale(-1, 1);
        ctx.globalAlpha = Math.min(1, lifeRatio * 3.2);

        if (proj.kind === 'ceramic') {
          const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.radius * 1.9);
          glow.addColorStop(0, 'rgba(153, 230, 216, 0.85)');
          glow.addColorStop(1, 'rgba(59, 140, 142, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#99e6d8';
          ctx.strokeStyle = '#f2a444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (proj.kind === 'fire') {
          const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.radius * 2);
          glow.addColorStop(0, 'rgba(255, 226, 120, 0.85)');
          glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius * 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ff6b2b';
          ctx.beginPath();
          ctx.moveTo(proj.radius * 1.25, 0);
          ctx.quadraticCurveTo(0, -proj.radius * 0.95, -proj.radius * 1.35, -proj.radius * 0.35);
          ctx.quadraticCurveTo(-proj.radius * 0.7, 0, -proj.radius * 1.35, proj.radius * 0.35);
          ctx.quadraticCurveTo(0, proj.radius * 0.95, proj.radius * 1.25, 0);
          ctx.fill();

          ctx.fillStyle = '#fff3b0';
          ctx.beginPath();
          ctx.arc(proj.radius * 0.25, 0, proj.radius * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.kind === 'ice') {
          ctx.rotate(proj.angle * 0.25);
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#e0f7ff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(proj.radius * 1.35, 0);
          ctx.lineTo(0, -proj.radius * 0.72);
          ctx.lineTo(-proj.radius * 1.15, 0);
          ctx.lineTo(0, proj.radius * 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (proj.kind === 'shadow') {
          const sGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.radius * 1.9);
          sGlow.addColorStop(0, 'rgba(192, 132, 252, 0.75)');
          sGlow.addColorStop(1, 'rgba(46, 16, 101, 0)');
          ctx.fillStyle = sGlow;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#9333ea';
          ctx.strokeStyle = '#e9d5ff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(-proj.radius * 0.25, 0, proj.radius * 1.05, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.quadraticCurveTo(proj.radius * 0.2, 0, -proj.radius * 0.25, -proj.radius * 1.02);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (proj.kind === 'nature') {
          ctx.rotate(proj.angle);
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(proj.radius * 1.3, 0);
          ctx.quadraticCurveTo(0, -proj.radius * 0.85, -proj.radius * 1.25, 0);
          ctx.quadraticCurveTo(0, proj.radius * 0.85, proj.radius * 1.3, 0);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-proj.radius * 0.9, 0);
          ctx.lineTo(proj.radius * 0.95, 0);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Instant Thunder Lightning Arcs
    if (world.lightningArcs && world.lightningArcs.length > 0) {
      for (let i = 0; i < world.lightningArcs.length; i += 1) {
        const arc = world.lightningArcs[i];
        const alpha = clamp(arc.life / Math.max(0.01, arc.maxLife), 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#fef08a';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        const segs = 7;
        for (let s = 0; s <= segs; s += 1) {
          const t = s / segs;
          const px = arc.x0 + (arc.x1 - arc.x0) * t;
          const jitter = s === 0 || s === segs ? 0 : Math.sin(time * 75 + s * 4.7 + i) * 14;
          const py = arc.y0 + (arc.y1 - arc.y0) * t + jitter;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Playable Ceramic Adventurer
    drawCeramicAdventurer(ctx, world.player, time, skinDef);

    // FX particles (soft dust puffs + twinkling 4-point sparkles)
    for (let i = 0; i < world.fxParticles.length; i += 1) {
      const fx = world.fxParticles[i];
      const alpha = clamp(1 - fx.life / fx.maxLife, 0, 1);
      if (fx.kind === 'dust') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.68;
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate((fx.spin || 0) * fx.life);
        drawStarSparkle(ctx, 0, 0, fx.radius * (0.7 + alpha * 0.45), alpha, fx.color);
        ctx.restore();
      }
    }

    return apertureZones;
  }

  function renderIrisTunerOverlay(ctx, state, world, ap, width, height, scale, controls) {
    const fade = world.tunerOverlayAlpha !== undefined ? clamp(world.tunerOverlayAlpha, 0, 1) : 1;
    if (fade <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = fade;
    // Light translucent vignette so player & platform stay visible underneath for walk-away closing
    ctx.fillStyle = 'rgba(4, 11, 14, 0.24)';
    ctx.fillRect(0, 0, width, height);

    const cardW = clamp(420 * scale, 264, width - 32);
    const cardH = clamp(325 * scale, 245, Math.min(345, height * 0.56));
    const cardX = width * 0.5 - cardW * 0.5;
    const cardY = clamp(56 * scale, 38, Math.max(44, height * 0.14)) + (1 - fade) * 12;

    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 16);
    ctx.fillStyle = 'rgba(9, 27, 32, 0.93)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = ap.solved || ap.isNear ? PALETTE.pastelMint : PALETTE.amberBright;
    ctx.stroke();

    // Header, Difficulty Badge, Step Pips & Close button
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.pastelGold;
    ctx.font = `700 ${Math.round(clamp(15.5 * scale, 12, 17.5))}px "Palatino Linotype", Georgia, serif`;
    drawTrackedText(ctx, `${ap.label.toUpperCase()}  \u00b7  ${ap.difficultyLabel || 'EASY'}`, width * 0.5, cardY + 22 * scale, 1.4);

    if (ap.mechanicHint) {
      ctx.fillStyle = ap.stepFlash > 0 ? '#fff5c4' : PALETTE.pastelMint;
      ctx.font = `600 ${Math.round(clamp(9.5 * scale, 8, 11))}px "Segoe UI", system-ui, sans-serif`;
      const stepTag = ap.stepsTotal > 1 ? ` [STEP ${Math.min(ap.currentStep + 1, ap.stepsTotal)}/${ap.stepsTotal}]` : '';
      ctx.fillText(`${ap.mechanicHint}${stepTag}`, width * 0.5, cardY + 39 * scale);
    }

    const closeW = Math.round(clamp(74 * scale, 58, 84));
    const closeH = Math.round(clamp(28 * scale, 24, 32));
    const closeRect = {
      type: 'rect',
      x: cardX + cardW - closeW - 14 * scale,
      y: cardY + 12 * scale,
      width: closeW,
      height: closeH,
    };
    controls.closeTuner = closeRect;
    drawCeramicButton(ctx, closeRect, 'EXIT', {
      hoverProgress: state.ui.closeTunerHover,
      pressProgress: state.ui.closeTunerPress,
      fontSize: Math.round(clamp(11 * scale, 9.5, 12)),
      subtle: true,
      time: state.time,
      letterSpacing: 1.2,
    });

    // Interactive Golden Iris Artifact Dial
    const irisCx = width * 0.5;
    const irisCy = cardY + cardH * 0.47;
    const irisRadius = clamp(66 * scale, 46, 76);

    if ((ap.isNear || ap.stepFlash > 0) && !ap.solved) {
      const pulsePhase = (state.time * 1.7) % 1;
      ctx.beginPath();
      ctx.arc(irisCx, irisCy, irisRadius * (1.1 + pulsePhase * 0.38), 0, Math.PI * 2);
      ctx.strokeStyle =
        ap.stepFlash > 0
          ? `rgba(255, 224, 130, ${Math.min(1, ap.stepFlash * 1.8).toFixed(3)})`
          : `rgba(124, 201, 187, ${((1 - pulsePhase) * 0.75).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    if (ap.solved && ap.solveBurstTimer > 0) {
      const solveProg = 1 - clamp(ap.solveBurstTimer / 1.15, 0, 1);
      const burstAlpha = 1 - solveProg;
      const bloomR = irisRadius * (1.35 + solveProg * 0.45);
      const solveBloom = ctx.createRadialGradient(irisCx, irisCy, irisRadius * 0.2, irisCx, irisCy, bloomR);
      solveBloom.addColorStop(0, `rgba(255, 236, 170, ${(0.34 * burstAlpha).toFixed(3)})`);
      solveBloom.addColorStop(0.65, `rgba(124, 201, 187, ${(0.22 * burstAlpha).toFixed(3)})`);
      solveBloom.addColorStop(1, 'rgba(5, 16, 19, 0)');
      ctx.fillStyle = solveBloom;
      ctx.beginPath();
      ctx.arc(irisCx, irisCy, bloomR, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(irisCx, irisCy, irisRadius * (1.02 + solveProg * 0.65), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 232, 166, ${(0.9 * burstAlpha).toFixed(3)})`;
      ctx.lineWidth = 3.2 * (1 - solveProg * 0.5);
      ctx.stroke();
    }

    // Stone target notch outside iris bezel (visible in early levels, hidden on L9-10 master puzzles)
    const guideAlpha = ap.solved ? 1 : ap.guideOpacity !== undefined ? ap.guideOpacity : 0.85;
    if (guideAlpha > 0.01) {
      const targetScreenAngle = ap.targetAngle - Math.PI * 0.5;
      const notchDist = irisRadius + 12 * scale;
      ctx.save();
      ctx.globalAlpha = guideAlpha;
      ctx.fillStyle = ap.solved || ap.isNear ? PALETTE.pastelMint : PALETTE.amberBright;
      ctx.beginPath();
      ctx.arc(
        irisCx + Math.cos(targetScreenAngle) * notchDist,
        irisCy + Math.sin(targetScreenAngle) * notchDist,
        5.5 * scale,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = PALETTE.inkStroke;
      ctx.stroke();
      ctx.restore();
    }

    // Dual Resonance Meters (RING & FOCUS) for Hard/Master levels (L7-L10)
    if (ap.levelTier >= 7) {
      const meterW = 10 * scale;
      const meterH = irisRadius * 1.45;
      const meterY = irisCy - meterH * 0.5;
      const leftX = irisCx - irisRadius - 36 * scale;
      const rightX = irisCx + irisRadius + 26 * scale;

      const drawResMeter = (mx, val, lbl) => {
        ctx.save();
        drawRoundedRectPath(ctx, mx, meterY, meterW, meterH, 4);
        ctx.fillStyle = 'rgba(5, 16, 19, 0.85)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(124, 201, 187, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const fillH = Math.max(0, (meterH - 4) * clamp(val, 0, 1));
        if (fillH > 0) {
          drawRoundedRectPath(ctx, mx + 2, meterY + meterH - 2 - fillH, meterW - 4, fillH, 3);
          ctx.fillStyle = val > 0.85 ? PALETTE.pastelMint : PALETTE.amberBright;
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.mutedText;
        ctx.font = `700 ${Math.round(clamp(8.5 * scale, 7.5, 10))}px "Segoe UI", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(lbl, mx + meterW * 0.5, meterY + meterH + 11 * scale);
        ctx.restore();
      };
      drawResMeter(leftX, ap.angleCloseness || 0, 'RING');
      drawResMeter(rightX, ap.focusCloseness || 0, 'FOCUS');
    }

    drawIrisEmblem(
      ctx,
      irisCx,
      irisCy,
      irisRadius,
      ap.displayAngle,
      ap.displayFocus,
      0.85 + ap.resonance * 0.45
    );

    // Golden alignment pointer crest on bezel
    const pointerScreenAngle = ap.displayAngle - Math.PI * 0.5;
    const crestDist = irisRadius * 0.93;
    ctx.save();
    ctx.translate(
      irisCx + Math.cos(pointerScreenAngle) * crestDist,
      irisCy + Math.sin(pointerScreenAngle) * crestDist
    );
    ctx.rotate(pointerScreenAngle + Math.PI * 0.5);
    ctx.fillStyle = ap.isNear || ap.solved ? '#fff4c8' : PALETTE.amberBright;
    ctx.beginPath();
    ctx.moveTo(0, -8 * scale);
    ctx.lineTo(5.5 * scale, 4.5 * scale);
    ctx.lineTo(-5.5 * scale, 4.5 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();
    ctx.restore();

    if (ap.lockHoldTimer > 0 && !ap.solved) {
      const prog = clamp(ap.lockHoldTimer / ap.holdDuration, 0, 1);
      ctx.beginPath();
      ctx.arc(irisCx, irisCy, irisRadius + 6 * scale, -Math.PI * 0.5, -Math.PI * 0.5 + prog * Math.PI * 2);
      ctx.strokeStyle = PALETTE.pastelGold;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    controls.irisDial = {
      type: 'circle',
      cx: irisCx,
      cy: irisCy,
      radius: irisRadius + 20 * scale,
    };

    // Focus Slider inside tuner
    const sliderW = clamp(cardW - 88 * scale, 155, 295);
    const sliderY = cardY + cardH - 54 * scale;
    const trackX = irisCx - sliderW * 0.5;
    const trackH = 10 * scale;
    const normFocus = clamp((ap.displayFocus - 0.06) / 0.88, 0, 1);
    const targetNorm = clamp((ap.targetFocus - 0.06) / 0.88, 0, 1);

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = `600 ${Math.round(clamp(10 * scale, 8.5, 11.5))}px "Segoe UI", system-ui, sans-serif`;
    drawTrackedText(
      ctx,
      ap.solved
        ? 'IRIS SEAL AWAKENED!'
        : ap.isNear
          ? 'RESONANCE NEAR \u00b7 HOLD STEADY'
          : 'DRAG RING / J-L ROTATE \u00b7 WHEEL / I-K FOCUS \u00b7 WALK AWAY CLOSES',
      irisCx,
      sliderY - 17 * scale,
      0.8
    );

    drawRoundedRectPath(ctx, trackX, sliderY - trackH * 0.5, sliderW, trackH, trackH * 0.5);
    ctx.fillStyle = '#061317';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    if (guideAlpha > 0.01) {
      ctx.fillStyle = `rgba(124, 201, 187, ${(0.22 + guideAlpha * 0.45).toFixed(2)})`;
      ctx.fillRect(trackX + targetNorm * sliderW - 1.5, sliderY - trackH * 0.5, 3, trackH);
    }

    drawRoundedRectPath(
      ctx,
      trackX + 1,
      sliderY - trackH * 0.5 + 1,
      Math.max(trackH, normFocus * sliderW - 2),
      trackH - 2,
      trackH * 0.5
    );
    ctx.fillStyle = ap.isNear || ap.solved ? PALETTE.pastelGold : PALETTE.amber;
    ctx.fill();

    const knobX = trackX + normFocus * sliderW;
    ctx.beginPath();
    ctx.arc(knobX, sliderY, 11 * scale, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.pastelMint;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.inkStroke;
    ctx.stroke();

    controls.focusSlider = {
      type: 'rect',
      x: trackX - 16,
      y: sliderY - 22,
      width: sliderW + 32,
      height: 44,
      trackX,
      trackWidth: sliderW,
    };

    ctx.restore();
  }

  function renderPlatformerWorld(ctx, state, width, height, scale) {
    const world = state.platformer;
    if (!world) return;
    const activeSkin = CeramicAperture.Levels.getSkinById(state.progression.selectedSkin);

    const worldScale = CeramicAperture.Platformer
      ? CeramicAperture.Platformer.getWorldScale(world, height)
      : clamp(height / world.worldHeight, 0.52, 1.35);
    const offsetY = Math.max(0, (height - world.worldHeight * worldScale) * 0.5);
    const camX = world.camera.x;

    drawPlatformerBackground(ctx, world, width, height, scale);
    drawParticles(ctx, state.particles, width, height, state.time, 0, 0);

    // Draw world entities in camera transform (including smooth vertical camera tracking)
    ctx.save();
    ctx.translate(-camX * worldScale, offsetY - world.camera.y * worldScale);
    ctx.scale(worldScale, worldScale);
    const apertureZones = drawWorldEntities(ctx, world, worldScale, camX, offsetY - world.camera.y * worldScale, state.ui.hoveredId, activeSkin);
    ctx.restore();

    // Top HUD bar
    const padX = clamp(24 * scale, 14, 34);
    const padY = clamp(20 * scale, 12, 28);
    const lvl = world.levelDef;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const headerSize = Math.round(clamp(17 * scale, 13, 21));
    ctx.fillStyle = PALETTE.amberBright;
    ctx.font = `700 ${headerSize}px "Palatino Linotype", Georgia, serif`;
    ctx.fillText(`CHAMBER ${lvl.roman}  \u00b7  ${lvl.title.toUpperCase()}`, padX, padY);

    const subSize = Math.round(clamp(12 * scale, 10, 14));
    ctx.fillStyle = PALETTE.pastelMint;
    ctx.font = `600 ${subSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(
      `SYMBOLS ${world.collectedCount} / ${world.totalSymbols}  \u00b7  IRIS ${world.apertures.filter((a) => a.solved).length} / ${world.apertures.length}  \u00b7  COINS ${state.progression.coins}`,
      padX,
      padY + headerSize + 6
    );

    const powerSubSize = Math.round(clamp(11 * scale, 9.5, 13));
    ctx.fillStyle = activeSkin.id === 'ceramic' ? PALETTE.pastelMint : activeSkin.colors.light;
    ctx.font = `600 ${powerSubSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(
      `SKIN: ${activeSkin.name.toUpperCase()}  \u00b7  POWER: ${activeSkin.powerName.toUpperCase()} (CONTINUOUS [F])`,
      padX,
      padY + headerSize + subSize + 11
    );

    // Subtle coral screen-edge damage vignette on hit
    if (world.damageVignette > 0) {
      ctx.save();
      const vig = ctx.createRadialGradient(width * 0.5, height * 0.5, Math.min(width, height) * 0.25, width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
      vig.addColorStop(0, 'rgba(255, 80, 50, 0)');
      vig.addColorStop(1, `rgba(255, 72, 48, ${Math.min(0.42, world.damageVignette).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Player Health Bar with smooth trailing damage indicator
    const hpBarY = padY + headerSize + subSize + powerSubSize + 18;
    const hpBarW = Math.round(clamp(172 * scale, 130, 210));
    const hpBarH = Math.round(clamp(12 * scale, 10, 15));
    const hpRatio = clamp(world.player.hp / Math.max(1, world.player.maxHp), 0, 1);
    const dispHp = world.player.displayHp !== undefined ? world.player.displayHp : world.player.hp;
    const dispRatio = clamp(dispHp / Math.max(1, world.player.maxHp), 0, 1);

    drawRoundedRectPath(ctx, padX, hpBarY, hpBarW, hpBarH, 6);
    ctx.fillStyle = 'rgba(5, 16, 19, 0.85)';
    ctx.fill();
    if (dispRatio > hpRatio) {
      drawRoundedRectPath(ctx, padX + 2, hpBarY + 2, (hpBarW - 4) * dispRatio, hpBarH - 4, 4);
      ctx.fillStyle = 'rgba(255, 110, 82, 0.75)';
      ctx.fill();
    }
    if (hpRatio > 0) {
      drawRoundedRectPath(ctx, padX + 2, hpBarY + 2, (hpBarW - 4) * hpRatio, hpBarH - 4, 4);
      ctx.fillStyle = world.player.hasRelic ? '#ffe078' : hpRatio > 0.35 ? '#4ade80' : '#ff6b4a';
      ctx.fill();
    }
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = world.player.hurtInvuln > 0 ? '#7ce8ff' : world.player.hasRelic ? PALETTE.amberBright : 'rgba(124, 201, 187, 0.55)';
    drawRoundedRectPath(ctx, padX, hpBarY, hpBarW, hpBarH, 6);
    ctx.stroke();

    ctx.fillStyle = PALETTE.ivory;
    ctx.font = `700 ${Math.round(clamp(10 * scale, 8.5, 11.5))}px "Segoe UI", system-ui, sans-serif`;
    const hpPrefix = world.player.hasRelic ? 'AEGIS HP' : 'HP';
    ctx.fillText(`${hpPrefix} ${world.player.hp}/${world.player.maxHp}`, padX + hpBarW + 8, hpBarY + 1);
    ctx.restore();

    // Boss Health Bar & Sanctuary Equipment Mission tracker when in/near Boss Arena
    const inSanctuary = world.player.x >= world.arenaStartX - 180;
    if (inSanctuary && !world.levelComplete) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      if (world.boss && !world.boss.defeated) {
        const b = world.boss;
        const bossBaseY = width < 960 ? padY + headerSize + subSize + powerSubSize + 40 : padY;
        const bBarW = Math.round(clamp(320 * scale, 190, width * 0.44));
        const bBarH = Math.round(clamp(14 * scale, 11, 16));
        const bX = width * 0.5 - bBarW * 0.5;
        const bY = bossBaseY + 20 * scale;
        const bRatio = clamp(b.hp / Math.max(1, b.maxHp), 0, 1);

        ctx.fillStyle = PALETTE.amberBright;
        ctx.font = `700 ${Math.round(clamp(12.5 * scale, 10, 14.5))}px "Palatino Linotype", Georgia, serif`;
        ctx.fillText(`BOSS: ${b.name.toUpperCase()} (${b.hp}/${b.maxHp})`, width * 0.5, bossBaseY);

        drawRoundedRectPath(ctx, bX, bY, bBarW, bBarH, 7);
        ctx.fillStyle = 'rgba(6, 15, 18, 0.88)';
        ctx.fill();
        if (bRatio > 0) {
          drawRoundedRectPath(ctx, bX + 2, bY + 2, (bBarW - 4) * bRatio, bBarH - 4, 5);
          ctx.fillStyle = b.frozenTimer > 0 ? '#7dd3fc' : b.colors.accent;
          ctx.fill();
        }
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = b.frozenTimer > 0 ? '#bae6fd' : PALETTE.amberBright;
        drawRoundedRectPath(ctx, bX, bY, bBarW, bBarH, 7);
        ctx.stroke();

        // Equipment Mission tracker beneath Boss bar
        const eq = world.equipment;
        if (eq) {
          let missionMsg = 'RELIC UNLOCKED \u00b7 +SHIELD & 2X POWER';
          if (!eq.unlocked) {
            if (eq.missionMode === 'crystals') {
              const got = eq.crystals.filter((c) => c.collected).length;
              missionMsg = `RELIC MISSION: COLLECT CRYSTALS (${got}/${eq.crystals.length})`;
            } else if (eq.missionMode === 'minions') {
              const killed = eq.minionIds.filter((id) => {
                const m = world.hazards.find((hz) => hz.id === id);
                return m && m.defeated;
              }).length;
              missionMsg = `RELIC MISSION: DEFEAT MINIONS (${killed}/${eq.minionIds.length})`;
            } else {
              missionMsg = 'RELIC MISSION: TOUCH HIGH BEACON ABOVE BOSS';
            }
          }
          ctx.fillStyle = eq.unlocked ? '#ffe58c' : '#7ce8ff';
          ctx.font = `600 ${Math.round(clamp(10.5 * scale, 9, 12))}px "Segoe UI", system-ui, sans-serif`;
          ctx.fillText(missionMsg, width * 0.5, bY + bBarH + 6);
        }
      } else if (world.boss && world.boss.defeated) {
        ctx.fillStyle = PALETTE.pastelMint;
        ctx.font = `700 ${Math.round(clamp(13 * scale, 10.5, 15))}px "Palatino Linotype", Georgia, serif`;
        ctx.fillText('BOSS DEFEATED  \u00b7  EXIT DOOR UNSEALED!', width * 0.5, padY + 6);
      }
      ctx.restore();
    }

    // Top-right HUD buttons: RETRY, LEVELS, MENU
    const btnH = Math.round(clamp(34 * scale, 28, 40));
    const gap = Math.round(clamp(8 * scale, 6, 12));
    const menuW = Math.round(clamp(82 * scale, 66, 94));
    const levelsW = Math.round(clamp(88 * scale, 70, 102));
    const retryW = Math.round(clamp(84 * scale, 68, 96));

    const menuRect = { type: 'rect', x: width - padX - menuW, y: padY, width: menuW, height: btnH };
    const levelsRect = { type: 'rect', x: menuRect.x - gap - levelsW, y: padY, width: levelsW, height: btnH };
    const retryRect = { type: 'rect', x: levelsRect.x - gap - retryW, y: padY, width: retryW, height: btnH };

    const controls = {
      menu: menuRect,
      levels: levelsRect,
      retry: retryRect,
    };

    const hudBtnFont = Math.round(clamp(12 * scale, 10, 14));
    drawCeramicButton(ctx, retryRect, 'RETRY', {
      hoverProgress: state.ui.retryHover,
      pressProgress: state.ui.retryPress,
      fontSize: hudBtnFont,
      subtle: true,
      time: state.time,
      letterSpacing: 1.1,
    });
    drawCeramicButton(ctx, levelsRect, 'LEVELS', {
      hoverProgress: state.ui.levelsHover,
      pressProgress: state.ui.levelsPress,
      fontSize: hudBtnFont,
      subtle: true,
      time: state.time,
      letterSpacing: 1.1,
    });
    drawCeramicButton(ctx, menuRect, 'MENU', {
      hoverProgress: state.ui.menuHover,
      pressProgress: state.ui.menuPress,
      fontSize: hudBtnFont,
      subtle: true,
      time: state.time,
      letterSpacing: 1.1,
    });

    // Level Complete Overlay OR Non-Blocking Floating Iris Tuner + World HUD
    if (world.levelComplete) {
      const completeControls = {};
      ctx.save();
      ctx.fillStyle = 'rgba(4, 11, 14, 0.62)';
      ctx.fillRect(0, 0, width, height);

      const cardW = clamp(440 * scale, 268, width - 32);
      const cardH = clamp(185 * scale, 152, 210);
      const cardX = width * 0.5 - cardW * 0.5;
      const cardY = height * 0.5 - cardH * 0.5;

      drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 16);
      ctx.fillStyle = 'rgba(7, 22, 26, 0.95)';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = PALETTE.amberBright;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.pastelGold;
      ctx.font = `700 ${Math.round(clamp(22 * scale, 16, 26))}px "Palatino Linotype", Georgia, serif`;
      drawTrackedText(
        ctx,
        lvl.id === 10 ? 'ALL 10 CHAMBERS AWAKENED!' : `CHAMBER ${lvl.roman} COMPLETE!`,
        width * 0.5,
        cardY + 38 * scale,
        1.8
      );

      ctx.fillStyle = PALETTE.pastelMint;
      ctx.font = `600 ${Math.round(clamp(13 * scale, 11, 15))}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(
        `ANCIENT SYMBOLS COLLECTED: ${world.collectedCount} / ${world.totalSymbols}`,
        width * 0.5,
        cardY + 74 * scale
      );

      const hasNext = lvl.id < CeramicAperture.Levels.getTotalChambers();
      const bW = Math.round(clamp(hasNext ? 124 * scale : 140 * scale, 88, 146));
      const bH = Math.round(clamp(40 * scale, 34, 46));
      const bY = cardY + cardH - bH - 22 * scale;
      const bGap = 12 * scale;

      if (hasNext) {
        const totalW = bW * 3 + bGap * 2;
        const startX = width * 0.5 - totalW * 0.5;
        completeControls.nextLevel = { type: 'rect', x: startX, y: bY, width: bW, height: bH };
        completeControls.retry = { type: 'rect', x: startX + bW + bGap, y: bY, width: bW, height: bH };
        completeControls.levels = { type: 'rect', x: startX + (bW + bGap) * 2, y: bY, width: bW, height: bH };

        drawCeramicButton(ctx, completeControls.nextLevel, 'NEXT', {
          hoverProgress: state.ui.nextHover,
          pressProgress: state.ui.nextPress,
          fontSize: Math.round(clamp(13 * scale, 11, 15)),
          subtle: false,
          time: state.time,
          letterSpacing: 1.4,
        });
        drawCeramicButton(ctx, completeControls.retry, 'RETRY', {
          hoverProgress: state.ui.retryHover,
          pressProgress: state.ui.retryPress,
          fontSize: Math.round(clamp(13 * scale, 11, 15)),
          subtle: true,
          time: state.time,
          letterSpacing: 1.2,
        });
        drawCeramicButton(ctx, completeControls.levels, 'LEVELS', {
          hoverProgress: state.ui.levelsHover,
          pressProgress: state.ui.levelsPress,
          fontSize: Math.round(clamp(13 * scale, 11, 15)),
          subtle: true,
          time: state.time,
          letterSpacing: 1.2,
        });
      } else {
        const totalW = bW * 2 + bGap;
        const startX = width * 0.5 - totalW * 0.5;
        completeControls.retry = { type: 'rect', x: startX, y: bY, width: bW, height: bH };
        completeControls.levels = { type: 'rect', x: startX + bW + bGap, y: bY, width: bW, height: bH };

        drawCeramicButton(ctx, completeControls.retry, 'REPLAY', {
          hoverProgress: state.ui.retryHover,
          pressProgress: state.ui.retryPress,
          fontSize: Math.round(clamp(13 * scale, 11, 15)),
          subtle: false,
          time: state.time,
          letterSpacing: 1.4,
        });
        drawCeramicButton(ctx, completeControls.levels, 'LEVELS', {
          hoverProgress: state.ui.levelsHover,
          pressProgress: state.ui.levelsPress,
          fontSize: Math.round(clamp(13 * scale, 11, 15)),
          subtle: true,
          time: state.time,
          letterSpacing: 1.2,
        });
      }
      ctx.restore();
      state.ui.controls = completeControls;
      return;
    } else {
      // Register clickable in-world Iris pedestals & special power Attack button
      Object.assign(controls, apertureZones);

      const atkW = Math.round(clamp(124 * scale, 96, 146));
      const atkH = Math.round(clamp(42 * scale, 34, 48));
      const atkX = width - padX - atkW;
      const atkY = height - atkH - clamp(14 * scale, 10, 20);
      const atkRect = { type: 'rect', x: atkX, y: atkY, width: atkW, height: atkH };
      controls.powerAttack = atkRect;

      const hasPower = CeramicAperture.GameState.isSkinUnlocked(state, activeSkin.id);
      const ready = hasPower;

      ctx.save();
      const pressShift = (state.ui.powerPress || 0) * 2;
      const hoverBoost = state.ui.powerHover || 0;
      ctx.translate(0, pressShift);
      drawRoundedRectPath(ctx, atkX, atkY, atkW, atkH, 10);
      if (!hasPower) {
        ctx.fillStyle = 'rgba(10, 24, 28, 0.72)';
      } else {
        const atkGrad = ctx.createLinearGradient(atkX, atkY, atkX, atkY + atkH);
        atkGrad.addColorStop(0, hoverBoost > 0.25 ? activeSkin.colors.light : activeSkin.colors.mid);
        atkGrad.addColorStop(1, activeSkin.colors.dark);
        ctx.fillStyle = atkGrad;
      }
      ctx.fill();

      ctx.lineWidth = ready ? 1.8 + hoverBoost * 1.0 : 1.8;
      ctx.strokeStyle = !hasPower ? 'rgba(85, 125, 130, 0.4)' : activeSkin.colors.light;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = !hasPower ? PALETTE.mutedText : PALETTE.ivory;
      ctx.font = `700 ${Math.round(clamp(12 * scale, 10, 13.5))}px "Segoe UI", system-ui, sans-serif`;
      const atkLabel = hasPower ? 'ATTACK [F]' : 'LOCKED';
      ctx.fillText(atkLabel, atkX + atkW * 0.5, atkY + atkH * 0.52);
      ctx.restore();

      ctx.save();
      const hintText =
        width < 640
          ? 'A/D MOVE \u00b7 SPACE JUMP \u00b7 F POWER \u00b7 WALK NEAR IRIS \u00b7 R RETRY'
          : 'A/D OR \u2190/\u2192 MOVE  \u00b7  W/SPACE JUMP  \u00b7  F POWER  \u00b7  APPROACH IRIS TO TUNE  \u00b7  R RETRY';
      const hintSize = Math.round(clamp(11 * scale, 9, 12.5));
      ctx.font = `500 ${hintSize}px "Segoe UI", system-ui, sans-serif`;
      const maxHintW = Math.max(180, atkX - padX * 2);
      const bannerW = clamp(ctx.measureText(hintText).width + 30, 180, maxHintW);
      const bannerH = Math.round(clamp(34 * scale, 28, 40));
      const bannerX = Math.max(padX, Math.min(width * 0.5 - bannerW * 0.5, atkX - bannerW - 12));
      const bannerY = height - bannerH - clamp(14 * scale, 10, 20);

      drawRoundedRectPath(ctx, bannerX, bannerY, bannerW, bannerH, 8);
      ctx.fillStyle = 'rgba(6, 17, 20, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(242, 164, 68, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = PALETTE.ivory;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hintText, bannerX + bannerW * 0.5, bannerY + bannerH * 0.52, bannerW - 16);
      ctx.restore();

      const tunerId = world.activeApertureId || world.lastActiveApertureId;
      if (tunerId && world.tunerOverlayAlpha > 0.01) {
        const activeAp = world.apertures.find((a) => a.id === tunerId);
        if (activeAp) {
          const modalControls = {};
          renderIrisTunerOverlay(ctx, state, world, activeAp, width, height, scale, modalControls);
          if (world.activeApertureId) {
            state.ui.controls = Object.assign({}, modalControls, controls);
            return;
          }
        }
      }
    }

    state.ui.controls = controls;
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
    } else if (state.scene === SCENES.LEVEL_SELECT) {
      renderLevelSelect(ctx, state, width, height, scale);
    } else if (state.scene === SCENES.SKIN_SELECT) {
      renderSkinSelect(ctx, state, width, height, scale);
    } else if (state.scene === SCENES.PLAYING) {
      renderPlatformerWorld(ctx, state, width, height, scale);
    }

    renderTransitionVeil(ctx, width, height, state.transitionAlpha);
  }

  CeramicAperture.Renderer = {
    PALETTE,
    render,
  };
})();
