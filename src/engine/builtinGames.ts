export interface PlayableGame {
  id: string;
  title: string;
  subtitle: string;
  category: 'Jogos' | 'Emuladores PC/Console' | 'Apps IA' | 'Meus HTML';
  packageName: string;
  platform?: string;
  extension?: string;
  sizeBytes?: number;
  collection?: string;
  lastPlayedAt?: number;
  coverImage?: string;
  accentColor: string;
  favorite: boolean;
  htmlCode?: string;
  emulatorTarget?: string;
  description: string;
}

export const VOXEL_RUNNER_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #071124; color: #f8fafc; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; overflow: hidden; }
  canvas { border: 2px solid #00e5ff; border-radius: 12px; background: linear-gradient(180deg, #0b1e44 0%, #102a5c 70%, #143a2c 100%); max-width: 96vw; max-height: 75vh; }
  .hud { display: flex; gap: 20px; margin-bottom: 10px; font-weight: 700; font-size: 15px; }
  .hud span { color: #65e61c; }
  .hint { margin-top: 10px; font-size: 12px; color: #94a3b8; }
</style>
</head>
<body>
  <div class="hud">Pontos: <span id="score">0</span> &nbsp;|&nbsp; Esmeraldas: <span id="gems">0</span> &nbsp;|&nbsp; Recorde: <span id="best">0</span></div>
  <canvas id="c" width="640" height="320"></canvas>
  <div class="hint">Espaço / W / Seta Cima / Toque na tela para pular blocos de lava!</div>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const groundY = 264;
let player = { x: 80, y: groundY - 36, w: 32, h: 36, vy: 0, grounded: true };
let obstacles = [];
let gems = [];
let score = 0, gemCount = 0, best = 0, speed = 4.6, alive = true, frame = 0;

function jump() {
  if (!alive) { reset(); return; }
  if (player.grounded) { player.vy = -11.8; player.grounded = false; }
}
function reset() {
  obstacles = []; gems = []; score = 0; gemCount = 0; speed = 4.6; alive = true;
  player.y = groundY - player.h; player.vy = 0; player.grounded = true;
}
window.addEventListener('keydown', e => {
  if (['Space','ArrowUp','KeyW'].includes(e.code)) { e.preventDefault(); jump(); }
});
canvas.addEventListener('pointerdown', jump);

function loop() {
  frame++;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Voxel clouds
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 190 - frame * 0.6) % 760 + 760) % 760 - 80;
    ctx.fillRect(cx, 36 + (i % 2) * 28, 72, 22);
  }

  // Voxel grass ground
  ctx.fillStyle = '#3b2818';
  ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
  ctx.fillStyle = '#65e61c';
  ctx.fillRect(0, groundY, canvas.width, 10);

  if (alive) {
    player.vy += 0.58;
    player.y += player.vy;
    if (player.y >= groundY - player.h) { player.y = groundY - player.h; player.vy = 0; player.grounded = true; }

    if (frame % 75 === 0) {
      obstacles.push({ x: canvas.width + 20, w: 28, h: 30 + (frame % 2) * 14 });
    }
    if (frame % 55 === 0) {
      gems.push({ x: canvas.width + 20, y: groundY - 75 - Math.random() * 55, r: 10 });
    }
    score++;
    speed = Math.min(9.5, 4.6 + score * 0.002);
    if (score > best) best = score;
  }

  // Player voxel hero
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.fillStyle = '#65e61c';
  ctx.fillRect(player.x + 4, player.y + 4, player.w - 8, 10);
  ctx.fillStyle = '#071124';
  ctx.fillRect(player.x + 18, player.y + 7, 5, 5);

  // Obstacles (lava/magma blocks)
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    if (alive) o.x -= speed;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(o.x, groundY - o.h, o.w, o.h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(o.x + 4, groundY - o.h + 4, o.w - 8, 8);
    if (player.x < o.x + o.w - 4 && player.x + player.w > o.x + 4 && player.y + player.h > groundY - o.h + 4) {
      alive = false;
    }
    if (o.x + o.w < 0) obstacles.splice(i, 1);
  }

  // Emeralds
  for (let i = gems.length - 1; i >= 0; i--) {
    const g = gems[i];
    if (alive) g.x -= speed;
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillRect(g.x - 4, g.y - 4, 8, 8);
    if (Math.abs(player.x + player.w/2 - g.x) < 24 && Math.abs(player.y + player.h/2 - g.y) < 24) {
      gemCount++; score += 50; gems.splice(i, 1); continue;
    }
    if (g.x < -20) gems.splice(i, 1);
  }

  document.getElementById('score').textContent = Math.floor(score / 4);
  document.getElementById('gems').textContent = gemCount;
  document.getElementById('best').textContent = Math.floor(best / 4);

  if (!alive) {
    ctx.fillStyle = 'rgba(7,17,36,0.78)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('FIM DE JOGO — TOQUE OU PRESSIONE ESPAÇO', canvas.width/2, canvas.height/2);
  }
  requestAnimationFrame(loop);
}
loop();
</script>
</body>
</html>`;

export const CYBER_BREAKER_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #071124; color: #f8fafc; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; }
  canvas { border: 2px solid #65e61c; border-radius: 12px; background: #0b1836; max-width: 96vw; max-height: 75vh; }
  .hud { margin-bottom: 10px; font-weight: 700; }
  .hud span { color: #00e5ff; }
</style>
</head>
<body>
  <div class="hud">Blocos Destruídos: <span id="pts">0</span></div>
  <canvas id="c" width="560" height="340"></canvas>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
let px = 230, pw = 100, bx = 280, by = 220, vx = 3.5, vy = -3.5, pts = 0;
const cols = 8, rows = 4, bricks = [];
for (let r=0; r<rows; r++) for (let col=0; col<cols; col++) bricks.push({ x: 24 + col*65, y: 28 + r*26, alive: true, c: r%2 ? '#00e5ff' : '#65e61c' });

c.addEventListener('pointermove', e => {
  const rect = c.getBoundingClientRect();
  px = ((e.clientX - rect.left) / rect.width) * c.width - pw/2;
  px = Math.max(8, Math.min(c.width - pw - 8, px));
});
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') px = Math.max(8, px - 28);
  if (e.key === 'ArrowRight' || e.key === 'd') px = Math.min(c.width - pw - 8, px + 28);
});

function tick() {
  ctx.clearRect(0, 0, c.width, c.height);
  bx += vx; by += vy;
  if (bx < 8 || bx > c.width - 8) vx *= -1;
  if (by < 8) vy *= -1;
  if (by > c.height - 28 && bx > px && bx < px + pw) { vy = -Math.abs(vy); vx += (bx - (px + pw/2)) * 0.04; }
  if (by > c.height + 12) { bx = 280; by = 220; vy = -3.5; }

  for (const b of bricks) {
    if (!b.alive) continue;
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x, b.y, 56, 18);
    if (bx > b.x && bx < b.x + 56 && by > b.y && by < b.y + 18) {
      b.alive = false; vy *= -1; pts += 10;
      document.getElementById('pts').textContent = pts;
    }
  }
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(px, c.height - 22, pw, 12);
  ctx.fillStyle = '#00e5ff';
  ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI*2); ctx.fill();
  requestAnimationFrame(tick);
}
tick();
</script>
</body>
</html>`;
