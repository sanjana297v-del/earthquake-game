
"use strict";

// ==========================================
// EARTHQUAKE RESPONSE G0979
// Core: Locate survivors while structures
// become unstable.
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 1000;
const H = 600;

const $ = id => document.getElementById(id);

const keys = {};

let gameState = "menu";
let currentLevel = 0;
let lastTime = 0;
let elapsed = 0;
let shake = 0;
let stability = 100;
let rescued = 0;
let searchTarget = null;
let messageTimer = 0;
let message = "Awaiting mission deployment.";

const levels = [
    {
        name: "LEVEL 01 — INITIAL SEARCH",
        stabilityRate: 0.65,
        survivors: [
            {x: 180, y: 150, found: false, rescued: false},
            {x: 770, y: 360, found: false, rescued: false},
            {x: 500, y: 475, found: false, rescued: false}
        ],
        obstacles: [
            {x: 280, y: 120, w: 110, h: 65, type: "table"},
            {x: 610, y: 130, w: 120, h: 65, type: "cabinet"},
            {x: 420, y: 300, w: 120, h: 65, type: "debris"},
            {x: 160, y: 400, w: 120, h: 60, type: "sofa"},
            {x: 700, y: 470, w: 110, h: 55, type: "debris"}
        ]
    },
    {
        name: "LEVEL 02 — ADVANCED SEARCH",
        stabilityRate: 1.1,
        survivors: [
            {x: 140, y: 300, found: false, rescued: false},
            {x: 510, y: 155, found: false, rescued: false},
            {x: 830, y: 300, found: false, rescued: false},
            {x: 500, y: 500, found: false, rescued: false}
        ],
        obstacles: [
            {x: 230, y: 100, w: 130, h: 65, type: "debris"},
            {x: 430, y: 260, w: 100, h: 75, type: "cabinet"},
            {x: 680, y: 130, w: 130, h: 70, type: "table"},
            {x: 160, y: 450, w: 130, h: 60, type: "sofa"},
            {x: 710, y: 430, w: 130, h: 70, type: "debris"},
            {x: 380, y: 420, w: 80, h: 60, type: "debris"}
        ]
    }
];

let player = {
    x: 80,
    y: 280,
    w: 27,
    h: 38,
    speed: 190,
    facing: 1,
    moving: false,
    walkTime: 0
};

let environment = {
    cracks: [],
    particles: [],
    tiles: []
};

// ==========================================
// INITIALIZATION
// ==========================================

function initializeGame() {
    generateEnvironment();
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    document.addEventListener("keydown", e => {
        keys[e.key.toLowerCase()] = true;

        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) {
            e.preventDefault();
        }

        if (e.key === "Escape") togglePause();

        if (e.key.toLowerCase() === "e" && gameState === "playing") {
            investigate();
        }
    });

    document.addEventListener("keyup", e => {
        keys[e.key.toLowerCase()] = false;
    });

    $("startButton").onclick = startGame;
    $("resumeButton").onclick = resumeGame;
    $("restartButton").onclick = restartLevel;
    $("pauseButton").onclick = togglePause;
    $("nextButton").onclick = nextLevel;

    requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
    // Canvas keeps its logical game dimensions.
    // CSS scales it without distorting gameplay coordinates.
    canvas.width = W;
    canvas.height = H;
}

// ==========================================
// ENVIRONMENT GENERATION
// ==========================================

function generateEnvironment() {
    environment.cracks = [
        [[80, 100], [110, 120], [100, 155], [135, 175]],
        [[800, 90], [770, 120], [800, 155], [780, 190]],
        [[350, 520], [380, 490], [370, 455]],
        [[900, 330], [870, 350], [880, 380]]
    ];

    environment.particles = Array.from({length: 35}, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        size: Math.random() * 3 + 1,
        alpha: Math.random()
    }));
}

// ==========================================
// LEVEL MANAGEMENT
// ==========================================

function startGame() {
    $("startScreen").classList.add("hidden");
    loadLevel(0);
}

function loadLevel(index) {
    currentLevel = index;
    rescued = 0;
    elapsed = 0;
    stability = 100;

    player.x = 80;
    player.y = 280;

    gameState = "playing";
    searchTarget = null;

    updateMessage("Search the building and locate survivors.");

    updateHUD();
    updateLevelText();
}

function restartLevel() {
    loadLevel(currentLevel);
    $("pauseScreen").classList.add("hidden");
}

function nextLevel() {
    $("resultScreen").classList.add("hidden");

    if (currentLevel === 0) {
        loadLevel(1);
    } else {
        gameState = "victory";
        $("resultTitle").textContent = "MISSION ACCOMPLISHED";
        $("resultMessage").textContent =
            "All rescue operations across both levels have been completed.";
        $("nextButton").textContent = "PLAY AGAIN";
        $("resultScreen").classList.remove("hidden");
        $("nextButton").onclick = () => {
            $("resultScreen").classList.add("hidden");
            $("startScreen").classList.remove("hidden");
            $("nextButton").onclick = nextLevel;
            gameState = "menu";
        };
    }
}

function updateLevelText() {
    $("levelName").textContent = levels[currentLevel].name;
    $("levelTag").textContent = `0${currentLevel + 1} / 02`;
    $("rescuedCount").textContent =
        `${rescued} / ${levels[currentLevel].survivors.length}`;
}

// ==========================================
// PLAYER SYSTEM
// ==========================================

function updatePlayer(dt) {
    if (gameState !== "playing") return;

    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy--;
    if (keys["s"] || keys["arrowdown"]) dy++;
    if (keys["a"] || keys["arrowleft"]) dx--;
    if (keys["d"] || keys["arrowright"]) dx++;

    const length = Math.hypot(dx, dy);

    player.moving = length > 0;

    if (length > 0) {
        dx /= length;
        dy /= length;

        if (dx !== 0) player.facing = dx;

        const moveX = dx * player.speed * dt;
        const moveY = dy * player.speed * dt;

        moveWithCollision(moveX, 0);
        moveWithCollision(0, moveY);

        player.walkTime += dt * 10;
    }
}

function moveWithCollision(dx, dy) {
    player.x += dx;

    if (checkCollision(player)) {
        player.x -= dx;
    }

    player.y += dy;

    if (checkCollision(player)) {
        player.y -= dy;
    }

    player.x = Math.max(30, Math.min(W - 60, player.x));
    player.y = Math.max(65, Math.min(H - 65, player.y));
}

function checkCollision(rect) {
    return levels[currentLevel].obstacles.some(o =>
        rect.x < o.x + o.w &&
        rect.x + rect.w > o.x &&
        rect.y < o.y + o.h &&
        rect.y + rect.h > o.y
    );
}

function drawPlayer() {
    const bob = player.moving ?
        Math.sin(player.walkTime) * 2 : 0;

    const x = player.x;
    const y = player.y + bob;

    // Shadow
    ctx.fillStyle = "#0008";
    ctx.beginPath();
    ctx.ellipse(x + 14, y + 39, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = "#27232b";
    ctx.fillRect(x + 5, y + 25, 7, 12);
    ctx.fillRect(x + 16, y + 25, 7, 12);

    // Emergency responder body
    ctx.fillStyle = "#9b5934";
    ctx.fillRect(x + 3, y + 12, 22, 17);

    // Gold reflective strips
    ctx.fillStyle = "#e3c77f";
    ctx.fillRect(x + 4, y + 19, 20, 3);

    // Head
    ctx.fillStyle = "#c58e69";
    ctx.beginPath();
    ctx.arc(x + 14, y + 7, 8, 0, Math.PI * 2);
    ctx.fill();

    // Helmet
    ctx.fillStyle = "#d1a950";
    ctx.beginPath();
    ctx.arc(x + 14, y + 5, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + 5, y + 5, 18, 3);
}

// ==========================================
// ENVIRONMENT DRAWING
// ==========================================

function drawEnvironment() {
    const colors = ["#54463d", "#5b4c42", "#625247"];

    ctx.fillStyle = "#42372f";
    ctx.fillRect(0, 0, W, H);

    // Floor tiles
    for (let y = 50; y < H; y += 60) {
        for (let x = 30; x < W; x += 65) {
            ctx.fillStyle = colors[(x + y) % 3];
            ctx.fillRect(x, y, 63, 58);

            ctx.strokeStyle = "#78665a";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, 63, 58);
        }
    }

    // Damaged wall boundaries
    ctx.fillStyle = "#382c29";
    ctx.fillRect(0, 0, W, 45);
    ctx.fillRect(0, 0, 30, H);
    ctx.fillRect(W - 30, 0, 30, H);

    // Wall details
    ctx.strokeStyle = "#a18b77";
    ctx.lineWidth = 2;

    environment.cracks.forEach(points => {
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);

        points.slice(1).forEach(p => ctx.lineTo(p[0], p[1]));

        ctx.stroke();
    });

    // Damaged doorway
    ctx.strokeStyle = "#c09a62";
    ctx.lineWidth = 5;
    ctx.strokeRect(450, 40, 100, 8);

    ctx.fillStyle = "#261a17";
    ctx.fillRect(465, 0, 70, 42);

    // Dust particles
    environment.particles.forEach(p => {
        ctx.fillStyle = `rgba(218,194,164,${p.alpha * 0.3})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    });

    // Rubble decoration
    for (let i = 0; i < 14; i++) {
        const x = (i * 173 + 70) % 940;
        const y = (i * 97 + 80) % 520;

        ctx.fillStyle = "#776454";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 13, y - 7);
        ctx.lineTo(x + 25, y + 5);
        ctx.closePath();
        ctx.fill();
    }
}

// ==========================================
// FURNITURE AND OBSTACLES
// ==========================================

function drawObstacles() {
    levels[currentLevel].obstacles.forEach(o => {

        ctx.save();

        if (o.type === "table") {
            ctx.fillStyle = "#705039";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#b08a5d";
            ctx.lineWidth = 4;
            ctx.strokeRect(o.x, o.y, o.w, o.h);

        } else if (o.type === "cabinet") {
            ctx.fillStyle = "#47302c";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#b49a73";
            ctx.strokeRect(o.x, o.y, o.w, o.h);

            ctx.fillStyle = "#c9a45c";
            ctx.fillRect(o.x + o.w - 12, o.y + 25, 4, 8);

        } else if (o.type === "sofa") {
            ctx.fillStyle = "#623440";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#a87864";
            ctx.lineWidth = 3;
            ctx.strokeRect(o.x, o.y, o.w, o.h);

        } else {
            ctx.fillStyle = "#726253";

            ctx.beginPath();
            ctx.moveTo(o.x, o.y + o.h);
            ctx.lineTo(o.x + 15, o.y + 5);
            ctx.lineTo(o.x + 45, o.y + 20);
            ctx.lineTo(o.x + o.w, o.y + o.h);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = "#aa9070";
            ctx.stroke();
        }

        ctx.restore();
    });
}

// ==========================================
// SURVIVOR SYSTEM
// ==========================================

function getSurvivors() {
    return levels[currentLevel].survivors;
}

function drawSurvivors() {
    getSurvivors().forEach(s => {

        if (s.rescued) return;

        const distance = Math.hypot(
            player.x + 13 - s.x,
            player.y + 19 - s.y
        );

        // Discovered survivors become visible.
        if (s.found) {
            ctx.fillStyle = "#d5a45f";
            ctx.beginPath();
            ctx.arc(s.x, s.y, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#fff1d0";
            ctx.fillRect(s.x - 4, s.y - 8, 8, 16);

            ctx.fillStyle = "#5b2435";
            ctx.font = "bold 10px Arial";
            ctx.fillText("!", s.x - 2, s.y + 4);

        } else if (distance < 95) {
            // Subtle indication of suspicious locations.
            ctx.strokeStyle = "#c9a45c";
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(s.x, s.y, 18, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    });
}

function findNearbySurvivor() {
    let closest = null;
    let minDistance = 85;

    getSurvivors().forEach(s => {
        if (s.rescued) return;

        const distance = Math.hypot(
            player.x + 13 - s.x,
            player.y + 19 - s.y
        );

        if (distance < minDistance) {
            minDistance = distance;
            closest = s;
        }
    });

    return closest;
}

function investigate() {
    const survivor = findNearbySurvivor();

    if (!survivor) {
        updateMessage("No survivor location nearby. Continue searching.");
        return;
    }

    searchTarget = survivor;

    if (!survivor.found) {
        survivor.found = true;
        updateMessage("SURVIVOR IDENTIFIED! Press E again to confirm rescue.");
        return;
    }

    survivor.rescued = true;
    rescued++;

    updateMessage("RESCUE CONFIRMED! Survivor safely located and rescued.");

    searchTarget = null;

    updateHUD();

    if (rescued === getSurvivors().length) {
        completeLevel();
    }
}

// ==========================================
// SEARCH PROMPT
// ==========================================

function drawSearchPrompt() {
    const survivor = findNearbySurvivor();

    if (!survivor) return;

    ctx.fillStyle = "#28101c";
    ctx.fillRect(350, 535, 300, 38);

    ctx.strokeStyle = "#c9a45c";
    ctx.strokeRect(350, 535, 300, 38);

    ctx.fillStyle = "#f0d59d";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        survivor.found ?
            "PRESS E — CONFIRM RESCUE" :
            "PRESS E — INVESTIGATE LOCATION",
        500,
        559
    );

    ctx.textAlign = "left";
}

// ==========================================
// COLLISION SYSTEM
// ==========================================

function updateCollision() {
    // Player collision is handled during movement.
    // Solid objects remain impassable.
}

// ==========================================
// STRUCTURAL HAZARDS
// ==========================================

function updateHazards(dt) {
    if (gameState !== "playing") return;

    elapsed += dt;

    stability = Math.max(
        25,
        100 - elapsed * levels[currentLevel].stabilityRate
    );

    if (stability < 75) {
        shake = Math.random() * 2;
    }

    if (stability < 50) {
        shake = Math.random() * 4;
    }

    if (stability < 30) {
        shake = Math.random() * 6;
    }

    updateHUD();
}

function drawHazards() {
    if (stability < 75) {
        ctx.fillStyle = `rgba(145,92,46,${(75 - stability) / 350})`;
        ctx.fillRect(30, 45, 940, 510);
    }

    if (stability < 50) {
        ctx.fillStyle = "rgba(45,15,25,0.12)";
        ctx.fillRect(30, 45, 940, 510);
    }

    if (stability < 30) {
        ctx.strokeStyle = "#bc8c5b";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(200, 45);
        ctx.lineTo(220, 85);
        ctx.lineTo(205, 120);
        ctx.stroke();
    }
}

// ==========================================
// HUD
// ==========================================

function updateHUD() {
    $("rescuedCount").textContent =
        `${rescued} / ${getSurvivors().length}`;

    $("progressBar").style.width =
        `${rescued / getSurvivors().length * 100}%`;

    $("stabilityBar").style.width = `${stability}%`;

    $("stabilityText").textContent =
        stability > 70 ? "STABLE" :
        stability > 40 ? "UNSTABLE" : "CRITICAL";

    $("stabilityText").style.color =
        stability > 70 ? "#d5bd81" :
        stability > 40 ? "#d59b55" : "#d77b75";
}

function updateMessage(text) {
    message = text;
    $("gameMessage").textContent = message;
}

// ==========================================
// GAME STATES
// ==========================================

function togglePause() {
    if (gameState === "playing") {
        gameState = "paused";
        $("pauseScreen").classList.remove("hidden");
    }
}

function resumeGame() {
    if (gameState === "paused") {
        gameState = "playing";
        $("pauseScreen").classList.add("hidden");
    }
}

function completeLevel() {
    gameState = "levelComplete";

    $("resultTitle").textContent =
        currentLevel === 0 ? "LEVEL 01 COMPLETE" : "LEVEL 02 COMPLETE";

    $("resultMessage").textContent =
        currentLevel === 0 ?
            "All survivors in the initial search area have been rescued. Proceed to the next building section." :
            "All survivors have been located and rescued successfully.";

    $("nextButton").textContent =
        currentLevel === 0 ? "ENTER LEVEL 02" : "COMPLETE MISSION";

    $("resultScreen").classList.remove("hidden");
}

function updateGameState() {
    // Game state transitions are handled by the
    // mission and interaction systems.
}

// ==========================================
// RENDERING
// ==========================================

function render() {
    ctx.save();

    ctx.clearRect(0, 0, W, H);

    if (gameState === "playing" && shake > 0) {
        ctx.translate(
            (Math.random() - 0.5) * shake,
            (Math.random() - 0.5) * shake
        );
    }

    drawEnvironment();
    drawObstacles();
    drawSurvivors();
    drawPlayer();
    drawHazards();
    drawSearchPrompt();

    ctx.restore();

    // Decorative game border
    ctx.strokeStyle = "#b9955b";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, W - 4, H - 4);
}

// ==========================================
// MAIN GAME LOOP
// ==========================================

function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.033);
    lastTime = timestamp;

    if (gameState === "playing") {
        updatePlayer(dt);
        updateCollision();
        updateHazards(dt);
    }

    render();

    requestAnimationFrame(gameLoop);
}

// ==========================================
// START
// ==========================================

initializeGame();
