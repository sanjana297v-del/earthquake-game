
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

"use strict";

// ================================================
// EARTHQUAKE RESPONSE G0979
// LEVEL 1: BASIC EARTHQUAKE RESPONSE
// ================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 1000;
const H = 600;

const $ = id => document.getElementById(id);

let gameState = "menu";
let lastTime = 0;
let elapsed = 0;
let animationTime = 0;
let shakeAmount = 0;
let eventNumber = 0;
let eventTimer = 0;
let eventProgress = 0;
let rescued = 0;
let stability = 100;
let hazardState = "stable";
let message = "";

const keys = {};

const player = {
    x: 75,
    y: 270,
    w: 27,
    h: 38,
    speed: 190,
    facing: 1,
    moving: false,
    walkTime: 0
};

// ================================================
// LEVEL 1 ENVIRONMENT
// ================================================

const environment = {
    bounds: {
        left: 30,
        right: 970,
        top: 45,
        bottom: 555
    },

    obstacles: [
        {
            id: "cabinet",
            x: 280, y: 105,
            w: 115, h: 65,
            type: "cabinet",
            solid: true,
            moving: false
        },
        {
            id: "sofa",
            x: 590, y: 105,
            w: 130, h: 65,
            type: "sofa",
            solid: true,
            moving: false
        },
        {
            id: "debris",
            x: 400, y: 320,
            w: 100, h: 60,
            type: "debris",
            solid: true,
            moving: true,
            baseX: 400,
            shiftX: 425
        },
        {
            id: "table",
            x: 650, y: 390,
            w: 110, h: 60,
            type: "table",
            solid: true,
            moving: false
        }
    ],

    survivors: [
        {
            id: 1,
            x: 175,
            y: 150,
            found: false,
            rescued: false
        },
        {
            id: 2,
            x: 805,
            y: 250,
            found: false,
            rescued: false
        },
        {
            id: 3,
            x: 800,
            y: 470,
            found: false,
            rescued: false
        }
    ],

    cracks: [
        {
            points: [[90, 45], [110, 75], [95, 105], [125, 130]],
            amount: 0.2
        },
        {
            points: [[820, 45], [790, 75], [810, 105], [785, 135]],
            amount: 0.3
        },
        {
            points: [[250, 230], [280, 250], [260, 275], [300, 300]],
            amount: 0.2
        },
        {
            points: [[740, 480], [770, 455], [760, 425], [790, 400]],
            amount: 0.25
        }
    ],

    floorCracks: [
        [[180, 210], [205, 230], [195, 250], [220, 270]],
        [[550, 180], [530, 205], [550, 230], [535, 255]],
        [[350, 460], [380, 445], [395, 470], [420, 455]],
        [[850, 350], [825, 370], [840, 395], [815, 415]]
    ],

    dust: [],
    floorShift: 0
};

// ================================================
// EARTHQUAKE EVENT CONFIGURATION
// ================================================

const earthquakeEvents = [
    {
        name: "MINOR EARTHQUAKE",
        description: "Small structural vibrations detected.",
        warning: 3,
        shaking: 3,
        recovery: 6,
        intensity: 1,
        stabilityLoss: 5
    },
    {
        name: "STRUCTURAL MOVEMENT",
        description: "Debris movement detected. Keep a clear path.",
        warning: 3,
        shaking: 3.5,
        recovery: 7,
        intensity: 1.5,
        stabilityLoss: 8
    }
];

const eventController = {
    phase: "idle",
    timer: 0,
    nextEvent: 18,
    current: null,
    completed: 0
};

// ================================================
// INITIALIZATION
// ================================================

function initializeGame() {
    canvas.width = W;
    canvas.height = H;

    createDust(65);
    updateHUD();
    updateHazardHUD();

    $("startButton").addEventListener("click", startGame);
    $("resumeButton").addEventListener("click", resumeGame);
    $("restartButton").addEventListener("click", restartLevel);
    $("playAgainButton").addEventListener("click", restartLevel);
    $("pauseButton").addEventListener("click", togglePause);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    requestAnimationFrame(gameLoop);
}

function handleKeyDown(e) {
    const key = e.key.toLowerCase();

    if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
        .includes(key)
    ) {
        e.preventDefault();
    }

    if (keys[key]) return;
    keys[key] = true;

    if (key === "escape") {
        if (gameState === "playing") togglePause();
        else if (gameState === "paused") resumeGame();
    }

    if (key === "e" && gameState === "playing") {
        investigate();
    }
}

function handleKeyUp(e) {
    keys[e.key.toLowerCase()] = false;
}

// ================================================
// GAME START AND RESTART
// ================================================

function startGame() {
    $("startScreen").classList.add("hidden");
    restartLevel();
}

function restartLevel() {
    player.x = 75;
    player.y = 270;
    player.walkTime = 0;

    rescued = 0;
    elapsed = 0;
    stability = 100;
    animationTime = 0;
    shakeAmount = 0;

    eventNumber = 0;
    eventTimer = 0;

    eventController.phase = "idle";
    eventController.timer = 0;
    eventController.nextEvent = 18;
    eventController.current = null;
    eventController.completed = 0;

    hazardState = "stable";

    environment.obstacles.forEach(o => {
        if (o.moving) {
            o.x = o.baseX;
        }
    });

    environment.floorShift = 0;

    environment.survivors.forEach(s => {
        s.found = false;
        s.rescued = false;
    });

    environment.dust.forEach(p => {
        p.y = Math.random() * H;
        p.x = Math.random() * W;
    });

    $("startScreen").classList.add("hidden");
    $("pauseScreen").classList.add("hidden");
    $("resultScreen").classList.add("hidden");

    gameState = "playing";

    updateMessage("Mission started. Locate all three survivors.");
    updateHUD();
    updateHazardHUD();
}

function togglePause() {
    if (gameState !== "playing") return;

    gameState = "paused";
    $("pauseScreen").classList.remove("hidden");
}

function resumeGame() {
    if (gameState !== "paused") return;

    gameState = "playing";
    $("pauseScreen").classList.add("hidden");
}

// ================================================
// PLAYER MOVEMENT
// ================================================

function updatePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy--;
    if (keys["s"] || keys["arrowdown"]) dy++;
    if (keys["a"] || keys["arrowleft"]) dx--;
    if (keys["d"] || keys["arrowright"]) dx++;

    const length = Math.hypot(dx, dy);

    player.moving = length > 0;

    if (!length) return;

    dx /= length;
    dy /= length;

    if (dx !== 0) player.facing = dx;

    const moveX = dx * player.speed * dt;
    const moveY = dy * player.speed * dt;

    movePlayerAxis(moveX, 0);
    movePlayerAxis(0, moveY);

    player.walkTime += dt * 10;
}

function movePlayerAxis(dx, dy) {
    const oldX = player.x;
    const oldY = player.y;

    player.x += dx;
    player.y += dy;

    if (isPlayerColliding()) {
        player.x = oldX;
        player.y = oldY;
    }

    const b = environment.bounds;

    player.x = Math.max(
        b.left,
        Math.min(b.right - player.w, player.x)
    );

    player.y = Math.max(
        b.top,
        Math.min(b.bottom - player.h, player.y)
    );
}

function isPlayerColliding() {
    const p = player;
    const b = environment.bounds;

    if (
        p.x < b.left ||
        p.x + p.w > b.right ||
        p.y < b.top ||
        p.y + p.h > b.bottom
    ) {
        return true;
    }

    return environment.obstacles.some(o => {
        if (!o.solid) return false;

        return (
            p.x < o.x + o.w &&
            p.x + p.w > o.x &&
            p.y < o.y + o.h &&
            p.y + p.h > o.y
        );
    });
}

// ================================================
// PLAYER DRAWING
// ================================================

function drawPlayer() {
    const bob = player.moving ?
        Math.sin(player.walkTime) * 2 : 0;

    const x = player.x;
    const y = player.y + bob;

    ctx.fillStyle = "#0008";
    ctx.beginPath();
    ctx.ellipse(x + 14, y + 39, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = "#25232b";

    const legMove = player.moving ?
        Math.sin(player.walkTime) * 3 : 0;

    ctx.fillRect(x + 5, y + 25 + legMove, 7, 12);
    ctx.fillRect(x + 16, y + 25 - legMove, 7, 12);

    // Uniform
    ctx.fillStyle = "#9b5934";
    ctx.fillRect(x + 3, y + 12, 22, 17);

    // Reflective gold stripe
    ctx.fillStyle = "#e5c87e";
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

// ================================================
// ENVIRONMENT DRAWING
// ================================================

function drawEnvironment() {
    ctx.fillStyle = "#473a32";
    ctx.fillRect(0, 0, W, H);

    // Floor tiles
    for (let y = 45; y < H; y += 60) {
        for (let x = 30; x < W; x += 65) {
            ctx.fillStyle =
                ((x + y) / 5) % 2 > 1 ?
                "#665448" : "#5a4b40";

            ctx.fillRect(
                x + environment.floorShift,
                y,
                63,
                58
            );

            ctx.strokeStyle = "#806d5d";
            ctx.lineWidth = 1;

            ctx.strokeRect(
                x + environment.floorShift,
                y,
                63,
                58
            );
        }
    }

    // Room boundaries
    ctx.fillStyle = "#342622";

    ctx.fillRect(0, 0, W, 45);
    ctx.fillRect(0, 0, 30, H);
    ctx.fillRect(970, 0, 30, H);
    ctx.fillRect(0, 555, W, 45);

    // Damaged wall edges
    ctx.fillStyle = "#786252";

    ctx.fillRect(45, 43, 120, 4);
    ctx.fillRect(730, 43, 130, 4);

    // Doorway
    ctx.strokeStyle = "#c49a5b";
    ctx.lineWidth = 4;
    ctx.strokeRect(450, 45, 100, 0);

    // Slight structural movement
    if (eventController.phase === "shaking") {
        const offset =
            Math.sin(animationTime * 8) *
            eventController.current.intensity;

        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = "#b18d64";
        ctx.lineWidth = 3;

        ctx.strokeRect(
            38 + offset,
            48,
            924,
            500
        );

        ctx.restore();
    }

    drawWallCracks();
    drawFloorCracks();
}

function drawWallCracks() {
    ctx.save();

    environment.cracks.forEach(crack => {
        ctx.beginPath();

        crack.points.forEach((point, index) => {
            const x = point[0];
            const y = point[1];

            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });

        ctx.strokeStyle =
            `rgba(35,20,18,${0.5 + stability / 200})`;

        ctx.lineWidth = 2 + (100 - stability) * 0.025;
        ctx.stroke();

        ctx.strokeStyle = "#a18a72";
        ctx.lineWidth = 1;
        ctx.stroke();
    });

    ctx.restore();
}

function drawFloorCracks() {
    ctx.save();

    ctx.strokeStyle = "#342722";
    ctx.lineWidth = 3;

    environment.floorCracks.forEach(points => {
        ctx.beginPath();

        points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p[0], p[1]);
            else ctx.lineTo(p[0], p[1]);
        });

        ctx.stroke();
    });

    ctx.restore();
}

// ================================================
// OBJECTS AND MOVING DEBRIS
// ================================================

function drawObstacles() {
    environment.obstacles.forEach(o => {
        ctx.save();

        if (o.type === "cabinet") {
            ctx.fillStyle = "#51352d";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#c09a66";
            ctx.lineWidth = 3;
            ctx.strokeRect(o.x, o.y, o.w, o.h);

            ctx.fillStyle = "#d4b574";
            ctx.fillRect(o.x + o.w - 15, o.y + 28, 5, 8);
        }

        if (o.type === "sofa") {
            ctx.fillStyle = "#633746";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#aa806d";
            ctx.lineWidth = 3;
            ctx.strokeRect(o.x, o.y, o.w, o.h);

            ctx.fillStyle = "#80505a";
            ctx.fillRect(o.x + 8, o.y + 8, o.w - 16, 20);
        }

        if (o.type === "table") {
            ctx.fillStyle = "#79543a";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#d0a66c";
            ctx.strokeRect(o.x, o.y, o.w, o.h);
        }

        if (o.type === "debris") {
            ctx.fillStyle = "#756253";

            ctx.beginPath();
            ctx.moveTo(o.x, o.y + o.h);
            ctx.lineTo(o.x + 15, o.y + 5);
            ctx.lineTo(o.x + 45, o.y + 18);
            ctx.lineTo(o.x + o.w, o.y + o.h);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = "#b69a7b";
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.restore();
    });
}

// ================================================
// SHIFTING GEOMETRY
// ================================================

function updateGeometry() {
    if (eventController.phase !== "shaking") return;

    const debris = environment.obstacles.find(
        o => o.id === "debris"
    );

    if (!debris) return;

    const targetX = eventNumber % 2 === 0 ?
        debris.shiftX : debris.baseX;

    // Move only the designated debris object.
    // Do not move it into the player's current position.
    const direction = Math.sign(targetX - debris.x);
    const proposedX = debris.x + direction * 0.8;

    const proposedRect = {
        x: proposedX,
        y: debris.y,
        w: debris.w,
        h: debris.h
    };

    const overlapsPlayer =
        player.x < proposedRect.x + proposedRect.w &&
        player.x + player.w > proposedRect.x &&
        player.y < proposedRect.y + proposedRect.h &&
        player.y + player.h > proposedRect.y;

    if (!overlapsPlayer) {
        debris.x = proposedX;
    }

    // The floor movement is visual only.
    // Its collision boundaries remain unchanged.
    environment.floorShift =
        Math.sin(animationTime * 5) * 1.5;
}

// ================================================
// ENVIRONMENTAL WARNING
// ================================================

function drawGeometryWarning() {
    if (
        eventController.phase !== "warning" &&
        eventController.phase !== "shaking"
    ) return;

    const debris = environment.obstacles.find(
        o => o.id === "debris"
    );

    if (!debris) return;

    ctx.save();

    const pulse = 0.5 + Math.sin(animationTime * 7) * 0.3;

    ctx.strokeStyle = `rgba(231,177,94,${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);

    ctx.strokeRect(
        debris.x - 9,
        debris.y - 9,
        debris.w + 18,
        debris.h + 18
    );

    ctx.setLineDash([]);

    ctx.fillStyle = "#e5c78d";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "DEBRIS SHIFT WARNING",
        debris.x + debris.w / 2,
        debris.y - 18
    );

    ctx.textAlign = "left";
    ctx.restore();
}

// ================================================
// DUST PARTICLES
// ================================================

function createDust(amount) {
    for (let i = 0; i < amount; i++) {
        environment.dust.push({
            x: Math.random() * W,
            y: Math.random() * H,
            size: Math.random() * 3 + 1,
            speed: 12 + Math.random() * 18,
            alpha: 0.1 + Math.random() * 0.2
        });
    }
}

function updateDust(dt) {
    environment.dust.forEach(p => {
        p.y += p.speed * dt;
        p.x += Math.sin(animationTime + p.y * 0.01) * 3 * dt;

        if (eventController.phase === "shaking") {
            p.speed = 30;
        } else {
            p.speed = 15;
        }

        if (p.y > H) {
            p.y = 35;
            p.x = Math.random() * W;
        }
    });
}

function drawDust() {
    environment.dust.forEach(p => {
        ctx.fillStyle = `rgba(230,207,173,${p.alpha})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

// ================================================
// EARTHQUAKE EVENT CONTROLLER
// ================================================

function updateEarthquake(dt) {
    if (eventController.phase === "idle") {
        eventController.timer += dt;

        if (eventController.timer >= eventController.nextEvent) {
            startEarthquakeEvent();
        }

        shakeAmount = 0;
        return;
    }

    eventController.timer += dt;

    const event = eventController.current;

    if (eventController.phase === "warning") {
        shakeAmount = 0;

        if (eventController.timer >= event.warning) {
            eventController.phase = "shaking";
            eventController.timer = 0;
            hazardState = "shaking";

            updateMessage(
                "Earthquake movement detected. Stay clear of shifting debris."
            );
        }
    }

    else if (eventController.phase === "shaking") {
        shakeAmount = event.intensity * 2.2;

        updateGeometry();

        if (eventController.timer >= event.shaking) {
            eventController.phase = "recovery";
            eventController.timer = 0;
            hazardState = "recovering";
            shakeAmount = 0;

            updateMessage(
                "Structural movement has stopped. Continue rescue operations."
            );

            environment.floorShift = 0;
        }
    }

    else if (eventController.phase === "recovery") {
        shakeAmount = 0;

        if (eventController.timer >= event.recovery) {
            finishEarthquakeEvent();
        }
    }
}

function startEarthquakeEvent() {
    const event = earthquakeEvents[
        eventNumber % earthquakeEvents.length
    ];

    eventController.current = event;
    eventController.phase = "warning";
    eventController.timer = 0;

    hazardState = "warning";

    stability = Math.max(
        75,
        stability - event.stabilityLoss
    );

    updateMessage(
        "EARTHQUAKE WARNING! Environmental movement expected shortly."
    );

    updateHazardHUD();
}

function finishEarthquakeEvent() {
    eventController.phase = "idle";
    eventController.timer = 0;
    eventController.current = null;

    eventController.completed++;
    eventNumber++;

    eventController.nextEvent =
        18 + (eventNumber % 2) * 5;

    hazardState = "stable";

    // Gradual visual recovery.
    stability = Math.min(100, stability + 5);

    shakeAmount = 0;
    environment.floorShift = 0;

    updateMessage(
        "Earthquake event completed. The environment is recovering."
    );

    updateHazardHUD();
}

// ================================================
// HAZARD DRAWING
// ================================================

function drawHazardEffects() {
    if (hazardState === "warning") {
        ctx.fillStyle = "rgba(195,145,74,0.07)";
        ctx.fillRect(30, 45, 940, 510);

        drawWarningBanner("EARTHQUAKE WARNING");
    }

    if (hazardState === "shaking") {
        ctx.fillStyle = "rgba(130,65,46,0.09)";
        ctx.fillRect(30, 45, 940, 510);

        drawWarningBanner("STRUCTURAL MOVEMENT");
    }

    if (hazardState === "recovering") {
        ctx.fillStyle = "rgba(184,157,103,0.04)";
        ctx.fillRect(30, 45, 940, 510);
    }
}

function drawWarningBanner(text) {
    const pulse = 0.7 + Math.sin(animationTime * 6) * 0.3;

    ctx.save();

    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#381321";
    ctx.fillRect(365, 12, 270, 30);

    ctx.strokeStyle = "#d5aa65";
    ctx.strokeRect(365, 12, 270, 30);

    ctx.fillStyle = "#f2d69a";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, 500, 32);

    ctx.restore();
}

// ================================================
// SURVIVOR SYSTEM
// ================================================

function getNearbySurvivor() {
    let nearest = null;
    let nearestDistance = 85;

    environment.survivors.forEach(s => {
        if (s.rescued) return;

        const distance = Math.hypot(
            player.x + player.w / 2 - s.x,
            player.y + player.h / 2 - s.y
        );

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = s;
        }
    });

    return nearest;
}

function investigate() {
    if (gameState !== "playing") return;

    const survivor = getNearbySurvivor();

    if (!survivor) {
        updateMessage(
            "No survivor location nearby. Explore another area."
        );
        return;
    }

    if (!survivor.found) {
        survivor.found = true;

        updateMessage(
            "SURVIVOR IDENTIFIED! Press E again to confirm rescue."
        );

        return;
    }

    survivor.rescued = true;
    rescued++;

    updateMessage(
        "RESCUE CONFIRMED! Survivor safely rescued."
    );

    updateHUD();

    if (rescued === environment.survivors.length) {
        completeLevel();
    }
}

function drawSurvivors() {
    environment.survivors.forEach(s => {
        if (s.rescued) return;

        const distance = Math.hypot(
            player.x + 13 - s.x,
            player.y + 19 - s.y
        );

        if (s.found) {
            // Discovered survivor
            ctx.fillStyle = "#c9a45c";
            ctx.beginPath();
            ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#fff0cb";
            ctx.fillRect(s.x - 4, s.y - 8, 8, 16);

            ctx.fillStyle = "#541a30";
            ctx.font = "bold 10px Arial";
            ctx.fillText("!", s.x - 2, s.y + 4);

        } else if (distance < 100) {
            // Nearby hidden survivor indication
            ctx.strokeStyle = "#d0a45f";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);

            ctx.beginPath();
            ctx.arc(s.x, s.y, 17, 0, Math.PI * 2);
            ctx.stroke();

            ctx.setLineDash([]);
        }
    });
}

// ================================================
// SEARCH INTERACTION PROMPT
// ================================================

function drawSearchPrompt() {
    const survivor = getNearbySurvivor();

    if (!survivor) return;

    ctx.fillStyle = "#28101c";
    ctx.fillRect(320, 535, 360, 38);

    ctx.strokeStyle = "#c9a45c";
    ctx.strokeRect(320, 535, 360, 38);

    ctx.fillStyle = "#f0d59d";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        survivor.found ?
            "PRESS E — CONFIRM SURVIVOR RESCUE" :
            "PRESS E — INVESTIGATE SURVIVOR LOCATION",
        500,
        559
    );

    ctx.textAlign = "left";
}

// ================================================
// COLLISION VALIDATION
// ================================================

function updateCollision() {
    // All solid objects use the same live obstacle array.
    // Geometry shifts update obstacle coordinates directly.
    // Player collision therefore uses the updated positions.

    // No obstacle is permitted to overlap a survivor's
    // designated location.
    for (const s of environment.survivors) {
        if (s.rescued) continue;

        const blocked = environment.obstacles.some(o =>
            o.solid &&
            s.x > o.x - 20 &&
            s.x < o.x + o.w + 20 &&
            s.y > o.y - 20 &&
            s.y < o.y + o.h + 20
        );

        if (blocked) {
            console.warn(
                "Survivor access check: obstacle near survivor",
                s.id
            );
        }
    }
}

// ================================================
// HUD
// ================================================

function updateHUD() {
    $("rescuedCount").textContent =
        `${rescued} / ${environment.survivors.length}`;

    $("progressBar").style.width =
        `${rescued / environment.survivors.length * 100}%`;

    $("stabilityBar").style.width = `${stability}%`;

    $("stabilityText").textContent =
        stability > 80 ? "STABLE" :
        stability > 60 ? "MILD INSTABILITY" :
        "UNSTABLE";

    $("stabilityText").style.color =
        stability > 80 ? "#d5bd81" : "#d59b55";
}

function updateHazardHUD() {
    const title = $("hazardTitle");
    const description = $("hazardDescription");
    const indicator = $("warningIndicator");

    indicator.className = "";

    if (eventController.phase === "warning") {
        title.textContent = "EARTHQUAKE WARNING";
        description.textContent =
            "Movement expected soon. Watch the highlighted debris.";

        indicator.textContent = "⚠ WARNING";
        indicator.className = "warning";
    }

    else if (eventController.phase === "shaking") {
        title.textContent = "STRUCTURAL MOVEMENT";
        description.textContent =
            "The environment is shaking. Moving debris is highlighted.";

        indicator.textContent = "⚠ SHAKING";
        indicator.className = "shaking";
    }

    else if (eventController.phase === "recovery") {
        title.textContent = "RECOVERY PERIOD";
        description.textContent =
            "Structural movement has stopped. Continue your search.";

        indicator.textContent = "● RECOVERING";
    }

    else {
        title.textContent = "NORMAL CONDITIONS";
        description.textContent =
            "The building is relatively stable. Continue your search.";

        indicator.textContent = "● ALL CLEAR";
    }
}

function updateMessage(text) {
    message = text;
    $("gameMessage").textContent = text;
}

// ================================================
// LEVEL COMPLETION
// ================================================

function completeLevel() {
    gameState = "complete";

    $("resultMessage").textContent =
        "Excellent work! All three survivors have been located and rescued. Level 1 basic earthquake response is complete.";

    $("resultScreen").classList.remove("hidden");

    updateMessage("All rescue objectives completed successfully.");
}

// ================================================
// MAIN UPDATE
// ================================================

function update(dt) {
    if (gameState !== "playing") return;

    elapsed += dt;
    animationTime += dt;

    updatePlayer(dt);
    updateEarthquake(dt);
    updateDust(dt);
    updateCollision();
    updateHUD();
    updateHazardHUD();
}

// ================================================
// MAIN RENDER FUNCTION
// ================================================

function render() {
    ctx.save();

    ctx.clearRect(0, 0, W, H);

    // Controlled screen shake
    if (gameState === "playing" && shakeAmount > 0) {
        ctx.translate(
            (Math.random() - 0.5) * shakeAmount,
            (Math.random() - 0.5) * shakeAmount
        );
    }

    drawEnvironment();
    drawDust();
    drawObstacles();
    drawSurvivors();
    drawGeometryWarning();
    drawPlayer();
    drawHazardEffects();
    drawSearchPrompt();

    ctx.restore();

    // Decorative border
    ctx.strokeStyle = "#c9a45c";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, W - 4, H - 4);
}

// ================================================
// GAME LOOP
// ================================================

function gameLoop(timestamp) {
    const dt = Math.min(
        (timestamp - lastTime) / 1000 || 0,
        0.033
    );

    lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
}

// ================================================
// INITIAL START
// ================================================

initializeGame();

"use strict";

// ==================================================
// EARTHQUAKE RESPONSE G0979
// LEVEL 1 + LEVEL 2
// Single-screen HTML5 Canvas game
// ==================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 1000;
const H = 600;

const $ = id => document.getElementById(id);

const keys = Object.create(null);

let gameState = "menu";
let currentLevel = 0;
let lastTime = 0;
let animationTime = 0;

let totalScore = 0;
let levelScore = 0;
let rescued = 0;
let timer = 120;
let stability = 100;
let shakeAmount = 0;
let rescueLocked = false;

// ==================================================
// PLAYER
// ==================================================

const player = {
    x: 75,
    y: 270,
    w: 27,
    h: 38,
    speed: 190,
    facing: 1,
    moving: false,
    walkTime: 0
};

// ==================================================
// LEVEL DATA
// ==================================================

const levelData = [
    {
        name: "LEVEL 01 — BASIC EARTHQUAKE RESPONSE",
        duration: 0,
        survivors: [
            { x: 175, y: 150 },
            { x: 805, y: 250 },
            { x: 800, y: 470 }
        ],
        obstacles: [
            {
                id: "cabinet",
                x: 280, y: 105, w: 115, h: 65,
                type: "cabinet"
            },
            {
                id: "sofa",
                x: 590, y: 105, w: 130, h: 65,
                type: "sofa"
            },
            {
                id: "debris",
                x: 400, y: 320, w: 100, h: 60,
                type: "debris",
                moving: true,
                targets: [425, 400]
            },
            {
                id: "table",
                x: 650, y: 390, w: 110, h: 60,
                type: "table"
            }
        ],
        eventInterval: 23,
        eventIntensity: 0.8
    },

    {
        name: "LEVEL 02 — ADVANCED EARTHQUAKE RESPONSE",
        duration: 120,
        survivors: [
            { x: 145, y: 145 },
            { x: 490, y: 145 },
            { x: 850, y: 260 },
            { x: 170, y: 465 },
            { x: 825, y: 470 }
        ],
        obstacles: [
            {
                id: "cabinet",
                x: 245, y: 90, w: 120, h: 70,
                type: "cabinet"
            },
            {
                id: "sofa",
                x: 650, y: 90, w: 130, h: 65,
                type: "sofa"
            },
            {
                id: "debris1",
                x: 390, y: 230, w: 100, h: 65,
                type: "debris",
                moving: true,
                targets: [430, 390]
            },
            {
                id: "debris2",
                x: 680, y: 315, w: 105, h: 65,
                type: "debris",
                moving: true,
                targets: [725, 680]
            },
            {
                id: "table",
                x: 300, y: 400, w: 105, h: 60,
                type: "table"
            },
            {
                id: "cabinet2",
                x: 515, y: 430, w: 100, h: 65,
                type: "cabinet"
            },
            {
                id: "debris3",
                x: 105, y: 280, w: 85, h: 55,
                type: "debris"
            }
        ],
        eventInterval: 11,
        eventIntensity: 1.7
    }
];

// ==================================================
// ACTIVE ENVIRONMENT
// ==================================================

let environment = null;

function createEnvironment(index) {
    const data = levelData[index];

    return {
        bounds: {
            left: 30,
            right: 970,
            top: 45,
            bottom: 555
        },

        obstacles: data.obstacles.map(o => ({
            ...o,
            baseX: o.x,
            targetIndex: 0,
            moving: !!o.moving
        })),

        survivors: data.survivors.map((s, i) => ({
            ...s,
            id: i + 1,
            found: false,
            rescued: false
        })),

        wallCracks: [
            [[75, 45], [100, 75], [85, 105], [115, 135]],
            [[820, 45], [795, 75], [815, 110], [780, 140]],
            [[300, 45], [320, 75], [305, 105]],
            [[900, 350], [870, 375], [885, 410]]
        ],

        floorCracks: [
            [[180, 210], [205, 230], [195, 250], [220, 270]],
            [[550, 180], [530, 205], [550, 230]],
            [[350, 460], [380, 445], [395, 470]],
            [[850, 350], [825, 370], [840, 395]]
        ],

        dust: Array.from({ length: 65 }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            size: 1 + Math.random() * 3,
            speed: 10 + Math.random() * 15,
            alpha: 0.1 + Math.random() * 0.2
        })),

        floorOffset: 0,
        crackGrowth: 0
    };
}

// ==================================================
// EARTHQUAKE CONTROLLER
// ==================================================

const earthquake = {
    phase: "idle",
    elapsed: 0,
    nextEvent: 0,
    eventCount: 0,
    current: null,

    warningDuration: 2.5,
    shakingDuration: 3.2,
    recoveryDuration: 4.5
};

function resetEarthquake() {
    earthquake.phase = "idle";
    earthquake.elapsed = 0;
    earthquake.nextEvent = 0;
    earthquake.eventCount = 0;
    earthquake.current = null;

    shakeAmount = 0;
}

function startEarthquake() {
    earthquake.phase = "warning";
    earthquake.elapsed = 0;

    const intensity =
        levelData[currentLevel].eventIntensity;

    earthquake.current = {
        intensity,
        movementSpeed: currentLevel === 1 ? 34 : 24
    };

    setMessage(
        "EARTHQUAKE WARNING! Watch the highlighted environmental areas."
    );

    updateHazardHUD();
}

function updateEarthquake(dt) {
    const config = levelData[currentLevel];

    if (earthquake.phase === "idle") {
        earthquake.elapsed += dt;

        if (earthquake.elapsed >= earthquake.nextEvent) {
            startEarthquake();
        }

        shakeAmount = 0;
        return;
    }

    earthquake.elapsed += dt;

    if (earthquake.phase === "warning") {
        shakeAmount = 0;

        if (
            earthquake.elapsed >=
            earthquake.warningDuration
        ) {
            earthquake.phase = "shaking";
            earthquake.elapsed = 0;

            setMessage(
                "STRUCTURAL MOVEMENT! Debris is shifting."
            );

            updateHazardHUD();
        }
    }

    else if (earthquake.phase === "shaking") {
        shakeAmount =
            earthquake.current.intensity * 2.5;

        updateMovingGeometry(dt);
        updateStructuralCracks(dt);

        if (
            earthquake.elapsed >=
            earthquake.shakingDuration
        ) {
            earthquake.phase = "recovery";
            earthquake.elapsed = 0;

            shakeAmount = 0;

            environment.floorOffset = 0;

            setMessage(
                "Earthquake movement has stopped. Continue your search."
            );

            updateHazardHUD();
        }
    }

    else if (earthquake.phase === "recovery") {
        shakeAmount = 0;

        if (
            earthquake.elapsed >=
            earthquake.recoveryDuration
        ) {
            finishEarthquake();
        }
    }
}

function finishEarthquake() {
    earthquake.phase = "idle";
    earthquake.elapsed = 0;
    earthquake.eventCount++;

    earthquake.nextEvent =
        levelData[currentLevel].eventInterval;

    earthquake.current = null;

    stability = Math.min(100, stability + 4);

    environment.floorOffset = 0;

    updateHazardHUD();
    updateHUD();

    setMessage(
        "Recovery period complete. Continue locating survivors."
    );
}

// ==================================================
// ADVANCED MOVING GEOMETRY
// ==================================================

function rectanglesOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function objectBlocksPlayer(o, x) {
    const proposed = {
        x,
        y: o.y,
        w: o.w,
        h: o.h
    };

    return rectanglesOverlap(proposed, player);
}

function objectBlocksSurvivor(o, x) {
    const proposed = {
        x,
        y: o.y,
        w: o.w,
        h: o.h
    };

    return environment.survivors.some(s => {
        if (s.rescued) return false;

        const safeArea = {
            x: s.x - 27,
            y: s.y - 27,
            w: 54,
            h: 54
        };

        return rectanglesOverlap(proposed, safeArea);
    });
}

function objectBlocksOtherObject(o, x) {
    const proposed = {
        x,
        y: o.y,
        w: o.w,
        h: o.h
    };

    return environment.obstacles.some(other => {
        if (other.id === o.id || !other.solid) return false;
        return rectanglesOverlap(proposed, other);
    });
}

function updateMovingGeometry(dt) {
    if (earthquake.phase !== "shaking") return;

    const intensity =
        earthquake.current.intensity;

    environment.obstacles.forEach(o => {
        if (!o.moving) return;

        const targetX = o.targets[o.targetIndex];

        const difference = targetX - o.x;

        if (Math.abs(difference) < 1) {
            o.x = targetX;
            o.targetIndex =
                (o.targetIndex + 1) % o.targets.length;
            return;
        }

        const direction = Math.sign(difference);

        const step =
            direction *
            earthquake.current.movementSpeed *
            intensity * dt;

        const nextX =
            o.x + Math.sign(step) *
            Math.min(Math.abs(step), Math.abs(difference));

        // Never move geometry into the player,
        // survivors or another solid object.
        if (
            !objectBlocksPlayer(o, nextX) &&
            !objectBlocksSurvivor(o, nextX) &&
            !objectBlocksOtherObject(o, nextX)
        ) {
            o.x = nextX;
        }
    });

    // Visual floor movement only.
    // Floor collision boundaries remain constant.
    environment.floorOffset =
        Math.sin(animationTime * 5) *
        (currentLevel === 1 ? 3 : 1);
}

// ==================================================
// PLAYER COLLISION
// ==================================================

function isPlayerColliding() {
    const b = environment.bounds;

    if (
        player.x < b.left ||
        player.x + player.w > b.right ||
        player.y < b.top ||
        player.y + player.h > b.bottom
    ) {
        return true;
    }

    return environment.obstacles.some(o => {
        if (o.solid === false) return false;

        return rectanglesOverlap(player, o);
    });
}

function movePlayerAxis(dx, dy) {
    const oldX = player.x;
    const oldY = player.y;

    player.x += dx;
    player.y += dy;

    if (isPlayerColliding()) {
        player.x = oldX;
        player.y = oldY;
    }

    const b = environment.bounds;

    player.x = Math.max(
        b.left,
        Math.min(b.right - player.w, player.x)
    );

    player.y = Math.max(
        b.top,
        Math.min(b.bottom - player.h, player.y)
    );
}

function updatePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (keys.w || keys.arrowup) dy--;
    if (keys.s || keys.arrowdown) dy++;
    if (keys.a || keys.arrowleft) dx--;
    if (keys.d || keys.arrowright) dx++;

    const length = Math.hypot(dx, dy);

    player.moving = length > 0;

    if (!length) return;

    dx /= length;
    dy /= length;

    if (dx !== 0) player.facing = dx;

    const speed = player.speed * dt;

    // Substeps improve collision reliability.
    const distance = Math.max(
        Math.abs(dx * speed),
        Math.abs(dy * speed)
    );

    const steps = Math.max(1, Math.ceil(distance / 4));

    for (let i = 0; i < steps; i++) {
        movePlayerAxis(
            dx * speed / steps,
            dy * speed / steps
        );
    }

    player.walkTime += dt * 10;
}

// ==================================================
// PLAYER DRAWING
// ==================================================

function drawPlayer() {
    const bob = player.moving ?
        Math.sin(player.walkTime) * 2 : 0;

    const x = player.x;
    const y = player.y + bob;

    ctx.fillStyle = "#0008";

    ctx.beginPath();
    ctx.ellipse(
        x + 14, y + 39, 18, 5,
        0, 0, Math.PI * 2
    );
    ctx.fill();

    const leg = player.moving ?
        Math.sin(player.walkTime) * 3 : 0;

    ctx.fillStyle = "#25232b";
    ctx.fillRect(x + 5, y + 25 + leg, 7, 12);
    ctx.fillRect(x + 16, y + 25 - leg, 7, 12);

    ctx.fillStyle = "#9b5934";
    ctx.fillRect(x + 3, y + 12, 22, 17);

    ctx.fillStyle = "#e5c87e";
    ctx.fillRect(x + 4, y + 19, 20, 3);

    ctx.fillStyle = "#c58e69";
    ctx.beginPath();
    ctx.arc(x + 14, y + 7, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d1a950";
    ctx.beginPath();
    ctx.arc(x + 14, y + 5, 9, Math.PI, 0);
    ctx.fill();

    ctx.fillRect(x + 5, y + 5, 18, 3);
}

// ==================================================
// ENVIRONMENT
// ==================================================

function drawEnvironment() {
    ctx.fillStyle = "#473a32";
    ctx.fillRect(0, 0, W, H);

    const advanced = currentLevel === 1;

    for (let y = 45; y < H; y += 60) {
        for (let x = 30; x < W; x += 65) {
            ctx.fillStyle =
                ((x + y) / 5) % 2 > 1 ?
                "#665448" : "#5a4b40";

            ctx.fillRect(
                x + environment.floorOffset,
                y,
                63,
                58
            );

            ctx.strokeStyle = "#806d5d";
            ctx.strokeRect(
                x + environment.floorOffset,
                y,
                63,
                58
            );
        }
    }

    // Damaged room boundaries.
    ctx.fillStyle = "#342622";
    ctx.fillRect(0, 0, W, 45);
    ctx.fillRect(0, 0, 30, H);
    ctx.fillRect(970, 0, 30, H);
    ctx.fillRect(0, 555, W, 45);

    // Room doorway
    ctx.strokeStyle = "#c49a5b";
    ctx.lineWidth = 4;
    ctx.strokeRect(450, 45, 100, 0);

    // Structural wall supports
    ctx.fillStyle = "#514038";
    ctx.fillRect(30, 45, 13, 510);
    ctx.fillRect(957, 45, 13, 510);

    if (advanced) {
        ctx.fillStyle = "#6c493b";
        ctx.fillRect(43, 190, 12, 90);
        ctx.fillRect(945, 360, 12, 85);
    }

    drawCracks();
}

function drawCracks() {
    const advanced = currentLevel === 1;

    ctx.save();

    environment.wallCracks.forEach((crack, index) => {
        ctx.beginPath();

        crack.forEach((point, i) => {
            const x = point[0];
            const y = point[1];

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });

        const growth = environment.crackGrowth;

        ctx.strokeStyle = "#30221e";
        ctx.lineWidth =
            2 + growth * 2 + (advanced ? 1 : 0);

        ctx.stroke();

        if (growth > 0.2) {
            ctx.strokeStyle = "#a08a73";
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    });

    environment.floorCracks.forEach(points => {
        ctx.beginPath();

        points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p[0], p[1]);
            else ctx.lineTo(p[0], p[1]);
        });

        ctx.strokeStyle = "#30231e";
        ctx.lineWidth = advanced ? 3 : 2;
        ctx.stroke();
    });

    ctx.restore();
}

function updateStructuralCracks(dt) {
    environment.crackGrowth = Math.min(
        1,
        environment.crackGrowth +
        dt * (currentLevel === 1 ? 0.018 : 0.04)
    );
}

// ==================================================
// OBSTACLE DRAWING
// ==================================================

function drawObstacles() {
    environment.obstacles.forEach(o => {
        ctx.save();

        if (o.type === "cabinet") {
            ctx.fillStyle = "#51352d";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#c09a66";
            ctx.lineWidth = 3;
            ctx.strokeRect(o.x, o.y, o.w, o.h);

            ctx.fillStyle = "#d4b574";
            ctx.fillRect(
                o.x + o.w - 15,
                o.y + 28,
                5, 8
            );
        }

        else if (o.type === "sofa") {
            ctx.fillStyle = "#633746";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#aa806d";
            ctx.lineWidth = 3;
            ctx.strokeRect(o.x, o.y, o.w, o.h);

            ctx.fillStyle = "#80505a";
            ctx.fillRect(
                o.x + 8, o.y + 8,
                o.w - 16, 20
            );
        }

        else if (o.type === "table") {
            ctx.fillStyle = "#79543a";
            ctx.fillRect(o.x, o.y, o.w, o.h);

            ctx.strokeStyle = "#d0a66c";
            ctx.strokeRect(o.x, o.y, o.w, o.h);
        }

        else {
            ctx.fillStyle = "#756253";

            ctx.beginPath();
            ctx.moveTo(o.x, o.y + o.h);
            ctx.lineTo(o.x + 15, o.y + 5);
            ctx.lineTo(o.x + 45, o.y + 18);
            ctx.lineTo(o.x + o.w, o.y + o.h);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = "#b69a7b";
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.restore();
    });
}

// ==================================================
// ENVIRONMENTAL WARNING
// ==================================================

function drawGeometryWarning() {
    if (
        earthquake.phase !== "warning" &&
        earthquake.phase !== "shaking"
    ) return;

    ctx.save();

    const pulse =
        0.5 + Math.sin(animationTime * 7) * 0.3;

    environment.obstacles.forEach(o => {
        if (!o.moving) return;

        ctx.strokeStyle =
            `rgba(231,177,94,${pulse})`;

        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);

        ctx.strokeRect(
            o.x - 8,
            o.y - 8,
            o.w + 16,
            o.h + 16
        );

        ctx.setLineDash([]);

        if (earthquake.phase === "warning") {
            ctx.fillStyle = "#f0d59d";
            ctx.font = "bold 11px Arial";
            ctx.textAlign = "center";

            ctx.fillText(
                "MOVEMENT WARNING",
                o.x + o.w / 2,
                o.y - 15
            );
        }
    });

    ctx.restore();
}

// ==================================================
// DUST PARTICLES
// ==================================================

function updateDust(dt) {
    environment.dust.forEach(p => {
        const speed =
            earthquake.phase === "shaking" ? 35 : 15;

        p.y += speed * dt;
        p.x += Math.sin(animationTime + p.y * 0.01) * 3 * dt;

        if (p.y > H) {
            p.y = 40;
            p.x = Math.random() * W;
        }
    });
}

function drawDust() {
    environment.dust.forEach(p => {
        ctx.fillStyle =
            `rgba(230,207,173,${p.alpha})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

// ==================================================
// SURVIVOR SYSTEM
// ==================================================

function getNearbySurvivor() {
    let nearest = null;
    let nearestDistance = 85;

    environment.survivors.forEach(s => {
        if (s.rescued) return;

        const distance = Math.hypot(
            player.x + player.w / 2 - s.x,
            player.y + player.h / 2 - s.y
        );

        if (distance < nearestDistance) {
            nearest = s;
            nearestDistance = distance;
        }
    });

    return nearest;
}

function investigate() {
    if (gameState !== "playing") return;

    const survivor = getNearbySurvivor();

    if (!survivor) {
        setMessage("No survivor nearby. Continue searching.");
        return;
    }

    if (!survivor.found) {
        survivor.found = true;

        setMessage(
            "SURVIVOR IDENTIFIED! Press E again to confirm rescue."
        );

        return;
    }

    survivor.rescued = true;
    rescued++;

    const points = currentLevel === 0 ? 100 : 150;

    levelScore += points;
    totalScore += points;

    updateHUD();

    setMessage(
        `RESCUE CONFIRMED! +${points} POINTS`
    );

    if (rescued === environment.survivors.length) {
        finishLevel();
    }
}

function drawSurvivors() {
    environment.survivors.forEach(s => {
        if (s.rescued) return;

        const distance = Math.hypot(
            player.x + 13 - s.x,
            player.y + 19 - s.y
        );

        if (s.found) {
            ctx.fillStyle = "#c9a45c";

            ctx.beginPath();
            ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#fff0cb";
            ctx.fillRect(s.x - 4, s.y - 8, 8, 16);

            ctx.fillStyle = "#541a30";
            ctx.font = "bold 10px Arial";
            ctx.fillText("!", s.x - 2, s.y + 4);
        }

        else if (distance < 100) {
            ctx.strokeStyle = "#d0a45f";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);

            ctx.beginPath();
            ctx.arc(s.x, s.y, 17, 0, Math.PI * 2);
            ctx.stroke();

            ctx.setLineDash([]);
        }
    });
}

function drawSearchPrompt() {
    const survivor = getNearbySurvivor();

    if (!survivor) return;

    ctx.fillStyle = "#28101c";
    ctx.fillRect(295, 535, 410, 38);

    ctx.strokeStyle = "#c9a45c";
    ctx.strokeRect(295, 535, 410, 38);

    ctx.fillStyle = "#f0d59d";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        survivor.found ?
            "PRESS E — CONFIRM SURVIVOR RESCUE" :
            "PRESS E — INVESTIGATE LOCATION",
        500, 559
    );

    ctx.textAlign = "left";
}

// ==================================================
// COUNTDOWN TIMER
// ==================================================

function updateTimer(dt) {
    if (currentLevel !== 1) return;
    if (gameState !== "playing") return;

    if (timer <= 0) return;

    timer = Math.max(0, timer - dt);

    if (timer <= 0 && rescued < environment.survivors.length) {
        timer = 0;
        finishGame(false);
    }

    updateTimerHUD();
}

function updateTimerHUD() {
    const minutes = Math.floor(timer / 60);
    const seconds = Math.floor(timer % 60);

    $("timerValue").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    $("timerValue").classList.toggle(
        "timer-danger",
        timer <= 30
    );
}

function resetTimer() {
    timer = levelData[currentLevel].duration;
    updateTimerHUD();

    $("timerCaption").textContent =
        currentLevel === 0 ?
            "No countdown in Level 1" :
            "Complete all rescues before time expires";
}

// ==================================================
// LEVEL INITIALIZATION
// ==================================================

function initializeLevel(index) {
    currentLevel = index;

    environment = createEnvironment(index);

    player.x = 75;
    player.y = 270;
    player.walkTime = 0;

    rescued = 0;
    levelScore = 0;
    stability = 100;

    rescueLocked = false;

    resetEarthquake();
    resetTimer();

    $("levelName").textContent =
        levelData[index].name;

    $("levelTag").textContent =
        `0${index + 1} / 02`;

    $("operationStatus").textContent =
        `● LEVEL 0${index + 1} ACTIVE`;

    gameState = "playing";

    updateHUD();
    updateHazardHUD();

    setMessage(
        index === 0 ?
            "Locate and rescue all three survivors." :
            "Advanced operation started. Locate all five survivors before time expires."
    );
}

// ==================================================
// LEVEL TRANSITION
// ==================================================

function finishLevel() {
    if (rescueLocked) return;

    rescueLocked = true;
    gameState = "levelComplete";

    // Level 2 receives a remaining-time bonus.
    if (currentLevel === 1) {
        const bonus = Math.floor(timer) * 10;

        levelScore += bonus;
        totalScore += bonus;
    }

    showResult(
        currentLevel === 0 ?
            "LEVEL 01 COMPLETE" :
            "LEVEL 02 COMPLETE",
        currentLevel === 0 ?
            "Excellent work! All three survivors have been rescued. You are ready for the advanced rescue operation." :
            "Outstanding work! All survivors have been located and rescued. Both rescue levels are complete.",
        currentLevel === 0 ?
            "CONTINUE TO LEVEL 02" :
            "MISSION COMPLETED",
        currentLevel === 0
    );
}

function showResult(title, text, buttonText, canContinue) {
    $("resultTitle").textContent = title;
    $("resultMessage").textContent = text;

    $("resultSurvivors").textContent =
        `${rescued} / ${environment.survivors.length}`;

    $("resultScore").textContent = totalScore;

    $("continueButton").textContent = buttonText;
    $("continueButton").style.display =
        canContinue ? "inline-block" : "none";

    $("resultScreen").classList.remove("hidden");

    $("operationStatus").textContent =
        "● OPERATION COMPLETE";
}

function continueToLevel2() {
    if (gameState !== "levelComplete") return;
    if (currentLevel !== 0) return;

    $("resultScreen").classList.add("hidden");

    // Level 2 is initialized only once.
    initializeLevel(1);
}

// ==================================================
// WIN AND LOSE STATES
// ==================================================

function finishGame(won) {
    if (
        gameState !== "playing" ||
        rescueLocked
    ) return;

    rescueLocked = true;

    gameState = won ? "victory" : "defeat";

    shakeAmount = 0;

    $("resultTitle").textContent =
        won ? "MISSION ACCOMPLISHED" : "MISSION TIME EXPIRED";

    $("resultMessage").textContent =
        won ?
        "All survivors have been successfully rescued." :
        "The countdown has ended. Some survivors remain undiscovered or unrescued.";

    $("resultSurvivors").textContent =
        `${rescued} / ${environment.survivors.length}`;

    $("resultScore").textContent = totalScore;

    $("continueButton").style.display = "none";

    $("resultScreen").classList.remove("hidden");

    $("operationStatus").textContent =
        won ? "● MISSION COMPLETE" : "● MISSION ENDED";
}

// ==================================================
// HUD
// ==================================================

function updateHUD() {
    $("rescuedCount").textContent =
        `${rescued} / ${environment.survivors.length}`;

    $("progressBar").style.width =
        `${rescued / environment.survivors.length * 100}%`;

    $("scoreValue").textContent = totalScore;

    $("stabilityBar").style.width =
        `${stability}%`;

    $("stabilityText").textContent =
        stability > 75 ? "STABLE" :
        stability > 45 ? "UNSTABLE" :
        "HIGH INSTABILITY";

    $("stabilityText").style.color =
        stability > 75 ? "#d5bd81" :
        stability > 45 ? "#d59b55" :
        "#e88b7d";
}

function updateHazardHUD() {
    const title = $("hazardTitle");
    const description = $("hazardDescription");
    const indicator = $("warningIndicator");

    indicator.className = "";

    if (earthquake.phase === "warning") {
        title.textContent = "EARTHQUAKE WARNING";
        description.textContent =
            "Environmental movement expected shortly.";

        indicator.textContent = "⚠ WARNING";
        indicator.className = "warning";
    }

    else if (earthquake.phase === "shaking") {
        title.textContent = "STRUCTURAL MOVEMENT";
        description.textContent =
            "Debris and structural sections are shifting.";

        indicator.textContent = "⚠ SHAKING";
        indicator.className = "shaking";
    }

    else if (earthquake.phase === "recovery") {
        title.textContent = "RECOVERY PERIOD";
        description.textContent =
            "The building is temporarily recovering.";

        indicator.textContent = "● RECOVERING";
    }

    else {
        title.textContent = "NORMAL CONDITIONS";
        description.textContent =
            "Continue searching for survivors.";

        indicator.textContent = "● ALL CLEAR";
    }
}

function setMessage(text) {
    $("gameMessage").textContent = text;
}

// ==================================================
// PAUSE AND MENU
// ==================================================

function togglePause() {
    if (gameState !== "playing") return;

    gameState = "paused";

    $("pauseScreen").classList.remove("hidden");
}

function resumeGame() {
    if (gameState !== "paused") return;

    gameState = "playing";

    $("pauseScreen").classList.add("hidden");
}

function mainMenu() {
    gameState = "menu";

    $("startScreen").classList.remove("hidden");
    $("pauseScreen").classList.add("hidden");
    $("resultScreen").classList.add("hidden");

    $("operationStatus").textContent = "● READY";

    totalScore = 0;
    levelScore = 0;

    $("scoreValue").textContent = "0";
}

// ==================================================
// HAZARD UPDATE
// ==================================================

function updateHazards(dt) {
    updateEarthquake(dt);

    if (earthquake.phase === "shaking") {
        stability = Math.max(
            currentLevel === 0 ? 80 : 35,
            stability - dt * (
                currentLevel === 0 ? 0.4 : 1.1
            )
        );
    }

    else if (earthquake.phase === "recovery") {
        stability = Math.min(
            100,
            stability + dt * 1.5
        );
    }

    updateHUD();
}

// ==================================================
// RENDERING
// ==================================================

function render() {
    ctx.clearRect(0, 0, W, H);

    ctx.save();

    if (
        gameState === "playing" &&
        shakeAmount > 0
    ) {
        ctx.translate(
            (Math.random() - 0.5) * shakeAmount,
            (Math.random() - 0.5) * shakeAmount
        );
    }

    drawEnvironment();
    drawDust();
    drawObstacles();
    drawGeometryWarning();
    drawSurvivors();
    drawPlayer();

    if (earthquake.phase === "warning") {
        drawWarningBanner("EARTHQUAKE WARNING");
    }

    if (earthquake.phase === "shaking") {
        drawWarningBanner("STRUCTURAL MOVEMENT");
    }

    if (earthquake.phase === "recovery") {
        drawWarningBanner("STRUCTURAL RECOVERY");
    }

    drawSearchPrompt();

    ctx.restore();

    ctx.strokeStyle = "#c9a45c";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, W - 4, H - 4);
}

function drawWarningBanner(text) {
    const pulse =
        0.7 + Math.sin(animationTime * 6) * 0.3;

    ctx.save();

    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#381321";
    ctx.fillRect(365, 12, 270, 30);

    ctx.strokeStyle = "#d5aa65";
    ctx.strokeRect(365, 12, 270, 30);

    ctx.fillStyle = "#f2d69a";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, 500, 32);

    ctx.restore();
}

// ==================================================
// MAIN UPDATE LOOP
// ==================================================

function update(dt) {
    if (gameState !== "playing") return;

    animationTime += dt;

    updatePlayer(dt);
    updateHazards(dt);
    updateDust(dt);
    updateTimer(dt);
}

// ==================================================
// SINGLE REQUESTANIMATIONFRAME LOOP
// ==================================================

function gameLoop(timestamp) {
    const dt = Math.min(
        (timestamp - lastTime) / 1000 || 0,
        0.033
    );

    lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
}

// ==================================================
// INPUT AND BUTTONS
// ==================================================

window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();

    if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
        .includes(key)
    ) {
        e.preventDefault();
    }

    if (keys[key]) return;
    keys[key] = true;

    if (key === "escape") {
        if (gameState === "playing") togglePause();
        else if (gameState === "paused") resumeGame();
    }

    if (key === "e" && gameState === "playing") {
        investigate();
    }
});

window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

$("startButton").addEventListener("click", () => {
    totalScore = 0;
    initializeLevel(0);

    $("startScreen").classList.add("hidden");
});

$("resumeButton").addEventListener("click", resumeGame);

$("restartButton").addEventListener("click", () => {
    $("pauseScreen").classList.add("hidden");
    initializeLevel(currentLevel);
});

$("pauseMenuButton").addEventListener("click", mainMenu);

$("pauseButton").addEventListener("click", togglePause);

$("continueButton").addEventListener(
    "click",
    continueToLevel2
);

$("resultMenuButton").addEventListener(
    "click",
    mainMenu
);

$("playAgainButton")?.addEventListener(
    "click",
    () => {
        totalScore = 0;
        initializeLevel(0);
    }
);

// ==================================================
// INITIALIZATION
// ==================================================

environment = createEnvironment(0);

resetTimer();
updateHUD();
updateHazardHUD();

requestAnimationFrame(gameLoop);

"use strict";

/* =========================================
   EARTHQUAKE RESPONSE - G0979
   Single animation loop and centralized state
========================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const ui = {
  startScreen: $("startScreen"),
  pauseScreen: $("pauseScreen"),
  resultScreen: $("resultScreen"),
  startButton: $("startButton"),
  pauseButton: $("pauseButton"),
  resumeButton: $("resumeButton"),
  restartButton: $("restartButton"),
  pauseMenuButton: $("pauseMenuButton"),
  continueButton: $("continueButton"),
  resultRestartButton: $("resultRestartButton"),
  resultMenuButton: $("resultMenuButton"),

  levelName: $("levelName"),
  levelTag: $("levelTag"),
  rescuedCount: $("rescuedCount"),
  scoreValue: $("scoreValue"),
  timerCard: $("timerCard"),
  timerValue: $("timerValue"),
  timerCaption: $("timerCaption"),
  stabilityText: $("stabilityText"),
  stabilityBar: $("stabilityBar"),
  hazardTitle: $("hazardTitle"),
  hazardDescription: $("hazardDescription"),
  gameMessage: $("gameMessage"),

  resultEyebrow: $("resultEyebrow"),
  resultTitle: $("resultTitle"),
  resultDescription: $("resultDescription"),
  finalScore: $("finalScore"),
  finalRescued: $("finalRescued")
};

const W = canvas.width;
const H = canvas.height;

const CONFIG = {
  level1: {
    total: 3,
    timeLimit: null,
    discoveryPoints: 50,
    rescuePoints: 100,
    completionPoints: 200,
    levelPoints: 100,
    eventInterval: 23
  },
  level2: {
    total: 5,
    timeLimit: 120,
    discoveryPoints: 75,
    rescuePoints: 150,
    completionPoints: 300,
    levelPoints: 200,
    eventInterval: 11
  }
};

const state = {
  gameState: "menu",
  currentLevel: 0,
  score: 0,
  rescued: 0,
  total: 3,
  remainingTime: null,
  timerRunning: false,
  rescueLocked: false,
  lastTime: 0,
  animationFrameId: null,
  keys: {},
  messageTime: 0
};

const player = {
  x: 75,
  y: 75,
  width: 28,
  height: 38,
  speed: 190,
  facing: "down",
  moving: false
};

let environment = {};
let earthquake = {};
let survivors = [];
let dust = [];
let animationTime = 0;

/* =========================================
   ENVIRONMENT
========================================= */

function createEnvironment(level) {
  const obstacles = level === 0
    ? [
        { x: 270, y: 120, w: 105, h: 85, type: "rubble" },
        { x: 530, y: 100, w: 100, h: 100, type: "furniture" },
        { x: 720, y: 350, w: 115, h: 75, type: "rubble" },
        { x: 340, y: 390, w: 100, h: 65, type: "furniture" }
      ]
    : [
        { x: 270, y: 120, w: 105, h: 85, type: "rubble" },
        { x: 530, y: 100, w: 100, h: 100, type: "furniture" },
        { x: 720, y: 350, w: 115, h: 75, type: "rubble" },
        { x: 340, y: 390, w: 100, h: 65, type: "furniture" },
        {
          id: "moving1",
          x: 430,
          y: 250,
          w: 65,
          h: 40,
          type: "moving",
          solid: true,
          originalX: 430,
          targets: [390, 430],
          targetIndex: 0
        },
        {
          id: "moving2",
          x: 680,
          y: 275,
          w: 65,
          h: 40,
          type: "moving",
          solid: true,
          originalX: 680,
          targets: [680, 725],
          targetIndex: 0
        }
      ];

  return {
    obstacles: obstacles.map(o => ({
      ...o,
      solid: true,
      moving: o.type === "moving"
    })),
    cracks: [],
    crackGrowth: 0,
    dust: [],
    shake: 0
  };
}

function createSurvivors(level) {
  const positions = level === 0
    ? [
        [145, 145],
        [650, 235],
        [830, 480]
      ]
    : [
        [145, 145],
        [490, 145],
        [850, 260],
        [170, 480],
        [825, 480]
      ];

  return positions.map((p, i) => ({
    id: i,
    x: p[0],
    y: p[1],
    discovered: false,
    rescued: false,
    discoveryAwarded: false,
    rescueAwarded: false,
    pulse: Math.random() * Math.PI * 2
  }));
}

/* =========================================
   SCORE TRACKING
========================================= */

function awardPoints(amount) {
  if (state.gameState !== "playing") return;

  state.score += amount;
  updateHUD();
}

function awardDiscovery(survivor) {
  if (survivor.discoveryAwarded) return;

  survivor.discoveryAwarded = true;
  awardPoints(CONFIG[state.currentLevel === 0 ? "level1" : "level2"].discoveryPoints);

  setMessage("Survivor located! Discovery points awarded.");
}

function awardRescue(survivor) {
  if (survivor.rescueAwarded) return;

  survivor.rescueAwarded = true;
  awardPoints(CONFIG[state.currentLevel === 0 ? "level1" : "level2"].rescuePoints);

  state.rescued++;
  updateHUD();

  setMessage("Survivor successfully rescued!");
}

/* =========================================
   LEVEL INITIALIZATION
========================================= */

function initializeLevel(level) {
  state.currentLevel = level;
  state.gameState = "playing";
  state.rescueLocked = false;
  state.rescued = 0;
  state.total = CONFIG[level === 0 ? "level1" : "level2"].total;

  player.x = 75;
  player.y = 75;
  player.facing = "down";
  player.moving = false;

  state.keys = {};
  animationTime = 0;

  environment = createEnvironment(level);
  survivors = createSurvivors(level);

  resetEarthquake();

  if (level === 0) {
    state.remainingTime = null;
    state.timerRunning = false;
  } else {
    state.remainingTime = CONFIG.level2.timeLimit;
    state.timerRunning = true;
  }

  ui.startScreen.classList.add("hidden");
  ui.pauseScreen.classList.add("hidden");
  ui.resultScreen.classList.add("hidden");

  updateHUD();
  updateHazardHUD();

  ui.gameMessage.textContent =
    "Locate suspicious areas and press E to investigate.";
}

/* =========================================
   EARTHQUAKE SYSTEM
========================================= */

function resetEarthquake() {
  earthquake = {
    phase: "idle",
    elapsed: 0,
    duration: 0,
    nextEvent: state.currentLevel === 0 ? 12 : 7,
    eventInterval: CONFIG[
      state.currentLevel === 0 ? "level1" : "level2"
    ].eventInterval
  };

  environment.shake = 0;
}

function startEarthquake() {
  earthquake.phase = "warning";
  earthquake.elapsed = 0;
  earthquake.duration = 2.5;

  setMessage("WARNING: Structural movement detected!");
}

function finishEarthquake() {
  earthquake.phase = "idle";
  earthquake.elapsed = 0;
  earthquake.nextEvent = earthquake.eventInterval;

  environment.shake = 0;
}

function updateEarthquake(dt) {
  if (state.gameState !== "playing") return;

  earthquake.elapsed += dt;

  if (earthquake.phase === "idle") {
    if (earthquake.elapsed >= earthquake.nextEvent) {
      startEarthquake();
    }
  } else if (earthquake.phase === "warning") {
    if (earthquake.elapsed >= 2.5) {
      earthquake.phase = "shaking";
      earthquake.elapsed = 0;
      earthquake.duration = 3.5;
    }
  } else if (earthquake.phase === "shaking") {
    environment.shake = Math.sin(animationTime * 30) * 3;
    environment.crackGrowth = Math.min(
      1,
      environment.crackGrowth + dt * 0.035
    );

    if (earthquake.elapsed >= earthquake.duration) {
      earthquake.phase = "recovery";
      earthquake.elapsed = 0;
      environment.shake = 0;
    }
  } else if (earthquake.phase === "recovery") {
    if (earthquake.elapsed >= 2) {
      finishEarthquake();
    }
  }
}

/* =========================================
   COLLISION
========================================= */

function rectanglesOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function playerRectangle(x, y) {
  return {
    x: x - player.width / 2,
    y: y - player.height / 2,
    w: player.width,
    h: player.height
  };
}

function isPlayerColliding(x, y) {
  const p = playerRectangle(x, y);

  if (
    p.x < 12 ||
    p.y < 12 ||
    p.x + p.w > W - 12 ||
    p.y + p.h > H - 12
  ) {
    return true;
  }

  return environment.obstacles.some(o =>
    rectanglesOverlap(p, {
      x: o.x,
      y: o.y,
      w: o.w,
      h: o.h
    })
  );
}

function movePlayerAxis(dx, dy) {
  const nextX = player.x + dx;
  const nextY = player.y + dy;

  if (!isPlayerColliding(nextX, player.y)) {
    player.x = nextX;
  }

  if (!isPlayerColliding(player.x, nextY)) {
    player.y = nextY;
  }
}

/* =========================================
   MOVING GEOMETRY
========================================= */

function objectBlocksPlayer(o, x) {
  return isPlayerColliding(
    x + o.w / 2,
    o.y + o.h / 2
  );
}

function objectBlocksSurvivor(o, x) {
  return survivors.some(s => {
    if (s.rescued) return false;

    const safeZone = {
      x: s.x - 28,
      y: s.y - 28,
      w: 56,
      h: 56
    };

    return rectanglesOverlap(safeZone, {
      x,
      y: o.y,
      w: o.w,
      h: o.h
    });
  });
}

function updateMovingGeometry(dt) {
  if (state.currentLevel !== 1) return;

  if (earthquake.phase !== "shaking") return;

  environment.obstacles.forEach(o => {
    if (!o.moving) return;

    const target = o.targets[o.targetIndex];
    const direction = Math.sign(target - o.x);
    const nextX = o.x + direction * 18 * dt;

    if (
      objectBlocksPlayer(o, nextX) ||
      objectBlocksSurvivor(o, nextX)
    ) {
      o.targetIndex = (o.targetIndex + 1) % o.targets.length;
      return;
    }

    o.x = nextX;

    if (Math.abs(o.x - target) < 2) {
      o.targetIndex = (o.targetIndex + 1) % o.targets.length;
    }
  });
}

/* =========================================
   PLAYER MOVEMENT
========================================= */

function updatePlayer(dt) {
  if (state.gameState !== "playing") return;

  let dx = 0;
  let dy = 0;

  if (state.keys.ArrowUp || state.keys.w) dy--;
  if (state.keys.ArrowDown || state.keys.s) dy++;
  if (state.keys.ArrowLeft || state.keys.a) dx--;
  if (state.keys.ArrowRight || state.keys.d) dx++;

  const length = Math.hypot(dx, dy);

  player.moving = length > 0;

  if (length > 0) {
    dx /= length;
    dy /= length;

    if (Math.abs(dx) > Math.abs(dy)) {
      player.facing = dx > 0 ? "right" : "left";
    } else {
      player.facing = dy > 0 ? "down" : "up";
    }

    movePlayerAxis(
      dx * player.speed * dt,
      dy * player.speed * dt
    );
  }
}

/* =========================================
   SURVIVOR INTERACTION
========================================= */

function getNearbySurvivor() {
  let closest = null;
  let closestDistance = 65;

  survivors.forEach(s => {
    if (s.rescued) return;

    const distance = Math.hypot(
      player.x - s.x,
      player.y - s.y
    );

    if (distance < closestDistance) {
      closestDistance = distance;
      closest = s;
    }
  });

  return closest;
}

function investigate() {
  if (state.gameState !== "playing" || state.rescueLocked) return;

  const survivor = getNearbySurvivor();

  if (!survivor) {
    setMessage("No survivor nearby. Search another area.");
    return;
  }

  if (!survivor.discovered) {
    survivor.discovered = true;
    awardDiscovery(survivor);
    return;
  }

  survivor.rescued = true;
  awardRescue(survivor);

  if (state.rescued >= state.total) {
    completeLevel();
  }
}

/* =========================================
   VICTORY AND LOSE CONDITIONS
========================================= */

function stopGameplay() {
  state.gameState = "result";
  state.timerRunning = false;
  state.rescueLocked = true;
  state.keys = {};
  player.moving = false;
  player.speed = 190;

  environment.shake = 0;
  earthquake.phase = "stopped";
}

function completeLevel() {
  if (state.gameState !== "playing" || state.rescueLocked) return;

  const config = CONFIG[state.currentLevel === 0 ? "level1" : "level2"];

  state.score += config.completionPoints;
  state.score += config.levelPoints;

  stopGameplay();

  showResult(
    "victory",
    "LEVEL COMPLETE",
    "All required survivors have been successfully located and rescued."
  );
}

function loseLevel() {
  if (state.gameState !== "playing" || state.rescueLocked) return;

  if (state.currentLevel === 0) return;

  stopGameplay();

  showResult(
    "defeat",
    "GAME OVER",
    "The countdown expired before all survivors could be rescued."
  );
}

function showResult(type, title, description) {
  ui.resultScreen.classList.remove("hidden");

  ui.resultEyebrow.textContent =
    type === "victory" ? "MISSION SUCCESSFUL" : "MISSION FAILED";

  ui.resultTitle.textContent = title;
  ui.resultDescription.textContent = description;
  ui.finalScore.textContent = state.score;
  ui.finalRescued.textContent = `${state.rescued} / ${state.total}`;

  ui.continueButton.classList.toggle(
    "hidden",
    !(type === "victory" && state.currentLevel === 0)
  );

  ui.resultRestartButton.textContent =
    type === "victory" ? "PLAY LEVEL AGAIN" : "RESTART LEVEL";
}

function continueToLevel2() {
  if (state.gameState !== "result" || state.currentLevel !== 0) return;

  state.score += 0;
  initializeLevel(1);
}

/* =========================================
   TIMER
========================================= */

function updateTimer(dt) {
  if (
    state.gameState !== "playing" ||
    state.currentLevel === 0 ||
    !state.timerRunning
  ) {
    return;
  }

  state.remainingTime = Math.max(0, state.remainingTime - dt);

  updateTimerHUD();

  if (state.remainingTime <= 0 && state.rescued < state.total) {
    loseLevel();
  }
}

function updateTimerHUD() {
  if (state.currentLevel === 0) {
    ui.timerCard.classList.add("hidden");
    return;
  }

  ui.timerCard.classList.remove("hidden");

  const seconds = Math.ceil(state.remainingTime || 0);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  ui.timerValue.textContent =
    `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;

  ui.timerValue.style.color =
    seconds <= 20 ? "#e58b77" : "#e5cb91";
}

/* =========================================
   HUD
========================================= */

function updateHUD() {
  ui.levelName.textContent = `LEVEL ${state.currentLevel + 1}`;

  ui.levelTag.textContent =
    state.currentLevel === 0
      ? "INTRODUCTORY RESCUE"
      : "ADVANCED RESCUE";

  ui.rescuedCount.textContent =
    `${state.rescued} / ${state.total}`;

  ui.scoreValue.textContent = state.score;

  updateTimerHUD();
}

function updateHazardHUD() {
  const status = earthquake.phase;

  const descriptions = {
    idle: ["STABLE", "The environment is currently stable."],
    warning: ["WARNING", "Structural movement detected. Prepare for shaking."],
    shaking: ["UNSTABLE", "Earthquake activity. Watch the shifting structures."],
    recovery: ["RECOVERING", "The environment is settling."],
    stopped: ["STOPPED", "The mission is no longer active."]
  };

  const result = descriptions[status] || descriptions.idle;

  ui.stabilityText.textContent = result[0];
  ui.hazardTitle.textContent = result[0];
  ui.hazardDescription.textContent = result[1];

  const stability = {
    idle: 100,
    warning: 65,
    shaking: 25,
    recovery: 75,
    stopped: 100
  };

  ui.stabilityBar.style.width = `${stability[status] || 100}%`;

  const colors = {
    idle: "#80a77b",
    warning: "#d7ad55",
    shaking: "#c65d55",
    recovery: "#9bb18b",
    stopped: "#80a77b"
  };

  ui.stabilityBar.style.background =
    colors[status] || "#80a77b";
}

function setMessage(message) {
  ui.gameMessage.textContent = message;
  state.messageTime = 3;
}

/* =========================================
   PAUSE AND RESUME
========================================= */

function pauseGame() {
  if (state.gameState !== "playing") return;

  state.gameState = "paused";
  state.timerRunning = false;
  state.keys = {};
  player.moving = false;

  ui.pauseScreen.classList.remove("hidden");
  ui.pauseButton.textContent = "▶ RESUME";
}

function resumeGame() {
  if (state.gameState !== "paused") return;

  state.gameState = "playing";

  if (state.currentLevel === 1) {
    state.timerRunning = true;
  }

  ui.pauseScreen.classList.add("hidden");
  ui.pauseButton.textContent = "Ⅱ PAUSE";

  // Prevent a large time jump after resuming.
  state.lastTime = performance.now();
}

function togglePause() {
  if (state.gameState === "playing") {
    pauseGame();
  } else if (state.gameState === "paused") {
    resumeGame();
  }
}

function restartCurrentLevel() {
  const level = state.currentLevel;

  initializeLevel(level);
}

function mainMenu() {
  state.gameState = "menu";
  state.timerRunning = false;
  state.keys = {};
  state.rescueLocked = false;
  state.score = 0;
  state.rescued = 0;
  state.currentLevel = 0;

  ui.pauseScreen.classList.add("hidden");
  ui.resultScreen.classList.add("hidden");
  ui.startScreen.classList.remove("hidden");

  ui.pauseButton.textContent = "Ⅱ PAUSE";
}

/* =========================================
   DRAWING
========================================= */

function drawEnvironment() {
  ctx.fillStyle = "#76685b";
  ctx.fillRect(0, 0, W, H);

  // Floor tiles
  ctx.strokeStyle = "#887b6e";
  ctx.lineWidth = 2;

  for (let x = 0; x < W; x += 70) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  for (let y = 0; y < H; y += 70) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Damaged walls
  ctx.fillStyle = "#473c36";
  ctx.fillRect(0, 0, W, 18);
  ctx.fillRect(0, H - 18, W, 18);
  ctx.fillRect(0, 0, 18, H);
  ctx.fillRect(W - 18, 0, 18, H);

  drawCracks();
  drawObstacles();
}

function drawCracks() {
  const count = Math.floor(environment.crackGrowth * 8);

  ctx.strokeStyle = "#342b27";
  ctx.lineWidth = 3;

  for (let i = 0; i < count; i++) {
    const x = 80 + i * 105;
    const y = 35 + (i * 71) % 510;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 15, y + 20);
    ctx.lineTo(x + 7, y + 35);
    ctx.lineTo(x + 25, y + 50);
    ctx.stroke();
  }
}

function drawObstacles() {
  environment.obstacles.forEach(o => {
    ctx.fillStyle = o.type === "furniture" ? "#684b38" : "#514940";
    ctx.fillRect(o.x, o.y, o.w, o.h);

    ctx.strokeStyle = o.moving ? "#d5a951" : "#b5a18b";
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x, o.y, o.w, o.h);

    ctx.strokeStyle = "#302821";
    ctx.beginPath();
    ctx.moveTo(o.x + 10, o.y + 10);
    ctx.lineTo(o.x + o.w - 12, o.y + o.h - 10);
    ctx.stroke();

    if (o.moving && earthquake.phase === "warning") {
      ctx.strokeStyle = "#e5cb91";
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(o.x - 5, o.y - 5, o.w + 10, o.h + 10);
      ctx.setLineDash([]);
    }
  });
}

function drawSurvivors() {
  survivors.forEach(s => {
    if (s.rescued) return;

    s.pulse += 0.04;

    const pulse = Math.sin(s.pulse) * 3;

    ctx.fillStyle = s.discovered ? "#e5cb91" : "#b88b64";

    ctx.beginPath();
    ctx.arc(s.x, s.y, 12 + pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#35201c";
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
    ctx.fill();

    if (s.discovered) {
      ctx.strokeStyle = "#f4d28b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 22 + pulse, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#f2d6ad";
      ctx.font = "11px Arial";
      ctx.fillText("?", s.x - 3, s.y - 20);
    }
  });
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);

  // Body
  ctx.fillStyle = "#315b54";
  ctx.fillRect(-12, -10, 24, 27);

  // Head
  ctx.fillStyle = "#d6a67c";
  ctx.beginPath();
  ctx.arc(0, -17, 10, 0, Math.PI * 2);
  ctx.fill();

  // Helmet
  ctx.fillStyle = "#d9a94f";
  ctx.fillRect(-11, -27, 22, 7);

  // Direction indicator
  ctx.fillStyle = "#f5e2a8";

  if (player.facing === "up") ctx.fillRect(-3, -31, 6, 4);
  if (player.facing === "down") ctx.fillRect(-3, 18, 6, 4);
  if (player.facing === "left") ctx.fillRect(-16, -4, 4, 6);
  if (player.facing === "right") ctx.fillRect(12, -4, 4, 6);

  ctx.restore();
}

function drawSearchPrompt() {
  const survivor = getNearbySurvivor();

  if (!survivor) return;

  ctx.fillStyle = "#24101a";
  ctx.fillRect(player.x - 100, player.y - 65, 200, 28);

  ctx.strokeStyle = "#d5b36c";
  ctx.strokeRect(player.x - 100, player.y - 65, 200, 28);

  ctx.fillStyle = "#f4e4bd";
  ctx.font = "13px Arial";
  ctx.textAlign = "center";

  ctx.fillText(
    survivor.discovered
      ? "PRESS E TO RESCUE"
      : "PRESS E TO INVESTIGATE",
    player.x,
    player.y - 46
  );

  ctx.textAlign = "left";
}

function drawWarningBanner() {
  if (earthquake.phase !== "warning") return;

  ctx.fillStyle = "#5b281d";
  ctx.fillRect(W / 2 - 180, 25, 360, 42);

  ctx.strokeStyle = "#e7b75f";
  ctx.strokeRect(W / 2 - 180, 25, 360, 42);

  ctx.fillStyle = "#ffe5a6";
  ctx.font = "bold 17px Arial";
  ctx.textAlign = "center";
  ctx.fillText("⚠ STRUCTURAL WARNING", W / 2, 52);
  ctx.textAlign = "left";
}

/* =========================================
   MAIN UPDATE AND RENDER
========================================= */

function update(dt) {
  if (state.gameState !== "playing") return;

  animationTime += dt;

  updatePlayer(dt);
  updateEarthquake(dt);
  updateMovingGeometry(dt);
  updateTimer(dt);

  if (state.messageTime > 0) {
    state.messageTime -= dt;
  }

  updateHazardHUD();
}

function render() {
  ctx.save();

  if (
    state.gameState === "playing" &&
    earthquake.phase === "shaking"
  ) {
    ctx.translate(
      Math.sin(animationTime * 30) * 2,
      Math.cos(animationTime * 25) * 2
    );
  }

  drawEnvironment();
  drawSurvivors();
  drawPlayer();
  drawSearchPrompt();
  drawWarningBanner();

  ctx.restore();
}

function gameLoop(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;

  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
  state.lastTime = timestamp;

  update(dt);
  render();

  // Exactly one animation loop.
  state.animationFrameId = requestAnimationFrame(gameLoop);
}

/* =========================================
   EVENT LISTENERS
========================================= */

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (
    ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
      .includes(key)
  ) {
    event.preventDefault();
  }

  if (key === "escape") {
    togglePause();
    return;
  }

  if (state.gameState !== "playing") return;

  if (key === "e" && !event.repeat) {
    investigate();
    return;
  }

  state.keys[key] = true;
});

window.addEventListener("keyup", event => {
  state.keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  state.keys = {};
});

ui.startButton.addEventListener("click", () => {
  state.score = 0;
  initializeLevel(0);
});

ui.pauseButton.addEventListener("click", togglePause);
ui.resumeButton.addEventListener("click", resumeGame);
ui.restartButton.addEventListener("click", restartCurrentLevel);
ui.pauseMenuButton.addEventListener("click", mainMenu);

ui.continueButton.addEventListener("click", continueToLevel2);
ui.resultRestartButton.addEventListener("click", restartCurrentLevel);
ui.resultMenuButton.addEventListener("click", mainMenu);

/* =========================================
   INITIAL STARTUP
========================================= */

function initializeGame() {
  state.gameState = "menu";
  state.score = 0;
  state.rescued = 0;

  ui.timerCard.classList.add("hidden");
  ui.startScreen.classList.remove("hidden");

  // One persistent requestAnimationFrame loop.
  if (state.animationFrameId === null) {
    state.animationFrameId = requestAnimationFrame(gameLoop);
  }

  render();
}

initializeGame();
