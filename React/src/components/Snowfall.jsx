import { useEffect, useRef } from 'react';
import useFetch from '../hooks/useFetch.js';

const DESKTOP_FLAKES = 80;
const MOBILE_FLAKES = 40;
const MOBILE_WIDTH = 768;

function createFlakes(width, height, count) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 0.8 + Math.random() * 2.2,
    speed: 12 + Math.random() * 28,
    drift: -12 + Math.random() * 24,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.35 + Math.random() * 0.5,
  }));
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Snowfall() {
  const { data } = useFetch('/profile');
  const canvasRef = useRef(null);
  const enabled = data?.snow_enabled === true;

  useEffect(() => {
    if (!enabled || prefersReducedMotion()) {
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
      const ratio = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = width <= MOBILE_WIDTH ? MOBILE_FLAKES : DESKTOP_FLAKES;
      flakes = createFlakes(width, height, count);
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
        flake.phase += delta * 0.8;
        flake.y += flake.speed * delta;
        flake.x += Math.sin(flake.phase) * flake.drift * delta;

        if (flake.y - flake.radius > height) {
          flake.y = -flake.radius;
          flake.x = Math.random() * width;
        }

        if (flake.x < -flake.radius) {
          flake.x = width + flake.radius;
        } else if (flake.x > width + flake.radius) {
          flake.x = -flake.radius;
        }

        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        context.fill();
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
  }, [enabled]);

  if (!enabled || prefersReducedMotion()) {
    return null;
  }

  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
}

export default Snowfall;
