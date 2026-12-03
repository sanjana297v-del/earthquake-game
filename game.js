"use strict";

/*
 * ================================================================
 * QUAKE RESCUE — 72 SECONDS
 * PHASE 1
 *
 * Architecture:
 *
 * Game
 *  ├── State Management
 *  ├── Input System
 *  ├── Timer System
 *  ├── Canvas Renderer
 *  ├── Environment Renderer
 *  ├── Player Renderer
 *  └── HUD Manager
 *
 * The structure is intentionally modular so future phases can add:
 * survivors, collision, debris interaction, earthquakes, levels,
 * rescue animations, hazards and scoring without rewriting the base.
 * ================================================================
 */


/* ================================================================
   DOM REFERENCES
================================================================ */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

const titleOverlay = document.getElementById("titleOverlay");

const timerDisplay = document.getElementById("timerDisplay");
const timerProgress = document.getElementById("timerProgress");

const scoreDisplay = document.getElementById("scoreDisplay");
const survivorDisplay = document.getElementById("survivorDisplay");

const levelDisplay = document.getElementById("levelDisplay");
const missionStatus = document.getElementById("missionStatus");

const timerStatus = document.getElementById("timerStatus");
const structuralStatus = document.getElementById("structuralStatus");

const emergencyFeed = document.getElementById("emergencyFeed");


/* ================================================================
   CANVAS CONFIGURATION
================================================================ */

const WORLD = {
    width: 960,
    height: 600
};

const PLAYER = {
    x: 130,
    y: 470,
    width: 28,
    height: 44,
    speed: 185
};


/* ================================================================
   GAME STATE
================================================================ */

const GameState = {
    phase: "TITLE",
    running: false,

    level: 1,

    score: 0,

    survivorsFound: 0,
    survivorsTotal: 3,

    timeLimit: 72,
    timeRemaining: 72,

    lastFrameTime: 0,

    elapsed: 0,

    shakeAmount: 0
};


/* ================================================================
   INPUT SYSTEM
================================================================ */

const Input = {
    keys: new Set(),

    init() {

        window.addEventListener("keydown", (event) => {

            const key = event.key.toLowerCase();

            if (
                ["w", "a", "s", "d", " ", "arrowup", "arrowdown", "arrowleft", "arrowright"]
                    .includes(key)
            ) {
                event.preventDefault();
            }

            this.keys.add(key);
        });

        window.addEventListener("keyup", (event) => {

            this.keys.delete(event.key.toLowerCase());
        });
    },

    isPressed(key) {
        return this.keys.has(key);
    }
};


/* ================================================================
   PLAYER SYSTEM
================================================================ */

const Player = {

    x: PLAYER.x,
    y: PLAYER.y,

    width: PLAYER.width,
    height: PLAYER.height,

    speed: PLAYER.speed,

    reset() {

        this.x = PLAYER.x;
        this.y = PLAYER.y;
    },

    update(deltaTime) {

        if (!GameState.running) {
            return;
        }

        let horizontal = 0;
        let vertical = 0;

        if (
            Input.isPressed("a") ||
            Input.isPressed("arrowleft")
        ) {
            horizontal -= 1;
        }

        if (
            Input.isPressed("d") ||
            Input.isPressed("arrowright")
        ) {
            horizontal += 1;
        }

        if (
            Input.isPressed("w") ||
            Input.isPressed("arrowup")
        ) {
            vertical -= 1;
        }

        if (
            Input.isPressed("s") ||
            Input.isPressed("arrowdown")
        ) {
            vertical += 1;
        }

        if (horizontal !== 0 || vertical !== 0) {

            const magnitude = Math.sqrt(
                horizontal * horizontal +
                vertical * vertical
            );

            horizontal /= magnitude;
            vertical /= magnitude;

            this.x += horizontal * this.speed * deltaTime;
            this.y += vertical * this.speed * deltaTime;
        }

        this.clampToWorld();
    },

    clampToWorld() {

        const margin = 20;

        this.x = Math.max(
            margin,
            Math.min(
                WORLD.width - this.width - margin,
                this.x
            )
        );

        this.y = Math.max(
            55,
            Math.min(
                WORLD.height - this.height - 25,
                this.y
            )
        );
    },

    draw() {

        const x = this.x;
        const y = this.y;

        ctx.save();

        /*
         * Shadow
         */
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";

        ctx.beginPath();

        ctx.ellipse(
            x + this.width / 2,
            y + this.height + 4,
            19,
            5,
            0,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /*
         * Legs
         */
        ctx.fillStyle = "#1b2229";

        ctx.fillRect(
            x + 7,
            y + 29,
            6,
            14
        );

        ctx.fillRect(
            x + 16,
            y + 29,
            6,
            14
        );


        /*
         * Boots
         */
        ctx.fillStyle = "#090c0f";

        ctx.fillRect(
            x + 5,
            y + 41,
            9,
            4
        );

        ctx.fillRect(
            x + 15,
            y + 41,
            9,
            4
        );


        /*
         * Rescue uniform
         */
        ctx.fillStyle = "#d6632b";

        roundedRect(
            ctx,
            x + 4,
            y + 17,
            20,
            17,
            4
        );

        ctx.fill();


        /*
         * Reflective strip
         */
        ctx.fillStyle = "#f7d28a";

        ctx.fillRect(
            x + 4,
            y + 23,
            20,
            3
        );


        /*
         * Head
         */
        ctx.fillStyle = "#c98b68";

        ctx.beginPath();

        ctx.arc(
            x + 14,
            y + 11,
            9,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /*
         * Helmet
         */
        ctx.fillStyle = "#f08a35";

        ctx.beginPath();

        ctx.arc(
            x + 14,
            y + 9,
            10,
            Math.PI,
            Math.PI * 2
        );

        ctx.fill();

        ctx.fillRect(
            x + 4,
            y + 8,
            20,
            4
        );


        /*
         * Helmet light
         */
        ctx.fillStyle = "#f8d477";

        ctx.beginPath();

        ctx.arc(
            x + 14,
            y + 3,
            2.3,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /*
         * Rescue emblem
         */
        ctx.strokeStyle = "#f5f7f8";
        ctx.lineWidth = 1.3;

        ctx.beginPath();

        ctx.moveTo(x + 14, y + 27);
        ctx.lineTo(x + 14, y + 32);

        ctx.moveTo(x + 11.5, y + 29.5);
        ctx.lineTo(x + 16.5, y + 29.5);

        ctx.stroke();


        /*
         * Radio
         */
        ctx.fillStyle = "#202830";

        ctx.fillRect(
            x + 22,
            y + 19,
            4,
            8
        );

        ctx.strokeStyle = "#626d77";
        ctx.lineWidth = 1;

        ctx.beginPath();

        ctx.moveTo(x + 24, y + 19);
        ctx.lineTo(x + 26, y + 14);

        ctx.stroke();

        ctx.restore();
    }
};


/* ================================================================
   ENVIRONMENT DATA
================================================================ */

const Environment = {

    cracks: [
        {
            x: 110,
            y: 150,
            length: 115,
            angle: 0.12
        },

        {
            x: 560,
            y: 92,
            length: 150,
            angle: -0.15
        },

        {
            x: 750,
            y: 420,
            length: 120,
            angle: 0.18
        },

        {
            x: 360,
            y: 450,
            length: 95,
            angle: -0.3
        }
    ],

    debris: [
        {
            x: 245,
            y: 510,
            width: 42,
            height: 20,
            rotation: 0.2
        },

        {
            x: 315,
            y: 180,
            width: 25,
            height: 18,
            rotation: -0.3
        },

        {
            x: 700,
            y: 300,
            width: 50,
            height: 20,
            rotation: 0.15
        },

        {
            x: 580,
            y: 500,
            width: 38,
            height: 24,
            rotation: -0.15
        },

        {
            x: 180,
            y: 290,
            width: 30,
            height: 18,
            rotation: 0.3
        }
    ],

    walls: [
        {
            x: 65,
            y: 95,
            width: 7,
            height: 450
        },

        {
            x: 890,
            y: 95,
            width: 7,
            height: 450
        },

        {
            x: 65,
            y: 95,
            width: 832,
            height: 7
        }
    ],

    draw() {

        this.drawFloor();
        this.drawWalls();
        this.drawStructuralColumns();
        this.drawCracks();
        this.drawDebris();
        this.drawEmergencySigns();
        this.drawExitDoor();
        this.drawBackgroundDetails();
    },

    drawFloor() {

        ctx.fillStyle = "#151a20";

        ctx.fillRect(
            0,
            0,
            WORLD.width,
            WORLD.height
        );


        /*
         * Floor grid
         */
        ctx.strokeStyle = "rgba(255, 255, 255, 0.025)";
        ctx.lineWidth = 1;

        for (let x = 0; x <= WORLD.width; x += 32) {

            ctx.beginPath();

            ctx.moveTo(x, 40);
            ctx.lineTo(x, WORLD.height);

            ctx.stroke();
        }

        for (let y = 40; y <= WORLD.height; y += 32) {

            ctx.beginPath();

            ctx.moveTo(0, y);
            ctx.lineTo(WORLD.width, y);

            ctx.stroke();
        }


        /*
         * Ground zones
         */
        ctx.fillStyle = "rgba(255, 107, 36, 0.018)";

        ctx.fillRect(
            72,
            103,
            818,
            100
        );

        ctx.fillStyle = "rgba(255, 107, 36, 0.012)";

        ctx.fillRect(
            72,
            390,
            818,
            145
        );


        /*
         * Horizontal structural lines
         */
        ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";

        [210, 350, 470].forEach((y) => {

            ctx.beginPath();

            ctx.moveTo(72, y);
            ctx.lineTo(888, y);

            ctx.stroke();
        });
    },

    drawWalls() {

        ctx.fillStyle = "#242b32";

        this.walls.forEach((wall) => {

            ctx.fillRect(
                wall.x,
                wall.y,
                wall.width,
                wall.height
            );

            ctx.strokeStyle = "rgba(255, 107, 36, 0.18)";
            ctx.strokeRect(
                wall.x,
                wall.y,
                wall.width,
                wall.height
            );
        });


        /*
         * Damaged wall blocks
         */
        ctx.fillStyle = "#1b2127";

        ctx.fillRect(72, 104, 32, 8);
        ctx.fillRect(860, 104, 28, 8);
        ctx.fillRect(72, 525, 40, 10);
        ctx.fillRect(850, 520, 38, 15);
    },

    drawStructuralColumns() {

        const columns = [
            { x: 150, y: 103, h: 425 },
            { x: 430, y: 103, h: 425 },
            { x: 720, y: 103, h: 425 }
        ];

        columns.forEach((column) => {

            ctx.fillStyle = "#20272e";

            ctx.fillRect(
                column.x,
                column.y,
                15,
                column.h
            );

            ctx.fillStyle = "rgba(255, 107, 36, 0.12)";

            ctx.fillRect(
                column.x,
                column.y,
                2,
                column.h
            );

            ctx.fillStyle = "#2c343c";

            ctx.fillRect(
                column.x - 3,
                column.y + 3,
                21,
                8
            );

            ctx.fillRect(
                column.x - 3,
                column.y + column.h - 11,
                21,
                8
            );
        });
    },

    drawCracks() {

        ctx.strokeStyle = "rgba(125, 133, 139, 0.42)";
        ctx.lineWidth = 1.5;

        this.cracks.forEach((crack) => {

            ctx.save();

            ctx.translate(
                crack.x,
                crack.y
            );

            ctx.rotate(crack.angle);

            ctx.beginPath();

            ctx.moveTo(0, 0);

            ctx.lineTo(
                crack.length * 0.35,
                9
            );

            ctx.lineTo(
                crack.length * 0.58,
                -4
            );

            ctx.lineTo(
                crack.length,
                13
            );

            ctx.stroke();


            ctx.beginPath();

            ctx.moveTo(
                crack.length * 0.35,
                9
            );

            ctx.lineTo(
                crack.length * 0.28,
                27
            );

            ctx.stroke();


            ctx.beginPath();

            ctx.moveTo(
                crack.length * 0.58,
                -4
            );

            ctx.lineTo(
                crack.length * 0.68,
                -21
            );

            ctx.stroke();

            ctx.restore();
        });
    },

    drawDebris() {

        this.debris.forEach((piece) => {

            ctx.save();

            ctx.translate(
                piece.x + piece.width / 2,
                piece.y + piece.height / 2
            );

            ctx.rotate(piece.rotation);

            ctx.fillStyle = "#343b41";

            ctx.fillRect(
                -piece.width / 2,
                -piece.height / 2,
                piece.width,
                piece.height
            );

            ctx.strokeStyle = "#555e64";
            ctx.lineWidth = 1;

            ctx.strokeRect(
                -piece.width / 2,
                -piece.height / 2,
                piece.width,
                piece.height
            );

            ctx.fillStyle = "rgba(255, 107, 36, 0.12)";

            ctx.fillRect(
                -piece.width / 2 + 5,
                -piece.height / 2 + 4,
                piece.width * 0.25,
                2
            );

            ctx.restore();
        });
    },

    drawEmergencySigns() {

        const signs = [
            {
                x: 110,
                y: 125,
                label: "EXIT"
            },

            {
                x: 800,
                y: 135,
                label: "CAUTION"
            }
        ];

        signs.forEach((sign) => {

            const width = sign.label === "EXIT" ? 54 : 78;

            ctx.fillStyle = "rgba(7, 10, 12, 0.9)";

            ctx.fillRect(
                sign.x,
                sign.y,
                width,
                24
            );

            ctx.strokeStyle =
                sign.label === "EXIT"
                    ? "rgba(85, 217, 139, 0.7)"
                    : "rgba(255, 200, 87, 0.65)";

            ctx.strokeRect(
                sign.x,
                sign.y,
                width,
                24
            );

            ctx.fillStyle =
                sign.label === "EXIT"
                    ? "#55d98b"
                    : "#ffc857";

            ctx.font = "700 8px Arial";

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.fillText(
                sign.label,
                sign.x + width / 2,
                sign.y + 12
            );
        });
    },

    drawExitDoor() {

        const x = 805;
        const y = 445;
        const width = 55;
        const height = 83;

        ctx.fillStyle = "#0d1115";

        ctx.fillRect(
            x,
            y,
            width,
            height
        );

        ctx.strokeStyle = "#59636d";
        ctx.lineWidth = 2;

        ctx.strokeRect(
            x,
            y,
            width,
            height
        );

        ctx.fillStyle = "#26313a";

        ctx.fillRect(
            x + 8,
            y + 10,
            width - 16,
            27
        );

        ctx.fillStyle = "#55d98b";

        ctx.fillRect(
            x + 13,
            y + 48,
            7,
            3
        );

        ctx.fillStyle = "#89939c";

        ctx.font = "700 7px Arial";

        ctx.textAlign = "center";

        ctx.fillText(
            "EXIT",
            x + width / 2,
            y + 64
        );
    },

    drawBackgroundDetails() {

        /*
         * Cable
         */
        ctx.strokeStyle = "rgba(80, 88, 96, 0.5)";
        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(72, 180);

        ctx.bezierCurveTo(
            180,
            210,
            260,
            160,
            380,
            190
        );

        ctx.stroke();


        /*
         * Warning triangle
         */
        ctx.save();

        ctx.translate(760, 220);

        ctx.strokeStyle = "rgba(255, 107, 36, 0.35)";
        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(0, -20);
        ctx.lineTo(19, 15);
        ctx.lineTo(-19, 15);
        ctx.closePath();

        ctx.stroke();

        ctx.fillStyle = "rgba(255, 107, 36, 0.4)";

        ctx.font = "900 18px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText("!", 0, 4);

        ctx.restore();


        /*
         * Small structural labels
         */
        ctx.fillStyle = "rgba(150, 160, 170, 0.28)";
        ctx.font = "700 7px monospace";
        ctx.textAlign = "left";

        ctx.fillText(
            "STRUCTURAL ZONE A-01",
            91,
            565
        );

        ctx.fillText(
            "LOAD // 67%",
            730,
            565
        );
    }
};


/* ================================================================
   CANVAS RENDERER
================================================================ */

const Renderer = {

    resizeCanvas() {

        /*
         * The canvas maintains its logical 960x600 coordinate system.
         * CSS handles responsive display scaling.
         */
        canvas.width = WORLD.width;
        canvas.height = WORLD.height;
    },

    render() {

        ctx.clearRect(
            0,
            0,
            WORLD.width,
            WORLD.height
        );

        ctx.save();

        this.applyCameraShake();

        Environment.draw();
        Player.draw();

        this.drawAtmosphere();
        this.drawCrosshair();
        this.drawVignette();

        ctx.restore();
    },

    applyCameraShake() {

        if (GameState.shakeAmount <= 0) {
            return;
        }

        const amount = GameState.shakeAmount;

        const offsetX =
            (Math.random() - 0.5) * amount;

        const offsetY =
            (Math.random() - 0.5) * amount;

        ctx.translate(
            offsetX,
            offsetY
        );
    },

    drawAtmosphere() {

        /*
         * Light rays
         */
        const gradient = ctx.createLinearGradient(
            0,
            0,
            WORLD.width,
            WORLD.height
        );

        gradient.addColorStop(
            0,
            "rgba(255, 107, 36, 0.018)"
        );

        gradient.addColorStop(
            0.5,
            "rgba(0, 0, 0, 0)"
        );

        gradient.addColorStop(
            1,
            "rgba(255, 107, 36, 0.025)"
        );

        ctx.fillStyle = gradient;

        ctx.fillRect(
            0,
            0,
            WORLD.width,
            WORLD.height
        );


        /*
         * Floating dust particles
         */
        const time = GameState.elapsed;

        for (let i = 0; i < 22; i++) {

            const x =
                ((i * 173 + time * (4 + i % 3)) %
                    (WORLD.width + 40)) - 20;

            const y =
                (i * 97) % WORLD.height;

            const alpha =
                0.08 + ((i % 4) * 0.015);

            ctx.fillStyle =
                `rgba(190, 165, 140, ${alpha})`;

            ctx.fillRect(
                x,
                y,
                1,
                1
            );
        }
    },

    drawCrosshair() {

        /*
         * Small center targeting reticle.
         * This is intentionally subtle during Phase 1.
         */
        const cx = WORLD.width / 2;
        const cy = WORLD.height / 2;

        ctx.strokeStyle = "rgba(255, 107, 36, 0.10)";
        ctx.lineWidth = 1;

        ctx.beginPath();

        ctx.moveTo(cx - 12, cy);
        ctx.lineTo(cx - 5, cy);

        ctx.moveTo(cx + 5, cy);
        ctx.lineTo(cx + 12, cy);

        ctx.moveTo(cx, cy - 12);
        ctx.lineTo(cx, cy - 5);

        ctx.moveTo(cx, cy + 5);
        ctx.lineTo(cx, cy + 12);

        ctx.stroke();
    },

    drawVignette() {

        const gradient = ctx.createRadialGradient(
            WORLD.width / 2,
            WORLD.height / 2,
            180,
            WORLD.width / 2,
            WORLD.height / 2,
            550
        );

        gradient.addColorStop(
            0,
            "rgba(0, 0, 0, 0)"
        );

        gradient.addColorStop(
            1,
            "rgba(0, 0, 0, 0.5)"
        );

        ctx.fillStyle = gradient;

        ctx.fillRect(
            0,
            0,
            WORLD.width,
            WORLD.height
        );
    }
};


/* ================================================================
   HUD SYSTEM
================================================================ */

const HUD = {

    update() {

        const seconds =
            Math.max(
                0,
                Math.ceil(GameState.timeRemaining)
            );

        timerDisplay.textContent =
            String(seconds).padStart(2, "0");

        scoreDisplay.textContent =
            String(GameState.score).padStart(4, "0");

        survivorDisplay.textContent =
            String(GameState.survivorsFound);

        levelDisplay.textContent =
            String(GameState.level).padStart(2, "0");


        /*
         * Timer percentage
         */
        const percentage =
            GameState.timeRemaining /
            GameState.timeLimit;

        timerProgress.style.width =
            `${Math.max(0, percentage * 100)}%`;


        /*
         * Timer visual states
         */
        timerDisplay.classList.remove(
            "warning",
            "danger"
        );

        if (seconds <= 10) {

            timerDisplay.classList.add("danger");

        } else if (seconds <= 25) {

            timerDisplay.classList.add("warning");
        }


        /*
         * Status text
         */
        if (!GameState.running) {

            if (GameState.phase === "COMPLETE") {

                timerStatus.textContent =
                    "MISSION COMPLETE";

            } else if (GameState.phase === "FAILED") {

                timerStatus.textContent =
                    "RESCUE WINDOW CLOSED";

            } else {

                timerStatus.textContent =
                    "RESCUE WINDOW OPEN";
            }

        } else {

            if (seconds <= 10) {

                timerStatus.textContent =
                    "CRITICAL — MOVE NOW";

            } else if (seconds <= 25) {

                timerStatus.textContent =
                    "TIME RUNNING LOW";

            } else {

                timerStatus.textContent =
                    "RESCUE WINDOW OPEN";
            }
        }


        /*
         * Structural status
         */
        if (seconds <= 10 && GameState.running) {

            structuralStatus.textContent =
                "CRITICAL";

        } else {

            structuralStatus.textContent =
                "UNSTABLE";
        }
    },

    setMissionStatus(text, color) {

        missionStatus.textContent =
            text;

        missionStatus.style.color =
            color;
    },

    addFeedMessage(message) {

        const item =
            document.createElement("div");

        item.className =
            "feed-item";

        const time =
            formatMissionTime();

        item.innerHTML = `
            <span class="feed-time">${time}</span>
            <span>${escapeHtml(message)}</span>
        `;

        emergencyFeed.prepend(item);

        /*
         * Keep the feed compact.
         */
        while (emergencyFeed.children.length > 4) {

            emergencyFeed.removeChild(
                emergencyFeed.lastElementChild
            );
        }
    },

    reset() {

        this.setMissionStatus(
            "STANDBY",
            "#ffc857"
        );

        timerDisplay.classList.remove(
            "warning",
            "danger"
        );

        timerStatus.textContent =
            "RESCUE WINDOW OPEN";

        timerProgress.style.width =
            "100%";

        emergencyFeed.innerHTML = `
            <div class="feed-item">
                <span class="feed-time">00:00</span>
                <span>Response unit standing by.</span>
            </div>

            <div class="feed-item">
                <span class="feed-time">--:--</span>
                <span>Awaiting mission start.</span>
            </div>
        `;

        this.update();
    }
};


/* ================================================================
   TIMER SYSTEM
================================================================ */

const TimerSystem = {

    update(deltaTime) {

        if (!GameState.running) {
            return;
        }

        GameState.timeRemaining -=
            deltaTime;

        if (GameState.timeRemaining <= 0) {

            GameState.timeRemaining = 0;

            this.expire();
        }
    },

    expire() {

        GameState.running = false;

        GameState.phase = "FAILED";

        HUD.setMissionStatus(
            "FAILED",
            "#ff3b30"
        );

        HUD.addFeedMessage(
            "Rescue window expired. Structural zone locked."
        );

        HUD.update();
    }
};


/* ================================================================
   GAME CONTROLLER
================================================================ */

const Game = {

    init() {

        Input.init();

        Renderer.resizeCanvas();

        Player.reset();

        HUD.reset();

        this.bindEvents();

        window.addEventListener(
            "resize",
            () => Renderer.resizeCanvas()
        );

        requestAnimationFrame(
            (time) => this.loop(time)
        );
    },

    bindEvents() {

        startButton.addEventListener(
            "click",
            () => this.startMission()
        );

        restartButton.addEventListener(
            "click",
            () => this.restartMission()
        );
    },

    startMission() {

        if (GameState.running) {
            return;
        }

        GameState.phase =
            "PLAYING";

        GameState.running =
            true;

        GameState.timeRemaining =
            GameState.timeLimit;

        GameState.score =
            0;

        GameState.survivorsFound =
            0;

        GameState.elapsed =
            0;

        GameState.shakeAmount =
            0;

        Player.reset();

        titleOverlay.classList.add(
            "hidden"
        );

        HUD.setMissionStatus(
            "ACTIVE",
            "#55d98b"
        );

        HUD.addFeedMessage(
            "Rescue mission started. Entering Zone A-01."
        );

        HUD.addFeedMessage(
            "Three survivor signals detected."
        );

        HUD.update();
    },

    restartMission() {

        GameState.running =
            false;

        GameState.phase =
            "TITLE";

        GameState.timeRemaining =
            GameState.timeLimit;

        GameState.score =
            0;

        GameState.survivorsFound =
            0;

        GameState.elapsed =
            0;

        GameState.shakeAmount =
            0;

        Player.reset();

        titleOverlay.classList.remove(
            "hidden"
        );

        HUD.reset();
    },

    loop(timestamp) {

        if (!GameState.lastFrameTime) {

            GameState.lastFrameTime =
                timestamp;
        }

        let deltaTime =
            (timestamp - GameState.lastFrameTime) /
            1000;

        GameState.lastFrameTime =
            timestamp;

        /*
         * Protect the game from very large time jumps
         * after a browser tab becomes inactive.
         */
        deltaTime =
            Math.min(deltaTime, 0.05);

        GameState.elapsed +=
            deltaTime;

        Player.update(deltaTime);

        TimerSystem.update(deltaTime);

        this.updateEffects(deltaTime);

        Renderer.render();

        HUD.update();

        requestAnimationFrame(
            (time) => this.loop(time)
        );
    },

    updateEffects(deltaTime) {

        if (GameState.shakeAmount > 0) {

            GameState.shakeAmount -=
                deltaTime * 4;

            if (GameState.shakeAmount < 0) {

                GameState.shakeAmount = 0;
            }
        }
    }
};


/* ================================================================
   UTILITY FUNCTIONS
================================================================ */

function roundedRect(
    context,
    x,
    y,
    width,
    height,
    radius
) {

    const r =
        Math.min(
            radius,
            width / 2,
            height / 2
        );

    context.beginPath();

    context.moveTo(
        x + r,
        y
    );

    context.arcTo(
        x + width,
        y,
        x + width,
        y + height,
        r
    );

    context.arcTo(
        x + width,
        y + height,
        x,
        y + height,
        r
    );

    context.arcTo(
        x,
        y + height,
        x,
        y,
        r
    );

    context.arcTo(
        x,
        y,
        x + width,
        y,
        r
    );

    context.closePath();
}


function formatMissionTime() {

    const elapsed =
        Math.max(
            0,
            GameState.timeLimit -
            GameState.timeRemaining
        );

    const seconds =
        Math.floor(elapsed);

    const minutes =
        Math.floor(seconds / 60);

    const remainingSeconds =
        seconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );
}


function escapeHtml(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* ================================================================
   START APPLICATION
================================================================ */

Game.init();