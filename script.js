"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const statusText = document.getElementById("status");
const W = canvas.width;
const H = canvas.height;
const keys = new Set();
const stars = Array.from({ length: 110 }, () => ({
  x: Math.random() * W, y: Math.random() * H,
  radius: 0.5 + Math.random() * 1.4,
  speed: 8 + Math.random() * 24,
  alpha: 0.25 + Math.random() * 0.7
}));

let player;
let bullets;
let enemies;
let running = false;
let spawnTimer = 0;
let fireTimer = 0;
let elapsed = 0;
let lastTime = 0;
let animationId = null;

function resetGame() {
  player = { x: W / 2, y: H - 67, width: 46, height: 42, speed: 360 };
  bullets = [];
  enemies = [];
  spawnTimer = 0.8;
  fireTimer = 0;
  elapsed = 0;
  keys.clear();
}

function startGame() {
  resetGame();
  running = true;
  overlay.classList.add("hidden");
  statusText.textContent = "IN FLIGHT";
  lastTime = performance.now();
  if (animationId === null) animationId = requestAnimationFrame(loop);
}

function stopGame() {
  running = false;
  statusText.textContent = "SHIP LOST";
  overlayTitle.textContent = "MISSION OVER";
  overlayText.textContent = "An enemy reached your ship. Ready to try again?";
  startButton.innerHTML = 'PLAY AGAIN <span aria-hidden="true">→</span>';
  overlay.classList.remove("hidden");
  keys.clear();
}

function spawnEnemy() {
  const size = 34 + Math.random() * 12;
  enemies.push({
    x: size / 2 + 12 + Math.random() * (W - size - 24),
    y: -size,
    width: size,
    height: size * 0.8,
    speed: 60 + Math.random() * 32
  });
}

function shoot() {
  bullets.push({ x: player.x, y: player.y - player.height / 2 - 8, radius: 4, speed: 530 });
}

function overlaps(a, b) {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
         Math.abs(a.y - b.y) < (a.height + b.height) / 2;
}

function update(dt) {
  elapsed += dt;
  for (const star of stars) {
    star.y += star.speed * dt;
    if (star.y > H) { star.y = 0; star.x = Math.random() * W; }
  }

  const left = keys.has("arrowleft") || keys.has("a");
  const right = keys.has("arrowright") || keys.has("d");
  if (left) player.x -= player.speed * dt;
  if (right) player.x += player.speed * dt;
  player.x = Math.max(player.width / 2 + 6, Math.min(W - player.width / 2 - 6, player.x));

  fireTimer -= dt;
  if (keys.has("space") && fireTimer <= 0) {
    shoot();
    fireTimer = 0.22;
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = 1.1 + Math.random() * 0.7;
  }

  for (const bullet of bullets) bullet.y -= bullet.speed * dt;
  for (const enemy of enemies) enemy.y += enemy.speed * dt;

  // Traverse backward so removing a hit never skips the next object.
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    if (bullet.y < -12) { bullets.splice(i, 1); continue; }
    let hit = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const enemy = enemies[j];
      if (overlaps({ x: bullet.x, y: bullet.y, width: bullet.radius * 2, height: 15 }, enemy)) {
        enemies.splice(j, 1);
        hit = true;
        break;
      }
    }
    if (hit) bullets.splice(i, 1);
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (overlaps(player, enemy)) { stopGame(); return; }
    if (enemy.y - enemy.height / 2 > H) enemies.splice(i, 1);
  }
}

function drawBackground() {
  ctx.fillStyle = "#050d1f";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H * 0.4, W * 0.65);
  glow.addColorStop(0, "rgba(22,48,88,.34)");
  glow.addColorStop(1, "rgba(4,10,24,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  for (const star of stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = "#d8efff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  // Cyan ship body, wings, cockpit and engine.
  ctx.fillStyle = "#26b9de";
  ctx.beginPath();
  ctx.moveTo(0, -25); ctx.lineTo(14, 3); ctx.lineTo(24, 16);
  ctx.lineTo(9, 13); ctx.lineTo(0, 18); ctx.lineTo(-9, 13);
  ctx.lineTo(-24, 16); ctx.lineTo(-14, 3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#b1f5ff"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#e4fcff";
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(6, 5); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffb95a";
  ctx.beginPath(); ctx.moveTo(-6, 17); ctx.lineTo(0, 29 + Math.sin(elapsed * 18) * 3); ctx.lineTo(6, 17); ctx.fill();
  ctx.restore();
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const s = enemy.width / 42;
  ctx.scale(s, s);
  ctx.fillStyle = "#ef5c83";
  ctx.beginPath();
  ctx.moveTo(0, 19); ctx.lineTo(-13, 2); ctx.lineTo(-23, 5);
  ctx.lineTo(-17, -13); ctx.lineTo(-7, -8); ctx.lineTo(0, -15);
  ctx.lineTo(7, -8); ctx.lineTo(17, -13); ctx.lineTo(23, 5);
  ctx.lineTo(13, 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffb2c3"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffe4a8"; ctx.fillRect(-5, -5, 10, 8);
  ctx.restore();
}

function draw() {
  drawBackground();
  for (const enemy of enemies) drawEnemy(enemy);
  ctx.fillStyle = "#a6f8ff";
  ctx.shadowColor = "#55e8ff";
  ctx.shadowBlur = 14;
  for (const bullet of bullets) {
    ctx.fillRect(bullet.x - 3, bullet.y - 9, 6, 18);
  }
  ctx.shadowBlur = 0;
  drawPlayer();
}

function loop(now) {
  animationId = null;
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  if (running) update(dt);
  draw();
  if (running) animationId = requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", " ", "a", "d"].includes(key)) {
    if (running && ["arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (running) keys.add(key === " " ? "space" : key);
  }
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === " " ? "space" : key);
});
window.addEventListener("blur", () => keys.clear());
startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
resetGame();
draw();
