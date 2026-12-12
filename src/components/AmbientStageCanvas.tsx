import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  isStar: boolean;
  isBright: boolean;
  isBokeh: boolean;
}

interface SmokeWisp {
  side: 'left' | 'right';
  baseY: number;
  offsetX: number;
  width: number;
  height: number;
  phase: number;
  speed: number;
  opacity: number;
}

interface AmbientStageCanvasProps {
  isLive: boolean;
  density?: 'standard' | 'lush';
  className?: string;
}

function createRadialSprite(
  radius: number,
  stops: Array<[number, string]>
): HTMLCanvasElement {
  const size = radius * 2;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sCtx = sprite.getContext('2d');
  if (!sCtx) return sprite;

  const grad = sCtx.createRadialGradient(radius, radius, 0, radius, radius, radius);
  for (let i = 0; i < stops.length; i++) {
    grad.addColorStop(stops[i][0], stops[i][1]);
  }
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, size, size);
  return sprite;
}

export const AmbientStageCanvas: React.FC<AmbientStageCanvasProps> = ({
  isLive,
  density = 'lush',
  className = 'z-0',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    if (!isLive) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Pre-render soft radial glow sprites once to avoid per-frame CanvasGradient allocations
    const bokehSprite = createRadialSprite(32, [
      [0, 'rgba(255, 248, 196, 0.95)'],
      [0.45, 'rgba(245, 184, 0, 0.55)'],
      [1, 'rgba(212, 175, 55, 0)'],
    ]);
    const brightHaloSprite = createRadialSprite(24, [
      [0, 'rgba(255, 248, 196, 0.9)'],
      [0.45, 'rgba(245, 184, 0, 0.36)'],
      [1, 'rgba(245, 184, 0, 0)'],
    ]);
    const smokeSprite = createRadialSprite(96, [
      [0, 'rgba(245, 184, 0, 1)'],
      [0.45, 'rgba(212, 175, 55, 0.45)'],
      [1, 'rgba(13, 43, 34, 0)'],
    ]);

    let animationFrameId = 0;
    let width = 0;
    let height = 0;

    const particles: Particle[] = [];
    const wisps: SmokeWisp[] = [];

    const initEntities = () => {
      particles.length = 0;
      wisps.length = 0;

      const areaDivisor = density === 'lush' ? 12500 : 18500;
      const maxCount = density === 'lush' ? 120 : 75;
      const minCount = density === 'lush' ? 56 : 36;
      const particleCount = Math.min(
        maxCount,
        Math.max(minCount, Math.floor((width * height) / areaDivisor))
      );

      for (let i = 0; i < particleCount; i++) {
        const roll = Math.random();
        const isBokeh = density === 'lush' && roll < 0.16;
        const isBright = !isBokeh && Math.random() < 0.36;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * (isBokeh ? 0.16 : 0.24),
          vy: (isBokeh ? -0.1 : -0.14) - Math.random() * 0.34,
          size: isBokeh
            ? 4.2 + Math.random() * 6.5
            : isBright
            ? 1.4 + Math.random() * 2.2
            : 0.7 + Math.random() * 1.5,
          alpha: isBokeh
            ? 0.14 + Math.random() * 0.2
            : isBright
            ? 0.45 + Math.random() * 0.5
            : 0.2 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          speed: isBokeh ? 0.008 + Math.random() * 0.015 : 0.015 + Math.random() * 0.03,
          isStar: !isBokeh && Math.random() < 0.22,
          isBright,
          isBokeh,
        });
      }

      const wispCount = 8;
      for (let i = 0; i < wispCount; i++) {
        wisps.push({
          side: i % 2 === 0 ? 'left' : 'right',
          baseY: (i / wispCount) * height * 1.1,
          offsetX: Math.random() * 80,
          width: 140 + Math.random() * 140,
          height: 220 + Math.random() * 180,
          phase: Math.random() * Math.PI * 2,
          speed: 0.004 + Math.random() * 0.004,
          opacity: 0.045 + Math.random() * 0.04,
        });
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initEntities();
    };

    const drawFourPointStar = (x: number, y: number, r: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(255, 248, 196, ${alpha})`;
      ctx.beginPath();
      const inner = r * 0.24;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const radius = i % 2 === 0 ? r * 1.75 : inner;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawSmokePlume = (wisp: SmokeWisp, t: number) => {
      const driftX = Math.sin(t * wisp.speed + wisp.phase) * 28;
      const driftY = Math.cos(t * wisp.speed * 0.8 + wisp.phase) * 32;
      const anchorX =
        wisp.side === 'left'
          ? wisp.offsetX + driftX
          : width - wisp.offsetX - driftX;
      const anchorY =
        ((wisp.baseY - t * 0.14 + height * 1.4) % (height * 1.4)) -
        height * 0.2 +
        driftY;

      ctx.save();
      ctx.globalAlpha = wisp.opacity;
      ctx.translate(anchorX, anchorY);
      ctx.rotate(Math.sin(t * 0.002 + wisp.phase) * 0.28);
      ctx.drawImage(
        smokeSprite,
        -wisp.width,
        -wisp.height,
        wisp.width * 2,
        wisp.height * 2
      );
      ctx.restore();
    };

    let tick = 0;
    const render = () => {
      if (document.hidden) {
        animationFrameId = window.requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < wisps.length; i++) {
        drawSmokePlume(wisps[i], tick);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.x += p.vx + Math.sin(tick * 0.012 + p.phase) * 0.18;
          p.y += p.vy + Math.cos(tick * 0.009 + p.phase) * 0.06;
          p.phase += p.speed;

          if (p.y < -16) {
            p.y = height + 16;
            p.x = Math.random() * width;
          }
          if (p.x < -16) p.x = width + 16;
          if (p.x > width + 16) p.x = -16;
        }

        const twinkle = 0.4 + 0.6 * Math.sin(p.phase);
        const finalAlpha = p.alpha * twinkle;

        if (p.isBokeh) {
          ctx.save();
          ctx.globalAlpha = finalAlpha;
          ctx.drawImage(
            bokehSprite,
            p.x - p.size,
            p.y - p.size,
            p.size * 2,
            p.size * 2
          );
          ctx.restore();
        } else if (p.isStar) {
          drawFourPointStar(p.x, p.y, p.size * 1.45, finalAlpha);
        } else {
          if (p.isBright) {
            const haloRadius = p.size * 3.4;
            ctx.save();
            ctx.globalAlpha = finalAlpha;
            ctx.drawImage(
              brightHaloSprite,
              p.x - haloRadius,
              p.y - haloRadius,
              haloRadius * 2,
              haloRadius * 2
            );
            ctx.restore();
          }
          ctx.fillStyle = p.isBright
            ? `rgba(255, 248, 196, ${finalAlpha})`
            : `rgba(245, 184, 0, ${finalAlpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        tick += 1;
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    resize();
    render();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [density, isLive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 transition-opacity duration-1000 ${className} ${
        isLive ? 'opacity-95' : 'opacity-0'
      }`}
    />
  );
};
