import { useEffect, useRef } from 'react';

const DESKTOP_FLAKES = 40;
const MOBILE_FLAKES = 20;
const MOBILE_WIDTH = 768;
const SPRITE_RADII = [7, 9, 11, 14, 17];
const COLORS = [
  { stroke: 'rgba(255, 255, 255, 0.92)', gold: false },
  { stroke: 'rgba(198, 228, 255, 0.9)', gold: false },
  { stroke: 'rgba(255, 214, 140, 0.92)', gold: true },
];

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createSprite(radius, color, ratio) {
  const padding = 4;
  const size = Math.ceil((radius + padding) * 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(size * ratio);
  canvas.height = Math.ceil(size * ratio);

  const context = canvas.getContext('2d');
  if (!context) {
    return null;
  }

  context.scale(ratio, ratio);
  context.translate(size / 2, size / 2);
  context.strokeStyle = color.stroke;
  context.lineWidth = Math.max(0.7, radius * 0.08);
  context.lineCap = 'round';

  for (let arm = 0; arm < 6; arm += 1) {
    context.save();
    context.rotate((Math.PI / 3) * arm);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -radius);

    for (const position of [0.45, 0.72]) {
      const length = radius * 0.32 * (1 - position * 0.45);
      const y = -radius * position;
      context.moveTo(0, y);
      context.lineTo(-length, y - length);
      context.moveTo(0, y);
      context.lineTo(length, y - length);
    }

    context.stroke();
    context.restore();
  }

  return { canvas, size, gold: color.gold };
}

function createSprites(ratio) {
  const sprites = [];

  for (const radius of SPRITE_RADII) {
    for (const color of COLORS) {
      const sprite = createSprite(radius, color, ratio);
      if (sprite) {
        sprites.push(sprite);
      }
    }
  }

  return sprites;
}

function createFlakes(width, height, count, sprites) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    sprite: sprites[Math.floor(Math.random() * sprites.length)],
    scale: 0.75 + Math.random() * 0.5,
    speed: 10 + Math.random() * 22,
    drift: -10 + Math.random() * 20,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    spin: -0.35 + Math.random() * 0.7,
    opacity: 0.45 + Math.random() * 0.45,
  }));
}

function Snowflakes() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      return undefined;
    }

    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      return undefined;
    }

    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let previous = 0;
    let running = true;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = width <= MOBILE_WIDTH ? MOBILE_FLAKES : DESKTOP_FLAKES;
      flakes = createFlakes(width, height, count, createSprites(ratio));
    }

    function draw(now) {
      if (!running) {
        return;
      }

      if (!previous) {
        previous = now;
      }

      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;

      context.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.phase += delta * 0.9;
        flake.y += flake.speed * delta;
        flake.x += Math.sin(flake.phase) * flake.drift * delta;
        flake.rotation += flake.spin * delta;

        const size = flake.sprite.size * flake.scale;
        const half = size / 2;

        if (flake.y - half > height) {
          flake.y = -half;
          flake.x = Math.random() * width;
        }

        if (flake.x < -half) {
          flake.x = width + half;
        } else if (flake.x > width + half) {
          flake.x = -half;
        }

        const twinkle = flake.sprite.gold
          ? 0.75 + 0.25 * Math.sin(flake.phase * 2)
          : 1;

        context.save();
        context.translate(flake.x, flake.y);
        context.rotate(flake.rotation);
        context.globalAlpha = flake.opacity * twinkle;
        context.drawImage(flake.sprite.canvas, -half, -half, size, size);
        context.restore();
      }

      frame = window.requestAnimationFrame(draw);
    }

    function handleVisibility() {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(frame);
      } else if (!running) {
        running = true;
        previous = 0;
        frame = window.requestAnimationFrame(draw);
      }
    }

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);
    frame = window.requestAnimationFrame(draw);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  if (prefersReducedMotion()) {
    return null;
  }

  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
}

export default Snowflakes;
