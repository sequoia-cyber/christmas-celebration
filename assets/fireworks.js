/* Lightweight, reduced-motion-aware fireworks for the first-screen night sky. */
(function () {
  'use strict';

  const canvas = document.getElementById('fireworksCanvas');
  const hero = document.querySelector('.hero');
  const trigger = document.getElementById('fireworksBtn');
  if (!canvas || !hero) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 4;
  const lowCpu = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
  const isLowPower = coarsePointer || Boolean(lowMemory) || Boolean(lowCpu);

  const MAX_PARTICLES = isLowPower ? 46 : 92;
  const DPR_CAP = isLowPower ? 1.25 : 1.75;
  const COLORS = ['#ffe9a8', '#f6c96a', '#ff7a6b', '#74d6a8', '#9ecbff', '#ffb8d6'];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let rockets = [];
  let rafId = 0;
  let running = false;
  let lastFrame = 0;
  let toastTimer = 0;

  function notify(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-show'), 2400);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
  }

  function randomColor() {
    return COLORS[Math.floor(Math.random() * COLORS.length)];
  }

  function addParticle(x, y, angle, speed, color, life) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      life,
      maxLife: life,
      size: isLowPower ? 1.4 : 1.8
    });
  }

  function burst(x, y, color) {
    const count = isLowPower ? 30 : 58;
    const baseSpeed = isLowPower ? 2.4 : 3.4;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - .5) * .22;
      const speed = baseSpeed * (.55 + Math.random() * .75);
      addParticle(x, y, angle, speed, color || randomColor(), 42 + Math.random() * 28);
    }
  }

  function launch(x, y) {
    if (reducedMotion) {
      notify('已按“减少动态效果”偏好关闭烟花动画');
      return;
    }
    if (document.hidden) return;

    const targetX = Math.max(24, Math.min(width - 24, x));
    const targetY = Math.max(height * .12, Math.min(height * .58, y));
    const startX = targetX + (Math.random() - .5) * 36;
    const startY = height + 12;
    const flightFrames = Math.max(28, Math.min(48, (startY - targetY) / 9));

    rockets.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX,
      targetY,
      frame: 0,
      flightFrames,
      color: randomColor()
    });

    if (!running) {
      running = true;
      lastFrame = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function loop(now) {
    const delta = Math.min(2.2, (now - lastFrame) / 16.67 || 1);
    lastFrame = now;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const rocket = rockets[i];
      rocket.frame += delta;
      const progress = Math.min(1, rocket.frame / rocket.flightFrames);
      const eased = 1 - Math.pow(1 - progress, 2);
      rocket.x = rocket.startX + (rocket.targetX - rocket.startX) * eased;
      rocket.y = rocket.startY + (rocket.targetY - rocket.startY) * eased;

      ctx.globalAlpha = .9;
      ctx.fillStyle = rocket.color;
      ctx.beginPath();
      ctx.arc(rocket.x, rocket.y, 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (Math.random() < .55) {
        addParticle(
          rocket.x,
          rocket.y,
          Math.PI / 2 + (Math.random() - .5) * .8,
          .45 + Math.random() * .5,
          rocket.color,
          18 + Math.random() * 12
        );
      }

      if (progress >= 1) {
        burst(rocket.targetX, rocket.targetY, rocket.color);
        rockets.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= delta;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      p.vx *= Math.pow(.985, delta);
      p.vy = p.vy * Math.pow(.985, delta) + .045 * delta;
      p.x += p.vx * delta;
      p.y += p.vy * delta;

      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    if (rockets.length || particles.length) {
      rafId = requestAnimationFrame(loop);
    } else {
      running = false;
      ctx.clearRect(0, 0, width, height);
    }
  }

  hero.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const interactive = event.target.closest(
      'a, button, input, textarea, select, label, .card-studio, .modal, .header, .gift-card'
    );
    if (interactive) return;
    launch(event.clientX, event.clientY);
  }, { passive: true });

  trigger?.addEventListener('click', () => {
    const x = width * (.32 + Math.random() * .36);
    const y = height * (.2 + Math.random() * .18);
    launch(x, y);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      running = false;
      particles = [];
      rockets = [];
      ctx.clearRect(0, 0, width, height);
    }
  });

  window.addEventListener('resize', resize, { passive: true });
  resize();

  window.NoelFireworks = { launch, resize };
})();
