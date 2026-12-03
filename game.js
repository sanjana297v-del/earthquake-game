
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
