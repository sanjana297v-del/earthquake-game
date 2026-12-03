
"use strict";

// =============================================
// EARTHQUAKE RESPONSE G0979
// Core: Locate survivors while structures
// become unstable.
// =============================================

(() => {
    // ---------- DOM ELEMENTS ----------

    const canvas = document.getElementById("gameCanvas");

    if (!canvas) {
        console.error("Game initialization failed: gameCanvas not found.");
        return;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        console.error("Game initialization failed: Canvas context unavailable.");
        return;
    }

    const $ = (id) => document.getElementById(id);

    const ui = {
        level: $("levelDisplay"),
        survivors: $("survivorDisplay"),
        score: $("scoreDisplay"),
        timer: $("timerDisplay"),
        hazard: $("hazardDisplay"),
        mission: $("missionText"),
        message: $("messageBar"),
        overlay: $("screenOverlay"),
        overlayTitle: $("overlayTitle"),
        overlayKicker: $("overlayKicker"),
        overlayDescription: $("overlayDescription"),
        overlaySymbol: $("overlaySymbol"),
        mainButton: $("mainButton"),
        pauseButton: $("pauseButton"),
        restartButton: $("restartButton")
    };

    // ---------- CONSTANTS ----------

    const WIDTH = 960;
    const HEIGHT = 600;
    const WALL = 35;
    const PLAYER_SIZE = 28;
    const PLAYER_SPEED = 190;
    const INTERACTION_DISTANCE = 66;

    const COLORS = {
        floor: "#34434b",
        grid: "rgba(220,235,240,0.045)",
        wall: "#59646a",
        wallEdge: "#849096",
        debris: "#77746d",
        debrisDark: "#494e4c",
        player: "#58c8e9",
        survivor: "#f0c35c",
        green: "#55d69a",
        red: "#ed6464"
    };

    // ---------- GAME STATE ----------

    let gameState = "menu";
    let currentLevel = 0;
    let score = 0;
    let timeLeft = 0;
    let lastFrame = 0;
    let animationId = null;
    let gameMessage = "SYSTEM READY";

    const keys = Object.create(null);

    let player = {
        x: 80,
        y: 80,
        size: PLAYER_SIZE,
        speed: PLAYER_SPEED,
        direction: "right"
    };

    let survivors = [];
    let obstacles = [];
    let geometry = [];
    let levelDuration = 0;
    let levelElapsed = 0;
    let searchPulse = 0;
    let shakeAmount = 0;

    // ---------- LEVEL CONFIGURATION ----------

    const levels = [
        {
            name: "LEVEL 01",
            duration: 120,
            objective: "Training room: Locate and rescue 2 survivors.",
            hazard: "LOW HAZARD",
            survivors: [
                { x: 270, y: 155 },
                { x: 760, y: 450 }
            ],
            obstacles: [
                { x: 180, y: 260, w: 100, h: 45 },
                { x: 460, y: 145, w: 65, h: 75 },
                { x: 580, y: 360, w: 100, h: 45 }
            ],
            moving: false
        },
        {
            name: "LEVEL 02",
            duration: 100,
            objective: "Unstable zone: Locate and rescue all 3 survivors.",
            hazard: "UNSTABLE",
            survivors: [
                { x: 185, y: 150 },
                { x: 750, y: 175 },
                { x: 500, y: 480 }
            ],
            obstacles: [
                { x: 280, y: 200, w: 90, h: 45 },
                { x: 600, y: 350, w: 100, h: 45 },
                { x: 420, y: 440, w: 65, h: 55 }
            ],
            moving: true
        }
    ];

    // ---------- UTILITY FUNCTIONS ----------

    function setMessage(message) {
        gameMessage = message;
        ui.message.textContent = message;
    }

    function formatTime(seconds) {
        const safeSeconds = Math.max(0, Math.ceil(seconds));
        const minutes = Math.floor(safeSeconds / 60);
        const secs = safeSeconds % 60;

        return (
            String(minutes).padStart(2, "0") +
            ":" +
            String(secs).padStart(2, "0")
        );
    }

    function distanceBetween(x1, y1, x2, y2) {
        return Math.hypot(x2 - x1, y2 - y1);
    }

    function rectanglesOverlap(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    function playerRect(x = player.x, y = player.y) {
        return {
            x: x - player.size / 2,
            y: y - player.size / 2,
            w: player.size,
            h: player.size
        };
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    // ---------- INITIALIZE LEVEL ----------

    function loadLevel(index) {
        currentLevel = index;

        const config = levels[currentLevel];

        player = {
            x: 80,
            y: 80,
            size: PLAYER_SIZE,
            speed: PLAYER_SPEED,
            direction: "right"
        };

        survivors = config.survivors.map((item, index) => ({
            id: index + 1,
            x: item.x,
            y: item.y,
            found: false,
            pulse: index * 1.5
        }));

        obstacles = config.obstacles.map((item) => ({
            x: item.x,
            y: item.y,
            w: item.w,
            h: item.h
        }));

        geometry = obstacles.map((item, index) => ({
            baseX: item.x,
            baseY: item.y,
            amplitude: 0,
            speed: 0,
            phase: index
        }));

        if (config.moving) {
            geometry[0].amplitude = 42;
            geometry[0].speed = 1.1;

            geometry[1].amplitude = 32;
            geometry[1].speed = 1.35;

            geometry[2].amplitude = 24;
            geometry[2].speed = 0.9;
        }

        levelDuration = config.duration;
        timeLeft = config.duration;
        levelElapsed = 0;
        searchPulse = 0;
        shakeAmount = 0;

        updateHUD();
        ui.mission.textContent = config.objective;

        setMessage(
            currentLevel === 0
                ? "TRAINING AREA READY — FIND THE SURVIVORS"
                : "WARNING — STRUCTURES ARE BECOMING UNSTABLE"
        );
    }

    // ---------- HUD ----------

    function updateHUD() {
        const config = levels[currentLevel];
        const rescued = survivors.filter(s => s.found).length;

        ui.level.textContent =
            String(currentLevel + 1).padStart(2, "0") + " / 02";

        ui.survivors.textContent =
            rescued + " / " + survivors.length;

        ui.score.textContent = String(score).padStart(4, "0");

        ui.timer.textContent = formatTime(timeLeft);

        ui.hazard.textContent =
            config.moving ? "UNSTABLE" : "STABLE";

        ui.hazard.style.color =
            config.moving ? COLORS.red : COLORS.green;
    }

    // ---------- COLLISION ----------

    function collidesWithWorld(x, y) {
        const rect = playerRect(x, y);

        if (
            rect.x < WALL ||
            rect.y < WALL ||
            rect.x + rect.w > WIDTH - WALL ||
            rect.y + rect.h > HEIGHT - WALL
        ) {
            return true;
        }

        for (const obstacle of obstacles) {
            if (rectanglesOverlap(rect, obstacle)) {
                return true;
            }
        }

        return false;
    }

    // ---------- PLAYER MOVEMENT ----------

    function movePlayer(dx, dy) {
        const nextX = player.x + dx;
        const nextY = player.y + dy;

        // Resolve horizontal and vertical movement separately.
        if (!collidesWithWorld(nextX, player.y)) {
            player.x = nextX;
        }

        if (!collidesWithWorld(player.x, nextY)) {
            player.y = nextY;
        }
    }

    function handleMovement(deltaTime) {
        let dx = 0;
        let dy = 0;

        if (keys.ArrowLeft || keys.a) dx -= 1;
        if (keys.ArrowRight || keys.d) dx += 1;
        if (keys.ArrowUp || keys.w) dy -= 1;
        if (keys.ArrowDown || keys.s) dy += 1;

        if (dx === 0 && dy === 0) return;

        const length = Math.hypot(dx, dy);

        dx /= length;
        dy /= length;

        if (Math.abs(dx) > Math.abs(dy)) {
            player.direction = dx > 0 ? "right" : "left";
        } else {
            player.direction = dy > 0 ? "down" : "up";
        }

        const movement = player.speed * deltaTime;

        movePlayer(
            dx * movement,
            dy * movement
        );
    }

    // ---------- SEARCH AND RESCUE ----------

    function getNearestSurvivor() {
        let nearest = null;
        let nearestDistance = Infinity;

        for (const survivor of survivors) {
            if (survivor.found) continue;

            const distance = distanceBetween(
                player.x,
                player.y,
                survivor.x,
                survivor.y
            );

            if (distance < nearestDistance) {
                nearest = survivor;
                nearestDistance = distance;
            }
        }

        return {
            survivor: nearest,
            distance: nearestDistance
        };
    }

    function investigate() {
        if (gameState !== "playing") return;

        const result = getNearestSurvivor();

        if (
            result.survivor &&
            result.distance <= INTERACTION_DISTANCE
        ) {
            result.survivor.found = true;

            score += 100;

            setMessage(
                "SURVIVOR " +
                result.survivor.id +
                " LOCATED AND RESCUED! +100 POINTS"
            );

            updateHUD();

            if (survivors.every(s => s.found)) {
                completeLevel();
            }

            return;
        }

        if (result.survivor) {
            setMessage("MOVE CLOSER TO THE SEARCH AREA");
        } else {
            setMessage("ALL SURVIVORS HAVE BEEN RESCUED");
        }
    }

    // ---------- MOVING GEOMETRY ----------

    function updateGeometry() {
        const config = levels[currentLevel];

        if (!config.moving) return;

        geometry.forEach((item, index) => {
            const obstacle = obstacles[index];

            const oldX = obstacle.x;
            const oldY = obstacle.y;

            obstacle.x =
                item.baseX +
                Math.sin(levelElapsed * item.speed + item.phase) *
                item.amplitude;

            obstacle.y =
                item.baseY +
                Math.cos(levelElapsed * item.speed * 0.7 + item.phase) *
                (item.amplitude * 0.35);

            // Do not allow a moving obstacle to trap the player.
            if (rectanglesOverlap(playerRect(), obstacle)) {
                obstacle.x = oldX;
                obstacle.y = oldY;
            }
        });
    }

    // ---------- LEVEL PROGRESSION ----------

    function completeLevel() {
        if (currentLevel === 0) {
            gameState = "levelComplete";

            showOverlay(
                "LEVEL 01 COMPLETE",
                "TRAINING SUCCESSFUL",
                "All survivors have been located and rescued. Prepare for the unstable second level.",
                "CONTINUE TO LEVEL 02",
                "✓"
            );

            setMessage("LEVEL 01 COMPLETE — MISSION PROGRESS SAVED");

        } else {
            gameState = "won";

            score += Math.ceil(timeLeft) * 5;

            updateHUD();

            showOverlay(
                "MISSION COMPLETE",
                "EMERGENCY RESPONSE SUCCESSFUL",
                "Every survivor has been located and rescued. Both earthquake response levels completed. Final score: " + score,
                "PLAY AGAIN",
                "★"
            );

            setMessage("MISSION SUCCESSFUL — ALL SURVIVORS RESCUED");
        }
    }

    function startLevelTwo() {
        score += Math.ceil(timeLeft) * 5;

        loadLevel(1);

        gameState = "playing";
        hideOverlay();

        setMessage("LEVEL 02 — WATCH THE SHIFTING STRUCTURES");
    }

    // ---------- WIN / LOSE / PAUSE ----------

    function loseGame() {
        if (gameState !== "playing") return;

        gameState = "lost";

        setMessage("TIME EXPIRED — MISSION FAILED");

        showOverlay(
            "MISSION FAILED",
            "TIME LIMIT REACHED",
            "The mission timer has expired. Restart the mission to try again.",
            "RETRY MISSION",
            "!"
        );
    }

    function togglePause() {
        if (gameState === "playing") {
            gameState = "paused";

            showOverlay(
                "MISSION PAUSED",
                "RESPONSE TEMPORARILY SUSPENDED",
                "Your mission progress is preserved. Resume when ready.",
                "RESUME MISSION",
                "Ⅱ"
            );

            setMessage("MISSION PAUSED");

        } else if (gameState === "paused") {
            gameState = "playing";
            hideOverlay();

            setMessage("MISSION RESUMED");
        }
    }

    // ---------- OVERLAY ----------

    function showOverlay(title, kicker, description, buttonText, symbol) {
        ui.overlayTitle.textContent = title;
        ui.overlayKicker.textContent = kicker;
        ui.overlayDescription.textContent = description;
        ui.mainButton.textContent = buttonText;
        ui.overlaySymbol.textContent = symbol;

        ui.overlay.classList.remove("hidden");
    }

    function hideOverlay() {
        ui.overlay.classList.add("hidden");
    }

    function startMission() {
        score = 0;
        loadLevel(0);

        gameState = "playing";
        hideOverlay();

        setMessage("LEVEL 01 STARTED — LOCATE THE SURVIVORS");

        lastFrame = performance.now();
    }

    function restartMission() {
        startMission();
    }

    // ---------- DRAW BACKGROUND ----------

    function drawBackground() {
        ctx.fillStyle = COLORS.floor;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        ctx.strokeStyle = COLORS.grid;
        ctx.lineWidth = 1;

        for (let x = WALL; x < WIDTH - WALL; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, WALL);
            ctx.lineTo(x, HEIGHT - WALL);
            ctx.stroke();
        }

        for (let y = WALL; y < HEIGHT - WALL; y += 40) {
            ctx.beginPath();
            ctx.moveTo(WALL, y);
            ctx.lineTo(WIDTH - WALL, y);
            ctx.stroke();
        }

        // Room walls
        ctx.fillStyle = COLORS.wall;
        ctx.fillRect(0, 0, WIDTH, WALL);
        ctx.fillRect(0, HEIGHT - WALL, WIDTH, WALL);
        ctx.fillRect(0, 0, WALL, HEIGHT);
        ctx.fillRect(WIDTH - WALL, 0, WALL, HEIGHT);

        ctx.strokeStyle = COLORS.wallEdge;
        ctx.lineWidth = 3;
        ctx.strokeRect(
            WALL,
            WALL,
            WIDTH - WALL * 2,
            HEIGHT - WALL * 2
        );

        // Room markings
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.font = "bold 12px Arial";
        ctx.fillText("EMERGENCY ZONE A", 55, 57);
        ctx.fillText("SEARCH AREA", 810, 57);
    }

    // ---------- DRAW OBSTACLES ----------

    function drawObstacles() {
        for (const obstacle of obstacles) {
            ctx.fillStyle = COLORS.debrisDark;
            ctx.fillRect(
                obstacle.x + 5,
                obstacle.y + 6,
                obstacle.w,
                obstacle.h
            );

            ctx.fillStyle = COLORS.debris;
            ctx.fillRect(
                obstacle.x,
                obstacle.y,
                obstacle.w,
                obstacle.h
            );

            ctx.strokeStyle = "#a29a86";
            ctx.lineWidth = 2;
            ctx.strokeRect(
                obstacle.x,
                obstacle.y,
                obstacle.w,
                obstacle.h
            );

            // Debris markings
            ctx.strokeStyle = "rgba(30,35,35,0.5)";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(obstacle.x + 12, obstacle.y + 10);
            ctx.lineTo(obstacle.x + obstacle.w - 12, obstacle.y + obstacle.h - 10);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(obstacle.x + obstacle.w - 12, obstacle.y + 10);
            ctx.lineTo(obstacle.x + 12, obstacle.y + obstacle.h - 10);
            ctx.stroke();
        }
    }

    // ---------- DRAW SURVIVORS ----------

    function drawSurvivors(deltaTime) {
        searchPulse += deltaTime * 3;

        survivors.forEach(survivor => {
            if (survivor.found) {
                ctx.fillStyle = "rgba(85,214,154,0.15)";
                ctx.beginPath();
                ctx.arc(survivor.x, survivor.y, 22, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = COLORS.green;
                ctx.font = "bold 20px Arial";
                ctx.textAlign = "center";
                ctx.fillText("✓", survivor.x, survivor.y + 7);

                ctx.textAlign = "left";
                return;
            }

            const pulse =
                13 + Math.sin(searchPulse + survivor.pulse) * 4;

            // Search marker
            ctx.strokeStyle = "rgba(240,195,92,0.65)";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.arc(survivor.x, survivor.y, pulse, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "rgba(240,195,92,0.13)";
            ctx.beginPath();
            ctx.arc(survivor.x, survivor.y, 22, 0, Math.PI * 2);
            ctx.fill();

            // Survivor marker
            ctx.fillStyle = COLORS.survivor;
            ctx.beginPath();
            ctx.arc(survivor.x, survivor.y, 8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#302819";
            ctx.font = "bold 10px Arial";
            ctx.textAlign = "center";
            ctx.fillText("?", survivor.x, survivor.y + 4);

            ctx.textAlign = "left";
        });
    }

    // ---------- DRAW PLAYER ----------

    function drawPlayer() {
        const x = player.x;
        const y = player.y;

        // Shadow
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath();
        ctx.ellipse(x, y + 13, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Player body
        ctx.fillStyle = COLORS.player;
        ctx.fillRect(x - 11, y - 12, 22, 24);

        ctx.strokeStyle = "#d6f7ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 11, y - 12, 22, 24);

        // Helmet
        ctx.fillStyle = "#f0c35c";
        ctx.beginPath();
        ctx.arc(x, y - 11, 10, Math.PI, 0);
        ctx.fill();

        // Direction indicator
        ctx.fillStyle = "#17313d";

        let eyeX = x;
        let eyeY = y;

        if (player.direction === "right") eyeX += 5;
        if (player.direction === "left") eyeX -= 5;
        if (player.direction === "up") eyeY -= 4;
        if (player.direction === "down") eyeY += 4;

        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // ---------- INTERACTION PROMPT ----------

    function drawInteractionPrompt() {
        const result = getNearestSurvivor();

        if (
            !result.survivor ||
            result.distance > INTERACTION_DISTANCE
        ) {
            return;
        }

        const x = player.x;
        const y = player.y - 40;

        ctx.fillStyle = "#14212b";
        ctx.fillRect(x - 65, y - 17, 130, 25);

        ctx.strokeStyle = COLORS.survivor;
        ctx.strokeRect(x - 65, y - 17, 130, 25);

        ctx.fillStyle = "#f6d38a";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";
        ctx.fillText("[ E ] INVESTIGATE", x, y);

        ctx.textAlign = "left";
    }

    // ---------- DRAW LEVEL INFORMATION ----------

    function drawLevelInformation() {
        ctx.fillStyle = "rgba(10,18,24,0.8)";
        ctx.fillRect(55, 75, 190, 29);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px Arial";

        ctx.fillText(
            levels[currentLevel].name +
            "  |  " +
            levels[currentLevel].hazard,
            67,
            94
        );
    }

    // ---------- GAME UPDATE ----------

    function update(deltaTime) {
        if (gameState !== "playing") return;

        levelElapsed += deltaTime;

        timeLeft -= deltaTime;

        if (timeLeft <= 0) {
            timeLeft = 0;
            updateHUD();
            loseGame();
            return;
        }

        handleMovement(deltaTime);

        updateGeometry();

        updateHUD();
    }

    // ---------- RENDER ----------

    function render(deltaTime) {
        ctx.clearRect(0, 0, WIDTH, HEIGHT);

        ctx.save();

        // Mild visual shaking in the unstable level
        if (currentLevel === 1 && gameState === "playing") {
            shakeAmount = Math.sin(levelElapsed * 8) * 1.2;

            ctx.translate(shakeAmount, shakeAmount * 0.5);
        }

        drawBackground();
        drawLevelInformation();
        drawObstacles();
        drawSurvivors(deltaTime);
        drawPlayer();
        drawInteractionPrompt();

        ctx.restore();
    }

    // ---------- MAIN GAME LOOP ----------

    function gameLoop(timestamp) {
        if (gameState === "playing") {
            let deltaTime = (timestamp - lastFrame) / 1000;

            deltaTime = Math.min(deltaTime, 0.05);

            lastFrame = timestamp;

            update(deltaTime);
            render(deltaTime);
        } else {
            lastFrame = timestamp;
            render(0);
        }

        animationId = requestAnimationFrame(gameLoop);
    }

    // ---------- KEYBOARD INPUT ----------

    const movementKeys = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "w",
        "a",
        "s",
        "d"
    ];

    window.addEventListener("keydown", (event) => {
        const key = event.key;

        if (movementKeys.includes(key)) {
            event.preventDefault();
            keys[key] = true;
        }

        if (key.toLowerCase() === "e" && !event.repeat) {
            investigate();
        }

        if (key === "Escape" && !event.repeat) {
            togglePause();
        }
    });

    window.addEventListener("keyup", (event) => {
        keys[event.key] = false;
    });

    window.addEventListener("blur", () => {
        Object.keys(keys).forEach(key => {
            keys[key] = false;
        });
    });

    // ---------- BUTTON EVENTS ----------

    ui.mainButton.addEventListener("click", () => {
        if (gameState === "levelComplete") {
            startLevelTwo();
        } else if (gameState === "paused") {
            togglePause();
        } else {
            startMission();
        }
    });

    ui.pauseButton.addEventListener("click", () => {
        togglePause();
    });

    ui.restartButton.addEventListener("click", () => {
        restartMission();
    });

    // ---------- INITIALIZATION ----------

    function initializeGame() {
        loadLevel(0);

        gameState = "menu";

        showOverlay(
            "EARTHQUAKE RESPONSE",
            "EMERGENCY RESPONSE UNIT",
            "Locate survivors while structures become unstable. Learn the controls in Level 1 and master the shifting environment in Level 2.",
            "START MISSION",
            "✚"
        );

        render(0);

        if (animationId === null) {
            animationId = requestAnimationFrame(gameLoop);
        }

        setMessage("SYSTEM READY — WAITING FOR MISSION START");
    }

    initializeGame();

})();

"use strict";

// ======================================================
// EARTHQUAKE RESPONSE G0979
// PHASE 02 - DETAILED DAMAGED BUILDING ENVIRONMENT
//
// Core mechanic:
// Locate survivors while structures become unstable.
//
// Architecture:
// HTML5 Canvas + Vanilla JavaScript
// Static environment cache + dynamic environment layer
// ======================================================

(() => {
    // ==================================================
    // 1. DOM AND CANVAS INITIALIZATION
    // ==================================================

    const canvas = document.getElementById("gameCanvas");

    if (!canvas) {
        console.error("G0979: gameCanvas element not found.");
        return;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        console.error("G0979: Unable to initialize Canvas 2D context.");
        return;
    }

    const $ = (id) => document.getElementById(id);

    const ui = {
        level: $("levelDisplay"),
        survivors: $("survivorDisplay"),
        score: $("scoreDisplay"),
        timer: $("timerDisplay"),
        hazard: $("hazardDisplay"),
        mission: $("missionText"),
        message: $("messageBar"),

        overlay: $("screenOverlay"),
        overlayTitle: $("overlayTitle"),
        overlayKicker: $("overlayKicker"),
        overlayDescription: $("overlayDescription"),
        overlaySymbol: $("overlaySymbol"),

        mainButton: $("mainButton"),
        pauseButton: $("pauseButton"),
        restartButton: $("restartButton")
    };

    const requiredElements = Object.entries(ui);

    for (const [name, element] of requiredElements) {
        if (!element) {
            console.error("G0979: Missing interface element:", name);
            return;
        }
    }

    // ==================================================
    // 2. CANVAS CONFIGURATION
    // ==================================================

    const WIDTH = 1000;
    const HEIGHT = 620;

    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const WALL = 38;

    const PLAYER_SIZE = 28;
    const PLAYER_SPEED = 190;
    const INTERACTION_DISTANCE = 66;

    // Static environment is drawn only when a level loads.
    const environmentCanvas = document.createElement("canvas");

    environmentCanvas.width = WIDTH;
    environmentCanvas.height = HEIGHT;

    const environmentCtx = environmentCanvas.getContext("2d");

    if (!environmentCtx) {
        console.error("G0979: Environment cache initialization failed.");
        return;
    }

    // ==================================================
    // 3. COLOR PALETTE
    // ==================================================

    const COLORS = {
        charcoal: "#292B27",
        terracotta: "#A65E42",
        sandstone: "#D5B879",
        olive: "#657568",
        ivory: "#E8DFCB",
        emergencyRed: "#A83F36",

        concrete: "#817D70",
        concreteDark: "#55574F",
        concreteLight: "#AAA18B",

        floor: "#494A3E",
        floorLight: "#666454",
        floorDark: "#34372F",

        plaster: "#C0B69B",
        plasterDark: "#817966",

        wood: "#554438",
        woodLight: "#806347",

        metal: "#686B60",
        metalLight: "#9A9681",

        dust: "rgba(220,205,167,0.13)"
    };

    // ==================================================
    // 4. GAME STATE
    // ==================================================

    let gameState = "menu";

    let currentLevel = 0;
    let score = 0;
    let timeLeft = 0;

    let levelElapsed = 0;
    let lastFrame = 0;
    let animationId = null;

    let searchPulse = 0;
    let shakeAmount = 0;
    let ambientFlicker = 0;

    const keys = Object.create(null);

    let player = {
        x: 85,
        y: 100,
        size: PLAYER_SIZE,
        speed: PLAYER_SPEED,
        direction: "right"
    };

    let survivors = [];
    let obstacles = [];

    // Environmental categories.
    let furniture = [];
    let rubble = [];
    let structuralElements = [];
    let floorDetails = [];
    let doorways = [];
    let decorations = [];

    let geometry = [];

    let dustParticles = [];

    // ==================================================
    // 5. LEVEL CONFIGURATION
    // ==================================================

    const levels = [
        {
            name: "LEVEL 01",
            duration: 120,

            objective:
                "Training room: Locate and rescue 2 survivors.",

            hazard: "LOW HAZARD",

            survivors: [
                { x: 300, y: 160 },
                { x: 800, y: 475 }
            ],

            obstacles: [
                { x: 205, y: 285, w: 105, h: 45 },
                { x: 480, y: 170, w: 75, h: 80 },
                { x: 635, y: 375, w: 110, h: 45 }
            ],

            moving: false
        },

        {
            name: "LEVEL 02",
            duration: 100,

            objective:
                "Unstable zone: Locate and rescue all 3 survivors.",

            hazard: "UNSTABLE",

            survivors: [
                { x: 175, y: 160 },
                { x: 800, y: 190 },
                { x: 510, y: 495 }
            ],

            obstacles: [
                { x: 285, y: 245, w: 95, h: 45 },
                { x: 650, y: 360, w: 110, h: 45 },
                { x: 435, y: 455, w: 75, h: 55 }
            ],

            moving: true
        }
    ];

    // ==================================================
    // 6. SEEDED ENVIRONMENT HELPERS
    // ==================================================

    // A deterministic random generator prevents static
    // environment textures from changing every frame.

    function createRandom(seed) {
        let value = seed >>> 0;

        return function random() {
            value = (value * 1664525 + 1013904223) >>> 0;
            return value / 4294967296;
        };
    }

    let random = createRandom(979);

    function randomBetween(min, max) {
        return min + random() * (max - min);
    }

    function drawPolygon(target, points, fill, stroke = null) {
        if (!points || points.length < 3) return;

        target.beginPath();
        target.moveTo(points[0][0], points[0][1]);

        for (let i = 1; i < points.length; i++) {
            target.lineTo(points[i][0], points[i][1]);
        }

        target.closePath();

        target.fillStyle = fill;
        target.fill();

        if (stroke) {
            target.strokeStyle = stroke;
            target.lineWidth = 1;
            target.stroke();
        }
    }

    function drawLine(target, x1, y1, x2, y2, color, width = 1) {
        target.beginPath();
        target.moveTo(x1, y1);
        target.lineTo(x2, y2);
        target.strokeStyle = color;
        target.lineWidth = width;
        target.stroke();
    }

    function drawShadow(target, x, y, width, height, alpha = 0.3) {
        target.fillStyle = `rgba(0,0,0,${alpha})`;

        target.beginPath();

        target.ellipse(
            x,
            y,
            width,
            height,
            0,
            0,
            Math.PI * 2
        );

        target.fill();
    }

    // ==================================================
    // 7. FLOOR DETAILS
    // ==================================================

    function generateFloorDetails() {
        floorDetails = [];

        for (let i = 0; i < 175; i++) {
            floorDetails.push({
                x: randomBetween(WALL + 8, WIDTH - WALL - 8),
                y: randomBetween(WALL + 8, HEIGHT - WALL - 8),

                size: randomBetween(1, 4),

                alpha: randomBetween(0.08, 0.24),

                color: random() > 0.5
                    ? COLORS.concreteLight
                    : COLORS.floorDark
            });
        }
    }

    function drawFloorTexture(target) {
        target.fillStyle = COLORS.floor;
        target.fillRect(0, 0, WIDTH, HEIGHT);

        // Main room floor.
        target.fillStyle = "#555548";

        target.fillRect(
            WALL,
            WALL,
            WIDTH - WALL * 2,
            HEIGHT - WALL * 2
        );

        // Subtle tile boundaries.
        target.lineWidth = 1;
        target.strokeStyle = "rgba(20,24,19,0.25)";

        const tileSize = 90;

        for (let x = WALL; x < WIDTH - WALL; x += tileSize) {
            for (let y = WALL; y < HEIGHT - WALL; y += tileSize) {
                target.strokeRect(
                    x,
                    y,
                    tileSize,
                    tileSize
                );
            }
        }

        // Individual floor imperfections.
        for (const detail of floorDetails) {
            target.fillStyle =
                `rgba(0,0,0,${detail.alpha})`;

            target.beginPath();

            target.arc(
                detail.x,
                detail.y,
                detail.size,
                0,
                Math.PI * 2
            );

            target.fill();
        }

        // Irregular floor cracks.
        drawFloorCrack(target, 380, 350, 55);
        drawFloorCrack(target, 790, 280, 72);
        drawFloorCrack(target, 155, 460, 44);
        drawFloorCrack(target, 570, 105, 37);
        drawFloorCrack(target, 860, 510, 48);

        // Dust accumulation near walls.
        target.fillStyle = "rgba(194,176,138,0.08)";

        target.fillRect(
            WALL,
            WALL,
            WIDTH - WALL * 2,
            12
        );

        target.fillRect(
            WALL,
            HEIGHT - WALL - 12,
            WIDTH - WALL * 2,
            12
        );
    }

    function drawFloorCrack(target, x, y, length) {
        target.save();

        target.strokeStyle = "rgba(32,34,29,0.8)";
        target.lineWidth = 2;

        target.beginPath();
        target.moveTo(x, y);

        target.lineTo(x + length * 0.2, y + 8);
        target.lineTo(x + length * 0.35, y - 5);
        target.lineTo(x + length * 0.5, y + 13);
        target.lineTo(x + length * 0.72, y + 7);
        target.lineTo(x + length, y + 18);

        target.stroke();

        target.strokeStyle = "rgba(202,187,151,0.28)";
        target.lineWidth = 1;

        target.beginPath();
        target.moveTo(x + 2, y + 3);
        target.lineTo(x + length * 0.2, y + 11);
        target.lineTo(x + length * 0.35, y - 2);

        target.stroke();

        target.restore();
    }

    // ==================================================
    // 8. WALLS AND DAMAGED PLASTER
    // ==================================================

    function drawWalls(target) {
        target.save();

        // Exterior boundary.
        target.fillStyle = "#373931";
        target.fillRect(0, 0, WIDTH, HEIGHT);

        // Main wall surfaces.
        target.fillStyle = COLORS.concrete;
        target.fillRect(0, 0, WIDTH, WALL);
        target.fillRect(0, HEIGHT - WALL, WIDTH, WALL);
        target.fillRect(0, 0, WALL, HEIGHT);
        target.fillRect(WIDTH - WALL, 0, WALL, HEIGHT);

        // Wall edge shading.
        target.fillStyle = "rgba(0,0,0,0.24)";

        target.fillRect(0, WALL - 5, WIDTH, 5);
        target.fillRect(0, HEIGHT - WALL, WIDTH, 5);
        target.fillRect(WALL - 5, 0, 5, HEIGHT);
        target.fillRect(WIDTH - WALL, 0, 5, HEIGHT);

        // Wall plaster sections.
        drawPolygon(
            target,
            [[55, 2], [230, 2], [218, 25], [170, 31], [75, 26]],
            "#A59B81"
        );

        drawPolygon(
            target,
            [[420, 3], [535, 3], [520, 20], [460, 31], [440, 20]],
            "#716F60"
        );

        drawPolygon(
            target,
            [[745, 3], [930, 3], [920, 28], [800, 32]],
            "#A49B83"
        );

        // Broken plaster on side walls.
        drawPolygon(
            target,
            [[1, 90], [28, 78], [36, 145], [20, 182], [2, 172]],
            "#B3A88E"
        );

        drawPolygon(
            target,
            [[965, 355], [996, 338], [999, 445], [975, 470]],
            "#9D9279"
        );

        // Visible wall cracks.
        drawWallCrack(target, 130, 4, 55, 1);
        drawWallCrack(target, 390, 5, 42, 1);
        drawWallCrack(target, 700, 4, 64, 1);
        drawWallCrack(target, 7, 215, 48, 0);
        drawWallCrack(target, 970, 160, 52, 0);
        drawWallCrack(target, 840, 580, 50, 1);

        // Structural wall corners.
        drawWallCorner(target, 38, 38);
        drawWallCorner(target, WIDTH - 38, 38);
        drawWallCorner(target, 38, HEIGHT - 38);
        drawWallCorner(target, WIDTH - 38, HEIGHT - 38);

        // Outer boundary.
        target.strokeStyle = "#B5AA91";
        target.lineWidth = 3;

        target.strokeRect(
            WALL,
            WALL,
            WIDTH - WALL * 2,
            HEIGHT - WALL * 2
        );

        target.restore();
    }

    function drawWallCrack(target, x, y, length, horizontal) {
        target.save();

        target.strokeStyle = "rgba(37,39,32,0.8)";
        target.lineWidth = 2;

        target.beginPath();
        target.moveTo(x, y);

        if (horizontal) {
            target.lineTo(x + 12, y + 7);
            target.lineTo(x + 21, y + 3);
            target.lineTo(x + 30, y + 16);
            target.lineTo(x + length, y + 20);
        } else {
            target.lineTo(x + 9, y + 12);
            target.lineTo(x + 3, y + 25);
            target.lineTo(x + 15, y + 34);
            target.lineTo(x + 10, y + length);
        }

        target.stroke();

        target.strokeStyle = "rgba(224,209,175,0.24)";
        target.lineWidth = 1;

        target.beginPath();
        target.moveTo(x + 2, y + 1);
        target.lineTo(x + 13, y + 10);
        target.stroke();

        target.restore();
    }

    function drawWallCorner(target, x, y) {
        target.fillStyle = "#4D5147";

        target.fillRect(x - 9, y - 9, 18, 18);

        target.fillStyle = "#8C8A76";

        target.fillRect(x - 5, y - 5, 10, 10);
    }

    // ==================================================
    // 9. DOORWAYS AND PASSAGES
    // ==================================================

    function generateDoorways() {
        doorways = [
            {
                x: 430,
                y: 38,
                width: 105,
                height: 45,
                direction: "top",
                damaged: true
            },
            {
                x: 38,
                y: 350,
                width: 48,
                height: 100,
                direction: "left",
                damaged: true
            },
            {
                x: 820,
                y: 538,
                width: 105,
                height: 44,
                direction: "bottom",
                damaged: true
            }
        ];
    }

    function drawDoorways(target) {
        for (const door of doorways) {
            target.save();

            target.fillStyle = "#383A32";

            target.fillRect(
                door.x,
                door.y,
                door.width,
                door.height
            );

            target.strokeStyle = "#9B8A6C";
            target.lineWidth = 7;

            target.strokeRect(
                door.x,
                door.y,
                door.width,
                door.height
            );

            target.strokeStyle = "#514A3D";
            target.lineWidth = 2;

            target.strokeRect(
                door.x + 7,
                door.y + 7,
                door.width - 14,
                door.height - 14
            );

            // Fallen wooden door panel.
            if (door.direction === "top") {
                drawPolygon(
                    target,
                    [
                        [door.x + 20, door.y + 17],
                        [door.x + 65, door.y + 14],
                        [door.x + 78, door.y + 34],
                        [door.x + 35, door.y + 37]
                    ],
                    COLORS.wood
                );
            }

            if (door.direction === "left") {
                drawPolygon(
                    target,
                    [
                        [door.x + 12, door.y + 25],
                        [door.x + 31, door.y + 20],
                        [door.x + 37, door.y + 72],
                        [door.x + 16, door.y + 78]
                    ],
                    COLORS.wood
                );
            }

            if (door.direction === "bottom") {
                drawPolygon(
                    target,
                    [
                        [door.x + 18, door.y + 12],
                        [door.x + 80, door.y + 12],
                        [door.x + 75, door.y + 29],
                        [door.x + 27, door.y + 33]
                    ],
                    COLORS.wood
                );
            }

            // Passage damage.
            drawPolygon(
                target,
                [
                    [door.x - 4, door.y + door.height - 2],
                    [door.x + 13, door.y + door.height - 7],
                    [door.x + 22, door.y + door.height + 7],
                    [door.x + 4, door.y + door.height + 12]
                ],
                COLORS.concreteDark
            );

            target.restore();
        }
    }

    // ==================================================
    // 10. FURNITURE GENERATION
    // ==================================================

    function generateFurniture() {
        furniture = [
            {
                type: "table",
                x: 125,
                y: 175,
                w: 92,
                h: 52,
                rotation: -0.08,
                damaged: true,
                blocking: true
            },
            {
                type: "chair",
                x: 340,
                y: 370,
                w: 42,
                h: 43,
                rotation: 0.3,
                damaged: true,
                blocking: false
            },
            {
                type: "shelf",
                x: 790,
                y: 265,
                w: 100,
                h: 66,
                rotation: 0,
                damaged: true,
                blocking: true
            },
            {
                type: "cabinet",
                x: 720,
                y: 105,
                w: 76,
                h: 55,
                rotation: 0.05,
                damaged: true,
                blocking: true
            },
            {
                type: "chair",
                x: 420,
                y: 100,
                w: 45,
                h: 42,
                rotation: -0.2,
                damaged: true,
                blocking: false
            },
            {
                type: "table",
                x: 870,
                y: 440,
                w: 75,
                h: 42,
                rotation: 0.1,
                damaged: true,
                blocking: true
            }
        ];
    }

    function drawFurniture(target) {
        for (const item of furniture) {
            target.save();

            target.translate(
                item.x + item.w / 2,
                item.y + item.h / 2
            );

            target.rotate(item.rotation || 0);

            const x = -item.w / 2;
            const y = -item.h / 2;

            drawShadow(
                target,
                5,
                item.h / 2 + 8,
                item.w * 0.65,
                9,
                0.35
            );

            if (item.type === "table") {
                drawTable(target, x, y, item.w, item.h);
            }

            if (item.type === "chair") {
                drawChair(target, x, y, item.w, item.h);
            }

            if (item.type === "shelf") {
                drawShelf(target, x, y, item.w, item.h);
            }

            if (item.type === "cabinet") {
                drawCabinet(target, x, y, item.w, item.h);
            }

            target.restore();
        }
    }

    function drawTable(target, x, y, w, h) {
        target.fillStyle = "#45382D";

        target.fillRect(x + 7, y + 8, w - 14, h - 14);

        target.fillStyle = COLORS.woodLight;

        target.fillRect(x, y, w, h * 0.45);

        target.strokeStyle = "#332D25";
        target.lineWidth = 3;

        target.strokeRect(x, y, w, h * 0.45);

        target.fillStyle = "#352E27";

        target.fillRect(x + 8, y + h * 0.4, 8, h * 0.6);
        target.fillRect(x + w - 17, y + h * 0.4, 8, h * 0.6);

        // Broken table edge.
        drawPolygon(
            target,
            [
                [x + w - 22, y],
                [x + w, y + 5],
                [x + w - 12, y + h * 0.45],
                [x + w - 31, y + h * 0.35]
            ],
            "#4D4032"
        );

        drawLine(
            target,
            x + 18,
            y + 8,
            x + w - 18,
            y + h * 0.35,
            "#B38B5E",
            2
        );
    }

    function drawChair(target, x, y, w, h) {
        target.fillStyle = "#44372B";

        target.fillRect(x + 7, y + 6, w - 14, h - 12);

        target.fillStyle = "#79583C";

        target.fillRect(x + 5, y + 4, w - 10, 13);
        target.fillRect(x + 8, y + 20, w - 16, 12);

        target.strokeStyle = "#302D25";
        target.lineWidth = 3;

        target.beginPath();
        target.moveTo(x + 8, y + 8);
        target.lineTo(x + 3, y + h);
        target.moveTo(x + w - 8, y + 8);
        target.lineTo(x + w - 3, y + h);

        target.stroke();

        // Broken chair leg.
        drawLine(
            target,
            x + 8,
            y + h - 5,
            x - 2,
            y + h + 5,
            "#3A3028",
            4
        );
    }

    function drawShelf(target, x, y, w, h) {
        target.fillStyle = "#41372D";

        target.fillRect(x, y, w, h);

        target.fillStyle = "#775B42";

        target.fillRect(x + 5, y + 5, w - 10, 10);
        target.fillRect(x + 5, y + 28, w - 10, 9);
        target.fillRect(x + 5, y + 49, w - 10, 9);

        target.strokeStyle = "#332E27";
        target.lineWidth = 3;

        target.strokeRect(x, y, w, h);

        // Damaged shelf contents.
        target.fillStyle = "#8A8069";

        target.fillRect(x + 18, y + 15, 16, 10);
        target.fillRect(x + 56, y + 15, 23, 10);

        drawPolygon(
            target,
            [
                [x + w - 15, y + 5],
                [x + w + 7, y + 15],
                [x + w - 5, y + 34],
                [x + w - 20, y + 25]
            ],
            "#54483A"
        );
    }

    function drawCabinet(target, x, y, w, h) {
        target.fillStyle = "#514B3B";

        target.fillRect(x, y, w, h);

        target.fillStyle = "#77705A";

        target.fillRect(x + 5, y + 5, w / 2 - 7, h - 10);
        target.fillRect(x + w / 2 + 2, y + 5, w / 2 - 8, h - 10);

        target.strokeStyle = "#37352C";
        target.lineWidth = 2;

        target.strokeRect(x, y, w, h);

        target.fillStyle = "#D5B879";

        target.fillRect(x + w / 2 - 3, y + h / 2, 4, 4);
        target.fillRect(x + w / 2 + 5, y + h / 2, 4, 4);

        // Damaged door.
        drawPolygon(
            target,
            [
                [x + w / 2 + 2, y + 4],
                [x + w - 4, y + 7],
                [x + w - 12, y + h - 4],
                [x + w / 2 + 6, y + h - 9]
            ],
            "#514838"
        );
    }

    // ==================================================
    // 11. RUBBLE AND DEBRIS
    // ==================================================

    function generateRubble() {
        rubble = [
            { x: 80, y: 260, size: 27, type: "concrete" },
            { x: 120, y: 300, size: 18, type: "stone" },
            { x: 160, y: 340, size: 22, type: "plaster" },

            { x: 380, y: 245, size: 25, type: "concrete" },
            { x: 420, y: 260, size: 16, type: "stone" },

            { x: 560, y: 410, size: 27, type: "wood" },
            { x: 590, y: 435, size: 17, type: "stone" },

            { x: 830, y: 350, size: 28, type: "concrete" },
            { x: 870, y: 375, size: 17, type: "plaster" },

            { x: 250, y: 480, size: 22, type: "wood" },
            { x: 900, y: 115, size: 20, type: "stone" },

            { x: 530, y: 90, size: 16, type: "plaster" },
            { x: 700, y: 510, size: 22, type: "concrete" }
        ];

        // Add small fragments around rubble clusters.
        for (const cluster of rubble) {
            for (let i = 0; i < 3; i++) {
                cluster.fragments = cluster.fragments || [];

                cluster.fragments.push({
                    x: randomBetween(-15, 15),
                    y: randomBetween(-13, 13),
                    size: randomBetween(2, 5)
                });
            }
        }
    }

    function drawRubble(target) {
        for (const item of rubble) {
            target.save();

            drawShadow(
                target,
                item.x + 4,
                item.y + 9,
                item.size * 0.8,
                item.size * 0.35,
                0.35
            );

            let fill = COLORS.concreteDark;

            if (item.type === "stone") {
                fill = "#666458";
            }

            if (item.type === "plaster") {
                fill = "#B5A88B";
            }

            if (item.type === "wood") {
                fill = "#6D5038";
            }

            const s = item.size;

            drawPolygon(
                target,
                [
                    [item.x - s, item.y + s * 0.2],
                    [item.x - s * 0.5, item.y - s * 0.7],
                    [item.x + s * 0.3, item.y - s],
                    [item.x + s, item.y - s * 0.1],
                    [item.x + s * 0.6, item.y + s * 0.8],
                    [item.x - s * 0.3, item.y + s]
                ],
                fill,
                "rgba(25,27,23,0.55)"
            );

            drawLine(
                target,
                item.x - s * 0.35,
                item.y - s * 0.45,
                item.x + s * 0.4,
                item.y + s * 0.15,
                "rgba(220,207,175,0.25)",
                2
            );

            for (const fragment of item.fragments || []) {
                target.fillStyle =
                    item.type === "wood"
                        ? "#846346"
                        : "#A69C83";

                target.fillRect(
                    item.x + fragment.x,
                    item.y + fragment.y,
                    fragment.size,
                    fragment.size
                );
            }

            target.restore();
        }
    }

    // ==================================================
    // 12. STRUCTURAL ELEMENTS
    // ==================================================

    function generateStructuralElements() {
        structuralElements = [
            {
                type: "pillar",
                x: 450,
                y: 290,
                w: 45,
                h: 65,
                damaged: true
            },
            {
                type: "brokenBeam",
                x: 580,
                y: 65,
                w: 135,
                h: 19,
                damaged: true
            },
            {
                type: "wallFragment",
                x: 65,
                y: 430,
                w: 80,
                h: 18,
                damaged: true
            },
            {
                type: "pillar",
                x: 900,
                y: 205,
                w: 32,
                h: 70,
                damaged: true
            }
        ];
    }

    function drawStructuralElements(target) {
        for (const item of structuralElements) {
            target.save();

            drawShadow(
                target,
                item.x + item.w / 2,
                item.y + item.h,
                item.w * 0.65,
                8,
                0.4
            );

            if (item.type === "pillar") {
                target.fillStyle = "#777568";

                target.fillRect(
                    item.x,
                    item.y,
                    item.w,
                    item.h
                );

                target.fillStyle = "#99917B";

                target.fillRect(
                    item.x + 5,
                    item.y + 4,
                    item.w - 10,
                    item.h - 8
                );

                target.strokeStyle = "#484A41";
                target.lineWidth = 2;

                target.strokeRect(
                    item.x,
                    item.y,
                    item.w,
                    item.h
                );

                // Exposed fracture.
                drawPolygon(
                    target,
                    [
                        [item.x + 5, item.y + 15],
                        [item.x + 24, item.y + 27],
                        [item.x + 16, item.y + 40],
                        [item.x + 30, item.y + 55],
                        [item.x + 8, item.y + 48]
                    ],
                    "#494A40"
                );
            }

            if (item.type === "brokenBeam") {
                drawPolygon(
                    target,
                    [
                        [item.x, item.y],
                        [item.x + item.w - 20, item.y + 4],
                        [item.x + item.w, item.y + item.h + 9],
                        [item.x + 12, item.y + item.h]
                    ],
                    "#655F50",
                    "#34372F"
                );

                drawLine(
                    target,
                    item.x + 40,
                    item.y + 3,
                    item.x + 60,
                    item.y + item.h,
                    "#302F29",
                    2
                );
            }

            if (item.type === "wallFragment") {
                drawPolygon(
                    target,
                    [
                        [item.x, item.y + 5],
                        [item.x + 25, item.y],
                        [item.x + item.w, item.y + 4],
                        [item.x + item.w - 12, item.y + item.h],
                        [item.x + 8, item.y + item.h]
                    ],
                    "#827B68",
                    "#44453D"
                );
            }

            target.restore();
        }
    }

    // ==================================================
    // 13. ENVIRONMENTAL DECORATIONS
    // ==================================================

    function generateDecorations() {
        decorations = [
            {
                type: "warning",
                x: 80,
                y: 115,
                text: "CAUTION"
            },
            {
                type: "wallPanel",
                x: 855,
                y: 78
            },
            {
                type: "emergencyLight",
                x: 550,
                y: 49
            },
            {
                type: "pipe",
                x: 260,
                y: 43
            },
            {
                type: "pipe",
                x: 740,
                y: 578
            }
        ];
    }

    function drawDecorations(target) {
        for (const item of decorations) {
            target.save();

            if (item.type === "warning") {
                target.fillStyle = "#A83F36";

                target.fillRect(
                    item.x,
                    item.y,
                    70,
                    22
                );

                target.fillStyle = "#E8DFCB";

                target.font = "bold 9px Arial";
                target.fillText(
                    item.text,
                    item.x + 10,
                    item.y + 15
                );
            }

            if (item.type === "wallPanel") {
                target.fillStyle = "#48483C";

                target.fillRect(
                    item.x,
                    item.y,
                    65,
                    42
                );

                target.strokeStyle = "#958A70";
                target.lineWidth = 2;

                target.strokeRect(
                    item.x,
                    item.y,
                    65,
                    42
                );

                target.fillStyle = "#A83F36";

                target.fillRect(
                    item.x + 9,
                    item.y + 10,
                    12,
                    7
                );

                target.fillStyle = "#A6A087";

                target.fillRect(
                    item.x + 30,
                    item.y + 10,
                    24,
                    4
                );

                target.fillRect(
                    item.x + 30,
                    item.y + 20,
                    17,
                    4
                );
            }

            if (item.type === "emergencyLight") {
                target.fillStyle = "#55463B";

                target.fillRect(
                    item.x,
                    item.y,
                    46,
                    10
                );

                target.fillStyle = "#A83F36";

                target.fillRect(
                    item.x + 5,
                    item.y + 2,
                    36,
                    5
                );
            }

            if (item.type === "pipe") {
                target.strokeStyle = "#6B6C5F";
                target.lineWidth = 5;

                target.beginPath();
                target.moveTo(item.x, item.y);
                target.lineTo(item.x + 85, item.y);
                target.stroke();

                target.strokeStyle = "#B0A58A";
                target.lineWidth = 1;

                target.beginPath();
                target.moveTo(item.x, item.y - 2);
                target.lineTo(item.x + 85, item.y - 2);
                target.stroke();
            }

            target.restore();
        }
    }

    // ==================================================
    // 14. ENVIRONMENT COLLISION DATA
    // ==================================================

    function rebuildCollisionData() {
        obstacles = [];

        // Preserve the original level obstacle data.
        const config = levels[currentLevel];

        for (const item of config.obstacles) {
            obstacles.push({
                x: item.x,
                y: item.y,
                w: item.w,
                h: item.h,
                category: "rubble",
                blocking: true
            });
        }

        // Furniture intended to block movement.
        for (const item of furniture) {
            if (!item.blocking) continue;

            obstacles.push({
                x: item.x,
                y: item.y,
                w: item.w,
                h: item.h,
                category: "furniture",
                blocking: true
            });
        }

        // Structural pillars.
        for (const item of structuralElements) {
            if (item.type !== "pillar") continue;

            obstacles.push({
                x: item.x,
                y: item.y,
                w: item.w,
                h: item.h,
                category: "structure",
                blocking: true
            });
        }
    }

    // ==================================================
    // 15. STATIC ENVIRONMENT CACHE
    // ==================================================

    function buildEnvironment() {
        random = createRandom(979 + currentLevel * 100);

        generateFloorDetails();
        generateDoorways();
        generateFurniture();
        generateRubble();
        generateStructuralElements();
        generateDecorations();

        rebuildCollisionData();

        const target = environmentCtx;

        target.clearRect(0, 0, WIDTH, HEIGHT);

        // Rendering order:
        // Floor -> structural environment -> walls ->
        // doorways -> furniture -> rubble -> decorations.

        drawFloorTexture(target);
        drawStructuralElements(target);
        drawWalls(target);
        drawDoorways(target);
        drawFurniture(target);
        drawRubble(target);
        drawDecorations(target);

        // Soft environmental edge shading.
        const vignette = target.createRadialGradient(
            WIDTH / 2,
            HEIGHT / 2,
            150,
            WIDTH / 2,
            HEIGHT / 2,
            600
        );

        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(15,17,13,0.36)");

        target.fillStyle = vignette;
        target.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // ==================================================
    // 16. DYNAMIC ENVIRONMENT
    // ==================================================

    function createDustParticles() {
        dustParticles = [];

        for (let i = 0; i < 24; i++) {
            dustParticles.push({
                x: randomBetween(WALL, WIDTH - WALL),
                y: randomBetween(WALL, HEIGHT - WALL),

                radius: randomBetween(0.8, 2),

                speedX: randomBetween(-4, 5),
                speedY: randomBetween(-3, 3),

                alpha: randomBetween(0.08, 0.25),

                phase: randomBetween(0, Math.PI * 2)
            });
        }
    }

    function updateEnvironment(deltaTime) {
        if (gameState !== "playing") return;

        // Controlled ambient lighting movement.
        ambientFlicker += deltaTime;

        // Dust particle movement.
        for (const particle of dustParticles) {
            particle.x += particle.speedX * deltaTime;
            particle.y += particle.speedY * deltaTime;

            particle.phase += deltaTime * 0.8;

            if (particle.x < WALL || particle.x > WIDTH - WALL) {
                particle.speedX *= -1;
                particle.x = clamp(
                    particle.x,
                    WALL,
                    WIDTH - WALL
                );
            }

            if (particle.y < WALL || particle.y > HEIGHT - WALL) {
                particle.speedY *= -1;
                particle.y = clamp(
                    particle.y,
                    WALL,
                    HEIGHT - WALL
                );
            }
        }
    }

    function drawDynamicEnvironment(target) {
        // Dust.
        for (const particle of dustParticles) {
            const alpha =
                particle.alpha *
                (0.7 + Math.sin(particle.phase) * 0.3);

            target.fillStyle =
                `rgba(222,211,183,${alpha})`;

            target.beginPath();

            target.arc(
                particle.x,
                particle.y,
                particle.radius,
                0,
                Math.PI * 2
            );

            target.fill();
        }

        // Subtle emergency light flicker.
        const flicker =
            0.025 +
            Math.abs(Math.sin(ambientFlicker * 1.6)) * 0.018;

        target.fillStyle =
            `rgba(168,63,54,${flicker})`;

        target.fillRect(
            520,
            WALL,
            85,
            45
        );

        // Unstable structure warning in Level 2.
        if (currentLevel === 1) {
            const warningAlpha =
                0.025 +
                Math.abs(Math.sin(levelElapsed * 1.5)) * 0.025;

            target.fillStyle =
                `rgba(168,63,54,${warningAlpha})`;

            target.fillRect(
                WIDTH - 75,
                70,
                35,
                140
            );
        }
    }

    // ==================================================
    // 17. LEVEL 2 MOVING GEOMETRY
    // ==================================================

    function initializeGeometry() {
        const config = levels[currentLevel];

        geometry = config.obstacles.map((item, index) => ({
            baseX: item.x,
            baseY: item.y,

            amplitude: 0,
            speed: 0,

            phase: index * 1.2
        }));

        if (config.moving) {
            geometry[0].amplitude = 35;
            geometry[0].speed = 1.1;

            geometry[1].amplitude = 26;
            geometry[1].speed = 1.35;

            geometry[2].amplitude = 18;
            geometry[2].speed = 0.9;
        }
    }

    function updateGeometry() {
        if (!levels[currentLevel].moving) return;

        geometry.forEach((item, index) => {
            const obstacle = obstacles[index];

            if (!obstacle || obstacle.category !== "rubble") {
                return;
            }

            const oldX = obstacle.x;
            const oldY = obstacle.y;

            const nextX =
                item.baseX +
                Math.sin(levelElapsed * item.speed + item.phase) *
                item.amplitude;

            const nextY =
                item.baseY +
                Math.cos(levelElapsed * item.speed * 0.7 + item.phase) *
                (item.amplitude * 0.3);

            obstacle.x = nextX;
            obstacle.y = nextY;

            // Prevent moving geometry from overlapping player.
            if (rectanglesOverlap(playerRect(), obstacle)) {
                obstacle.x = oldX;
                obstacle.y = oldY;
            }
        });
    }

    function drawMovingGeometry(target) {
        if (!levels[currentLevel].moving) return;

        for (const obstacle of obstacles) {
            if (obstacle.category !== "rubble") continue;

            target.save();

            target.fillStyle = "rgba(20,20,17,0.2)";

            target.fillRect(
                obstacle.x + 5,
                obstacle.y + obstacle.h + 4,
                obstacle.w,
                7
            );

            target.fillStyle = "#756F60";

            target.fillRect(
                obstacle.x,
                obstacle.y,
                obstacle.w,
                obstacle.h
            );

            target.strokeStyle = "#A39A82";
            target.lineWidth = 2;

            target.strokeRect(
                obstacle.x,
                obstacle.y,
                obstacle.w,
                obstacle.h
            );

            drawLine(
                target,
                obstacle.x + 9,
                obstacle.y + 8,
                obstacle.x + obstacle.w - 10,
                obstacle.y + obstacle.h - 8,
                "#494A40",
                2
            );

            target.restore();
        }
    }

    // ==================================================
    // 18. COLLISION HELPERS
    // ==================================================

    function rectanglesOverlap(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    function distanceBetween(x1, y1, x2, y2) {
        return Math.hypot(x2 - x1, y2 - y1);
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function playerRect(x = player.x, y = player.y) {
        return {
            x: x - player.size / 2,
            y: y - player.size / 2,
            w: player.size,
            h: player.size
        };
    }

    function collidesWithWorld(x, y) {
        const rect = playerRect(x, y);

        if (
            rect.x < WALL ||
            rect.y < WALL ||
            rect.x + rect.w > WIDTH - WALL ||
            rect.y + rect.h > HEIGHT - WALL
        ) {
            return true;
        }

        for (const obstacle of obstacles) {
            if (!obstacle.blocking) continue;

            if (rectanglesOverlap(rect, obstacle)) {
                return true;
            }
        }

        return false;
    }

    // ==================================================
    // 19. PLAYER MOVEMENT
    // ==================================================

    function movePlayer(dx, dy) {
        const nextX = player.x + dx;
        const nextY = player.y + dy;

        // Independent axis collision resolution.
        if (!collidesWithWorld(nextX, player.y)) {
            player.x = nextX;
        }

        if (!collidesWithWorld(player.x, nextY)) {
            player.y = nextY;
        }
    }

    function handleMovement(deltaTime) {
        let dx = 0;
        let dy = 0;

        if (keys.ArrowLeft || keys.a) dx -= 1;
        if (keys.ArrowRight || keys.d) dx += 1;
        if (keys.ArrowUp || keys.w) dy -= 1;
        if (keys.ArrowDown || keys.s) dy += 1;

        if (dx === 0 && dy === 0) return;

        const length = Math.hypot(dx, dy);

        dx /= length;
        dy /= length;

        if (Math.abs(dx) > Math.abs(dy)) {
            player.direction = dx > 0 ? "right" : "left";
        } else {
            player.direction = dy > 0 ? "down" : "up";
        }

        const movement = player.speed * deltaTime;

        movePlayer(
            dx * movement,
            dy * movement
        );
    }

    // ==================================================
    // 20. SURVIVOR SEARCH
    // ==================================================

    function getNearestSurvivor() {
        let nearest = null;
        let nearestDistance = Infinity;

        for (const survivor of survivors) {
            if (survivor.found) continue;

            const distance = distanceBetween(
                player.x,
                player.y,
                survivor.x,
                survivor.y
            );

            if (distance < nearestDistance) {
                nearest = survivor;
                nearestDistance = distance;
            }
        }

        return {
            survivor: nearest,
            distance: nearestDistance
        };
    }

    function investigate() {
        if (gameState !== "playing") return;

        const result = getNearestSurvivor();

        if (
            result.survivor &&
            result.distance <= INTERACTION_DISTANCE
        ) {
            result.survivor.found = true;

            score += 100;

            setMessage(
                "SURVIVOR " +
                result.survivor.id +
                " LOCATED AND RESCUED! +100 POINTS"
            );

            updateHUD();

            if (survivors.every(item => item.found)) {
                completeLevel();
            }

            return;
        }

        if (result.survivor) {
            setMessage("MOVE CLOSER TO THE SEARCH AREA");
        } else {
            setMessage("ALL SURVIVORS HAVE BEEN RESCUED");
        }
    }

    // ==================================================
    // 21. DRAW SURVIVORS
    // ==================================================

    function drawSurvivors(target, deltaTime) {
        searchPulse += deltaTime * 3;

        for (const survivor of survivors) {
            if (survivor.found) {
                target.fillStyle = "rgba(130,170,113,0.16)";

                target.beginPath();

                target.arc(
                    survivor.x,
                    survivor.y,
                    22,
                    0,
                    Math.PI * 2
                );

                target.fill();

                target.fillStyle = "#A8BB8C";
                target.font = "bold 20px Arial";
                target.textAlign = "center";

                target.fillText(
                    "✓",
                    survivor.x,
                    survivor.y + 7
                );

                target.textAlign = "left";

                continue;
            }

            // Existing survivor markers remain unchanged.
            const pulse =
                13 +
                Math.sin(searchPulse + survivor.pulse) * 4;

            target.strokeStyle = "rgba(213,184,121,0.65)";
            target.lineWidth = 2;

            target.beginPath();

            target.arc(
                survivor.x,
                survivor.y,
                pulse,
                0,
                Math.PI * 2
            );

            target.stroke();

            target.fillStyle = "rgba(213,184,121,0.13)";

            target.beginPath();

            target.arc(
                survivor.x,
                survivor.y,
                22,
                0,
                Math.PI * 2
            );

            target.fill();

            target.fillStyle = COLORS.sandstone;

            target.beginPath();

            target.arc(
                survivor.x,
                survivor.y,
                8,
                0,
                Math.PI * 2
            );

            target.fill();

            target.fillStyle = COLORS.charcoal;
            target.font = "bold 10px Arial";
            target.textAlign = "center";

            target.fillText(
                "?",
                survivor.x,
                survivor.y + 4
            );

            target.textAlign = "left";
        }
    }

    // ==================================================
    // 22. DRAW PLAYER
    // ==================================================

    function drawPlayer(target) {
        const x = player.x;
        const y = player.y;

        // Ground shadow.
        drawShadow(
            target,
            x,
            y + 14,
            16,
            6,
            0.38
        );

        // Responder body.
        target.fillStyle = "#777D55";

        target.fillRect(
            x - 11,
            y - 12,
            22,
            24
        );

        target.strokeStyle = "#D5B879";
        target.lineWidth = 2;

        target.strokeRect(
            x - 11,
            y - 12,
            22,
            24
        );

        // Helmet.
        target.fillStyle = "#B89A58";

        target.beginPath();

        target.arc(
            x,
            y - 11,
            10,
            Math.PI,
            0
        );

        target.fill();

        // Direction.
        target.fillStyle = "#292B27";

        let eyeX = x;
        let eyeY = y;

        if (player.direction === "right") eyeX += 5;
        if (player.direction === "left") eyeX -= 5;
        if (player.direction === "up") eyeY -= 4;
        if (player.direction === "down") eyeY += 4;

        target.beginPath();

        target.arc(
            eyeX,
            eyeY,
            2.5,
            0,
            Math.PI * 2
        );

        target.fill();
    }

    // ==================================================
    // 23. INTERACTION PROMPT
    // ==================================================

    function drawInteractionPrompt(target) {
        const result = getNearestSurvivor();

        if (
            !result.survivor ||
            result.distance > INTERACTION_DISTANCE
        ) {
            return;
        }

        const x = player.x;
        const y = player.y - 40;

        target.fillStyle = "#292B27";

        target.fillRect(
            x - 65,
            y - 17,
            130,
            25
        );

        target.strokeStyle = COLORS.sandstone;
        target.strokeRect(
            x - 65,
            y - 17,
            130,
            25
        );

        target.fillStyle = COLORS.ivory;
        target.font = "bold 11px Arial";
        target.textAlign = "center";

        target.fillText(
            "[ E ] INVESTIGATE",
            x,
            y
        );

        target.textAlign = "left";
    }

    // ==================================================
    // 24. LEVEL INFORMATION
    // ==================================================

    function drawLevelInformation(target) {
        target.fillStyle = "rgba(29,31,25,0.85)";

        target.fillRect(
            55,
            77,
            205,
            29
        );

        target.fillStyle = COLORS.ivory;
        target.font = "bold 12px Arial";

        target.fillText(
            levels[currentLevel].name +
            " | " +
            levels[currentLevel].hazard,
            67,
            96
        );
    }

    // ==================================================
    // 25. HUD
    // ==================================================

    function updateHUD() {
        const rescued = survivors.filter(
            item => item.found
        ).length;

        ui.level.textContent =
            String(currentLevel + 1).padStart(2, "0") +
            " / 02";

        ui.survivors.textContent =
            rescued + " / " + survivors.length;

        ui.score.textContent =
            String(score).padStart(4, "0");

        ui.timer.textContent = formatTime(timeLeft);

        ui.hazard.textContent =
            levels[currentLevel].moving
                ? "UNSTABLE"
                : "STABLE";

        ui.hazard.style.color =
            levels[currentLevel].moving
                ? COLORS.emergencyRed
                : "#A8BB8C";
    }

    function formatTime(seconds) {
        const safeSeconds = Math.max(
            0,
            Math.ceil(seconds)
        );

        const minutes = Math.floor(safeSeconds / 60);
        const secs = safeSeconds % 60;

        return (
            String(minutes).padStart(2, "0") +
            ":" +
            String(secs).padStart(2, "0")
        );
    }

    function setMessage(message) {
        ui.message.textContent = message;
    }

    // ==================================================
    // 26. LEVEL INITIALIZATION
    // ==================================================

    function loadLevel(index) {
        currentLevel = index;

        const config = levels[currentLevel];

        player = {
            x: 85,
            y: 105,
            size: PLAYER_SIZE,
            speed: PLAYER_SPEED,
            direction: "right"
        };

        survivors = config.survivors.map((item, index) => ({
            id: index + 1,
            x: item.x,
            y: item.y,
            found: false,
            pulse: index * 1.5
        }));

        levelElapsed = 0;
        timeLeft = config.duration;

        searchPulse = 0;
        shakeAmount = 0;
        ambientFlicker = 0;

        // Generate static environment.
        buildEnvironment();

        // Prepare moving geometry.
        initializeGeometry();

        // Generate controlled dust.
        createDustParticles();

        // Reset movement input.
        Object.keys(keys).forEach(key => {
            keys[key] = false;
        });

        updateHUD();

        ui.mission.textContent = config.objective;

        setMessage(
            currentLevel === 0
                ? "TRAINING AREA READY — FIND THE SURVIVORS"
                : "WARNING — STRUCTURES ARE BECOMING UNSTABLE"
        );
    }

    // ==================================================
    // 27. GAME PROGRESSION
    // ==================================================

    function completeLevel() {
        if (currentLevel === 0) {
            gameState = "levelComplete";

            showOverlay(
                "LEVEL 01 COMPLETE",
                "TRAINING SUCCESSFUL",
                "All survivors have been located and rescued. Prepare for the unstable second level.",
                "CONTINUE TO LEVEL 02",
                "✓"
            );

            setMessage(
                "LEVEL 01 COMPLETE — MISSION PROGRESS SAVED"
            );

        } else {
            gameState = "won";

            score += Math.ceil(timeLeft) * 5;

            updateHUD();

            showOverlay(
                "MISSION COMPLETE",
                "EMERGENCY RESPONSE SUCCESSFUL",
                "Every survivor has been located and rescued. Both earthquake response levels completed. Final score: " + score,
                "PLAY AGAIN",
                "★"
            );

            setMessage(
                "MISSION SUCCESSFUL — ALL SURVIVORS RESCUED"
            );
        }
    }

    function startLevelTwo() {
        score += Math.ceil(timeLeft) * 5;

        loadLevel(1);

        gameState = "playing";

        hideOverlay();

        lastFrame = performance.now();

        setMessage(
            "LEVEL 02 — WATCH THE SHIFTING STRUCTURES"
        );
    }

    // ==================================================
    // 28. GAME OVER
    // ==================================================

    function loseGame() {
        if (gameState !== "playing") return;

        gameState = "lost";

        setMessage("TIME EXPIRED — MISSION FAILED");

        showOverlay(
            "MISSION FAILED",
            "TIME LIMIT REACHED",
            "The mission timer has expired. Restart the mission to try again.",
            "RETRY MISSION",
            "!"
        );
    }

    // ==================================================
    // 29. PAUSE AND RESUME
    // ==================================================

    function togglePause() {
        if (gameState === "playing") {
            gameState = "paused";

            Object.keys(keys).forEach(key => {
                keys[key] = false;
            });

            showOverlay(
                "MISSION PAUSED",
                "RESPONSE TEMPORARILY SUSPENDED",
                "Your mission progress is preserved. Resume when ready.",
                "RESUME MISSION",
                "Ⅱ"
            );

            setMessage("MISSION PAUSED");

        } else if (gameState === "paused") {
            gameState = "playing";

            hideOverlay();

            lastFrame = performance.now();

            setMessage("MISSION RESUMED");
        }
    }

    // ==================================================
    // 30. OVERLAY
    // ==================================================

    function showOverlay(
        title,
        kicker,
        description,
        buttonText,
        symbol
    ) {
        ui.overlayTitle.textContent = title;
        ui.overlayKicker.textContent = kicker;
        ui.overlayDescription.textContent = description;
        ui.mainButton.textContent = buttonText;
        ui.overlaySymbol.textContent = symbol;

        ui.overlay.classList.remove("hidden");
    }

    function hideOverlay() {
        ui.overlay.classList.add("hidden");
    }

    // ==================================================
    // 31. START AND RESTART
    // ==================================================

    function startMission() {
        score = 0;

        loadLevel(0);

        gameState = "playing";

        hideOverlay();

        lastFrame = performance.now();

        setMessage(
            "LEVEL 01 STARTED — LOCATE THE SURVIVORS"
        );
    }

    function restartMission() {
        startMission();
    }

    // ==================================================
    // 32. UPDATE
    // ==================================================

    function update(deltaTime) {
        if (gameState !== "playing") return;

        levelElapsed += deltaTime;

        timeLeft -= deltaTime;

        if (timeLeft <= 0) {
            timeLeft = 0;

            updateHUD();

            loseGame();

            return;
        }

        handleMovement(deltaTime);

        updateGeometry();

        updateEnvironment(deltaTime);

        updateHUD();
    }

    // ==================================================
    // 33. RENDERING
    // ==================================================

    function render(deltaTime) {
        ctx.clearRect(0, 0, WIDTH, HEIGHT);

        ctx.save();

        // Restrained earthquake movement.
        if (
            currentLevel === 1 &&
            gameState === "playing"
        ) {
            shakeAmount =
                Math.sin(levelElapsed * 8) * 0.7;

            ctx.translate(
                shakeAmount,
                shakeAmount * 0.4
            );
        }

        // 1. Cached building environment.
        ctx.drawImage(
            environmentCanvas,
            0,
            0
        );

        // 2. Moving environmental geometry.
        drawMovingGeometry(ctx);

        // 3. Dynamic ambient environmental effects.
        if (gameState === "playing") {
            drawDynamicEnvironment(ctx);
        }

        // 4. Level identification.
        drawLevelInformation(ctx);

        // 5. Survivor locations.
        drawSurvivors(ctx, deltaTime);

        // 6. Player.
        drawPlayer(ctx);

        // 7. Interaction prompts.
        drawInteractionPrompt(ctx);

        ctx.restore();
    }

    // ==================================================
    // 34. MAIN GAME LOOP
    // ==================================================

    function gameLoop(timestamp) {
        if (gameState === "playing") {
            let deltaTime =
                (timestamp - lastFrame) / 1000;

            deltaTime = Math.min(
                Math.max(deltaTime, 0),
                0.05
            );

            lastFrame = timestamp;

            update(deltaTime);

            render(deltaTime);

        } else {
            lastFrame = timestamp;

            // Static environment remains visible.
            // Environmental animations do not advance.
            render(0);
        }

        animationId = requestAnimationFrame(gameLoop);
    }

    // ==================================================
    // 35. KEYBOARD INPUT
    // ==================================================

    const movementKeys = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "w",
        "a",
        "s",
        "d"
    ];

    window.addEventListener("keydown", event => {
        const key = event.key;

        if (movementKeys.includes(key)) {
            event.preventDefault();

            if (gameState === "playing") {
                keys[key] = true;
            }
        }

        if (
            key.toLowerCase() === "e" &&
            !event.repeat
        ) {
            event.preventDefault();

            investigate();
        }

        if (
            key === "Escape" &&
            !event.repeat
        ) {
            togglePause();
        }
    });

    window.addEventListener("keyup", event => {
        keys[event.key] = false;
    });

    window.addEventListener("blur", () => {
        Object.keys(keys).forEach(key => {
            keys[key] = false;
        });
    });

    // ==================================================
    // 36. BUTTON EVENTS
    // ==================================================

    ui.mainButton.addEventListener("click", () => {
        if (gameState === "levelComplete") {
            startLevelTwo();

        } else if (gameState === "paused") {
            togglePause();

        } else {
            startMission();
        }
    });

    ui.pauseButton.addEventListener("click", () => {
        togglePause();
    });

    ui.restartButton.addEventListener("click", () => {
        restartMission();
    });

    // ==================================================
    // 37. INITIALIZATION
    // ==================================================

    function initializeGame() {
        loadLevel(0);

        gameState = "menu";

        showOverlay(
            "EARTHQUAKE RESPONSE",
            "EMERGENCY RESPONSE UNIT",
            "Locate survivors while structures become unstable. Learn the controls in Level 1 and master the shifting environment in Level 2.",
            "START MISSION",
            "✚"
        );

        render(0);

        if (animationId === null) {
            animationId = requestAnimationFrame(gameLoop);
        }

        setMessage(
            "SYSTEM READY — WAITING FOR MISSION START"
        );
    }

    initializeGame();

})();
