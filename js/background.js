
(function () {
  'use strict';

  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let W = 0, H = 0;
  let running = false;
  let rafId = 0;

  
  const pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, down: false, active: false };

  
  const particles = [];
  const orbs = [];
  const waves = [];
  const ripples = [];

  function isPerf() {
    return document.body.classList.contains('perf-mode');
  }

  function getCounts() {
    const perf = isPerf();
    const isMobile = innerWidth < 700;
    return {
      pCount: perf ? (isMobile ? 18 : 32) : (isMobile ? 42 : 88),
      orbCount: perf ? 2 : (isMobile ? 3 : 4),
      waveCount: perf ? 1 : (isMobile ? 2 : 3),
    };
  }

  function rand(min, max) { return min + Math.random() * (max - min); }

  function buildParticles() {
    particles.length = 0;
    const { pCount } = getCounts();
    for (let i = 0; i < pCount; i++) {
      particles.push({
        x: rand(0, W), y: rand(0, H),
        vx: rand(-0.16, 0.16), vy: rand(-0.12, 0.12),
        ex: 0, ey: 0,                      
        r: rand(0.6, 1.9),
        tw: rand(0, Math.PI * 2),          
      });
    }
  }

  function buildOrbs() {
    orbs.length = 0;
    const { orbCount } = getCounts();
    const maxR = Math.min(210, W * 0.35);
    for (let i = 0; i < orbCount; i++) {
      const r = rand(80, Math.max(110, maxR));
      orbs.push({
        bx: rand(r, Math.max(r + 1, W - r)), by: rand(r * 0.6, Math.max(r * 0.6 + 1, H - r * 0.6)),
        r,
        ampX: rand(20, 60), ampY: rand(16, 46),
        fx: rand(0.05, 0.12), fy: rand(0.04, 0.1),
        ph: rand(0, Math.PI * 2),
        dx: 0, dy: 0, vx: 0, vy: 0,        
        drag: false,
        hue: rand(-14, 14),                
      });
    }
  }

  function buildWaves() {
    waves.length = 0;
    const { waveCount } = getCounts();
    for (let i = 0; i < waveCount; i++) {
      waves.push({
        baseY: H * (0.68 + i * 0.09),
        amp: rand(10, 26),
        k: rand(0.0035, 0.007),
        speed: rand(0.25, 0.6) * (i % 2 ? -1 : 1),
        ph: rand(0, Math.PI * 2),
        alpha: 0.045 + i * 0.012,
      });
    }
  }

  function resize() {
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildParticles();
    buildOrbs();
    buildWaves();
    if (reduced) drawFrame(0);            
  }

  
  const REPEL_R = 130;

  function updateParticles() {
    for (const p of particles) {
      
      p.x += p.vx + p.ex;
      p.y += p.vy + p.ey;
      
      p.ex *= 0.9; p.ey *= 0.9;

      
      if (pointer.active) {
        const dx = p.x - pointer.sx, dy = p.y - pointer.sy;
        const d = Math.hypot(dx, dy);
        if (d < REPEL_R && d > 0.01) {
          const f = (1 - d / REPEL_R);
          const boost = pointer.down ? 2.4 : 1;
          p.ex += (dx / d) * f * 0.9 * boost;
          p.ey += (dy / d) * f * 0.9 * boost;
        }
      }

      
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
    }
  }

  function updateOrbs(t) {
    for (const o of orbs) {
      if (o.drag) continue; 
      
      const tx = Math.sin(t * 0.00012 * o.fx * 10 + o.ph) * o.ampX;
      const ty = Math.cos(t * 0.0001 * o.fy * 10 + o.ph * 1.3) * o.ampY;
      
      let px = 0, py = 0;
      if (pointer.active) {
        const cx = o.bx + o.dx + tx, cy = o.by + o.dy + ty;
        const dx = cx - pointer.sx, dy = cy - pointer.sy;
        const d = Math.hypot(dx, dy);
        const range = o.r + 140;
        if (d < range && d > 0.01) {
          const f = (1 - d / range);
          px = (dx / d) * f * 46;
          py = (dy / d) * f * 46;
        }
      }
      
      o.vx += ((tx + px - o.dx) * 0.014);
      o.vy += ((ty + py - o.dy) * 0.014);
      o.vx *= 0.92; o.vy *= 0.92;
      o.dx += o.vx; o.dy += o.vy;
    }
  }

  function updateRipples() {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += rp.vr;
      rp.vr *= 0.984;
      rp.life -= 0.014;
      if (rp.life <= 0) ripples.splice(i, 1);
    }
  }

  
  function drawParticles() {
    
    ctx.lineWidth = 1;
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        if (Math.abs(dx) > 110 || Math.abs(dy) > 110) continue;
        const d = Math.hypot(dx, dy);
        if (d < 110) {
          const alpha = (1 - d / 110) * 0.075;
          ctx.strokeStyle = 'rgba(220,228,255,' + alpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    
    const t = performance.now() * 0.001;
    for (const p of particles) {
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.4 + p.tw));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(235,240,255,' + (0.34 * tw).toFixed(3) + ')';
      ctx.fill();
    }
  }

  function drawOrbs() {
    for (const o of orbs) {
      const x = o.bx + o.dx, y = o.by + o.dy;
      
      const layers = 3;
      for (let i = layers; i >= 1; i--) {
        const rr = o.r * (0.55 + 0.225 * i);
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, 6.2832);
        ctx.fillStyle = 'rgba(205,218,255,' + (0.012 + 0.004 * (layers - i)) + ')';
        ctx.fill();
      }
      
      if (!isPerf()) {
        ctx.save();
        ctx.shadowColor = 'rgba(190,208,255,0.10)';
        ctx.shadowBlur = 42;
        ctx.beginPath();
        ctx.arc(x, y, o.r, 0, 6.2832);
        ctx.strokeStyle = 'rgba(255,255,255,0.035)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      
      ctx.beginPath();
      ctx.ellipse(x - o.r * 0.3, y - o.r * 0.34, o.r * 0.16, o.r * 0.09, -0.5, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();
    }
  }

  function drawWaves(t) {
    ctx.lineWidth = 1.2;
    for (const w of waves) {
      ctx.strokeStyle = 'rgba(215,224,255,' + w.alpha.toFixed(3) + ')';
      ctx.beginPath();
      const step = 14;
      for (let x = -20; x <= W + 20; x += step) {
        let y = w.baseY + Math.sin(x * w.k + t * 0.001 * w.speed + w.ph) * w.amp;
        
        if (pointer.active) {
          const dx = x - pointer.sx;
          const dy = w.baseY - pointer.sy;
          const d = Math.hypot(dx, dy);
          const range = 190;
          if (d < range && d > 0.01) {
            const f = 1 - d / range;
            y += (dy / d) * f * 34;
          }
        }
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function drawRipples() {
    for (const rp of ripples) {
      const a = rp.life * 0.32;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, 6.2832);
      ctx.strokeStyle = 'rgba(225,234,255,' + a.toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r * 0.72, 0, 6.2832);
      ctx.strokeStyle = 'rgba(225,234,255,' + (a * 0.5).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawFrame(t) {
    ctx.clearRect(0, 0, W, H);
    updateParticles();
    updateOrbs(t);
    updateRipples();
    drawOrbs();
    drawWaves(t);
    drawParticles();
    drawRipples();
  }

  function loop(t) {
    if (!running) return;
    
    if (pointer.active) {
      pointer.sx += (pointer.x - pointer.sx) * 0.14;
      pointer.sy += (pointer.y - pointer.sy) * 0.14;
    }
    drawFrame(t);
    rafId = requestAnimationFrame(loop);
  }

  
  function orbAt(x, y) {
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      const ox = o.bx + o.dx, oy = o.by + o.dy;
      if (Math.hypot(x - ox, y - oy) < o.r * 0.85) return o;
    }
    return null;
  }

  function onMove(e) {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (!pointer.active) { pointer.sx = pointer.x; pointer.sy = pointer.y; }
    pointer.active = true;
    if (pointer.down) {
      pointer.sx = e.clientX; pointer.sy = e.clientY;
      for (const o of orbs) {
        if (o.drag) {
          o.vx = (e.clientX - o.dragOX - o.dx) * 0.28;
          o.vy = (e.clientY - o.dragOY - o.dy) * 0.28;
          o.dx += o.vx; o.dy += o.vy;
        }
      }
    }
  }

  function onDown(e) {
    
    if (e.target.closest('a, button, input, textarea, .bubble, nav, .sandbox-dock, .project-modal, .cmd-palette')) return;
    pointer.x = pointer.sx = e.clientX; pointer.y = pointer.sy = e.clientY;
    pointer.down = true;
    
    const o = e.pointerType === 'touch' ? null : orbAt(e.clientX, e.clientY);
    if (o) {
      o.drag = true;
      o.dragOX = e.clientX - o.dx;
      o.dragOY = e.clientY - o.dy;
    } else {
      spawnRipple(e.clientX, e.clientY);
    }
  }

  function spawnRipple(x, y) {
    ripples.push({ x, y, r: 6, vr: 5.2, life: 1 });
    
    for (const p of particles) {
      const dx = p.x - x, dy = p.y - y;
      const d = Math.hypot(dx, dy);
      const range = 170;
      if (d < range && d > 0.01) {
        const f = 1 - d / range;
        p.ex += (dx / d) * f * 5.2;
        p.ey += (dy / d) * f * 5.2;
      }
    }
  }

  function onUp() {
    pointer.down = false;
    for (const o of orbs) o.drag = false;
  }

  function onLeave() {
    pointer.active = false;
    pointer.sx = -9999; pointer.sy = -9999;
    pointer.down = false;
    for (const o of orbs) o.drag = false;
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  document.addEventListener('pointerleave', onLeave);

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('portfolio:perf-mode', () => { resize(); });

  document.addEventListener('visibilitychange', () => {
    if (reduced) return;
    const shouldRun = !document.hidden;
    if (shouldRun && !running) {
      running = true;
      rafId = requestAnimationFrame(loop);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(rafId);
    }
  });

  resize();
  if (!reduced) {
    running = true;
    rafId = requestAnimationFrame(loop);
  }
})();
