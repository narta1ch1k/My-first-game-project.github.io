const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("startBtn");
const overlay = document.getElementById("overlay");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const levelEl = document.getElementById("level");

const timeLabel = document.createElement("div");
timeLabel.className = "info";
timeLabel.innerHTML = "Уақыт: <strong id='timePlayed'>0:00</strong>";
document.querySelector(".hud").appendChild(timeLabel);
const timePlayedEl = document.getElementById("timePlayed");

let W = canvas.width, H = canvas.height;
let running = false, paused = false;
let score = 0, lives = 3, level = 1;

const player = { x: W / 2, y: H - 60, w: 48, h: 28, speed: 240 };

let packages = [];
let targets = [];
let meteors = [];
let lastTime = 0;
let spawnTimer = 0;
let meteorTimer = 0;
let totalTime = 0;
let reloadTimer = 0;

const keys = {};
window.addEventListener("keydown", (e) => {
  keys[e.key] = true;
  if (e.key === " ") e.preventDefault();
});
window.addEventListener("keyup", (e) => (keys[e.key] = false));

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function resetGame() {
  score = 0;
  lives = 3;
  level = 1;
  totalTime = 0;
  packages = [];
  targets = [];
  meteors = [];
  spawnTimer = 0;
  meteorTimer = 0;
  reloadTimer = 0;
  player.x = W / 2;
  updateHUD();
}

function updateHUD() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
  levelEl.textContent = level;
}

function spawnTarget() {
  const dir = Math.random() < 0.5 ? 1 : -1;
  const speed = rand(80 + level * 15, 150 + level * 25);
  const y = rand(60, H / 2);
  const x = dir > 0 ? -50 : W + 50;
  targets.push({ x, y, w: 56, h: 22, dir, speed });
}

// ☄️ Метеор жылдамдығы мен жиілігін күшейтеміз
function spawnMeteor() {
  const x = rand(20, W - 20);
  const size = rand(10, 25);
  const baseSpeed = 180 + level * 40; // бастапқыдан әлдеқайда жылдам
  const speed = rand(baseSpeed, baseSpeed + 180); // диапазон кеңейді
  meteors.push({ x, y: -10, size, speed });
}

function update(dt) {
  if (!running || paused) return;

  totalTime += dt;
  reloadTimer = Math.max(0, reloadTimer - dt);

  // 📈 Әр 7 сек сайын жиілік артады
  const meteorIntensity = 1 + totalTime / 7;

  let mx = 0;
  if (keys["ArrowLeft"] || keys["a"]) mx = -1;
  if (keys["ArrowRight"] || keys["d"]) mx = 1;
  player.x += mx * player.speed * dt;
  player.x = Math.max(player.w / 2, Math.min(W - player.w / 2, player.x));

  // 🔫 Перезарядка 0.8 сек
  if (keys[" "] && reloadTimer <= 0) {
    packages.push({ x: player.x, y: player.y - 18, vy: -260, r: 6, delivered: false });
    reloadTimer = 0.8;
  }

  packages.forEach((p) => (p.y += p.vy * dt));
  packages = packages.filter((p) => p.y > -20 && !p.delivered);

  // 🎯 Целдер
  spawnTimer += dt;
  const spawnInterval = Math.max(0.6, 1.6 - level * 0.1);
  if (spawnTimer > spawnInterval) {
    spawnTimer = 0;
    spawnTarget();
  }

  // ☄️ Метеор жиілігі мен қарқындылығын арттыру
  meteorTimer += dt;
  const metInterval = Math.max(0.08, 0.6 - level * 0.08 / meteorIntensity);
  if (meteorTimer > metInterval) {
    meteorTimer = 0;
    // Әр рет spawnMeteor бірнеше рет шақырамыз
    for (let i = 0; i < 2 + Math.floor(level / 2); i++) {
      spawnMeteor();
    }
  }

  targets.forEach((t) => (t.x += t.speed * dt * t.dir));
  targets = targets.filter((t) => t.x > -80 && t.x < W + 80);

  meteors.forEach((m) => (m.y += m.speed * dt));
  meteors = meteors.filter((m) => m.y < H + 20);

  // 📦 Попадание
  for (let p of packages) {
    for (let t of targets) {
      if (
        p.x > t.x - t.w / 2 &&
        p.x < t.x + t.w / 2 &&
        p.y > t.y - t.h / 2 &&
        p.y < t.y + t.h / 2
      ) {
        p.delivered = true;
        score += 10;
        if (score % 100 === 0) level++;
        updateHUD();
      }
    }
  }

  // 💥 Столкновение с метеором
  for (let m of meteors) {
    const dx = m.x - player.x;
    const dy = m.y - player.y;
    if (Math.sqrt(dx * dx + dy * dy) < m.size + player.w / 2) {
      lives--;
      updateHUD();
      meteors.splice(meteors.indexOf(m), 1);
      if (lives <= 0) {
        running = false;
        overlay.style.display = "block";
        overlay.innerHTML = `
          <h2>Ойын аяқталды 😵</h2>
          <p>Ұпай: ${score}</p>
          <p>Уақыт: ${formatTime(totalTime)}</p>
          <button class='btn' onclick='location.reload()'>Қайта ойнау</button>
        `;
      }
      break;
    }
  }

  timePlayedEl.textContent = formatTime(totalTime);
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#2c7ce0";
  ctx.fillRect(player.x - player.w / 2, player.y - player.h / 2, player.w, player.h);

  ctx.fillStyle = "#4bd1ff";
  packages.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#7ae67a";
  targets.forEach((t) => ctx.fillRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h));

  ctx.fillStyle = "#d05050";
  meteors.forEach((m) => {
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
    ctx.fill();
  });

  if (reloadTimer > 0) {
    const w = 80, h = 6;
    ctx.fillStyle = "#99b3c8";
    ctx.fillRect(player.x - w / 2, player.y + 20, w, h);
    ctx.fillStyle = "#4bd1ff";
    ctx.fillRect(player.x - w / 2, player.y + 20, w * (1 - reloadTimer / 0.8), h);
  }
}

function loop(time = 0) {
  const dt = (time - lastTime) / 1000;
  lastTime = time;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

startBtn.onclick = () => {
  overlay.style.display = "none";
  running = true;
  resetGame();
};

pauseBtn.onclick = () => (paused = !paused);
restartBtn.onclick = () => resetGame();

loop();


