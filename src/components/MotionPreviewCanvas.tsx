import React, { useEffect, useRef } from 'react';

interface ScenePreviewProps {
  mode: 'scene';
  sceneId: string;
  accentHex: string;
  bgPrimaryHex: string;
  bgSecondaryHex: string;
  badgeText: string;
  headlineText: string;
  ctaText: string;
  height?: number;
}

interface BackgroundPreviewProps {
  mode: 'background';
  backgroundId: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  speed?: number;
  height?: number;
}

type Props = ScenePreviewProps | BackgroundPreviewProps;

export const MotionPreviewCanvas: React.FC<Props> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const height = props.height ?? 170;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const tSec = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (props.mode === 'scene') {
        drawSceneFrame(ctx, w, h, tSec, props);
      } else {
        drawBackgroundFrame(ctx, w, h, tSec, props);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [props]);

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={270}
      style={{
        width: '100%',
        height,
        display: 'block',
        borderRadius: 8,
        border: '1px solid var(--border-hairline)',
        background: '#060709',
      }}
    />
  );
};

function drawSceneFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  p: ScenePreviewProps
) {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.5, w * 0.72);
  grad.addColorStop(0, p.bgPrimaryHex);
  grad.addColorStop(1, p.bgSecondaryHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const cycle = (t % 5) / 5;
  const ease = Math.min(1, cycle * 2.2);
  const eased = 1 - Math.pow(1 - ease, 3);

  ctx.save();
  if (p.sceneId === 'jawhar-product-showcase') {
    const cx = w * 0.7;
    const cy = h * 0.52;
    ctx.strokeStyle = p.accentHex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, h * 0.28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * eased);
    ctx.stroke();

    const floatY = Math.sin(t * 2) * 5;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx - 38, cy - 42 + floatY, 76, 84, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.accentHex;
    ctx.fillRect(w * 0.08, h * 0.33, 36 * eased, 3);
    drawLeftCopy(ctx, w, h, p, eased);
  } else if (p.sceneId === 'jawhar-luxury-perfume') {
    ctx.strokeStyle = p.accentHex;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(w * 0.07, h * 0.1, w * 0.86 * eased, h * 0.8);

    const scale = 0.94 + Math.sin(t * 0.8) * 0.04;
    ctx.save();
    ctx.translate(w * 0.5, h * 0.44);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(224,190,120,0.12)';
    ctx.strokeStyle = p.accentHex;
    ctx.beginPath();
    ctx.roundRect(-24, -34, 48, 68, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawCenterCopy(ctx, w, h, p, eased, 0.19, 0.75, 0.85);
  } else if (p.sceneId === 'jawhar-food-bistro') {
    ctx.save();
    ctx.translate(w * 0.78, h * 0.5);
    ctx.rotate(-0.2);
    ctx.fillStyle = `${p.accentHex}2a`;
    ctx.fillRect(-75, -h, 150, h * 2);
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.72, h * 0.5);
    ctx.rotate(t * 0.35);
    ctx.strokeStyle = p.accentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.restore();

    drawLeftCopy(ctx, w, h, p, eased);
  } else if (p.sceneId === 'jawhar-tech-launch') {
    ctx.strokeStyle = `${p.accentHex}26`;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(w * 0.7, h * 0.5);
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = p.accentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.28, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(56,189,248,0.12)';
    ctx.strokeStyle = p.accentHex;
    ctx.beginPath();
    ctx.roundRect(w * 0.57, h * 0.33, w * 0.26, h * 0.34, 6);
    ctx.fill();
    ctx.stroke();

    drawLeftCopy(ctx, w, h, p, eased);
  } else {
    // Cinematic promo
    const glowGrad = ctx.createLinearGradient(w * 0.1, h * 0.52, w * 0.9, h * 0.52);
    glowGrad.addColorStop(0, 'transparent');
    glowGrad.addColorStop(0.5, p.accentHex);
    glowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(w * 0.08, h * 0.51, w * 0.84 * eased, 2.5);

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h * 0.11);
    ctx.fillRect(0, h * 0.89, w, h * 0.11);

    drawCenterCopy(ctx, w, h, p, eased, 0.36, 0.5, 0.65);
  }
  ctx.restore();
}

function drawLeftCopy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: ScenePreviewProps,
  eased: number
) {
  ctx.globalAlpha = eased;
  ctx.textAlign = 'left';
  ctx.fillStyle = p.accentHex;
  ctx.font = '600 9px Segoe UI, sans-serif';
  ctx.fillText(p.badgeText.slice(0, 30), w * 0.08, h * 0.3);

  ctx.fillStyle = '#F3F4F8';
  ctx.font = '700 20px Segoe UI, sans-serif';
  ctx.fillText(p.headlineText.slice(0, 18), w * 0.08, h * 0.49);

  ctx.fillStyle = p.accentHex;
  ctx.font = '600 10px Segoe UI, sans-serif';
  ctx.fillText(p.ctaText.slice(0, 26), w * 0.08, h * 0.63);
  ctx.globalAlpha = 1;
}

function drawCenterCopy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: ScenePreviewProps,
  eased: number,
  y1: number,
  y2: number,
  y3: number
) {
  ctx.globalAlpha = eased;
  ctx.textAlign = 'center';
  ctx.fillStyle = p.accentHex;
  ctx.font = '600 9px Segoe UI, sans-serif';
  ctx.fillText(p.badgeText.slice(0, 36), w * 0.5, h * y1);

  ctx.fillStyle = '#F7F4EC';
  ctx.font = '700 21px Segoe UI, sans-serif';
  ctx.fillText(p.headlineText.slice(0, 22), w * 0.5, h * y2);

  ctx.fillStyle = p.accentHex;
  ctx.font = '600 10px Segoe UI, sans-serif';
  ctx.fillText(p.ctaText.slice(0, 30), w * 0.5, h * y3);
  ctx.globalAlpha = 1;
}

function drawBackgroundFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  p: BackgroundPreviewProps
) {
  const spd = p.speed ?? 1;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, p.primaryHex);
  g.addColorStop(1, p.secondaryHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const id = p.backgroundId;
  if (id === 'bg-obsidian-gold-horizon' || id === 'bg-teal-amber-cinema' || id === 'bg-volumetric-rim-glow') {
    const x = w * (0.5 + Math.sin(t * spd * 0.8) * 0.22);
    const y = h * (0.45 + Math.cos(t * spd * 0.6) * 0.14);
    const orb = ctx.createRadialGradient(x, y, 5, x, y, w * 0.45);
    orb.addColorStop(0, `${p.accentHex}70`);
    orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);
  } else if (id === 'bg-champagne-grid' || id === 'bg-cyber-data-horizon') {
    ctx.strokeStyle = `${p.accentHex}38`;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    if (id === 'bg-cyber-data-horizon') {
      const scanY = ((t * spd * 70) % h);
      ctx.fillStyle = p.accentHex;
      ctx.fillRect(0, scanY, w, 2);
    }
  } else if (id === 'bg-kinetic-concentric-rings') {
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(t * spd * (i % 2 === 0 ? 0.5 : -0.4) + i);
      ctx.strokeStyle = `${p.accentHex}88`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + i * 24, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
    }
  } else if (id === 'bg-ambient-gold-dust') {
    for (let i = 0; i < 16; i += 1) {
      const px = ((i * 73 + t * spd * (10 + (i % 4) * 5)) % w);
      const py = h - ((i * 41 + t * spd * (14 + (i % 3) * 6)) % h);
      ctx.fillStyle = `${p.accentHex}99`;
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Silk, Liquid Aura, Atelier Smoke
    for (let i = 0; i < 3; i += 1) {
      const cx = w * (0.25 + i * 0.25) + Math.sin(t * spd * 0.7 + i) * 35;
      const cy = h * 0.5 + Math.cos(t * spd * 0.5 + i * 2) * 28;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.36);
      rg.addColorStop(0, `${p.accentHex}44`);
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
  }
}
