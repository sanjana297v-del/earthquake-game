
"use strict";

/* =========================================================
   EARTHQUAKE RESPONSE (G0979)
   PHASE 1 + PHASE 2
   Complete game foundation and visual environment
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

/* ===================== 3. PLAYER ===================== */

const player = {
    x: 65,
    y: 250,
    width: 25,
    height: 34,
    speed: 190,
    color: "#8B3F32",
    moving: false
};

function resetPlayer() {
    player.x = 65;
    player.y = 250;
    player.moving = false;
}

/* ===================== 4. INPUT HANDLING ===================== */

const keys = {};

window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
        .includes(key)
    ) {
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

window.addEventListener("keyup", (event) => {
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
    cracks: [],
    survivors: []
};

/* ===================== 6. ENVIRONMENT INITIALIZATION ===================== */

function loadEnvironment(level) {
    const layout = levelLayouts[level];

    environment.walls = layout.walls.map(wall => ({ ...wall }));
    environment.obstacles = layout.obstacles.map(item => ({ ...item }));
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
    const nextPosition = {
        x,
        y,
        width: player.width,
        height: player.height
    };

    for (const wall of environment.walls) {
        if (rectanglesOverlap(nextPosition, wall)) {
            return true;
        }
    }

    for (const obstacle of environment.obstacles) {
        if (rectanglesOverlap(nextPosition, obstacle)) {
            return true;
        }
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

    if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
    }

    const distance = player.speed * deltaTime;

    const nextX = player.x + dx * distance;
    const nextY = player.y + dy * distance;

    if (!checkCollision(nextX, player.y)) {
        player.x = nextX;
    }

    if (!checkCollision(player.x, nextY)) {
        player.y = nextY;
    }
}

function drawPlayer() {
    const x = player.x;
    const y = player.y;

    // Shadow
    ctx.fillStyle = "rgba(40,25,20,0.25)";
    ctx.beginPath();
    ctx.ellipse(x + 12, y + 32, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = "#8B3F32";
    ctx.fillRect(x + 4, y + 12, 17, 19);

    // Head
    ctx.fillStyle = "#D8A77B";
    ctx.beginPath();
    ctx.arc(x + 12, y + 8, 8, 0, Math.PI * 2);
    ctx.fill();

    // Helmet
    ctx.fillStyle = "#D6A64D";
    ctx.beginPath();
    ctx.arc(x + 12, y + 6, 8, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 4, y + 5, 16, 3);

    // Legs
    ctx.fillStyle = "#3B302B";
    ctx.fillRect(x + 5, y + 29, 6, 5);
    ctx.fillRect(x + 15, y + 29, 6, 5);
}

/* ===================== 9. SURVIVOR SYSTEM ===================== */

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
            // Rescue marker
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
            // Hidden survivor location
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

/* ===================== 10. FLOOR DETAILS ===================== */

function drawFloorDetails() {
    // Floor base
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#62564B");
    gradient.addColorStop(1, "#493E36");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Floor tiles
    for (let x = 20; x < WIDTH; x += 75) {
        for (let y = 20; y < HEIGHT; y += 65) {
            ctx.strokeStyle = "rgba(220,190,150,0.09)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, 75, 65);
        }
    }

    // Dust patches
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

/* ===================== 11. DAMAGED WALLS ===================== */

function drawDamagedWalls() {
    environment.walls.forEach((wall, index) => {
        ctx.fillStyle = "#A77B57";
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

        ctx.strokeStyle = "#D2AA7A";
        ctx.lineWidth = 2;
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);

        // Broken plaster marks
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

    // Decorative broken plaster sections
    ctx.fillStyle = "#C69A70";
    ctx.beginPath();
    ctx.moveTo(18, 18);
    ctx.lineTo(90, 18);
    ctx.lineTo(65, 42);
    ctx.lineTo(18, 38);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(882, 180);
    ctx.lineTo(882, 250);
    ctx.lineTo(860, 225);
    ctx.lineTo(862, 190);
    ctx.closePath();
    ctx.fill();
}

/* ===================== 12. STRUCTURAL CRACKS ===================== */

function drawCracks() {
    environment.cracks.forEach((crack, index) => {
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

        if (index % 2 === 0) {
            ctx.strokeStyle = "rgba(190,145,105,0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 3, y + 2);
            ctx.lineTo(x + size * 0.2 + 3, y + size * 0.3 + 2);
            ctx.stroke();
        }
    });
}

/* ===================== 13. DOORWAYS ===================== */

function drawDoorways() {
    // Main doorway
    ctx.fillStyle = "#342B26";
    ctx.fillRect(405, 18, 90, 18);

    ctx.strokeStyle = "#D0A477";
    ctx.lineWidth = 3;
    ctx.strokeRect(405, 18, 90, 18);

    // Damaged doorway details
    ctx.fillStyle = "#875D40";
    ctx.fillRect(410, 20, 8, 14);
    ctx.fillRect(482, 20, 8, 14);

    // Broken door panel
    ctx.fillStyle = "#6C4935";
    ctx.fillRect(416, 23, 17, 9);

    ctx.fillStyle = "#C69A70";
    ctx.beginPath();
    ctx.arc(428, 27, 2, 0, Math.PI * 2);
    ctx.fill();
}

/* ===================== 14. FURNITURE ===================== */

function drawFurniture() {
    environment.obstacles.forEach(item => {
        if (item.type === "table") {
            // Table shadow
            ctx.fillStyle = "rgba(0,0,0,0.25)";
            ctx.fillRect(item.x + 5, item.y + 8, item.w, item.h);

            // Tabletop
            ctx.fillStyle = "#8C6042";
            ctx.fillRect(item.x, item.y, item.w, item.h);

            ctx.strokeStyle = "#C09163";
            ctx.lineWidth = 3;
            ctx.strokeRect(item.x, item.y, item.w, item.h);

            // Broken table detail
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

/* ===================== 15. RUBBLE AND DEBRIS ===================== */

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

function drawDebris() {
    const debris = [
        [105, 280], [170, 350], [370, 100],
        [540, 245], [790, 250], [700, 455],
        [300, 480], [600, 90]
    ];

    debris.forEach(([x, y], index) => {
        ctx.fillStyle = index % 2 === 0 ? "#A98A6B" : "#716052";

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 12, y - 7);
        ctx.lineTo(x + 20, y + 5);
        ctx.lineTo(x + 7, y + 13);
        ctx.closePath();
        ctx.fill();
    });
}

/* ===================== 16. COMPLETE ENVIRONMENT DRAWING ===================== */

function drawEnvironment() {
    drawFloorDetails();
    drawDamagedWalls();
    drawDoorways();
    drawCracks();
    drawFurniture();
    drawDebris();
}

/* ===================== 17. EARTHQUAKE HAZARDS ===================== */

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

/* ===================== 18. HUD ===================== */

function updateHUD() {
    ui.level.textContent = `Level ${game.level}`;
    ui.survivors.textContent =
        `Survivors: ${game.rescued}/${game.totalSurvivors}`;
    ui.score.textContent = `Score: ${game.score}`;
    ui.hazard.textContent = `Structural Risk: ${game.hazard}%`;
}

/* ===================== 19. GAME MESSAGES ===================== */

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

/* ===================== 20. OVERLAY SYSTEM ===================== */

function showOverlay(title, message, buttonText) {
    ui.overlayTitle.textContent = title;
    ui.overlayMessage.textContent = message;
    ui.startButton.textContent = buttonText;
    ui.overlay.style.display = "flex";
}

function hideOverlay() {
    ui.overlay.style.display = "none";
}

/* ===================== 21. GAME STATES ===================== */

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
            "All survivors rescued. Prepare for the more damaged building in Level 2.",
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

/* ===================== 22. BUTTON EVENTS ===================== */

ui.startButton.addEventListener("click", () => {
    if (game.state === "menu" || game.state === "won" || game.state === "lost") {
        startGame();
    } else if (game.state === "levelComplete") {
        startLevel(2);
    } else if (game.state === "paused") {
        togglePause();
    }
});

ui.pauseButton.addEventListener("click", togglePause);
ui.restartButton.addEventListener("click", restartGame);

/* ===================== 23. MAIN GAME RENDERING ===================== */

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

/* ===================== 24. UPDATE SYSTEM ===================== */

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

/* ===================== 25. MAIN ANIMATION LOOP ===================== */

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

/* ===================== 26. INITIALIZATION ===================== */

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

/* ===================== START GAME ===================== */

initializeGame();
