
"use strict";

/* =========================================================
   EARTHQUAKE RESPONSE (G0979)
   PHASE 1 + PHASE 2 + PHASE 3
   Foundation, environment and player movement
   ========================================================= */

/* ===================== 1. CANVAS SETUP ===================== */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 900;
const HEIGHT = 550;

canvas.width = WIDTH;
canvas.height = HEIGHT;

const ui = {
    level: document.getElementById("levelDisplay"),
    survivors: document.getElementById("survivorDisplay"),
    score: document.getElementById("scoreDisplay"),
    hazard: document.getElementById("hazardDisplay"),
    overlay: document.getElementById("overlay"),
    overlayTitle: document.getElementById("overlayTitle"),
    overlayMessage: document.getElementById("overlayMessage"),
    startButton: document.getElementById("startButton"),
    pauseButton: document.getElementById("pauseButton"),
    restartButton: document.getElementById("restartButton")
};

/* ===================== 2. GAME STATE ===================== */

const game = {
    state: "menu",
    level: 1,
    score: 0,
    rescued: 0,
    totalSurvivors: 0,
    hazard: 0,
    elapsed: 0,
    lastTime: 0,
    animationId: null,
    earthquakeTimer: 0,
    earthquakeDuration: 0,
    shaking: false,
    message: "",
    messageTimer: 0
};

/* ===================== 3. PLAYER CHARACTER ===================== */

const player = {
    x: 65,
    y: 250,
    width: 24,
    height: 34,
    speed: 205,
    direction: "down",
    moving: false,
    walkFrame: 0,
    animationTimer: 0
};

function resetPlayer() {
    player.x = 65;
    player.y = 250;
    player.direction = "down";
    player.moving = false;
    player.walkFrame = 0;
    player.animationTimer = 0;
}

/* ===================== 4. KEYBOARD INPUT ===================== */

const keys = {};

window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if ([
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        " "
    ].includes(key)) {
        event.preventDefault();
    }

    keys[key] = true;

    if (event.repeat) return;

    if (key === "e" && game.state === "playing") {
        searchSurvivor();
    }

    if (key === "p") {
        togglePause();
    }
});

window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });
});

/* ===================== 5. LEVEL DATA ===================== */

const levelLayouts = {
    1: {
        survivors: [
            { x: 210, y: 105 },
            { x: 680, y: 145 },
            { x: 440, y: 420 }
        ],

        obstacles: [
            { x: 260, y: 180, w: 95, h: 55, type: "table" },
            { x: 580, y: 300, w: 75, h: 70, type: "cabinet" },
            { x: 390, y: 330, w: 65, h: 45, type: "chair" }
        ],

        debris: [
            { x: 105, y: 280, w: 24, h: 17 },
            { x: 170, y: 350, w: 22, h: 18 },
            { x: 370, y: 100, w: 20, h: 17 },
            { x: 540, y: 245, w: 25, h: 18 },
            { x: 790, y: 250, w: 20, h: 16 },
            { x: 700, y: 455, w: 24, h: 18 }
        ],

        walls: [
            { x: 0, y: 0, w: 900, h: 18 },
            { x: 0, y: 532, w: 900, h: 18 },
            { x: 0, y: 0, w: 18, h: 550 },
            { x: 882, y: 0, w: 18, h: 550 }
        ],

        hazardInterval: 16
    },

    2: {
        survivors: [
            { x: 190, y: 105 },
            { x: 720, y: 115 },
            { x: 440, y: 425 },
            { x: 760, y: 390 }
        ],

        obstacles: [
            { x: 230, y: 170, w: 110, h: 60, type: "table" },
            { x: 490, y: 120, w: 85, h: 75, type: "cabinet" },
            { x: 620, y: 290, w: 100, h: 60, type: "rubble" },
            { x: 300, y: 370, w: 90, h: 55, type: "rubble" },
            { x: 490, y: 390, w: 65, h: 45, type: "chair" }
        ],

        debris: [
            { x: 105, y: 280, w: 24, h: 17 },
            { x: 170, y: 350, w: 22, h: 18 },
            { x: 370, y: 100, w: 20, h: 17 },
            { x: 540, y: 245, w: 25, h: 18 },
            { x: 790, y: 250, w: 20, h: 16 },
            { x: 700, y: 455, w: 24, h: 18 },
            { x: 120, y: 440, w: 25, h: 18 },
            { x: 820, y: 180, w: 20, h: 18 }
        ],

        walls: [
            { x: 0, y: 0, w: 900, h: 18 },
            { x: 0, y: 532, w: 900, h: 18 },
            { x: 0, y: 0, w: 18, h: 550 },
            { x: 882, y: 0, w: 18, h: 550 }
        ],

        hazardInterval: 8
    }
};

let environment = {
    walls: [],
    obstacles: [],
    debris: [],
    cracks: [],
    survivors: []
};

/* ===================== 6. ENVIRONMENT SETUP ===================== */

function loadEnvironment(level) {
    const layout = levelLayouts[level];

    environment.walls = layout.walls.map(item => ({ ...item }));
    environment.obstacles = layout.obstacles.map(item => ({ ...item }));
    environment.debris = layout.debris.map(item => ({ ...item }));
    environment.cracks = [];

    environment.survivors = layout.survivors.map((item, index) => ({
        ...item,
        discovered: false,
        rescued: false,
        id: index + 1
    }));

    game.totalSurvivors = environment.survivors.length;
    game.rescued = 0;
    game.hazard = 0;
    game.earthquakeTimer = 0;
    game.earthquakeDuration = 0;
    game.shaking = false;

    if (level === 1) {
        environment.cracks = [
            { x: 110, y: 70, size: 65 },
            { x: 720, y: 210, size: 55 },
            { x: 470, y: 470, size: 70 }
        ];
    } else {
        environment.cracks = [
            { x: 100, y: 80, size: 95 },
            { x: 390, y: 80, size: 70 },
            { x: 720, y: 210, size: 100 },
            { x: 450, y: 460, size: 110 },
            { x: 150, y: 410, size: 80 }
        ];
    }
}

/* ===================== 7. COLLISION SYSTEM ===================== */

function rectanglesOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.width > b.x &&
        a.y < b.y + b.h &&
        a.y + a.height > b.y
    );
}

function checkCollision(x, y) {
    // Slightly smaller hitbox makes movement feel natural.
    const hitbox = {
        x: x + 3,
        y: y + 5,
        width: player.width - 6,
        height: player.height - 7
    };

    // Building walls
    for (const wall of environment.walls) {
        if (rectanglesOverlap(hitbox, wall)) {
            return true;
        }
    }

    // Furniture and large solid objects
    for (const obstacle of environment.obstacles) {
        if (rectanglesOverlap(hitbox, obstacle)) {
            return true;
        }
    }

    // Smaller debris pieces
    for (const debris of environment.debris) {
        if (rectanglesOverlap(hitbox, debris)) {
            return true;
        }
    }

    // Extra canvas boundary protection
    if (
        x < 18 ||
        y < 18 ||
        x + player.width > WIDTH - 18 ||
        y + player.height > HEIGHT - 18
    ) {
        return true;
    }

    return false;
}

/* ===================== 8. PLAYER MOVEMENT ===================== */

function updatePlayer(deltaTime) {
    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy -= 1;
    if (keys["s"] || keys["arrowdown"]) dy += 1;
    if (keys["a"] || keys["arrowleft"]) dx -= 1;
    if (keys["d"] || keys["arrowright"]) dx += 1;

    player.moving = dx !== 0 || dy !== 0;

    if (!player.moving) {
        player.walkFrame = 0;
        player.animationTimer = 0;
        return;
    }

    // Normalize diagonal movement.
    const length = Math.sqrt(dx * dx + dy * dy);
    dx /= length;
    dy /= length;

    // Update facing direction.
    if (Math.abs(dx) > Math.abs(dy)) {
        player.direction = dx > 0 ? "right" : "left";
    } else {
        player.direction = dy > 0 ? "down" : "up";
    }

    const distance = player.speed * deltaTime;

    const nextX = player.x + dx * distance;
    const nextY = player.y + dy * distance;

    // Horizontal collision check.
    if (!checkCollision(nextX, player.y)) {
        player.x = nextX;
    }

    // Vertical collision check.
    if (!checkCollision(player.x, nextY)) {
        player.y = nextY;
    }

    // Walking animation.
    player.animationTimer += deltaTime;

    if (player.animationTimer >= 0.13) {
        player.walkFrame = (player.walkFrame + 1) % 4;
        player.animationTimer = 0;
    }
}

/* ===================== 9. PLAYER SPRITE ===================== */

function drawPlayer() {
    const x = player.x;
    const y = player.y;
    const centerX = x + player.width / 2;

    const step = player.moving
        ? (player.walkFrame % 2 === 0 ? -2 : 2)
        : 0;

    ctx.save();

    // Shadow
    ctx.fillStyle = "rgba(20,15,12,0.35)";
    ctx.beginPath();
    ctx.ellipse(centerX, y + 32, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = "#35312D";
    ctx.fillRect(x + 5, y + 23 + step, 6, 9);
    ctx.fillRect(x + 14, y + 23 - step, 6, 9);

    // Boots
    ctx.fillStyle = "#211E1B";
    ctx.fillRect(x + 4, y + 29 + step, 8, 4);
    ctx.fillRect(x + 13, y + 29 - step, 8, 4);

    // Emergency responder jacket
    ctx.fillStyle = "#A94F32";
    ctx.fillRect(x + 3, y + 11, 18, 14);

    ctx.strokeStyle = "#E0B17C";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 3, y + 11, 18, 14);

    // Reflective safety stripe
    ctx.fillStyle = "#F2D58A";
    ctx.fillRect(x + 4, y + 17, 16, 2);

    // Jacket center line
    ctx.strokeStyle = "#6E3529";
    ctx.beginPath();
    ctx.moveTo(centerX, y + 12);
    ctx.lineTo(centerX, y + 24);
    ctx.stroke();

    // Arms
    ctx.fillStyle = "#B8754D";

    if (player.direction === "left") {
        ctx.fillRect(x, y + 13, 4, 11);
        ctx.fillRect(x + 18, y + 14, 4, 9);
    } else if (player.direction === "right") {
        ctx.fillRect(x, y + 14, 4, 9);
        ctx.fillRect(x + 20, y + 13, 4, 11);
    } else {
        ctx.fillRect(x, y + 14 + step, 4, 10);
        ctx.fillRect(x + 20, y + 14 - step, 4, 10);
    }

    // Neck
    ctx.fillStyle = "#D49B72";
    ctx.fillRect(x + 9, y + 8, 7, 5);

    // Head
    ctx.fillStyle = "#D7A47D";
    ctx.beginPath();
    ctx.arc(centerX, y + 8, 7, 0, Math.PI * 2);
    ctx.fill();

    // Safety helmet
    ctx.fillStyle = "#D9A94E";
    ctx.beginPath();
    ctx.arc(centerX, y + 6, 8, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillRect(x + 4, y + 5, 16, 3);

    // Helmet highlight
    ctx.fillStyle = "#F3D38B";
    ctx.fillRect(x + 9, y + 1, 6, 2);

    // Face details
    ctx.fillStyle = "#4B3328";

    if (player.direction === "down") {
        ctx.fillRect(x + 9, y + 8, 2, 2);
        ctx.fillRect(x + 14, y + 8, 2, 2);
    } else if (player.direction === "left") {
        ctx.fillRect(x + 7, y + 8, 2, 2);
    } else if (player.direction === "right") {
        ctx.fillRect(x + 15, y + 8, 2, 2);
    }

    ctx.restore();
}

/* ===================== 10. SURVIVOR SYSTEM ===================== */

function getNearbySurvivor() {
    return environment.survivors.find(survivor => {
        if (survivor.rescued) return false;

        const dx = player.x + player.width / 2 - survivor.x;
        const dy = player.y + player.height / 2 - survivor.y;

        return Math.sqrt(dx * dx + dy * dy) < 55;
    });
}

function searchSurvivor() {
    const survivor = getNearbySurvivor();

    if (!survivor) {
        showMessage("No survivor nearby. Keep searching!");
        return;
    }

    if (!survivor.discovered) {
        survivor.discovered = true;
        showMessage("Survivor located! Press E again to rescue.");
        return;
    }

    survivor.rescued = true;
    game.rescued++;
    game.score += 100;

    showMessage("Survivor rescued! +100 points");
    updateHUD();

    if (game.rescued === game.totalSurvivors) {
        completeLevel();
    }
}

function drawSurvivors() {
    environment.survivors.forEach(survivor => {
        if (survivor.rescued) return;

        if (survivor.discovered) {
            ctx.fillStyle = "#F5D9A5";
            ctx.beginPath();
            ctx.arc(survivor.x, survivor.y, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#8B3F32";
            ctx.font = "bold 17px Arial";
            ctx.textAlign = "center";
            ctx.fillText("+", survivor.x, survivor.y + 6);

            ctx.fillStyle = "#FFF2D5";
            ctx.font = "12px Arial";
            ctx.fillText("RESCUE", survivor.x, survivor.y - 23);
        } else {
            ctx.fillStyle = "rgba(112,82,54,0.4)";
            ctx.beginPath();
            ctx.arc(survivor.x, survivor.y, 11, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "rgba(245,217,165,0.5)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(survivor.x, survivor.y, 15, 0, Math.PI * 2);
            ctx.stroke();
        }
    });

    const nearby = getNearbySurvivor();

    if (nearby) {
        ctx.fillStyle = "#FFF2D5";
        ctx.font = "bold 13px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            nearby.discovered ? "Press E to rescue" : "Press E to search",
            player.x + player.width / 2,
            player.y - 12
        );
    }
}

/* ===================== 11. FLOOR DETAILS ===================== */

function drawFloorDetails() {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#62564B");
    gradient.addColorStop(1, "#493E36");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (let x = 20; x < WIDTH; x += 75) {
        for (let y = 20; y < HEIGHT; y += 65) {
            ctx.strokeStyle = "rgba(220,190,150,0.09)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, 75, 65);
        }
    }

    const patches = [
        [130, 180, 35],
        [430, 260, 50],
        [760, 470, 45],
        [550, 90, 30],
        [250, 440, 40]
    ];

    patches.forEach(([x, y, radius]) => {
        ctx.fillStyle = "rgba(190,155,112,0.10)";
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    });
}

/* ===================== 12. DAMAGED WALLS ===================== */

function drawDamagedWalls() {
    environment.walls.forEach((wall, index) => {
        ctx.fillStyle = "#A77B57";
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

        ctx.strokeStyle = "#D2AA7A";
        ctx.lineWidth = 2;
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);

        ctx.fillStyle = "#73513C";

        if (index === 0 || index === 1) {
            ctx.fillRect(wall.x + 120, wall.y + 5, 70, 7);
            ctx.fillRect(wall.x + 430, wall.y + 4, 95, 8);
            ctx.fillRect(wall.x + 690, wall.y + 5, 55, 7);
        } else {
            ctx.fillRect(wall.x + 4, wall.y + 100, 7, 55);
            ctx.fillRect(wall.x + 4, wall.y + 300, 8, 70);
        }
    });

    // Damaged plaster details
    ctx.fillStyle = "#C69A70";

    ctx.beginPath();
    ctx.moveTo(18, 18);
    ctx.lineTo(90, 18);
    ctx.lineTo(65, 42);
    ctx.lineTo(18, 38);
    ctx.closePath();
    ctx.fill();
}

/* ===================== 13. STRUCTURAL CRACKS ===================== */

function drawCracks() {
    environment.cracks.forEach(crack => {
        const x = crack.x;
        const y = crack.y;
        const size = crack.size;

        ctx.strokeStyle = "rgba(35,27,23,0.8)";
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size * 0.2, y + size * 0.3);
        ctx.lineTo(x - size * 0.1, y + size * 0.55);
        ctx.lineTo(x + size * 0.3, y + size * 0.8);
        ctx.stroke();

        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.2, y + size * 0.3);
        ctx.lineTo(x + size * 0.55, y + size * 0.15);
        ctx.moveTo(x - size * 0.1, y + size * 0.55);
        ctx.lineTo(x - size * 0.35, y + size * 0.75);
        ctx.stroke();
    });
}

/* ===================== 14. DOORWAYS ===================== */

function drawDoorways() {
    ctx.fillStyle = "#342B26";
    ctx.fillRect(405, 18, 90, 18);

    ctx.strokeStyle = "#D0A477";
    ctx.lineWidth = 3;
    ctx.strokeRect(405, 18, 90, 18);

    ctx.fillStyle = "#875D40";
    ctx.fillRect(410, 20, 8, 14);
    ctx.fillRect(482, 20, 8, 14);

    ctx.fillStyle = "#6C4935";
    ctx.fillRect(416, 23, 17, 9);
}

/* ===================== 15. FURNITURE ===================== */

function drawFurniture() {
    environment.obstacles.forEach(item => {
        if (item.type === "table") {
            ctx.fillStyle = "rgba(0,0,0,0.25)";
            ctx.fillRect(item.x + 5, item.y + 8, item.w, item.h);

            ctx.fillStyle = "#8C6042";
            ctx.fillRect(item.x, item.y, item.w, item.h);

            ctx.strokeStyle = "#C09163";
            ctx.lineWidth = 3;
            ctx.strokeRect(item.x, item.y, item.w, item.h);

            ctx.strokeStyle = "#49352A";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(item.x + 10, item.y + 10);
            ctx.lineTo(item.x + item.w - 12, item.y + item.h - 10);
            ctx.stroke();

        } else if (item.type === "cabinet") {
            ctx.fillStyle = "#71503A";
            ctx.fillRect(item.x, item.y, item.w, item.h);

            ctx.strokeStyle = "#B98A5D";
            ctx.lineWidth = 3;
            ctx.strokeRect(item.x, item.y, item.w, item.h);

            ctx.strokeStyle = "#4B3327";
            ctx.beginPath();
            ctx.moveTo(item.x + item.w / 2, item.y);
            ctx.lineTo(item.x + item.w / 2, item.y + item.h);
            ctx.stroke();

            ctx.fillStyle = "#D2AC7D";
            ctx.fillRect(item.x + item.w / 2 - 4, item.y + 30, 3, 7);

        } else if (item.type === "chair") {
            ctx.fillStyle = "#956C4B";
            ctx.fillRect(item.x, item.y, item.w, item.h);

            ctx.strokeStyle = "#D1A477";
            ctx.lineWidth = 2;
            ctx.strokeRect(item.x, item.y, item.w, item.h);

        } else if (item.type === "rubble") {
            drawRubble(item);
        }
    });
}

/* ===================== 16. RUBBLE ===================== */

function drawRubble(item) {
    const pieces = [
        [5, 5, 25, 16],
        [35, 10, 20, 25],
        [60, 5, 22, 18],
        [15, 30, 28, 17],
        [48, 38, 24, 13]
    ];

    pieces.forEach((piece, index) => {
        ctx.fillStyle = index % 2 === 0 ? "#A68B70" : "#776354";

        ctx.beginPath();
        ctx.moveTo(item.x + piece[0], item.y + piece[1]);
        ctx.lineTo(item.x + piece[0] + piece[2], item.y + piece[1] + 3);
        ctx.lineTo(item.x + piece[0] + piece[2] - 5, item.y + piece[1] + piece[3]);
        ctx.lineTo(item.x + piece[0] + 3, item.y + piece[1] + piece[3]);
        ctx.closePath();
        ctx.fill();
    });
}

/* ===================== 17. DEBRIS ===================== */

function drawDebris() {
    environment.debris.forEach((item, index) => {
        ctx.fillStyle = index % 2 === 0 ? "#A98A6B" : "#716052";

        ctx.beginPath();
        ctx.moveTo(item.x, item.y);
        ctx.lineTo(item.x + item.w, item.y + 2);
        ctx.lineTo(item.x + item.w - 5, item.y + item.h);
        ctx.lineTo(item.x + 3, item.y + item.h - 2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(40,30,25,0.45)";
        ctx.lineWidth = 1;
        ctx.stroke();
    });
}

/* ===================== 18. ENVIRONMENT RENDERING ===================== */

function drawEnvironment() {
    drawFloorDetails();
    drawDamagedWalls();
    drawDoorways();
    drawCracks();
    drawFurniture();
    drawDebris();
}

/* ===================== 19. EARTHQUAKE HAZARDS ===================== */

function updateHazards(deltaTime) {
    const interval = levelLayouts[game.level].hazardInterval;

    game.earthquakeTimer += deltaTime;

    if (game.earthquakeTimer >= interval) {
        game.earthquakeTimer = 0;
        game.earthquakeDuration = 2.5;
        game.shaking = true;
        game.hazard = Math.min(100, game.hazard + 12);

        showMessage("EARTHQUAKE WARNING! Stay alert!");
    }

    if (game.earthquakeDuration > 0) {
        game.earthquakeDuration -= deltaTime;
    } else {
        game.shaking = false;
    }

    if (game.hazard >= 100) {
        endGame();
    }
}

function drawHazardEffects() {
    if (game.shaking) {
        ctx.fillStyle = "rgba(110,45,35,0.13)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        ctx.strokeStyle = "#9E4436";
        ctx.lineWidth = 5;
        ctx.strokeRect(3, 3, WIDTH - 6, HEIGHT - 6);
    }

    if (game.hazard > 0) {
        ctx.fillStyle = "rgba(80,30,25,0.08)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
}

/* ===================== 20. HUD ===================== */

function updateHUD() {
    ui.level.textContent = `Level ${game.level}`;
    ui.survivors.textContent =
        `Survivors: ${game.rescued}/${game.totalSurvivors}`;
    ui.score.textContent = `Score: ${game.score}`;
    ui.hazard.textContent = `Structural Risk: ${game.hazard}%`;
}

/* ===================== 21. MESSAGE SYSTEM ===================== */

function showMessage(message) {
    game.message = message;
    game.messageTimer = 2.5;
}

function drawMessage() {
    if (game.messageTimer <= 0) return;

    ctx.fillStyle = "rgba(42,32,27,0.88)";
    ctx.fillRect(240, 480, 420, 38);

    ctx.fillStyle = "#FFF0D5";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";
    ctx.fillText(game.message, WIDTH / 2, 504);
}

/* ===================== 22. OVERLAY SYSTEM ===================== */

function showOverlay(title, message, buttonText) {
    ui.overlayTitle.textContent = title;
    ui.overlayMessage.textContent = message;
    ui.startButton.textContent = buttonText;
    ui.overlay.style.display = "flex";
}

function hideOverlay() {
    ui.overlay.style.display = "none";
}

/* ===================== 23. GAME STATES ===================== */

function startLevel(level) {
    game.level = level;
    game.state = "playing";
    game.elapsed = 0;

    resetPlayer();
    loadEnvironment(level);
    updateHUD();
    hideOverlay();
}

function startGame() {
    game.score = 0;
    startLevel(1);
}

function completeLevel() {
    if (game.level === 1) {
        game.state = "levelComplete";

        showOverlay(
            "LEVEL 1 COMPLETE!",
            "All survivors rescued. Prepare for Level 2.",
            "Start Level 2"
        );
    } else {
        game.state = "won";

        showOverlay(
            "MISSION COMPLETED!",
            "You successfully located and rescued every survivor!",
            "Play Again"
        );
    }
}

function endGame() {
    game.state = "lost";

    showOverlay(
        "MISSION FAILED",
        "The building has become too unstable. Restart and try again.",
        "Restart Game"
    );
}

function togglePause() {
    if (game.state === "playing") {
        game.state = "paused";

        Object.keys(keys).forEach(key => {
            keys[key] = false;
        });

        showOverlay(
            "GAME PAUSED",
            "Your rescue progress is saved.",
            "Resume"
        );

    } else if (game.state === "paused") {
        game.state = "playing";
        hideOverlay();
    }
}

function restartGame() {
    game.score = 0;
    startLevel(game.level);
}

/* ===================== 24. BUTTON EVENTS ===================== */

ui.startButton.addEventListener("click", () => {
    if (
        game.state === "menu" ||
        game.state === "won" ||
        game.state === "lost"
    ) {
        startGame();

    } else if (game.state === "levelComplete") {
        startLevel(2);

    } else if (game.state === "paused") {
        togglePause();
    }
});

ui.pauseButton.addEventListener("click", togglePause);
ui.restartButton.addEventListener("click", restartGame);

/* ===================== 25. GAME DRAWING ===================== */

function drawGame() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    ctx.save();

    if (game.shaking) {
        const shakeX = (Math.random() - 0.5) * 5;
        const shakeY = (Math.random() - 0.5) * 5;
        ctx.translate(shakeX, shakeY);
    }

    drawEnvironment();
    drawSurvivors();
    drawPlayer();
    drawHazardEffects();

    ctx.restore();

    drawMessage();
}

/* ===================== 26. GAME UPDATE ===================== */

function updateGame(deltaTime) {
    if (game.state !== "playing") return;

    game.elapsed += deltaTime;

    updatePlayer(deltaTime);
    updateHazards(deltaTime);

    if (game.messageTimer > 0) {
        game.messageTimer -= deltaTime;
    }

    updateHUD();
}

/* ===================== 27. ANIMATION LOOP ===================== */

function gameLoop(timestamp) {
    const deltaTime = Math.min(
        (timestamp - game.lastTime) / 1000 || 0,
        0.05
    );

    game.lastTime = timestamp;

    updateGame(deltaTime);

    if (game.state === "playing" || game.state === "paused") {
        drawGame();
    }

    game.animationId = requestAnimationFrame(gameLoop);
}

/* ===================== 28. INITIALIZATION ===================== */

function initializeGame() {
    game.state = "menu";
    game.level = 1;
    game.score = 0;

    resetPlayer();
    loadEnvironment(1);
    updateHUD();

    showOverlay(
        "EARTHQUAKE RESPONSE",
        "Locate survivors and rescue them before the building becomes too unstable. Use WASD or arrow keys to move and E to search.",
        "Start Rescue"
    );

    if (game.animationId === null) {
        game.lastTime = performance.now();
        game.animationId = requestAnimationFrame(gameLoop);
    }
}

initializeGame();
