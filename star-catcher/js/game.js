// Star Catcher - a tiny canvas game used as the Html2Exe sample. CC0.
// Catch falling stars, dodge rocks, grab hearts. Keyboard + mouse, pause, mute, localStorage high score.
(function () {
  'use strict';

  const W = 800;
  const H = 600;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const HS_KEY = 'starcatcher.highscore.v1';

  // Fallback if the level file cannot be loaded (e.g. opened via file://).
  const DEFAULT_LEVEL = {
    name: 'Starfield (built-in)',
    durationSec: 90,
    player: { speed: 280, lives: 3 },
    waves: [{ at: 0, starEvery: 0.8, rockEvery: 1.2, rockSpeed: [100, 200] }],
    heartEvery: 25,
  };

  // ------------------------------------------------------------------------------------------------ assets
  const sprites = new Image();
  let spritesReady = false;
  sprites.onload = () => { spritesReady = true; };
  sprites.src = 'assets/img/sprites.png';
  const FRAME = { ship: 0, star: 1, rock: 2, heart: 3 };

  let audioCtx = null;
  const sounds = {};
  let muted = false;
  async function loadSound(name, url) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      sounds[name] = { data: await res.arrayBuffer(), buffer: null };
    } catch (e) {
      console.warn(`[starcatcher] sound ${url} unavailable:`, e);
    }
  }
  loadSound('pickup', 'assets/sfx/pickup.wav');
  loadSound('hit', 'assets/sfx/hit.wav');

  function ensureAudio() {
    if (audioCtx || !window.AudioContext) return;
    audioCtx = new AudioContext();
    for (const s of Object.values(sounds)) {
      audioCtx.decodeAudioData(s.data.slice(0)).then((b) => { s.buffer = b; }).catch(() => {});
    }
  }
  function play(name) {
    const s = sounds[name];
    if (muted || !audioCtx || !s) return;
    if (!s.buffer) {
      audioCtx.decodeAudioData(s.data.slice(0)).then((b) => { s.buffer = b; }).catch(() => {});
      return;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = s.buffer;
    src.connect(audioCtx.destination);
    src.start();
  }

  let level = DEFAULT_LEVEL;
  function loadLevel() {
    const url = new URL('assets/levels/level1.json', location.href).href;
    const viaMainThread = () => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((l) => { level = l; }).catch(() => { console.warn('[starcatcher] using built-in level'); });
    try {
      const worker = new Worker('js/level-worker.js');
      worker.onmessage = (ev) => {
        if (ev.data.ok) level = ev.data.level;
        else viaMainThread();
        worker.terminate();
      };
      worker.onerror = () => { worker.terminate(); viaMainThread(); };
      worker.postMessage({ url });
    } catch (e) {
      viaMainThread();
    }
  }
  loadLevel();

  // ------------------------------------------------------------------------------------------------ state
  let highScore = 0;
  try { highScore = Number(localStorage.getItem(HS_KEY)) || 0; } catch (e) { /* storage disabled */ }

  const keys = new Set();
  let mouseX = null;
  let mode = 'title'; // title | play | paused | over
  let game = null;
  const rand = () => Math.random();

  function newGame() {
    game = {
      t: 0,
      score: 0,
      lives: level.player.lives,
      x: W / 2,
      items: [],
      particles: [],
      nextStar: 0.5,
      nextRock: 1.5,
      nextHeart: level.heartEvery,
      flash: 0,
      newBest: false,
    };
  }

  function wave() {
    let w = level.waves[0];
    for (const x of level.waves) if (game.t >= x.at) w = x;
    return w;
  }

  function spawn(kind) {
    const w = wave();
    const speed = kind === 'rock'
      ? w.rockSpeed[0] + rand() * (w.rockSpeed[1] - w.rockSpeed[0])
      : 90 + rand() * 60;
    game.items.push({ kind, x: 30 + rand() * (W - 60), y: -20, vy: speed, spin: rand() * 6, r: kind === 'rock' ? 15 : 13 });
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const s = 40 + rand() * 140;
      game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6, color });
    }
  }

  function endGame() {
    mode = 'over';
    if (game.score > highScore) {
      highScore = game.score;
      game.newBest = true;
      try { localStorage.setItem(HS_KEY, String(highScore)); } catch (e) { /* ignore */ }
    }
  }

  // ------------------------------------------------------------------------------------------------ update
  function update(dt) {
    if (mode !== 'play') return;
    const g = game;
    g.t += dt;
    const w = wave();
    const speed = level.player.speed;

    let dir = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dir -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dir += 1;
    if (dir) {
      g.x += dir * speed * dt;
      mouseX = null;
    } else if (mouseX !== null) {
      g.x += Math.max(-speed * dt * 1.5, Math.min(speed * dt * 1.5, mouseX - g.x));
    }
    g.x = Math.max(20, Math.min(W - 20, g.x));

    if ((g.nextStar -= dt) <= 0) { spawn('star'); g.nextStar = w.starEvery * (0.6 + rand() * 0.8); }
    if ((g.nextRock -= dt) <= 0) { spawn('rock'); g.nextRock = w.rockEvery * (0.6 + rand() * 0.8); }
    if ((g.nextHeart -= dt) <= 0) { spawn('heart'); g.nextHeart = level.heartEvery; }

    const py = H - 50;
    for (const it of g.items) {
      it.y += it.vy * dt;
      it.spin += dt * (it.kind === 'rock' ? 2 : 1);
      if (!it.dead && Math.hypot(it.x - g.x, it.y - py) < it.r + 14) {
        it.dead = true;
        if (it.kind === 'star') { g.score += 10; play('pickup'); burst(it.x, it.y, '#ffd84a', 10); }
        else if (it.kind === 'heart') { g.lives = Math.min(5, g.lives + 1); play('pickup'); burst(it.x, it.y, '#ff5a78', 12); }
        else { g.lives -= 1; g.flash = 0.35; play('hit'); burst(it.x, it.y, '#a89a90', 16); }
      }
    }
    g.items = g.items.filter((it) => !it.dead && it.y < H + 30);
    for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; p.life -= dt; }
    g.particles = g.particles.filter((p) => p.life > 0);
    g.flash = Math.max(0, g.flash - dt);
    g.score += dt; // survival trickle
    if (g.lives <= 0 || g.t >= level.durationSec) endGame();
  }

  // ------------------------------------------------------------------------------------------------ draw
  function sprite(frame, x, y, size, rot) {
    if (!spritesReady) {
      ctx.fillStyle = ['#e8ecf8', '#ffd84a', '#8a7d74', '#ff5a78'][frame];
      ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(sprites, frame * 32, 0, 32, 32, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function text(str, x, y, size, color, align) {
    ctx.font = `600 ${size}px system-ui, "Segoe UI", sans-serif`;
    ctx.textAlign = align || 'center';
    ctx.fillStyle = color || '#e8ecf8';
    ctx.fillText(str, x, y);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // parallax dots
    const t = performance.now() / 1000;
    ctx.fillStyle = 'rgba(200,210,255,.35)';
    for (let i = 0; i < 60; i++) {
      const x = (i * 137.5) % W;
      const y = ((i * 89.3) + t * (20 + (i % 5) * 12)) % H;
      ctx.fillRect(x, y, 2, 2);
    }

    if (mode === 'title') {
      sprite(FRAME.star, W / 2, 170, 72, Math.sin(t) * 0.2);
      text('STAR CATCHER', W / 2, 270, 54, '#ffd84a');
      text('Catch stars, dodge rocks, grab hearts.', W / 2, 320, 20);
      text('Press Space / Enter or click to start', W / 2, 390, 22, '#8fc1ff');
      text(`High score: ${Math.floor(highScore)}`, W / 2, 440, 18, '#cfd6ee');
      text(window.__h2e ? `Html2Exe shell ${window.__h2e.shell}${window.__h2e.release ? '' : ' (dev)'}` : 'Running in a browser', W / 2, 560, 14, '#6f7aa0');
      return;
    }

    const g = game;
    for (const it of g.items) sprite(FRAME[it.kind], it.x, it.y, it.r * 2.4, it.kind === 'heart' ? 0 : it.spin);
    for (const p of g.particles) { ctx.globalAlpha = Math.max(0, p.life / 0.6); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); }
    ctx.globalAlpha = 1;
    sprite(FRAME.ship, g.x, H - 50, 40, 0);
    if (g.flash > 0) { ctx.fillStyle = `rgba(255,60,60,${g.flash})`; ctx.fillRect(0, 0, W, H); }

    text(`Score ${Math.floor(g.score)}`, 16, 32, 22, '#e8ecf8', 'left');
    text(`Best ${Math.floor(Math.max(highScore, g.score))}`, 16, 58, 16, '#9aa6cc', 'left');
    for (let i = 0; i < g.lives; i++) sprite(FRAME.heart, W - 24 - i * 28, 28, 24, 0);
    const left = Math.max(0, level.durationSec - g.t);
    text(`${Math.ceil(left)}s`, W / 2, 32, 20, '#9aa6cc');
    if (muted) text('muted', W / 2, 56, 14, '#6f7aa0');

    if (mode === 'paused') {
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, H);
      text('Paused', W / 2, H / 2, 44);
      text('P / Esc to resume', W / 2, H / 2 + 40, 18, '#9aa6cc');
    } else if (mode === 'over') {
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
      text(g.lives > 0 ? 'Time!' : 'Game over', W / 2, H / 2 - 30, 48, '#ffd84a');
      text(`Score ${Math.floor(g.score)}${g.newBest ? '  -  new high score!' : ''}`, W / 2, H / 2 + 16, 24);
      text('Space / Enter or click to play again', W / 2, H / 2 + 60, 18, '#8fc1ff');
    }
  }

  // ------------------------------------------------------------------------------------------------ input
  function start() {
    ensureAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    newGame();
    mode = 'play';
  }
  function togglePause() {
    if (mode === 'play') mode = 'paused';
    else if (mode === 'paused') mode = 'play';
  }

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if ((e.code === 'Space' || e.code === 'Enter') && (mode === 'title' || mode === 'over')) start();
    else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    else if (e.code === 'KeyM') muted = !muted;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); if (mode === 'play') mode = 'paused'; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * W;
  });
  canvas.addEventListener('mouseleave', () => { mouseX = null; });
  canvas.addEventListener('click', () => { if (mode === 'title' || mode === 'over') start(); });

  // ------------------------------------------------------------------------------------------------ loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
