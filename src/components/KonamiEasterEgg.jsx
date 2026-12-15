import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Trophy, X, Zap } from 'lucide-react';

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
];

const CANVAS_W = 540;
const CANVAS_H = 380;
const ROI_Y = CANVAS_H - 42;
const HIGH_SCORE_KEY = 'nita_jarvis_doorway_defender_hi';

const LIME = '#c1ff00';
const MAGENTA = '#ff16be';
const CYAN = '#00e5ff';
const CREAM = '#faf3e0';
const BG = '#0d0d0d';

function loadHighScore() {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveHighScore(val) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(val));
  } catch {
    /* ignore storage quota errors */
  }
}

function createInitialState(highScore) {
  return {
    phase: 'ready', // 'ready' | 'playing' | 'gameover'
    score: 0,
    highScore,
    lives: 3,
    combo: 1,
    wave: 1,
    kills: 0,
    playerX: CANVAS_W / 2,
    fireCooldown: 0,
    spawnTimer: 0.4,
    elapsed: 0,
    shake: 0,
    flashColor: null,
    flashAlpha: 0,
    bannerText: 'HOUSE PARTY PROTOCOL READY',
    bannerTimer: 1.5,
    bullets: [],
    targets: [],
    particles: [],
    popups: [],
    keys: { left: false, right: false, fire: false },
    pointerActive: false,
  };
}

function spawnTarget(st) {
  const waveScale = 1 + (st.wave - 1) * 0.14;
  const roll = Math.random();
  let kind = 'intruder';
  if (roll < 0.16 && st.elapsed > 3) {
    kind = 'glare';
  } else if (roll < 0.36 && st.wave >= 2) {
    kind = 'runner';
  } else if (roll < 0.48 && st.wave >= 3) {
    kind = 'heavy';
  }

  const margin = 44;
  const x = margin + Math.random() * (CANVAS_W - margin * 2);

  if (kind === 'glare') {
    st.targets.push({
      kind,
      x,
      y: -24,
      w: 38,
      h: 26,
      vx: (Math.random() - 0.5) * 45,
      vy: (78 + Math.random() * 25) * waveScale,
      hp: 1,
      maxHp: 1,
      label: 'GLARE 60%',
      color: CYAN,
    });
    return;
  }

  if (kind === 'runner') {
    st.targets.push({
      kind,
      x,
      y: -24,
      w: 30,
      h: 30,
      vx: (Math.random() < 0.5 ? -1 : 1) * (80 + Math.random() * 45),
      vy: (92 + Math.random() * 26) * waveScale,
      hp: 1,
      maxHp: 1,
      label: 'MAGGI THIEF',
      color: '#ff9500',
    });
    return;
  }

  if (kind === 'heavy') {
    const hp = st.wave >= 5 ? 3 : 2;
    st.targets.push({
      kind,
      x,
      y: -30,
      w: 44,
      h: 36,
      vx: (Math.random() - 0.5) * 28,
      vy: (48 + Math.random() * 14) * waveScale,
      hp,
      maxHp: hp,
      label: 'BREACH',
      color: MAGENTA,
    });
    return;
  }

  st.targets.push({
    kind: 'intruder',
    x,
    y: -26,
    w: 36,
    h: 32,
    vx: (Math.random() - 0.5) * 32,
    vy: (64 + Math.random() * 22) * waveScale,
    hp: 1,
    maxHp: 1,
    label: 'MOTION',
    color: MAGENTA,
  });
}

function addBurst(st, x, y, color, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const spd = 60 + Math.random() * 150;
    st.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      color,
      size: 2 + Math.random() * 2.5,
    });
  }
}

function addPopup(st, x, y, text, color) {
  st.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
}

function firePulse(st) {
  st.bullets.push({
    x: st.playerX,
    y: ROI_Y - 14,
    vy: -520,
    w: 4,
    h: 16,
  });
  st.fireCooldown = 0.16;
}

function stepGame(st, dt, onHudSync) {
  if (st.phase !== 'playing') return;

  st.elapsed += dt;
  const nextWave = Math.min(12, 1 + Math.floor(st.kills / 10));
  if (nextWave > st.wave) {
    st.wave = nextWave;
    st.bannerText = `WAVE ${st.wave} // ROI SENSITIVITY UP`;
    st.bannerTimer = 1.6;
  }

  if (st.bannerTimer > 0) st.bannerTimer = Math.max(0, st.bannerTimer - dt);
  if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 28);
  if (st.flashAlpha > 0) st.flashAlpha = Math.max(0, st.flashAlpha - dt * 2.4);

  const moveSpeed = 360;
  if (st.keys.left) {
    st.playerX -= moveSpeed * dt;
    st.pointerActive = false;
  }
  if (st.keys.right) {
    st.playerX += moveSpeed * dt;
    st.pointerActive = false;
  }
  st.playerX = Math.max(24, Math.min(CANVAS_W - 24, st.playerX));

  st.fireCooldown = Math.max(0, st.fireCooldown - dt);
  if (st.keys.fire && st.fireCooldown <= 0) {
    firePulse(st);
  }

  st.spawnTimer -= dt;
  if (st.spawnTimer <= 0) {
    spawnTarget(st);
    const baseGap = Math.max(0.32, 1.05 - (st.wave - 1) * 0.08);
    st.spawnTimer = baseGap * (0.75 + Math.random() * 0.5);
  }

  // Update bullets
  for (let i = st.bullets.length - 1; i >= 0; i -= 1) {
    const b = st.bullets[i];
    b.y += b.vy * dt;
    if (b.y < -20) {
      st.bullets.splice(i, 1);
    }
  }

  // Update targets & collisions
  for (let ti = st.targets.length - 1; ti >= 0; ti -= 1) {
    const t = st.targets[ti];
    t.x += t.vx * dt;
    t.y += t.vy * dt;

    if (t.x < t.w / 2 + 12 || t.x > CANVAS_W - t.w / 2 - 12) {
      t.vx *= -1;
      t.x = Math.max(t.w / 2 + 12, Math.min(CANVAS_W - t.w / 2 - 12, t.x));
    }

    let hitBullet = false;
    for (let bi = st.bullets.length - 1; bi >= 0; bi -= 1) {
      const b = st.bullets[bi];
      const hitX = Math.abs(b.x - t.x) <= t.w / 2 + 5;
      const hitY = Math.abs(b.y - t.y) <= t.h / 2 + 10;
      if (!hitX || !hitY) continue;

      st.bullets.splice(bi, 1);
      t.hp -= 1;

      if (t.kind === 'glare') {
        st.combo = 1;
        st.score = Math.max(0, st.score - 50);
        st.flashColor = CYAN;
        st.flashAlpha = 0.28;
        addBurst(st, t.x, t.y, CYAN, 10);
        addPopup(st, t.x, t.y, 'FALSE POSITIVE -50', CYAN);
        st.targets.splice(ti, 1);
        hitBullet = true;
        onHudSync();
        break;
      }

      if (t.hp <= 0) {
        const basePts = t.kind === 'heavy' ? 250 : t.kind === 'runner' ? 150 : 100;
        const pts = basePts * st.combo;
        st.score += pts;
        st.kills += 1;
        st.combo = Math.min(8, st.combo + 1);
        if (st.score > st.highScore) {
          st.highScore = st.score;
          saveHighScore(st.highScore);
        }
        st.shake = t.kind === 'heavy' ? 6 : 3;
        addBurst(st, t.x, t.y, LIME, t.kind === 'heavy' ? 18 : 12);
        const tag = st.combo >= 4 ? `TG SNAP +${pts}` : `+${pts}`;
        addPopup(st, t.x, t.y, tag, LIME);
        st.targets.splice(ti, 1);
        hitBullet = true;
        onHudSync();
        break;
      }

      addBurst(st, b.x, b.y, MAGENTA, 6);
      st.shake = 2;
    }

    if (hitBullet) continue;

    // Crossed Doorway ROI line
    if (t.y + t.h / 2 >= ROI_Y) {
      st.targets.splice(ti, 1);
      if (t.kind === 'glare') {
        st.score += 25;
        if (st.score > st.highScore) {
          st.highScore = st.score;
          saveHighScore(st.highScore);
        }
        addPopup(st, t.x, ROI_Y - 12, 'GLARE FILTERED +25', CYAN);
      } else {
        st.lives -= 1;
        st.combo = 1;
        st.shake = 10;
        st.flashColor = MAGENTA;
        st.flashAlpha = 0.4;
        addBurst(st, t.x, ROI_Y, MAGENTA, 16);
        addPopup(st, t.x, ROI_Y - 14, 'DOOR BREACHED!', MAGENTA);
        if (st.lives <= 0) {
          st.lives = 0;
          st.phase = 'gameover';
          st.keys.fire = false;
        }
      }
      onHudSync();
    }
  }

  // Particles
  for (let i = st.particles.length - 1; i >= 0; i -= 1) {
    const p = st.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) st.particles.splice(i, 1);
  }

  // Floating popups
  for (let i = st.popups.length - 1; i >= 0; i -= 1) {
    const pop = st.popups[i];
    pop.y -= 28 * dt;
    pop.life -= dt;
    if (pop.life <= 0) st.popups.splice(i, 1);
  }
}

function drawReticleBox(ctx, t) {
  const x0 = t.x - t.w / 2;
  const y0 = t.y - t.h / 2;
  const corner = 7;

  ctx.save();
  if (t.kind === 'glare') {
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0, y0, t.w, t.h);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
    ctx.fillRect(x0, y0, t.w, t.h);
  } else {
    ctx.fillStyle = t.kind === 'runner' ? 'rgba(255, 149, 0, 0.16)' : 'rgba(255, 22, 190, 0.18)';
    ctx.fillRect(x0, y0, t.w, t.h);

    ctx.strokeStyle = t.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(x0, y0 + corner);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0 + corner, y0);
    // Top-right
    ctx.moveTo(x0 + t.w - corner, y0);
    ctx.lineTo(x0 + t.w, y0);
    ctx.lineTo(x0 + t.w, y0 + corner);
    // Bottom-right
    ctx.moveTo(x0 + t.w, y0 + t.h - corner);
    ctx.lineTo(x0 + t.w, y0 + t.h);
    ctx.lineTo(x0 + t.w - corner, y0 + t.h);
    // Bottom-left
    ctx.moveTo(x0 + corner, y0 + t.h);
    ctx.lineTo(x0, y0 + t.h);
    ctx.lineTo(x0, y0 + t.h - corner);
    ctx.stroke();

    // Center dot
    ctx.fillStyle = CREAM;
    ctx.fillRect(t.x - 2, t.y - 2, 4, 4);
  }

  // Label + HP bar
  ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = t.color;
  ctx.fillText(t.label, t.x, y0 - 4);

  if (t.maxHp > 1) {
    const bw = t.w;
    ctx.fillStyle = '#222';
    ctx.fillRect(x0, y0 + t.h + 3, bw, 3);
    ctx.fillStyle = LIME;
    ctx.fillRect(x0, y0 + t.h + 3, (bw * t.hp) / t.maxHp, 3);
  }
  ctx.restore();
}

function renderGame(ctx, st) {
  ctx.save();
  if (st.shake > 0) {
    const dx = (Math.random() - 0.5) * st.shake * 1.4;
    const dy = (Math.random() - 0.5) * st.shake * 1.4;
    ctx.translate(dx, dy);
  }

  // Background
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle tactical grid
  ctx.strokeStyle = 'rgba(193, 255, 0, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= CANVAS_W; gx += 36) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, CANVAS_H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= CANVAS_H; gy += 36) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(CANVAS_W, gy);
    ctx.stroke();
  }

  // Scanning sweep beam
  const scanY = (st.elapsed * 95) % ROI_Y;
  const grad = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 2);
  grad.addColorStop(0, 'rgba(193, 255, 0, 0)');
  grad.addColorStop(1, 'rgba(193, 255, 0, 0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, scanY - 18, CANVAS_W, 20);

  // Doorway ROI line
  ctx.strokeStyle = LIME;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(10, ROI_Y);
  ctx.lineTo(CANVAS_W - 10, ROI_Y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(193, 255, 0, 0.08)';
  ctx.fillRect(0, ROI_Y, CANVAS_W, CANVAS_H - ROI_Y);

  ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(193, 255, 0, 0.72)';
  ctx.fillText('DOORWAY ROI LOCKED // DO NOT CROSS', 14, CANVAS_H - 12);

  // Bullets (snapshot pulses)
  for (const b of st.bullets) {
    ctx.fillStyle = LIME;
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    ctx.fillStyle = CREAM;
    ctx.fillRect(b.x - 1, b.y - b.h / 2, 2, 6);
  }

  // Targets
  for (const t of st.targets) {
    drawReticleBox(ctx, t);
  }

  // Sentinel Turret
  const px = st.playerX;
  const py = ROI_Y + 4;
  ctx.fillStyle = LIME;
  ctx.beginPath();
  ctx.moveTo(px, py - 18);
  ctx.lineTo(px + 16, py + 6);
  ctx.lineTo(px + 5, py + 2);
  ctx.lineTo(px - 5, py + 2);
  ctx.lineTo(px - 16, py + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = BG;
  ctx.beginPath();
  ctx.arc(px, py - 5, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Particles
  for (const p of st.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Popups
  ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  for (const pop of st.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // Wave banner
  if (st.bannerTimer > 0 && st.phase === 'playing') {
    ctx.globalAlpha = Math.min(1, st.bannerTimer);
    ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = LIME;
    ctx.fillText(st.bannerText, CANVAS_W / 2, 24);
    ctx.globalAlpha = 1;
  }

  // Screen flash
  if (st.flashAlpha > 0 && st.flashColor) {
    ctx.globalAlpha = st.flashAlpha;
    ctx.fillStyle = st.flashColor;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export function KonamiEasterEgg() {
  const sequenceRef = useRef([]);
  const [showModal, setShowModal] = useState(false);

  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [hud, setHud] = useState(() => ({
    phase: 'ready',
    score: 0,
    highScore: loadHighScore(),
    lives: 3,
    combo: 1,
    wave: 1,
  }));

  const syncHud = () => {
    const st = stateRef.current;
    if (!st) return;
    setHud({
      phase: st.phase,
      score: st.score,
      highScore: st.highScore,
      lives: st.lives,
      combo: st.combo,
      wave: st.wave,
    });
  };

  const startGame = () => {
    const next = createInitialState(loadHighScore());
    next.phase = 'playing';
    stateRef.current = next;
    syncHud();
  };

  // Global Konami unlock listener (paused while modal is open or typing in form inputs)
  useEffect(() => {
    const onKonamiKey = (e) => {
      if (showModal) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const next = [...sequenceRef.current.slice(-9), e.code];
      sequenceRef.current = next;
      if (next.length === KONAMI.length && next.every((k, i) => k === KONAMI[i])) {
        sequenceRef.current = [];
        stateRef.current = createInitialState(loadHighScore());
        setHud({
          phase: 'ready',
          score: 0,
          highScore: loadHighScore(),
          lives: 3,
          combo: 1,
          wave: 1,
        });
        setShowModal(true);
      }
    };

    window.addEventListener('keydown', onKonamiKey);
    return () => window.removeEventListener('keydown', onKonamiKey);
  }, [showModal]);

  // Game loop & controls while modal is open
  useEffect(() => {
    if (!showModal) return undefined;
    if (!stateRef.current) {
      stateRef.current = createInitialState(loadHighScore());
    }

    const onKeyDown = (e) => {
      if (e.code === 'Escape') {
        setShowModal(false);
        return;
      }

      const st = stateRef.current;
      if (!st) return;

      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      if ((st.phase === 'ready' || st.phase === 'gameover') && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') st.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') st.keys.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        st.keys.fire = true;
      }
    };

    const onKeyUp = (e) => {
      const st = stateRef.current;
      if (!st) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') st.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') st.keys.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        st.keys.fire = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let last = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (st && canvas) {
        stepGame(st, dt, syncHud);
        const ctx = canvas.getContext('2d');
        if (ctx) renderGame(ctx, st);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [showModal]);

  const updatePointerX = (clientX) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || !st) return;
    const rect = canvas.getBoundingClientRect();
    const scaledX = ((clientX - rect.left) / rect.width) * CANVAS_W;
    st.playerX = Math.max(24, Math.min(CANVAS_W - 24, scaledX));
    st.pointerActive = true;
  };

  if (!showModal) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="jarvis-modal-title"
      onClick={() => setShowModal(false)}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[600px] rounded-3xl border-2 border-[#c1ff00] bg-[#161616] p-4 sm:p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={() => setShowModal(false)}
          aria-label="Dismiss House Party Protocol"
          className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black text-[#faf3e0] transition-colors hover:border-[#ff16be] hover:text-[#ff16be]"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-10">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#c1ff00] text-black">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h2
              id="jarvis-modal-title"
              className="font-display text-xl sm:text-2xl uppercase tracking-tight text-[#faf3e0]"
            >
              DOORWAY DEFENDER // MARK-I
            </h2>
            <p className="font-mono-hud text-[11px] font-bold tracking-widest text-[#ff16be] uppercase">
              HOUSE PARTY PROTOCOL • KONAMI ARCADE
            </p>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl border border-white/15 bg-black px-3 py-2 font-mono-hud text-xs">
          <div>
            <span className="block text-[9px] text-[#f8e7d3]/60 uppercase">SCORE</span>
            <span className="font-bold text-[#c1ff00]">{hud.score}</span>
          </div>
          <div>
            <span className="block text-[9px] text-[#f8e7d3]/60 uppercase">COMBO / WAVE</span>
            <span className="font-bold text-[#faf3e0]">
              x{hud.combo} <span className="text-[#ff16be]">W{hud.wave}</span>
            </span>
          </div>
          <div>
            <span className="block text-[9px] text-[#f8e7d3]/60 uppercase">ROOM ROI</span>
            <span className="font-bold text-[#c1ff00]">
              {'■'.repeat(hud.lives)}
              <span className="text-white/20">{'■'.repeat(Math.max(0, 3 - hud.lives))}</span>
            </span>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 text-[9px] text-[#f8e7d3]/60 uppercase">
              <Trophy size={10} className="text-[#c1ff00]" /> BEST
            </span>
            <span className="block font-bold text-[#faf3e0]">{hud.highScore}</span>
          </div>
        </div>

        {/* Canvas Arena */}
        <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/20 bg-[#0d0d0d]">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerMove={(e) => updatePointerX(e.clientX)}
            onPointerDown={(e) => {
              updatePointerX(e.clientX);
              if (stateRef.current?.phase === 'playing') {
                stateRef.current.keys.fire = true;
              }
            }}
            onPointerUp={() => {
              if (stateRef.current) stateRef.current.keys.fire = false;
            }}
            onPointerLeave={() => {
              if (stateRef.current) stateRef.current.keys.fire = false;
            }}
            className="block w-full cursor-crosshair touch-none select-none"
          />

          {hud.phase === 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-5 text-center backdrop-blur-[2px]">
              <p className="font-mono-hud text-[11px] tracking-widest text-[#c1ff00] uppercase">
                “FOR YOU, SIR, ALWAYS.”
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl uppercase text-[#faf3e0]">
                GUARD THE HOSTEL DOOR
              </h3>
              <p className="mt-2 max-w-sm font-sans text-xs leading-relaxed text-[#faf3e0]/80">
                Zap <span className="text-[#ff16be] font-semibold">MOTION</span> &{' '}
                <span className="text-[#ff9500] font-semibold">MAGGI THIEF</span> targets before they
                cross the lime ROI line. Ignore cyan{' '}
                <span className="text-[#00e5ff] font-semibold">GLARE 60%</span> flashes!
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-5 rounded-full bg-[#c1ff00] px-7 py-2.5 font-display text-sm uppercase tracking-wider text-black transition-transform hover:scale-105"
              >
                ARM SENTINEL & PLAY
              </button>
              <p className="mt-3 font-mono-hud text-[10px] text-[#f8e7d3]/65">
                MOVE: ← → / A D / MOUSE • FIRE: SPACE / CLICK
              </p>
            </div>
          )}

          {hud.phase === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/82 p-5 text-center backdrop-blur-[2px]">
              <ShieldAlert size={34} className="text-[#ff16be]" />
              <h3 className="mt-2 font-display text-2xl sm:text-3xl uppercase text-[#faf3e0]">
                PERIMETER BREACHED
              </h3>
              <p className="mt-1 font-mono-hud text-xs text-[#c1ff00]">
                FINAL SCORE: {hud.score} • BEST: {hud.highScore}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-5 rounded-full bg-[#c1ff00] px-7 py-2.5 font-display text-sm uppercase tracking-wider text-black transition-transform hover:scale-105"
              >
                RE-ARM SENTINEL
              </button>
            </div>
          )}
        </div>

        <p className="mt-2.5 text-center font-mono-hud text-[10px] text-[#f8e7d3]/55">
          KONAMI UNLOCK: ↑ ↑ ↓ ↓ ← → ← → B A • ESC TO EXIT
        </p>
      </div>
    </div>
  );
}
