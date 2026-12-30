(function () {
  const cfg = window.GAME_CONFIG;
  const world = window.WORLD_DATA;
  const net = window.NetworkAdapter;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // تعبئة بيانات الواجهة
  document.getElementById("playerName").textContent = cfg.player.name;
  document.getElementById("playerLevel").textContent = cfg.player.level;
  document.getElementById("playerCoins").textContent = cfg.player.coins.toLocaleString("en-US");
  document.getElementById("playerGems").textContent = cfg.player.gems.toLocaleString("en-US");
  document.getElementById("locationName").textContent = cfg.locationName;

  // تحميل صورة الخريطة تلقائياً بمجرد رفعها بالمرحلة 2
  const mapImg = new Image();
  let mapLoaded = false;
  mapImg.onload = () => { mapLoaded = true; };
  mapImg.onerror = () => { mapLoaded = false; };
  mapImg.src = cfg.mapImage;

  const player = {
    x: cfg.player.startX,
    y: cfg.player.startY,
    targetX: cfg.player.startX,
    targetY: cfg.player.startY,
    moving: false,
    bobTime: 0
  };

  const marker = { x: player.x, y: player.y, alpha: 0, radius: 10 };
  const bubble = { text: "", expiresAt: 0 };

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let scale = 1;
  let camX = 0;
  let camY = 0;

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
  }
  window.addEventListener("resize", resize);
  resize();

  function updateCamera() {
    scale = Math.max(vw / cfg.worldWidth, vh / cfg.worldHeight);
    const viewW = vw / scale;
    const viewH = vh / scale;
    const maxCamX = Math.max(0, cfg.worldWidth - viewW);
    const maxCamY = Math.max(0, cfg.worldHeight - viewH);
    camX = Math.max(0, Math.min(maxCamX, player.x - viewW / 2));
    camY = Math.max(0, Math.min(maxCamY, player.y - viewH / 2));
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function setBubble(text) {
    bubble.text = text;
    bubble.expiresAt = performance.now() + cfg.chatBubbleDurationMs;
  }

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const wx = camX + (e.clientX - rect.left) / scale;
    const wy = camY + (e.clientY - rect.top) / scale;
    const clamped = world.clampPosition(wx, wy);

    player.targetX = clamped.x;
    player.targetY = clamped.y;
    player.moving = true;

    marker.x = clamped.x;
    marker.y = clamped.y;
    marker.alpha = 1;
    marker.radius = 12;

    net.sendMove(clamped.x, clamped.y);
  });

  document.getElementById("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    const msg = input.value.trim();
    if (!msg) return;
    const packet = net.sendChat(msg);
    setBubble(packet.text);
    input.value = "";
    input.blur();
  });

  document.getElementById("waveBtn").addEventListener("click", () => {
    setBubble("أهلاً بالجميع! منورين 👋");
  });

  document.querySelectorAll("[data-toast]").forEach((btn) => {
    btn.addEventListener("click", () => showToast(btn.getAttribute("data-toast")));
  });

  let lastTime = performance.now();

  function update(dt) {
    const dx = player.targetX - player.x;
    const dy = player.targetY - player.y;
    const dist = Math.hypot(dx, dy);

    if (player.moving && dist > 4) {
      const step = Math.min(dist, cfg.player.speed * dt);
      player.x += (dx / dist) * step;
      player.y += (dy / dist) * step;
      player.bobTime += dt * 10;
    } else {
      player.moving = false;
      player.bobTime = 0;
    }

    if (marker.alpha > 0) {
      marker.alpha = Math.max(0, marker.alpha - dt * 1.4);
      marker.radius += dt * 42;
    }

    updateCamera();
  }

  function drawPlaceholderBackdrop() {
    const g = ctx.createLinearGradient(0, 0, 0, cfg.worldHeight);
    g.addColorStop(0, "#7ec8e3");
    g.addColorStop(0.32, "#cceef9");
    g.addColorStop(0.33, "#dfd6c5");
    g.addColorStop(1, "#c8bea9");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cfg.worldWidth, cfg.worldHeight);

    // خطوط منظورية خفيفة توضح مساحة المشي لحين رفع الصورة
    ctx.strokeStyle = "rgba(40, 58, 80, 0.10)";
    ctx.lineWidth = 2;
    for (let i = -900; i < cfg.worldWidth + 900; i += 120) {
      ctx.beginPath();
      ctx.moveTo(i, 290);
      ctx.lineTo(i + 500, cfg.worldHeight);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 290);
      ctx.lineTo(i - 500, cfg.worldHeight);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(24, 34, 48, 0.55)";
    ctx.font = "700 28px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("اضغط في أي مكان لتجربة الحركة", cfg.worldWidth / 2, 410);
    ctx.font = "600 20px Cairo, sans-serif";
    ctx.fillText("المرحلة 2: رح نركب صورة كافيه ليالي هنا (assets/maps/cafe_plaza.jpg)", cfg.worldWidth / 2, 450);
  }

  function drawPlayer(now) {
    const bob = player.moving ? Math.abs(Math.sin(player.bobTime)) * 6 : 0;

    // حلقة التحديد الزرقاء تحت القدم (نفس فكرة النموذج)
    ctx.save();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.9)";
    ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // مؤشر تجريبي أنيق لحد ما نركب صور الشخصية بالمرحلة 3
    ctx.save();
    ctx.translate(player.x, player.y - bob);

    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, bob, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0ea5e9";
    roundRect(-14, -52, 28, 36, 12);
    ctx.fill();

    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(0, -64, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // اسم اللاعب
    ctx.font = "700 15px Cairo, sans-serif";
    ctx.textAlign = "center";
    const nameText = cfg.player.name;
    const nw = ctx.measureText(nameText).width + 18;
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    roundRect(-nw / 2, -108, nw, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(nameText, 0, -91);

    // فقاعة الشات
    if (bubble.text && now < bubble.expiresAt) {
      ctx.font = "700 15px Cairo, sans-serif";
      const tw = ctx.measureText(bubble.text).width + 26;
      const bx = -tw / 2;
      const by = -152;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(15, 23, 42, 0.18)";
      ctx.lineWidth = 2;
      roundRect(bx, by, tw, 36, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.fillText(bubble.text, 0, by + 23);
    }

    ctx.restore();
  }

  function render(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, -camX * dpr * scale, -camY * dpr * scale);

    if (mapLoaded) {
      ctx.drawImage(mapImg, 0, 0, cfg.worldWidth, cfg.worldHeight);
    } else {
      drawPlaceholderBackdrop();
    }

    if (marker.alpha > 0.01) {
      ctx.save();
      ctx.strokeStyle = `rgba(125, 211, 252, ${marker.alpha.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(marker.x, marker.y, marker.radius, marker.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawPlayer(now);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render(now);
    requestAnimationFrame(loop);
  }

  net.connect();
  requestAnimationFrame(loop);
})();
