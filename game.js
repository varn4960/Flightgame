const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const routeName = document.querySelector("#routeName");
const stampCount = document.querySelector("#stampCount");
const heartCount = document.querySelector("#heartCount");
const messageBox = document.querySelector("#message");
const startOverlay = document.querySelector("#startOverlay");
const endingOverlay = document.querySelector("#endingOverlay");
const gameStage = document.querySelector(".game-stage");
const styleButtons = document.querySelectorAll(".style-option");

const W = canvas.width;
const H = canvas.height;
const keys = { left: false, right: false, jump: false, slide: false };
const previousKeys = { jump: false, slide: false };
const gravity = 0.72;

const outfits = {
  stripes: {
    top: "#fffaf2",
    stripe: "#17202a",
    jeans: "#25426f",
    boots: "#2b1f22",
    hair: "#2c2130",
    accent: "#e2556f",
    beret: null
  },
  artist: {
    top: "#f4e6ff",
    stripe: "#9a6dd7",
    jeans: "#385a9a",
    boots: "#2b1f22",
    hair: "#2c2130",
    accent: "#f0b84f",
    beret: "#9a6dd7"
  },
  airport: {
    top: "#197c8c",
    stripe: "#fffaf2",
    jeans: "#1f3760",
    boots: "#171717",
    hair: "#2c2130",
    accent: "#ff7b89",
    beret: null
  }
};

let selectedOutfit = "stripes";

const themes = [
  {
    name: "San Jose Takeoff",
    route: "SJC to LAX",
    flight: "Flight 01",
    time: "day",
    sky: ["#77c7f4", "#ffe4b8"],
    ground: "#405866",
    accent: "#ffd166",
    message: "Start in San Jose. Collect three stamps, then board the flight to Los Angeles."
  },
  {
    name: "Los Angeles Connection",
    route: "LAX to DEN",
    flight: "Flight 02",
    time: "evening",
    sky: ["#f8a26a", "#6a80c9"],
    ground: "#75a7b8",
    accent: "#5bc0eb",
    message: "Los Angeles connection. Use the cloud bridges and catch the flight to Denver."
  },
  {
    name: "Denver Layover",
    route: "DEN to DFW",
    flight: "Flight 03",
    time: "night",
    sky: ["#141c3a", "#5f3e72"],
    ground: "#b7743f",
    accent: "#ffdf6e",
    message: "Denver layover. Grab the stamps tucked between warm runway signs."
  },
  {
    name: "Dallas Connection",
    route: "DFW to AUS",
    flight: "Flight 04",
    time: "dawn",
    sky: ["#c8dcff", "#f5c9d0"],
    ground: "#6d8297",
    accent: "#e9f8ff",
    message: "Dallas connection. One more boarding pass before Austin."
  },
  {
    name: "Austin Arrival",
    route: "AUS Arrival",
    flight: "Final Gate",
    time: "golden",
    sky: ["#55c3cf", "#f9f0c7"],
    ground: "#357c70",
    accent: "#ff7b89",
    message: "Austin arrival. Collect the final stamps and reach the person waiting at the gate."
  }
];

const levelBlueprints = [
  {
    platforms: [
      [0, 642, 1480, 80], [220, 540, 180, 24], [480, 462, 190, 24], [770, 388, 170, 24],
      [1080, 500, 230, 24], [1430, 430, 190, 24], [1740, 340, 220, 24], [2100, 540, 260, 24]
    ],
    stamps: [[290, 500], [845, 350], [1815, 300]],
    hazards: [[620, 622], [1320, 622], [1980, 622]],
    gate: [2360, 474],
    width: 2700
  },
  {
    platforms: [
      [0, 642, 1200, 80], [260, 520, 190, 24], [575, 420, 170, 24], [880, 520, 210, 24],
      [1260, 390, 220, 24], [1580, 500, 200, 24], [1890, 410, 230, 24], [2260, 540, 280, 24]
    ],
    stamps: [[335, 480], [1338, 350], [1974, 370]],
    hazards: [[740, 622], [1510, 622], [2160, 622]],
    gate: [2500, 474],
    width: 2840
  },
  {
    platforms: [
      [0, 642, 1240, 80], [280, 548, 210, 24], [630, 486, 190, 24], [980, 400, 180, 24],
      [1300, 500, 210, 24], [1640, 430, 190, 24], [1980, 350, 240, 24], [2360, 540, 280, 24]
    ],
    stamps: [[360, 508], [1045, 360], [2070, 310]],
    hazards: [[560, 622], [1200, 622], [1880, 622], [2300, 622]],
    gate: [2600, 474],
    width: 2940
  },
  {
    platforms: [
      [0, 642, 1180, 80], [230, 520, 160, 24], [520, 430, 170, 24], [820, 350, 170, 24],
      [1160, 455, 210, 24], [1510, 545, 190, 24], [1830, 450, 210, 24], [2200, 365, 260, 24],
      [2570, 540, 270, 24]
    ],
    stamps: [[285, 480], [887, 310], [2310, 326]],
    hazards: [[680, 622], [1435, 622], [1760, 622], [2505, 622]],
    gate: [2810, 474],
    width: 3160
  },
  {
    platforms: [
      [0, 642, 1360, 80], [280, 510, 200, 24], [640, 420, 190, 24], [960, 525, 220, 24],
      [1320, 430, 220, 24], [1700, 338, 210, 24], [2040, 450, 240, 24], [2440, 540, 360, 24]
    ],
    stamps: [[360, 470], [1028, 485], [1800, 298]],
    hazards: [[580, 622], [1260, 622], [1970, 622]],
    gate: [2740, 474],
    width: 3080
  }
];

let levelIndex = 0;
let cameraX = 0;
let started = false;
let finished = false;
let messageTimer = 0;
let boardingTimer = 0;
let boardingTarget = null;
let boardingText = "";
let level;
let player;

function makeLevel(index) {
  const source = levelBlueprints[index];
  return {
    ...source,
    stamps: source.stamps.map(([x, y]) => ({ x, y, taken: false })),
    hazards: source.hazards.map(([x, y]) => ({ x, y, phase: Math.random() * Math.PI * 2 }))
  };
}

function resetPlayer() {
  player = {
    x: 58,
    y: 540,
    w: 38,
    h: 54,
    vx: 0,
    vy: 0,
    grounded: false,
    jumpsRemaining: 2,
    hearts: 3,
    facing: 1,
    invincible: 0,
    slideTimer: 0,
    slideCooldown: 0
  };
}

function loadLevel(index) {
  levelIndex = index;
  level = makeLevel(index);
  resetPlayer();
  cameraX = 0;
  showMessage(themes[index].message, 260);
  updateHud();
}

function showMessage(text, duration = 180) {
  messageBox.textContent = text;
  messageTimer = duration;
}

function updateHud() {
  const collected = level.stamps.filter((d) => d.taken).length;
  routeName.textContent = themes[levelIndex].route;
  stampCount.textContent = `${collected}/${level.stamps.length}`;
  heartCount.textContent = player.hearts;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function setKey(key, value) {
  if (key === "ArrowLeft" || key === "a" || key === "A") keys.left = value;
  if (key === "ArrowRight" || key === "d" || key === "D") keys.right = value;
  if (key === " " || key === "ArrowUp" || key === "w" || key === "W") keys.jump = value;
  if (key === "Shift" || key === "ArrowDown" || key === "e" || key === "E") keys.slide = value;
}

window.addEventListener("keydown", (event) => {
  setKey(event.key, true);
  if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Shift"].includes(event.key)) event.preventDefault();
});

window.addEventListener("keyup", (event) => setKey(event.key, false));

document.querySelectorAll(".control").forEach((button) => {
  const key = button.dataset.key;
  const on = (event) => {
    event.preventDefault();
    keys[key] = true;
  };
  const off = (event) => {
    event.preventDefault();
    keys[key] = false;
  };
  button.addEventListener("pointerdown", on);
  button.addEventListener("pointerup", off);
  button.addEventListener("pointerleave", off);
  button.addEventListener("pointercancel", off);
});

styleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedOutfit = button.dataset.outfit;
    styleButtons.forEach((item) => item.classList.toggle("selected", item === button));
  });
});

document.querySelector("#startButton").addEventListener("click", () => {
  started = true;
  gameStage.classList.remove("intro");
  startOverlay.classList.add("hidden");
  showMessage(themes[levelIndex].message, 260);
});

document.querySelector("#restartButton").addEventListener("click", () => {
  finished = false;
  gameStage.classList.remove("ending");
  endingOverlay.classList.add("hidden");
  loadLevel(0);
  started = true;
});

function update() {
  if (!started || finished) return;

  if (boardingTimer > 0) {
    boardingTimer -= 1;
    player.vx = 0;
    player.vy = 0;
    showMessage(boardingText, 20);
    previousKeys.jump = keys.jump;
    previousKeys.slide = keys.slide;
    if (boardingTimer === 0 && boardingTarget !== null) {
      loadLevel(boardingTarget);
      boardingTarget = null;
      boardingText = "";
    }
    return;
  }

  const jumpPressed = keys.jump && !previousKeys.jump;
  const slidePressed = keys.slide && !previousKeys.slide;
  const speed = 4.4;
  const isSliding = player.slideTimer > 0;

  if (player.slideCooldown > 0) player.slideCooldown -= 1;
  if (isSliding) {
    player.slideTimer -= 1;
    player.vx = 10.8;
    player.facing = 1;
  } else {
    player.vx *= 0.82;
  }

  if (slidePressed && player.slideCooldown <= 0) {
    player.slideTimer = 18;
    player.slideCooldown = 52;
    player.vx = 11.8;
    player.facing = 1;
    showMessage("Airport slide. Zip right and scoop up close stamps.", 90);
  }

  if (keys.left && !isSliding) {
    player.vx = Math.max(player.vx - 0.9, -speed);
    player.facing = -1;
  }
  if (keys.right && !isSliding) {
    player.vx = Math.min(player.vx + 0.9, speed);
    player.facing = 1;
  }

  if (jumpPressed && player.jumpsRemaining > 0) {
    player.vy = player.grounded ? -15.2 : -13.3;
    player.grounded = false;
    player.jumpsRemaining -= 1;
    showMessage(player.jumpsRemaining === 0 ? "Double jump." : "Jump. Press again in the air for one more.", 80);
  }

  player.vy += gravity;
  player.x += player.vx;
  player.x = Math.max(0, Math.min(player.x, level.width - player.w));

  player.y += player.vy;
  player.grounded = false;
  level.platforms.forEach(([x, y, w, h]) => {
    const platform = { x, y, w, h };
    if (rectsOverlap(player, platform) && player.vy >= 0 && player.y + player.h - player.vy <= y + 8) {
      player.y = y - player.h;
      player.vy = 0;
      player.grounded = true;
      player.jumpsRemaining = 2;
    }
  });

  if (player.y > H + 120) hurtPlayer(true);
  if (player.invincible > 0) player.invincible -= 1;

  level.stamps.forEach((stamp) => {
    const collectBox = player.slideTimer > 0
      ? { x: player.x, y: player.y + 8, w: player.w + 58, h: player.h - 8 }
      : player;
    if (!stamp.taken && rectsOverlap(collectBox, { x: stamp.x - 18, y: stamp.y - 18, w: 36, h: 36 })) {
      stamp.taken = true;
      showMessage("Passport stamped. One airport closer.", 130);
      updateHud();
    }
  });

  level.hazards.forEach((hazard) => {
    hazard.phase += 0.04;
    const h = { x: hazard.x, y: hazard.y + Math.sin(hazard.phase) * 8, w: 38, h: 28 };
    if (rectsOverlap(player, h)) hurtPlayer(false);
  });

  const gate = { x: level.gate[0], y: level.gate[1], w: 80, h: 132 };
  if (rectsOverlap(player, gate)) {
    if (level.stamps.every((d) => d.taken)) {
      if (levelIndex === themes.length - 1) finishGame();
      else beginBoarding(levelIndex + 1);
    } else {
      showMessage("The gate agent smiles: collect every stamp before this flight.", 130);
    }
  }

  cameraX += (player.x - W * 0.42 - cameraX) * 0.08;
  cameraX = Math.max(0, Math.min(cameraX, level.width - W));

  if (messageTimer > 0) {
    messageTimer -= 1;
    messageBox.style.opacity = "1";
  } else {
    messageBox.style.opacity = "0";
  }

  previousKeys.jump = keys.jump;
  previousKeys.slide = keys.slide;
}

function beginBoarding(targetIndex) {
  const current = themes[levelIndex];
  const next = themes[targetIndex];
  boardingTarget = targetIndex;
  boardingTimer = 105;
  boardingText = `Boarding ${current.flight}: ${current.route}. Next stop: ${next.name}.`;
  showMessage(boardingText, 120);
}

function hurtPlayer(fell) {
  if (player.invincible > 0) return;
  player.hearts -= 1;
  updateHud();
  if (player.hearts <= 0) {
    showMessage("Back to the last gate. This journey still wants a happy ending.", 170);
    resetPlayer();
  } else {
    showMessage(fell ? "Careful, traveler. Back on the runway." : "Ouch. That delay cost a heart.", 130);
    player.x = Math.max(40, player.x - 120);
    player.y = 500;
    player.vx = 0;
    player.vy = 0;
    player.invincible = 110;
    player.slideTimer = 0;
    player.slideCooldown = 0;
    player.jumpsRemaining = 2;
  }
}

function finishGame() {
  finished = true;
  gameStage.classList.add("ending");
  document.querySelector("#endingText").textContent =
    "You made it from San Jose to Austin. Every stamp, flight, and tiny layover led to this arrival gate.";
  endingOverlay.classList.remove("hidden");
}

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBackground(theme) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, theme.sky[0]);
  gradient.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-cameraX * 0.22, 0);
  drawSkyDetails(theme);
  drawSun(theme);
  for (let i = 0; i < 12; i++) drawCloud(120 + i * 270, 100 + (i % 4) * 38, 0.8 + (i % 3) * 0.2);
  drawThemeScenery(theme.name, theme);
  ctx.restore();
}

function drawSkyDetails(theme) {
  if (theme.time === "night") {
    ctx.fillStyle = "rgba(255, 250, 242, 0.86)";
    for (let i = 0; i < 70; i++) {
      const x = (i * 137) % 3400;
      const y = 35 + ((i * 61) % 290);
      ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
    }
  }
  if (theme.time === "evening" || theme.time === "golden") {
    ctx.fillStyle = "rgba(255, 250, 242, 0.22)";
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(140 + i * 520, 150 + i * 18, 260, 4);
    }
  }
}

function drawSun(theme) {
  if (theme.time === "night") {
    ctx.fillStyle = "#fff5c7";
    ctx.beginPath();
    ctx.arc(1030, 112, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.sky[0];
    ctx.beginPath();
    ctx.arc(1048, 100, 40, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.arc(1030, 112, 48, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(x, y, s) {
  ctx.fillStyle = level && themes[levelIndex].time === "night" ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.82)";
  ctx.beginPath();
  ctx.arc(x, y, 28 * s, 0, Math.PI * 2);
  ctx.arc(x + 32 * s, y - 16 * s, 36 * s, 0, Math.PI * 2);
  ctx.arc(x + 70 * s, y, 30 * s, 0, Math.PI * 2);
  ctx.rect(x - 4 * s, y, 90 * s, 26 * s);
  ctx.fill();
}

function drawThemeScenery(name, theme) {
  if (name === "San Jose Takeoff") {
    for (let i = 0; i < 18; i++) {
      const x = 80 + i * 150;
      const h = 90 + (i % 5) * 34;
      ctx.fillStyle = i % 2 ? "#243447" : "#30475e";
      ctx.fillRect(x, 642 - h, 88, h);
      ctx.fillStyle = "rgba(255, 209, 102, 0.75)";
      for (let wy = 642 - h + 18; wy < 620; wy += 28) ctx.fillRect(x + 18, wy, 12, 12);
    }
  } else if (name === "Denver Layover") {
    ctx.fillStyle = "rgba(171, 111, 56, 0.35)";
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(180 + i * 360, 630, 180, 54, 0, Math.PI, 0);
      ctx.fill();
    }
  } else if (name === "Dallas Connection") {
    ctx.fillStyle = "rgba(255,255,255,0.58)";
    for (let i = 0; i < 70; i++) {
      const x = (i * 83) % 3200;
      const y = 50 + ((i * 47) % 480);
      ctx.fillRect(x, y, 4, 4);
    }
  } else if (name === "Austin Arrival") {
    ctx.fillStyle = "rgba(25,124,140,0.45)";
    ctx.beginPath();
    ctx.moveTo(0, 615);
    for (let x = 0; x < 3400; x += 90) ctx.quadraticCurveTo(x + 45, 580, x + 90, 615);
    ctx.lineTo(3400, 720);
    ctx.lineTo(0, 720);
    ctx.fill();
  }
}

function drawPlatforms(theme) {
  level.platforms.forEach(([x, y, w, h]) => {
    const sx = x - cameraX;
    if (sx + w < -60 || sx > W + 60) return;
    ctx.fillStyle = theme.ground;
    drawRoundedRect(sx, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(sx + 8, y + 4, Math.max(0, w - 16), 4);
  });
}

function drawStamps(theme) {
  level.stamps.forEach((stamp) => {
    if (stamp.taken) return;
    const x = stamp.x - cameraX;
    const y = stamp.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(Date.now() / 260 + stamp.x) * 0.08);
    ctx.fillStyle = theme.accent;
    drawRoundedRect(-17, -22, 34, 44, 5);
    ctx.fill();
    ctx.strokeStyle = "#fffaf2";
    ctx.lineWidth = 3;
    ctx.strokeRect(-10, -14, 20, 24);
    ctx.fillStyle = "#17202a";
    ctx.fillRect(-7, 14, 14, 3);
    ctx.restore();
  });
}

function drawHazards(theme) {
  level.hazards.forEach((hazard) => {
    const x = hazard.x - cameraX;
    const y = hazard.y + Math.sin(hazard.phase) * 8;
    ctx.fillStyle = "#c94f4f";
    ctx.beginPath();
    ctx.moveTo(x, y + 28);
    ctx.lineTo(x + 19, y);
    ctx.lineTo(x + 38, y + 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.fillRect(x + 16, y + 13, 6, 10);
  });
}

function drawGate(theme) {
  const [gx, gy] = level.gate;
  const x = gx - cameraX;
  ctx.fillStyle = "#263446";
  drawRoundedRect(x, gy, 88, 132, 8);
  ctx.fill();
  ctx.fillStyle = theme.accent;
  ctx.fillRect(x + 12, gy + 14, 64, 18);
  ctx.fillStyle = "#fffaf2";
  ctx.font = "800 18px system-ui";
  ctx.fillText("GATE", x + 18, gy + 59);
  ctx.fillText(String(levelIndex + 1), x + 38, gy + 86);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.moveTo(x - 90, gy + 24);
  ctx.lineTo(x - 22, gy + 42);
  ctx.lineTo(x - 90, gy + 60);
  ctx.lineTo(x - 76, gy + 43);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer() {
  const x = player.x - cameraX;
  const y = player.y;
  const isSliding = player.slideTimer > 0;
  const outfit = outfits[selectedOutfit];
  ctx.save();
  ctx.globalAlpha = player.invincible > 0 && Math.floor(player.invincible / 8) % 2 ? 0.45 : 1;
  if (isSliding) {
    ctx.fillStyle = "rgba(255, 250, 242, 0.36)";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(x - 12 - i * 18, y + 42, 22 - i * 3, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.translate(x + player.w / 2, y + player.h / 2);
  ctx.scale(player.facing, 1);

  ctx.fillStyle = outfit.hair;
  ctx.beginPath();
  ctx.ellipse(isSliding ? 7 : -3, isSliding ? -19 : -24, isSliding ? 22 : 19, isSliding ? 26 : 30, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(44, 33, 48, 0.28)";
  ctx.beginPath();
  ctx.ellipse(isSliding ? -11 : -15, isSliding ? -6 : -10, 6, 22, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outfit.top;
  if (isSliding) {
    ctx.rotate(0.22);
    drawRoundedRect(-24, -4, 48, 24, 11);
  } else {
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.quadraticCurveTo(0, -18, 16, -12);
    ctx.lineTo(19, 19);
    ctx.quadraticCurveTo(0, 27, -19, 19);
    ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = outfit.stripe;
  if (selectedOutfit === "stripes") {
    for (let sx = -16; sx <= 14; sx += 8) ctx.fillRect(sx, isSliding ? 0 : -11, 3, isSliding ? 18 : 29);
  } else if (selectedOutfit === "artist") {
    ctx.beginPath();
    ctx.arc(isSliding ? -8 : -7, isSliding ? 7 : 1, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.arc(isSliding ? 6 : 8, isSliding ? 4 : -3, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-12, isSliding ? 4 : -6, 24, 4);
  }
  ctx.strokeStyle = outfit.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(isSliding ? -18 : -19, isSliding ? 4 : -3);
  ctx.quadraticCurveTo(isSliding ? -31 : -29, isSliding ? 12 : 8, isSliding ? -22 : -13, isSliding ? 21 : 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(isSliding ? 18 : 19, isSliding ? 3 : -3);
  ctx.quadraticCurveTo(isSliding ? 31 : 29, isSliding ? 10 : 8, isSliding ? 24 : 14, isSliding ? 19 : 20);
  ctx.stroke();

  ctx.fillStyle = "#ffd7bd";
  ctx.beginPath();
  ctx.ellipse(isSliding ? 16 : 0, isSliding ? -17 : -25, 14, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = outfit.hair;
  ctx.beginPath();
  ctx.ellipse(isSliding ? 11 : -5, isSliding ? -26 : -36, 18, 12, -0.08, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(isSliding ? 5 : -12, isSliding ? -20 : -28, 7, Math.PI * 0.72, Math.PI * 1.82);
  ctx.fill();
  if (outfit.beret) {
    ctx.fillStyle = outfit.beret;
    ctx.beginPath();
    ctx.ellipse(isSliding ? 6 : -6, isSliding ? -35 : -42, 15, 7, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#17202a";
  ctx.beginPath();
  ctx.arc(isSliding ? 21 : 5, isSliding ? -16 : -23, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b46166";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(isSliding ? 12 : -2, isSliding ? -12 : -20, 5, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.fillStyle = outfit.accent;
  ctx.beginPath();
  ctx.arc(isSliding ? -6 : -14, isSliding ? -18 : -24, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outfit.jeans;
  if (isSliding) {
    drawRoundedRect(-22, 18, 16, 9, 4);
    ctx.fill();
    drawRoundedRect(5, 18, 19, 9, 4);
    ctx.fill();
  } else {
    drawRoundedRect(-13, 22, 9, 17, 4);
    ctx.fill();
    drawRoundedRect(5, 22, 9, 17, 4);
    ctx.fill();
  }
  ctx.fillStyle = outfit.boots;
  if (isSliding) {
    drawRoundedRect(-25, 26, 19, 7, 3);
    ctx.fill();
    drawRoundedRect(5, 26, 22, 7, 3);
    ctx.fill();
  } else {
    drawRoundedRect(-17, 37, 15, 7, 3);
    ctx.fill();
    drawRoundedRect(3, 37, 15, 7, 3);
    ctx.fill();
  }
  ctx.strokeStyle = outfit.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(isSliding ? -12 : 18, isSliding ? 7 : 10, 7, Math.PI * 0.35, Math.PI * 1.65);
  ctx.stroke();
  ctx.restore();
}

function drawArrivalScene() {
  if (levelIndex !== themes.length - 1) return;
  const x = level.gate[0] + 150 - cameraX;
  const y = 588;
  ctx.fillStyle = "#3267c8";
  drawRoundedRect(x, y - 42, 34, 42, 8);
  ctx.fill();
  ctx.fillStyle = "#ffd7bd";
  ctx.beginPath();
  ctx.arc(x + 17, y - 58, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#17202a";
  ctx.font = "800 16px system-ui";
  ctx.fillText("Waiting here", x - 38, y - 86);
  ctx.fillStyle = "#e2556f";
  ctx.beginPath();
  ctx.moveTo(x + 58, y - 72);
  ctx.bezierCurveTo(x + 48, y - 91, x + 20, y - 84, x + 58, y - 48);
  ctx.bezierCurveTo(x + 96, y - 84, x + 68, y - 91, x + 58, y - 72);
  ctx.fill();
}

function draw() {
  const theme = themes[levelIndex];
  drawBackground(theme);
  drawPlatforms(theme);
  drawStamps(theme);
  drawHazards(theme);
  drawGate(theme);
  drawArrivalScene();
  drawPlayer();
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loadLevel(0);
loop();
