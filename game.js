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
"use strict";

/*
 * ================================================================
 * QUAKE RESCUE — 72 SECONDS
 * PHASE 2
 *
 * Phase 2 extends the Phase 1 architecture.
 *
 * Systems:
 *
 * Game
 *  ├── State Management
 *  ├── Input System
 *  ├── Timer System
 *  ├── Player System
 *  ├── Collision System
 *  ├── Environment Renderer
 *  ├── Canvas Renderer
 *  └── HUD Manager
 *
 * The player system is intentionally independent from the
 * environment renderer so future phases can add:
 *
 * - survivors
 * - interaction
 * - rescue animations
 * - hazards
 * - doors
 * - rubble
 * - earthquake events
 * - multiple levels
 * ================================================================
 */


/* ================================================================
   DOM REFERENCES
================================================================ */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startButton =
    document.getElementById("startButton");

const restartButton =
    document.getElementById("restartButton");

const titleOverlay =
    document.getElementById("titleOverlay");

const timerDisplay =
    document.getElementById("timerDisplay");

const timerProgress =
    document.getElementById("timerProgress");

const scoreDisplay =
    document.getElementById("scoreDisplay");

const survivorDisplay =
    document.getElementById("survivorDisplay");

const levelDisplay =
    document.getElementById("levelDisplay");

const missionStatus =
    document.getElementById("missionStatus");

const timerStatus =
    document.getElementById("timerStatus");

const structuralStatus =
    document.getElementById("structuralStatus");

const emergencyFeed =
    document.getElementById("emergencyFeed");

const speedDisplay =
    document.getElementById("speedDisplay");

const playerStatus =
    document.getElementById("playerStatus");

const facingDisplay =
    document.getElementById("facingDisplay");

const positionDisplay =
    document.getElementById("positionDisplay");


/* ================================================================
   CANVAS CONFIGURATION
================================================================ */

const WORLD = {
    width: 960,
    height: 600
};


/* ================================================================
   PLAYER CONFIGURATION
================================================================ */

const PLAYER_CONFIG = {

    /*
     * Easy-to-change movement speed.
     * Future phases can alter this for equipment,
     * injuries, sprinting, terrain, etc.
     */
    moveSpeed: 185,

    width: 28,
    height: 44,

    startX: 130,
    startY: 470,

    collisionRadius: 10,

    interactionRadius: 48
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

        window.addEventListener(
            "keydown",
            (event) => {

                const key =
                    event.key.toLowerCase();

                const movementKeys = [
                    "w",
                    "a",
                    "s",
                    "d",
                    "arrowup",
                    "arrowdown",
                    "arrowleft",
                    "arrowright",
                    " "
                ];

                if (
                    movementKeys.includes(key)
                ) {
                    event.preventDefault();
                }

                this.keys.add(key);
            }
        );

        window.addEventListener(
            "keyup",
            (event) => {

                this.keys.delete(
                    event.key.toLowerCase()
                );
            }
        );

        /*
         * Prevent stuck movement if the browser loses focus.
         */
        window.addEventListener(
            "blur",
            () => {

                this.keys.clear();
            }
        );
    },

    isPressed(key) {

        return this.keys.has(key);
    }
};


/* ================================================================
   PLAYER SYSTEM
================================================================ */

const Player = {

    x: PLAYER_CONFIG.startX,

    y: PLAYER_CONFIG.startY,

    width: PLAYER_CONFIG.width,

    height: PLAYER_CONFIG.height,

    speed: PLAYER_CONFIG.moveSpeed,

    facing: "down",

    isMoving: false,

    walkTime: 0,

    animationFrame: 0,

    reset() {

        this.x =
            PLAYER_CONFIG.startX;

        this.y =
            PLAYER_CONFIG.startY;

        this.speed =
            PLAYER_CONFIG.moveSpeed;

        this.facing =
            "down";

        this.isMoving =
            false;

        this.walkTime =
            0;

        this.animationFrame =
            0;
    },

    update(deltaTime) {

        if (!GameState.running) {

            this.isMoving =
                false;

            return;
        }

        let horizontal = 0;
        let vertical = 0;


        /* ---------------------------------------------------------
           READ INPUT
        --------------------------------------------------------- */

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


        /*
         * Determine movement state.
         */
        this.isMoving =
            horizontal !== 0 ||
            vertical !== 0;


        /* ---------------------------------------------------------
           DIRECTION
        --------------------------------------------------------- */

        if (horizontal !== 0) {

            this.facing =
                horizontal > 0
                    ? "right"
                    : "left";
        }

        if (vertical !== 0) {

            /*
             * Vertical input takes priority when there is no
             * horizontal direction.
             */
            if (horizontal === 0) {

                this.facing =
                    vertical > 0
                        ? "down"
                        : "up";
            }
        }


        /* ---------------------------------------------------------
           NORMALIZE DIAGONAL MOVEMENT
        --------------------------------------------------------- */

        if (this.isMoving) {

            const magnitude =
                Math.sqrt(
                    horizontal * horizontal +
                    vertical * vertical
                );

            horizontal /=
                magnitude;

            vertical /=
                magnitude;


            /*
             * Update walking animation.
             */
            this.walkTime +=
                deltaTime * 10;

            this.animationFrame =
                Math.floor(
                    this.walkTime
                ) % 4;

        } else {

            this.walkTime = 0;
            this.animationFrame = 0;
        }


        /* ---------------------------------------------------------
           COLLISION-AWARE MOVEMENT
        --------------------------------------------------------- */

        const movementX =
            horizontal *
            this.speed *
            deltaTime;

        const movementY =
            vertical *
            this.speed *
            deltaTime;


        /*
         * Move on X and Y independently.
         *
         * This gives the player smooth sliding behavior against
         * walls instead of becoming completely stuck when touching
         * a corner.
         */
        this.moveHorizontal(
            movementX
        );

        this.moveVertical(
            movementY
        );


        /*
         * Final world boundary protection.
         */
        this.clampToWorld();
    },

    moveHorizontal(amount) {

        if (amount === 0) {
            return;
        }

        const proposedX =
            this.x + amount;

        if (
            !CollisionSystem.playerCollides(
                proposedX,
                this.y
            )
        ) {
            this.x =
                proposedX;
        }
    },

    moveVertical(amount) {

        if (amount === 0) {
            return;
        }

        const proposedY =
            this.y + amount;

        if (
            !CollisionSystem.playerCollides(
                this.x,
                proposedY
            )
        ) {
            this.y =
                proposedY;
        }
    },

    clampToWorld() {

        const margin =
            this.width / 2;

        this.x =
            Math.max(
                margin,
                Math.min(
                    WORLD.width -
                    margin,
                    this.x
                )
            );

        this.y =
            Math.max(
                58,
                Math.min(
                    WORLD.height -
                    28,
                    this.y
                )
            );
    },

    getCenter() {

        return {
            x: this.x,
            y: this.y
        };
    },

    getInteractionRadius() {

        return PLAYER_CONFIG
            .interactionRadius;
    },

    draw() {

        const x =
            this.x;

        const y =
            this.y;


        /*
         * Walking animation.
         */
        let legOffset = 0;
        let bodyBob = 0;

        if (this.isMoving) {

            const phase =
                Math.sin(
                    this.walkTime * Math.PI
                );

            legOffset =
                phase * 2.3;

            bodyBob =
                Math.abs(
                    Math.sin(
                        this.walkTime * Math.PI
                    )
                ) * 1.2;
        }


        ctx.save();


        /* ---------------------------------------------------------
           GLOWING INTERACTION RADIUS
        --------------------------------------------------------- */

        const radius =
            this.getInteractionRadius();

        const interactionGradient =
            ctx.createRadialGradient(
                x,
                y + 8,
                3,
                x,
                y + 8,
                radius
            );

        interactionGradient.addColorStop(
            0,
            "rgba(255, 107, 36, 0.10)"
        );

        interactionGradient.addColorStop(
            0.45,
            "rgba(255, 107, 36, 0.045)"
        );

        interactionGradient.addColorStop(
            1,
            "rgba(255, 107, 36, 0)"
        );

        ctx.fillStyle =
            interactionGradient;

        ctx.beginPath();

        ctx.arc(
            x,
            y + 8,
            radius,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /*
         * Interaction ring.
         */
        ctx.strokeStyle =
            "rgba(255, 107, 36, 0.15)";

        ctx.lineWidth = 1;

        ctx.setLineDash([
            4,
            7
        ]);

        ctx.beginPath();

        ctx.arc(
            x,
            y + 8,
            radius * 0.72,
            0,
            Math.PI * 2
        );

        ctx.stroke();

        ctx.setLineDash([]);


        /* ---------------------------------------------------------
           SHADOW
        --------------------------------------------------------- */

        ctx.fillStyle =
            "rgba(0, 0, 0, 0.48)";

        ctx.beginPath();

        ctx.ellipse(
            x,
            y + 27,
            19,
            6,
            0,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /* ---------------------------------------------------------
           LEGS
        --------------------------------------------------------- */

        ctx.fillStyle =
            "#1a2229";

        roundedRect(
            ctx,
            x - 10,
            y + 16 +
                bodyBob,
            8,
            16,
            3
        );

        ctx.fill();

        roundedRect(
            ctx,
            x + 2,
            y + 16 -
                bodyBob,
            8,
            16,
            3
        );

        ctx.fill();


        /*
         * Boots
         */
        ctx.fillStyle =
            "#090c0f";

        roundedRect(
            ctx,
            x - 11,
            y + 29 +
                bodyBob +
                legOffset,
            10,
            5,
            2
        );

        ctx.fill();

        roundedRect(
            ctx,
            x + 1,
            y + 29 -
                bodyBob -
                legOffset,
            10,
            5,
            2
        );

        ctx.fill();


        /* ---------------------------------------------------------
           BODY
        --------------------------------------------------------- */

        const uniformGradient =
            ctx.createLinearGradient(
                x - 14,
                y + 4,
                x + 14,
                y + 24
            );

        uniformGradient.addColorStop(
            0,
            "#f18b3d"
        );

        uniformGradient.addColorStop(
            1,
            "#a84422"
        );

        ctx.fillStyle =
            uniformGradient;

        roundedRect(
            ctx,
            x - 13,
            y - 2 +
                bodyBob,
            26,
            24,
            6
        );

        ctx.fill();


        /*
         * Protective vest panel.
         */
        ctx.fillStyle =
            "rgba(35, 43, 49, 0.78)";

        roundedRect(
            ctx,
            x - 7,
            y + 1 +
                bodyBob,
            14,
            18,
            3
        );

        ctx.fill();


        /*
         * Reflective horizontal stripe.
         */
        ctx.fillStyle =
            "#f6d58e";

        ctx.fillRect(
            x - 12,
            y + 8 +
                bodyBob,
            24,
            3
        );


        /*
         * Reflective vertical detail.
         */
        ctx.fillStyle =
            "rgba(246, 213, 142, 0.8)";

        ctx.fillRect(
            x - 2,
            y + 1 +
                bodyBob,
            2,
            17
        );


        /* ---------------------------------------------------------
           ARMS
        --------------------------------------------------------- */

        const armSwing =
            this.isMoving
                ? Math.sin(
                    this.walkTime *
                    Math.PI
                ) * 3
                : 0;

        ctx.fillStyle =
            "#b74d25";

        /*
         * Left arm
         */
        roundedRect(
            ctx,
            x - 18,
            y + 1 +
                armSwing +
                bodyBob,
            6,
            18,
            3
        );

        ctx.fill();

        /*
         * Right arm
         */
        roundedRect(
            ctx,
            x + 12,
            y + 1 -
                armSwing +
                bodyBob,
            6,
            18,
            3
        );

        ctx.fill();


        /*
         * Gloves
         */
        ctx.fillStyle =
            "#202930";

        ctx.beginPath();

        ctx.arc(
            x - 15,
            y + 20 +
                armSwing +
                bodyBob,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.beginPath();

        ctx.arc(
            x + 15,
            y + 20 -
                armSwing +
                bodyBob,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /* ---------------------------------------------------------
           NECK
        --------------------------------------------------------- */

        ctx.fillStyle =
            "#c98b68";

        ctx.fillRect(
            x - 4,
            y - 7 +
                bodyBob,
            8,
            7
        );


        /* ---------------------------------------------------------
           HEAD
        --------------------------------------------------------- */

        const headGradient =
            ctx.createRadialGradient(
                x - 3,
                y - 14,
                1,
                x,
                y - 10,
                12
            );

        headGradient.addColorStop(
            0,
            "#e0aa82"
        );

        headGradient.addColorStop(
            1,
            "#a86e4e"
        );

        ctx.fillStyle =
            headGradient;

        ctx.beginPath();

        ctx.arc(
            x,
            y - 10 +
                bodyBob,
            10,
            0,
            Math.PI * 2
        );

        ctx.fill();


        /* ---------------------------------------------------------
           HELMET
        --------------------------------------------------------- */

        const helmetGradient =
            ctx.createLinearGradient(
                x - 12,
                y - 21,
                x + 12,
                y - 5
            );

        helmetGradient.addColorStop(
            0,
            "#ffb15d"
        );

        helmetGradient.addColorStop(
            0.5,
            "#ed7c2f"
        );

        helmetGradient.addColorStop(
            1,
            "#a73e1e"
        );

        ctx.fillStyle =
            helmetGradient;

        ctx.beginPath();

        ctx.arc(
            x,
            y - 12 +
                bodyBob,
            11,
            Math.PI,
            Math.PI * 2
        );

        ctx.fill();

        /*
         * Helmet brim
         */
        ctx.fillStyle =
            "#d75e27";

        roundedRect(
            ctx,
            x - 13,
            y - 13 +
                bodyBob,
            26,
            4,
            2
        );

        ctx.fill();


        /*
         * Helmet light.
         */
        ctx.fillStyle =
            "#ffe49a";

        ctx.shadowColor =
            "rgba(255, 228, 154, 0.8)";

        ctx.shadowBlur = 7;

        ctx.beginPath();

        ctx.arc(
            x,
            y - 21 +
                bodyBob,
            2.3,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.shadowBlur = 0;


        /* ---------------------------------------------------------
           FACE / DIRECTIONAL DETAIL
        --------------------------------------------------------- */

        ctx.fillStyle =
            "#4d3028";

        if (this.facing === "left") {

            ctx.beginPath();

            ctx.arc(
                x - 8,
                y - 10 +
                    bodyBob,
                1.4,
                0,
                Math.PI * 2
            );

            ctx.fill();

        } else if (this.facing === "right") {

            ctx.beginPath();

            ctx.arc(
                x + 8,
                y - 10 +
                    bodyBob,
                1.4,
                0,
                Math.PI * 2
            );

            ctx.fill();

        } else {

            ctx.beginPath();

            ctx.arc(
                x - 4,
                y - 10 +
                    bodyBob,
                1.2,
                0,
                Math.PI * 2
            );

            ctx.arc(
                x + 4,
                y - 10 +
                    bodyBob,
                1.2,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }


        /* ---------------------------------------------------------
           RADIO
        --------------------------------------------------------- */

        ctx.fillStyle =
            "#1d252c";

        roundedRect(
            ctx,
            x + 11,
            y - 1 +
                bodyBob,
            5,
            10,
            1
        );

        ctx.fill();

        ctx.strokeStyle =
            "#66727c";

        ctx.lineWidth = 1;

        ctx.beginPath();

        ctx.moveTo(
            x + 14,
            y - 1 +
                bodyBob
        );

        ctx.lineTo(
            x + 17,
            y - 8 +
                bodyBob
        );

        ctx.stroke();


        /* ---------------------------------------------------------
           RESCUE CROSS
        --------------------------------------------------------- */

        ctx.fillStyle =
            "#f7f8f8";

        ctx.fillRect(
            x - 2,
            y + 11 +
                bodyBob,
            4,
            8
        );

        ctx.fillRect(
            x - 4,
            y + 13 +
                bodyBob,
            8,
            4
        );


        /* ---------------------------------------------------------
           DIRECTION INDICATOR
        --------------------------------------------------------- */

        this.drawFacingIndicator(
            x,
            y
        );

        ctx.restore();
    },

    drawFacingIndicator(x, y) {

        /*
         * Very subtle directional glow.
         */
        let dx = 0;
        let dy = 0;

        if (this.facing === "left") {
            dx = -1;
        } else if (this.facing === "right") {
            dx = 1;
        } else if (this.facing === "up") {
            dy = -1;
        } else {
            dy = 1;
        }

        const startX =
            x + dx * 17;

        const startY =
            y + dy * 7;

        const endX =
            x + dx * 24;

        const endY =
            y + dy * 10;

        ctx.strokeStyle =
            "rgba(255, 155, 92, 0.28)";

        ctx.lineWidth = 1.5;

        ctx.beginPath();

        ctx.moveTo(
            startX,
            startY
        );

        ctx.lineTo(
            endX,
            endY
        );

        ctx.stroke();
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

    /*
     * These are the major structural obstacles that the
     * rescue officer cannot pass through.
     */
    structuralObstacles: [
        {
            x: 150,
            y: 103,
            width: 15,
            height: 425
        },

        {
            x: 430,
            y: 103,
            width: 15,
            height: 425
        },

        {
            x: 720,
            y: 103,
            width: 15,
            height: 425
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

        ctx.fillStyle =
            "#151a20";

        ctx.fillRect(
            0,
            0,
            WORLD.width,
            WORLD.height
        );


        /*
         * Floor grid.
         */
        ctx.strokeStyle =
            "rgba(255, 255, 255, 0.025)";

        ctx.lineWidth = 1;

        for (
            let x = 0;
            x <= WORLD.width;
            x += 32
        ) {

            ctx.beginPath();

            ctx.moveTo(
                x,
                40
            );

            ctx.lineTo(
                x,
                WORLD.height
            );

            ctx.stroke();
        }

        for (
            let y = 40;
            y <= WORLD.height;
            y += 32
        ) {

            ctx.beginPath();

            ctx.moveTo(
                0,
                y
            );

            ctx.lineTo(
                WORLD.width,
                y
            );

            ctx.stroke();
        }


        /*
         * Floor zones.
         */
        ctx.fillStyle =
            "rgba(255, 107, 36, 0.018)";

        ctx.fillRect(
            72,
            103,
            818,
            100
        );

        ctx.fillStyle =
            "rgba(255, 107, 36, 0.012)";

        ctx.fillRect(
            72,
            390,
            818,
            145
        );


        /*
         * Structural lines.
         */
        ctx.strokeStyle =
            "rgba(255, 255, 255, 0.035)";

        [210, 350, 470].forEach(
            (y) => {

                ctx.beginPath();

                ctx.moveTo(
                    72,
                    y
                );

                ctx.lineTo(
                    888,
                    y
                );

                ctx.stroke();
            }
        );
    },

    drawWalls() {

        ctx.fillStyle =
            "#242b32";

        this.walls.forEach(
            (wall) => {

                ctx.fillRect(
                    wall.x,
                    wall.y,
                    wall.width,
                    wall.height
                );

                ctx.strokeStyle =
                    "rgba(255, 107, 36, 0.18)";

                ctx.strokeRect(
                    wall.x,
                    wall.y,
                    wall.width,
                    wall.height
                );
            }
        );


        /*
         * Damaged wall blocks.
         */
        ctx.fillStyle =
            "#1b2127";

        ctx.fillRect(
            72,
            104,
            32,
            8
        );

        ctx.fillRect(
            860,
            104,
            28,
            8
        );

        ctx.fillRect(
            72,
            525,
            40,
            10
        );

        ctx.fillRect(
            850,
            520,
            38,
            15
        );
    },

    drawStructuralColumns() {

        const columns =
            this.structuralObstacles;

        columns.forEach(
            (column) => {

                ctx.fillStyle =
                    "#20272e";

                ctx.fillRect(
                    column.x,
                    column.y,
                    column.width,
                    column.height
                );

                ctx.fillStyle =
                    "rgba(255, 107, 36, 0.12)";

                ctx.fillRect(
                    column.x,
                    column.y,
                    2,
                    column.height
                );

                ctx.fillStyle =
                    "#2c343c";

                ctx.fillRect(
                    column.x - 3,
                    column.y + 3,
                    21,
                    8
                );

                ctx.fillRect(
                    column.x - 3,
                    column.y +
                        column.height -
                        11,
                    21,
                    8
                );
            }
        );
    },

    drawCracks() {

        ctx.strokeStyle =
            "rgba(125, 133, 139, 0.42)";

        ctx.lineWidth = 1.5;

        this.cracks.forEach(
            (crack) => {

                ctx.save();

                ctx.translate(
                    crack.x,
                    crack.y
                );

                ctx.rotate(
                    crack.angle
                );

                ctx.beginPath();

                ctx.moveTo(
                    0,
                    0
                );

                ctx.lineTo(
                    crack.length *
                        0.35,
                    9
                );

                ctx.lineTo(
                    crack.length *
                        0.58,
                    -4
                );

                ctx.lineTo(
                    crack.length,
                    13
                );

                ctx.stroke();


                ctx.beginPath();

                ctx.moveTo(
                    crack.length *
                        0.35,
                    9
                );

                ctx.lineTo(
                    crack.length *
                        0.28,
                    27
                );

                ctx.stroke();


                ctx.beginPath();

                ctx.moveTo(
                    crack.length *
                        0.58,
                    -4
                );

                ctx.lineTo(
                    crack.length *
                        0.68,
                    -21
                );

                ctx.stroke();

                ctx.restore();
            }
        );
    },

    drawDebris() {

        this.debris.forEach(
            (piece) => {

                ctx.save();

                ctx.translate(
                    piece.x +
                        piece.width / 2,
                    piece.y +
                        piece.height / 2
                );

                ctx.rotate(
                    piece.rotation
                );

                ctx.fillStyle =
                    "#343b41";

                ctx.fillRect(
                    -piece.width / 2,
                    -piece.height / 2,
                    piece.width,
                    piece.height
                );

                ctx.strokeStyle =
                    "#555e64";

                ctx.lineWidth = 1;

                ctx.strokeRect(
                    -piece.width / 2,
                    -piece.height / 2,
                    piece.width,
                    piece.height
                );

                ctx.fillStyle =
                    "rgba(255, 107, 36, 0.12)";

                ctx.fillRect(
                    -piece.width / 2 + 5,
                    -piece.height / 2 + 4,
                    piece.width *
                        0.25,
                    2
                );

                ctx.restore();
            }
        );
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

        signs.forEach(
            (sign) => {

                const width =
                    sign.label === "EXIT"
                        ? 54
                        : 78;

                ctx.fillStyle =
                    "rgba(7, 10, 12, 0.9)";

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

                ctx.font =
                    "700 8px Arial";

                ctx.textAlign =
                    "center";

                ctx.textBaseline =
                    "middle";

                ctx.fillText(
                    sign.label,
                    sign.x +
                        width / 2,
                    sign.y + 12
                );
            }
        );
    },

    drawExitDoor() {

        const x = 805;
        const y = 445;
        const width = 55;
        const height = 83;

        ctx.fillStyle =
            "#0d1115";

        ctx.fillRect(
            x,
            y,
            width,
            height
        );

        ctx.strokeStyle =
            "#59636d";

        ctx.lineWidth = 2;

        ctx.strokeRect(
            x,
            y,
            width,
            height
        );

        ctx.fillStyle =
            "#26313a";

        ctx.fillRect(
            x + 8,
            y + 10,
            width - 16,
            27
        );

        ctx.fillStyle =
            "#55d98b";

        ctx.fillRect(
            x + 13,
            y + 48,
            7,
            3
        );

        ctx.fillStyle =
            "#89939c";

        ctx.font =
            "700 7px Arial";

        ctx.textAlign =
            "center";

        ctx.fillText(
            "EXIT",
            x + width / 2,
            y + 64
        );
    },

    drawBackgroundDetails() {

        /*
         * Cable.
         */
        ctx.strokeStyle =
            "rgba(80, 88, 96, 0.5)";

        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(
            72,
            180
        );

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
         * Warning triangle.
         */
        ctx.save();

        ctx.translate(
            760,
            220
        );

        ctx.strokeStyle =
            "rgba(255, 107, 36, 0.35)";

        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(
            0,
            -20
        );

        ctx.lineTo(
            19,
            15
        );

        ctx.lineTo(
            -19,
            15
        );

        ctx.closePath();

        ctx.stroke();

        ctx.fillStyle =
            "rgba(255, 107, 36, 0.4)";

        ctx.font =
            "900 18px Arial";

        ctx.textAlign =
            "center";

        ctx.textBaseline =
            "middle";

        ctx.fillText(
            "!",
            0,
            4
        );

        ctx.restore();


        /*
         * Structural labels.
         */
        ctx.fillStyle =
            "rgba(150, 160, 170, 0.28)";

        ctx.font =
            "700 7px monospace";

        ctx.textAlign =
            "left";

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
   COLLISION SYSTEM
================================================================ */

const CollisionSystem = {

    /*
     * Collision uses a circular approximation around the
     * responder's center. This keeps movement smooth and prevents
     * the player from entering structural walls.
     */

    playerCollides(
        centerX,
        centerY
    ) {

        const radius =
            PLAYER_CONFIG.collisionRadius;

        /*
         * World boundaries.
         */
        if (
            centerX - radius < 70 ||
            centerX + radius > 890 ||
            centerY - radius < 103 ||
            centerY + radius > 530
        ) {
            return true;
        }


        /*
         * Structural columns.
         */
        for (
            const obstacle
            of Environment.structuralObstacles
        ) {

            if (
                circleIntersectsRectangle(
                    centerX,
                    centerY,
                    radius,
                    obstacle
                )
            ) {
                return true;
            }
        }


        /*
         * Major debris pieces also function as
         * small physical obstacles.
         */
        for (
            const debris
            of Environment.debris
        ) {

            const obstacle = {
                x:
                    debris.x,
                y:
                    debris.y,
                width:
                    debris.width,
                height:
                    debris.height
            };

            if (
                circleIntersectsRectangle(
                    centerX,
                    centerY,
                    radius,
                    obstacle
                )
            ) {
                return true;
            }
        }

        return false;
    }
};


/* ================================================================
   CANVAS RENDERER
================================================================ */

const Renderer = {

    resizeCanvas() {

        canvas.width =
            WORLD.width;

        canvas.height =
            WORLD.height;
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

        if (
            GameState.shakeAmount <= 0
        ) {
            return;
        }

        const amount =
            GameState.shakeAmount;

        const offsetX =
            (Math.random() - 0.5) *
            amount;

        const offsetY =
            (Math.random() - 0.5) *
            amount;

        ctx.translate(
            offsetX,
            offsetY
        );
    },

    drawAtmosphere() {

        const gradient =
            ctx.createLinearGradient(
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

        ctx.fillStyle =
            gradient;

        ctx.fillRect(
            0,
            0,
            WORLD.width,
            WORLD.height
        );


        /*
         * Floating dust.
         */
        const time =
            GameState.elapsed;

        for (
            let i = 0;
            i < 22;
            i++
        ) {

            const x =
                (
                    i * 173 +
                    time *
                    (4 + i % 3)
                ) %
                (WORLD.width + 40) -
                20;

            const y =
                (i * 97) %
                WORLD.height;

            const alpha =
                0.08 +
                ((i % 4) * 0.015);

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

        const cx =
            WORLD.width / 2;

        const cy =
            WORLD.height / 2;

        ctx.strokeStyle =
            "rgba(255, 107, 36, 0.10)";

        ctx.lineWidth = 1;

        ctx.beginPath();

        ctx.moveTo(
            cx - 12,
            cy
        );

        ctx.lineTo(
            cx - 5,
            cy
        );

        ctx.moveTo(
            cx + 5,
            cy
        );

        ctx.lineTo(
            cx + 12,
            cy
        );

        ctx.moveTo(
            cx,
            cy - 12
        );

        ctx.lineTo(
            cx,
            cy - 5
        );

        ctx.moveTo(
            cx,
            cy + 5
        );

        ctx.lineTo(
            cx,
            cy + 12
        );

        ctx.stroke();
    },

    drawVignette() {

        const gradient =
            ctx.createRadialGradient(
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

        ctx.fillStyle =
            gradient;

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
                Math.ceil(
                    GameState.timeRemaining
                )
            );

        timerDisplay.textContent =
            String(seconds)
                .padStart(2, "0");

        scoreDisplay.textContent =
            String(GameState.score)
                .padStart(4, "0");

        survivorDisplay.textContent =
            String(
                GameState.survivorsFound
            );

        levelDisplay.textContent =
            String(GameState.level)
                .padStart(2, "0");

        speedDisplay.textContent =
            String(
                Math.round(
                    Player.speed
                )
            );

        facingDisplay.textContent =
            Player.facing
                .toUpperCase();

        positionDisplay.textContent =
            `${Math.round(Player.x)} / ${Math.round(Player.y)}`;

        timerProgress.style.width =
            `${Math.max(
                0,
                (
                    GameState.timeRemaining /
                    GameState.timeLimit
                ) * 100
            )}%`;


        /*
         * Timer state.
         */
        timerDisplay.classList.remove(
            "warning",
            "danger"
        );

        if (seconds <= 10) {

            timerDisplay.classList.add(
                "danger"
            );

        } else if (seconds <= 25) {

            timerDisplay.classList.add(
                "warning"
            );
        }


        /*
         * Timer message.
         */
        if (
            !GameState.running
        ) {

            if (
                GameState.phase ===
                "COMPLETE"
            ) {

                timerStatus.textContent =
                    "MISSION COMPLETE";

            } else if (
                GameState.phase ===
                "FAILED"
            ) {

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
         * Structural status.
         */
        if (
            seconds <= 10 &&
            GameState.running
        ) {

            structuralStatus.textContent =
                "CRITICAL";

        } else {

            structuralStatus.textContent =
                "UNSTABLE";
        }


        /*
         * Responder status.
         */
        if (
            GameState.running
        ) {

            playerStatus.textContent =
                Player.isMoving
                    ? "MOVING"
                    : "READY";

        } else {

            playerStatus.textContent =
                GameState.phase ===
                "FAILED"
                    ? "OFFLINE"
                    : "STANDBY";
        }
    },

    setMissionStatus(
        text,
        color
    ) {

        missionStatus.textContent =
            text;

        missionStatus.style.color =
            color;
    },

    addFeedMessage(
        message
    ) {

        const item =
            document.createElement(
                "div"
            );

        item.className =
            "feed-item";

        const time =
            formatMissionTime();

        item.innerHTML = `
            <span class="feed-time">${time}</span>
            <span>${escapeHtml(message)}</span>
        `;

        emergencyFeed.prepend(
            item
        );


        while (
            emergencyFeed.children.length >
            4
        ) {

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

        if (
            !GameState.running
        ) {
            return;
        }

        GameState.timeRemaining -=
            deltaTime;

        if (
            GameState.timeRemaining <=
            0
        ) {

            GameState.timeRemaining =
                0;

            this.expire();
        }
    },

    expire() {

        GameState.running =
            false;

        GameState.phase =
            "FAILED";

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
            () => {

                Renderer.resizeCanvas();
            }
        );

        requestAnimationFrame(
            (time) => {

                this.loop(time);
            }
        );
    },

    bindEvents() {

        startButton.addEventListener(
            "click",
            () => {

                this.startMission();
            }
        );

        restartButton.addEventListener(
            "click",
            () => {

                this.restartMission();
            }
        );
    },

    startMission() {

        if (
            GameState.running
        ) {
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
            "Rescue officer deployed to Zone A-01."
        );

        HUD.addFeedMessage(
            "Three survivor signals detected."
        );

        HUD.addFeedMessage(
            "Movement systems online."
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

        if (
            !GameState.lastFrameTime
        ) {

            GameState.lastFrameTime =
                timestamp;
        }

        let deltaTime =
            (
                timestamp -
                GameState.lastFrameTime
            ) / 1000;

        GameState.lastFrameTime =
            timestamp;


        /*
         * Prevent huge movement/timer jumps if the
         * browser tab was temporarily inactive.
         */
        deltaTime =
            Math.min(
                deltaTime,
                0.05
            );

        GameState.elapsed +=
            deltaTime;

        Player.update(
            deltaTime
        );

        TimerSystem.update(
            deltaTime
        );

        this.updateEffects(
            deltaTime
        );

        Renderer.render();

        HUD.update();

        requestAnimationFrame(
            (time) => {

                this.loop(time);
            }
        );
    },

    updateEffects(deltaTime) {

        if (
            GameState.shakeAmount > 0
        ) {

            GameState.shakeAmount -=
                deltaTime * 4;

            if (
                GameState.shakeAmount <
                0
            ) {

                GameState.shakeAmount =
                    0;
            }
        }
    }
};


/* ================================================================
   UTILITY — CIRCLE / RECTANGLE COLLISION
================================================================ */

function circleIntersectsRectangle(
    circleX,
    circleY,
    radius,
    rectangle
) {

    const closestX =
        clamp(
            circleX,
            rectangle.x,
            rectangle.x +
                rectangle.width
        );

    const closestY =
        clamp(
            circleY,
            rectangle.y,
            rectangle.y +
                rectangle.height
        );

    const dx =
        circleX -
        closestX;

    const dy =
        circleY -
        closestY;

    return (
        dx * dx +
        dy * dy <
        radius * radius
    );
}


/* ================================================================
   UTILITY — CLAMP
================================================================ */

function clamp(
    value,
    minimum,
    maximum
) {

    return Math.max(
        minimum,
        Math.min(
            maximum,
            value
        )
    );
}


/* ================================================================
   UTILITY — ROUNDED RECTANGLE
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


/* ================================================================
   UTILITY — MISSION TIME
=============================================================================== */

function formatMissionTime() {

    const elapsed =
        Math.max(
            0,
            GameState.timeLimit -
            GameState.timeRemaining
        );

    const seconds =
        Math.floor(
            elapsed
        );

    const minutes =
        Math.floor(
            seconds / 60
        );

    const remainingSeconds =
        seconds % 60;

    return (
        String(minutes)
            .padStart(2, "0") +
        ":" +
        String(remainingSeconds)
            .padStart(2, "0")
    );
}


/* ================================================================
   UTILITY — HTML ESCAPING
================================================================ */

function escapeHtml(
    value
) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}


/* ================================================================
   START APPLICATION
================================================================ */

Game.init();
"use strict";

/* =========================================================
   QUAKE RESCUE — PHASE 4
   72 SECONDS
   Canvas + Vanilla JavaScript
   ========================================================= */

/* =========================================================
   CANVAS SETUP
   ========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WORLD = {
    width: 1100,
    height: 680
};

const PLAYER_SPEED = 185;
const PLAYER_RADIUS = 15;

const keys = {};

let gameState = "title";
let lastTime = 0;

let gameTime = 72;
let score = 0;
let survivorsFound = 0;

let dustParticles = [];
let emergencyLights = [];
let debrisParticles = [];


/* =========================================================
   UTILITY
   ========================================================= */

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
}

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function circleRectOverlap(circle, rect) {
    const closestX = clamp(
        circle.x,
        rect.x,
        rect.x + rect.width
    );

    const closestY = clamp(
        circle.y,
        rect.y,
        rect.y + rect.height
    );

    const dx = circle.x - closestX;
    const dy = circle.y - closestY;

    return (dx * dx + dy * dy) < circle.radius * circle.radius;
}


/* =========================================================
   REUSABLE OBSTACLE SYSTEM
   ========================================================= */

class Obstacle {
    constructor(
        x,
        y,
        width,
        height,
        type = "wall",
        options = {}
    ) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;

        this.solid = options.solid !== false;
        this.label = options.label || "";
        this.blocked = options.blocked !== false;
        this.rotation = options.rotation || 0;
    }

    get rect() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    containsPoint(x, y) {
        return (
            x >= this.x &&
            x <= this.x + this.width &&
            y >= this.y &&
            y <= this.y + this.height
        );
    }

    intersectsRect(rect) {
        return rectsOverlap(this.rect, rect);
    }

    intersectsCircle(circle) {
        return circleRectOverlap(circle, this.rect);
    }

    draw(ctx) {
        switch (this.type) {
            case "wall":
                drawWall(this);
                break;

            case "debris":
                drawDebris(this);
                break;

            case "furniture":
                drawFurniture(this);
                break;

            case "blockedDoor":
                drawBlockedDoor(this);
                break;

            case "door":
                drawDoor(this);
                break;

            default:
                drawWall(this);
        }
    }
}

const obstacles = [];


/* =========================================================
   BUILDING MAP
   ========================================================= */

function addObstacle(
    x,
    y,
    width,
    height,
    type = "wall",
    options = {}
) {
    const obstacle = new Obstacle(
        x,
        y,
        width,
        height,
        type,
        options
    );

    obstacles.push(obstacle);
    return obstacle;
}

function buildMap() {
    obstacles.length = 0;

    /*
     * BUILDING OUTER WALL
     */

    addObstacle(40, 45, 1020, 20, "wall");
    addObstacle(40, 615, 1020, 20, "wall");
    addObstacle(40, 45, 20, 590, "wall");
    addObstacle(1040, 45, 20, 590, "wall");


    /*
     * ENTRANCE
     */

    addObstacle(40, 185, 20, 100, "wall");

    /*
     * HALLWAY / ROOM A
     */

    addObstacle(330, 65, 20, 170, "wall");
    addObstacle(330, 300, 20, 160, "wall");

    /*
     * ROOM A BOTTOM
     */

    addObstacle(60, 300, 170, 20, "wall");

    /*
     * ROOM B
     */

    addObstacle(350, 65, 330, 20, "wall");
    addObstacle(680, 65, 20, 190, "wall");

    addObstacle(680, 320, 20, 140, "wall");

    /*
     * ROOM C
     */

    addObstacle(700, 320, 340, 20, "wall");

    /*
     * STORAGE
     */

    addObstacle(820, 65, 20, 170, "wall");
    addObstacle(820, 255, 220, 20, "wall");

    /*
     * INTERNAL HALLWAY DIVISIONS
     */

    addObstacle(350, 460, 250, 20, "wall");
    addObstacle(700, 460, 340, 20, "wall");

    /*
     * STORAGE ACCESS WALL
     */

    addObstacle(820, 275, 20, 45, "wall");


    /*
     * DOORS
     */

    addObstacle(330, 235, 20, 65, "door", {
        label: "ROOM A DOOR"
    });

    addObstacle(680, 255, 20, 65, "door", {
        label: "ROOM B DOOR"
    });

    /*
     * BLOCKED DOOR
     */

    addObstacle(820, 235, 20, 40, "blockedDoor", {
        label: "BLOCKED STORAGE DOOR"
    });

    /*
     * EMERGENCY EXIT
     */

    addObstacle(1000, 540, 40, 75, "door", {
        label: "EMERGENCY EXIT"
    });


    /*
     * LARGE DEBRIS
     */

    addObstacle(250, 140, 48, 37, "debris");
    addObstacle(390, 145, 55, 32, "debris");
    addObstacle(530, 105, 47, 35, "debris");

    addObstacle(455, 360, 62, 38, "debris");
    addObstacle(750, 385, 55, 43, "debris");

    addObstacle(870, 510, 67, 42, "debris");

    /*
     * FURNITURE
     */

    addObstacle(115, 350, 65, 32, "furniture");
    addObstacle(205, 370, 48, 48, "furniture");

    addObstacle(405, 205, 58, 30, "furniture");
    addObstacle(510, 210, 45, 55, "furniture");

    addObstacle(735, 115, 55, 31, "furniture");
    addObstacle(875, 105, 58, 35, "furniture");

    addObstacle(720, 510, 64, 35, "furniture");
    addObstacle(805, 505, 48, 52, "furniture");


    /*
     * SMALL DEBRIS
     */

    addObstacle(285, 405, 28, 24, "debris");
    addObstacle(580, 505, 31, 26, "debris");
    addObstacle(945, 365, 36, 25, "debris");
}


/* =========================================================
   PLAYER
   ========================================================= */

const player = {
    x: 120,
    y: 230,

    width: 28,
    height: 34,

    speed: PLAYER_SPEED,

    vx: 0,
    vy: 0,

    facing: "down",

    moving: false,
    walkTime: 0,

    interactionRadius: 55
};

function playerRectAt(x, y) {
    return {
        x: x - player.width / 2,
        y: y - player.height / 2,
        width: player.width,
        height: player.height
    };
}


/* =========================================================
   COLLISION DETECTION
   ========================================================= */

/*
 * Returns all solid obstacles overlapping the supplied
 * player rectangle.
 */

function getCollidingObstacles(rect) {
    return obstacles.filter(
        obstacle =>
            obstacle.solid &&
            obstacle.blocked &&
            obstacle.intersectsRect(rect)
    );
}


/*
 * Circle-based collision query.
 */

function getCircleCollisions(circle) {
    return obstacles.filter(
        obstacle =>
            obstacle.solid &&
            obstacle.blocked &&
            obstacle.intersectsCircle(circle)
    );
}


/*
 * Predict whether player would collide at a position.
 */

function playerWouldCollide(x, y) {
    const rect = playerRectAt(x, y);

    return getCollidingObstacles(rect).length > 0;
}


/*
 * Resolve horizontal movement independently.
 */

function resolveHorizontalMovement(dx) {
    if (dx === 0) {
        return;
    }

    const proposedX = player.x + dx;

    let testRect = playerRectAt(
        proposedX,
        player.y
    );

    const collisions = getCollidingObstacles(testRect);

    if (collisions.length === 0) {
        player.x = proposedX;
        return;
    }

    if (dx > 0) {
        let nearest = Infinity;

        collisions.forEach(obstacle => {
            const stopX =
                obstacle.x -
                player.width / 2;

            if (stopX < nearest) {
                nearest = stopX;
            }
        });

        player.x = Math.min(
            proposedX,
            nearest
        );
    } else {
        let nearest = -Infinity;

        collisions.forEach(obstacle => {
            const stopX =
                obstacle.x +
                obstacle.width +
                player.width / 2;

            if (stopX > nearest) {
                nearest = stopX;
            }
        });

        player.x = Math.max(
            proposedX,
            nearest
        );
    }
}


/*
 * Resolve vertical movement independently.
 */

function resolveVerticalMovement(dy) {
    if (dy === 0) {
        return;
    }

    const proposedY = player.y + dy;

    let testRect = playerRectAt(
        player.x,
        proposedY
    );

    const collisions = getCollidingObstacles(testRect);

    if (collisions.length === 0) {
        player.y = proposedY;
        return;
    }

    if (dy > 0) {
        let nearest = Infinity;

        collisions.forEach(obstacle => {
            const stopY =
                obstacle.y -
                player.height / 2;

            if (stopY < nearest) {
                nearest = stopY;
            }
        });

        player.y = Math.min(
            proposedY,
            nearest
        );
    } else {
        let nearest = -Infinity;

        collisions.forEach(obstacle => {
            const stopY =
                obstacle.y +
                obstacle.height +
                player.height / 2;

            if (stopY > nearest) {
                nearest = stopY;
            }
        });

        player.y = Math.max(
            proposedY,
            nearest
        );
    }
}


/*
 * Safety correction.
 *
 * If an obstacle ever appears on top of the player
 * because the world changes dynamically in a future phase,
 * this function pushes the player back outside it.
 */

function resolveEmbeddedPlayer() {
    const rect = playerRectAt(
        player.x,
        player.y
    );

    const collisions =
        getCollidingObstacles(rect);

    collisions.forEach(obstacle => {

        const playerCenterX = player.x;
        const playerCenterY = player.y;

        const obstacleCenterX =
            obstacle.x +
            obstacle.width / 2;

        const obstacleCenterY =
            obstacle.y +
            obstacle.height / 2;

        const pushLeft =
            Math.abs(
                playerCenterX -
                obstacle.x
            );

        const pushRight =
            Math.abs(
                obstacle.x +
                obstacle.width -
                playerCenterX
            );

        const pushTop =
            Math.abs(
                playerCenterY -
                obstacle.y
            );

        const pushBottom =
            Math.abs(
                obstacle.y +
                obstacle.height -
                playerCenterY
            );

        const smallest =
            Math.min(
                pushLeft,
                pushRight,
                pushTop,
                pushBottom
            );

        if (smallest === pushLeft) {
            player.x =
                obstacle.x -
                player.width / 2 -
                0.5;
        } else if (smallest === pushRight) {
            player.x =
                obstacle.x +
                obstacle.width +
                player.width / 2 +
                0.5;
        } else if (smallest === pushTop) {
            player.y =
                obstacle.y -
                player.height / 2 -
                0.5;
        } else {
            player.y =
                obstacle.y +
                obstacle.height +
                player.height / 2 +
                0.5;
        }
    });
}


/*
 * Main reusable collision movement function.
 *
 * X and Y are resolved independently.
 * This allows the player to slide naturally along walls
 * rather than becoming completely stuck.
 */

function movePlayerWithCollision(dx, dy) {
    resolveHorizontalMovement(dx);
    resolveVerticalMovement(dy);

    resolveEmbeddedPlayer();

    /*
     * Keep player inside the world.
     */

    player.x = clamp(
        player.x,
        player.width / 2 + 60,
        WORLD.width -
            player.width / 2 -
            60
    );

    player.y = clamp(
        player.y,
        player.height / 2 + 65,
        WORLD.height -
            player.height / 2 -
            65
    );
}


/* =========================================================
   INPUT
   ========================================================= */

window.addEventListener("keydown", event => {

    const key =
        event.key.toLowerCase();

    keys[key] = true;

    if (
        [
            "arrowup",
            "arrowdown",
            "arrowleft",
            "arrowright",
            " "
        ].includes(key)
    ) {
        event.preventDefault();
    }
});

window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});


/* =========================================================
   PLAYER UPDATE
   ========================================================= */

function updatePlayer(dt) {

    let horizontal = 0;
    let vertical = 0;

    if (
        keys["w"] ||
        keys["arrowup"]
    ) {
        vertical -= 1;
    }

    if (
        keys["s"] ||
        keys["arrowdown"]
    ) {
        vertical += 1;
    }

    if (
        keys["a"] ||
        keys["arrowleft"]
    ) {
        horizontal -= 1;
    }

    if (
        keys["d"] ||
        keys["arrowright"]
    ) {
        horizontal += 1;
    }

    const length =
        Math.hypot(
            horizontal,
            vertical
        );

    if (length > 0) {

        horizontal /= length;
        vertical /= length;

        player.vx =
            horizontal *
            player.speed;

        player.vy =
            vertical *
            player.speed;

        player.moving = true;

        if (Math.abs(horizontal) >
            Math.abs(vertical)) {

            player.facing =
                horizontal > 0
                    ? "right"
                    : "left";

        } else {

            player.facing =
                vertical > 0
                    ? "down"
                    : "up";
        }

        player.walkTime +=
            dt * 9;

        movePlayerWithCollision(
            player.vx * dt,
            player.vy * dt
        );

    } else {

        player.vx = 0;
        player.vy = 0;
        player.moving = false;
    }
}


/* =========================================================
   OBSTACLE PROXIMITY
   ========================================================= */

function getNearestObstacleDistance() {

    let nearest = Infinity;

    obstacles.forEach(obstacle => {

        const closestX =
            clamp(
                player.x,
                obstacle.x,
                obstacle.x +
                    obstacle.width
            );

        const closestY =
            clamp(
                player.y,
                obstacle.y,
                obstacle.y +
                    obstacle.height
            );

        const d =
            distance(
                player.x,
                player.y,
                closestX,
                closestY
            );

        if (d < nearest) {
            nearest = d;
        }
    });

    return nearest;
}

function updateProximitySensor() {

    const nearest =
        getNearestObstacleDistance();

    const dangerDistance = 80;

    const intensity =
        clamp(
            1 -
                nearest /
                dangerDistance,
            0,
            1
        );

    const percentage =
        Math.round(
            intensity * 100
        );

    const sensorFill =
        document.getElementById(
            "sensorFill"
        );

    const sensorValue =
        document.getElementById(
            "sensorValue"
        );

    sensorFill.style.width =
        Math.max(
            8,
            percentage
        ) + "%";

    if (nearest < 20) {

        sensorFill.style.background =
            "#ff4d43";

        sensorValue.textContent =
            "CRITICAL";

        sensorValue.style.color =
            "#ff4d43";

    } else if (nearest < 42) {

        sensorFill.style.background =
            "#ff9d3c";

        sensorValue.textContent =
            "CAUTION";

        sensorValue.style.color =
            "#ff9d3c";

    } else {

        sensorFill.style.background =
            "#67e08b";

        sensorValue.textContent =
            "SAFE";

        sensorValue.style.color =
            "#67e08b";
    }
}


/* =========================================================
   PLAYER DRAWING
   ========================================================= */

function drawPlayer() {

    const x = player.x;
    const y = player.y;

    /*
     * Interaction radius
     */

    const gradient =
        ctx.createRadialGradient(
            x,
            y,
            4,
            x,
            y,
            player.interactionRadius
        );

    gradient.addColorStop(
        0,
        "rgba(255, 170, 70, 0.13)"
    );

    gradient.addColorStop(
        0.7,
        "rgba(255, 145, 50, 0.035)"
    );

    gradient.addColorStop(
        1,
        "rgba(255, 145, 50, 0)"
    );

    ctx.fillStyle = gradient;

    ctx.beginPath();
    ctx.arc(
        x,
        y,
        player.interactionRadius,
        0,
        Math.PI * 2
    );
    ctx.fill();


    /*
     * Shadow
     */

    ctx.save();

    ctx.fillStyle =
        "rgba(0,0,0,0.45)";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y + 17,
        15,
        6,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();


    /*
     * Walking animation
     */

    const bob =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 1.5
            : 0;

    const legOffset =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 2
            : 0;


    /*
     * Legs / boots
     */

    ctx.save();

    ctx.fillStyle =
        "#20262a";

    ctx.fillRect(
        x - 8,
        y + 7 + bob,
        6,
        12 + legOffset
    );

    ctx.fillRect(
        x + 2,
        y + 7 + bob,
        6,
        12 - legOffset
    );

    ctx.fillStyle =
        "#111518";

    ctx.fillRect(
        x - 9,
        y + 18 + bob,
        8,
        4
    );

    ctx.fillRect(
        x + 1,
        y + 18 + bob,
        8,
        4
    );


    /*
     * Body
     */

    const bodyGradient =
        ctx.createLinearGradient(
            x - 12,
            y - 4,
            x + 12,
            y + 12
        );

    bodyGradient.addColorStop(
        0,
        "#344047"
    );

    bodyGradient.addColorStop(
        0.55,
        "#232b30"
    );

    bodyGradient.addColorStop(
        1,
        "#151a1d"
    );

    ctx.fillStyle =
        bodyGradient;

    ctx.beginPath();

    ctx.roundRect(
        x - 11,
        y - 6 + bob,
        22,
        18,
        4
    );

    ctx.fill();


    /*
     * Emergency vest
     */

    ctx.strokeStyle =
        "#ffb04f";

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(
        x - 8,
        y - 2 + bob
    );

    ctx.lineTo(
        x + 8,
        y - 2 + bob
    );

    ctx.stroke();


    /*
     * Reflective vertical strips
     */

    ctx.strokeStyle =
        "#f2d69b";

    ctx.lineWidth = 1.5;

    ctx.beginPath();

    ctx.moveTo(
        x - 5,
        y - 5 + bob
    );

    ctx.lineTo(
        x - 5,
        y + 10 + bob
    );

    ctx.moveTo(
        x + 5,
        y - 5 + bob
    );

    ctx.lineTo(
        x + 5,
        y + 10 + bob
    );

    ctx.stroke();


    /*
     * Head
     */

    ctx.fillStyle =
        "#b98262";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 12 + bob,
        7,
        0,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Helmet
     */

    ctx.fillStyle =
        "#e39b32";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 14 + bob,
        8,
        Math.PI,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillRect(
        x - 8,
        y - 14 + bob,
        16,
        3
    );


    /*
     * Directional visor.
     */

    ctx.fillStyle =
        "rgba(180, 225, 235, 0.85)";

    if (player.facing === "left") {

        ctx.fillRect(
            x - 9,
            y - 14 + bob,
            4,
            3
        );

    } else if (player.facing === "right") {

        ctx.fillRect(
            x + 5,
            y - 14 + bob,
            4,
            3
        );

    } else if (player.facing === "up") {

        ctx.fillRect(
            x - 5,
            y - 21 + bob,
            10,
            2
        );

    } else {

        ctx.fillRect(
            x - 5,
            y - 8 + bob,
            10,
            2
        );
    }

    ctx.restore();
}


/* =========================================================
   ENVIRONMENT DRAWING
   ========================================================= */

function drawFloor() {

    ctx.fillStyle =
        "#151a1c";

    ctx.fillRect(
        0,
        0,
        WORLD.width,
        WORLD.height
    );

    /*
     * Interior floor.
     */

    ctx.fillStyle =
        "#242a2c";

    ctx.fillRect(
        60,
        65,
        980,
        550
    );


    /*
     * Floor tiles.
     */

    ctx.strokeStyle =
        "rgba(255,255,255,0.035)";

    ctx.lineWidth = 1;

    for (
        let x = 60;
        x <= 1040;
        x += 42
    ) {

        ctx.beginPath();
        ctx.moveTo(x, 65);
        ctx.lineTo(x, 615);
        ctx.stroke();
    }

    for (
        let y = 65;
        y <= 615;
        y += 42
    ) {

        ctx.beginPath();
        ctx.moveTo(60, y);
        ctx.lineTo(1040, y);
        ctx.stroke();
    }


    /*
     * Room shading.
     */

    drawRoomZone(
        60,
        65,
        270,
        235,
        "ROOM A"
    );

    drawRoomZone(
        350,
        85,
        330,
        375,
        "ROOM B"
    );

    drawRoomZone(
        700,
        340,
        340,
        275,
        "ROOM C"
    );

    drawRoomZone(
        840,
        65,
        200,
        190,
        "STORAGE"
    );


    /*
     * Hallway.
     */

    ctx.fillStyle =
        "rgba(255,255,255,0.018)";

    ctx.fillRect(
        350,
        480,
        690,
        135
    );
}

function drawRoomZone(
    x,
    y,
    width,
    height,
    label
) {
    ctx.fillStyle =
        "rgba(255,255,255,0.012)";

    ctx.fillRect(
        x,
        y,
        width,
        height
    );

    ctx.fillStyle =
        "rgba(255,180,90,0.12)";

    ctx.font =
        "700 9px Arial";

    ctx.letterSpacing = "2px";

    ctx.fillText(
        label,
        x + 13,
        y + 17
    );
}


/*
 * Cracks
 */

function drawCracks() {

    const cracks = [
        {
            x: 125,
            y: 260,
            scale: 1.2
        },
        {
            x: 470,
            y: 310,
            scale: 1
        },
        {
            x: 760,
            y: 290,
            scale: 1.35
        },
        {
            x: 920,
            y: 450,
            scale: 0.9
        },
        {
            x: 620,
            y: 555,
            scale: 1.15
        }
    ];

    cracks.forEach(crack => {

        ctx.save();

        ctx.translate(
            crack.x,
            crack.y
        );

        ctx.scale(
            crack.scale,
            crack.scale
        );

        ctx.strokeStyle =
            "rgba(5,8,9,0.7)";

        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(0, 0);
        ctx.lineTo(12, 9);
        ctx.lineTo(5, 24);
        ctx.lineTo(20, 34);

        ctx.moveTo(12, 9);
        ctx.lineTo(27, 2);

        ctx.moveTo(5, 24);
        ctx.lineTo(-8, 34);

        ctx.stroke();

        ctx.restore();
    });
}


/*
 * Warning tape.
 */

function drawWarningTape() {

    const tapeSegments = [
        {
            x: 63,
            y: 296,
            width: 110
        },
        {
            x: 700,
            y: 318,
            width: 100
        },
        {
            x: 840,
            y: 273,
            width: 100
        }
    ];

    tapeSegments.forEach(segment => {

        ctx.save();

        ctx.translate(
            segment.x,
            segment.y
        );

        ctx.fillStyle =
            "rgba(255,184,56,0.85)";

        ctx.fillRect(
            0,
            0,
            segment.width,
            6
        );

        ctx.fillStyle =
            "rgba(25,25,20,0.8)";

        for (
            let x = -10;
            x < segment.width;
            x += 24
        ) {

            ctx.beginPath();

            ctx.moveTo(x, 0);
            ctx.lineTo(x + 9, 0);
            ctx.lineTo(x - 1, 6);
            ctx.lineTo(x - 10, 6);

            ctx.closePath();

            ctx.fill();
        }

        ctx.restore();
    });
}


/* =========================================================
   OBSTACLE RENDERING
   ========================================================= */

function drawWall(obstacle) {

    const x = obstacle.x;
    const y = obstacle.y;
    const w = obstacle.width;
    const h = obstacle.height;

    const gradient =
        ctx.createLinearGradient(
            x,
            y,
            x + w,
            y + h
        );

    gradient.addColorStop(
        0,
        "#343d40"
    );

    gradient.addColorStop(
        0.5,
        "#252d30"
    );

    gradient.addColorStop(
        1,
        "#171d20"
    );

    ctx.fillStyle =
        gradient;

    ctx.fillRect(
        x,
        y,
        w,
        h
    );

    ctx.strokeStyle =
        "rgba(255,255,255,0.09)";

    ctx.strokeRect(
        x + 0.5,
        y + 0.5,
        w - 1,
        h - 1
    );


    /*
     * Damaged wall marks.
     */

    ctx.strokeStyle =
        "rgba(0,0,0,0.45)";

    ctx.lineWidth = 1;

    if (w > h) {

        for (
            let px = x + 25;
            px < x + w - 8;
            px += 45
        ) {

            ctx.beginPath();

            ctx.moveTo(
                px,
                y + h * 0.35
            );

            ctx.lineTo(
                px + 8,
                y + h * 0.65
            );

            ctx.stroke();
        }

    } else {

        for (
            let py = y + 15;
            py < y + h - 8;
            py += 35
        ) {

            ctx.beginPath();

            ctx.moveTo(
                x + w * 0.35,
                py
            );

            ctx.lineTo(
                x + w * 0.65,
                py + 8
            );

            ctx.stroke();
        }
    }
}


function drawDebris(obstacle) {

    ctx.save();

    ctx.translate(
        obstacle.x +
            obstacle.width / 2,
        obstacle.y +
            obstacle.height / 2
    );

    ctx.rotate(
        obstacle.rotation
    );

    const w =
        obstacle.width;

    const h =
        obstacle.height;

    ctx.fillStyle =
        "#4a4740";

    ctx.fillRect(
        -w / 2,
        -h / 2,
        w,
        h
    );

    ctx.fillStyle =
        "#5d574d";

    ctx.fillRect(
        -w / 2 + 4,
        -h / 2 + 4,
        w * 0.35,
        h * 0.25
    );

    ctx.strokeStyle =
        "rgba(0,0,0,0.55)";

    ctx.strokeRect(
        -w / 2,
        -h / 2,
        w,
        h
    );

    /*
     * Small rubble pieces.
     */

    ctx.fillStyle =
        "#777067";

    ctx.fillRect(
        -w * 0.35,
        h * 0.2,
        7,
        5
    );

    ctx.fillRect(
        w * 0.15,
        -h * 0.15,
        8,
        6
    );

    ctx.restore();
}


function drawFurniture(obstacle) {

    const x =
        obstacle.x;

    const y =
        obstacle.y;

    const w =
        obstacle.width;

    const h =
        obstacle.height;

    ctx.fillStyle =
        "#303638";

    ctx.fillRect(
        x,
        y,
        w,
        h
    );

    ctx.strokeStyle =
        "#555c5e";

    ctx.strokeRect(
        x + 1,
        y + 1,
        w - 2,
        h - 2
    );

    /*
     * Broken furniture highlight.
     */

    ctx.strokeStyle =
        "rgba(255,173,83,0.25)";

    ctx.beginPath();

    ctx.moveTo(
        x + 5,
        y + h * 0.3
    );

    ctx.lineTo(
        x + w * 0.7,
        y + h * 0.65
    );

    ctx.stroke();
}


function drawDoor(obstacle) {

    const x =
        obstacle.x;

    const y =
        obstacle.y;

    const w =
        obstacle.width;

    const h =
        obstacle.height;

    ctx.fillStyle =
        "#7a522e";

    ctx.fillRect(
        x,
        y,
        w,
        h
    );

    ctx.strokeStyle =
        "#d18c45";

    ctx.strokeRect(
        x + 2,
        y + 2,
        w - 4,
        h - 4
    );

    ctx.fillStyle =
        "#e8bc6b";

    ctx.beginPath();

    ctx.arc(
        x + w / 2,
        y + h / 2,
        2,
        0,
        Math.PI * 2
    );

    ctx.fill();
}


function drawBlockedDoor(obstacle) {

    drawDoor(obstacle);

    const x =
        obstacle.x;

    const y =
        obstacle.y;

    const w =
        obstacle.width;

    const h =
        obstacle.height;

    ctx.strokeStyle =
        "#ff554c";

    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(
        x - 3,
        y
    );

    ctx.lineTo(
        x + w + 3,
        y + h
    );

    ctx.moveTo(
        x + w + 3,
        y
    );

    ctx.lineTo(
        x - 3,
        y + h
    );

    ctx.stroke();

    ctx.lineWidth = 1;
}


/* =========================================================
   EMERGENCY LIGHTS
   ========================================================= */

function setupEmergencyLights() {

    emergencyLights = [
        {
            x: 88,
            y: 95,
            phase: 0
        },
        {
            x: 370,
            y: 105,
            phase: 1.4
        },
        {
            x: 715,
            y: 105,
            phase: 2.3
        },
        {
            x: 965,
            y: 355,
            phase: 0.7
        },
        {
            x: 965,
            y: 590,
            phase: 1.9
        }
    ];
}

function drawEmergencyLights(time) {

    emergencyLights.forEach(light => {

        const pulse =
            0.55 +
            Math.sin(
                time * 0.004 +
                light.phase
            ) *
            0.35;

        ctx.save();

        ctx.globalAlpha =
            pulse * 0.25;

        const glow =
            ctx.createRadialGradient(
                light.x,
                light.y,
                1,
                light.x,
                light.y,
                48
            );

        glow.addColorStop(
            0,
            "rgba(255,60,45,0.55)"
        );

        glow.addColorStop(
            1,
            "rgba(255,40,30,0)"
        );

        ctx.fillStyle =
            glow;

        ctx.beginPath();

        ctx.arc(
            light.x,
            light.y,
            48,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.globalAlpha = 1;

        ctx.fillStyle =
            "#5c2725";

        ctx.fillRect(
            light.x - 5,
            light.y - 3,
            10,
            6
        );

        ctx.fillStyle =
            `rgba(255,75,55,${pulse})`;

        ctx.beginPath();

        ctx.arc(
            light.x,
            light.y,
            3,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    });
}


/* =========================================================
   DUST PARTICLES
   ========================================================= */

function createParticles() {

    dustParticles = [];

    for (
        let i = 0;
        i < 85;
        i++
    ) {

        dustParticles.push({
            x:
                60 +
                Math.random() * 980,

            y:
                65 +
                Math.random() * 550,

            radius:
                0.5 +
                Math.random() * 1.6,

            speed:
                5 +
                Math.random() * 10,

            phase:
                Math.random() *
                Math.PI * 2,

            alpha:
                0.08 +
                Math.random() * 0.13
        });
    }
}

function updateParticles(dt) {

    dustParticles.forEach(p => {

        p.y +=
            p.speed *
            dt;

        p.x +=
            Math.sin(
                p.y * 0.02 +
                p.phase
            ) *
            0.08;

        if (p.y > 610) {
            p.y = 70;
        }
    });
}

function drawParticles() {

    ctx.save();

    dustParticles.forEach(p => {

        ctx.globalAlpha =
            p.alpha;

        ctx.fillStyle =
            "#d8c4a0";

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();
    });

    ctx.restore();
}


/* =========================================================
   DAMAGE / ATMOSPHERE
   ========================================================= */

function drawDamageDetails() {

    /*
     * Broken tile fragments.
     */

    const fragments = [
        [170, 275, 7],
        [183, 281, 4],
        [560, 325, 6],
        [572, 330, 3],
        [865, 435, 7],
        [875, 441, 4],
        [335, 550, 5],
        [347, 556, 3]
    ];

    ctx.fillStyle =
        "rgba(126,119,103,0.7)";

    fragments.forEach(fragment => {

        ctx.beginPath();

        ctx.moveTo(
            fragment[0],
            fragment[1]
        );

        ctx.lineTo(
            fragment[0] +
                fragment[2],
            fragment[1] - 2
        );

        ctx.lineTo(
            fragment[0] +
                fragment[2] / 2,
            fragment[1] +
                fragment[2]
        );

        ctx.closePath();

        ctx.fill();
    });


    /*
     * Exit marker.
     */

    ctx.fillStyle =
        "rgba(100,220,140,0.07)";

    ctx.fillRect(
        950,
        550,
        50,
        60
    );

    ctx.strokeStyle =
        "rgba(100,220,140,0.55)";

    ctx.strokeRect(
        950,
        550,
        50,
        60
    );

    ctx.fillStyle =
        "rgba(120,230,150,0.8)";

    ctx.font =
        "700 8px Arial";

    ctx.fillText(
        "EXIT",
        965,
        582
    );
}


/* =========================================================
   FULL ENVIRONMENT
   ========================================================= */

function drawWorld(time) {

    ctx.clearRect(
        0,
        0,
        WORLD.width,
        WORLD.height
    );

    drawFloor();

    drawDamageDetails();

    drawCracks();

    drawWarningTape();

    obstacles.forEach(
        obstacle =>
            obstacle.draw(ctx)
    );

    drawEmergencyLights(
        time
    );

    drawParticles();

    /*
     * Draw player last so it remains
     * visually readable above floor objects.
     */

    drawPlayer();

    /*
     * Proximity feedback.
     */

    const nearest =
        getNearestObstacleDistance();

    if (nearest < 55) {

        ctx.save();

        ctx.strokeStyle =
            nearest < 25
                ? "rgba(255,70,55,0.45)"
                : "rgba(255,165,65,0.3)";

        ctx.lineWidth = 1;

        ctx.beginPath();

        ctx.arc(
            player.x,
            player.y,
            player.interactionRadius,
            0,
            Math.PI * 2
        );

        ctx.stroke();

        ctx.restore();
    }
}


/* =========================================================
   TIMER
   ========================================================= */

function updateTimer(dt) {

    gameTime -= dt;

    if (gameTime <= 0) {

        gameTime = 0;

        endMission(
            false,
            "TIME EXPIRED — THE SEARCH WINDOW HAS CLOSED."
        );
    }

    updateHUD();
}


/* =========================================================
   HUD
   ========================================================= */

function updateHUD() {

    const timerDisplay =
        document.getElementById(
            "timerDisplay"
        );

    const scoreDisplay =
        document.getElementById(
            "scoreDisplay"
        );

    const survivorDisplay =
        document.getElementById(
            "survivorDisplay"
        );

    timerDisplay.textContent =
        Math.ceil(gameTime)
            .toString()
            .padStart(2, "0");

    scoreDisplay.textContent =
        score
            .toString()
            .padStart(4, "0");

    survivorDisplay.textContent =
        `${survivorsFound} / 3`;

    if (gameTime <= 15) {
        timerDisplay.style.color =
            "#ff4d43";
    } else {
        timerDisplay.style.color =
            "#ffb967";
    }
}


/* =========================================================
   MISSION CONTROL
   ========================================================= */

function resetMission() {

    gameTime = 72;
    score = 0;
    survivorsFound = 0;

    player.x = 120;
    player.y = 230;

    player.vx = 0;
    player.vy = 0;

    player.facing = "down";
    player.walkTime = 0;

    gameState = "title";

    document
        .getElementById("titleOverlay")
        .classList.remove("hidden");

    document
        .getElementById("messageOverlay")
        .classList.add("hidden");

    document
        .getElementById("objectiveState")
        .textContent =
        "LOCATE SURVIVORS";

    updateHUD();
}

function startMission() {

    gameState = "playing";

    document
        .getElementById("titleOverlay")
        .classList.add("hidden");

    document
        .getElementById("messageOverlay")
        .classList.add("hidden");

    lastTime =
        performance.now();

    requestAnimationFrame(
        gameLoop
    );
}

function endMission(
    success,
    message
) {

    if (
        gameState !== "playing"
    ) {
        return;
    }

    gameState =
        success
            ? "complete"
            : "gameover";

    document
        .getElementById("messageOverlay")
        .classList.remove("hidden");

    document
        .getElementById("messageTitle")
        .textContent =
        success
            ? "MISSION COMPLETE"
            : "MISSION FAILED";

    document
        .getElementById("messageText")
        .textContent =
        message;

    document
        .getElementById("messageIcon")
        .textContent =
        success
            ? "✓"
            : "!";

    document
        .getElementById("objectiveState")
        .textContent =
        success
            ? "MISSION COMPLETE"
            : "MISSION FAILED";
}


/* =========================================================
   MAIN GAME LOOP
   ========================================================= */

function gameLoop(timestamp) {

    if (
        gameState !== "playing"
    ) {
        drawWorld(timestamp);
        return;
    }

    let dt =
        (timestamp - lastTime) /
        1000;

    /*
     * Prevent large frame jumps
     * from breaking movement/collision.
     */

    dt = Math.min(
        dt,
        0.033
    );

    lastTime =
        timestamp;

    updatePlayer(dt);

    updateTimer(dt);

    updateParticles(dt);

    updateProximitySensor();

    drawWorld(timestamp);

    requestAnimationFrame(
        gameLoop
    );
}


/* =========================================================
   BUTTONS
   ========================================================= */

document
    .getElementById("startButton")
    .addEventListener(
        "click",
        startMission
    );

document
    .getElementById("restartButton")
    .addEventListener(
        "click",
        () => {
            resetMission();
            startMission();
        }
    );


/* =========================================================
   INITIALIZATION
   ========================================================= */

function init() {

    buildMap();

    setupEmergencyLights();

    createParticles();

    updateHUD();

    drawWorld(
        performance.now()
    );
}

init();
"use strict";

/* =========================================================
   QUAKE RESCUE
   PHASE 5 + PHASE 6 + PHASE 7
   ========================================================= */

const canvas =
    document.getElementById("gameCanvas");

const ctx =
    canvas.getContext("2d");

const WORLD = {
    width: 1100,
    height: 680
};

const PLAYER_SPEED = 185;
const PLAYER_RADIUS = 15;

const keys = {};

let gameState = "title";

let lastTime = 0;

let gameTime = 72;

let score = 0;

let survivorsFound = 0;

let survivorsRescued = 0;

let currentDetection = null;

let communicationTimer = 0;

let dustParticles = [];

let emergencyLights = [];

const obstacles = [];


/* =========================================================
   BASIC UTILITIES
   ========================================================= */

function clamp(
    value,
    min,
    max
) {
    return Math.max(
        min,
        Math.min(max, value)
    );
}


function distance(
    x1,
    y1,
    x2,
    y2
) {
    return Math.hypot(
        x2 - x1,
        y2 - y1
    );
}


function rectsOverlap(a, b) {

    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}


function circleRectOverlap(
    circle,
    rect
) {

    const closestX =
        clamp(
            circle.x,
            rect.x,
            rect.x + rect.width
        );

    const closestY =
        clamp(
            circle.y,
            rect.y,
            rect.y + rect.height
        );

    const dx =
        circle.x - closestX;

    const dy =
        circle.y - closestY;

    return (
        dx * dx +
        dy * dy
    ) <
    circle.radius *
    circle.radius;
}


/* =========================================================
   OBSTACLE CLASS
   ========================================================= */

class Obstacle {

    constructor(
        x,
        y,
        width,
        height,
        type = "wall",
        options = {}
    ) {

        this.x = x;
        this.y = y;

        this.width = width;
        this.height = height;

        this.type = type;

        this.solid =
            options.solid !== false;

        this.blocked =
            options.blocked !== false;

        this.label =
            options.label || "";
    }


    get rect() {

        return {
            x: this.x,
            y: this.y,

            width: this.width,
            height: this.height
        };
    }


    intersectsRect(rect) {

        return rectsOverlap(
            this.rect,
            rect
        );
    }


    intersectsCircle(circle) {

        return circleRectOverlap(
            circle,
            this.rect
        );
    }


    draw() {

        switch (this.type) {

            case "wall":
                drawWall(this);
                break;

            case "debris":
                drawDebris(this);
                break;

            case "furniture":
                drawFurniture(this);
                break;

            case "door":
                drawDoor(this);
                break;

            case "blockedDoor":
                drawBlockedDoor(this);
                break;
        }
    }
}


function addObstacle(
    x,
    y,
    width,
    height,
    type = "wall",
    options = {}
) {

    obstacles.push(
        new Obstacle(
            x,
            y,
            width,
            height,
            type,
            options
        )
    );
}


/* =========================================================
   BUILDING MAP
   ========================================================= */

function buildMap() {

    obstacles.length = 0;


    /* OUTER WALL */

    addObstacle(
        40,
        45,
        1020,
        20
    );

    addObstacle(
        40,
        615,
        1020,
        20
    );

    addObstacle(
        40,
        45,
        20,
        590
    );

    addObstacle(
        1040,
        45,
        20,
        590
    );


    /* ENTRANCE */

    addObstacle(
        40,
        185,
        20,
        100
    );


    /* ROOM A */

    addObstacle(
        330,
        65,
        20,
        170
    );

    addObstacle(
        330,
        300,
        20,
        160
    );

    addObstacle(
        60,
        300,
        170,
        20
    );


    /* ROOM B */

    addObstacle(
        350,
        65,
        330,
        20
    );

    addObstacle(
        680,
        65,
        20,
        190
    );

    addObstacle(
        680,
        320,
        20,
        140
    );


    /* ROOM C */

    addObstacle(
        700,
        320,
        340,
        20
    );


    /* STORAGE */

    addObstacle(
        820,
        65,
        20,
        170
    );

    addObstacle(
        820,
        255,
        220,
        20
    );

    addObstacle(
        820,
        275,
        20,
        45
    );


    /* LOWER HALL */

    addObstacle(
        350,
        460,
        250,
        20
    );

    addObstacle(
        700,
        460,
        340,
        20
    );


    /* DOORS */

    addObstacle(
        330,
        235,
        20,
        65,
        "door",
        {
            label:
                "ROOM A DOOR"
        }
    );

    addObstacle(
        680,
        255,
        20,
        65,
        "door",
        {
            label:
                "ROOM B DOOR"
        }
    );


    /* BLOCKED DOOR */

    addObstacle(
        820,
        235,
        20,
        40,
        "blockedDoor",
        {
            label:
                "BLOCKED STORAGE DOOR"
        }
    );


    /* EMERGENCY EXIT */

    addObstacle(
        1000,
        540,
        40,
        75,
        "door",
        {
            label:
                "EMERGENCY EXIT"
        }
    );


    /* DEBRIS */

    addObstacle(
        250,
        140,
        48,
        37,
        "debris"
    );

    addObstacle(
        390,
        145,
        55,
        32,
        "debris"
    );

    addObstacle(
        530,
        105,
        47,
        35,
        "debris"
    );

    addObstacle(
        455,
        360,
        62,
        38,
        "debris"
    );

    addObstacle(
        750,
        385,
        55,
        43,
        "debris"
    );

    addObstacle(
        870,
        510,
        67,
        42,
        "debris"
    );


    /* FURNITURE */

    addObstacle(
        115,
        350,
        65,
        32,
        "furniture"
    );

    addObstacle(
        205,
        370,
        48,
        48,
        "furniture"
    );

    addObstacle(
        405,
        205,
        58,
        30,
        "furniture"
    );

    addObstacle(
        510,
        210,
        45,
        55,
        "furniture"
    );

    addObstacle(
        735,
        115,
        55,
        31,
        "furniture"
    );

    addObstacle(
        875,
        105,
        58,
        35,
        "furniture"
    );

    addObstacle(
        720,
        510,
        64,
        35,
        "furniture"
    );

    addObstacle(
        805,
        505,
        48,
        52,
        "furniture"
    );


    /* SMALL DEBRIS */

    addObstacle(
        285,
        405,
        28,
        24,
        "debris"
    );

    addObstacle(
        580,
        505,
        31,
        26,
        "debris"
    );

    addObstacle(
        945,
        365,
        36,
        25,
        "debris"
    );
}


/* =========================================================
   PLAYER
   ========================================================= */

const player = {

    x: 120,
    y: 230,

    width: 28,
    height: 34,

    speed:
        PLAYER_SPEED,

    vx: 0,
    vy: 0,

    facing: "down",

    moving: false,

    walkTime: 0,

    breathTime: 0,

    flashlightAngle: 0,

    interactionRadius: 55
};


function playerRectAt(
    x,
    y
) {

    return {

        x:
            x -
            player.width / 2,

        y:
            y -
            player.height / 2,

        width:
            player.width,

        height:
            player.height
    };
}


/* =========================================================
   COLLISION SYSTEM
   ========================================================= */

function getCollidingObstacles(
    rect
) {

    return obstacles.filter(
        obstacle =>
            obstacle.solid &&
            obstacle.blocked &&
            obstacle.intersectsRect(
                rect
            )
    );
}


function getCircleCollisions(
    circle
) {

    return obstacles.filter(
        obstacle =>
            obstacle.solid &&
            obstacle.blocked &&
            obstacle.intersectsCircle(
                circle
            )
    );
}


function resolveHorizontalMovement(
    dx
) {

    if (dx === 0) {
        return;
    }

    const proposedX =
        player.x + dx;

    const rect =
        playerRectAt(
            proposedX,
            player.y
        );

    const collisions =
        getCollidingObstacles(
            rect
        );

    if (
        collisions.length === 0
    ) {

        player.x =
            proposedX;

        return;
    }

    if (dx > 0) {

        let nearest =
            Infinity;

        collisions.forEach(
            obstacle => {

                const stop =
                    obstacle.x -
                    player.width /
                    2;

                nearest =
                    Math.min(
                        nearest,
                        stop
                    );
            }
        );

        player.x =
            Math.min(
                proposedX,
                nearest
            );

    } else {

        let nearest =
            -Infinity;

        collisions.forEach(
            obstacle => {

                const stop =
                    obstacle.x +
                    obstacle.width +
                    player.width /
                    2;

                nearest =
                    Math.max(
                        nearest,
                        stop
                    );
            }
        );

        player.x =
            Math.max(
                proposedX,
                nearest
            );
    }
}


function resolveVerticalMovement(
    dy
) {

    if (dy === 0) {
        return;
    }

    const proposedY =
        player.y + dy;

    const rect =
        playerRectAt(
            player.x,
            proposedY
        );

    const collisions =
        getCollidingObstacles(
            rect
        );

    if (
        collisions.length === 0
    ) {

        player.y =
            proposedY;

        return;
    }

    if (dy > 0) {

        let nearest =
            Infinity;

        collisions.forEach(
            obstacle => {

                const stop =
                    obstacle.y -
                    player.height /
                    2;

                nearest =
                    Math.min(
                        nearest,
                        stop
                    );
            }
        );

        player.y =
            Math.min(
                proposedY,
                nearest
            );

    } else {

        let nearest =
            -Infinity;

        collisions.forEach(
            obstacle => {

                const stop =
                    obstacle.y +
                    obstacle.height +
                    player.height /
                    2;

                nearest =
                    Math.max(
                        nearest,
                        stop
                    );
            }
        );

        player.y =
            Math.max(
                proposedY,
                nearest
            );
    }
}


function resolveEmbeddedPlayer() {

    const rect =
        playerRectAt(
            player.x,
            player.y
        );

    const collisions =
        getCollidingObstacles(
            rect
        );

    collisions.forEach(
        obstacle => {

            const left =
                Math.abs(
                    player.x -
                    obstacle.x
                );

            const right =
                Math.abs(
                    obstacle.x +
                    obstacle.width -
                    player.x
                );

            const top =
                Math.abs(
                    player.y -
                    obstacle.y
                );

            const bottom =
                Math.abs(
                    obstacle.y +
                    obstacle.height -
                    player.y
                );

            const smallest =
                Math.min(
                    left,
                    right,
                    top,
                    bottom
                );

            if (
                smallest === left
            ) {

                player.x =
                    obstacle.x -
                    player.width /
                    2 -
                    0.5;

            } else if (
                smallest === right
            ) {

                player.x =
                    obstacle.x +
                    obstacle.width +
                    player.width /
                    2 +
                    0.5;

            } else if (
                smallest === top
            ) {

                player.y =
                    obstacle.y -
                    player.height /
                    2 -
                    0.5;

            } else {

                player.y =
                    obstacle.y +
                    obstacle.height +
                    player.height /
                    2 +
                    0.5;
            }
        }
    );
}


function movePlayerWithCollision(
    dx,
    dy
) {

    resolveHorizontalMovement(
        dx
    );

    resolveVerticalMovement(
        dy
    );

    resolveEmbeddedPlayer();

    player.x =
        clamp(
            player.x,
            player.width / 2 + 60,
            WORLD.width -
                player.width / 2 -
                60
        );

    player.y =
        clamp(
            player.y,
            player.height / 2 + 65,
            WORLD.height -
                player.height / 2 -
                65
        );
}


/* =========================================================
   INPUT
   ========================================================= */

window.addEventListener(
    "keydown",
    event => {

        const key =
            event.key.toLowerCase();

        keys[key] = true;

        if (
            [
                "arrowup",
                "arrowdown",
                "arrowleft",
                "arrowright",
                " "
            ].includes(key)
        ) {
            event.preventDefault();
        }
    }
);


window.addEventListener(
    "keyup",
    event => {

        keys[
            event.key.toLowerCase()
        ] = false;
    }
);


/* =========================================================
   PLAYER UPDATE
   ========================================================= */

function updatePlayer(
    dt
) {

    let horizontal = 0;
    let vertical = 0;

    if (
        keys["w"] ||
        keys["arrowup"]
    ) {
        vertical--;
    }

    if (
        keys["s"] ||
        keys["arrowdown"]
    ) {
        vertical++;
    }

    if (
        keys["a"] ||
        keys["arrowleft"]
    ) {
        horizontal--;
    }

    if (
        keys["d"] ||
        keys["arrowright"]
    ) {
        horizontal++;
    }

    const length =
        Math.hypot(
            horizontal,
            vertical
        );

    if (
        length > 0
    ) {

        horizontal /=
            length;

        vertical /=
            length;

        player.vx =
            horizontal *
            player.speed;

        player.vy =
            vertical *
            player.speed;

        player.moving =
            true;

        player.walkTime +=
            dt * 9;

        if (
            Math.abs(horizontal) >
            Math.abs(vertical)
        ) {

            player.facing =
                horizontal > 0
                    ? "right"
                    : "left";

        } else {

            player.facing =
                vertical > 0
                    ? "down"
                    : "up";
        }

        movePlayerWithCollision(
            player.vx * dt,
            player.vy * dt
        );

    } else {

        player.vx = 0;
        player.vy = 0;

        player.moving =
            false;
    }

    /*
     * Breathing animation continues
     * even while standing still.
     */

    player.breathTime +=
        dt * 2.2;

    /*
     * Slight flashlight movement.
     */

    if (
        player.moving
    ) {

        player.flashlightAngle =
            Math.sin(
                player.walkTime *
                0.55
            ) *
            0.045;

    } else {

        player.flashlightAngle =
            Math.sin(
                player.breathTime
            ) *
            0.018;
    }
}


/* =========================================================
   SURVIVOR SYSTEM
   ========================================================= */

const survivors = [

    {
        id: "S-01",

        x: 165,
        y: 235,

        radius: 45,

        detected: false,

        rescued: false,

        hidden: false,

        cover: null,

        colorSeed: 0
    },

    {
        id: "S-02",

        x: 465,
        y: 275,

        radius: 48,

        detected: false,

        rescued: false,

        hidden: true,

        cover: {
            x: 405,
            y: 205,
            width: 58,
            height: 30
        },

        colorSeed: 1
    },

    {
        id: "S-03",

        x: 890,
        y: 420,

        radius: 50,

        detected: false,

        rescued: false,

        hidden: true,

        cover: {
            x: 870,
            y: 390,
            width: 67,
            height: 42
        },

        colorSeed: 2
    }
];


function getNearestUndetectedSurvivor() {

    let nearest =
        null;

    let nearestDistance =
        Infinity;

    survivors.forEach(
        survivor => {

            if (
                survivor.detected ||
                survivor.rescued
            ) {
                return;
            }

            const d =
                distance(
                    player.x,
                    player.y,
                    survivor.x,
                    survivor.y
                );

            if (
                d <=
                survivor.radius
            ) {

                if (
                    d <
                    nearestDistance
                ) {

                    nearest =
                        survivor;

                    nearestDistance =
                        d;
                }
            }
        }
    );

    return nearest;
}


function updateSurvivors() {

    const survivor =
        getNearestUndetectedSurvivor();

    if (
        survivor
    ) {

        if (
            !survivor.detected
        ) {

            survivor.detected =
                true;

            survivorsFound++;

            score += 100;

            currentDetection =
                survivor;

            showDetectionAlert(
                survivor
            );

            addCommunicationMessage(
                `${survivor.id} SIGNAL ACQUIRED`,
                true
            );
        }

    } else {

        currentDetection =
            null;
    }

    updateSurvivorHUD();
}


function updateSurvivorHUD() {

    const found =
        document.getElementById(
            "foundDisplay"
        );

    const rescued =
        document.getElementById(
            "rescuedDisplay"
        );

    const remaining =
        document.getElementById(
            "remainingDisplay"
        );

    found.textContent =
        survivorsFound;

    rescued.textContent =
        survivorsRescued;

    remaining.textContent =
        survivors.length -
        survivorsRescued;


    survivors.forEach(
        survivor => {

            const row =
                document.getElementById(
                    "survivorRow" +
                    survivor.id.slice(2)
                );

            if (!row) {
                return;
            }

            const state =
                row.querySelector(
                    ".survivor-state"
                );

            row.classList.remove(
                "detected"
            );

            if (
                survivor.rescued
            ) {

                state.textContent =
                    "RESCUED";

                state.style.color =
                    "#61dc87";

            } else if (
                survivor.detected
            ) {

                row.classList.add(
                    "detected"
                );

                state.textContent =
                    "DETECTED";

                state.style.color =
                    "#ff9e3d";

            } else {

                state.textContent =
                    "SEARCHING";

                state.style.color =
                    "";
            }
        }
    );
}


/* =========================================================
   DETECTION ALERT
   ========================================================= */

function showDetectionAlert(
    survivor
) {

    const alert =
        document.getElementById(
            "detectionAlert"
        );

    const details =
        document.getElementById(
            "detectionDetails"
        );

    details.textContent =
        `${survivor.id} / SIGNAL WITHIN RANGE`;

    alert.classList.remove(
        "hidden"
    );

    clearTimeout(
        showDetectionAlert.timeout
    );

    showDetectionAlert.timeout =
        setTimeout(
            () => {

                alert.classList.add(
                    "hidden"
                );

            },
            3200
        );
}


/* =========================================================
   DRAW SURVIVORS
   ========================================================= */

function drawSurvivors() {

    survivors.forEach(
        survivor => {

            if (
                survivor.rescued
            ) {
                return;
            }

            const pulse =
                1 +
                Math.sin(
                    performance.now() *
                    0.006 +
                    survivor.x
                ) *
                0.12;

            /*
             * Detection radius.
             */

            if (
                survivor.detected
            ) {

                ctx.save();

                ctx.strokeStyle =
                    "rgba(255, 166, 65, 0.14)";

                ctx.lineWidth = 1;

                ctx.beginPath();

                ctx.arc(
                    survivor.x,
                    survivor.y,
                    survivor.radius,
                    0,
                    Math.PI * 2
                );

                ctx.stroke();

                ctx.restore();
            }


            /*
             * Hidden survivor:
             * draw partly behind cover.
             */

            drawSurvivorCharacter(
                survivor
            );


            /*
             * Detection marker.
             */

            if (
                survivor.detected
            ) {

                const markerY =
                    survivor.y -
                    35;

                ctx.save();

                ctx.strokeStyle =
                    "#ffb052";

                ctx.fillStyle =
                    "rgba(255,158,61,0.14)";

                ctx.lineWidth = 1.5;

                ctx.beginPath();

                ctx.arc(
                    survivor.x,
                    markerY,
                    7 * pulse,
                    0,
                    Math.PI * 2
                );

                ctx.fill();

                ctx.stroke();

                ctx.beginPath();

                ctx.moveTo(
                    survivor.x,
                    markerY + 7
                );

                ctx.lineTo(
                    survivor.x,
                    survivor.y - 22
                );

                ctx.stroke();

                ctx.restore();
            }
        }
    );
}


function drawSurvivorCharacter(
    survivor
) {

    const x =
        survivor.x;

    const y =
        survivor.y;

    const bob =
        Math.sin(
            performance.now() *
            0.004 +
            survivor.x
        ) *
        0.7;

    ctx.save();


    /*
     * Survivor signal glow.
     */

    if (
        survivor.detected
    ) {

        const glow =
            ctx.createRadialGradient(
                x,
                y,
                2,
                x,
                y,
                36
            );

        glow.addColorStop(
            0,
            "rgba(255,170,75,0.15)"
        );

        glow.addColorStop(
            1,
            "rgba(255,170,75,0)"
        );

        ctx.fillStyle =
            glow;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            36,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }


    /*
     * Shadow.
     */

    ctx.fillStyle =
        "rgba(0,0,0,0.38)";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y + 14,
        11,
        5,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Body.
     */

    ctx.fillStyle =
        survivor.colorSeed === 0
            ? "#4b6472"
            : survivor.colorSeed === 1
                ? "#6b554d"
                : "#4f6958";

    ctx.fillRect(
        x - 8,
        y - 5 + bob,
        16,
        18
    );


    /*
     * Head.
     */

    ctx.fillStyle =
        survivor.colorSeed === 0
            ? "#c78e6c"
            : survivor.colorSeed === 1
                ? "#b97d61"
                : "#c08a69";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 11 + bob,
        6,
        0,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Hair.
     */

    ctx.fillStyle =
        "#242426";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 13 + bob,
        6,
        Math.PI,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Arms.
     */

    ctx.strokeStyle =
        "#b67e64";

    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(
        x - 8,
        y - 2 + bob
    );

    ctx.lineTo(
        x - 13,
        y + 6 + bob
    );

    ctx.moveTo(
        x + 8,
        y - 2 + bob
    );

    ctx.lineTo(
        x + 13,
        y + 6 + bob
    );

    ctx.stroke();


    /*
     * Cover overlay:
     * furniture/debris hides part of survivor.
     */

    if (
        survivor.hidden &&
        survivor.cover
    ) {

        ctx.fillStyle =
            "rgba(10,14,16,0.35)";

        ctx.fillRect(
            survivor.cover.x,
            survivor.cover.y,
            survivor.cover.width,
            survivor.cover.height
        );
    }

    ctx.restore();
}


/* =========================================================
   PLAYER DRAWING
   ========================================================= */

function drawFlashlight() {

    let angle = 0;

    if (
        player.facing === "right"
    ) {
        angle = 0;
    } else if (
        player.facing === "left"
    ) {
        angle = Math.PI;
    } else if (
        player.facing === "up"
    ) {
        angle = -Math.PI / 2;
    } else {
        angle = Math.PI / 2;
    }

    angle +=
        player.flashlightAngle;

    const beamLength =
        145;

    const spread =
        0.34;

    ctx.save();

    /*
     * Outer subtle glow.
     */

    const glow =
        ctx.createRadialGradient(
            player.x,
            player.y,
            5,
            player.x,
            player.y,
            beamLength
        );

    glow.addColorStop(
        0,
        "rgba(255,220,155,0.08)"
    );

    glow.addColorStop(
        1,
        "rgba(255,210,140,0)"
    );

    ctx.fillStyle =
        glow;

    ctx.beginPath();

    ctx.arc(
        player.x,
        player.y,
        beamLength,
        0,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Main cone.
     */

    const gradient =
        ctx.createLinearGradient(
            player.x,
            player.y,
            player.x +
                Math.cos(angle) *
                beamLength,
            player.y +
                Math.sin(angle) *
                beamLength
        );

    gradient.addColorStop(
        0,
        "rgba(255,225,170,0.16)"
    );

    gradient.addColorStop(
        0.55,
        "rgba(255,215,150,0.045)"
    );

    gradient.addColorStop(
        1,
        "rgba(255,215,150,0)"
    );

    ctx.fillStyle =
        gradient;

    ctx.beginPath();

    ctx.moveTo(
        player.x,
        player.y
    );

    ctx.arc(
        player.x,
        player.y,
        beamLength,
        angle - spread,
        angle + spread
    );

    ctx.closePath();

    ctx.fill();


    /*
     * Fine beam edges.
     */

    ctx.strokeStyle =
        "rgba(255,224,170,0.07)";

    ctx.lineWidth = 1;

    ctx.beginPath();

    ctx.moveTo(
        player.x,
        player.y
    );

    ctx.lineTo(
        player.x +
            Math.cos(
                angle - spread
            ) *
            beamLength,
        player.y +
            Math.sin(
                angle - spread
            ) *
            beamLength
    );

    ctx.moveTo(
        player.x,
        player.y
    );

    ctx.lineTo(
        player.x +
            Math.cos(
                angle + spread
            ) *
            beamLength,
        player.y +
            Math.sin(
                angle + spread
            ) *
            beamLength
    );

    ctx.stroke();

    ctx.restore();
}


function drawPlayer() {

    const x =
        player.x;

    const y =
        player.y;

    const breathing =
        Math.sin(
            player.breathTime
        ) *
        0.7;

    const bob =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 1.5
            : breathing;

    const legMotion =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 2.5
            : 0;


    /*
     * Flashlight is rendered before
     * the character.
     */

    drawFlashlight();


    /*
     * Interaction radius.
     */

    const radiusGlow =
        ctx.createRadialGradient(
            x,
            y,
            2,
            x,
            y,
            player.interactionRadius
        );

    radiusGlow.addColorStop(
        0,
        "rgba(255,164,68,0.09)"
    );

    radiusGlow.addColorStop(
        1,
        "rgba(255,164,68,0)"
    );

    ctx.fillStyle =
        radiusGlow;

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        player.interactionRadius,
        0,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Shadow.
     */

    ctx.fillStyle =
        "rgba(0,0,0,0.48)";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y + 18,
        15,
        6,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Boots.
     */

    ctx.fillStyle =
        "#111619";

    ctx.fillRect(
        x - 9,
        y + 7 + bob,
        7,
        12 + legMotion
    );

    ctx.fillRect(
        x + 2,
        y + 7 + bob,
        7,
        12 - legMotion
    );


    /*
     * Body gradient.
     */

    const bodyGradient =
        ctx.createLinearGradient(
            x - 12,
            y - 6,
            x + 12,
            y + 12
        );

    bodyGradient.addColorStop(
        0,
        "#46545a"
    );

    bodyGradient.addColorStop(
        0.5,
        "#283136"
    );

    bodyGradient.addColorStop(
        1,
        "#151b1e"
    );

    ctx.fillStyle =
        bodyGradient;

    ctx.beginPath();

    ctx.roundRect(
        x - 11,
        y - 6 + bob,
        22,
        18,
        4
    );

    ctx.fill();


    /*
     * Emergency vest.
     */

    ctx.strokeStyle =
        "#ffad4f";

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(
        x - 8,
        y - 3 + bob
    );

    ctx.lineTo(
        x + 8,
        y - 3 + bob
    );

    ctx.stroke();


    /*
     * Reflective vest strips.
     */

    ctx.strokeStyle =
        "#f3d79d";

    ctx.lineWidth = 1.4;

    ctx.beginPath();

    ctx.moveTo(
        x - 5,
        y - 5 + bob
    );

    ctx.lineTo(
        x - 5,
        y + 10 + bob
    );

    ctx.moveTo(
        x + 5,
        y - 5 + bob
    );

    ctx.lineTo(
        x + 5,
        y + 10 + bob
    );

    ctx.stroke();


    /*
     * Radio.
     */

    ctx.fillStyle =
        "#151b1e";

    ctx.fillRect(
        x + 9,
        y - 2 + bob,
        5,
        9
    );

    ctx.strokeStyle =
        "#657277";

    ctx.strokeRect(
        x + 9,
        y - 2 + bob,
        5,
        9
    );

    /*
     * Radio antenna.
     */

    ctx.beginPath();

    ctx.moveTo(
        x + 11,
        y - 2 + bob
    );

    ctx.lineTo(
        x + 13,
        y - 8 + bob
    );

    ctx.stroke();


    /*
     * Head.
     */

    ctx.fillStyle =
        "#bd845f";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 12 + bob,
        7,
        0,
        Math.PI * 2
    );

    ctx.fill();


    /*
     * Helmet.
     */

    ctx.fillStyle =
        "#d8922d";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 14 + bob,
        8,
        Math.PI,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillRect(
        x - 8,
        y - 14 + bob,
        16,
        3
    );


    /*
     * Helmet emergency stripe.
     */

    ctx.strokeStyle =
        "#f2d596";

    ctx.lineWidth = 1;

    ctx.beginPath();

    ctx.arc(
        x,
        y - 14 + bob,
        6,
        Math.PI +
            0.3,
        Math.PI * 2 -
            0.3
    );

    ctx.stroke();


    /*
     * Directional visor.
     */

    ctx.fillStyle =
        "rgba(182,224,235,0.9)";

    if (
        player.facing === "left"
    ) {

        ctx.fillRect(
            x - 9,
            y - 14 + bob,
            4,
            3
        );

    } else if (
        player.facing === "right"
    ) {

        ctx.fillRect(
            x + 5,
            y - 14 + bob,
            4,
            3
        );

    } else if (
        player.facing === "up"
    ) {

        ctx.fillRect(
            x - 5,
            y - 21 + bob,
            10,
            2
        );

    } else {

        ctx.fillRect(
            x - 5,
            y - 8 + bob,
            10,
            2
        );
    }


    /*
     * Shoulder equipment.
     */

    ctx.fillStyle =
        "#566168";

    ctx.fillRect(
        x - 14,
        y - 3 + bob,
        4,
        8
    );

    ctx.fillRect(
        x + 10,
        y - 3 + bob,
        4,
        8
    );


    /*
     * Small rescue-tool pack.
     */

    ctx.fillStyle =
        "#242b2f";

    ctx.fillRect(
        x - 13,
        y + 1 + bob,
        4,
        9
    );
}


/* =========================================================
   ENVIRONMENT
   ========================================================= */

function drawFloor() {

    ctx.fillStyle =
        "#151a1c";

    ctx.fillRect(
        0,
        0,
        WORLD.width,
        WORLD.height
    );

    ctx.fillStyle =
        "#242a2c";

    ctx.fillRect(
        60,
        65,
        980,
        550
    );


    /*
     * Cracked floor tiles.
     */

    ctx.strokeStyle =
        "rgba(255,255,255,0.035)";

    ctx.lineWidth = 1;

    for (
        let x = 60;
        x <= 1040;
        x += 42
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            65
        );

        ctx.lineTo(
            x,
            615
        );

        ctx.stroke();
    }

    for (
        let y = 65;
        y <= 615;
        y += 42
    ) {

        ctx.beginPath();

        ctx.moveTo(
            60,
            y
        );

        ctx.lineTo(
            1040,
            y
        );

        ctx.stroke();
    }


    drawRoomZone(
        60,
        65,
        270,
        235,
        "ROOM A"
    );

    drawRoomZone(
        350,
        85,
        330,
        375,
        "ROOM B"
    );

    drawRoomZone(
        700,
        340,
        340,
        275,
        "ROOM C"
    );

    drawRoomZone(
        840,
        65,
        200,
        190,
        "STORAGE"
    );

    ctx.fillStyle =
        "rgba(255,255,255,0.018)";

    ctx.fillRect(
        350,
        480,
        690,
        135
    );
}


function drawRoomZone(
    x,
    y,
    width,
    height,
    label
) {

    ctx.fillStyle =
        "rgba(255,255,255,0.012)";

    ctx.fillRect(
        x,
        y,
        width,
        height
    );

    ctx.fillStyle =
        "rgba(255,180,90,0.13)";

    ctx.font =
        "700 9px Arial";

    ctx.fillText(
        label,
        x + 13,
        y + 17
    );
}


/* =========================================================
   CRACKS
   ========================================================= */

function drawCracks() {

    const cracks = [

        {
            x: 125,
            y: 260,
            scale: 1.2
        },

        {
            x: 470,
            y: 310,
            scale: 1
        },

        {
            x: 760,
            y: 290,
            scale: 1.35
        },

        {
            x: 920,
            y: 450,
            scale: 0.9
        },

        {
            x: 620,
            y: 555,
            scale: 1.15
        }
    ];


    cracks.forEach(
        crack => {

            ctx.save();

            ctx.translate(
                crack.x,
                crack.y
            );

            ctx.scale(
                crack.scale,
                crack.scale
            );

            ctx.strokeStyle =
                "rgba(5,8,9,0.7)";

            ctx.lineWidth = 2;

            ctx.beginPath();

            ctx.moveTo(
                0,
                0
            );

            ctx.lineTo(
                12,
                9
            );

            ctx.lineTo(
                5,
                24
            );

            ctx.lineTo(
                20,
                34
            );

            ctx.moveTo(
                12,
                9
            );

            ctx.lineTo(
                27,
                2
            );

            ctx.moveTo(
                5,
                24
            );

            ctx.lineTo(
                -8,
                34
            );

            ctx.stroke();

            ctx.restore();
        }
    );
}


/* =========================================================
   WARNING TAPE
   ========================================================= */

function drawWarningTape() {

    const tape = [

        {
            x: 63,
            y: 296,
            width: 110
        },

        {
            x: 700,
            y: 318,
            width: 100
        },

        {
            x: 840,
            y: 273,
            width: 100
        }
    ];


    tape.forEach(
        segment => {

            ctx.fillStyle =
                "rgba(255,184,56,0.85)";

            ctx.fillRect(
                segment.x,
                segment.y,
                segment.width,
                6
            );

            ctx.fillStyle =
                "rgba(25,25,20,0.85)";

            for (
                let x =
                    segment.x - 10;
                x <
                    segment.x +
                    segment.width;
                x += 24
            ) {

                ctx.beginPath();

                ctx.moveTo(
                    x,
                    segment.y
                );

                ctx.lineTo(
                    x + 9,
                    segment.y
                );

                ctx.lineTo(
                    x - 1,
                    segment.y + 6
                );

                ctx.lineTo(
                    x - 10,
                    segment.y + 6
                );

                ctx.closePath();

                ctx.fill();
            }
        }
    );
}


/* =========================================================
   OBSTACLE DRAWING
   ========================================================= */

function drawWall(
    obstacle
) {

    const gradient =
        ctx.createLinearGradient(
            obstacle.x,
            obstacle.y,
            obstacle.x +
                obstacle.width,
            obstacle.y +
                obstacle.height
        );

    gradient.addColorStop(
        0,
        "#343d40"
    );

    gradient.addColorStop(
        0.5,
        "#252d30"
    );

    gradient.addColorStop(
        1,
        "#171d20"
    );

    ctx.fillStyle =
        gradient;

    ctx.fillRect(
        obstacle.x,
        obstacle.y,
        obstacle.width,
        obstacle.height
    );

    ctx.strokeStyle =
        "rgba(255,255,255,0.09)";

    ctx.strokeRect(
        obstacle.x + 0.5,
        obstacle.y + 0.5,
        obstacle.width - 1,
        obstacle.height - 1
    );
}


function drawDebris(
    obstacle
) {

    ctx.save();

    ctx.translate(
        obstacle.x +
            obstacle.width /
            2,

        obstacle.y +
            obstacle.height /
            2
    );

    ctx.fillStyle =
        "#4a4740";

    ctx.fillRect(
        -obstacle.width /
            2,

        -obstacle.height /
            2,

        obstacle.width,
        obstacle.height
    );

    ctx.fillStyle =
        "#625c51";

    ctx.fillRect(
        -obstacle.width /
            2 + 4,

        -obstacle.height /
            2 + 4,

        obstacle.width *
            0.35,

        obstacle.height *
            0.25
    );

    ctx.strokeStyle =
        "rgba(0,0,0,0.55)";

    ctx.strokeRect(
        -obstacle.width /
            2,

        -obstacle.height /
            2,

        obstacle.width,
        obstacle.height
    );

    ctx.restore();
}


function drawFurniture(
    obstacle
) {

    ctx.fillStyle =
        "#303638";

    ctx.fillRect(
        obstacle.x,
        obstacle.y,
        obstacle.width,
        obstacle.height
    );

    ctx.strokeStyle =
        "#555c5e";

    ctx.strokeRect(
        obstacle.x + 1,
        obstacle.y + 1,
        obstacle.width - 2,
        obstacle.height - 2
    );

    ctx.strokeStyle =
        "rgba(255,173,83,0.25)";

    ctx.beginPath();

    ctx.moveTo(
        obstacle.x + 5,
        obstacle.y +
            obstacle.height *
            0.3
    );

    ctx.lineTo(
        obstacle.x +
            obstacle.width *
            0.7,

        obstacle.y +
            obstacle.height *
            0.65
    );

    ctx.stroke();
}


function drawDoor(
    obstacle
) {

    ctx.fillStyle =
        "#7a522e";

    ctx.fillRect(
        obstacle.x,
        obstacle.y,
        obstacle.width,
        obstacle.height
    );

    ctx.strokeStyle =
        "#d18c45";

    ctx.strokeRect(
        obstacle.x + 2,
        obstacle.y + 2,
        obstacle.width - 4,
        obstacle.height - 4
    );

    ctx.fillStyle =
        "#e8bc6b";

    ctx.beginPath();

    ctx.arc(
        obstacle.x +
            obstacle.width /
            2,

        obstacle.y +
            obstacle.height /
            2,

        2,

        0,
        Math.PI * 2
    );

    ctx.fill();
}


function drawBlockedDoor(
    obstacle
) {

    drawDoor(
        obstacle
    );

    ctx.strokeStyle =
        "#ff554c";

    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(
        obstacle.x - 3,
        obstacle.y
    );

    ctx.lineTo(
        obstacle.x +
            obstacle.width + 3,

        obstacle.y +
            obstacle.height
    );

    ctx.moveTo(
        obstacle.x +
            obstacle.width + 3,

        obstacle.y
    );

    ctx.lineTo(
        obstacle.x - 3,

        obstacle.y +
            obstacle.height
    );

    ctx.stroke();

    ctx.lineWidth = 1;
}


/* =========================================================
   EMERGENCY LIGHTS
   ========================================================= */

function setupEmergencyLights() {

    emergencyLights = [

        {
            x: 88,
            y: 95,
            phase: 0
        },

        {
            x: 370,
            y: 105,
            phase: 1.4
        },

        {
            x: 715,
            y: 105,
            phase: 2.3
        },

        {
            x: 965,
            y: 355,
            phase: 0.7
        },

        {
            x: 965,
            y: 590,
            phase: 1.9
        }
    ];
}


function drawEmergencyLights(
    time
) {

    emergencyLights.forEach(
        light => {

            const pulse =
                0.55 +
                Math.sin(
                    time *
                    0.004 +
                    light.phase
                ) *
                0.35;

            const glow =
                ctx.createRadialGradient(
                    light.x,
                    light.y,
                    1,
                    light.x,
                    light.y,
                    48
                );

            glow.addColorStop(
                0,
                "rgba(255,60,45,0.5)"
            );

            glow.addColorStop(
                1,
                "rgba(255,40,30,0)"
            );

            ctx.fillStyle =
                glow;

            ctx.globalAlpha =
                pulse *
                0.25;

            ctx.beginPath();

            ctx.arc(
                light.x,
                light.y,
                48,
                0,
                Math.PI * 2
            );

            ctx.fill();

            ctx.globalAlpha =
                1;

            ctx.fillStyle =
                "#5c2725";

            ctx.fillRect(
                light.x - 5,
                light.y - 3,
                10,
                6
            );

            ctx.fillStyle =
                `rgba(255,75,55,${pulse})`;

            ctx.beginPath();

            ctx.arc(
                light.x,
                light.y,
                3,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }
    );
}


/* =========================================================
   DUST
   ========================================================= */

function createParticles() {

    dustParticles =
        [];

    for (
        let i = 0;
        i < 85;
        i++
    ) {

        dustParticles.push({

            x:
                60 +
                Math.random() *
                980,

            y:
                65 +
                Math.random() *
                550,

            radius:
                0.5 +
                Math.random() *
                1.6,

            speed:
                5 +
                Math.random() *
                10,

            phase:
                Math.random() *
                Math.PI *
                2,

            alpha:
                0.08 +
                Math.random() *
                0.13
        });
    }
}


function updateParticles(
    dt
) {

    dustParticles.forEach(
        particle => {

            particle.y +=
                particle.speed *
                dt;

            particle.x +=
                Math.sin(
                    particle.y *
                    0.02 +
                    particle.phase
                ) *
                0.08;

            if (
                particle.y >
                610
            ) {

                particle.y =
                    70;
            }
        }
    );
}


function drawParticles() {

    ctx.save();

    dustParticles.forEach(
        particle => {

            ctx.globalAlpha =
                particle.alpha;

            ctx.fillStyle =
                "#d8c4a0";

            ctx.beginPath();

            ctx.arc(
                particle.x,
                particle.y,
                particle.radius,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }
    );

    ctx.restore();
}


/* =========================================================
   DAMAGE DETAILS
   ========================================================= */

function drawDamageDetails() {

    const fragments = [

        [170, 275, 7],
        [183, 281, 4],

        [560, 325, 6],
        [572, 330, 3],

        [865, 435, 7],
        [875, 441, 4],

        [335, 550, 5],
        [347, 556, 3]
    ];

    ctx.fillStyle =
        "rgba(126,119,103,0.7)";

    fragments.forEach(
        fragment => {

            ctx.beginPath();

            ctx.moveTo(
                fragment[0],
                fragment[1]
            );

            ctx.lineTo(
                fragment[0] +
                    fragment[2],

                fragment[1] - 2
            );

            ctx.lineTo(
                fragment[0] +
                    fragment[2] /
                    2,

                fragment[1] +
                    fragment[2]
            );

            ctx.closePath();

            ctx.fill();
        }
    );


    /*
     * Emergency exit.
     */

    ctx.fillStyle =
        "rgba(100,220,140,0.07)";

    ctx.fillRect(
        950,
        550,
        50,
        60
    );

    ctx.strokeStyle =
        "rgba(100,220,140,0.55)";

    ctx.strokeRect(
        950,
        550,
        50,
        60
    );

    ctx.fillStyle =
        "rgba(120,230,150,0.8)";

    ctx.font =
        "700 8px Arial";

    ctx.fillText(
        "EXIT",
        965,
        582
    );
}


/* =========================================================
   WORLD RENDERING
   ========================================================= */

function drawWorld(
    time
) {

    ctx.clearRect(
        0,
        0,
        WORLD.width,
        WORLD.height
    );

    drawFloor();

    drawDamageDetails();

    drawCracks();

    drawWarningTape();

    obstacles.forEach(
        obstacle =>
            obstacle.draw()
    );

    /*
     * Survivors are rendered before
     * the player so the player can move
     * naturally around them.
     */

    drawSurvivors();

    drawEmergencyLights(
        time
    );

    drawParticles();

    drawPlayer();


    /*
     * Subtle screen damage overlay.
     */

    const vignette =
        ctx.createRadialGradient(
            WORLD.width / 2,
            WORLD.height / 2,
            180,
            WORLD.width / 2,
            WORLD.height / 2,
            650
        );

    vignette.addColorStop(
        0,
        "rgba(0,0,0,0)"
    );

    vignette.addColorStop(
        1,
        "rgba(0,0,0,0.34)"
    );

    ctx.fillStyle =
        vignette;

    ctx.fillRect(
        0,
        0,
        WORLD.width,
        WORLD.height
    );
}


/* =========================================================
   PROXIMITY SENSOR
   ========================================================= */

function getNearestObstacleDistance() {

    let nearest =
        Infinity;

    obstacles.forEach(
        obstacle => {

            const closestX =
                clamp(
                    player.x,
                    obstacle.x,
                    obstacle.x +
                        obstacle.width
                );

            const closestY =
                clamp(
                    player.y,
                    obstacle.y,
                    obstacle.y +
                        obstacle.height
                );

            const d =
                distance(
                    player.x,
                    player.y,
                    closestX,
                    closestY
                );

            nearest =
                Math.min(
                    nearest,
                    d
                );
        }
    );

    return nearest;
}


/* =========================================================
   HUD
   ========================================================= */

function updateHUD() {

    document
        .getElementById(
            "timerDisplay"
        )
        .textContent =
        Math.ceil(
            gameTime
        )
        .toString()
        .padStart(
            2,
            "0"
        );


    document
        .getElementById(
            "scoreDisplay"
        )
        .textContent =
        score
            .toString()
            .padStart(
                4,
                "0"
            );


    const timer =
        document.getElementById(
            "timerDisplay"
        );

    timer.style.color =
        gameTime <= 15
            ? "#ff5047"
            : "#ffb967";


    document
        .getElementById(
            "foundDisplay"
        )
        .textContent =
        survivorsFound;


    document
        .getElementById(
            "rescuedDisplay"
        )
        .textContent =
        survivorsRescued;


    document
        .getElementById(
            "remainingDisplay"
        )
        .textContent =
        survivors.length -
        survivorsRescued;


    /*
     * Phase 6 status indicators.
     */

    document
        .getElementById(
            "healthValue"
        )
        .textContent =
        "100%";

    document
        .getElementById(
            "healthFill"
        )
        .style.width =
        "100%";

    document
        .getElementById(
            "stabilityValue"
        )
        .textContent =
        "92%";

    document
        .getElementById(
            "stabilityFill"
        )
        .style.width =
        "92%";
}


function updateProximityHUD() {

    const nearest =
        getNearestObstacleDistance();

    const warning =
        document.getElementById(
            "warningText"
        );

    if (
        nearest <
        22
    ) {

        warning.textContent =
            "OBSTACLE CONTACT RISK";

    } else if (
        nearest <
        45
    ) {

        warning.textContent =
            "DAMAGE PROXIMITY HIGH";

    } else {

        warning.textContent =
            "MONITOR DAMAGE";
    }
}


/* =========================================================
   COMMUNICATION SYSTEM
   ========================================================= */

function addCommunicationMessage(
    message,
    warning = false
) {

    const feed =
        document.getElementById(
            "communicationFeed"
        );

    const row =
        document.createElement(
            "div"
        );

    row.className =
        "comm-message";

    if (
        warning
    ) {
        row.classList.add(
            "warning"
        );
    }

    const time =
        Math.floor(
            72 -
            gameTime
        );

    const minutes =
        Math.floor(
            time / 60
        )
            .toString()
            .padStart(
                2,
                "0"
            );

    const seconds =
        (time % 60)
            .toString()
            .padStart(
                2,
                "0"
            );

    row.innerHTML = `
        <span class="comm-time">
            ${minutes}:${seconds}
        </span>

        <span>
            ${message}
        </span>
    `;

    feed.appendChild(
        row
    );

    while (
        feed.children.length >
        6
    ) {
        feed.removeChild(
            feed.firstChild
        );
    }

    feed.scrollTop =
        feed.scrollHeight;
}


/* =========================================================
   TIMER
   ========================================================= */

function updateTimer(
    dt
) {

    gameTime -= dt;

    if (
        gameTime <= 0
    ) {

        gameTime = 0;

        endMission(
            false,
            "TIME EXPIRED — THE SEARCH WINDOW HAS CLOSED."
        );
    }

    updateHUD();
}


/* =========================================================
   MISSION CONTROL
   ========================================================= */

function resetMission() {

    gameTime = 72;

    score = 0;

    survivorsFound = 0;

    survivorsRescued = 0;

    currentDetection =
        null;


    player.x = 120;
    player.y = 230;

    player.vx = 0;
    player.vy = 0;

    player.facing =
        "down";

    player.walkTime =
        0;

    player.breathTime =
        0;


    survivors.forEach(
        survivor => {

            survivor.detected =
                false;

            survivor.rescued =
                false;
        }
    );


    document
        .getElementById(
            "titleOverlay"
        )
        .classList.remove(
            "hidden"
        );


    document
        .getElementById(
            "messageOverlay"
        )
        .classList.add(
            "hidden"
        );


    document
        .getElementById(
            "detectionAlert"
        )
        .classList.add(
            "hidden"
        );


    document
        .getElementById(
            "objectiveState"
        )
        .textContent =
        "LOCATE SURVIVORS";


    document
        .getElementById(
            "bottomObjective"
        )
        .textContent =
        "SEARCH BUILDING FOR SURVIVORS";


    document
        .getElementById(
            "missionDisplay"
        )
        .textContent =
        "SEARCH";


    document
        .getElementById(
            "missionStatus"
        )
        .textContent =
        "EMERGENCY ACTIVE";


    updateSurvivorHUD();

    updateHUD();
}


function startMission() {

    gameState =
        "playing";

    document
        .getElementById(
            "titleOverlay"
        )
        .classList.add(
            "hidden"
        );

    document
        .getElementById(
            "messageOverlay"
        )
        .classList.add(
            "hidden"
        );

    lastTime =
        performance.now();

    addCommunicationMessage(
        "SEARCH OPERATION STARTED",
        true
    );

    requestAnimationFrame(
        gameLoop
    );
}


function endMission(
    success,
    message
) {

    if (
        gameState !==
        "playing"
    ) {
        return;
    }

    gameState =
        success
            ? "complete"
            : "gameover";


    document
        .getElementById(
            "messageOverlay"
        )
        .classList.remove(
            "hidden"
        );


    document
        .getElementById(
            "messageTitle"
        )
        .textContent =
        success
            ? "MISSION COMPLETE"
            : "MISSION FAILED";


    document
        .getElementById(
            "messageText"
        )
        .textContent =
        message;


    document
        .getElementById(
            "messageIcon"
        )
        .textContent =
        success
            ? "✓"
            : "!";


    document
        .getElementById(
            "missionStatus"
        )
        .textContent =
        success
            ? "MISSION COMPLETE"
            : "MISSION FAILED";
}


/* =========================================================
   MAIN LOOP
   ========================================================= */

function gameLoop(
    timestamp
) {

    if (
        gameState !==
        "playing"
    ) {

        drawWorld(
            timestamp
        );

        return;
    }


    let dt =
        (
            timestamp -
            lastTime
        ) / 1000;

    /*
     * Prevent giant frame jumps.
     */

    dt =
        Math.min(
            dt,
            0.033
        );

    lastTime =
        timestamp;


    updatePlayer(
        dt
    );

    updateSurvivors();

    updateTimer(
        dt
    );

    updateParticles(
        dt
    );

    updateProximityHUD();


    /*
     * The canvas is continuously
     * redrawn, allowing the officer's
     * breathing, walking, flashlight,
     * survivor markers, lights and
     * dust to animate.
     */

    drawWorld(
        timestamp
    );


    requestAnimationFrame(
        gameLoop
    );
}


/* =========================================================
   BUTTONS
   ========================================================= */

document
    .getElementById(
        "startButton"
    )
    .addEventListener(
        "click",
        startMission
    );


document
    .getElementById(
        "restartButton"
    )
    .addEventListener(
        "click",
        () => {

            resetMission();

            startMission();
        }
    );


/* =========================================================
   INITIALIZATION
   ========================================================= */

function init() {

    buildMap();

    setupEmergencyLights();

    createParticles();

    updateHUD();

    updateSurvivorHUD();

    drawWorld(
        performance.now()
    );
}

init();
"use strict";

/* =========================================================
   QUAKE RESCUE
   PHASE 8 + PHASE 9
   Survivor Rescue + Professional Scoring
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const WORLD = {
  width: 1200,
  height: 700
};

const PLAYER_SPEED = 185;
const PLAYER_WIDTH = 22;
const PLAYER_HEIGHT = 30;

const MISSION_TIME = 72;
const RESCUE_TIME = 2.0;

const keys = Object.create(null);

let gameRunning = false;
let missionComplete = false;
let lastTime = 0;
let elapsedMissionTime = 0;
let remainingTime = MISSION_TIME;

let score = 0;
let health = 100;

let rescueCandidate = null;
let activeRescue = null;

let combo = 1;
let lastRescueTime = -999;
const COMBO_WINDOW = 7;

let exitRewardGiven = false;

const particles = [];
const dustParticles = [];
const messages = [];

const scorePopupContainer = document.getElementById("scorePopups");

/* =========================================================
   INPUT
========================================================= */

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (
    ["w", "a", "s", "d", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"]
      .includes(key)
  ) {
    event.preventDefault();
  }

  keys[key] = true;
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

function isMoveKeyDown() {
  return (
    keys.w ||
    keys.a ||
    keys.s ||
    keys.d ||
    keys.arrowup ||
    keys.arrowdown ||
    keys.arrowleft ||
    keys.arrowright
  );
}

/* =========================================================
   UTILITY
========================================================= */

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function circleRectCollision(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.width);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.height);

  const dx = circle.x - closestX;
  const dy = circle.y - closestY;

  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

function centerOfRect(rect) {
  return {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2
  };
}

function formatScore(value) {
  return Math.max(0, Math.floor(value))
    .toString()
    .padStart(6, "0");
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

/* =========================================================
   OBSTACLE SYSTEM
========================================================= */

class Obstacle {
  constructor(x, y, width, height, type, options = {}) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = type;
    this.blocking = options.blocking !== false;
    this.label = options.label || "";
    this.damaged = options.damaged || false;
  }

  get rect() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }

  draw() {
    const r = this.rect;

    if (this.type === "wall") {
      drawWall(r);
    }

    if (this.type === "door") {
      drawDoor(r, this.blocking);
    }

    if (this.type === "furniture") {
      drawFurniture(r);
    }

    if (this.type === "debris") {
      drawDebris(r);
    }
  }
}

/* =========================================================
   BUILDING MAP
========================================================= */

const obstacles = [];

/* Outer building walls */
obstacles.push(
  new Obstacle(55, 55, 1090, 18, "wall"),
  new Obstacle(55, 627, 1090, 18, "wall"),
  new Obstacle(55, 55, 18, 590, "wall"),
  new Obstacle(1127, 55, 18, 590, "wall")
);

/* Room boundaries */
obstacles.push(
  new Obstacle(73, 250, 265, 14, "wall"),
  new Obstacle(73, 480, 265, 14, "wall"),

  new Obstacle(338, 73, 14, 177, "wall"),
  new Obstacle(338, 264, 14, 216, "wall"),

  new Obstacle(590, 73, 14, 210, "wall"),
  new Obstacle(590, 297, 14, 330, "wall"),

  new Obstacle(860, 73, 14, 215, "wall"),
  new Obstacle(860, 305, 14, 322, "wall"),

  new Obstacle(874, 250, 253, 14, "wall"),
  new Obstacle(874, 480, 253, 14, "wall")
);

/* Doors */
obstacles.push(
  new Obstacle(335, 184, 20, 55, "door", {
    blocking: false,
    label: "ROOM A DOOR"
  }),

  new Obstacle(335, 350, 20, 55, "door", {
    blocking: false,
    label: "HALL DOOR"
  }),

  new Obstacle(587, 175, 20, 70, "door", {
    blocking: true,
    label: "BLOCKED DOOR"
  }),

  new Obstacle(857, 160, 20, 70, "door", {
    blocking: false,
    label: "ROOM C DOOR"
  }),

  new Obstacle(857, 380, 20, 70, "door", {
    blocking: true,
    label: "BLOCKED STORAGE DOOR"
  })
);

/* Large furniture */
obstacles.push(
  new Obstacle(125, 115, 130, 48, "furniture"),
  new Obstacle(130, 310, 95, 42, "furniture"),
  new Obstacle(245, 370, 58, 72, "furniture"),

  new Obstacle(430, 105, 110, 45, "furniture"),
  new Obstacle(420, 390, 125, 45, "furniture"),

  new Obstacle(650, 105, 105, 46, "furniture"),
  new Obstacle(690, 370, 110, 48, "furniture"),

  new Obstacle(930, 110, 130, 45, "furniture"),
  new Obstacle(950, 360, 105, 55, "furniture"),

  new Obstacle(930, 515, 120, 45, "furniture")
);

/* Debris */
obstacles.push(
  new Obstacle(260, 190, 55, 48, "debris", { damaged: true }),
  new Obstacle(390, 275, 82, 56, "debris", { damaged: true }),
  new Obstacle(535, 505, 85, 52, "debris", { damaged: true }),
  new Obstacle(735, 190, 72, 45, "debris", { damaged: true }),
  new Obstacle(910, 280, 65, 55, "debris", { damaged: true }),
  new Obstacle(1040, 430, 55, 48, "debris", { damaged: true })
);

/* =========================================================
   PLAYER
========================================================= */

const player = {
  x: 115,
  y: 575,
  width: PLAYER_WIDTH,
  height: PLAYER_HEIGHT,
  speed: PLAYER_SPEED,
  vx: 0,
  vy: 0,
  facing: "up",
  moving: false,
  walkTime: 0,
  breathTime: 0
};

/* =========================================================
   EXIT
========================================================= */

const exitZone = {
  x: 1065,
  y: 560,
  width: 52,
  height: 55
};

/* =========================================================
   SURVIVORS
========================================================= */

const survivors = [
  {
    id: "S-01",
    x: 190,
    y: 200,
    radius: 18,
    detected: false,
    rescued: false,
    hidden: true,
    cover: "furniture",
    rescueTime: 0,
    foundAt: 0
  },

  {
    id: "S-02",
    x: 510,
    y: 485,
    radius: 18,
    detected: false,
    rescued: false,
    hidden: true,
    cover: "debris",
    rescueTime: 0,
    foundAt: 0
  },

  {
    id: "S-03",
    x: 1010,
    y: 210,
    radius: 18,
    detected: false,
    rescued: false,
    hidden: false,
    cover: null,
    rescueTime: 0,
    foundAt: 0
  }
];

/* =========================================================
   DUST PARTICLES
========================================================= */

for (let i = 0; i < 55; i++) {
  dustParticles.push({
    x: randomRange(75, 1125),
    y: randomRange(75, 625),
    size: randomRange(0.6, 2.2),
    alpha: randomRange(0.06, 0.22),
    speed: randomRange(4, 12),
    drift: randomRange(-5, 5)
  });
}

/* =========================================================
   CRACK DATA
========================================================= */

const cracks = [
  [[105, 230], [125, 245], [118, 267], [145, 280]],
  [[300, 105], [286, 124], [303, 142], [285, 163]],
  [[370, 340], [394, 350], [383, 370], [410, 389]],
  [[620, 210], [640, 228], [632, 250], [659, 264]],
  [[810, 520], [830, 501], [822, 480], [846, 460]],
  [[1000, 300], [985, 325], [1004, 347], [985, 369]],
  [[170, 520], [190, 501], [207, 520], [225, 505]],
  [[720, 285], [700, 305], [716, 324], [695, 345]]
];

/* =========================================================
   MESSAGE SYSTEM
========================================================= */

function addMessage(text, important = false) {
  const time = Math.floor(elapsedMissionTime);
  messages.unshift({
    time,
    text,
    important
  });

  if (messages.length > 6) {
    messages.pop();
  }

  renderMessages();
}

function renderMessages() {
  const list = document.getElementById("messageList");

  list.innerHTML = messages
    .map((message, index) => {
      return `
        <div class="message ${index === 0 || message.important ? "latest" : ""}">
          <span class="time">${String(message.time).padStart(2, "0")}s</span>
          ${message.text}
        </div>
      `;
    })
    .join("");
}

/* =========================================================
   SCORING SYSTEM
========================================================= */

function addScore(points, label, worldPosition = null, comboText = "") {
  score += points;
  updateScoreHUD();

  if (worldPosition) {
    createScorePopup(
      worldPosition.x,
      worldPosition.y,
      `+${points}`,
      false
    );
  }

  if (comboText) {
    createScorePopup(
      worldPosition ? worldPosition.x : W / 2,
      worldPosition ? worldPosition.y + 25 : H / 2,
      comboText,
      true
    );
  }

  addMessage(`${label} +${points}`, true);
}

function updateScoreHUD() {
  document.getElementById("scoreDisplay").textContent =
    formatScore(score);
}

function createScorePopup(worldX, worldY, text, comboPopup) {
  const popup = document.createElement("div");

  popup.className = `score-popup ${comboPopup ? "combo" : ""}`;
  popup.textContent = text;

  const rect = canvas.getBoundingClientRect();

  const scaleX = rect.width / W;
  const scaleY = rect.height / H;

  popup.style.left = `${worldX * scaleX}px`;
  popup.style.top = `${worldY * scaleY}px`;

  scorePopupContainer.appendChild(popup);

  setTimeout(() => {
    popup.remove();
  }, 1200);
}

/* =========================================================
   SURVIVOR HUD
========================================================= */

function updateSurvivorHUD() {
  const found = survivors.filter(s => s.detected).length;
  const rescued = survivors.filter(s => s.rescued).length;
  const remaining = survivors.length - rescued;

  document.getElementById("foundCount").textContent =
    `${found}/${survivors.length}`;

  document.getElementById("rescuedCount").textContent =
    `${rescued}/${survivors.length}`;

  document.getElementById("remainingCount").textContent =
    remaining;

  document.getElementById("survivorList").innerHTML =
    survivors.map(s => {
      let status = "NOT LOCATED";

      if (s.rescued) {
        status = "RESCUED";
      } else if (s.detected) {
        status = "DETECTED";
      }

      return `
        <div class="survivor-entry ${
          s.rescued ? "rescued" : s.detected ? "detected" : ""
        }">
          <span>${s.id}</span>
          <small>${status}</small>
        </div>
      `;
    }).join("");

  document.getElementById("comboDisplay").textContent =
    `x${combo}`;
}

/* =========================================================
   PLAYER COLLISION
========================================================= */

function playerRectAt(x, y) {
  return {
    x,
    y,
    width: player.width,
    height: player.height
  };
}

function isBlocked(rect) {
  for (const obstacle of obstacles) {
    if (!obstacle.blocking) continue;

    if (rectsOverlap(rect, obstacle.rect)) {
      return obstacle;
    }
  }

  return null;
}

function movePlayer(dx, dy) {
  const originalX = player.x;
  const originalY = player.y;

  /* X axis */
  let nextX = player.x + dx;
  nextX = clamp(
    nextX,
    73,
    WORLD.width - 73 - player.width
  );

  const hitX = isBlocked(playerRectAt(nextX, player.y));

  if (!hitX) {
    player.x = nextX;
  } else {
    player.vx = 0;
  }

  /* Y axis */
  let nextY = player.y + dy;
  nextY = clamp(
    nextY,
    73,
    WORLD.height - 73 - player.height
  );

  const hitY = isBlocked(playerRectAt(player.x, nextY));

  if (!hitY) {
    player.y = nextY;
  } else {
    player.vy = 0;
  }

  const moved =
    Math.abs(player.x - originalX) > 0.01 ||
    Math.abs(player.y - originalY) > 0.01;

  return moved;
}

function getNearbyObstacle() {
  const expanded = {
    x: player.x - 28,
    y: player.y - 28,
    width: player.width + 56,
    height: player.height + 56
  };

  let nearest = null;
  let nearestDistance = Infinity;

  for (const obstacle of obstacles) {
    if (!obstacle.blocking) continue;

    if (rectsOverlap(expanded, obstacle.rect)) {
      const center = centerOfRect(obstacle);
      const d = Math.hypot(
        center.x - (player.x + player.width / 2),
        center.y - (player.y + player.height / 2)
      );

      if (d < nearestDistance) {
        nearest = obstacle;
        nearestDistance = d;
      }
    }
  }

  return nearest;
}

/* =========================================================
   SURVIVOR DETECTION
========================================================= */

function updateSurvivorDetection() {
  for (const survivor of survivors) {
    if (survivor.detected || survivor.rescued) {
      continue;
    }

    const playerCenter = {
      x: player.x + player.width / 2,
      y: player.y + player.height / 2
    };

    const d = distance(playerCenter, survivor);

    if (d <= 78) {
      survivor.detected = true;
      survivor.foundAt = elapsedMissionTime;

      addScore(
        50,
        `${survivor.id} DISCOVERED`,
        survivor
      );

      addMessage(
        `SURVIVOR DETECTED — ${survivor.id}`,
        true
      );
    }
  }

  updateSurvivorHUD();
}

/* =========================================================
   RESCUE SYSTEM
========================================================= */

function getRescueCandidate() {
  let nearest = null;
  let nearestDistance = Infinity;

  const playerCenter = {
    x: player.x + player.width / 2,
    y: player.y + player.height / 2
  };

  for (const survivor of survivors) {
    if (!survivor.detected || survivor.rescued) {
      continue;
    }

    const d = distance(playerCenter, survivor);

    if (d <= 62 && d < nearestDistance) {
      nearest = survivor;
      nearestDistance = d;
    }
  }

  return nearest;
}

function beginRescue(survivor) {
  if (!survivor || survivor.rescued) {
    return;
  }

  activeRescue = {
    survivor,
    elapsed: 0
  };

  document.getElementById("rescuePrompt").classList.remove("hidden");
  document.getElementById("rescueProgress").classList.remove("hidden");

  document.getElementById("rescueTarget").textContent =
    survivor.id;

  addMessage(`RESCUE STARTED — ${survivor.id}`, true);
}

function cancelRescue() {
  if (!activeRescue) {
    return;
  }

  addMessage(
    `RESCUE CANCELLED — ${activeRescue.survivor.id}`
  );

  activeRescue = null;

  document.getElementById("rescuePrompt").classList.add("hidden");
  document.getElementById("rescueProgress").classList.add("hidden");

  document.getElementById("rescueProgressFill").style.width = "0%";
  document.getElementById("rescuePercent").textContent = "0%";
}

function completeRescue(survivor) {
  survivor.rescued = true;
  survivor.rescueTime = elapsedMissionTime;

  activeRescue = null;

  document.getElementById("rescuePrompt").classList.add("hidden");
  document.getElementById("rescueProgress").classList.add("hidden");

  document.getElementById("rescueProgressFill").style.width = "100%";
  document.getElementById("rescuePercent").textContent = "100%";

  /* Combo logic */
  const timeSinceLastRescue =
    elapsedMissionTime - lastRescueTime;

  if (timeSinceLastRescue <= COMBO_WINDOW) {
    combo = clamp(combo + 1, 1, 5);
  } else {
    combo = 1;
  }

  lastRescueTime = elapsedMissionTime;

  const rescuePosition = {
    x: survivor.x,
    y: survivor.y - 25
  };

  /* Base rescue */
  addScore(
    500,
    `${survivor.id} RESCUED`,
    rescuePosition
  );

  /* Fast rescue bonus */
  const rescueDuration = survivor.foundAt
    ? elapsedMissionTime - survivor.foundAt
    : RESCUE_TIME;

  const fastRatio = clamp(
    1 - (rescueDuration - RESCUE_TIME) / 8,
    0,
    1
  );

  const fastBonus = Math.round(
    250 * fastRatio
  );

  if (fastBonus > 0) {
    addScore(
      fastBonus,
      "FAST RESCUE BONUS",
      {
        x: survivor.x,
        y: survivor.y - 45
      }
    );
  }

  /* Combo bonus */
  if (combo > 1) {
    const comboBonus = 100 * (combo - 1);

    addScore(
      comboBonus,
      `RESCUE COMBO x${combo}`,
      {
        x: survivor.x,
        y: survivor.y - 65
      },
      `COMBO x${combo}`
    );
  }

  createRescueCelebration(survivor);

  addMessage(
    `SURVIVOR RESCUED — ${survivor.id}`,
    true
  );

  updateSurvivorHUD();

  const rescuedCount =
    survivors.filter(s => s.rescued).length;

  if (rescuedCount === survivors.length) {
    document.getElementById("objectiveText").textContent =
      "ALL SURVIVORS RESCUED — REACH EXIT";

    addMessage(
      "ALL SURVIVORS ACCOUNTED FOR — EVACUATE",
      true
    );
  } else {
    document.getElementById("objectiveText").textContent =
      "CONTINUE SEARCH";
  }
}

function updateRescueSystem(dt) {
  rescueCandidate = getRescueCandidate();

  if (activeRescue) {
    const survivor = activeRescue.survivor;

    const stillNearby =
      distance(
        {
          x: player.x + player.width / 2,
          y: player.y + player.height / 2
        },
        survivor
      ) <= 68;

    if (!stillNearby || !keys.e) {
      cancelRescue();
      return;
    }

    activeRescue.elapsed += dt;

    const progress =
      clamp(activeRescue.elapsed / RESCUE_TIME, 0, 1);

    const percent = Math.round(progress * 100);

    document.getElementById("rescueProgressFill")
      .style.width = `${percent}%`;

    document.getElementById("rescuePercent")
      .textContent = `${percent}%`;

    if (progress >= 1) {
      completeRescue(survivor);
    }

    return;
  }

  if (rescueCandidate) {
    document.getElementById("rescuePrompt")
      .classList.remove("hidden");

    document.getElementById("rescueTarget")
      .textContent = rescueCandidate.id;

    if (keys.e) {
      beginRescue(rescueCandidate);
    }
  } else {
    document.getElementById("rescuePrompt")
      .classList.add("hidden");
  }
}

/* =========================================================
   RESCUE CELEBRATION
========================================================= */

function createRescueCelebration(survivor) {
  for (let i = 0; i < 30; i++) {
    const angle =
      Math.random() * Math.PI * 2;

    const speed =
      randomRange(35, 95);

    particles.push({
      x: survivor.x,
      y: survivor.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(0.5, 1.0),
      maxLife: 1,
      size: randomRange(2, 5),
      type: "rescue"
    });
  }

  particles.push({
    x: survivor.x,
    y: survivor.y,
    life: 0.5,
    maxLife: 0.5,
    radius: 10,
    type: "ring"
  });
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.life -= dt;

    if (p.type === "rescue") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    if (p.type === "ring") {
      p.radius += 90 * dt;
    }

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

/* =========================================================
   EXIT SCORING
========================================================= */

function checkExit() {
  const playerRect = playerRectAt(
    player.x,
    player.y
  );

  if (!rectsOverlap(playerRect, exitZone)) {
    return;
  }

  const allRescued =
    survivors.every(s => s.rescued);

  if (!allRescued) {
    if (
      elapsedMissionTime % 2 < 0.04
    ) {
      addMessage(
        "EXIT LOCKED — ALL SURVIVORS REQUIRED"
      );
    }

    return;
  }

  if (!exitRewardGiven) {
    exitRewardGiven = true;

    addScore(
      1000,
      "SAFE EVACUATION",
      {
        x: exitZone.x + exitZone.width / 2,
        y: exitZone.y
      }
    );

    completeMission(
      "SAFE EVACUATION"
    );
  }
}

/* =========================================================
   MISSION STATE
========================================================= */

function completeMission(title) {
  if (missionComplete) {
    return;
  }

  missionComplete = true;
  gameRunning = false;

  document.getElementById("missionStatus")
    .textContent = "COMPLETE";

  document.getElementById("objectiveText")
    .textContent = "MISSION COMPLETE";

  document.getElementById("resultTitle")
    .textContent = title;

  document.getElementById("finalScore")
    .textContent = formatScore(score);

  const rescued =
    survivors.filter(s => s.rescued).length;

  document.getElementById("finalSurvivors")
    .textContent = `${rescued} / ${survivors.length}`;

  document.getElementById("finalCombo")
    .textContent = `x${combo}`;

  document.getElementById("completeOverlay")
    .classList.remove("hidden");
}

function failMission() {
  gameRunning = false;

  document.getElementById("missionStatus")
    .textContent = "TIME EXPIRED";

  document.getElementById("playerMode")
    .textContent = "TIME EXPIRED";

  document.getElementById("resultTitle")
    .textContent = "TIME EXPIRED";

  document.getElementById("finalScore")
    .textContent = formatScore(score);

  const rescued =
    survivors.filter(s => s.rescued).length;

  document.getElementById("finalSurvivors")
    .textContent = `${rescued} / ${survivors.length}`;

  document.getElementById("finalCombo")
    .textContent = `x${combo}`;

  document.getElementById("completeOverlay")
    .classList.remove("hidden");
}

/* =========================================================
   PLAYER UPDATE
========================================================= */

function updatePlayer(dt) {
  if (!gameRunning) {
    player.moving = false;
    return;
  }

  let x = 0;
  let y = 0;

  if (keys.w || keys.arrowup) {
    y -= 1;
    player.facing = "up";
  }

  if (keys.s || keys.arrowdown) {
    y += 1;
    player.facing = "down";
  }

  if (keys.a || keys.arrowleft) {
    x -= 1;
    player.facing = "left";
  }

  if (keys.d || keys.arrowright) {
    x += 1;
    player.facing = "right";
  }

  const magnitude = Math.hypot(x, y);

  if (magnitude > 0) {
    x /= magnitude;
    y /= magnitude;

    player.vx = x * player.speed;
    player.vy = y * player.speed;
    player.moving = true;

    player.walkTime += dt * 9;
  } else {
    player.vx = lerp(player.vx, 0, 0.15);
    player.vy = lerp(player.vy, 0, 0.15);
    player.moving = false;
  }

  player.breathTime += dt;

  movePlayer(
    player.vx * dt,
    player.vy * dt
  );
}

/* =========================================================
   TIMER
========================================================= */

function updateTimer(dt) {
  if (!gameRunning) {
    return;
  }

  elapsedMissionTime += dt;

  remainingTime =
    Math.max(0, MISSION_TIME - elapsedMissionTime);

  document.getElementById("timerDisplay")
    .textContent = Math.ceil(remainingTime);

  if (remainingTime <= 0) {
    failMission();
  }
}

/* =========================================================
   DRAWING — BUILDING
========================================================= */

function drawFloor() {
  ctx.fillStyle = "#111820";
  ctx.fillRect(0, 0, W, H);

  /* Main building floor */
  ctx.fillStyle = "#1a2229";
  ctx.fillRect(73, 73, 1054, 554);

  /* Floor tiles */
  ctx.strokeStyle = "rgba(120, 135, 145, 0.08)";
  ctx.lineWidth = 1;

  for (let x = 73; x < 1127; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, 73);
    ctx.lineTo(x, 627);
    ctx.stroke();
  }

  for (let y = 73; y < 627; y += 38) {
    ctx.beginPath();
    ctx.moveTo(73, y);
    ctx.lineTo(1127, y);
    ctx.stroke();
  }

  /* Damaged floor patches */
  const damagedAreas = [
    [240, 165, 95, 65],
    [375, 250, 120, 75],
    [515, 470, 130, 70],
    [700, 180, 120, 75],
    [885, 265, 110, 75],
    [1000, 440, 95, 70]
  ];

  for (const area of damagedAreas) {
    ctx.fillStyle = "rgba(8, 11, 13, 0.38)";
    ctx.fillRect(...area);

    ctx.strokeStyle = "rgba(120, 105, 90, 0.25)";
    ctx.strokeRect(...area);
  }
}

function drawWallsAndRooms() {
  for (const obstacle of obstacles) {
    obstacle.draw();
  }

  /* Room labels */
  drawRoomLabel("ROOM A", 105, 92);
  drawRoomLabel("CENTRAL HALLWAY", 410, 82);
  drawRoomLabel("ROOM B", 625, 92);
  drawRoomLabel("ROOM C", 895, 92);
  drawRoomLabel("STORAGE", 895, 500);
  drawRoomLabel("ENTRANCE", 87, 590);

  /* Emergency exit */
  drawExit();
}

function drawRoomLabel(text, x, y) {
  ctx.save();

  ctx.fillStyle = "rgba(180, 195, 205, 0.22)";
  ctx.font = "700 8px Segoe UI, Arial";
  ctx.letterSpacing = "2px";
  ctx.fillText(text, x, y);

  ctx.restore();
}

function drawWall(rect) {
  ctx.save();

  ctx.fillStyle = "#29323a";
  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    Math.min(2, rect.height)
  );

  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.strokeRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.restore();
}

function drawDoor(rect, blocked) {
  ctx.save();

  if (blocked) {
    ctx.fillStyle = "#442c2c";
    ctx.strokeStyle = "rgba(255, 80, 60, 0.7)";
  } else {
    ctx.fillStyle = "#263c37";
    ctx.strokeStyle = "rgba(86, 226, 139, 0.35)";
  }

  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.lineWidth = 2;
  ctx.strokeRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.restore();
}

function drawFurniture(rect) {
  ctx.save();

  ctx.fillStyle = "#303b42";
  ctx.strokeStyle = "#56616a";
  ctx.lineWidth = 1;

  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.strokeRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(
    rect.x + 5,
    rect.y + 5,
    rect.width - 10,
    4
  );

  /* Furniture legs */
  if (rect.width > 50) {
    ctx.fillStyle = "#161c21";

    ctx.fillRect(
      rect.x + 6,
      rect.y + rect.height - 5,
      5,
      5
    );

    ctx.fillRect(
      rect.x + rect.width - 11,
      rect.y + rect.height - 5,
      5,
      5
    );
  }

  ctx.restore();
}

function drawDebris(rect) {
  ctx.save();

  ctx.fillStyle = "rgba(73, 67, 62, 0.95)";
  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  for (let i = 0; i < 8; i++) {
    const x = rect.x + Math.random() * rect.width;
    const y = rect.y + Math.random() * rect.height;

    ctx.fillStyle =
      i % 2
        ? "#6e6459"
        : "#49443f";

    ctx.fillRect(
      x,
      y,
      randomRange(5, 14),
      randomRange(4, 10)
    );
  }

  ctx.restore();
}

function drawCracks() {
  ctx.save();

  ctx.strokeStyle = "rgba(105, 112, 112, 0.45)";
  ctx.lineWidth = 1.4;

  for (const crack of cracks) {
    ctx.beginPath();

    crack.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point[0], point[1]);
      } else {
        ctx.lineTo(point[0], point[1]);
      }
    });

    ctx.stroke();
  }

  ctx.restore();
}

function drawWarningTape() {
  const strips = [
    [300, 230, 55, 7],
    [475, 326, 60, 7],
    [800, 235, 60, 7],
    [965, 480, 75, 7]
  ];

  for (const strip of strips) {
    ctx.save();

    ctx.fillStyle = "rgba(255, 178, 50, 0.78)";
    ctx.fillRect(...strip);

    ctx.fillStyle = "rgba(25, 28, 29, 0.7)";

    for (
      let x = strip[0] - 5;
      x < strip[0] + strip[2];
      x += 14
    ) {
      ctx.save();

      ctx.translate(x, strip[1]);
      ctx.rotate(-0.45);

      ctx.fillRect(
        0,
        -2,
        7,
        strip[3] + 4
      );

      ctx.restore();
    }

    ctx.restore();
  }
}

function drawExit() {
  ctx.save();

  const x = exitZone.x;
  const y = exitZone.y;

  ctx.fillStyle = "rgba(86, 226, 139, 0.08)";
  ctx.fillRect(
    x,
    y,
    exitZone.width,
    exitZone.height
  );

  ctx.strokeStyle = "rgba(86, 226, 139, 0.75)";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    x,
    y,
    exitZone.width,
    exitZone.height
  );

  ctx.fillStyle = "#72f2a3";
  ctx.font = "900 8px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText(
    "EXIT",
    x + exitZone.width / 2,
    y + 22
  );

  ctx.font = "12px Arial";
  ctx.fillText(
    "→",
    x + exitZone.width / 2,
    y + 39
  );

  ctx.restore();
}

/* =========================================================
   DRAWING — SURVIVORS
========================================================= */

function drawSurvivor(survivor) {
  if (survivor.rescued) {
    drawRescuedMarker(survivor);
    return;
  }

  ctx.save();

  /* Partially hidden survivors */
  if (survivor.hidden) {
    ctx.globalAlpha = 0.72;
  }

  /* Shadow */
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(
    survivor.x,
    survivor.y + 12,
    13,
    5,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  /* Body */
  ctx.fillStyle =
    survivor.id === "S-01"
      ? "#4e8fd1"
      : survivor.id === "S-02"
        ? "#a55d77"
        : "#5fa77b";

  ctx.fillRect(
    survivor.x - 8,
    survivor.y,
    16,
    17
  );

  /* Head */
  ctx.fillStyle = "#c99172";
  ctx.beginPath();
  ctx.arc(
    survivor.x,
    survivor.y - 6,
    7,
    0,
    Math.PI * 2
  );
  ctx.fill();

  /* Arms */
  ctx.strokeStyle = "#c99172";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(survivor.x - 7, survivor.y + 4);
  ctx.lineTo(survivor.x - 13, survivor.y + 10);
  ctx.moveTo(survivor.x + 7, survivor.y + 4);
  ctx.lineTo(survivor.x + 13, survivor.y + 10);
  ctx.stroke();

  /* Detection ring */
  if (survivor.detected) {
    const pulse =
      1 + Math.sin(elapsedMissionTime * 5) * 0.18;

    ctx.strokeStyle =
      `rgba(255, 155, 66, ${0.45 + Math.sin(elapsedMissionTime * 4) * 0.15})`;

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
      survivor.x,
      survivor.y,
      24 * pulse,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    /* Marker */
    ctx.fillStyle = "#ffad54";

    ctx.beginPath();
    ctx.moveTo(
      survivor.x,
      survivor.y - 40
    );

    ctx.lineTo(
      survivor.x - 5,
      survivor.y - 49
    );

    ctx.lineTo(
      survivor.x + 5,
      survivor.y - 49
    );

    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.font = "900 7px Segoe UI, Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      survivor.id,
      survivor.x,
      survivor.y - 54
    );
  }

  ctx.restore();
}

function drawRescuedMarker(survivor) {
  ctx.save();

  const pulse =
    1 + Math.sin(elapsedMissionTime * 4) * 0.08;

  ctx.strokeStyle = "rgba(86, 226, 139, 0.45)";
  ctx.lineWidth = 2;

  ctx.beginPath();

  ctx.arc(
    survivor.x,
    survivor.y,
    22 * pulse,
    0,
    Math.PI * 2
  );

  ctx.stroke();

  ctx.fillStyle = "#56e28b";
  ctx.beginPath();
  ctx.arc(
    survivor.x,
    survivor.y,
    7,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.strokeStyle = "#07120b";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(
    survivor.x - 3,
    survivor.y
  );

  ctx.lineTo(
    survivor.x - 1,
    survivor.y + 3
  );

  ctx.lineTo(
    survivor.x + 4,
    survivor.y - 4
  );

  ctx.stroke();

  ctx.fillStyle = "#8bf5b2";
  ctx.font = "900 7px Segoe UI, Arial";
  ctx.textAlign = "center";

  ctx.fillText(
    "RESCUED",
    survivor.x,
    survivor.y - 29
  );

  ctx.restore();
}

/* =========================================================
   DRAWING — PLAYER
========================================================= */

function drawPlayer() {
  const bob = player.moving
    ? Math.sin(player.walkTime) * 1.5
    : Math.sin(player.breathTime * 2) * 0.7;

  const cx =
    player.x + player.width / 2;

  const cy =
    player.y + player.height / 2 + bob;

  drawFlashlight(cx, cy);

  ctx.save();

  /* Shadow */
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();

  ctx.ellipse(
    cx,
    player.y + player.height + 2,
    14,
    5,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Legs */
  const legOffset = player.moving
    ? Math.sin(player.walkTime) * 3
    : 0;

  ctx.strokeStyle = "#151a1e";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";

  ctx.beginPath();

  ctx.moveTo(
    cx - 5,
    cy + 9
  );

  ctx.lineTo(
    cx - 5 + legOffset,
    cy + 18
  );

  ctx.moveTo(
    cx + 5,
    cy + 9
  );

  ctx.lineTo(
    cx + 5 - legOffset,
    cy + 18
  );

  ctx.stroke();

  /* Boots */
  ctx.fillStyle = "#111417";

  ctx.fillRect(
    cx - 9 + legOffset,
    cy + 16,
    7,
    5
  );

  ctx.fillRect(
    cx + 2 - legOffset,
    cy + 16,
    7,
    5
  );

  /* Torso */
  ctx.fillStyle = "#28363a";

  ctx.beginPath();

  ctx.roundRect(
    cx - 10,
    cy - 2,
    20,
    19,
    5
  );

  ctx.fill();

  /* Emergency vest */
  ctx.fillStyle = "#c87529";

  ctx.beginPath();

  ctx.roundRect(
    cx - 9,
    cy,
    18,
    15,
    3
  );

  ctx.fill();

  /* Reflective strips */
  ctx.fillStyle = "#e9dfaa";

  ctx.fillRect(
    cx - 8,
    cy + 4,
    16,
    2
  );

  ctx.fillRect(
    cx - 7,
    cy + 11,
    14,
    2
  );

  /* Arms */
  ctx.strokeStyle = "#28363a";
  ctx.lineWidth = 6;

  ctx.beginPath();

  ctx.moveTo(
    cx - 9,
    cy + 2
  );

  ctx.lineTo(
    cx - 14,
    cy + 9
  );

  ctx.moveTo(
    cx + 9,
    cy + 2
  );

  ctx.lineTo(
    cx + 14,
    cy + 9
  );

  ctx.stroke();

  /* Radio */
  ctx.fillStyle = "#202a2e";

  ctx.fillRect(
    cx + 6,
    cy - 1,
    5,
    7
  );

  ctx.strokeStyle = "#56666e";
  ctx.lineWidth = 1;

  ctx.beginPath();

  ctx.moveTo(
    cx + 8,
    cy - 1
  );

  ctx.lineTo(
    cx + 10,
    cy - 7
  );

  ctx.stroke();

  /* Head */
  ctx.fillStyle = "#c58f72";

  ctx.beginPath();

  ctx.arc(
    cx,
    cy - 9,
    7,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Helmet */
  ctx.fillStyle = "#e0a33c";

  ctx.beginPath();

  ctx.arc(
    cx,
    cy - 11,
    9,
    Math.PI,
    Math.PI * 2
  );

  ctx.fill();

  ctx.fillRect(
    cx - 10,
    cy - 11,
    20,
    3
  );

  /* Helmet marking */
  ctx.fillStyle = "#f7f1db";

  ctx.fillRect(
    cx - 2,
    cy - 16,
    4,
    5
  );

  /* Direction visor */
  ctx.fillStyle = "#182126";

  if (player.facing === "up") {
    ctx.fillRect(
      cx - 5,
      cy - 14,
      10,
      3
    );
  } else if (player.facing === "down") {
    ctx.fillRect(
      cx - 5,
      cy - 7,
      10,
      3
    );
  } else if (player.facing === "left") {
    ctx.fillRect(
      cx - 8,
      cy - 10,
      4,
      6
    );
  } else {
    ctx.fillRect(
      cx + 4,
      cy - 10,
      4,
      6
    );
  }

  ctx.restore();
}

/* =========================================================
   FLASHLIGHT
========================================================= */

function drawFlashlight(cx, cy) {
  ctx.save();

  const angleMap = {
    up: -Math.PI / 2,
    down: Math.PI / 2,
    left: Math.PI,
    right: 0
  };

  const angle = angleMap[player.facing];

  const length = 165;
  const spread = 0.38;

  const gradient =
    ctx.createRadialGradient(
      cx,
      cy,
      5,
      cx,
      cy,
      length
    );

  gradient.addColorStop(
    0,
    "rgba(255, 224, 150, 0.13)"
  );

  gradient.addColorStop(
    0.5,
    "rgba(255, 205, 110, 0.055)"
  );

  gradient.addColorStop(
    1,
    "rgba(255, 190, 90, 0)"
  );

  ctx.fillStyle = gradient;

  ctx.beginPath();

  ctx.moveTo(cx, cy);

  ctx.arc(
    cx,
    cy,
    length,
    angle - spread,
    angle + spread
  );

  ctx.closePath();

  ctx.fill();

  ctx.restore();
}

/* =========================================================
   LIGHTS
========================================================= */

function drawEmergencyLights() {
  const lights = [
    [100, 82],
    [570, 82],
    [900, 82],
    [1090, 82],
    [100, 615],
    [560, 615],
    [900, 615]
  ];

  for (let i = 0; i < lights.length; i++) {
    const [x, y] = lights[i];

    const flicker =
      0.45 +
      Math.sin(elapsedMissionTime * (4 + i)) * 0.12;

    ctx.save();

    ctx.globalAlpha = flicker;

    ctx.fillStyle = "#ff493d";

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      4,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.shadowBlur = 16;
    ctx.shadowColor = "#ff493d";

    ctx.fill();

    ctx.restore();
  }
}

/* =========================================================
   DUST
========================================================= */

function updateDust(dt) {
  for (const dust of dustParticles) {
    dust.x += dust.drift * dt;
    dust.y -= dust.speed * dt;

    if (dust.y < 75) {
      dust.y = 625;
    }

    if (dust.x < 75) {
      dust.x = 1125;
    }

    if (dust.x > 1125) {
      dust.x = 75;
    }
  }
}

function drawDust() {
  ctx.save();

  for (const dust of dustParticles) {
    ctx.fillStyle =
      `rgba(190, 185, 165, ${dust.alpha})`;

    ctx.beginPath();

    ctx.arc(
      dust.x,
      dust.y,
      dust.size,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.restore();
}

/* =========================================================
   PARTICLES
========================================================= */

function drawParticles() {
  for (const p of particles) {
    const alpha =
      clamp(p.life / p.maxLife, 0, 1);

    ctx.save();

    if (p.type === "rescue") {
      ctx.globalAlpha = alpha;

      ctx.fillStyle = "#73f0a1";

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        p.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    if (p.type === "ring") {
      ctx.globalAlpha = alpha;

      ctx.strokeStyle = "#73f0a1";
      ctx.lineWidth = 2;

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        p.radius,
        0,
        Math.PI * 2
      );

      ctx.stroke();
    }

    ctx.restore();
  }
}

/* =========================================================
   APPROACH FEEDBACK
========================================================= */

function drawObstacleFeedback() {
  const obstacle = getNearbyObstacle();

  if (!obstacle) {
    return;
  }

  ctx.save();

  ctx.strokeStyle =
    "rgba(255, 100, 70, 0.35)";

  ctx.lineWidth = 2;

  ctx.strokeRect(
    obstacle.x - 3,
    obstacle.y - 3,
    obstacle.width + 6,
    obstacle.height + 6
  );

  ctx.restore();
}

/* =========================================================
   GAME DRAW
========================================================= */

function drawGame() {
  ctx.clearRect(0, 0, W, H);

  drawFloor();
  drawCracks();
  drawWallsAndRooms();
  drawWarningTape();
  drawEmergencyLights();

  /* Survivors first so furniture can visually hide them */
  for (const survivor of survivors) {
    drawSurvivor(survivor);
  }

  drawObstacleFeedback();
  drawPlayer();

  drawDust();
  drawParticles();

  /* Vignette */
  const vignette =
    ctx.createRadialGradient(
      W / 2,
      H / 2,
      200,
      W / 2,
      H / 2,
      680
    );

  vignette.addColorStop(
    0,
    "rgba(0,0,0,0)"
  );

  vignette.addColorStop(
    1,
    "rgba(0,0,0,0.42)"
  );

  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

/* =========================================================
   UI
========================================================= */

function updateObjective() {
  if (!gameRunning) {
    return;
  }

  const rescued =
    survivors.filter(s => s.rescued).length;

  const detected =
    survivors.filter(s => s.detected && !s.rescued).length;

  if (rescued === survivors.length) {
    document.getElementById("objectiveText")
      .textContent = "ALL SURVIVORS RESCUED — REACH EXIT";
  } else if (activeRescue) {
    document.getElementById("objectiveText")
      .textContent = `RESCUE ${activeRescue.survivor.id}`;
  } else if (rescueCandidate) {
    document.getElementById("objectiveText")
      .textContent = `HOLD E — RESCUE ${rescueCandidate.id}`;
  } else if (detected > 0) {
    document.getElementById("objectiveText")
      .textContent = "APPROACH DETECTED SURVIVOR";
  } else {
    document.getElementById("objectiveText")
      .textContent = "LOCATE SURVIVORS";
  }
}

function updateHealthHUD() {
  document.getElementById("healthText")
    .textContent = `${Math.round(health)}%`;

  document.getElementById("healthBar")
    .style.width = `${health}%`;
}

/* =========================================================
   START / RESET
========================================================= */

function resetMission() {
  score = 0;
  health = 100;

  gameRunning = false;
  missionComplete = false;

  elapsedMissionTime = 0;
  remainingTime = MISSION_TIME;

  combo = 1;
  lastRescueTime = -999;

  exitRewardGiven = false;

  activeRescue = null;
  rescueCandidate = null;

  player.x = 115;
  player.y = 575;
  player.vx = 0;
  player.vy = 0;
  player.facing = "up";
  player.moving = false;
  player.walkTime = 0;
  player.breathTime = 0;

  particles.length = 0;
  messages.length = 0;

  survivors.forEach((survivor, index) => {
    survivor.detected = false;
    survivor.rescued = false;
    survivor.rescueTime = 0;
    survivor.foundAt = 0;

    if (index === 0) {
      survivor.x = 190;
      survivor.y = 200;
    }

    if (index === 1) {
      survivor.x = 510;
      survivor.y = 485;
    }

    if (index === 2) {
      survivor.x = 1010;
      survivor.y = 210;
    }
  });

  document.getElementById("timerDisplay")
    .textContent = "72";

  document.getElementById("missionStatus")
    .textContent = "STANDBY";

  document.getElementById("playerMode")
    .textContent = "ACTIVE";

  document.getElementById("objectiveText")
    .textContent = "LOCATE SURVIVORS";

  document.getElementById("rescuePrompt")
    .classList.add("hidden");

  document.getElementById("rescueProgress")
    .classList.add("hidden");

  document.getElementById("completeOverlay")
    .classList.add("hidden");

  updateScoreHUD();
  updateHealthHUD();
  updateSurvivorHUD();

  addMessage("SYSTEM READY — SEARCH BUILDING");
  addMessage("BUILDING INSTABILITY: LOW");
  addMessage("SEARCH AREA A");
}

function startMission() {
  resetMission();

  gameRunning = true;

  document.getElementById("missionOverlay")
    .classList.add("hidden");

  document.getElementById("missionStatus")
    .textContent = "ACTIVE";

  document.getElementById("playerMode")
    .textContent = "SEARCHING";

  addMessage(
    "MISSION ACTIVE — LOCATE SURVIVORS",
    true
  );
}

/* =========================================================
   BUTTONS
========================================================= */

document.getElementById("startButton")
  .addEventListener("click", startMission);

document.getElementById("restartButton")
  .addEventListener("click", () => {
    resetMission();

    document.getElementById("completeOverlay")
      .classList.add("hidden");

    document.getElementById("missionOverlay")
      .classList.remove("hidden");
  });

/* =========================================================
   GAME LOOP
========================================================= */

function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }

  let dt =
    (timestamp - lastTime) / 1000;

  lastTime = timestamp;

  dt = clamp(dt, 0, 0.033);

  if (gameRunning) {
    updateTimer(dt);
    updatePlayer(dt);
    updateSurvivorDetection();
    updateRescueSystem(dt);
    updateParticles(dt);
    updateDust(dt);
    updateObjective();
    checkExit();
  } else {
    updateParticles(dt);
    updateDust(dt);
  }

  drawGame();

  requestAnimationFrame(gameLoop);
}

/* =========================================================
   INITIALIZE
========================================================= */

resetMission();

requestAnimationFrame(gameLoop);
"use strict";

/* =========================================================
   QUAKE RESCUE
   PHASE 10 — REAL-TIME MISSION COUNTDOWN
   PHASE 11 — EARTHQUAKE / AFTERSHOCK SYSTEM
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const WORLD = {
  width: 1200,
  height: 700
};

/* =========================================================
   GAME CONSTANTS
========================================================= */

const PLAYER_SPEED = 185;

const PLAYER_WIDTH = 22;
const PLAYER_HEIGHT = 30;

const MISSION_TIME = 72;

const RESCUE_TIME = 2.0;

const COMBO_WINDOW = 7;

/*
  Earthquake intensity is deliberately low for Level 1.

  Future phases can increase this value without changing
  the earthquake system itself.
*/
const EARTHQUAKE_INTENSITY = {
  level: 1,
  cameraShake: 2.8,
  flickerStrength: 0.35,
  objectMovement: 1.6,
  dustAmount: 12
};

/* =========================================================
   INPUT
========================================================= */

const keys = Object.create(null);

window.addEventListener("keydown", event => {

  const key = event.key.toLowerCase();

  if (
    [
      "w",
      "a",
      "s",
      "d",
      "e",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright"
    ].includes(key)
  ) {
    event.preventDefault();
  }

  keys[key] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

/* =========================================================
   GAME STATE
========================================================= */

let gameRunning = false;
let missionComplete = false;

let lastFrameTime = 0;

/*
  These are separate from the animation frame timer.

  missionStartTimestamp is the actual browser timestamp
  captured when Start Mission is pressed.

  Therefore the countdown is independent of FPS.
*/
let missionStartTimestamp = null;
let missionEndTimestamp = null;

let remainingTime = MISSION_TIME;
let elapsedMissionTime = 0;

let score = 0;
let health = 100;

let rescueCandidate = null;
let activeRescue = null;

let combo = 1;
let lastRescueTime = -999;

let exitRewardGiven = false;

let lastTimerSecond = 72;

/* =========================================================
   EARTHQUAKE STATE
========================================================= */

let earthquakeActive = false;
let earthquakeRemaining = 0;
let earthquakeElapsed = 0;

let nextEarthquakeAt = 8;

let cameraShakeX = 0;
let cameraShakeY = 0;

let earthquakeCount = 0;

/* =========================================================
   ARRAYS
========================================================= */

const particles = [];
const dustParticles = [];
const messages = [];

/* =========================================================
   DOM
========================================================= */

const scorePopupContainer =
  document.getElementById("scorePopups");

const timerBox =
  document.getElementById("timerBox");

/* =========================================================
   UTILITY
========================================================= */

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function distance(a, b) {
  return Math.hypot(
    a.x - b.x,
    a.y - b.y
  );
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function centerOfRect(rect) {
  return {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2
  };
}

function formatScore(value) {
  return Math.max(0, Math.floor(value))
    .toString()
    .padStart(6, "0");
}

/*
  Timer format:
  01:12
  00:30
  00:05
*/
function formatTime(totalSeconds) {
  const seconds = Math.max(
    0,
    Math.ceil(totalSeconds)
  );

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

/* =========================================================
   OBSTACLE SYSTEM
========================================================= */

class Obstacle {

  constructor(
    x,
    y,
    width,
    height,
    type,
    options = {}
  ) {
    this.x = x;
    this.y = y;

    this.baseX = x;
    this.baseY = y;

    this.width = width;
    this.height = height;

    this.type = type;

    this.blocking =
      options.blocking !== false;

    this.label =
      options.label || "";

    this.damaged =
      options.damaged || false;

    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }

  get rect() {
    return {
      x: this.x + this.shakeOffsetX,
      y: this.y + this.shakeOffsetY,
      width: this.width,
      height: this.height
    };
  }

  draw() {

    const r = this.rect;

    if (this.type === "wall") {
      drawWall(r);
    }

    if (this.type === "door") {
      drawDoor(r, this.blocking);
    }

    if (this.type === "furniture") {
      drawFurniture(r);
    }

    if (this.type === "debris") {
      drawDebris(r);
    }
  }
}

/* =========================================================
   BUILDING MAP
========================================================= */

const obstacles = [];

/* Outer walls */

obstacles.push(
  new Obstacle(
    55,
    55,
    1090,
    18,
    "wall"
  ),

  new Obstacle(
    55,
    627,
    1090,
    18,
    "wall"
  ),

  new Obstacle(
    55,
    55,
    18,
    590,
    "wall"
  ),

  new Obstacle(
    1127,
    55,
    18,
    590,
    "wall"
  )
);

/* Room boundaries */

obstacles.push(

  new Obstacle(
    73,
    250,
    265,
    14,
    "wall"
  ),

  new Obstacle(
    73,
    480,
    265,
    14,
    "wall"
  ),

  new Obstacle(
    338,
    73,
    14,
    177,
    "wall"
  ),

  new Obstacle(
    338,
    264,
    14,
    216,
    "wall"
  ),

  new Obstacle(
    590,
    73,
    14,
    210,
    "wall"
  ),

  new Obstacle(
    590,
    297,
    14,
    330,
    "wall"
  ),

  new Obstacle(
    860,
    73,
    14,
    215,
    "wall"
  ),

  new Obstacle(
    860,
    305,
    14,
    322,
    "wall"
  ),

  new Obstacle(
    874,
    250,
    253,
    14,
    "wall"
  ),

  new Obstacle(
    874,
    480,
    253,
    14,
    "wall"
  )
);

/* Doors */

obstacles.push(

  new Obstacle(
    335,
    184,
    20,
    55,
    "door",
    {
      blocking: false,
      label: "ROOM A DOOR"
    }
  ),

  new Obstacle(
    335,
    350,
    20,
    55,
    "door",
    {
      blocking: false,
      label: "HALL DOOR"
    }
  ),

  new Obstacle(
    587,
    175,
    20,
    70,
    "door",
    {
      blocking: true,
      label: "BLOCKED DOOR"
    }
  ),

  new Obstacle(
    857,
    160,
    20,
    70,
    "door",
    {
      blocking: false,
      label: "ROOM C DOOR"
    }
  ),

  new Obstacle(
    857,
    380,
    20,
    70,
    "door",
    {
      blocking: true,
      label: "BLOCKED STORAGE DOOR"
    }
  )
);

/* Furniture */

obstacles.push(

  new Obstacle(
    125,
    115,
    130,
    48,
    "furniture"
  ),

  new Obstacle(
    130,
    310,
    95,
    42,
    "furniture"
  ),

  new Obstacle(
    245,
    370,
    58,
    72,
    "furniture"
  ),

  new Obstacle(
    430,
    105,
    110,
    45,
    "furniture"
  ),

  new Obstacle(
    420,
    390,
    125,
    45,
    "furniture"
  ),

  new Obstacle(
    650,
    105,
    105,
    46,
    "furniture"
  ),

  new Obstacle(
    690,
    370,
    110,
    48,
    "furniture"
  ),

  new Obstacle(
    930,
    110,
    130,
    45,
    "furniture"
  ),

  new Obstacle(
    950,
    360,
    105,
    55,
    "furniture"
  ),

  new Obstacle(
    930,
    515,
    120,
    45,
    "furniture"
  )
);

/* Debris */

obstacles.push(

  new Obstacle(
    260,
    190,
    55,
    48,
    "debris",
    { damaged: true }
  ),

  new Obstacle(
    390,
    275,
    82,
    56,
    "debris",
    { damaged: true }
  ),

  new Obstacle(
    535,
    505,
    85,
    52,
    "debris",
    { damaged: true }
  ),

  new Obstacle(
    735,
    190,
    72,
    45,
    "debris",
    { damaged: true }
  ),

  new Obstacle(
    910,
    280,
    65,
    55,
    "debris",
    { damaged: true }
  ),

  new Obstacle(
    1040,
    430,
    55,
    48,
    "debris",
    { damaged: true }
  )
);

/* =========================================================
   PLAYER
========================================================= */

const player = {

  x: 115,
  y: 575,

  width: 22,
  height: 30,

  speed: PLAYER_SPEED,

  vx: 0,
  vy: 0,

  facing: "up",

  moving: false,

  walkTime: 0,
  breathTime: 0
};

/* =========================================================
   EXIT
========================================================= */

const exitZone = {
  x: 1065,
  y: 560,
  width: 52,
  height: 55
};

/* =========================================================
   SURVIVORS
========================================================= */

const survivors = [

  {
    id: "S-01",
    x: 190,
    y: 200,
    radius: 18,

    detected: false,
    rescued: false,

    hidden: true,
    cover: "furniture",

    rescueTime: 0,
    foundAt: 0
  },

  {
    id: "S-02",
    x: 510,
    y: 485,
    radius: 18,

    detected: false,
    rescued: false,

    hidden: true,
    cover: "debris",

    rescueTime: 0,
    foundAt: 0
  },

  {
    id: "S-03",
    x: 1010,
    y: 210,
    radius: 18,

    detected: false,
    rescued: false,

    hidden: false,
    cover: null,

    rescueTime: 0,
    foundAt: 0
  }
];

/* =========================================================
   DUST
========================================================= */

for (let i = 0; i < 55; i++) {

  dustParticles.push({

    x: randomRange(75, 1125),
    y: randomRange(75, 625),

    size: randomRange(0.6, 2.2),

    alpha: randomRange(
      0.06,
      0.22
    ),

    speed: randomRange(
      4,
      12
    ),

    drift: randomRange(
      -5,
      5
    )
  });
}

/* =========================================================
   CRACKS
========================================================= */

const cracks = [

  [
    [105, 230],
    [125, 245],
    [118, 267],
    [145, 280]
  ],

  [
    [300, 105],
    [286, 124],
    [303, 142],
    [285, 163]
  ],

  [
    [370, 340],
    [394, 350],
    [383, 370],
    [410, 389]
  ],

  [
    [620, 210],
    [640, 228],
    [632, 250],
    [659, 264]
  ],

  [
    [810, 520],
    [830, 501],
    [822, 480],
    [846, 460]
  ],

  [
    [1000, 300],
    [985, 325],
    [1004, 347],
    [985, 369]
  ],

  [
    [170, 520],
    [190, 501],
    [207, 520],
    [225, 505]
  ],

  [
    [720, 285],
    [700, 305],
    [716, 324],
    [695, 345]
  ]
];

/* =========================================================
   MESSAGE SYSTEM
========================================================= */

function addMessage(text, important = false) {

  messages.unshift({
    time: Math.floor(elapsedMissionTime),
    text,
    important
  });

  if (messages.length > 6) {
    messages.pop();
  }

  renderMessages();
}

function renderMessages() {

  const list =
    document.getElementById(
      "messageList"
    );

  list.innerHTML =
    messages.map((message, index) => {

      return `
        <div class="message ${
          index === 0 ||
          message.important
            ? "latest"
            : ""
        }">

          <span class="time">
            ${String(message.time).padStart(2, "0")}s
          </span>

          ${message.text}

        </div>
      `;

    }).join("");
}

/* =========================================================
   SCORE SYSTEM
========================================================= */

function addScore(
  points,
  label,
  worldPosition = null,
  comboText = ""
) {

  score += points;

  updateScoreHUD();

  if (worldPosition) {

    createScorePopup(
      worldPosition.x,
      worldPosition.y,
      `+${points}`,
      false
    );
  }

  if (comboText) {

    createScorePopup(
      worldPosition
        ? worldPosition.x
        : W / 2,

      worldPosition
        ? worldPosition.y + 25
        : H / 2,

      comboText,
      true
    );
  }

  addMessage(
    `${label} +${points}`,
    true
  );
}

function updateScoreHUD() {

  document.getElementById(
    "scoreDisplay"
  ).textContent =
    formatScore(score);
}

function createScorePopup(
  worldX,
  worldY,
  text,
  comboPopup
) {

  const popup =
    document.createElement(
      "div"
    );

  popup.className =
    `score-popup ${
      comboPopup
        ? "combo"
        : ""
    }`;

  popup.textContent = text;

  const rect =
    canvas.getBoundingClientRect();

  const scaleX =
    rect.width / W;

  const scaleY =
    rect.height / H;

  popup.style.left =
    `${worldX * scaleX}px`;

  popup.style.top =
    `${worldY * scaleY}px`;

  scorePopupContainer
    .appendChild(popup);

  setTimeout(() => {
    popup.remove();
  }, 1200);
}

/* =========================================================
   SURVIVOR HUD
========================================================= */

function updateSurvivorHUD() {

  const found =
    survivors.filter(
      s => s.detected
    ).length;

  const rescued =
    survivors.filter(
      s => s.rescued
    ).length;

  const remaining =
    survivors.length -
    rescued;

  document.getElementById(
    "foundCount"
  ).textContent =
    `${found}/${survivors.length}`;

  document.getElementById(
    "rescuedCount"
  ).textContent =
    `${rescued}/${survivors.length}`;

  document.getElementById(
    "remainingCount"
  ).textContent =
    remaining;

  document.getElementById(
    "survivorList"
  ).innerHTML =

    survivors.map(s => {

      let status =
        "NOT LOCATED";

      if (s.rescued) {
        status =
          "RESCUED";
      }
      else if (s.detected) {
        status =
          "DETECTED";
      }

      return `
        <div class="survivor-entry ${
          s.rescued
            ? "rescued"
            : s.detected
              ? "detected"
              : ""
        }">

          <span>${s.id}</span>

          <small>
            ${status}
          </small>

        </div>
      `;

    }).join("");

  document.getElementById(
    "comboDisplay"
  ).textContent =
    `x${combo}`;
}

/* =========================================================
   COLLISION
========================================================= */

function playerRectAt(x, y) {

  return {
    x,
    y,
    width: player.width,
    height: player.height
  };
}

function isBlocked(rect) {

  for (const obstacle of obstacles) {

    if (!obstacle.blocking) {
      continue;
    }

    if (
      rectsOverlap(
        rect,
        obstacle.rect
      )
    ) {
      return obstacle;
    }
  }

  return null;
}

function movePlayer(dx, dy) {

  const originalX =
    player.x;

  const originalY =
    player.y;

  /* X */
  let nextX =
    player.x + dx;

  nextX =
    clamp(
      nextX,
      73,
      WORLD.width -
        73 -
        player.width
    );

  if (
    !isBlocked(
      playerRectAt(
        nextX,
        player.y
      )
    )
  ) {
    player.x =
      nextX;
  }
  else {
    player.vx = 0;
  }

  /* Y */
  let nextY =
    player.y + dy;

  nextY =
    clamp(
      nextY,
      73,
      WORLD.height -
        73 -
        player.height
    );

  if (
    !isBlocked(
      playerRectAt(
        player.x,
        nextY
      )
    )
  ) {
    player.y =
      nextY;
  }
  else {
    player.vy = 0;
  }

  return (
    Math.abs(
      player.x -
      originalX
    ) > 0.01 ||

    Math.abs(
      player.y -
      originalY
    ) > 0.01
  );
}

function getNearbyObstacle() {

  const expanded = {

    x:
      player.x - 28,

    y:
      player.y - 28,

    width:
      player.width + 56,

    height:
      player.height + 56
  };

  let nearest = null;
  let nearestDistance =
    Infinity;

  for (const obstacle of obstacles) {

    if (!obstacle.blocking) {
      continue;
    }

    if (
      rectsOverlap(
        expanded,
        obstacle.rect
      )
    ) {

      const center =
        centerOfRect(
          obstacle.rect
        );

      const d =
        Math.hypot(
          center.x -
            (
              player.x +
              player.width / 2
            ),

          center.y -
            (
              player.y +
              player.height / 2
            )
        );

      if (
        d < nearestDistance
      ) {
        nearest =
          obstacle;

        nearestDistance =
          d;
      }
    }
  }

  return nearest;
}

/* =========================================================
   SURVIVOR DETECTION
========================================================= */

function updateSurvivorDetection() {

  for (const survivor of survivors) {

    if (
      survivor.detected ||
      survivor.rescued
    ) {
      continue;
    }

    const playerCenter = {

      x:
        player.x +
        player.width / 2,

      y:
        player.y +
        player.height / 2
    };

    const d =
      distance(
        playerCenter,
        survivor
      );

    if (d <= 78) {

      survivor.detected =
        true;

      survivor.foundAt =
        elapsedMissionTime;

      addScore(
        50,
        `${survivor.id} DISCOVERED`,
        survivor
      );

      addMessage(
        `SURVIVOR DETECTED — ${survivor.id}`,
        true
      );
    }
  }

  updateSurvivorHUD();
}

/* =========================================================
   RESCUE SYSTEM
========================================================= */

function getRescueCandidate() {

  let nearest = null;
  let nearestDistance =
    Infinity;

  const playerCenter = {

    x:
      player.x +
      player.width / 2,

    y:
      player.y +
      player.height / 2
  };

  for (
    const survivor
    of survivors
  ) {

    if (
      !survivor.detected ||
      survivor.rescued
    ) {
      continue;
    }

    const d =
      distance(
        playerCenter,
        survivor
      );

    if (
      d <= 62 &&
      d < nearestDistance
    ) {

      nearest =
        survivor;

      nearestDistance =
        d;
    }
  }

  return nearest;
}

function beginRescue(survivor) {

  if (
    !survivor ||
    survivor.rescued
  ) {
    return;
  }

  activeRescue = {

    survivor,

    elapsed: 0
  };

  document.getElementById(
    "rescuePrompt"
  ).classList.remove(
    "hidden"
  );

  document.getElementById(
    "rescueProgress"
  ).classList.remove(
    "hidden"
  );

  document.getElementById(
    "rescueTarget"
  ).textContent =
    survivor.id;

  addMessage(
    `RESCUE STARTED — ${survivor.id}`,
    true
  );
}

function cancelRescue() {

  if (!activeRescue) {
    return;
  }

  addMessage(
    `RESCUE CANCELLED — ${
      activeRescue.survivor.id
    }`
  );

  activeRescue =
    null;

  document.getElementById(
    "rescuePrompt"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "rescueProgress"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "rescueProgressFill"
  ).style.width =
    "0%";

  document.getElementById(
    "rescuePercent"
  ).textContent =
    "0%";
}

function completeRescue(survivor) {

  survivor.rescued =
    true;

  survivor.rescueTime =
    elapsedMissionTime;

  activeRescue =
    null;

  document.getElementById(
    "rescuePrompt"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "rescueProgress"
  ).classList.add(
    "hidden"
  );

  /* Combo */
  const timeSinceLast =
    elapsedMissionTime -
    lastRescueTime;

  if (
    timeSinceLast <=
    COMBO_WINDOW
  ) {

    combo =
      clamp(
        combo + 1,
        1,
        5
      );

  }
  else {
    combo = 1;
  }

  lastRescueTime =
    elapsedMissionTime;

  const position = {
    x: survivor.x,
    y: survivor.y - 25
  };

  /* Rescue */
  addScore(
    500,
    `${survivor.id} RESCUED`,
    position
  );

  /* Fast bonus */
  const rescueDuration =
    survivor.foundAt
      ? elapsedMissionTime -
        survivor.foundAt
      : RESCUE_TIME;

  const fastRatio =
    clamp(
      1 -
        (
          rescueDuration -
          RESCUE_TIME
        ) / 8,

      0,
      1
    );

  const fastBonus =
    Math.round(
      250 *
      fastRatio
    );

  if (
    fastBonus > 0
  ) {

    addScore(
      fastBonus,
      "FAST RESCUE BONUS",
      {
        x:
          survivor.x,

        y:
          survivor.y -
          45
      }
    );
  }

  /* Combo */
  if (combo > 1) {

    const comboBonus =
      100 *
      (combo - 1);

    addScore(
      comboBonus,
      `RESCUE COMBO x${combo}`,
      {
        x:
          survivor.x,

        y:
          survivor.y -
          65
      },

      `COMBO x${combo}`
    );
  }

  createRescueCelebration(
    survivor
  );

  addMessage(
    `SURVIVOR RESCUED — ${survivor.id}`,
    true
  );

  updateSurvivorHUD();

  const rescuedCount =
    survivors.filter(
      s => s.rescued
    ).length;

  if (
    rescuedCount ===
    survivors.length
  ) {

    document.getElementById(
      "objectiveText"
    ).textContent =
      "ALL SURVIVORS RESCUED — REACH EXIT";

    addMessage(
      "ALL SURVIVORS ACCOUNTED FOR — EVACUATE",
      true
    );

  }
  else {

    document.getElementById(
      "objectiveText"
    ).textContent =
      "CONTINUE SEARCH";
  }
}

function updateRescueSystem(dt) {

  rescueCandidate =
    getRescueCandidate();

  if (activeRescue) {

    const survivor =
      activeRescue.survivor;

    const stillNearby =
      distance(
        {
          x:
            player.x +
            player.width / 2,

          y:
            player.y +
            player.height / 2
        },

        survivor
      ) <= 68;

    if (
      !stillNearby ||
      !keys.e
    ) {

      cancelRescue();

      return;
    }

    activeRescue.elapsed += dt;

    const progress =
      clamp(
        activeRescue.elapsed /
          RESCUE_TIME,

        0,
        1
      );

    const percent =
      Math.round(
        progress * 100
      );

    document.getElementById(
      "rescueProgressFill"
    ).style.width =
      `${percent}%`;

    document.getElementById(
      "rescuePercent"
    ).textContent =
      `${percent}%`;

    if (
      progress >= 1
    ) {

      completeRescue(
        survivor
      );
    }

    return;
  }

  if (
    rescueCandidate
  ) {

    document.getElementById(
      "rescuePrompt"
    ).classList.remove(
      "hidden"
    );

    document.getElementById(
      "rescueTarget"
    ).textContent =
      rescueCandidate.id;

    if (keys.e) {
      beginRescue(
        rescueCandidate
      );
    }

  }
  else {

    document.getElementById(
      "rescuePrompt"
    ).classList.add(
      "hidden"
    );
  }
}

/* =========================================================
   RESCUE CELEBRATION
========================================================= */

function createRescueCelebration(
  survivor
) {

  for (let i = 0; i < 30; i++) {

    const angle =
      Math.random() *
      Math.PI *
      2;

    const speed =
      randomRange(
        35,
        95
      );

    particles.push({

      x:
        survivor.x,

      y:
        survivor.y,

      vx:
        Math.cos(angle) *
        speed,

      vy:
        Math.sin(angle) *
        speed,

      life:
        randomRange(
          0.5,
          1.0
        ),

      maxLife:
        1,

      size:
        randomRange(
          2,
          5
        ),

      type:
        "rescue"
    });
  }

  particles.push({

    x:
      survivor.x,

    y:
      survivor.y,

    life:
      0.5,

    maxLife:
      0.5,

    radius:
      10,

    type:
      "ring"
  });
}

/* =========================================================
   PARTICLES
========================================================= */

function updateParticles(dt) {

  for (
    let i =
      particles.length - 1;

    i >= 0;

    i--
  ) {

    const p =
      particles[i];

    p.life -= dt;

    if (
      p.type ===
      "rescue"
    ) {

      p.x +=
        p.vx * dt;

      p.y +=
        p.vy * dt;

      p.vx *=
        0.96;

      p.vy *=
        0.96;
    }

    if (
      p.type ===
      "ring"
    ) {

      p.radius +=
        90 * dt;
    }

    if (
      p.life <= 0
    ) {

      particles.splice(
        i,
        1
      );
    }
  }
}

/* =========================================================
   REAL-TIME COUNTDOWN
========================================================= */

/*
  This function deliberately does NOT do:

      remainingTime -= dt;

  as its source of truth.

  Instead it compares Date.now() against the exact
  timestamp recorded when Start Mission was pressed.

  The animation loop only refreshes the display.
*/

function updateMissionClock() {

  if (
    !gameRunning ||
    missionStartTimestamp === null
  ) {
    return;
  }

  const now =
    performance.now();

  const elapsedMs =
    now -
    missionStartTimestamp;

  elapsedMissionTime =
    elapsedMs / 1000;

  remainingTime =
    Math.max(
      0,
      MISSION_TIME -
        elapsedMissionTime
    );

  document.getElementById(
    "timerDisplay"
  ).textContent =
    formatTime(
      remainingTime
    );

  updateTimerWarningState();

  /*
    The timer reaches zero based on real elapsed
    time, not number of rendered frames.
  */
  if (
    remainingTime <= 0
  ) {

    remainingTime = 0;

    triggerLoseState();
  }
}

function updateTimerWarningState() {

  timerBox.classList.remove(
    "warning",
    "urgent",
    "critical"
  );

  /*
    > 30 sec:
    normal

    <= 30 sec:
    warning

    <= 15 sec:
    urgent

    <= 5 sec:
    critical
  */

  if (
    remainingTime <= 5
  ) {

    timerBox.classList.add(
      "critical"
    );

  }
  else if (
    remainingTime <= 15
  ) {

    timerBox.classList.add(
      "urgent"
    );

  }
  else if (
    remainingTime <= 30
  ) {

    timerBox.classList.add(
      "warning"
    );
  }

  /*
    Announce each warning threshold once.
  */

  const currentSecond =
    Math.ceil(
      remainingTime
    );

  if (
    lastTimerSecond > 30 &&
    currentSecond <= 30
  ) {

    addMessage(
      "WARNING — 30 SECONDS REMAIN",
      true
    );
  }

  if (
    lastTimerSecond > 15 &&
    currentSecond <= 15
  ) {

    addMessage(
      "URGENT — 15 SECONDS REMAIN",
      true
    );
  }

  if (
    lastTimerSecond > 5 &&
    currentSecond <= 5
  ) {

    addMessage(
      "CRITICAL — 5 SECONDS REMAIN",
      true
    );
  }

  lastTimerSecond =
    currentSecond;
}

/* =========================================================
   LOSE STATE
========================================================= */

function triggerLoseState() {

  if (
    !gameRunning ||
    missionComplete
  ) {
    return;
  }

  gameRunning =
    false;

  missionComplete =
    true;

  remainingTime =
    0;

  document.getElementById(
    "timerDisplay"
  ).textContent =
    "00:00";

  document.getElementById(
    "missionStatus"
  ).textContent =
    "TIME EXPIRED";

  document.getElementById(
    "playerMode"
  ).textContent =
    "TIME EXPIRED";

  document.getElementById(
    "objectiveText"
  ).textContent =
    "MISSION FAILED — TIME EXPIRED";

  addMessage(
    "MISSION FAILED — TIME EXPIRED",
    true
  );

  document.getElementById(
    "resultTag"
  ).className =
    "emergency-tag failure";

  document.getElementById(
    "resultTag"
  ).innerHTML = `
    <span></span>
    MISSION FAILED
  `;

  document.getElementById(
    "resultTitle"
  ).textContent =
    "TIME EXPIRED";

  document.getElementById(
    "finalScore"
  ).textContent =
    formatScore(score);

  const rescued =
    survivors.filter(
      s => s.rescued
    ).length;

  document.getElementById(
    "finalSurvivors"
  ).textContent =
    `${rescued} / ${survivors.length}`;

  document.getElementById(
    "finalCombo"
  ).textContent =
    `x${combo}`;

  document.getElementById(
    "completeOverlay"
  ).classList.remove(
    "hidden"
  );
}

/* =========================================================
   EXIT
========================================================= */

function checkExit() {

  const playerRect =
    playerRectAt(
      player.x,
      player.y
    );

  if (
    !rectsOverlap(
      playerRect,
      exitZone
    )
  ) {
    return;
  }

  const allRescued =
    survivors.every(
      s => s.rescued
    );

  if (!allRescued) {

    if (
      Math.floor(
        elapsedMissionTime
      ) % 2 === 0
    ) {

      addMessage(
        "EXIT LOCKED — ALL SURVIVORS REQUIRED"
      );
    }

    return;
  }

  if (
    !exitRewardGiven
  ) {

    exitRewardGiven =
      true;

    addScore(
      1000,
      "SAFE EVACUATION",
      {
        x:
          exitZone.x +
          exitZone.width / 2,

        y:
          exitZone.y
      }
    );

    completeMission(
      "SAFE EVACUATION"
    );
  }
}

/* =========================================================
   MISSION COMPLETE
========================================================= */

function completeMission(
  title
) {

  if (
    missionComplete
  ) {
    return;
  }

  missionComplete =
    true;

  gameRunning =
    false;

  document.getElementById(
    "missionStatus"
  ).textContent =
    "COMPLETE";

  document.getElementById(
    "objectiveText"
  ).textContent =
    "MISSION COMPLETE";

  document.getElementById(
    "resultTag"
  ).className =
    "emergency-tag success";

  document.getElementById(
    "resultTag"
  ).innerHTML = `
    <span></span>
    MISSION COMPLETE
  `;

  document.getElementById(
    "resultTitle"
  ).textContent =
    title;

  document.getElementById(
    "finalScore"
  ).textContent =
    formatScore(score);

  const rescued =
    survivors.filter(
      s => s.rescued
    ).length;

  document.getElementById(
    "finalSurvivors"
  ).textContent =
    `${rescued} / ${survivors.length}`;

  document.getElementById(
    "finalCombo"
  ).textContent =
    `x${combo}`;

  document.getElementById(
    "completeOverlay"
  ).classList.remove(
    "hidden"
  );
}

/* =========================================================
   PLAYER
========================================================= */

function updatePlayer(dt) {

  if (!gameRunning) {

    player.moving =
      false;

    return;
  }

  let x = 0;
  let y = 0;

  if (
    keys.w ||
    keys.arrowup
  ) {

    y -= 1;

    player.facing =
      "up";
  }

  if (
    keys.s ||
    keys.arrowdown
  ) {

    y += 1;

    player.facing =
      "down";
  }

  if (
    keys.a ||
    keys.arrowleft
  ) {

    x -= 1;

    player.facing =
      "left";
  }

  if (
    keys.d ||
    keys.arrowright
  ) {

    x += 1;

    player.facing =
      "right";
  }

  const magnitude =
    Math.hypot(
      x,
      y
    );

  if (
    magnitude > 0
  ) {

    x /=
      magnitude;

    y /=
      magnitude;

    player.vx =
      x *
      player.speed;

    player.vy =
      y *
      player.speed;

    player.moving =
      true;

    player.walkTime +=
      dt * 9;

  }
  else {

    player.vx =
      lerp(
        player.vx,
        0,
        0.15
      );

    player.vy =
      lerp(
        player.vy,
        0,
        0.15
      );

    player.moving =
      false;
  }

  player.breathTime +=
    dt;

  movePlayer(
    player.vx * dt,
    player.vy * dt
  );
}

/* =========================================================
   EARTHQUAKE SYSTEM
========================================================= */

/*
  Level 1 uses periodic LOW-intensity tremors.

  The system is separated from the rendering code so later
  levels can change:

      EARTHQUAKE_INTENSITY.level
      cameraShake
      flickerStrength
      objectMovement
      dustAmount

  without rewriting the game.
*/

function startAftershock() {

  if (
    earthquakeActive ||
    !gameRunning
  ) {
    return;
  }

  earthquakeActive =
    true;

  earthquakeElapsed =
    0;

  earthquakeRemaining =
    0.85;

  earthquakeCount++;

  addMessage(
    "AFTERSHOCK DETECTED",
    true
  );

  document.getElementById(
    "quakeWarning"
  ).classList.remove(
    "hidden"
  );

  document.getElementById(
    "quakeIntensityText"
  ).textContent =
    `INTENSITY: ${
      earthquakeIntensityName()
    }`;

  document.getElementById(
    "buildingStatus"
  ).textContent =
    "AFTERSHOCK — STRUCTURES SHIFTING";
}

function earthquakeIntensityName() {

  const level =
    EARTHQUAKE_INTENSITY.level;

  if (
    level <= 1
  ) {
    return "LOW";
  }

  if (
    level <= 2
  ) {
    return "MODERATE";
  }

  if (
    level <= 3
  ) {
    return "HIGH";
  }

  return "CRITICAL";
}

function updateEarthquake(dt) {

  if (!gameRunning) {
    return;
  }

  /*
    Periodic tremor scheduler.
  */

  if (
    !earthquakeActive &&
    elapsedMissionTime >=
      nextEarthquakeAt
  ) {

    startAftershock();

    /*
      Later phases can make the
      interval shorter.

      Level 1 remains deliberately
      gentle.
    */

    nextEarthquakeAt +=
      randomRange(
        8,
        13
      );
  }

  if (
    !earthquakeActive
  ) {
    return;
  }

  earthquakeElapsed +=
    dt;

  earthquakeRemaining -=
    dt;

  const intensity =
    EARTHQUAKE_INTENSITY;

  /*
    Smooth fade-in / fade-out
    for the camera shake.
  */

  const progress =
    earthquakeElapsed /
    0.85;

  let envelope;

  if (
    progress < 0.25
  ) {

    envelope =
      progress / 0.25;

  }
  else if (
    progress > 0.72
  ) {

    envelope =
      (
        1 -
        progress
      ) / 0.28;

  }
  else {

    envelope =
      1;
  }

  envelope =
    clamp(
      envelope,
      0,
      1
    );

  const shakeStrength =
    intensity.cameraShake *
    envelope;

  cameraShakeX =
    (
      Math.random() -
      0.5
    ) *
    shakeStrength *
    2;

  cameraShakeY =
    (
      Math.random() -
      0.5
    ) *
    shakeStrength *
    2;

  /*
    Small objects shift slightly.
  */

  for (
    const obstacle
    of obstacles
  ) {

    if (
      obstacle.type !==
        "furniture" &&
      obstacle.type !==
        "debris"
    ) {
      continue;
    }

    obstacle.shakeOffsetX =
      (
        Math.random() -
        0.5
      ) *
      intensity.objectMovement *
      envelope;

    obstacle.shakeOffsetY =
      (
        Math.random() -
        0.5
      ) *
      intensity.objectMovement *
      envelope;
  }

  /*
    Add dust during the tremor.
  */

  if (
    Math.random() <
    dt *
    intensity.dustAmount
  ) {

    createEarthquakeDust();
  }

  /*
    End tremor.
  */

  if (
    earthquakeRemaining <= 0
  ) {

    earthquakeActive =
      false;

    cameraShakeX = 0;
    cameraShakeY = 0;

    for (
      const obstacle
      of obstacles
    ) {

      obstacle.shakeOffsetX =
        0;

      obstacle.shakeOffsetY =
        0;
    }

    document.getElementById(
      "quakeWarning"
    ).classList.add(
      "hidden"
    );

    document.getElementById(
      "buildingStatus"
    ).textContent =
      "BUILDING INSTABILITY: LOW";
  }
}

function createEarthquakeDust() {

  particles.push({

    x:
      randomRange(
        80,
        1120
      ),

    y:
      randomRange(
        80,
        620
      ),

    vx:
      randomRange(
        -8,
        8
      ),

    vy:
      randomRange(
        -8,
        8
      ),

    life:
      randomRange(
        0.5,
        1.2
      ),

    maxLife:
      1.2,

    size:
      randomRange(
        1,
        3
      ),

    type:
      "quakeDust"
  });
}

/* =========================================================
   DUST
========================================================= */

function updateDust(dt) {

  for (
    const dust
    of dustParticles
  ) {

    dust.x +=
      dust.drift *
      dt;

    dust.y -=
      dust.speed *
      dt;

    if (
      dust.y < 75
    ) {
      dust.y =
        625;
    }

    if (
      dust.x < 75
    ) {
      dust.x =
        1125;
    }

    if (
      dust.x > 1125
    ) {
      dust.x =
        75;
    }
  }
}

function drawDust() {

  ctx.save();

  for (
    const dust
    of dustParticles
  ) {

    ctx.fillStyle =
      `rgba(
        190,
        185,
        165,
        ${dust.alpha}
      )`;

    ctx.beginPath();

    ctx.arc(
      dust.x,
      dust.y,
      dust.size,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.restore();
}

/* =========================================================
   PARTICLES
========================================================= */

function drawParticles() {

  for (
    const p
    of particles
  ) {

    const alpha =
      clamp(
        p.life /
          p.maxLife,

        0,
        1
      );

    ctx.save();

    if (
      p.type ===
      "rescue"
    ) {

      ctx.globalAlpha =
        alpha;

      ctx.fillStyle =
        "#73f0a1";

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        p.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    if (
      p.type ===
      "ring"
    ) {

      ctx.globalAlpha =
        alpha;

      ctx.strokeStyle =
        "#73f0a1";

      ctx.lineWidth =
        2;

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        p.radius,
        0,
        Math.PI * 2
      );

      ctx.stroke();
    }

    if (
      p.type ===
      "quakeDust"
    ) {

      ctx.globalAlpha =
        alpha *
        0.55;

      ctx.fillStyle =
        "#aaa49a";

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        p.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    ctx.restore();
  }
}

/* =========================================================
   BUILDING DRAWING
========================================================= */

function drawFloor() {

  ctx.fillStyle =
    "#111820";

  ctx.fillRect(
    0,
    0,
    W,
    H
  );

  ctx.fillStyle =
    "#1a2229";

  ctx.fillRect(
    73,
    73,
    1054,
    554
  );

  /* Floor grid */

  ctx.strokeStyle =
    "rgba(120, 135, 145, 0.08)";

  ctx.lineWidth =
    1;

  for (
    let x = 73;
    x < 1127;
    x += 38
  ) {

    ctx.beginPath();

    ctx.moveTo(
      x,
      73
    );

    ctx.lineTo(
      x,
      627
    );

    ctx.stroke();
  }

  for (
    let y = 73;
    y < 627;
    y += 38
  ) {

    ctx.beginPath();

    ctx.moveTo(
      73,
      y
    );

    ctx.lineTo(
      1127,
      y
    );

    ctx.stroke();
  }

  const damagedAreas = [

    [
      240,
      165,
      95,
      65
    ],

    [
      375,
      250,
      120,
      75
    ],

    [
      515,
      470,
      130,
      70
    ],

    [
      700,
      180,
      120,
      75
    ],

    [
      885,
      265,
      110,
      75
    ],

    [
      1000,
      440,
      95,
      70
    ]
  ];

  for (
    const area
    of damagedAreas
  ) {

    ctx.fillStyle =
      "rgba(8, 11, 13, 0.38)";

    ctx.fillRect(
      ...area
    );

    ctx.strokeStyle =
      "rgba(120, 105, 90, 0.25)";

    ctx.strokeRect(
      ...area
    );
  }
}

function drawWallsAndRooms() {

  for (
    const obstacle
    of obstacles
  ) {
    obstacle.draw();
  }

  drawRoomLabel(
    "ROOM A",
    105,
    92
  );

  drawRoomLabel(
    "CENTRAL HALLWAY",
    410,
    82
  );

  drawRoomLabel(
    "ROOM B",
    625,
    92
  );

  drawRoomLabel(
    "ROOM C",
    895,
    92
  );

  drawRoomLabel(
    "STORAGE",
    895,
    500
  );

  drawRoomLabel(
    "ENTRANCE",
    87,
    590
  );

  drawExit();
}

function drawRoomLabel(
  text,
  x,
  y
) {

  ctx.save();

  ctx.fillStyle =
    "rgba(180, 195, 205, 0.22)";

  ctx.font =
    "700 8px Segoe UI, Arial";

  ctx.fillText(
    text,
    x,
    y
  );

  ctx.restore();
}

function drawWall(rect) {

  ctx.save();

  ctx.fillStyle =
    "#29323a";

  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.fillStyle =
    "rgba(255,255,255,0.08)";

  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    Math.min(
      2,
      rect.height
    )
  );

  ctx.strokeStyle =
    "rgba(0,0,0,0.55)";

  ctx.strokeRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.restore();
}

function drawDoor(
  rect,
  blocked
) {

  ctx.save();

  ctx.fillStyle =
    blocked
      ? "#442c2c"
      : "#263c37";

  ctx.strokeStyle =
    blocked
      ? "rgba(255, 80, 60, 0.7)"
      : "rgba(86, 226, 139, 0.35)";

  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.lineWidth =
    2;

  ctx.strokeRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.restore();
}

function drawFurniture(rect) {

  ctx.save();

  ctx.fillStyle =
    "#303b42";

  ctx.strokeStyle =
    "#56616a";

  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.strokeRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  ctx.fillStyle =
    "rgba(255,255,255,0.06)";

  ctx.fillRect(
    rect.x + 5,
    rect.y + 5,
    rect.width - 10,
    4
  );

  if (
    rect.width > 50
  ) {

    ctx.fillStyle =
      "#161c21";

    ctx.fillRect(
      rect.x + 6,
      rect.y +
        rect.height -
        5,
      5,
      5
    );

    ctx.fillRect(
      rect.x +
        rect.width -
        11,

      rect.y +
        rect.height -
        5,

      5,
      5
    );
  }

  ctx.restore();
}

function drawDebris(rect) {

  ctx.save();

  ctx.fillStyle =
    "rgba(73, 67, 62, 0.95)";

  ctx.fillRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height
  );

  /*
    Deterministic-looking debris pattern.
    This avoids constantly changing visual geometry.
  */

  const pieces = [
    [0.12, 0.18, 10, 6],
    [0.35, 0.30, 7, 9],
    [0.62, 0.18, 13, 5],
    [0.76, 0.56, 8, 7],
    [0.27, 0.72, 12, 5],
    [0.52, 0.80, 7, 9]
  ];

  for (
    const piece
    of pieces
  ) {

    ctx.fillStyle =
      "#5e564e";

    ctx.fillRect(
      rect.x +
        rect.width *
        piece[0],

      rect.y +
        rect.height *
        piece[1],

      piece[2],
      piece[3]
    );
  }

  ctx.restore();
}

function drawCracks() {

  ctx.save();

  ctx.strokeStyle =
    "rgba(105, 112, 112, 0.45)";

  ctx.lineWidth =
    1.4;

  for (
    const crack
    of cracks
  ) {

    ctx.beginPath();

    crack.forEach(
      (point, index) => {

        if (
          index === 0
        ) {

          ctx.moveTo(
            point[0],
            point[1]
          );

        }
        else {

          ctx.lineTo(
            point[0],
            point[1]
          );
        }
      }
    );

    ctx.stroke();
  }

  ctx.restore();
}

function drawWarningTape() {

  const strips = [

    [
      300,
      230,
      55,
      7
    ],

    [
      475,
      326,
      60,
      7
    ],

    [
      800,
      235,
      60,
      7
    ],

    [
      965,
      480,
      75,
      7
    ]
  ];

  for (
    const strip
    of strips
  ) {

    ctx.save();

    ctx.fillStyle =
      "rgba(255, 178, 50, 0.78)";

    ctx.fillRect(
      ...strip
    );

    ctx.fillStyle =
      "rgba(25, 28, 29, 0.7)";

    for (
      let x =
        strip[0] - 5;

      x <
        strip[0] +
        strip[2];

      x += 14
    ) {

      ctx.save();

      ctx.translate(
        x,
        strip[1]
      );

      ctx.rotate(
        -0.45
      );

      ctx.fillRect(
        0,
        -2,
        7,
        strip[3] +
          4
      );

      ctx.restore();
    }

    ctx.restore();
  }
}

function drawExit() {

  ctx.save();

  const x =
    exitZone.x;

  const y =
    exitZone.y;

  ctx.fillStyle =
    "rgba(86, 226, 139, 0.08)";

  ctx.fillRect(
    x,
    y,
    exitZone.width,
    exitZone.height
  );

  ctx.strokeStyle =
    "rgba(86, 226, 139, 0.75)";

  ctx.lineWidth =
    2;

  ctx.strokeRect(
    x,
    y,
    exitZone.width,
    exitZone.height
  );

  ctx.fillStyle =
    "#72f2a3";

  ctx.font =
    "900 8px Segoe UI, Arial";

  ctx.textAlign =
    "center";

  ctx.fillText(
    "EXIT",
    x +
      exitZone.width / 2,
    y + 22
  );

  ctx.font =
    "12px Arial";

  ctx.fillText(
    "→",
    x +
      exitZone.width / 2,
    y + 39
  );

  ctx.restore();
}

/* =========================================================
   SURVIVOR DRAWING
========================================================= */

function drawSurvivor(
  survivor
) {

  if (
    survivor.rescued
  ) {

    drawRescuedMarker(
      survivor
    );

    return;
  }

  ctx.save();

  if (
    survivor.hidden
  ) {
    ctx.globalAlpha =
      0.72;
  }

  /* Shadow */

  ctx.fillStyle =
    "rgba(0,0,0,0.4)";

  ctx.beginPath();

  ctx.ellipse(
    survivor.x,
    survivor.y + 12,
    13,
    5,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Body */

  ctx.fillStyle =
    survivor.id === "S-01"
      ? "#4e8fd1"
      : survivor.id === "S-02"
        ? "#a55d77"
        : "#5fa77b";

  ctx.fillRect(
    survivor.x - 8,
    survivor.y,
    16,
    17
  );

  /* Head */

  ctx.fillStyle =
    "#c99172";

  ctx.beginPath();

  ctx.arc(
    survivor.x,
    survivor.y - 6,
    7,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Arms */

  ctx.strokeStyle =
    "#c99172";

  ctx.lineWidth =
    4;

  ctx.beginPath();

  ctx.moveTo(
    survivor.x - 7,
    survivor.y + 4
  );

  ctx.lineTo(
    survivor.x - 13,
    survivor.y + 10
  );

  ctx.moveTo(
    survivor.x + 7,
    survivor.y + 4
  );

  ctx.lineTo(
    survivor.x + 13,
    survivor.y + 10
  );

  ctx.stroke();

  if (
    survivor.detected
  ) {

    const pulse =
      1 +
      Math.sin(
        elapsedMissionTime * 5
      ) *
      0.18;

    ctx.strokeStyle =
      `rgba(
        255,
        155,
        66,
        ${
          0.45 +
          Math.sin(
            elapsedMissionTime * 4
          ) *
          0.15
        }
      )`;

    ctx.lineWidth =
      2;

    ctx.beginPath();

    ctx.arc(
      survivor.x,
      survivor.y,
      24 * pulse,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.fillStyle =
      "#ffad54";

    ctx.beginPath();

    ctx.moveTo(
      survivor.x,
      survivor.y - 40
    );

    ctx.lineTo(
      survivor.x - 5,
      survivor.y - 49
    );

    ctx.lineTo(
      survivor.x + 5,
      survivor.y - 49
    );

    ctx.closePath();

    ctx.fill();

    ctx.fillStyle =
      "#fff";

    ctx.font =
      "900 7px Segoe UI, Arial";

    ctx.textAlign =
      "center";

    ctx.fillText(
      survivor.id,
      survivor.x,
      survivor.y - 54
    );
  }

  ctx.restore();
}

function drawRescuedMarker(
  survivor
) {

  ctx.save();

  const pulse =
    1 +
    Math.sin(
      elapsedMissionTime * 4
    ) *
    0.08;

  ctx.strokeStyle =
    "rgba(86, 226, 139, 0.45)";

  ctx.lineWidth =
    2;

  ctx.beginPath();

  ctx.arc(
    survivor.x,
    survivor.y,
    22 * pulse,
    0,
    Math.PI * 2
  );

  ctx.stroke();

  ctx.fillStyle =
    "#56e28b";

  ctx.beginPath();

  ctx.arc(
    survivor.x,
    survivor.y,
    7,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.strokeStyle =
    "#07120b";

  ctx.lineWidth =
    2;

  ctx.beginPath();

  ctx.moveTo(
    survivor.x - 3,
    survivor.y
  );

  ctx.lineTo(
    survivor.x - 1,
    survivor.y + 3
  );

  ctx.lineTo(
    survivor.x + 4,
    survivor.y - 4
  );

  ctx.stroke();

  ctx.fillStyle =
    "#8bf5b2";

  ctx.font =
    "900 7px Segoe UI, Arial";

  ctx.textAlign =
    "center";

  ctx.fillText(
    "RESCUED",
    survivor.x,
    survivor.y - 29
  );

  ctx.restore();
}

/* =========================================================
   PLAYER DRAWING
========================================================= */

function drawPlayer() {

  const bob =
    player.moving
      ? Math.sin(
          player.walkTime
        ) * 1.5
      : Math.sin(
          player.breathTime *
          2
        ) * 0.7;

  const cx =
    player.x +
    player.width / 2;

  const cy =
    player.y +
    player.height / 2 +
    bob;

  drawFlashlight(
    cx,
    cy
  );

  ctx.save();

  /* Shadow */

  ctx.fillStyle =
    "rgba(0,0,0,0.5)";

  ctx.beginPath();

  ctx.ellipse(
    cx,
    player.y +
      player.height +
      2,
    14,
    5,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Legs */

  const legOffset =
    player.moving
      ? Math.sin(
          player.walkTime
        ) * 3
      : 0;

  ctx.strokeStyle =
    "#151a1e";

  ctx.lineWidth =
    6;

  ctx.lineCap =
    "round";

  ctx.beginPath();

  ctx.moveTo(
    cx - 5,
    cy + 9
  );

  ctx.lineTo(
    cx - 5 +
      legOffset,
    cy + 18
  );

  ctx.moveTo(
    cx + 5,
    cy + 9
  );

  ctx.lineTo(
    cx + 5 -
      legOffset,
    cy + 18
  );

  ctx.stroke();

  /* Boots */

  ctx.fillStyle =
    "#111417";

  ctx.fillRect(
    cx - 9 +
      legOffset,
    cy + 16,
    7,
    5
  );

  ctx.fillRect(
    cx + 2 -
      legOffset,
    cy + 16,
    7,
    5
  );

  /* Torso */

  ctx.fillStyle =
    "#28363a";

  ctx.beginPath();

  ctx.roundRect(
    cx - 10,
    cy - 2,
    20,
    19,
    5
  );

  ctx.fill();

  /* Vest */

  ctx.fillStyle =
    "#c87529";

  ctx.beginPath();

  ctx.roundRect(
    cx - 9,
    cy,
    18,
    15,
    3
  );

  ctx.fill();

  /* Reflective strips */

  ctx.fillStyle =
    "#e9dfaa";

  ctx.fillRect(
    cx - 8,
    cy + 4,
    16,
    2
  );

  ctx.fillRect(
    cx - 7,
    cy + 11,
    14,
    2
  );

  /* Arms */

  ctx.strokeStyle =
    "#28363a";

  ctx.lineWidth =
    6;

  ctx.beginPath();

  ctx.moveTo(
    cx - 9,
    cy + 2
  );

  ctx.lineTo(
    cx - 14,
    cy + 9
  );

  ctx.moveTo(
    cx + 9,
    cy + 2
  );

  ctx.lineTo(
    cx + 14,
    cy + 9
  );

  ctx.stroke();

  /* Radio */

  ctx.fillStyle =
    "#202a2e";

  ctx.fillRect(
    cx + 6,
    cy - 1,
    5,
    7
  );

  ctx.strokeStyle =
    "#56666e";

  ctx.lineWidth =
    1;

  ctx.beginPath();

  ctx.moveTo(
    cx + 8,
    cy - 1
  );

  ctx.lineTo(
    cx + 10,
    cy - 7
  );

  ctx.stroke();

  /* Head */

  ctx.fillStyle =
    "#c58f72";

  ctx.beginPath();

  ctx.arc(
    cx,
    cy - 9,
    7,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Helmet */

  ctx.fillStyle =
    "#e0a33c";

  ctx.beginPath();

  ctx.arc(
    cx,
    cy - 11,
    9,
    Math.PI,
    Math.PI * 2
  );

  ctx.fill();

  ctx.fillRect(
    cx - 10,
    cy - 11,
    20,
    3
  );

  /* Helmet marking */

  ctx.fillStyle =
    "#f7f1db";

  ctx.fillRect(
    cx - 2,
    cy - 16,
    4,
    5
  );

  /* Visor */

  ctx.fillStyle =
    "#182126";

  if (
    player.facing ===
    "up"
  ) {

    ctx.fillRect(
      cx - 5,
      cy - 14,
      10,
      3
    );

  }
  else if (
    player.facing ===
    "down"
  ) {

    ctx.fillRect(
      cx - 5,
      cy - 7,
      10,
      3
    );

  }
  else if (
    player.facing ===
    "left"
  ) {

    ctx.fillRect(
      cx - 8,
      cy - 10,
      4,
      6
    );

  }
  else {

    ctx.fillRect(
      cx + 4,
      cy - 10,
      4,
      6
    );
  }

  ctx.restore();
}

/* =========================================================
   FLASHLIGHT
========================================================= */

function drawFlashlight(
  cx,
  cy
) {

  ctx.save();

  const angleMap = {

    up:
      -Math.PI / 2,

    down:
      Math.PI / 2,

    left:
      Math.PI,

    right:
      0
  };

  const angle =
    angleMap[
      player.facing
    ];

  const length =
    165;

  const spread =
    0.38;

  const gradient =
    ctx.createRadialGradient(
      cx,
      cy,
      5,
      cx,
      cy,
      length
    );

  gradient.addColorStop(
    0,
    "rgba(255, 224, 150, 0.13)"
  );

  gradient.addColorStop(
    0.5,
    "rgba(255, 205, 110, 0.055)"
  );

  gradient.addColorStop(
    1,
    "rgba(255, 190, 90, 0)"
  );

  ctx.fillStyle =
    gradient;

  ctx.beginPath();

  ctx.moveTo(
    cx,
    cy
  );

  ctx.arc(
    cx,
    cy,
    length,
    angle - spread,
    angle + spread
  );

  ctx.closePath();

  ctx.fill();

  ctx.restore();
}

/* =========================================================
   EMERGENCY LIGHTS
========================================================= */

function drawEmergencyLights() {

  const lights = [

    [100, 82],
    [570, 82],
    [900, 82],
    [1090, 82],
    [100, 615],
    [560, 615],
    [900, 615]
  ];

  for (
    let i = 0;
    i < lights.length;
    i++
  ) {

    const [
      x,
      y
    ] =
      lights[i];

    let flicker =
      0.45 +
      Math.sin(
        elapsedMissionTime *
        (4 + i)
      ) *
      0.12;

    /*
      During an aftershock the flicker
      becomes noticeably stronger.
    */

    if (
      earthquakeActive
    ) {

      flicker +=
        (
          Math.random() -
          0.5
        ) *
        EARTHQUAKE_INTENSITY
          .flickerStrength;
    }

    flicker =
      clamp(
        flicker,
        0.08,
        1
      );

    ctx.save();

    ctx.globalAlpha =
      flicker;

    ctx.fillStyle =
      "#ff493d";

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      4,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.shadowBlur =
      16;

    ctx.shadowColor =
      "#ff493d";

    ctx.fill();

    ctx.restore();
  }
}

/* =========================================================
   OBSTACLE FEEDBACK
========================================================= */

function drawObstacleFeedback() {

  const obstacle =
    getNearbyObstacle();

  if (!obstacle) {
    return;
  }

  ctx.save();

  ctx.strokeStyle =
    "rgba(255, 100, 70, 0.35)";

  ctx.lineWidth =
    2;

  const rect =
    obstacle.rect;

  ctx.strokeRect(
    rect.x - 3,
    rect.y - 3,
    rect.width + 6,
    rect.height + 6
  );

  ctx.restore();
}

/* =========================================================
   GAME DRAW
========================================================= */

function drawGame() {

  ctx.clearRect(
    0,
    0,
    W,
    H
  );

  /*
    Camera shake is applied only during
    active tremors.

    Player movement itself remains completely
    independent from this visual effect.
  */

  ctx.save();

  ctx.translate(
    cameraShakeX,
    cameraShakeY
  );

  drawFloor();

  drawCracks();

  drawWallsAndRooms();

  drawWarningTape();

  drawEmergencyLights();

  /*
    Survivors are drawn before the player.
  */

  for (
    const survivor
    of survivors
  ) {

    drawSurvivor(
      survivor
    );
  }

  drawObstacleFeedback();

  drawPlayer();

  drawDust();

  drawParticles();

  /*
    Vignette
  */

  const vignette =
    ctx.createRadialGradient(
      W / 2,
      H / 2,
      200,
      W / 2,
      H / 2,
      680
    );

  vignette.addColorStop(
    0,
    "rgba(0,0,0,0)"
  );

  vignette.addColorStop(
    1,
    "rgba(0,0,0,0.42)"
  );

  ctx.fillStyle =
    vignette;

  ctx.fillRect(
    0,
    0,
    W,
    H
  );

  ctx.restore();
}

/* =========================================================
   OBJECTIVE
========================================================= */

function updateObjective() {

  if (!gameRunning) {
    return;
  }

  const rescued =
    survivors.filter(
      s => s.rescued
    ).length;

  const detected =
    survivors.filter(
      s =>
        s.detected &&
        !s.rescued
    ).length;

  if (
    rescued ===
    survivors.length
  ) {

    document.getElementById(
      "objectiveText"
    ).textContent =
      "ALL SURVIVORS RESCUED — REACH EXIT";

  }
  else if (
    activeRescue
  ) {

    document.getElementById(
      "objectiveText"
    ).textContent =
      `RESCUE ${activeRescue.survivor.id}`;

  }
  else if (
    rescueCandidate
  ) {

    document.getElementById(
      "objectiveText"
    ).textContent =
      `HOLD E — RESCUE ${rescueCandidate.id}`;

  }
  else if (
    detected > 0
  ) {

    document.getElementById(
      "objectiveText"
    ).textContent =
      "APPROACH DETECTED SURVIVOR";

  }
  else {

    document.getElementById(
      "objectiveText"
    ).textContent =
      "LOCATE SURVIVORS";
  }
}

/* =========================================================
   HEALTH
========================================================= */

function updateHealthHUD() {

  document.getElementById(
    "healthText"
  ).textContent =
    `${Math.round(health)}%`;

  document.getElementById(
    "healthBar"
  ).style.width =
    `${health}%`;
}

/* =========================================================
   RESET
========================================================= */

function resetMission() {

  score = 0;

  health = 100;

  gameRunning =
    false;

  missionComplete =
    false;

  missionStartTimestamp =
    null;

  missionEndTimestamp =
    null;

  elapsedMissionTime =
    0;

  remainingTime =
    MISSION_TIME;

  lastTimerSecond =
    72;

  combo =
    1;

  lastRescueTime =
    -999;

  exitRewardGiven =
    false;

  activeRescue =
    null;

  rescueCandidate =
    null;

  /* Earthquake reset */

  earthquakeActive =
    false;

  earthquakeRemaining =
    0;

  earthquakeElapsed =
    0;

  nextEarthquakeAt =
    8;

  earthquakeCount =
    0;

  cameraShakeX =
    0;

  cameraShakeY =
    0;

  for (
    const obstacle
    of obstacles
  ) {

    obstacle.shakeOffsetX =
      0;

    obstacle.shakeOffsetY =
      0;
  }

  player.x =
    115;

  player.y =
    575;

  player.vx =
    0;

  player.vy =
    0;

  player.facing =
    "up";

  player.moving =
    false;

  player.walkTime =
    0;

  player.breathTime =
    0;

  particles.length =
    0;

  messages.length =
    0;

  survivors.forEach(
    (survivor, index) => {

      survivor.detected =
        false;

      survivor.rescued =
        false;

      survivor.rescueTime =
        0;

      survivor.foundAt =
        0;

      if (
        index === 0
      ) {

        survivor.x =
          190;

        survivor.y =
          200;
      }

      if (
        index === 1
      ) {

        survivor.x =
          510;

        survivor.y =
          485;
      }

      if (
        index === 2
      ) {

        survivor.x =
          1010;

        survivor.y =
          210;
      }
    }
  );

  document.getElementById(
    "timerDisplay"
  ).textContent =
    "01:12";

  timerBox.classList.remove(
    "warning",
    "urgent",
    "critical"
  );

  document.getElementById(
    "missionStatus"
  ).textContent =
    "STANDBY";

  document.getElementById(
    "playerMode"
  ).textContent =
    "STANDBY";

  document.getElementById(
    "objectiveText"
  ).textContent =
    "LOCATE SURVIVORS";

  document.getElementById(
    "rescuePrompt"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "rescueProgress"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "quakeWarning"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "completeOverlay"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "buildingStatus"
  ).textContent =
    "BUILDING INSTABILITY: LOW";

  updateScoreHUD();

  updateHealthHUD();

  updateSurvivorHUD();

  addMessage(
    "SYSTEM READY — SEARCH BUILDING"
  );

  addMessage(
    "BUILDING INSTABILITY: LOW"
  );

  addMessage(
    "SEARCH AREA A"
  );
}

/* =========================================================
   START MISSION
========================================================= */

function startMission() {

  resetMission();

  /*
    Capture the exact moment the mission begins.

    performance.now() is monotonic and therefore ideal
    for measuring elapsed mission time.
  */

  missionStartTimestamp =
    performance.now();

  missionEndTimestamp =
    missionStartTimestamp +
    MISSION_TIME *
    1000;

  gameRunning =
    true;

  missionComplete =
    false;

  document.getElementById(
    "missionOverlay"
  ).classList.add(
    "hidden"
  );

  document.getElementById(
    "missionStatus"
  ).textContent =
    "ACTIVE";

  document.getElementById(
    "playerMode"
  ).textContent =
    "SEARCHING";

  addMessage(
    "MISSION ACTIVE — 72 SECOND COUNTDOWN",
    true
  );
}

/* =========================================================
   BUTTONS
========================================================= */

document.getElementById(
  "startButton"
).addEventListener(
  "click",
  startMission
);

document.getElementById(
  "restartButton"
).addEventListener(
  "click",
  () => {

    resetMission();

    document.getElementById(
      "completeOverlay"
    ).classList.add(
      "hidden"
    );

    document.getElementById(
      "missionOverlay"
    ).classList.remove(
      "hidden"
    );
  }
);

/* =========================================================
   MAIN LOOP
========================================================= */

function gameLoop(timestamp) {

  if (!lastFrameTime) {
    lastFrameTime =
      timestamp;
  }

  let dt =
    (
      timestamp -
      lastFrameTime
    ) / 1000;

  lastFrameTime =
    timestamp;

  /*
    dt is only used for animation,
    movement, particles and the
    earthquake visual effects.

    The mission clock itself uses
    performance.now() directly.
  */

  dt =
    clamp(
      dt,
      0,
      0.033
    );

  if (gameRunning) {

    updateMissionClock();

    /*
      updateMissionClock may trigger
      the lose state.
    */

    if (gameRunning) {

      updatePlayer(dt);

      updateSurvivorDetection();

      updateRescueSystem(dt);

      updateEarthquake(dt);

      updateParticles(dt);

      updateDust(dt);

      updateObjective();

      checkExit();
    }

  }
  else {

    updateParticles(dt);

    updateDust(dt);
  }

  drawGame();

  requestAnimationFrame(
    gameLoop
  );
}



resetMission();

requestAnimationFrame(
  gameLoop
);
"use strict";

/* =========================================================
   QUAKE RESCUE — 72 SECONDS
   PHASE 12 + PHASE 13
   THE FIRST RESPONSE
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const $ = (id) => document.getElementById(id);

const ui = {
    timer: $("timer"),
    score: $("score"),
    stabilityText: $("stabilityText"),
    stabilityFill: $("stabilityFill"),
    playerState: $("playerState"),
    foundCount: $("foundCount"),
    rescuedCount: $("rescuedCount"),
    remainingCount: $("remainingCount"),
    objectiveText: $("objectiveText"),
    missionProgress: $("missionProgress"),
    emergencyState: $("emergencyState"),
    hazardWarning: $("hazardWarning"),
    hazardWarningText: $("hazardWarningText"),
    interactionPrompt: $("interactionPrompt"),
    rescueProgressFill: $("rescueProgressFill"),
    commsLog: $("commsLog"),
    missionOverlay: $("missionOverlay"),
    resultOverlay: $("resultOverlay"),
    startButton: $("startButton"),
    restartButton: $("restartButton"),
    resultSurvivors: $("resultSurvivors"),
    resultScore: $("resultScore"),
    resultTime: $("resultTime"),
    resultEfficiency: $("resultEfficiency"),
    grade: $("grade"),
    gradeInfo: $("gradeInfo"),
    missionStatus: $("missionStatus"),
    timerBox: $("timerBox")
};

/* =========================================================
   CONSTANTS
========================================================= */

const MISSION_TIME = 72;

const COLORS = {
    floor: "#182126",
    floor2: "#1b272d",
    wall: "#0b1115",
    wallEdge: "#34444b",
    orange: "#ff9d38",
    orangeBright: "#ffc15a",
    red: "#ff4d42",
    green: "#52d99b",
    cyan: "#5edcff",
    white: "#eaf2f5",
    muted: "#71828b",
    crack: "#4c5558"
};

/* =========================================================
   INPUT
========================================================= */

const keys = {};
let previousKeys = {};

window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();

    keys[key] = true;

    if (
        [
            "arrowup",
            "arrowdown",
            "arrowleft",
            "arrowright",
            " "
        ].includes(key)
    ) {
        e.preventDefault();
    }
});

window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
});

/* =========================================================
   GAME STATE
========================================================= */

let missionState = "ready";

let missionStartTime = 0;
let remainingTime = MISSION_TIME;

let lastFrame = performance.now();

let score = 0;

let foundSurvivors = 0;
let rescuedSurvivors = 0;

let rescueState = {
    survivor: null,
    progress: 0,
    duration: 2000
};

let rescueStartTime = 0;

let combo = 0;
let lastRescueTime = 0;

let stability = 100;
let lastDamageTime = -9999;

let camera = {
    x: 0,
    y: 0,
    shakeX: 0,
    shakeY: 0
};

let particles = [];
let scorePopups = [];
let messages = [];

let objectiveIndex = 0;

let lastTimerWarning = "";

let damageFlashTimer = 0;

/* =========================================================
   PLAYER
========================================================= */

const player = {
    x: 130,
    y: 590,

    width: 24,
    height: 30,

    speed: 185,

    vx: 0,
    vy: 0,

    facing: "up",

    moving: false,
    walkTime: 0,

    breathTime: 0
};

/* =========================================================
   WORLD
========================================================= */

const world = {
    width: W,
    height: H
};

const walls = [
    { x: 25, y: 25, w: 1150, h: 22 },
    { x: 25, y: 653, w: 1150, h: 22 },
    { x: 25, y: 25, w: 22, h: 650 },
    { x: 1153, y: 25, w: 22, h: 650 },

    // Room A
    { x: 400, y: 48, w: 20, h: 210 },
    { x: 400, y: 335, w: 20, h: 120 },

    // Room B
    { x: 750, y: 48, w: 20, h: 160 },
    { x: 750, y: 290, w: 20, h: 205 },

    // Storage
    { x: 880, y: 495, w: 20, h: 158 },

    // lower central divider
    { x: 420, y: 480, w: 250, h: 20 },

    // emergency exit wall section
    { x: 950, y: 48, w: 20, h: 155 }
];

/* Doors are decorative / partly passable */
const doors = [
    { x: 400, y: 258, w: 20, h: 77, open: true },
    { x: 750, y: 208, w: 20, h: 82, open: true },
    { x: 670, y: 480, w: 70, h: 20, open: true },
    { x: 880, y: 535, w: 20, h: 58, open: false }
];

/* Large debris and furniture are collision obstacles */
const obstacles = [
    {
        id: "debris-a",
        type: "debris",
        x: 270,
        y: 205,
        w: 75,
        h: 48,
        shake: 0
    },

    {
        id: "desk-a",
        type: "furniture",
        x: 510,
        y: 120,
        w: 80,
        h: 45,
        shake: 0
    },

    {
        id: "cabinet",
        type: "furniture",
        x: 920,
        y: 360,
        w: 58,
        h: 100,
        shake: 0
    },

    {
        id: "storage-debris",
        type: "debris",
        x: 990,
        y: 535,
        w: 90,
        h: 55,
        shake: 0
    },

    {
        id: "chair",
        type: "furniture",
        x: 580,
        y: 360,
        w: 42,
        h: 42,
        shake: 0
    }
];

/* =========================================================
   CRACKED FLOOR ZONES
========================================================= */

const crackedZones = [
    {
        id: "crack1",
        x: 205,
        y: 475,
        w: 125,
        h: 75,
        intensity: 0.45
    },

    {
        id: "crack2",
        x: 680,
        y: 315,
        w: 85,
        h: 90,
        intensity: 0.5
    },

    {
        id: "crack3",
        x: 1000,
        y: 215,
        w: 100,
        h: 75,
        intensity: 0.4
    }
];

/* =========================================================
   SURVIVORS
========================================================= */

const survivorsTemplate = [
    {
        id: "S-01",
        x: 315,
        y: 155,
        radius: 19,
        detected: false,
        rescued: false,
        hidden: true,
        cover: "debris",
        rescueTime: 0
    },

    {
        id: "S-02",
        x: 650,
        y: 240,
        radius: 19,
        detected: false,
        rescued: false,
        hidden: true,
        cover: "desk",
        rescueTime: 0
    },

    {
        id: "S-03",
        x: 1045,
        y: 395,
        radius: 19,
        detected: false,
        rescued: false,
        hidden: true,
        cover: "cabinet",
        rescueTime: 0
    }
];

let survivors = [];

function resetSurvivors() {
    survivors = survivorsTemplate.map((s) => ({
        ...s
    }));
}

/* =========================================================
   HAZARDS
========================================================= */

const hazardsTemplate = [
    {
        id: "falling-01",
        type: "falling",
        x: 345,
        y: 330,
        radius: 19,
        warningTime: 2.4,
        cooldown: 4.0,
        active: false,
        warning: false,
        timer: 5.5,
        damage: 12
    },

    {
        id: "falling-02",
        type: "falling",
        x: 610,
        y: 520,
        radius: 18,
        warningTime: 2.1,
        cooldown: 5.5,
        active: false,
        warning: false,
        timer: 9.0,
        damage: 10
    },

    {
        id: "furniture-01",
        type: "furniture",
        x: 850,
        y: 350,
        radius: 32,
        warningTime: 2.8,
        cooldown: 6,
        active: false,
        warning: false,
        timer: 12,
        damage: 15
    },

    {
        id: "falling-03",
        type: "falling",
        x: 1015,
        y: 260,
        radius: 18,
        warningTime: 2.2,
        cooldown: 6,
        active: false,
        warning: false,
        timer: 17,
        damage: 11
    }
];

let hazards = [];

/* =========================================================
   EARTHQUAKE SYSTEM
========================================================= */

const earthquakeSystem = {
    intensity: 0.28,

    active: false,
    elapsed: 0,
    duration: 0,

    cooldown: 7,
    nextAt: 7,

    shake: 0,

    dustBurst: 0
};

function setEarthquakeIntensity(level) {
    earthquakeSystem.intensity = clamp(level, 0, 1);
}

function resetEarthquake() {
    earthquakeSystem.active = false;
    earthquakeSystem.elapsed = 0;
    earthquakeSystem.duration = 0;
    earthquakeSystem.cooldown = 7;
    earthquakeSystem.nextAt = 7;
    earthquakeSystem.shake = 0;
    earthquakeSystem.dustBurst = 0;

    setEarthquakeIntensity(0.28);
}

function startAftershock() {
    earthquakeSystem.active = true;
    earthquakeSystem.elapsed = 0;

    earthquakeSystem.duration =
        0.75 + earthquakeSystem.intensity * 0.8;

    earthquakeSystem.shake =
        3 + earthquakeSystem.intensity * 8;

    earthquakeSystem.dustBurst =
        Math.floor(8 + earthquakeSystem.intensity * 15);

    addMessage("AFTERSHOCK DETECTED");

    spawnDustBurst(
        player.x,
        player.y,
        earthquakeSystem.dustBurst
    );
}

function updateEarthquake(dt) {
    if (missionState !== "active") {
        return;
    }

    if (!earthquakeSystem.active) {
        earthquakeSystem.nextAt -= dt;

        if (earthquakeSystem.nextAt <= 0) {
            startAftershock();

            earthquakeSystem.nextAt =
                7 + Math.random() * 5;
        }

        return;
    }

    earthquakeSystem.elapsed += dt;

    const progress =
        earthquakeSystem.elapsed /
        earthquakeSystem.duration;

    const envelope =
        Math.sin(Math.min(1, progress) * Math.PI);

    earthquakeSystem.shake =
        (3 + earthquakeSystem.intensity * 8) *
        envelope;

    if (Math.random() < dt * 18) {
        spawnDustBurst(
            player.x + randomRange(-80, 80),
            player.y + randomRange(-60, 60),
            1
        );
    }

    if (earthquakeSystem.elapsed >= earthquakeSystem.duration) {
        earthquakeSystem.active = false;
        earthquakeSystem.elapsed = 0;
        earthquakeSystem.shake = 0;
    }
}

/* =========================================================
   HAZARD SYSTEM
========================================================= */

function resetHazards() {
    hazards = hazardsTemplate.map((h) => ({
        ...h
    }));
}

function updateHazards(dt) {
    if (missionState !== "active") {
        return;
    }

    let warningFound = false;

    for (const hazard of hazards) {

        hazard.timer -= dt;

        if (
            !hazard.warning &&
            !hazard.active &&
            hazard.timer <= hazard.warningTime
        ) {
            hazard.warning = true;

            showHazardWarning(
                hazard.type === "falling"
                    ? "STRUCTURAL MOVEMENT DETECTED"
                    : "UNSTABLE OBJECT DETECTED"
            );
        }

        if (hazard.warning) {
            warningFound = true;

            if (hazard.timer <= 0) {
                hazard.warning = false;
                hazard.active = true;

                hazard.activeTime = 0.8;

                spawnDustBurst(
                    hazard.x,
                    hazard.y,
                    5
                );

                hazard.timer =
                    hazard.cooldown +
                    randomRange(0, 2);
            }
        }

        if (hazard.active) {
            hazard.activeTime -= dt;

            if (
                circleRectCollision(
                    player.x,
                    player.y,
                    player.width * 0.42,
                    {
                        x: hazard.x - hazard.radius,
                        y: hazard.y - hazard.radius,
                        w: hazard.radius * 2,
                        h: hazard.radius * 2
                    }
                )
            ) {
                damagePlayer(hazard.damage);
            }

            if (hazard.activeTime <= 0) {
                hazard.active = false;
            }
        }
    }

    if (!warningFound) {
        hideHazardWarning();
    }
}

/* =========================================================
   DAMAGE / STABILITY
========================================================= */

function damagePlayer(amount) {

    const now = performance.now();

    if (now - lastDamageTime < 500) {
        return;
    }

    lastDamageTime = now;

    stability =
        Math.max(
            0,
            stability - amount
        );

    damageFlashTimer = 0.3;

    addMessage(
        `STABILITY IMPACT -${amount}%`
    );

    spawnImpactParticles(
        player.x,
        player.y
    );

    if (stability <= 0) {
        stability = 0;

        // Level 1 remains fair:
        // stability at zero causes a temporary recovery,
        // not an instant mission failure.
        addMessage("STABILITY CRITICAL - RECOVERING");

        stability = 28;
    }
}

function updateStability(dt) {

    // Natural recovery when not being hit.
    if (
        performance.now() - lastDamageTime > 1800 &&
        stability < 100
    ) {
        stability += 5 * dt;

        stability =
            Math.min(100, stability);
    }

    const value = Math.round(stability);

    ui.stabilityText.textContent =
        `${value}%`;

    ui.stabilityFill.style.width =
        `${value}%`;

    if (value > 65) {
        ui.stabilityFill.style.background =
            "linear-gradient(90deg,#45c987,#78e2a6)";
        ui.playerState.textContent = "STABLE";
        ui.playerState.className = "player-state";
    } else if (value > 30) {
        ui.stabilityFill.style.background =
            "linear-gradient(90deg,#d7b64c,#ffdb63)";
        ui.playerState.textContent = "UNSTABLE";
        ui.playerState.className =
            "player-state warning";
    } else {
        ui.stabilityFill.style.background =
            "linear-gradient(90deg,#c93636,#ff594e)";
        ui.playerState.textContent =
            "CRITICAL STABILITY";
        ui.playerState.className =
            "player-state danger";
    }
}

/* =========================================================
   HAZARD UI
========================================================= */

let hazardWarningTimer = 0;

function showHazardWarning(text) {
    ui.hazardWarningText.textContent = text;
    ui.hazardWarning.classList.remove("hidden");
    hazardWarningTimer = 1.7;
}

function hideHazardWarning() {
    if (hazardWarningTimer <= 0) {
        ui.hazardWarning.classList.add("hidden");
    }
}

function updateHazardWarning(dt) {
    hazardWarningTimer -= dt;

    if (hazardWarningTimer <= 0) {
        ui.hazardWarning.classList.add("hidden");
    }
}

/* =========================================================
   COLLISION
========================================================= */

function getPlayerRect(x = player.x, y = player.y) {
    return {
        x: x - player.width / 2,
        y: y - player.height / 2,
        w: player.width,
        h: player.height
    };
}

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function circleRectCollision(cx, cy, radius, rect) {

    const closestX =
        clamp(cx, rect.x, rect.x + rect.w);

    const closestY =
        clamp(cy, rect.y, rect.y + rect.h);

    const dx = cx - closestX;
    const dy = cy - closestY;

    return (
        dx * dx + dy * dy <
        radius * radius
    );
}

function collisionRects() {
    return [
        ...walls,
        ...obstacles.map(o => ({
            x: o.x,
            y: o.y,
            w: o.w,
            h: o.h
        }))
    ];
}

function resolvePlayerCollision(axis) {

    const rect = getPlayerRect();

    for (const obstacle of collisionRects()) {

        if (!rectsOverlap(rect, obstacle)) {
            continue;
        }

        if (axis === "x") {

            if (player.vx > 0) {
                player.x =
                    obstacle.x -
                    player.width / 2 -
                    0.5;
            } else if (player.vx < 0) {
                player.x =
                    obstacle.x +
                    obstacle.w +
                    player.width / 2 +
                    0.5;
            }

            player.vx = 0;
        }

        if (axis === "y") {

            if (player.vy > 0) {
                player.y =
                    obstacle.y -
                    player.height / 2 -
                    0.5;
            } else if (player.vy < 0) {
                player.y =
                    obstacle.y +
                    obstacle.h +
                    player.height / 2 +
                    0.5;
            }

            player.vy = 0;
        }
    }

    player.x =
        clamp(
            player.x,
            25 + player.width / 2,
            W - 25 - player.width / 2
        );

    player.y =
        clamp(
            player.y,
            25 + player.height / 2,
            H - 25 - player.height / 2
        );
}

/* =========================================================
   PLAYER
========================================================= */

function updatePlayer(dt) {

    if (missionState !== "active") {
        return;
    }

    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) {
        dy -= 1;
    }

    if (keys["s"] || keys["arrowdown"]) {
        dy += 1;
    }

    if (keys["a"] || keys["arrowleft"]) {
        dx -= 1;
    }

    if (keys["d"] || keys["arrowright"]) {
        dx += 1;
    }

    const magnitude =
        Math.hypot(dx, dy);

    if (magnitude > 0) {
        dx /= magnitude;
        dy /= magnitude;

        player.moving = true;

        player.vx =
            dx * player.speed;

        player.vy =
            dy * player.speed;

        if (Math.abs(dx) > Math.abs(dy)) {
            player.facing =
                dx > 0 ? "right" : "left";
        } else {
            player.facing =
                dy > 0 ? "down" : "up";
        }

        player.walkTime += dt * 10;
    } else {
        player.moving = false;

        player.vx *= 0.7;
        player.vy *= 0.7;
    }

    player.x += player.vx * dt;
    resolvePlayerCollision("x");

    player.y += player.vy * dt;
    resolvePlayerCollision("y");

    player.breathTime += dt;
}

/* =========================================================
   CRACKED FLOOR
========================================================= */

function updateCrackedFloor() {

    if (missionState !== "active") {
        return;
    }

    for (const zone of crackedZones) {

        const inside =
            circleRectCollision(
                player.x,
                player.y,
                7,
                zone
            );

        if (inside) {

            // Mild continuous stability drain,
            // intentionally kept low so the hazard is fair.
            if (Math.random() < 0.018) {
                damagePlayer(2);
            }
        }
    }
}

/* =========================================================
   SURVIVOR DETECTION
========================================================= */

function updateSurvivors() {

    if (missionState !== "active") {
        return;
    }

    for (const survivor of survivors) {

        if (survivor.rescued) {
            continue;
        }

        const distance =
            Math.hypot(
                player.x - survivor.x,
                player.y - survivor.y
            );

        if (
            !survivor.detected &&
            distance <= 105
        ) {
            survivor.detected = true;

            foundSurvivors++;

            addScore(
                50,
                "SURVIVOR DISCOVERED",
                survivor.x,
                survivor.y
            );

            addMessage(
                `SURVIVOR ${survivor.id} DETECTED`
            );

            updateObjectiveProgress();
        }

        if (
            survivor.detected &&
            !survivor.rescued &&
            distance <= 48
        ) {

            if (rescueState.survivor === null) {
                rescueState.survivor =
                    survivor;

                rescueState.progress = 0;

                rescueStartTime =
                    performance.now();

                addMessage(
                    "HOLD E TO RESCUE"
                );
            }

        } else if (
            rescueState.survivor === survivor &&
            distance > 55
        ) {
            cancelRescue();
        }
    }
}

/* =========================================================
   RESCUE
========================================================= */

function updateRescue(dt) {

    if (
        missionState !== "active" ||
        !rescueState.survivor
    ) {
        return;
    }

    const survivor =
        rescueState.survivor;

    if (
        survivor.rescued ||
        !survivor.detected
    ) {
        cancelRescue();
        return;
    }

    const distance =
        Math.hypot(
            player.x - survivor.x,
            player.y - survivor.y
        );

    if (distance > 55) {
        cancelRescue();
        return;
    }

    if (keys["e"]) {

        rescueState.progress +=
            dt * 1000;

        const percentage =
            clamp(
                rescueState.progress /
                rescueState.duration,
                0,
                1
            );

        ui.rescueProgressFill.style.width =
            `${percentage * 100}%`;

        if (rescueState.progress >=
            rescueState.duration) {

            completeRescue(
                survivor
            );
        }

    } else {

        rescueState.progress = 0;

        ui.rescueProgressFill.style.width =
            "0%";
    }

    ui.interactionPrompt.classList.remove(
        "hidden"
    );
}

function cancelRescue() {

    rescueState.survivor = null;
    rescueState.progress = 0;

    ui.rescueProgressFill.style.width =
        "0%";

    ui.interactionPrompt.classList.add(
        "hidden"
    );
}

function completeRescue(survivor) {

    survivor.rescued = true;

    survivor.hidden = false;

    rescuedSurvivors++;

    const rescueDuration =
        (performance.now() -
            rescueStartTime) / 1000;

    survivor.rescueTime =
        rescueDuration;

    let rescuePoints = 500;

    const fastBonus =
        Math.max(
            0,
            Math.round(
                250 -
                (rescueDuration - 2) * 90
            )
        );

    const now =
        performance.now();

    const comboWindow = 9000;

    if (
        lastRescueTime > 0 &&
        now - lastRescueTime <
        comboWindow
    ) {
        combo++;
    } else {
        combo = 1;
    }

    lastRescueTime = now;

    const comboBonus =
        combo >= 2
            ? Math.min(250, combo * 50)
            : 0;

    addScore(
        rescuePoints,
        "SURVIVOR RESCUED",
        survivor.x,
        survivor.y
    );

    if (fastBonus > 0) {
        addScore(
            fastBonus,
            "FAST RESCUE",
            survivor.x,
            survivor.y - 24
        );
    }

    if (comboBonus > 0) {
        addScore(
            comboBonus,
            `RESCUE COMBO x${combo}`,
            survivor.x,
            survivor.y - 45
        );
    }

    addMessage(
        `SURVIVOR ${survivor.id} RESCUED`
    );

    spawnRescueCelebration(
        survivor.x,
        survivor.y
    );

    updateObjectiveProgress();

    cancelRescue();

    // After all three survivors are rescued,
    // objective switches to evacuation.
    if (rescuedSurvivors === 3) {
        objectiveIndex = 3;

        addMessage(
            "ALL SURVIVORS SECURED"
        );

        addMessage(
            "REACH EMERGENCY EXIT"
        );

        setObjective(
            "REACH THE EMERGENCY EXIT"
        );

        setMissionStep(4);
    }
}

/* =========================================================
   EXIT
========================================================= */

const emergencyExit = {
    x: 1030,
    y: 78,
    w: 100,
    h: 38
};

function isPlayerAtExit() {

    const exitRect = {
        x: emergencyExit.x,
        y: emergencyExit.y,
        w: emergencyExit.w,
        h: emergencyExit.h
    };

    return circleRectCollision(
        player.x,
        player.y,
        30,
        exitRect
    );
}

function updateExit() {

    if (
        missionState !== "active" ||
        rescuedSurvivors !== 3
    ) {
        return;
    }

    if (isPlayerAtExit()) {

        completeMission();
    }
}

/* =========================================================
   MISSION PROGRESSION
========================================================= */

function setObjective(text) {
    ui.objectiveText.textContent =
        text;
}

function setMissionStep(step) {

    for (let i = 1; i <= 4; i++) {

        const el =
            $(`step${i}`);

        el.classList.remove(
            "active",
            "complete"
        );

        if (i < step) {
            el.classList.add(
                "complete"
            );
        }

        if (i === step) {
            el.classList.add(
                "active"
            );
        }
    }

    const progress =
        ((step - 1) / 3) * 100;

    ui.missionProgress.style.width =
        `${progress}%`;
}

function updateObjectiveProgress() {

    if (
        rescuedSurvivors === 0 &&
        foundSurvivors === 0
    ) {
        setObjective(
            "ENTER THE BUILDING"
        );

        setMissionStep(1);

        return;
    }

    if (
        rescuedSurvivors < 3
    ) {

        if (
            foundSurvivors <
            3
        ) {
            setObjective(
                `SEARCH FOR SURVIVORS — ${rescuedSurvivors}/3 RESCUED`
            );

            setMissionStep(2);

        } else {

            setObjective(
                `RESCUE REMAINING SURVIVORS — ${rescuedSurvivors}/3`
            );

            setMissionStep(3);
        }
    }
}

/* =========================================================
   SCORE
========================================================= */

function addScore(
    amount,
    reason,
    x,
    y
) {

    score += amount;

    score =
        Math.max(0, score);

    updateScoreUI();

    scorePopups.push({
        x,
        y,
        amount,
        reason,
        life: 1.2
    });
}

function updateScoreUI() {

    ui.score.textContent =
        String(Math.round(score))
            .padStart(6, "0");
}

function updateScorePopups(dt) {

    for (const popup of scorePopups) {

        popup.life -= dt;
        popup.y -= 25 * dt;
    }

    scorePopups =
        scorePopups.filter(
            p => p.life > 0
        );
}

/* =========================================================
   PARTICLES
========================================================= */

function spawnDustBurst(
    x,
    y,
    count
) {

    for (let i = 0; i < count; i++) {

        particles.push({
            x,
            y,
            vx: randomRange(-35, 35),
            vy: randomRange(-30, 30),
            life: randomRange(0.35, 0.8),
            size: randomRange(1.5, 4),
            type: "dust"
        });
    }
}

function spawnImpactParticles(
    x,
    y
) {

    for (let i = 0; i < 8; i++) {

        particles.push({
            x,
            y,
            vx: randomRange(-55, 55),
            vy: randomRange(-55, 55),
            life: randomRange(0.25, 0.55),
            size: randomRange(1, 3),
            type: "impact"
        });
    }
}

function spawnRescueCelebration(
    x,
    y
) {

    for (let i = 0; i < 18; i++) {

        particles.push({
            x,
            y,
            vx: randomRange(-60, 60),
            vy: randomRange(-80, 30),
            life: randomRange(0.6, 1.1),
            size: randomRange(2, 4),
            type: "rescue"
        });
    }
}

function updateParticles(dt) {

    for (const p of particles) {

        p.life -= dt;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.type === "dust") {
            p.vx *= 0.97;
            p.vy *= 0.97;
        }

        if (p.type === "rescue") {
            p.vy += 50 * dt;
        }
    }

    particles =
        particles.filter(
            p => p.life > 0
        );
}

/* =========================================================
   SCORE POPUPS
========================================================= */

function drawScorePopups() {

    ctx.save();

    for (const popup of scorePopups) {

        ctx.globalAlpha =
            clamp(
                popup.life,
                0,
                1
            );

        ctx.textAlign = "center";

        ctx.font =
            "900 12px Segoe UI, Arial";

        ctx.fillStyle =
            COLORS.orangeBright;

        ctx.fillText(
            `+${popup.amount}`,
            popup.x,
            popup.y
        );

        ctx.font =
            "700 7px Segoe UI, Arial";

        ctx.fillStyle =
            "#c7d0d4";

        ctx.fillText(
            popup.reason,
            popup.x,
            popup.y + 11
        );
    }

    ctx.restore();
}

/* =========================================================
   COMMUNICATIONS
========================================================= */

function addMessage(text) {

    messages.unshift({
        time: formatMissionTime(
            MISSION_TIME -
            remainingTime
        ),
        text
    });

    messages =
        messages.slice(0, 6);

    renderMessages();
}

function renderMessages() {

    ui.commsLog.innerHTML = "";

    for (const msg of messages) {

        const line =
            document.createElement(
                "div"
            );

        line.className =
            "comm-line";

        line.innerHTML = `
            <span>${msg.time}</span>
            <strong>${msg.text}</strong>
        `;

        ui.commsLog.appendChild(
            line
        );
    }
}

/* =========================================================
   TIMER
========================================================= */

function updateTimer() {

    if (missionState !== "active") {
        return;
    }

    const elapsed =
        (performance.now() -
            missionStartTime) / 1000;

    remainingTime =
        Math.max(
            0,
            MISSION_TIME -
            elapsed
        );

    ui.timer.textContent =
        formatTimer(remainingTime);

    updateTimerWarning();

    if (remainingTime <= 0) {
        remainingTime = 0;

        ui.timer.textContent =
            "00:00";

        failMission();
    }
}

function updateTimerWarning() {

    ui.timerBox.classList.remove(
        "warning",
        "urgent",
        "critical"
    );

    ui.missionStatus.classList.remove(
        "warning",
        "critical"
    );

    let level = "";

    if (remainingTime <= 5) {

        level = "critical";

        ui.timerBox.classList.add(
            "critical"
        );

        ui.missionStatus.classList.add(
            "critical"
        );

        setMissionStatus(
            "CRITICAL"
        );

    } else if (remainingTime <= 15) {

        level = "urgent";

        ui.timerBox.classList.add(
            "urgent"
        );

        ui.missionStatus.classList.add(
            "warning"
        );

        setMissionStatus(
            "URGENT"
        );

    } else if (remainingTime <= 30) {

        level = "warning";

        ui.timerBox.classList.add(
            "warning"
        );

        ui.missionStatus.classList.add(
            "warning"
        );

        setMissionStatus(
            "WARNING"
        );

    } else {

        setMissionStatus(
            "ACTIVE"
        );
    }

    if (
        level !== lastTimerWarning &&
        level !== ""
    ) {

        if (level === "warning") {
            addMessage(
                "30 SECONDS REMAINING"
            );
        }

        if (level === "urgent") {
            addMessage(
                "15 SECONDS — URGENCY INCREASED"
            );
        }

        if (level === "critical") {
            addMessage(
                "5 SECONDS — CRITICAL"
            );
        }

        lastTimerWarning =
            level;
    }
}

function formatTimer(seconds) {

    const total =
        Math.max(
            0,
            Math.ceil(seconds)
        );

    const minutes =
        Math.floor(total / 60);

    const secs =
        total % 60;

    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatMissionTime(secondsElapsed) {

    const total =
        Math.max(
            0,
            Math.floor(secondsElapsed)
        );

    const minutes =
        Math.floor(total / 60);

    const seconds =
        total % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/* =========================================================
   MISSION STATUS
========================================================= */

function setMissionStatus(status) {

    ui.missionStatus.classList.remove(
        "ready",
        "active",
        "warning",
        "critical",
        "lost"
    );

    if (status === "ACTIVE") {
        ui.missionStatus.classList.add(
            "active"
        );
    }

    if (status === "WARNING") {
        ui.missionStatus.classList.add(
            "warning"
        );
    }

    if (status === "URGENT") {
        ui.missionStatus.classList.add(
            "warning"
        );
    }

    if (status === "CRITICAL") {
        ui.missionStatus.classList.add(
            "critical"
        );
    }

    if (status === "TIME EXPIRED") {
        ui.missionStatus.classList.add(
            "lost"
        );
    }

    ui.missionStatus.childNodes[
        ui.missionStatus.childNodes.length - 1
    ].textContent = ` ${status}`;
}

/* =========================================================
   MISSION START
========================================================= */

function startMission() {

    missionState =
        "active";

    missionStartTime =
        performance.now();

    remainingTime =
        MISSION_TIME;

    score = 0;

    foundSurvivors = 0;
    rescuedSurvivors = 0;

    stability = 100;

    combo = 0;
    lastRescueTime = 0;

    lastTimerWarning = "";

    objectiveIndex = 0;

    resetSurvivors();
    resetHazards();
    resetEarthquake();

    particles = [];
    scorePopups = [];
    messages = [];

    player.x = 130;
    player.y = 590;

    player.vx = 0;
    player.vy = 0;

    rescueState.survivor =
        null;

    rescueState.progress =
        0;

    ui.missionOverlay.classList.add(
        "hidden"
    );

    ui.resultOverlay.classList.add(
        "hidden"
    );

    ui.timerBox.classList.remove(
        "warning",
        "urgent",
        "critical"
    );

    ui.timer.textContent =
        "01:12";

    updateScoreUI();

    updateStability(0);

    ui.foundCount.textContent =
        "0 / 3";

    ui.rescuedCount.textContent =
        "0 / 3";

    ui.remainingCount.textContent =
        "3";

    setMissionStatus(
        "ACTIVE"
    );

    setObjective(
        "ENTER THE BUILDING"
    );

    setMissionStep(1);

    addMessage(
        "EMERGENCY COMMUNICATION ONLINE"
    );

    addMessage(
        "SEARCH AREA A"
    );

    addMessage(
        "BUILDING INSTABILITY: LOW"
    );

    updateObjectiveProgress();
}

/* =========================================================
   MISSION FAIL
========================================================= */

function failMission() {

    if (missionState !== "active") {
        return;
    }

    missionState =
        "lost";

    cancelRescue();

    setMissionStatus(
        "TIME EXPIRED"
    );

    addMessage(
        "MISSION FAILED — TIME EXPIRED"
    );

    setObjective(
        "MISSION FAILED"
    );

    showResult(false);
}

/* =========================================================
   MISSION COMPLETE
========================================================= */

function completeMission() {

    if (missionState !== "active") {
        return;
    }

    if (rescuedSurvivors !== 3) {
        return;
    }

    missionState =
        "won";

    cancelRescue();

    const evacuationBonus =
        1000;

    addScore(
        evacuationBonus,
        "SAFE EVACUATION",
        emergencyExit.x +
        emergencyExit.w / 2,
        emergencyExit.y
    );

    setMissionStatus(
        "COMPLETE"
    );

    addMessage(
        "MISSION COMPLETE"
    );

    addMessage(
        "ALL SURVIVORS EVACUATED"
    );

    setObjective(
        "MISSION COMPLETE"
    );

    setMissionStep(4);

    showResult(true);
}

/* =========================================================
   RESULT SCREEN
========================================================= */

function calculateEfficiency() {

    const survivorEfficiency =
        rescuedSurvivors / 3;

    const timeEfficiency =
        remainingTime /
        MISSION_TIME;

    const stabilityEfficiency =
        stability / 100;

    let efficiency =
        (
            survivorEfficiency * 0.55 +
            timeEfficiency * 0.25 +
            stabilityEfficiency * 0.20
        ) * 100;

    if (missionState === "won") {
        efficiency += 8;
    }

    return clamp(
        Math.round(efficiency),
        0,
        100
    );
}

function calculateGrade(
    efficiency
) {

    if (
        rescuedSurvivors === 3 &&
        efficiency >= 90
    ) {
        return "S";
    }

    if (
        rescuedSurvivors === 3 &&
        efficiency >= 75
    ) {
        return "A";
    }

    if (
        rescuedSurvivors >= 2 &&
        efficiency >= 55
    ) {
        return "B";
    }

    return "C";
}

function gradeMessage(
    grade
) {

    const messages = {
        S: "Exceptional response. Fast, controlled and highly efficient.",
        A: "Excellent emergency response with strong evacuation performance.",
        B: "Successful response. Improve speed and stability management.",
        C: "Response completed, but the building situation required more efficient handling."
    };

    return messages[grade];
}

function showResult(success) {

    const efficiency =
        calculateEfficiency();

    const grade =
        success
            ? calculateGrade(
                efficiency
            )
            : "C";

    ui.resultSurvivors.textContent =
        `${rescuedSurvivors} / 3`;

    ui.resultScore.textContent =
        String(
            Math.round(score)
        ).padStart(6, "0");

    ui.resultTime.textContent =
        formatTimer(
            remainingTime
        );

    ui.resultEfficiency.textContent =
        `${efficiency}%`;

    ui.grade.textContent =
        grade;

    ui.gradeInfo.textContent =
        success
            ? gradeMessage(grade)
            : "The mission window expired before the evacuation was completed.";

    if (success) {

        ui.resultBadge.textContent =
            "MISSION COMPLETE";

        ui.resultBadge.style.color =
            "#52d99b";

        ui.grade.style.color =
            "#52d99b";

    } else {

        ui.resultBadge.textContent =
            "MISSION FAILED";

        ui.resultBadge.style.color =
            "#ff4d42";

        ui.grade.style.color =
            "#ff4d42";
    }

    ui.resultOverlay.classList.remove(
        "hidden"
    );
}

/* =========================================================
   DRAWING
========================================================= */

function drawGame() {

    ctx.clearRect(
        0,
        0,
        W,
        H
    );

    ctx.save();

    updateCameraShake();

    ctx.translate(
        camera.shakeX,
        camera.shakeY
    );

    drawBackground();

    drawFloor();

    drawCrackedZones();

    drawWalls();

    drawDoors();

    drawObstacles();

    drawHazards();

    drawEmergencyExit();

    drawSurvivors();

    drawParticles();

    drawPlayer();

    drawLighting();

    drawScorePopups();

    ctx.restore();
}

/* =========================================================
   CAMERA
========================================================= */

function updateCameraShake() {

    if (
        earthquakeSystem.active
    ) {

        const amount =
            earthquakeSystem.shake;

        camera.shakeX =
            randomRange(
                -amount,
                amount
            );

        camera.shakeY =
            randomRange(
                -amount,
                amount
            );

    } else {

        camera.shakeX *= 0.75;
        camera.shakeY *= 0.75;
    }
}

/* =========================================================
   BACKGROUND
========================================================= */

function drawBackground() {

    const gradient =
        ctx.createLinearGradient(
            0,
            0,
            0,
            H
        );

    gradient.addColorStop(
        0,
        "#10181d"
    );

    gradient.addColorStop(
        1,
        "#0b1216"
    );

    ctx.fillStyle =
        gradient;

    ctx.fillRect(
        0,
        0,
        W,
        H
    );
}

/* =========================================================
   FLOOR
========================================================= */

function drawFloor() {

    ctx.fillStyle =
        COLORS.floor;

    ctx.fillRect(
        47,
        47,
        1106,
        606
    );

    // Tile grid
    ctx.strokeStyle =
        "rgba(255,255,255,0.025)";

    ctx.lineWidth = 1;

    for (
        let x = 47;
        x <= 1153;
        x += 36
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            47
        );

        ctx.lineTo(
            x,
            653
        );

        ctx.stroke();
    }

    for (
        let y = 47;
        y <= 653;
        y += 36
    ) {

        ctx.beginPath();

        ctx.moveTo(
            47,
            y
        );

        ctx.lineTo(
            1153,
            y
        );

        ctx.stroke();
    }

    // Hallway
    ctx.fillStyle =
        "rgba(90,110,115,0.07)";

    ctx.fillRect(
        420,
        47,
        330,
        606
    );

    // Room labels
    drawRoomLabel(
        "ROOM A",
        125,
        78
    );

    drawRoomLabel(
        "CENTRAL HALL",
        500,
        78
    );

    drawRoomLabel(
        "ROOM B",
        820,
        78
    );

    drawRoomLabel(
        "STORAGE",
        950,
        520
    );

    drawRoomLabel(
        "ENTRANCE",
        72,
        615
    );
}

function drawRoomLabel(
    text,
    x,
    y
) {

    ctx.save();

    ctx.fillStyle =
        "rgba(180,195,200,0.25)";

    ctx.font =
        "800 8px Segoe UI, Arial";

    ctx.letterSpacing = "2px";

    ctx.fillText(
        text,
        x,
        y
    );

    ctx.restore();
}

/* =========================================================
   CRACKS
========================================================= */

function drawCrackedZones() {

    for (const zone of crackedZones) {

        ctx.save();

        ctx.fillStyle =
            "rgba(100,82,40,0.09)";

        ctx.fillRect(
            zone.x,
            zone.y,
            zone.w,
            zone.h
        );

        ctx.strokeStyle =
            "rgba(230,190,80,0.18)";

        ctx.setLineDash([
            5,
            5
        ]);

        ctx.strokeRect(
            zone.x,
            zone.y,
            zone.w,
            zone.h
        );

        ctx.setLineDash([]);

        ctx.strokeStyle =
            "rgba(70,75,75,0.8)";

        ctx.lineWidth = 2;

        const cx =
            zone.x +
            zone.w * 0.48;

        const cy =
            zone.y +
            zone.h * 0.5;

        ctx.beginPath();

        ctx.moveTo(
            cx,
            cy
        );

        ctx.lineTo(
            cx - 18,
            cy - 13
        );

        ctx.lineTo(
            cx - 27,
            cy - 29
        );

        ctx.moveTo(
            cx,
            cy
        );

        ctx.lineTo(
            cx + 21,
            cy - 8
        );

        ctx.lineTo(
            cx + 34,
            cy - 24
        );

        ctx.moveTo(
            cx,
            cy
        );

        ctx.lineTo(
            cx + 9,
            cy + 20
        );

        ctx.lineTo(
            cx - 7,
            cy + 31
        );

        ctx.stroke();

        ctx.restore();
    }
}

/* =========================================================
   WALLS
========================================================= */

function drawWalls() {

    for (const wall of walls) {

        ctx.save();

        const gradient =
            ctx.createLinearGradient(
                wall.x,
                wall.y,
                wall.x + wall.w,
                wall.y + wall.h
            );

        gradient.addColorStop(
            0,
            "#0b1115"
        );

        gradient.addColorStop(
            1,
            "#202d33"
        );

        ctx.fillStyle =
            gradient;

        ctx.fillRect(
            wall.x,
            wall.y,
            wall.w,
            wall.h
        );

        ctx.strokeStyle =
            COLORS.wallEdge;

        ctx.lineWidth = 1;

        ctx.strokeRect(
            wall.x,
            wall.y,
            wall.w,
            wall.h
        );

        ctx.restore();
    }
}

/* =========================================================
   DOORS
========================================================= */

function drawDoors() {

    for (const door of doors) {

        if (door.open) {

            ctx.fillStyle =
                "rgba(82,217,155,0.08)";

            ctx.fillRect(
                door.x,
                door.y,
                door.w,
                door.h
            );

            ctx.strokeStyle =
                "rgba(82,217,155,0.3)";

        } else {

            ctx.fillStyle =
                "rgba(255,77,66,0.1)";

            ctx.fillRect(
                door.x,
                door.y,
                door.w,
                door.h
            );

            ctx.strokeStyle =
                "rgba(255,77,66,0.5)";
        }

        ctx.strokeRect(
            door.x,
            door.y,
            door.w,
            door.h
        );
    }
}

/* =========================================================
   OBSTACLES
========================================================= */

function drawObstacles() {

    for (const o of obstacles) {

        const shake =
            earthquakeSystem.active
                ? Math.sin(
                    performance.now() * 0.03 +
                    o.x
                ) *
                earthquakeSystem.intensity *
                1.8
                : 0;

        if (o.type === "debris") {
            drawDebris(
                o.x + shake,
                o.y,
                o.w,
                o.h
            );
        } else {
            drawFurniture(
                o.x + shake,
                o.y,
                o.w,
                o.h
            );
        }
    }
}

function drawDebris(
    x,
    y,
    w,
    h
) {

    ctx.save();

    ctx.fillStyle =
        "#343b3d";

    ctx.fillRect(
        x,
        y,
        w,
        h
    );

    ctx.strokeStyle =
        "#626a69";

    ctx.strokeRect(
        x,
        y,
        w,
        h
    );

    for (
        let i = 0;
        i < 8;
        i++
    ) {

        const px =
            x + randomDeterministic(
                i,
                w
            );

        const py =
            y + randomDeterministic(
                i + 9,
                h
            );

        const size =
            4 +
            randomDeterministic(
                i + 12,
                7
            );

        ctx.fillStyle =
            "#525958";

        ctx.fillRect(
            px,
            py,
            size,
            size
        );
    }

    ctx.restore();
}

function drawFurniture(
    x,
    y,
    w,
    h
) {

    ctx.save();

    ctx.fillStyle =
        "#28343a";

    ctx.fillRect(
        x,
        y,
        w,
        h
    );

    ctx.strokeStyle =
        "#536269";

    ctx.strokeRect(
        x,
        y,
        w,
        h
    );

    ctx.fillStyle =
        "rgba(255,255,255,0.08)";

    ctx.fillRect(
        x + 5,
        y + 5,
        w - 10,
        5
    );

    ctx.restore();
}

/* =========================================================
   HAZARD DRAWING
========================================================= */

function drawHazards() {

    for (const hazard of hazards) {

        ctx.save();

        if (hazard.warning) {

            const pulse =
                0.5 +
                Math.sin(
                    performance.now() *
                    0.012
                ) *
                0.5;

            ctx.strokeStyle =
                `rgba(255,77,66,${0.3 + pulse * 0.6})`;

            ctx.lineWidth = 2;

            ctx.setLineDash([
                5,
                5
            ]);

            ctx.beginPath();

            ctx.arc(
                hazard.x,
                hazard.y,
                hazard.radius +
                8 +
                pulse * 5,
                0,
                Math.PI * 2
            );

            ctx.stroke();

            ctx.setLineDash([]);

            drawHazardTriangle(
                hazard.x,
                hazard.y -
                hazard.radius -
                15,
                pulse
            );
        }

        if (hazard.active) {

            ctx.fillStyle =
                "rgba(255,70,50,0.16)";

            ctx.beginPath();

            ctx.arc(
                hazard.x,
                hazard.y,
                hazard.radius + 8,
                0,
                Math.PI * 2
            );

            ctx.fill();

            ctx.strokeStyle =
                COLORS.red;

            ctx.lineWidth = 2;

            ctx.stroke();
        }

        if (
            hazard.type === "falling"
        ) {

            ctx.fillStyle =
                hazard.active
                    ? "#4d4f4d"
                    : "#3a4141";

            ctx.fillRect(
                hazard.x - 8,
                hazard.y - 7,
                16,
                14
            );

            ctx.strokeStyle =
                "#707572";

            ctx.strokeRect(
                hazard.x - 8,
                hazard.y - 7,
                16,
                14
            );

        } else {

            ctx.strokeStyle =
                hazard.active
                    ? "#ff7d55"
                    : "#6b716f";

            ctx.lineWidth = 2;

            ctx.strokeRect(
                hazard.x - 17,
                hazard.y - 17,
                34,
                34
            );
        }

        ctx.restore();
    }
}

function drawHazardTriangle(
    x,
    y,
    pulse
) {

    ctx.save();

    ctx.fillStyle =
        `rgba(255,77,66,${0.55 + pulse * 0.3})`;

    ctx.beginPath();

    ctx.moveTo(
        x,
        y - 8
    );

    ctx.lineTo(
        x + 8,
        y + 7
    );

    ctx.lineTo(
        x - 8,
        y + 7
    );

    ctx.closePath();

    ctx.fill();

    ctx.fillStyle =
        "#120b0a";

    ctx.font =
        "900 9px Arial";

    ctx.textAlign =
        "center";

    ctx.fillText(
        "!",
        x,
        y + 4
    );

    ctx.restore();
}

/* =========================================================
   EXIT
========================================================= */

function drawEmergencyExit() {

    ctx.save();

    const active =
        rescuedSurvivors === 3;

    ctx.fillStyle =
        active
            ? "rgba(82,217,155,0.16)"
            : "rgba(255,157,56,0.07)";

    ctx.fillRect(
        emergencyExit.x,
        emergencyExit.y,
        emergencyExit.w,
        emergencyExit.h
    );

    ctx.strokeStyle =
        active
            ? COLORS.green
            : "rgba(255,157,56,0.4)";

    ctx.lineWidth = 2;

    ctx.strokeRect(
        emergencyExit.x,
        emergencyExit.y,
        emergencyExit.w,
        emergencyExit.h
    );

    ctx.fillStyle =
        active
            ? COLORS.green
            : COLORS.orange;

    ctx.font =
        "900 9px Segoe UI, Arial";

    ctx.textAlign =
        "center";

    ctx.fillText(
        active
            ? "EMERGENCY EXIT"
            : "EXIT",
        emergencyExit.x +
        emergencyExit.w / 2,
        emergencyExit.y + 16
    );

    ctx.restore();
}

/* =========================================================
   SURVIVORS
========================================================= */

function drawSurvivors() {

    for (const s of survivors) {

        if (
            !s.detected &&
            !s.rescued
        ) {

            // subtle hidden detection hint
            ctx.save();

            ctx.strokeStyle =
                "rgba(255,255,255,0.06)";

            ctx.beginPath();

            ctx.arc(
                s.x,
                s.y,
                13,
                0,
                Math.PI * 2
            );

            ctx.stroke();

            ctx.restore();

            continue;
        }

        if (s.rescued) {

            drawRescuedSurvivor(
                s
            );

            continue;
        }

        drawSurvivor(
            s
        );
    }
}

function drawSurvivor(
    s
) {

    ctx.save();

    const pulse =
        1 +
        Math.sin(
            performance.now() *
            0.008
        ) *
        0.1;

    ctx.strokeStyle =
        COLORS.orange;

    ctx.globalAlpha =
        0.35;

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
        s.x,
        s.y,
        28 * pulse,
        0,
        Math.PI * 2
    );

    ctx.stroke();

    ctx.globalAlpha =
        1;

    // Body
    ctx.fillStyle =
        "#596d78";

    ctx.beginPath();

    ctx.arc(
        s.x,
        s.y - 8,
        7,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle =
        "#3e5662";

    ctx.fillRect(
        s.x - 8,
        s.y,
        16,
        17
    );

    ctx.fillStyle =
        "#d7e0e2";

    ctx.fillRect(
        s.x - 5,
        s.y - 12,
        10,
        3
    );

    ctx.fillStyle =
        COLORS.orange;

    ctx.fillRect(
        s.x - 6,
        s.y + 3,
        12,
        3
    );

    ctx.restore();

    drawSurvivorLabel(
        s
    );
}

function drawSurvivorLabel(
    s
) {

    ctx.save();

    ctx.textAlign =
        "center";

    ctx.font =
        "900 8px Segoe UI, Arial";

    ctx.fillStyle =
        COLORS.orange;

    ctx.fillText(
        s.id,
        s.x,
        s.y - 25
    );

    ctx.restore();
}

function drawRescuedSurvivor(
    s
) {

    ctx.save();

    ctx.globalAlpha =
        0.55;

    ctx.strokeStyle =
        COLORS.green;

    ctx.beginPath();

    ctx.arc(
        s.x,
        s.y,
        20,
        0,
        Math.PI * 2
    );

    ctx.stroke();

    ctx.fillStyle =
        COLORS.green;

    ctx.font =
        "900 8px Segoe UI, Arial";

    ctx.textAlign =
        "center";

    ctx.fillText(
        "RESCUED",
        s.x,
        s.y - 25
    );

    ctx.restore();
}

/* =========================================================
   PLAYER DRAWING
========================================================= */

function drawPlayer() {

    ctx.save();

    const bob =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 1.5
            : Math.sin(
                player.breathTime * 2
            ) * 0.7;

    const x =
        player.x;

    const y =
        player.y +
        bob;

    // Interaction glow
    const glow =
        ctx.createRadialGradient(
            x,
            y,
            3,
            x,
            y,
            48
        );

    glow.addColorStop(
        0,
        "rgba(255,157,56,0.10)"
    );

    glow.addColorStop(
        1,
        "rgba(255,157,56,0)"
    );

    ctx.fillStyle =
        glow;

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        48,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Shadow
    ctx.fillStyle =
        "rgba(0,0,0,0.5)";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y + 16,
        14,
        5,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Legs
    ctx.fillStyle =
        "#20272b";

    const step =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 2
            : 0;

    ctx.fillRect(
        x - 7,
        y + 5 + step,
        5,
        11
    );

    ctx.fillRect(
        x + 2,
        y + 5 - step,
        5,
        11
    );

    // Boots
    ctx.fillStyle =
        "#101417";

    ctx.fillRect(
        x - 9,
        y + 14 + step,
        7,
        4
    );

    ctx.fillRect(
        x + 2,
        y + 14 - step,
        7,
        4
    );

    // Torso
    ctx.fillStyle =
        "#38464b";

    ctx.fillRect(
        x - 10,
        y - 8,
        20,
        17
    );

    // Emergency vest
    ctx.fillStyle =
        COLORS.orange;

    ctx.fillRect(
        x - 8,
        y - 7,
        16,
        13
    );

    // Reflective strips
    ctx.fillStyle =
        "#f5e7bb";

    ctx.fillRect(
        x - 8,
        y - 2,
        16,
        2
    );

    ctx.fillRect(
        x - 1,
        y - 7,
        2,
        13
    );

    // Arms
    ctx.strokeStyle =
        "#c28d69";

    ctx.lineWidth = 5;

    ctx.beginPath();

    ctx.moveTo(
        x - 9,
        y - 5
    );

    ctx.lineTo(
        x - 15,
        y + 5
    );

    ctx.moveTo(
        x + 9,
        y - 5
    );

    ctx.lineTo(
        x + 15,
        y + 3
    );

    ctx.stroke();

    // Head
    ctx.fillStyle =
        "#c99572";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 16,
        8,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Helmet
    ctx.fillStyle =
        "#d47b27";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 18,
        9,
        Math.PI,
        0
    );

    ctx.fill();

    ctx.fillRect(
        x - 9,
        y - 18,
        18,
        3
    );

    // Visor
    ctx.fillStyle =
        "rgba(25,40,47,0.9)";

    ctx.fillRect(
        x - 6,
        y - 17,
        12,
        3
    );

    // Radio
    ctx.fillStyle =
        "#182126";

    ctx.fillRect(
        x + 8,
        y - 5,
        4,
        8
    );

    // Direction flashlight
    drawFlashlight(
        x,
        y
    );

    ctx.restore();
}

function drawFlashlight(
    x,
    y
) {

    let angle = 0;

    if (player.facing === "up") {
        angle = -Math.PI / 2;
    }

    if (player.facing === "down") {
        angle = Math.PI / 2;
    }

    if (player.facing === "left") {
        angle = Math.PI;
    }

    if (player.facing === "right") {
        angle = 0;
    }

    ctx.save();

    ctx.translate(
        x,
        y
    );

    ctx.rotate(
        angle
    );

    const gradient =
        ctx.createLinearGradient(
            0,
            0,
            100,
            0
        );

    gradient.addColorStop(
        0,
        "rgba(255,220,150,0.08)"
    );

    gradient.addColorStop(
        1,
        "rgba(255,220,150,0)"
    );

    ctx.fillStyle =
        gradient;

    ctx.beginPath();

    ctx.moveTo(
        0,
        0
    );

    ctx.lineTo(
        95,
        -27
    );

    ctx.lineTo(
        95,
        27
    );

    ctx.closePath();

    ctx.fill();

    ctx.restore();
}

/* =========================================================
   LIGHTING
========================================================= */

function drawLighting() {

    const flicker =
        earthquakeSystem.active
            ? (
                0.94 -
                Math.random() *
                earthquakeSystem.intensity *
                0.35
            )
            : 1;

    ctx.save();

    const overlay =
        ctx.createRadialGradient(
            player.x,
            player.y,
            45,
            player.x,
            player.y,
            500
        );

    overlay.addColorStop(
        0,
        `rgba(0,0,0,${0.01 * flicker})`
    );

    overlay.addColorStop(
        0.5,
        "rgba(0,0,0,0.08)"
    );

    overlay.addColorStop(
        1,
        "rgba(0,0,0,0.38)"
    );

    ctx.fillStyle =
        overlay;

    ctx.fillRect(
        0,
        0,
        W,
        H
    );

    // Emergency lights
    const lights = [
        [110, 70],
        [500, 70],
        [820, 70],
        [1090, 70],
        [500, 430],
        [820, 430]
    ];

    for (const [x, y] of lights) {

        const radius =
            earthquakeSystem.active
                ? 20 +
                  Math.random() *
                  15
                : 22;

        const light =
            ctx.createRadialGradient(
                x,
                y,
                2,
                x,
                y,
                radius
            );

        light.addColorStop(
            0,
            `rgba(255,70,50,${0.18 * flicker})`
        );

        light.addColorStop(
            1,
            "rgba(255,70,50,0)"
        );

        ctx.fillStyle =
            light;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            radius,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.restore();
}

/* =========================================================
   PARTICLE DRAW
========================================================= */

function drawParticles() {

    ctx.save();

    for (const p of particles) {

        ctx.globalAlpha =
            clamp(
                p.life,
                0,
                1
            );

        if (p.type === "dust") {
            ctx.fillStyle =
                "#9b9183";
        } else if (p.type === "impact") {
            ctx.fillStyle =
                COLORS.red;
        } else {
            ctx.fillStyle =
                COLORS.green;
        }

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.restore();
}

/* =========================================================
   UTILITIES
========================================================= */

function clamp(
    value,
    min,
    max
) {
    return Math.max(
        min,
        Math.min(
            max,
            value
        )
    );
}

function randomRange(
    min,
    max
) {
    return min +
        Math.random() *
        (max - min);
}

function randomDeterministic(
    index,
    max
) {
    const x =
        Math.sin(
            index * 12.9898
        ) *
        43758.5453;

    const fract =
        x -
        Math.floor(x);

    return fract * max;
}

/* =========================================================
   GAME LOOP
========================================================= */

function gameLoop(now) {

    let dt =
        (now - lastFrame) /
        1000;

    lastFrame =
        now;

    dt =
        clamp(
            dt,
            0,
            0.05
        );

    if (
        missionState === "active"
    ) {

        updateTimer();

        if (
            missionState === "active"
        ) {
            updatePlayer(dt);
            updateEarthquake(dt);
            updateHazards(dt);
            updateHazardWarning(dt);
            updateStability(dt);
            updateCrackedFloor();
            updateSurvivors();
            updateRescue(dt);
            updateExit();
        }
    }

    updateParticles(dt);
    updateScorePopups(dt);

    updateHUD();

    drawGame();

    requestAnimationFrame(
        gameLoop
    );
}

/* =========================================================
   HUD
========================================================= */

function updateHUD() {

    ui.foundCount.textContent =
        `${foundSurvivors} / 3`;

    ui.rescuedCount.textContent =
        `${rescuedSurvivors} / 3`;

    ui.remainingCount.textContent =
        `${3 - rescuedSurvivors}`;

    if (
        earthquakeSystem.active
    ) {
        ui.emergencyState.textContent =
            "AFTERSHOCK ACTIVE";
    } else if (
        remainingTime <= 15
    ) {
        ui.emergencyState.textContent =
            "CRITICAL TIME WINDOW";
    } else {
        ui.emergencyState.textContent =
            "LOW INSTABILITY";
    }

    if (
        rescueState.survivor &&
        missionState === "active"
    ) {
        ui.interactionPrompt.classList.remove(
            "hidden"
        );

        ui.interactionPrompt.querySelector(
            "strong"
        ).textContent =
            `TO RESCUE ${rescueState.survivor.id}`;

    } else {

        ui.interactionPrompt.classList.add(
            "hidden"
        );
    }
}

/* =========================================================
   BUTTONS
========================================================= */

ui.startButton.addEventListener(
    "click",
    startMission
);

ui.restartButton.addEventListener(
    "click",
    startMission
);

/* =========================================================
   INITIALIZATION
========================================================= */

resetSurvivors();
resetHazards();
resetEarthquake();

setMissionStatus(
    "READY"
);

setMissionStep(1);

setObjective(
    "ENTER THE BUILDING"
);

updateScoreUI();

ui.timer.textContent =
    "01:12";

renderMessages();

requestAnimationFrame(
    gameLoop
);
"use strict";

/* =========================================================
   QUAKE RESCUE
   PHASE 14 + 15
   LEVEL 1 -> LEVEL 2
   ========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 1200;
const H = 700;

const $ = (id) => document.getElementById(id);

const ui = {
  missionStatus: $("missionStatus"),
  levelDisplay: $("levelDisplay"),
  scoreDisplay: $("scoreDisplay"),
  stabilityText: $("stabilityText"),
  stabilityBar: $("stabilityBar"),
  foundDisplay: $("foundDisplay"),
  rescuedDisplay: $("rescuedDisplay"),
  buildingStatus: $("buildingStatus"),
  survivorStatus: $("survivorStatus"),
  hazardStatus: $("hazardStatus"),
  routeStatus: $("routeStatus"),
  missionName: $("missionName"),
  zoneName: $("zoneName"),
  objectiveText: $("objectiveText"),
  timerDisplay: $("timerDisplay"),
  commsLog: $("commsLog"),

  missionOverlay: $("missionOverlay"),
  overlayTitle: $("overlayTitle"),
  overlaySubtitle: $("overlaySubtitle"),
  overlayDescription: $("overlayDescription"),
  startButton: $("startButton"),

  levelTransition: $("levelTransition"),
  beginLevel2Button: $("beginLevel2Button"),

  completionOverlay: $("completionOverlay"),
  completeSurvivors: $("completeSurvivors"),
  completeScore: $("completeScore"),
  completeTime: $("completeTime"),
  completeEfficiency: $("completeEfficiency"),
  completeGrade: $("completeGrade"),
  continueButton: $("continueButton"),
  replayButton: $("replayButton"),

  pauseOverlay: $("pauseOverlay"),

  hazardWarning: $("hazardWarning"),
  hazardWarningText: $("hazardWarningText"),

  rescuePrompt: $("rescuePrompt"),
  rescueProgress: $("rescueProgress")
};


/* =========================================================
   INPUT
   ========================================================= */

const keys = Object.create(null);

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (
    ["w", "a", "s", "d", "arrowup", "arrowdown",
     "arrowleft", "arrowright", "e", "escape"].includes(key)
  ) {
    event.preventDefault();
  }

  keys[key] = true;

  if (key === "escape" && game.state === "active") {
    togglePause();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});


/* =========================================================
   GAME STATE
   ========================================================= */

const game = {
  state: "ready",
  level: 1,

  score: 0,
  stability: 100,

  missionStart: 0,
  remainingTime: 72,

  paused: false,

  discoveredCount: 0,
  rescuedCount: 0,

  lastFrame: performance.now(),
  elapsed: 0,

  particles: [],
  scorePopups: [],

  cameraShake: 0,

  transitionTimer: 0,

  level1CompleteData: null
};


/* =========================================================
   PLAYER
   ========================================================= */

const player = {
  x: 120,
  y: 600,

  width: 24,
  height: 30,

  speed: 205,

  vx: 0,
  vy: 0,

  facing: "up",

  moving: false,
  walkTime: 0,

  hitCooldown: 0
};


/* =========================================================
   RESCUE SYSTEM
   ========================================================= */

const rescueState = {
  survivor: null,
  progress: 0,
  duration: 2000
};


/* =========================================================
   EARTHQUAKE SYSTEM
   ========================================================= */

const earthquake = {
  intensity: 0.28,
  active: false,
  timer: 0,
  duration: 0,
  cooldown: 7,
  shake: 0,
  nextTremor: 8,
  dustBurst: 0
};

function setEarthquakeIntensity(level) {
  earthquake.intensity = Math.max(0, Math.min(1, level));
}


/* =========================================================
   HAZARD SYSTEM
   ========================================================= */

const hazardSystem = {
  activeHazard: null,
  warningTimer: 0,
  damageCooldown: 0
};


/* =========================================================
   LEVEL DATA
   ========================================================= */

const level1 = {
  width: 1200,
  height: 700,

  survivors: [
    {
      id: "S-01",
      x: 420,
      y: 170,
      radius: 20,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "desk",
      rescueTime: 0
    },
    {
      id: "S-02",
      x: 745,
      y: 320,
      radius: 20,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "debris",
      rescueTime: 0
    },
    {
      id: "S-03",
      x: 900,
      y: 555,
      radius: 20,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "cabinet",
      rescueTime: 0
    }
  ],

  obstacles: [],
  hazards: [],
  exit: {
    x: 1085,
    y: 110,
    width: 55,
    height: 65
  }
};


/* =========================================================
   LEVEL 2
   ========================================================= */

const level2 = {
  width: 1500,
  height: 900,

  survivors: [
    {
      id: "S-21",
      x: 330,
      y: 210,
      radius: 21,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "broken-office",
      rescueTime: 0
    },
    {
      id: "S-22",
      x: 1050,
      y: 260,
      radius: 21,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "collapsed-room",
      rescueTime: 0
    },
    {
      id: "S-23",
      x: 1170,
      y: 690,
      radius: 21,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "storage",
      rescueTime: 0
    }
  ],

  obstacles: [],
  hazards: [],

  exit: {
    x: 1370,
    y: 80,
    width: 70,
    height: 78
  }
};


/* =========================================================
   WORLD HELPERS
   ========================================================= */

let currentLevel = level1;

function rect(x, y, w, h, type = "wall") {
  return { x, y, w, h, type };
}

function circleRectCollision(cx, cy, radius, r) {
  const closestX = Math.max(r.x, Math.min(cx, r.x + r.w));
  const closestY = Math.max(r.y, Math.min(cy, r.y + r.h));

  const dx = cx - closestX;
  const dy = cy - closestY;

  return dx * dx + dy * dy < radius * radius;
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}


/* =========================================================
   LEVEL 1 MAP
   ========================================================= */

function buildLevel1() {
  level1.obstacles = [
    rect(0, 0, 1200, 22),
    rect(0, 678, 1200, 22),
    rect(0, 0, 22, 700),
    rect(1178, 0, 22, 700),

    rect(250, 22, 18, 180),
    rect(250, 300, 18, 250),

    rect(500, 22, 18, 165),
    rect(500, 290, 18, 260),

    rect(800, 22, 18, 180),
    rect(800, 310, 18, 250),

    rect(250, 200, 250, 18),
    rect(520, 200, 275, 18),

    rect(270, 550, 250, 18),
    rect(550, 550, 245, 18),

    rect(800, 550, 18, 130),

    rect(945, 250, 18, 200),

    rect(945, 250, 150, 18),

    rect(1040, 250, 18, 160),

    rect(270, 380, 120, 45, "furniture"),
    rect(580, 115, 120, 48, "furniture"),
    rect(620, 420, 100, 42, "furniture"),
    rect(850, 460, 75, 40, "debris"),

    rect(370, 145, 55, 40, "debris"),
    rect(700, 280, 75, 38, "debris"),
    rect(865, 520, 65, 45, "debris")
  ];

  level1.hazards = [
    {
      x: 335,
      y: 450,
      w: 90,
      h: 65,
      type: "debris",
      delay: 2,
      active: false,
      timer: 0
    },
    {
      x: 710,
      y: 335,
      w: 85,
      h: 55,
      type: "furniture",
      delay: 2.5,
      active: false,
      timer: 0
    }
  ];
}


/* =========================================================
   LEVEL 2 MAP
   ========================================================= */

function buildLevel2() {
  level2.obstacles = [

    /* OUTER SHELL */
    rect(0, 0, 1500, 24),
    rect(0, 876, 1500, 24),
    rect(0, 0, 24, 900),
    rect(1476, 0, 24, 900),

    /* MAIN HALLWAY */
    rect(180, 120, 18, 300),
    rect(180, 480, 18, 350),

    rect(198, 420, 390, 18),
    rect(198, 600, 390, 18),

    /* LEFT BROKEN OFFICE */
    rect(200, 120, 300, 18),
    rect(500, 120, 18, 125),
    rect(500, 315, 18, 105),

    /* COLLAPSED ROOM */
    rect(590, 120, 18, 300),
    rect(900, 120, 18, 300),

    rect(608, 120, 292, 18),
    rect(608, 420, 292, 18),

    /* STAIR AREA */
    rect(930, 120, 18, 250),
    rect(1130, 120, 18, 250),

    rect(948, 120, 182, 18),
    rect(948, 370, 182, 18),

    /* BROKEN OFFICE RIGHT */
    rect(930, 430, 18, 260),
    rect(1220, 430, 18, 260),

    rect(948, 430, 272, 18),
    rect(948, 690, 272, 18),

    /* STORAGE */
    rect(1280, 450, 18, 240),
    rect(1430, 450, 18, 240),

    rect(1298, 450, 132, 18),
    rect(1298, 690, 132, 18),

    /* PARTIALLY BLOCKED CORRIDOR */
    rect(590, 480, 18, 120),
    rect(760, 480, 18, 120),

    rect(608, 480, 152, 18),

    /* FALLEN WALL SEGMENTS */
    rect(330, 330, 90, 30, "debris"),
    rect(455, 335, 65, 42, "debris"),

    rect(620, 230, 100, 48, "debris"),
    rect(755, 290, 110, 40, "debris"),

    rect(970, 185, 95, 42, "debris"),
    rect(1040, 285, 70, 50, "debris"),

    rect(985, 510, 120, 45, "debris"),
    rect(1120, 585, 80, 55, "debris"),

    rect(1300, 520, 65, 42, "furniture"),
    rect(1360, 590, 55, 40, "furniture"),

    /* FURNITURE */
    rect(240, 180, 110, 42, "furniture"),
    rect(375, 180, 80, 35, "furniture"),

    rect(650, 150, 105, 38, "furniture"),
    rect(790, 170, 70, 42, "furniture"),

    rect(970, 480, 80, 36, "furniture"),
    rect(1080, 470, 100, 40, "furniture"),

    /* STAIR BLOCKS */
    rect(980, 145, 130, 20, "stair"),
    rect(980, 180, 130, 20, "stair"),
    rect(980, 215, 130, 20, "stair"),
    rect(980, 250, 130, 20, "stair"),
    rect(980, 285, 130, 20, "stair"),
    rect(980, 320, 130, 20, "stair")
  ];

  level2.hazards = [
    {
      x: 270,
      y: 275,
      w: 95,
      h: 65,
      type: "falling debris",
      delay: 2.2,
      active: false,
      timer: 0
    },
    {
      x: 630,
      y: 350,
      w: 105,
      h: 65,
      type: "unstable furniture",
      delay: 2.5,
      active: false,
      timer: 0
    },
    {
      x: 1150,
      y: 330,
      w: 95,
      h: 80,
      type: "ceiling debris",
      delay: 3,
      active: false,
      timer: 0
    },
    {
      x: 1240,
      y: 250,
      w: 120,
      h: 80,
      type: "structural movement",
      delay: 2.5,
      active: false,
      timer: 0
    }
  ];
}


/* =========================================================
   PARTICLES
   ========================================================= */

function spawnDust(x, y, amount = 10) {
  for (let i = 0; i < amount; i++) {
    game.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 45,
      vy: (Math.random() - 0.5) * 45,
      life: 0.6 + Math.random() * 1.2,
      maxLife: 1.8,
      size: 1 + Math.random() * 3
    });
  }
}

function updateParticles(dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.vx *= 0.985;
    p.vy *= 0.985;

    p.life -= dt;

    if (p.life <= 0) {
      game.particles.splice(i, 1);
    }
  }
}


/* =========================================================
   SCORE
   ========================================================= */

function addScore(amount, reason, x, y) {
  game.score += amount;

  game.scorePopups.push({
    x,
    y,
    text: `+${amount}`,
    reason,
    life: 1.2
  });

  updateHUD();
}

function updateScorePopups(dt) {
  for (let i = game.scorePopups.length - 1; i >= 0; i--) {
    const popup = game.scorePopups[i];

    popup.y -= 25 * dt;
    popup.life -= dt;

    if (popup.life <= 0) {
      game.scorePopups.splice(i, 1);
    }
  }
}


/* =========================================================
   COMMUNICATION
   ========================================================= */

function addComm(message) {
  const entry = document.createElement("div");
  entry.className = "comm-entry";
  entry.textContent = message;

  ui.commsLog.prepend(entry);

  while (ui.commsLog.children.length > 5) {
    ui.commsLog.removeChild(ui.commsLog.lastChild);
  }
}


/* =========================================================
   LEVEL RESET
   ========================================================= */

function resetLevel1() {
  currentLevel = level1;

  game.level = 1;
  game.state = "ready";
  game.score = 0;
  game.stability = 100;
  game.remainingTime = 72;
  game.discoveredCount = 0;
  game.rescuedCount = 0;
  game.paused = false;

  game.particles.length = 0;
  game.scorePopups.length = 0;

  player.x = 120;
  player.y = 600;
  player.facing = "up";
  player.hitCooldown = 0;

  rescueState.survivor = null;
  rescueState.progress = 0;

  earthquake.active = false;
  earthquake.timer = 0;
  earthquake.nextTremor = 8;
  earthquake.cooldown = 7;
  earthquake.shake = 0;

  hazardSystem.activeHazard = null;
  hazardSystem.warningTimer = 0;

  level1.survivors.forEach((s) => {
    s.detected = false;
    s.rescued = false;
    s.rescueTime = 0;
  });

  level1.hazards.forEach((h) => {
    h.active = false;
    h.timer = 0;
  });

  buildLevel1();

  ui.levelTransition.classList.add("hidden");
  ui.completionOverlay.classList.add("hidden");
  ui.pauseOverlay.classList.add("hidden");
  ui.missionOverlay.classList.remove("hidden");

  ui.overlayTitle.textContent = "QUAKE RESCUE";
  ui.overlaySubtitle.textContent = "72 SECONDS";
  ui.overlayDescription.textContent =
    "Enter the damaged building, locate all survivors, rescue them, and reach the emergency exit.";

  ui.startButton.textContent = "START MISSION";

  updateHUD();
}


/* =========================================================
   LEVEL 2 RESET
   ========================================================= */

function resetLevel2() {
  currentLevel = level2;

  game.level = 2;
  game.state = "ready";

  /*
   * Score is intentionally preserved from Level 1.
   */
  game.stability = 100;

  /*
   * Level 2 receives its own 72-second clock.
   */
  game.remainingTime = 72;

  game.discoveredCount = 0;
  game.rescuedCount = 0;

  game.particles.length = 0;
  game.scorePopups.length = 0;

  player.x = 95;
  player.y = 790;

  player.facing = "right";
  player.hitCooldown = 0;

  rescueState.survivor = null;
  rescueState.progress = 0;

  earthquake.active = false;
  earthquake.timer = 0;
  earthquake.nextTremor = 6;
  earthquake.cooldown = 5;

  setEarthquakeIntensity(0.43);

  hazardSystem.activeHazard = null;
  hazardSystem.warningTimer = 0;
  hazardSystem.damageCooldown = 0;

  level2.survivors.forEach((s) => {
    s.detected = false;
    s.rescued = false;
    s.rescueTime = 0;
  });

  level2.hazards.forEach((h) => {
    h.active = false;
    h.timer = 0;
  });

  buildLevel2();

  ui.levelTransition.classList.add("hidden");
  ui.completionOverlay.classList.add("hidden");

  ui.missionOverlay.classList.remove("hidden");

  ui.overlayTitle.textContent = "LEVEL 2";
  ui.overlaySubtitle.textContent = "CRITICAL ZONE";
  ui.overlayDescription.textContent =
    "A larger structure has suffered severe damage. Choose your route, rescue the remaining team, and reach the emergency exit.";

  ui.startButton.textContent = "BEGIN LEVEL 2";

  updateHUD();
}


/* =========================================================
   START / TRANSITION
   ========================================================= */

function startMission() {
  ui.missionOverlay.classList.add("hidden");

  game.state = "active";
  game.paused = false;

  game.missionStart = performance.now();
  game.remainingTime = 72;

  game.elapsed = 0;

  addComm(
    game.level === 1
      ? "EMERGENCY COMMUNICATION ONLINE"
      : "LEVEL 2 RESPONSE TEAM DEPLOYED"
  );

  addComm(
    game.level === 1
      ? "BUILDING INSTABILITY: LOW"
      : "BUILDING INSTABILITY: HIGH"
  );

  if (game.level === 1) {
    addComm("SEARCH AREA A");
  } else {
    addComm("CRITICAL ZONE ENTERED");
    addComm("MULTIPLE RESCUE ROUTES AVAILABLE");
  }

  updateHUD();
}

function showLevelTransition() {
  game.state = "transition";

  ui.levelTransition.classList.remove("hidden");

  addComm("MISSION 01 COMPLETE");
  addComm("NEW EMERGENCY ALERT");
}

function beginLevel2() {
  resetLevel2();
  ui.missionOverlay.classList.remove("hidden");

  setTimeout(() => {
    ui.missionOverlay.classList.add("hidden");
    game.state = "active";
    game.missionStart = performance.now();

    addComm("CRITICAL BUILDING COLLAPSE REPORTED");
    addComm("RESCUE TEAM REQUIRED");
    addComm("LEVEL 2 RESPONSE ACTIVE");

    updateHUD();
  }, 850);
}


/* =========================================================
   COMPLETION
   ========================================================= */

function calculateGrade(efficiency, timeLeft) {
  if (efficiency >= 95 && timeLeft >= 25) return "S";
  if (efficiency >= 80 && timeLeft >= 15) return "A";
  if (efficiency >= 60 && timeLeft >= 7) return "B";
  return "C";
}

function completeLevel1() {
  if (game.state !== "active") return;

  game.state = "won";

  const timeLeft = Math.max(0, game.remainingTime);

  const efficiency = Math.round(
    (game.rescuedCount / 3) * 100
  );

  const grade = calculateGrade(efficiency, timeLeft);

  const completionBonus =
    1000 +
    Math.round(timeLeft * 10);

  addScore(completionBonus, "SAFE EVACUATION", player.x, player.y);

  game.level1CompleteData = {
    score: game.score,
    timeLeft,
    efficiency,
    grade
  };

  ui.completeSurvivors.textContent = `${game.rescuedCount}/3`;
  ui.completeScore.textContent =
    String(game.score).padStart(4, "0");

  ui.completeTime.textContent =
    formatTime(timeLeft);

  ui.completeEfficiency.textContent =
    `${efficiency}%`;

  ui.completeGrade.textContent = grade;

  ui.completionOverlay.classList.remove("hidden");

  ui.missionStatus.textContent = "MISSION COMPLETE";
  ui.objectiveText.textContent =
    "ALL SURVIVORS RESCUED — EMERGENCY EVACUATION COMPLETE";

  addComm("ALL THREE SURVIVORS RESCUED");
  addComm("SAFE EVACUATION CONFIRMED");
  addComm(`MISSION GRADE: ${grade}`);
}


/* =========================================================
   TIMER
   ========================================================= */

let lastTimerWarning = "";

function updateTimer() {
  if (game.state !== "active" || game.paused) {
    return;
  }

  const elapsed =
    (performance.now() - game.missionStart) / 1000;

  game.remainingTime =
    Math.max(0, 72 - elapsed);

  let warningLevel = "";

  if (game.remainingTime <= 5) {
    warningLevel = "critical";
  } else if (game.remainingTime <= 15) {
    warningLevel = "urgent";
  } else if (game.remainingTime <= 30) {
    warningLevel = "warning";
  }

  const timerPanel = document.querySelector(".timer");

  timerPanel.classList.remove(
    "warning",
    "urgent",
    "critical"
  );

  if (warningLevel) {
    timerPanel.classList.add(warningLevel);
  }

  if (warningLevel !== lastTimerWarning) {
    lastTimerWarning = warningLevel;

    if (warningLevel === "warning") {
      addComm("30 SECONDS REMAINING");
    }

    if (warningLevel === "urgent") {
      addComm("15 SECONDS — URGENCY INCREASED");
    }

    if (warningLevel === "critical") {
      addComm("5 SECONDS — CRITICAL");
    }
  }

  ui.timerDisplay.textContent =
    formatTime(game.remainingTime);

  if (game.remainingTime <= 0) {
    game.state = "lost";

    ui.missionStatus.textContent = "TIME EXPIRED";
    ui.objectiveText.textContent =
      "MISSION FAILED — TIME EXPIRED";

    addComm("MISSION FAILED — TIME EXPIRED");

    showFailureScreen();
  }
}

function formatTime(seconds) {
  const total = Math.ceil(seconds);

  const minutes =
    Math.floor(total / 60);

  const secs =
    total % 60;

  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}


/* =========================================================
   FAILURE
   ========================================================= */

function showFailureScreen() {
  ui.missionOverlay.classList.remove("hidden");

  ui.overlayTitle.textContent = "MISSION FAILED";
  ui.overlaySubtitle.textContent = "TIME EXPIRED";
  ui.overlayDescription.textContent =
    "The 72-second response window has expired. Restart the mission and try a faster rescue route.";

  ui.startButton.textContent = "RESTART MISSION";
}


/* =========================================================
   PAUSE
   ========================================================= */

function togglePause() {
  if (
    game.state !== "active" &&
    !game.paused
  ) {
    return;
  }

  game.paused = !game.paused;

  if (game.paused) {
    ui.pauseOverlay.classList.remove("hidden");
  } else {
    ui.pauseOverlay.classList.add("hidden");

    /*
     * Prevent the paused duration from being counted.
     */
    game.missionStart =
      performance.now() -
      (72 - game.remainingTime) * 1000;
  }
}


/* =========================================================
   MOVEMENT
   ========================================================= */

function updatePlayer(dt) {
  if (game.state !== "active" || game.paused) {
    return;
  }

  let dx = 0;
  let dy = 0;

  if (keys.w || keys.arrowup) dy -= 1;
  if (keys.s || keys.arrowdown) dy += 1;
  if (keys.a || keys.arrowleft) dx -= 1;
  if (keys.d || keys.arrowright) dx += 1;

  const magnitude = Math.hypot(dx, dy);

  if (magnitude > 0) {
    dx /= magnitude;
    dy /= magnitude;

    player.vx = dx * player.speed;
    player.vy = dy * player.speed;

    player.moving = true;

    if (Math.abs(dx) > Math.abs(dy)) {
      player.facing = dx > 0 ? "right" : "left";
    } else {
      player.facing = dy > 0 ? "down" : "up";
    }

    player.walkTime += dt * 9;
  } else {
    player.vx *= 0.8;
    player.vy *= 0.8;

    player.moving = false;
  }

  movePlayerAxis(player.vx * dt, "x");
  movePlayerAxis(player.vy * dt, "y");

  player.hitCooldown -= dt;
}

function movePlayerAxis(amount, axis) {
  if (amount === 0) return;

  const next = {
    x: player.x,
    y: player.y,
    width: player.width,
    height: player.height
  };

  next[axis] += amount;

  if (
    next.x < 25 ||
    next.y < 25 ||
    next.x + next.width > currentLevel.width - 25 ||
    next.y + next.height > currentLevel.height - 25
  ) {
    return;
  }

  for (const obstacle of currentLevel.obstacles) {
    if (rectsOverlap(next, obstacle)) {
      return;
    }
  }

  player[axis === "x" ? "x" : "y"] += amount;
}


/* =========================================================
   SURVIVORS
   ========================================================= */

function updateSurvivors() {
  if (game.state !== "active") {
    return;
  }

  for (const survivor of currentLevel.survivors) {

    if (survivor.rescued) {
      continue;
    }

    const d = distance(
      player.x + player.width / 2,
      player.y + player.height / 2,
      survivor.x,
      survivor.y
    );

    if (
      !survivor.detected &&
      d < 125
    ) {
      survivor.detected = true;

      game.discoveredCount++;

      addScore(
        50,
        "SURVIVOR DISCOVERED",
        survivor.x,
        survivor.y
      );

      addComm(`SURVIVOR DETECTED — ${survivor.id}`);

      spawnDust(
        survivor.x,
        survivor.y,
        8
      );
    }
  }

  const nearest = getNearestRescuableSurvivor();

  if (nearest) {
    ui.rescuePrompt.classList.remove("hidden");

    rescueState.survivor = nearest;

    updateRescue(nearest);
  } else {
    ui.rescuePrompt.classList.add("hidden");

    rescueState.survivor = null;
    rescueState.progress = 0;

    ui.rescueProgress.style.width = "0%";
  }
}

function getNearestRescuableSurvivor() {
  let nearest = null;
  let nearestDistance = Infinity;

  for (const survivor of currentLevel.survivors) {
    if (
      !survivor.detected ||
      survivor.rescued
    ) {
      continue;
    }

    const d = distance(
      player.x + player.width / 2,
      player.y + player.height / 2,
      survivor.x,
      survivor.y
    );

    if (d < 72 && d < nearestDistance) {
      nearest = survivor;
      nearestDistance = d;
    }
  }

  return nearest;
}

function updateRescue(survivor) {
  if (!keys.e) {
    rescueState.progress = Math.max(
      0,
      rescueState.progress - 0.004
    );

    ui.rescueProgress.style.width =
      `${(rescueState.progress / rescueState.duration) * 100}%`;

    return;
  }

  rescueState.progress +=
    1000 / 60;

  const percentage =
    Math.min(
      100,
      (rescueState.progress /
        rescueState.duration) * 100
    );

  ui.rescueProgress.style.width =
    `${percentage}%`;

  if (
    rescueState.progress >=
    rescueState.duration
  ) {
    rescueSurvivor(survivor);
  }
}

function rescueSurvivor(survivor) {
  if (survivor.rescued) {
    return;
  }

  survivor.rescued = true;

  game.rescuedCount++;

  survivor.rescueTime =
    performance.now();

  addScore(
    500,
    "SURVIVOR RESCUED",
    survivor.x,
    survivor.y
  );

  const fastBonus = Math.max(
    0,
    250 -
      game.rescuedCount * 20
  );

  if (fastBonus > 0) {
    addScore(
      fastBonus,
      "FAST RESCUE BONUS",
      survivor.x,
      survivor.y - 25
    );
  }

  addComm(
    `SURVIVOR RESCUED — ${survivor.id}`
  );

  spawnDust(
    survivor.x,
    survivor.y,
    16
  );

  rescueState.survivor = null;
  rescueState.progress = 0;

  ui.rescuePrompt.classList.add("hidden");

  updateHUD();

  if (
    game.level === 1 &&
    game.rescuedCount === 3
  ) {
    ui.objectiveText.textContent =
      "ALL SURVIVORS RESCUED — REACH THE EMERGENCY EXIT";

    addComm(
      "ALL SURVIVORS ACCOUNTED FOR"
    );
  } else if (game.level === 2 && game.rescuedCount === 3) {
    ui.objectiveText.textContent =
      "ALL SURVIVORS RESCUED — EVACUATE";
  }
}


/* =========================================================
   EXIT
   ========================================================= */

function checkExit() {
  if (game.state !== "active") {
    return;
  }

  const exit = currentLevel.exit;

  const playerRect = {
    x: player.x,
    y: player.y,
    width: player.width,
    height: player.height
  };

  const nearExit =
    rectsOverlap(
      playerRect,
      exit
    );

  if (!nearExit) {
    return;
  }

  if (game.rescuedCount < 3) {
    ui.objectiveText.textContent =
      `EXIT LOCKED — ${3 - game.rescuedCount} SURVIVOR(S) REMAIN`;

    return;
  }

  if (game.level === 1) {
    completeLevel1();
  } else {
    completeLevel2();
  }
}

function completeLevel2() {
  game.state = "won";

  const timeLeft =
    Math.max(0, game.remainingTime);

  const efficiency =
    Math.round(
      (game.rescuedCount / 3) * 100
    );

  const grade =
    calculateGrade(
      efficiency,
      timeLeft
    );

  addScore(
    1500 + Math.round(timeLeft * 12),
    "CRITICAL ZONE EVACUATION",
    player.x,
    player.y
  );

  ui.completionOverlay.classList.remove("hidden");

  ui.completeSurvivors.textContent =
    "3/3";

  ui.completeScore.textContent =
    String(game.score).padStart(4, "0");

  ui.completeTime.textContent =
    formatTime(timeLeft);

  ui.completeEfficiency.textContent =
    `${efficiency}%`;

  ui.completeGrade.textContent =
    grade;

  ui.overlayTitle.textContent =
    "CRITICAL ZONE SECURED";

  ui.missionStatus.textContent =
    "LEVEL 2 COMPLETE";

  ui.objectiveText.textContent =
    "ALL SURVIVORS EVACUATED";

  addComm("CRITICAL ZONE EVACUATED");
  addComm(`LEVEL 2 GRADE: ${grade}`);
}


/* =========================================================
   EARTHQUAKE
   ========================================================= */

function updateEarthquake(dt) {
  if (
    game.state !== "active" ||
    game.paused
  ) {
    return;
  }

  if (!earthquake.active) {
    earthquake.nextTremor -= dt;

    if (earthquake.nextTremor <= 0) {
      startEarthquake();
    }

    return;
  }

  earthquake.timer -= dt;

  const progress =
    1 -
    Math.max(
      0,
      earthquake.timer /
      earthquake.duration
    );

  earthquake.shake =
    Math.sin(progress * Math.PI) *
    earthquake.intensity *
    15;

  if (
    earthquake.timer <= 0
  ) {
    earthquake.active = false;
    earthquake.shake = 0;

    earthquake.nextTremor =
      7 +
      Math.random() * 6;

    addComm("AFTERSHOCK CLEAR");
  }
}

function startEarthquake() {
  earthquake.active = true;

  earthquake.duration =
    0.75 +
    earthquake.intensity *
    0.8;

  earthquake.timer =
    earthquake.duration;

  earthquake.shake =
    earthquake.intensity * 12;

  earthquake.dustBurst =
    Math.round(
      8 +
      earthquake.intensity * 20
    );

  addComm("AFTERSHOCK DETECTED");

  spawnDust(
    player.x,
    player.y,
    earthquake.dustBurst
  );
}


/* =========================================================
   HAZARDS
   ========================================================= */

function updateHazards(dt) {
  if (
    game.state !== "active" ||
    game.paused
  ) {
    return;
  }

  hazardSystem.damageCooldown -= dt;

  let activeWarning = null;

  for (const hazard of currentLevel.hazards) {
    const d = distance(
      player.x + player.width / 2,
      player.y + player.height / 2,
      hazard.x + hazard.w / 2,
      hazard.y + hazard.h / 2
    );

    const warningRange =
      Math.max(hazard.w, hazard.h) + 95;

    if (
      !hazard.active &&
      d < warningRange
    ) {
      activeWarning = hazard;

      hazard.timer += dt;

      if (
        hazard.timer >=
        hazard.delay
      ) {
        hazard.active = true;

        addComm(
          `${hazard.type.toUpperCase()} ACTIVATED`
        );

        spawnDust(
          hazard.x + hazard.w / 2,
          hazard.y + hazard.h / 2,
          15
        );
      }
    }

    if (
      hazard.active &&
      d < Math.max(
        hazard.w,
        hazard.h
      ) + 25
    ) {
      if (
        hazardSystem.damageCooldown <= 0
      ) {
        damageStability(8);

        hazardSystem.damageCooldown =
          0.8;
      }
    }

    if (
      hazard.active &&
      hazard.timer >
        hazard.delay + 2
    ) {
      hazard.active = false;
      hazard.timer = 0;
    }

    if (
      d >
      warningRange * 1.8 &&
      !hazard.active
    ) {
      hazard.timer = 0;
    }
  }

  if (activeWarning) {
    ui.hazardWarning.classList.remove(
      "hidden"
    );

    ui.hazardWarningText.textContent =
      `${activeWarning.type.toUpperCase()} — REACT NOW`;

  } else {
    ui.hazardWarning.classList.add(
      "hidden"
    );
  }
}

function damageStability(amount) {
  game.stability =
    clamp(
      game.stability - amount,
      0,
      100
    );

  addComm(
    `STRUCTURAL IMPACT — STABILITY ${Math.round(game.stability)}%`
  );

  if (
    game.stability <= 20
  ) {
    addComm(
      "CRITICAL STABILITY — AVOID HAZARDS"
    );
  }

  updateHUD();
}


/* =========================================================
   HUD
   ========================================================= */

function updateHUD() {
  ui.levelDisplay.textContent =
    String(game.level).padStart(2, "0");

  ui.scoreDisplay.textContent =
    String(Math.floor(game.score)).padStart(4, "0");

  ui.stabilityText.textContent =
    `${Math.round(game.stability)}%`;

  ui.stabilityBar.style.width =
    `${game.stability}%`;

  ui.foundDisplay.textContent =
    game.discoveredCount;

  ui.rescuedDisplay.textContent =
    `${game.rescuedCount}/3`;

  ui.survivorStatus.textContent =
    `${game.rescuedCount} / 3`;

  ui.zoneName.textContent =
    game.level === 1
      ? "LEVEL 1"
      : "CRITICAL ZONE";

  ui.missionName.textContent =
    game.level === 1
      ? "THE FIRST RESPONSE"
      : "CRITICAL ZONE";

  if (game.level === 1) {
    ui.buildingStatus.textContent =
      game.remainingTime <= 15
        ? "UNSTABLE"
        : "LOW";

    ui.hazardStatus.textContent =
      "CONTROLLED";

    ui.routeStatus.textContent =
      game.rescuedCount === 3
        ? "EXIT"
        : "SEARCH";
  } else {
    ui.buildingStatus.textContent =
      "HIGH";

    ui.hazardStatus.textContent =
      "ACTIVE";

    ui.routeStatus.textContent =
      game.rescuedCount === 3
        ? "EVACUATE"
        : "MULTI-ROUTE";
  }

  if (game.level === 1) {
    if (game.rescuedCount < 3) {
      ui.objectiveText.textContent =
        "SEARCH BUILDING — RESCUE ALL 3 SURVIVORS";
    }
  } else {
    if (game.rescuedCount < 3) {
      ui.objectiveText.textContent =
        "SEARCH CRITICAL ZONE — RESCUE ALL 3 SURVIVORS";
    }
  }
}


/* =========================================================
   DRAWING HELPERS
   ========================================================= */

function worldToScreen(x, y, camera) {
  return {
    x: x - camera.x,
    y: y - camera.y
  };
}

function getCamera() {
  const targetX =
    player.x +
    player.width / 2 -
    W / 2;

  const targetY =
    player.y +
    player.height / 2 -
    H / 2;

  const maxX =
    Math.max(
      0,
      currentLevel.width - W
    );

  const maxY =
    Math.max(
      0,
      currentLevel.height - H
    );

  let x =
    clamp(targetX, 0, maxX);

  let y =
    clamp(targetY, 0, maxY);

  if (earthquake.active) {
    const shake =
      earthquake.shake;

    x +=
      (Math.random() - 0.5) *
      shake;

    y +=
      (Math.random() - 0.5) *
      shake;
  }

  return { x, y };
}


/* =========================================================
   WORLD DRAW
   ========================================================= */

function drawWorld(camera) {
  ctx.save();

  ctx.fillStyle =
    game.level === 1
      ? "#20282d"
      : "#1d2428";

  ctx.fillRect(
    0,
    0,
    currentLevel.width,
    currentLevel.height
  );

  drawFloor(camera);
  drawRoomLabels(camera);

  drawCracks(camera);
  drawObstacles(camera);
  drawHazards(camera);
  drawSurvivors(camera);
  drawExit(camera);
  drawPlayer(camera);
  drawParticles(camera);

  ctx.restore();
}

function drawFloor(camera) {
  const startX =
    Math.floor(camera.x / 40) * 40;

  const startY =
    Math.floor(camera.y / 40) * 40;

  for (
    let x = startX;
    x < camera.x + W + 40;
    x += 40
  ) {
    for (
      let y = startY;
      y < camera.y + H + 40;
      y += 40
    ) {
      const sx = x - camera.x;
      const sy = y - camera.y;

      ctx.strokeStyle =
        "rgba(145,155,160,0.07)";

      ctx.lineWidth = 1;

      ctx.strokeRect(
        sx,
        sy,
        40,
        40
      );
    }
  }

  if (game.level === 2) {
    for (let i = 0; i < 100; i++) {
      const x =
        ((i * 197) %
          currentLevel.width);

      const y =
        ((i * 113) %
          currentLevel.height);

      ctx.fillStyle =
        "rgba(120,125,120,0.06)";

      ctx.fillRect(
        x - camera.x,
        y - camera.y,
        2,
        2
      );
    }
  }
}

function drawRoomLabels(camera) {
  ctx.save();

  ctx.font =
    "700 11px Arial";

  ctx.letterSpacing = "2px";

  if (game.level === 1) {
    drawLabel(
      "ROOM A",
      90,
      90,
      camera
    );

    drawLabel(
      "ROOM B",
      550,
      80,
      camera
    );

    drawLabel(
      "ROOM C",
      830,
      90,
      camera
    );

    drawLabel(
      "STORAGE",
      840,
      600,
      camera
    );

    drawLabel(
      "MAIN HALL",
      525,
      250,
      camera
    );
  } else {
    drawLabel(
      "DAMAGED OFFICE",
      235,
      70,
      camera
    );

    drawLabel(
      "COLLAPSED ROOM",
      625,
      70,
      camera
    );

    drawLabel(
      "STAIR AREA",
      965,
      75,
      camera
    );

    drawLabel(
      "BROKEN OFFICE",
      965,
      405,
      camera
    );

    drawLabel(
      "STORAGE",
      1300,
      425,
      camera
    );

    drawLabel(
      "PARTIALLY BLOCKED CORRIDOR",
      250,
      445,
      camera
    );
  }

  ctx.restore();
}

function drawLabel(text, x, y, camera) {
  const p =
    worldToScreen(x, y, camera);

  ctx.fillStyle =
    "rgba(255,150,60,0.42)";

  ctx.font =
    "700 9px Arial";

  ctx.fillText(
    text,
    p.x,
    p.y
  );
}

function drawCracks(camera) {
  ctx.save();

  const count =
    game.level === 1
      ? 14
      : 30;

  for (let i = 0; i < count; i++) {
    const x =
      ((i * 137) %
        (currentLevel.width - 60)) +
      30;

    const y =
      ((i * 211) %
        (currentLevel.height - 60)) +
      30;

    const p =
      worldToScreen(
        x,
        y,
        camera
      );

    ctx.strokeStyle =
      game.level === 1
        ? "rgba(95,105,107,0.6)"
        : "rgba(110,112,108,0.72)";

    ctx.lineWidth =
      game.level === 1
        ? 1
        : 1.5;

    ctx.beginPath();

    ctx.moveTo(
      p.x,
      p.y
    );

    ctx.lineTo(
      p.x + 12,
      p.y + 8
    );

    ctx.lineTo(
      p.x + 6,
      p.y + 18
    );

    ctx.lineTo(
      p.x + 20,
      p.y + 30
    );

    ctx.stroke();

    if (game.level === 2) {
      ctx.beginPath();

      ctx.moveTo(
        p.x + 6,
        p.y + 18
      );

      ctx.lineTo(
        p.x - 7,
        p.y + 26
      );

      ctx.stroke();
    }
  }

  ctx.restore();
}


/* =========================================================
   OBSTACLES
   ========================================================= */

function drawObstacles(camera) {
  for (const obstacle of currentLevel.obstacles) {
    const p =
      worldToScreen(
        obstacle.x,
        obstacle.y,
        camera
      );

    let fill =
      "#3a4348";

    let stroke =
      "#687278";

    if (obstacle.type === "furniture") {
      fill = "#30383b";
      stroke = "#69747a";
    }

    if (obstacle.type === "debris") {
      fill = "#343b3d";
      stroke = "#6c6f6b";
    }

    if (obstacle.type === "stair") {
      fill = "#4a4d4c";
      stroke = "#777873";
    }

    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;

    ctx.fillRect(
      p.x,
      p.y,
      obstacle.w,
      obstacle.h
    );

    ctx.strokeRect(
      p.x,
      p.y,
      obstacle.w,
      obstacle.h
    );

    if (obstacle.type === "debris") {
      drawDebrisDetails(
        p.x,
        p.y,
        obstacle.w,
        obstacle.h
      );
    }

    if (obstacle.type === "furniture") {
      drawFurnitureDetails(
        p.x,
        p.y,
        obstacle.w,
        obstacle.h
      );
    }

    if (obstacle.type === "stair") {
      ctx.strokeStyle =
        "rgba(220,220,210,0.18)";

      ctx.beginPath();

      ctx.moveTo(
        p.x,
        p.y + obstacle.h
      );

      ctx.lineTo(
        p.x + obstacle.w,
        p.y
      );

      ctx.stroke();
    }
  }
}

function drawDebrisDetails(
  x,
  y,
  w,
  h
) {
  ctx.fillStyle =
    "rgba(180,175,155,0.16)";

  const pieces =
    Math.max(
      3,
      Math.floor(w / 20)
    );

  for (let i = 0; i < pieces; i++) {
    ctx.save();

    ctx.translate(
      x + 8 + i * 17,
      y + h / 2
    );

    ctx.rotate(
      (i * 0.4) % 1
    );

    ctx.fillRect(
      -5,
      -3,
      10,
      6
    );

    ctx.restore();
  }
}

function drawFurnitureDetails(
  x,
  y,
  w,
  h
) {
  ctx.strokeStyle =
    "rgba(150,160,165,0.35)";

  ctx.beginPath();

  ctx.moveTo(
    x + w * 0.2,
    y
  );

  ctx.lineTo(
    x + w * 0.2,
    y + h
  );

  ctx.moveTo(
    x + w * 0.8,
    y
  );

  ctx.lineTo(
    x + w * 0.8,
    y + h
  );

  ctx.stroke();
}


/* =========================================================
   HAZARD DRAW
   ========================================================= */

function drawHazards(camera) {
  for (const hazard of currentLevel.hazards) {
    const p =
      worldToScreen(
        hazard.x,
        hazard.y,
        camera
      );

    const near =
      distance(
        player.x,
        player.y,
        hazard.x +
          hazard.w / 2,
        hazard.y +
          hazard.h / 2
      ) <
      Math.max(
        hazard.w,
        hazard.h
      ) + 95;

    if (
      !hazard.active &&
      near
    ) {
      ctx.save();

      ctx.strokeStyle =
        "rgba(255,90,60,0.8)";

      ctx.setLineDash([
        8,
        6
      ]);

      ctx.lineWidth = 2;

      ctx.strokeRect(
        p.x - 5,
        p.y - 5,
        hazard.w + 10,
        hazard.h + 10
      );

      ctx.setLineDash([]);

      ctx.fillStyle =
        "rgba(255,70,45,0.08)";

      ctx.fillRect(
        p.x,
        p.y,
        hazard.w,
        hazard.h
      );

      ctx.restore();
    }

    if (hazard.active) {
      ctx.save();

      ctx.fillStyle =
        "rgba(255,55,35,0.22)";

      ctx.fillRect(
        p.x,
        p.y,
        hazard.w,
        hazard.h
      );

      ctx.strokeStyle =
        "#ff654a";

      ctx.lineWidth = 2;

      ctx.strokeRect(
        p.x,
        p.y,
        hazard.w,
        hazard.h
      );

      ctx.fillStyle =
        "#ff8065";

      ctx.font =
        "bold 8px Arial";

      ctx.fillText(
        "HAZARD",
        p.x + 6,
        p.y + 13
      );

      ctx.restore();
    }
  }
}


/* =========================================================
   SURVIVOR DRAW
   ========================================================= */

function drawSurvivors(camera) {
  for (const survivor of currentLevel.survivors) {
    if (survivor.rescued) {
      drawRescuedMarker(
        survivor,
        camera
      );
      continue;
    }

    const p =
      worldToScreen(
        survivor.x,
        survivor.y,
        camera
      );

    if (!survivor.detected) {
      continue;
    }

    const pulse =
      1 +
      Math.sin(
        game.elapsed * 5
      ) * 0.15;

    ctx.save();

    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y,
      30 * pulse,
      0,
      Math.PI * 2
    );

    ctx.strokeStyle =
      "rgba(98,215,255,0.65)";

    ctx.lineWidth = 2;

    ctx.stroke();

    ctx.fillStyle =
      "#62d9ff";

    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y,
      11,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle =
      "#10202a";

    ctx.font =
      "bold 8px Arial";

    ctx.textAlign =
      "center";

    ctx.fillText(
      survivor.id,
      p.x,
      p.y + 3
    );

    ctx.restore();

    drawSurvivorBody(
      p.x,
      p.y
    );
  }
}

function drawSurvivorBody(x, y) {
  ctx.save();

  ctx.fillStyle =
    "#151b20";

  ctx.beginPath();

  ctx.arc(
    x,
    y - 14,
    6,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.fillStyle =
    "#4f6f78";

  ctx.fillRect(
    x - 8,
    y - 8,
    16,
    18
  );

  ctx.fillStyle =
    "#303a3d";

  ctx.fillRect(
    x - 10,
    y + 10,
    7,
    9
  );

  ctx.fillRect(
    x + 3,
    y + 10,
    7,
    9
  );

  ctx.restore();
}

function drawRescuedMarker(
  survivor,
  camera
) {
  const p =
    worldToScreen(
      survivor.x,
      survivor.y,
      camera
    );

  ctx.save();

  ctx.strokeStyle =
    "rgba(98,229,155,0.7)";

  ctx.beginPath();

  ctx.arc(
    p.x,
    p.y,
    18,
    0,
    Math.PI * 2
  );

  ctx.stroke();

  ctx.fillStyle =
    "#62e59b";

  ctx.font =
    "bold 15px Arial";

  ctx.textAlign =
    "center";

  ctx.fillText(
    "✓",
    p.x,
    p.y + 5
  );

  ctx.restore();
}


/* =========================================================
   EXIT
   ========================================================= */

function drawExit(camera) {
  const exit =
    currentLevel.exit;

  const p =
    worldToScreen(
      exit.x,
      exit.y,
      camera
    );

  const active =
    game.rescuedCount === 3;

  ctx.save();

  ctx.fillStyle =
    active
      ? "rgba(98,229,155,0.15)"
      : "rgba(255,145,45,0.08)";

  ctx.strokeStyle =
    active
      ? "#62e59b"
      : "#d27a37";

  ctx.lineWidth = 2;

  ctx.fillRect(
    p.x,
    p.y,
    exit.width,
    exit.height
  );

  ctx.strokeRect(
    p.x,
    p.y,
    exit.width,
    exit.height
  );

  ctx.fillStyle =
    active
      ? "#62e59b"
      : "#ff9b45";

  ctx.font =
    "bold 10px Arial";

  ctx.textAlign =
    "center";

  ctx.fillText(
    "EXIT",
    p.x +
      exit.width / 2,
    p.y +
      exit.height / 2
  );

  ctx.restore();
}


/* =========================================================
   PLAYER DRAW
   ========================================================= */

function drawPlayer(camera) {
  const p =
    worldToScreen(
      player.x,
      player.y,
      camera
    );

  const bob =
    player.moving
      ? Math.sin(
          player.walkTime
        ) * 1.5
      : Math.sin(
          game.elapsed * 2
        ) * 0.6;

  ctx.save();

  /* SHADOW */
  ctx.fillStyle =
    "rgba(0,0,0,0.4)";

  ctx.beginPath();

  ctx.ellipse(
    p.x + 12,
    p.y + 30,
    14,
    5,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* LEGS */
  ctx.fillStyle =
    "#20282d";

  ctx.fillRect(
    p.x + 4,
    p.y + 19 + bob,
    6,
    9
  );

  ctx.fillRect(
    p.x + 14,
    p.y + 19 - bob,
    6,
    9
  );

  /* BOOTS */
  ctx.fillStyle =
    "#11171a";

  ctx.fillRect(
    p.x + 3,
    p.y + 26 + bob,
    8,
    4
  );

  ctx.fillRect(
    p.x + 13,
    p.y + 26 - bob,
    8,
    4
  );

  /* TORSO */
  ctx.fillStyle =
    "#273136";

  ctx.fillRect(
    p.x + 3,
    p.y + 9 + bob,
    18,
    14
  );

  /* VEST */
  ctx.fillStyle =
    "#e18128";

  ctx.fillRect(
    p.x + 4,
    p.y + 10 + bob,
    16,
    11
  );

  /* REFLECTIVE STRIP */
  ctx.fillStyle =
    "#f7d57e";

  ctx.fillRect(
    p.x + 4,
    p.y + 15 + bob,
    16,
    2
  );

  /* HEAD */
  ctx.fillStyle =
    "#b98262";

  ctx.beginPath();

  ctx.arc(
    p.x + 12,
    p.y + 6 + bob,
    7,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* HELMET */
  ctx.fillStyle =
    "#d77c28";

  ctx.beginPath();

  ctx.arc(
    p.x + 12,
    p.y + 4 + bob,
    8,
    Math.PI,
    Math.PI * 2
  );

  ctx.fill();

  /* VISOR */
  ctx.fillStyle =
    "rgba(35,55,60,0.9)";

  ctx.fillRect(
    p.x + 7,
    p.y + 3 + bob,
    10,
    3
  );

  /* RADIO */
  ctx.fillStyle =
    "#1d2428";

  ctx.fillRect(
    p.x + 19,
    p.y + 10 + bob,
    3,
    7
  );

  /* FLASHLIGHT */
  drawFlashlight(
    p.x + 12,
    p.y + 13 + bob,
    camera
  );

  ctx.restore();
}

function drawFlashlight(
  x,
  y,
  camera
) {
  let angle = 0;

  if (player.facing === "right") {
    angle = 0;
  } else if (
    player.facing === "left"
  ) {
    angle = Math.PI;
  } else if (
    player.facing === "up"
  ) {
    angle = -Math.PI / 2;
  } else {
    angle = Math.PI / 2;
  }

  ctx.save();

  ctx.translate(
    x,
    y
  );

  ctx.rotate(angle);

  const gradient =
    ctx.createRadialGradient(
      0,
      0,
      5,
      0,
      0,
      115
    );

  gradient.addColorStop(
    0,
    "rgba(255,225,145,0.12)"
  );

  gradient.addColorStop(
    1,
    "rgba(255,225,145,0)"
  );

  ctx.fillStyle =
    gradient;

  ctx.beginPath();

  ctx.moveTo(0, 0);

  ctx.lineTo(
    100,
    -38
  );

  ctx.lineTo(
    100,
    38
  );

  ctx.closePath();

  ctx.fill();

  ctx.restore();
}


/* =========================================================
   PARTICLE DRAW
   ========================================================= */

function drawParticles(camera) {
  for (const p of game.particles) {
    const screen =
      worldToScreen(
        p.x,
        p.y,
        camera
      );

    const alpha =
      Math.max(
        0,
        p.life / p.maxLife
      );

    ctx.fillStyle =
      `rgba(190,190,175,${alpha * 0.35})`;

    ctx.beginPath();

    ctx.arc(
      screen.x,
      screen.y,
      p.size,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  for (const popup of game.scorePopups) {
    const screen =
      worldToScreen(
        popup.x,
        popup.y,
        camera
      );

    ctx.save();

    ctx.globalAlpha =
      Math.min(
        1,
        popup.life
      );

    ctx.fillStyle =
      "#ffb45b";

    ctx.font =
      "bold 13px Arial";

    ctx.textAlign =
      "center";

    ctx.fillText(
      popup.text,
      screen.x,
      screen.y
    );

    ctx.font =
      "8px Arial";

    ctx.fillStyle =
      "#d4dbe0";

    ctx.fillText(
      popup.reason,
      screen.x,
      screen.y + 12
    );

    ctx.restore();
  }
}


/* =========================================================
   OVERALL DRAW
   ========================================================= */

function draw() {
  ctx.clearRect(
    0,
    0,
    W,
    H
  );

  const camera =
    getCamera();

  drawWorld(camera);

  /*
   * Vignette
   */
  const vignette =
    ctx.createRadialGradient(
      W / 2,
      H / 2,
      180,
      W / 2,
      H / 2,
      700
    );

  vignette.addColorStop(
    0,
    "rgba(0,0,0,0)"
  );

  vignette.addColorStop(
    1,
    "rgba(0,0,0,0.5)"
  );

  ctx.fillStyle =
    vignette;

  ctx.fillRect(
    0,
    0,
    W,
    H
  );

  /*
   * Emergency red flicker during earthquake.
   */
  if (earthquake.active) {
    const flicker =
      0.025 +
      Math.random() * 0.045;

    ctx.fillStyle =
      `rgba(255,60,40,${flicker})`;

    ctx.fillRect(
      0,
      0,
      W,
      H
    );
  }
}


/* =========================================================
   MAIN UPDATE
   ========================================================= */

function update(dt) {
  if (!game.paused) {
    game.elapsed += dt;
  }

  updateTimer();

  updatePlayer(dt);
  updateSurvivors();
  updateEarthquake(dt);
  updateHazards(dt);
  updateParticles(dt);
  updateScorePopups(dt);
  checkExit();

  updateHUD();
}


/* =========================================================
   LOOP
   ========================================================= */

function gameLoop(now) {
  let dt =
    (now - game.lastFrame) /
    1000;

  game.lastFrame =
    now;

  dt =
    Math.min(
      dt,
      0.033
    );

  update(dt);
  draw();

  requestAnimationFrame(
    gameLoop
  );
}


/* =========================================================
   BUTTON EVENTS
   ========================================================= */

ui.startButton.addEventListener(
  "click",
  () => {

    if (
      game.state === "lost"
    ) {
      if (game.level === 1) {
        resetLevel1();
      } else {
        resetLevel2();
      }

      startMission();
      return;
    }

    startMission();
  }
);

ui.beginLevel2Button.addEventListener(
  "click",
  () => {
    resetLevel2();
    startMission();
  }
);

ui.continueButton.addEventListener(
  "click",
  () => {
    resetLevel2();
    startMission();
  }
);

ui.replayButton.addEventListener(
  "click",
  () => {
    resetLevel1();
    startMission();
  }
);


/* =========================================================
   INITIALIZATION
   ========================================================= */

buildLevel1();
buildLevel2();

resetLevel1();

requestAnimationFrame(
  gameLoop
);
"use strict";

/* =========================================================
   QUAKE RESCUE — PHASE 16 + PHASE 17
   Dynamic Structural Shifts + Falling Debris
   No external libraries/assets.
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d", { alpha: false });

const ui = {
  titleScreen: document.getElementById("titleScreen"),
  transitionScreen: document.getElementById("transitionScreen"),
  missionCompleteScreen: document.getElementById("missionCompleteScreen"),
  lossScreen: document.getElementById("lossScreen"),

  startBtn: document.getElementById("startBtn"),
  beginLevel2Btn: document.getElementById("beginLevel2Btn"),
  replayLevel1Btn: document.getElementById("replayLevel1Btn"),
  nextLevelBtn: document.getElementById("nextLevelBtn"),
  replayResultBtn: document.getElementById("replayResultBtn"),
  restartBtn: document.getElementById("restartBtn"),
  lossRestartBtn: document.getElementById("lossRestartBtn"),

  levelDisplay: document.getElementById("levelDisplay"),
  missionStatus: document.getElementById("missionStatus"),
  timerDisplay: document.getElementById("timerDisplay"),
  objectiveText: document.getElementById("objectiveText"),

  stabilityText: document.getElementById("stabilityText"),
  stabilityBar: document.getElementById("stabilityBar"),
  playerStatus: document.getElementById("playerStatus"),

  foundCount: document.getElementById("foundCount"),
  rescuedCount: document.getElementById("rescuedCount"),
  remainingCount: document.getElementById("remainingCount"),
  survivorList: document.getElementById("survivorList"),

  scoreDisplay: document.getElementById("scoreDisplay"),
  scoreReason: document.getElementById("scoreReason"),

  commsText: document.getElementById("commsText"),
  warningText: document.getElementById("warningText"),

  resultTitle: document.getElementById("resultTitle"),
  resultSurvivors: document.getElementById("resultSurvivors"),
  resultScore: document.getElementById("resultScore"),
  resultTime: document.getElementById("resultTime"),
  resultEfficiency: document.getElementById("resultEfficiency"),
  resultGrade: document.getElementById("resultGrade"),

  lossTitle: document.getElementById("lossTitle"),
  lossMessage: document.getElementById("lossMessage"),
  lossSurvivors: document.getElementById("lossSurvivors"),
  lossScore: document.getElementById("lossScore"),

  pauseBadge: document.getElementById("pauseBadge"),
  footerState: document.getElementById("footerState")
};

/* =========================================================
   CANVAS / VIEW
========================================================= */

let viewW = 1200;
let viewH = 700;
let dpr = 1;

const camera = {
  x: 0,
  y: 0,
  shakeX: 0,
  shakeY: 0
};

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();

  viewW = Math.max(640, rect.width);
  viewH = Math.max(430, rect.height);

  dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);

/* =========================================================
   CONFIG
========================================================= */

const LEVEL_CONFIG = {
  1: {
    name: "THE FIRST RESPONSE",
    shortName: "LEVEL 1",
    timer: 72,
    worldW: 1450,
    worldH: 900,
    survivors: 3
  },

  2: {
    name: "CRITICAL ZONE",
    shortName: "LEVEL 2",
    timer: 72,
    worldW: 1900,
    worldH: 1200,
    survivors: 3
  }
};

/* =========================================================
   GAME STATE
========================================================= */

let game = {
  level: 1,
  missionState: "ready",
  paused: false,

  score: 0,
  level1Score: 0,
  archivedLevel1Result: null,

  missionStartTime: 0,
  remainingTime: LEVEL_CONFIG[1].timer,
  lastFrameTime: performance.now(),

  stability: 100,

  combo: 0,
  lastRescueTime: 0,

  foundCount: 0,
  rescuedCount: 0,

  warningLevel: "",

  transitionTimer: 0,

  commsTimer: 0,
  scorePopupTimer: 0,

  currentObjective: "Prepare for deployment."
};

let player = createPlayer();

let survivors = [];
let obstacles = [];
let structuralShifts = [];
let debrisHazards = [];
let particles = [];
let impacts = [];
let dust = [];

let world = {
  width: LEVEL_CONFIG[1].worldW,
  height: LEVEL_CONFIG[1].worldH
};

let earthquakeSystem = {
  active: false,
  intensity: 0.25,
  elapsed: 0,
  duration: 0.9,
  nextAt: 7,
  seed: 1
};

let shiftSequence = {
  active: false,
  index: 0,
  nextAt: 8,
  phase: "idle"
};

let lastTimestamp = performance.now();

/* =========================================================
   UTILITIES
========================================================= */

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function rectCenter(rect) {
  return {
    x: rect.x + rect.w / 2,
    y: rect.y + rect.h / 2
  };
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function formatTime(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function circleRectCollision(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);

  const dx = circle.x - closestX;
  const dy = circle.y - closestY;

  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

function playerRectAt(x, y) {
  return {
    x: x - player.width / 2,
    y: y - player.height / 2,
    w: player.width,
    h: player.height
  };
}

function showOverlay(el) {
  el.classList.remove("hidden");
}

function hideOverlay(el) {
  el.classList.add("hidden");
}

function setComms(text) {
  ui.commsText.textContent = text;
}

function setObjective(text) {
  game.currentObjective = text;
  ui.objectiveText.textContent = text;
}

function setWarning(text) {
  if (!text) {
    ui.warningText.classList.add("hidden");
    return;
  }

  ui.warningText.textContent = text;
  ui.warningText.classList.remove("hidden");
}

function clearWarning() {
  setWarning("");
}

function addScore(amount, reason) {
  game.score += amount;

  game.score = Math.max(0, Math.floor(game.score));

  ui.scoreDisplay.textContent = String(game.score).padStart(6, "0");
  ui.scoreReason.textContent =
    `${amount >= 0 ? "+" : ""}${amount}  ${reason}`;

  game.scorePopupTimer = 1.8;
}

function resetScoreDisplay() {
  ui.scoreDisplay.textContent =
    String(Math.max(0, Math.floor(game.score))).padStart(6, "0");
}

/* =========================================================
   PLAYER
========================================================= */

function createPlayer() {
  return {
    x: 145,
    y: 460,
    width: 24,
    height: 34,

    speed: 215,
    vx: 0,
    vy: 0,

    facing: "down",
    walkTime: 0,
    moving: false,

    interactionRadius: 44,

    flash: 0
  };
}

/* =========================================================
   INPUT
========================================================= */

const keys = Object.create(null);

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (
    [
      "w",
      "a",
      "s",
      "d",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "e",
      "p"
    ].includes(key)
  ) {
    event.preventDefault();
  }

  keys[key] = true;

  if (key === "p") {
    togglePause();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

function movementInput() {
  let x = 0;
  let y = 0;

  if (keys.w || keys.arrowup) y -= 1;
  if (keys.s || keys.arrowdown) y += 1;
  if (keys.a || keys.arrowleft) x -= 1;
  if (keys.d || keys.arrowright) x += 1;

  const length = Math.hypot(x, y);

  if (length > 0) {
    x /= length;
    y /= length;
  }

  return { x, y };
}

/* =========================================================
   LEVEL BUILDERS
========================================================= */

function createObstacle(
  id,
  x,
  y,
  w,
  h,
  type = "wall",
  options = {}
) {
  return {
    id,
    x,
    y,
    w,
    h,

    type,

    solid: options.solid !== false,

    label: options.label || "",

    color: options.color || "#28323b",

    damaged: Boolean(options.damaged),

    shiftable: Boolean(options.shiftable),

    originalX: x,
    originalY: y,

    targetX: x,
    targetY: y,

    shiftOffsetX: options.shiftOffsetX || 0,
    shiftOffsetY: options.shiftOffsetY || 0,

    collapseProgress: 0,
    collapsed: false,

    moveState: "static",

    safetyZone: options.safetyZone || null
  };
}

function buildLevel1() {
  world.width = LEVEL_CONFIG[1].worldW;
  world.height = LEVEL_CONFIG[1].worldH;

  obstacles = [];

  obstacles.push(
    createObstacle("L1-W1", 0, 0, world.width, 34, "wall"),
    createObstacle("L1-W2", 0, world.height - 34, world.width, 34, "wall"),
    createObstacle("L1-W3", 0, 0, 34, world.height, "wall"),
    createObstacle("L1-W4", world.width - 34, 0, 34, world.height, "wall"),

    createObstacle("L1-H1", 300, 260, 800, 24, "wall", {
      damaged: true,
      label: "MAIN HALL"
    }),

    createObstacle("L1-H2", 300, 560, 800, 24, "wall", {
      damaged: true
    }),

    createObstacle("L1-R1", 300, 260, 24, 300, "wall"),
    createObstacle("L1-R2", 620, 260, 24, 210, "wall"),
    createObstacle("L1-R3", 850, 260, 24, 300, "wall"),
    createObstacle("L1-R4", 1100, 260, 24, 300, "wall"),

    createObstacle("L1-ROOMA", 370, 330, 110, 70, "desk", {
      damaged: true
    }),

    createObstacle("L1-ROOMB", 700, 400, 120, 70, "desk", {
      damaged: true
    }),

    createObstacle("L1-STORAGE", 920, 330, 120, 95, "storage", {
      damaged: true
    }),

    createObstacle("L1-DEBRIS1", 490, 485, 85, 40, "debris", {
      damaged: true
    }),

    createObstacle("L1-DEBRIS2", 760, 490, 100, 42, "debris", {
      damaged: true
    }),

    createObstacle("L1-EXIT", 1230, 500, 80, 70, "exit", {
      solid: false
    })
  );

  survivors = [
    {
      id: "S-01",
      x: 440,
      y: 350,
      radius: 20,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "desk",
      pose: "sitting"
    },
    {
      id: "S-02",
      x: 745,
      y: 510,
      radius: 20,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "debris",
      pose: "lying"
    },
    {
      id: "S-03",
      x: 990,
      y: 405,
      radius: 20,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "storage",
      pose: "sitting"
    }
  ];

  structuralShifts = [];
  debrisHazards = [];
  particles = [];
  impacts = [];
  dust = [];

  player = createPlayer();

  earthquakeSystem.nextAt = 8;
  shiftSequence.nextAt = 999999;
}

/* =========================================================
   LEVEL 2 BUILD
========================================================= */

function buildLevel2() {
  world.width = LEVEL_CONFIG[2].worldW;
  world.height = LEVEL_CONFIG[2].worldH;

  obstacles = [];

  /* Outer shell */
  obstacles.push(
    createObstacle("L2-W-N", 0, 0, world.width, 40, "wall", {
      damaged: true
    }),

    createObstacle(
      "L2-W-S",
      0,
      world.height - 40,
      world.width,
      40,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-W-W",
      0,
      0,
      40,
      world.height,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-W-E",
      world.width - 40,
      0,
      40,
      world.height,
      "wall",
      {
        damaged: true
      }
    )
  );

  /* Damaged hallway */
  obstacles.push(
    createObstacle(
      "L2-HALL-TOP",
      330,
      270,
      1100,
      28,
      "wall",
      {
        damaged: true,
        label: "DAMAGED HALLWAY"
      }
    ),

    createObstacle(
      "L2-HALL-BOTTOM",
      330,
      670,
      1100,
      28,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-HALL-WEST",
      330,
      270,
      28,
      428,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-HALL-EAST",
      1402,
      270,
      28,
      428,
      "wall",
      {
        damaged: true,
        shiftable: true,
        shiftOffsetX: 72
      }
    )
  );

  /* Collapsed room */
  obstacles.push(
    createObstacle(
      "L2-COLLAPSED-1",
      470,
      335,
      180,
      120,
      "debris",
      {
        damaged: true,
        shiftable: true,
        shiftOffsetX: -45,
        shiftOffsetY: 24
      }
    ),

    createObstacle(
      "L2-COLLAPSED-2",
      655,
      365,
      105,
      95,
      "concrete",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-COLLAPSED-3",
      470,
      500,
      160,
      80,
      "furniture",
      {
        damaged: true
      }
    )
  );

  /* Stair area */
  for (let i = 0; i < 6; i++) {
    obstacles.push(
      createObstacle(
        `L2-STAIR-${i}`,
        790 + i * 42,
        355 + i * 22,
        34,
        130,
        "stair",
        {
          damaged: i % 2 === 0
        }
      )
    );
  }

  /* Broken office */
  obstacles.push(
    createObstacle(
      "L2-OFFICE-1",
      1110,
      330,
      170,
      25,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-OFFICE-2",
      1110,
      330,
      25,
      170,
      "wall",
      {
        damaged: true,
        shiftable: true,
        shiftOffsetX: 55
      }
    ),

    createObstacle(
      "L2-OFFICE-DESK",
      1160,
      390,
      95,
      58,
      "desk",
      {
        damaged: true
      }
    )
  );

  /* Storage room */
  obstacles.push(
    createObstacle(
      "L2-STORAGE-TOP",
      1480,
      300,
      250,
      24,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-STORAGE-LEFT",
      1480,
      300,
      24,
      200,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-STORAGE-RIGHT",
      1706,
      300,
      24,
      200,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-STORAGE-D",
      1530,
      350,
      100,
      60,
      "storage",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-STORAGE-D2",
      1620,
      420,
      60,
      48,
      "storage",
      {
        damaged: true
      }
    )
  );

  /* Partially blocked corridor */
  obstacles.push(
    createObstacle(
      "L2-BLOCKED-1",
      1380,
      560,
      145,
      55,
      "concrete",
      {
        damaged: true,
        shiftable: true,
        shiftOffsetX: 55
      }
    ),

    createObstacle(
      "L2-BLOCKED-2",
      1530,
      585,
      115,
      45,
      "furniture",
      {
        damaged: true
      }
    )
  );

  /* Emergency exit */
  obstacles.push(
    createObstacle(
      "L2-EXIT",
      1780,
      755,
      80,
      95,
      "exit",
      {
        solid: false
      }
    )
  );

  /* Side route barriers */
  obstacles.push(
    createObstacle(
      "L2-SIDE-1",
      350,
      780,
      430,
      24,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-SIDE-2",
      780,
      780,
      24,
      190,
      "wall",
      {
        damaged: true
      }
    ),

    createObstacle(
      "L2-SIDE-3",
      1020,
      790,
      450,
      24,
      "wall",
      {
        damaged: true,
        shiftable: true,
        shiftOffsetX: -80
      }
    )
  );

  /* Dynamic structural obstacles */
  structuralShifts = [
    {
      id: "SHIFT-A",
      obstacleId: "L2-HALL-EAST",
      warningAt: 9,
      startAt: 11,
      duration: 2.8,
      phase: "waiting",
      direction: "right",
      magnitude: 72,
      opensRoute: "east",
      triggered: false
    },

    {
      id: "SHIFT-B",
      obstacleId: "L2-COLLAPSED-1",
      warningAt: 20,
      startAt: 22,
      duration: 3.1,
      phase: "waiting",
      direction: "left",
      magnitude: 45,
      opensRoute: "collapsed-room",
      triggered: false
    },

    {
      id: "SHIFT-C",
      obstacleId: "L2-OFFICE-2",
      warningAt: 33,
      startAt: 35,
      duration: 2.5,
      phase: "waiting",
      direction: "right",
      magnitude: 55,
      opensRoute: "office",
      triggered: false
    },

    {
      id: "SHIFT-D",
      obstacleId: "L2-BLOCKED-1",
      warningAt: 47,
      startAt: 49,
      duration: 3,
      phase: "waiting",
      direction: "right",
      magnitude: 55,
      opensRoute: "blocked-corridor",
      triggered: false
    },

    {
      id: "SHIFT-E",
      obstacleId: "L2-SIDE-3",
      warningAt: 59,
      startAt: 61,
      duration: 3,
      phase: "waiting",
      direction: "left",
      magnitude: 80,
      opensRoute: "south-route",
      triggered: false
    }
  ];

  debrisHazards = createLevel2Debris();

  survivors = [
    {
      id: "S-21",
      x: 565,
      y: 530,
      radius: 21,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "collapsed room",
      pose: "lying"
    },

    {
      id: "S-22",
      x: 1190,
      y: 520,
      radius: 21,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "broken office",
      pose: "sitting"
    },

    {
      id: "S-23",
      x: 1580,
      y: 465,
      radius: 21,
      detected: false,
      rescued: false,
      hidden: true,
      cover: "storage",
      pose: "sitting"
    }
  ];

  particles = [];
  impacts = [];
  dust = [];

  player = createPlayer();
  player.x = 125;
  player.y = 175;

  earthquakeSystem.nextAt = 6;
  earthquakeSystem.active = false;
  earthquakeSystem.elapsed = 0;

  shiftSequence.nextAt = 7;
  shiftSequence.index = 0;
  shiftSequence.phase = "idle";
}

/* =========================================================
   DEBRIS DEFINITIONS
========================================================= */

function createLevel2Debris() {
  return [
    {
      id: "D-RUBBLE-1",
      type: "small rubble",
      x: 560,
      y: 220,
      w: 20,
      h: 14,
      radius: 15,
      damage: 4,
      warningDuration: 1.15,
      fallDuration: 0.55,
      recoveryDuration: 1.0,
      triggerAt: 13,
      state: "waiting",
      elapsed: 0,
      groundY: 470,
      rotation: 0,
      impactDone: false
    },

    {
      id: "D-CEILING-1",
      type: "ceiling piece",
      x: 930,
      y: 210,
      w: 54,
      h: 25,
      radius: 35,
      damage: 12,
      warningDuration: 1.35,
      fallDuration: 0.8,
      recoveryDuration: 1.5,
      triggerAt: 25,
      state: "waiting",
      elapsed: 0,
      groundY: 520,
      rotation: 0,
      impactDone: false
    },

    {
      id: "D-FURNITURE-1",
      type: "broken furniture",
      x: 1270,
      y: 260,
      w: 52,
      h: 42,
      radius: 32,
      damage: 8,
      warningDuration: 1.25,
      fallDuration: 0.7,
      recoveryDuration: 1.25,
      triggerAt: 39,
      state: "waiting",
      elapsed: 0,
      groundY: 540,
      rotation: 0,
      impactDone: false
    },

    {
      id: "D-CONCRETE-1",
      type: "large concrete fragment",
      x: 1450,
      y: 205,
      w: 78,
      h: 58,
      radius: 48,
      damage: 22,
      warningDuration: 1.7,
      fallDuration: 1.0,
      recoveryDuration: 2.0,
      triggerAt: 53,
      state: "waiting",
      elapsed: 0,
      groundY: 575,
      rotation: 0,
      impactDone: false
    },

    {
      id: "D-RUBBLE-2",
      type: "small rubble",
      x: 1040,
      y: 230,
      w: 18,
      h: 13,
      radius: 14,
      damage: 3,
      warningDuration: 1.0,
      fallDuration: 0.5,
      recoveryDuration: 0.9,
      triggerAt: 65,
      state: "waiting",
      elapsed: 0,
      groundY: 500,
      rotation: 0,
      impactDone: false
    }
  ];
}

/* =========================================================
   COLLISION SYSTEM
========================================================= */

function getSolidObstacles() {
  return obstacles.filter((obstacle) => obstacle.solid);
}

function collisionAt(x, y) {
  const rect = playerRectAt(x, y);

  for (const obstacle of getSolidObstacles()) {
    if (rectsOverlap(rect, obstacle)) {
      return obstacle;
    }
  }

  return null;
}

function resolveMovement(dx, dy) {
  let nextX = player.x + dx;
  let nextY = player.y + dy;

  nextX = clamp(
    nextX,
    player.width / 2 + 42,
    world.width - player.width / 2 - 42
  );

  nextY = clamp(
    nextY,
    player.height / 2 + 42,
    world.height - player.height / 2 - 42
  );

  const xCollision = collisionAt(nextX, player.y);

  if (!xCollision) {
    player.x = nextX;
  } else if (Math.abs(dx) > 0.5) {
    playerStatusBlocked();
  }

  const yCollision = collisionAt(player.x, nextY);

  if (!yCollision) {
    player.y = nextY;
  } else if (Math.abs(dy) > 0.5) {
    playerStatusBlocked();
  }

  return !xCollision && !yCollision;
}

function playerStatusBlocked() {
  if (game.commsTimer <= 0) {
    ui.playerStatus.textContent = "PATH BLOCKED";
    game.commsTimer = 0.35;
  }
}

/* =========================================================
   SAFE DYNAMIC COLLISION
========================================================= */

function isPositionSafe(x, y) {
  const rect = playerRectAt(x, y);

  for (const obstacle of getSolidObstacles()) {
    if (rectsOverlap(rect, obstacle)) {
      return false;
    }
  }

  return true;
}

function findNearestSafePosition(preferredX, preferredY) {
  if (isPositionSafe(preferredX, preferredY)) {
    return {
      x: preferredX,
      y: preferredY
    };
  }

  const candidates = [
    [preferredX + 70, preferredY],
    [preferredX - 70, preferredY],
    [preferredX, preferredY + 70],
    [preferredX, preferredY - 70],
    [preferredX + 110, preferredY],
    [preferredX - 110, preferredY],
    [preferredX, preferredY + 110],
    [preferredX, preferredY - 110],
    [preferredX + 150, preferredY],
    [preferredX - 150, preferredY]
  ];

  for (const candidate of candidates) {
    const x = clamp(candidate[0], 55, world.width - 55);
    const y = clamp(candidate[1], 55, world.height - 55);

    if (isPositionSafe(x, y)) {
      return { x, y };
    }
  }

  return {
    x: 145,
    y: 175
  };
}

/*
  Before a dynamic obstacle becomes solid in its new position,
  check whether the player's current position would become invalid.
*/
function protectPlayerFromDynamicObstacle(obstacle, oldRect) {
  const current = playerRectAt(player.x, player.y);

  if (!rectsOverlap(current, obstacle)) {
    return;
  }

  const safe = findNearestSafePosition(
    player.x + (player.x < obstacle.x ? -75 : 75),
    player.y + (player.y < obstacle.y ? -50 : 50)
  );

  player.x = safe.x;
  player.y = safe.y;

  addParticleBurst(player.x, player.y, 10, "#ffb15c");
  setComms("STRUCTURE MOVED — SAFE ROUTE MAINTAINED");
}

/* =========================================================
   PLAYER UPDATE
========================================================= */

function updatePlayer(dt) {
  if (game.missionState !== "active" || game.paused) {
    player.moving = false;
    return;
  }

  const input = movementInput();

  player.vx = input.x * player.speed;
  player.vy = input.y * player.speed;

  player.moving = Math.hypot(input.x, input.y) > 0;

  if (player.moving) {
    if (Math.abs(input.x) > Math.abs(input.y)) {
      player.facing = input.x > 0 ? "right" : "left";
    } else {
      player.facing = input.y > 0 ? "down" : "up";
    }

    player.walkTime += dt * 9;
  } else {
    player.walkTime += dt * 2;
  }

  resolveMovement(
    player.vx * dt,
    player.vy * dt
  );
}

/* =========================================================
   SURVIVORS
========================================================= */

let rescueState = {
  survivor: null,
  progress: 0,
  duration: 2
};

function detectSurvivors() {
  for (const survivor of survivors) {
    if (survivor.detected || survivor.rescued) {
      continue;
    }

    const d = dist(
      player.x,
      player.y,
      survivor.x,
      survivor.y
    );

    if (d <= 95) {
      survivor.detected = true;

      game.foundCount++;

      addScore(
        50,
        `${survivor.id} DISCOVERED`
      );

      setComms("SURVIVOR DETECTED");
      setObjective(`Reach ${survivor.id} and hold E to rescue.`);

      spawnFloatingText(
        survivor.x,
        survivor.y - 28,
        "SURVIVOR DETECTED",
        "#59d6ff"
      );
    }
  }
}

function nearestRescuableSurvivor() {
  let best = null;
  let bestDistance = Infinity;

  for (const survivor of survivors) {
    if (!survivor.detected || survivor.rescued) {
      continue;
    }

    const d = dist(
      player.x,
      player.y,
      survivor.x,
      survivor.y
    );

    if (d <= player.interactionRadius && d < bestDistance) {
      best = survivor;
      bestDistance = d;
    }
  }

  return best;
}

function updateRescue(dt) {
  if (game.missionState !== "active" || game.paused) {
    return;
  }

  const target = nearestRescuableSurvivor();

  if (target && keys.e) {
    if (rescueState.survivor !== target) {
      rescueState.survivor = target;
      rescueState.progress = 0;
    }

    rescueState.progress += dt;

    ui.playerStatus.textContent =
      `RESCUE IN PROGRESS — ${Math.floor(
        rescueState.progress / rescueState.duration * 100
      )}%`;

    if (rescueState.progress >= rescueState.duration) {
      completeRescue(target);
    }
  } else {
    rescueState.survivor = null;
    rescueState.progress = 0;

    if (target) {
      ui.playerStatus.textContent = "HOLD E TO RESCUE";
    } else if (game.commsTimer <= 0) {
      ui.playerStatus.textContent = player.moving
        ? "MOVING"
        : "SEARCHING";
    }
  }
}

function completeRescue(survivor) {
  if (survivor.rescued) {
    return;
  }

  survivor.rescued = true;

  game.rescuedCount++;

  const rescueBonus = 500;

  addScore(
    rescueBonus,
    `${survivor.id} RESCUED`
  );

  if (
    game.lastRescueTime > 0 &&
    performance.now() / 1000 - game.lastRescueTime < 8
  ) {
    game.combo++;
  } else {
    game.combo = 1;
  }

  if (game.combo > 1) {
    addScore(
      Math.min(250, game.combo * 50),
      `RESCUE COMBO x${game.combo}`
    );
  }

  game.lastRescueTime = performance.now() / 1000;

  rescueState.survivor = null;
  rescueState.progress = 0;

  spawnFloatingText(
    survivor.x,
    survivor.y - 35,
    "SURVIVOR RESCUED",
    "#54d98b"
  );

  addParticleBurst(
    survivor.x,
    survivor.y,
    20,
    "#54d98b"
  );

  setComms("SURVIVOR RESCUED");

  if (game.rescuedCount < survivors.length) {
    setObjective(
      `${survivors.length - game.rescuedCount} survivor(s) remaining.`
    );
  } else {
    setObjective("All survivors rescued. Reach the emergency exit.");
  }
}

/* =========================================================
   EXIT
========================================================= */

function checkExit() {
  const exit = obstacles.find((o) => o.type === "exit");

  if (!exit || game.missionState !== "active") {
    return;
  }

  const d = dist(
    player.x,
    player.y,
    exit.x + exit.w / 2,
    exit.y + exit.h / 2
  );

  if (d < 65 && game.rescuedCount === survivors.length) {
    addScore(1000, "SAFE EVACUATION");

    finishMission(true);
  }
}

/* =========================================================
   TIMER
========================================================= */

function updateTimer() {
  if (
    game.missionState !== "active" ||
    game.paused
  ) {
    return;
  }

  const elapsed =
    (performance.now() - game.missionStartTime) / 1000;

  game.remainingTime = Math.max(
    0,
    LEVEL_CONFIG[game.level].timer - elapsed
  );

  ui.timerDisplay.textContent =
    formatTime(game.remainingTime);

  if (game.remainingTime <= 30 && game.warningLevel !== "30") {
    game.warningLevel = "30";
    setComms("MISSION TIMER: 30 SECONDS REMAINING");
  }

  if (game.remainingTime <= 15 && game.warningLevel !== "15") {
    game.warningLevel = "15";
    setComms("CRITICAL TIME WINDOW");
  }

  if (game.remainingTime <= 5 && game.warningLevel !== "5") {
    game.warningLevel = "5";
    setComms("CRITICAL — EVACUATE NOW");
  }

  if (game.remainingTime <= 30) {
    ui.timerDisplay.classList.add("warning");
  }

  if (game.remainingTime <= 15) {
    ui.timerDisplay.classList.add("critical");
  }

  if (game.remainingTime <= 0) {
    finishMission(false, "TIME EXPIRED");
  }
}

/* =========================================================
   STABILITY
========================================================= */

function damageStability(amount, reason) {
  if (game.missionState !== "active") {
    return;
  }

  game.stability = clamp(
    game.stability - amount,
    0,
    100
  );

  player.flash = 0.18;

  ui.playerStatus.textContent =
    `IMPACT — ${reason}`;

  setComms("STRUCTURAL IMPACT DETECTED");

  if (game.stability <= 0) {
    finishMission(false, "OFFICER STABILITY CRITICAL");
  }
}

function recoverStability(dt) {
  if (game.missionState !== "active") {
    return;
  }

  if (!earthquakeSystem.active && game.stability < 100) {
    game.stability = Math.min(
      100,
      game.stability + dt * 1.7
    );
  }
}

/* =========================================================
   EARTHQUAKE SYSTEM
========================================================= */

function startEarthquake(intensity = 0.3) {
  earthquakeSystem.active = true;
  earthquakeSystem.intensity = intensity;
  earthquakeSystem.elapsed = 0;

  setComms("AFTERSHOCK DETECTED");

  spawnDustBurst(
    player.x,
    player.y,
    Math.floor(8 + intensity * 18)
  );

  if (game.level === 2) {
    setObjective("Stay mobile. Structural conditions are changing.");
  }
}

function updateEarthquake(dt) {
  const es = earthquakeSystem;

  if (!es.active) {
    if (
      game.missionState === "active" &&
      game.level === 2 &&
      game.remainingTime <= es.nextAt
    ) {
      startEarthquake(
        0.28 +
        Math.min(0.18, (72 - game.remainingTime) / 72 * 0.18)
      );

      es.nextAt -= 7 + Math.random() * 3;
    }

    return;
  }

  es.elapsed += dt;

  if (es.elapsed >= es.duration) {
    es.active = false;

    es.nextAt =
      game.remainingTime -
      (7 + Math.random() * 3);

    if (es.nextAt < 2) {
      es.nextAt = 2;
    }

    setComms(
      game.level === 2
        ? "AFTERSHOCK CLEAR — STRUCTURAL CONDITIONS MONITORED"
        : "AFTERSHOCK CLEAR"
    );
  }
}

/* =========================================================
   STRUCTURAL SHIFT SYSTEM
========================================================= */

function getShiftObstacle(shift) {
  return obstacles.find(
    (obstacle) => obstacle.id === shift.obstacleId
  );
}

function updateStructuralShifts(dt) {
  if (
    game.level !== 2 ||
    game.missionState !== "active" ||
    game.paused
  ) {
    return;
  }

  const elapsedSinceStart =
    LEVEL_CONFIG[2].timer - game.remainingTime;

  for (const shift of structuralShifts) {
    const obstacle = getShiftObstacle(shift);

    if (!obstacle) {
      continue;
    }

    if (
      shift.phase === "waiting" &&
      elapsedSinceStart >= shift.warningAt
    ) {
      shift.phase = "warning";

      setWarning("STRUCTURAL SHIFT DETECTED");

      setComms("STRUCTURAL MOVEMENT DETECTED");

      setObjective(
        "Warning: structural movement ahead. Find a safe route."
      );

      spawnFloatingText(
        obstacle.x + obstacle.w / 2,
        obstacle.y - 22,
        "STRUCTURAL SHIFT DETECTED",
        "#ffb15c"
      );
    }

    if (
      shift.phase === "warning" &&
      elapsedSinceStart >= shift.startAt
    ) {
      shift.phase = "moving";

      shift.elapsed = 0;

      obstacle.moveState = "moving";

      setWarning("STRUCTURAL SHIFT IN PROGRESS");

      setComms("STRUCTURAL SHIFT IN PROGRESS");

      addParticleBurst(
        obstacle.x + obstacle.w / 2,
        obstacle.y + obstacle.h / 2,
        18,
        "#c3a277"
      );
    }

    if (shift.phase === "moving") {
      shift.elapsed += dt;

      const progress = clamp(
        shift.elapsed / shift.duration,
        0,
        1
      );

      const eased =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const oldRect = {
        x: obstacle.x,
        y: obstacle.y,
        w: obstacle.w,
        h: obstacle.h
      };

      if (shift.direction === "right") {
        obstacle.x =
          obstacle.originalX +
          shift.magnitude * eased;
      } else if (shift.direction === "left") {
        obstacle.x =
          obstacle.originalX -
          shift.magnitude * eased;
      } else if (shift.direction === "up") {
        obstacle.y =
          obstacle.originalY -
          shift.magnitude * eased;
      } else if (shift.direction === "down") {
        obstacle.y =
          obstacle.originalY +
          shift.magnitude * eased;
      }

      obstacle.targetX = obstacle.x;
      obstacle.targetY = obstacle.y;

      protectPlayerFromDynamicObstacle(
        obstacle,
        oldRect
      );

      spawnDustNearMovingObstacle(
        obstacle,
        dt
      );

      if (progress >= 1) {
        shift.phase = "complete";
        obstacle.moveState = "shifted";

        setWarning("");

        setComms(
          "STRUCTURE STABILIZED — ALTERNATE ROUTE OPEN"
        );

        setObjective(
          "Structural shift complete. Continue through the opened route."
        );
      }
    }
  }

  const anyWarning = structuralShifts.some(
    (shift) =>
      shift.phase === "warning" ||
      shift.phase === "moving"
  );

  if (!anyWarning && game.commsTimer <= 0) {
    if (game.level === 2) {
      ui.playerStatus.textContent = player.moving
        ? "MOVING"
        : "SEARCHING";
    }
  }
}

/* =========================================================
   FALLING DEBRIS SYSTEM
========================================================= */

function updateDebris(dt) {
  if (
    game.level !== 2 ||
    game.missionState !== "active" ||
    game.paused
  ) {
    return;
  }

  const elapsedSinceStart =
    LEVEL_CONFIG[2].timer - game.remainingTime;

  for (const debris of debrisHazards) {
    if (debris.state === "waiting") {
      if (elapsedSinceStart >= debris.triggerAt) {
        debris.state = "warning";
        debris.elapsed = 0;

        spawnFloatingText(
          debris.x,
          debris.y - 18,
          "FALLING DEBRIS",
          "#ffb15c"
        );

        setWarning("FALLING DEBRIS — MOVE CLEAR");

        setComms(
          `${debris.type.toUpperCase()} FALLING`
        );

        createWarningMarker(debris);
      }
    }

    if (debris.state === "warning") {
      debris.elapsed += dt;

      if (
        debris.elapsed >= debris.warningDuration
      ) {
        debris.state = "falling";
        debris.elapsed = 0;
      }
    }

    if (debris.state === "falling") {
      debris.elapsed += dt;

      const progress = clamp(
        debris.elapsed / debris.fallDuration,
        0,
        1
      );

      const startY = debris.y;

      debris.currentY = lerp(
        startY,
        debris.groundY,
        progress
      );

      debris.rotation += dt * 3;

      if (progress >= 1) {
        debris.currentY = debris.groundY;

        debris.state = "impact";
        debris.elapsed = 0;

        handleDebrisImpact(debris);
      }
    }

    if (debris.state === "impact") {
      debris.elapsed += dt;

      if (
        debris.elapsed >= 0.18 &&
        !debris.impactDone
      ) {
        debris.impactDone = true;

        addParticleBurst(
          debris.x + debris.w / 2,
          debris.groundY + debris.h / 2,
          debris.type === "large concrete fragment"
            ? 32
            : 14,
          "#c9b08d"
        );

        spawnDustBurst(
          debris.x + debris.w / 2,
          debris.groundY + debris.h / 2,
          debris.type === "large concrete fragment"
            ? 30
            : 14
        );
      }

      if (
        debris.elapsed >= 0.35
      ) {
        debris.state = "recovery";
        debris.elapsed = 0;
      }
    }

    if (debris.state === "recovery") {
      debris.elapsed += dt;

      if (
        debris.elapsed >= debris.recoveryDuration
      ) {
        debris.state = "done";
        debris.elapsed = 0;
      }
    }
  }

  const warningActive = debrisHazards.some(
    (d) =>
      d.state === "warning"
  );

  if (!warningActive) {
    if (
      structuralShifts.every(
        (shift) =>
          shift.phase !== "warning" &&
          shift.phase !== "moving"
      )
    ) {
      clearWarning();
    }
  }
}

function handleDebrisImpact(debris) {
  const impactX =
    debris.x + debris.w / 2;

  const impactY =
    debris.groundY + debris.h / 2;

  impacts.push({
    x: impactX,
    y: impactY,
    radius: 8,
    maxRadius:
      debris.radius * 1.5,
    life: 0.5
  });

  const playerDistance =
    dist(
      player.x,
      player.y,
      impactX,
      impactY
    );

  if (
    playerDistance <= debris.radius
  ) {
    const falloff =
      1 -
      playerDistance / debris.radius;

    const damage =
      Math.max(
        1,
        debris.damage * falloff
      );

    damageStability(
      damage,
      debris.type.toUpperCase()
    );
  }

  setComms(
    `${debris.type.toUpperCase()} IMPACT — DUST CLOUD`
  );
}

function createWarningMarker(debris) {
  addParticleBurst(
    debris.x + debris.w / 2,
    debris.groundY,
    5,
    "#ffb15c"
  );
}

/* =========================================================
   PARTICLES / IMPACTS
========================================================= */

function addParticleBurst(
  x,
  y,
  count,
  color
) {
  const safeCount = Math.min(
    count,
    45
  );

  for (let i = 0; i < safeCount; i++) {
    const angle =
      Math.random() *
      Math.PI *
      2;

    const speed =
      randomRange(25, 100);

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy:
        Math.sin(angle) * speed -
        randomRange(5, 35),
      life: randomRange(0.35, 0.8),
      maxLife: randomRange(0.35, 0.8),
      size: randomRange(1, 3),
      color
    });
  }

  if (particles.length > 500) {
    particles.splice(
      0,
      particles.length - 500
    );
  }
}

function spawnDustBurst(x, y, count) {
  const safeCount = Math.min(
    count,
    40
  );

  for (let i = 0; i < safeCount; i++) {
    dust.push({
      x,
      y,
      vx: randomRange(-35, 35),
      vy: randomRange(-35, -5),
      life: randomRange(0.7, 1.5),
      maxLife: randomRange(0.7, 1.5),
      size: randomRange(4, 11)
    });
  }

  if (dust.length > 300) {
    dust.splice(
      0,
      dust.length - 300
    );
  }
}

function spawnDustNearMovingObstacle(
  obstacle,
  dt
) {
  if (Math.random() < dt * 5) {
    spawnDustBurst(
      obstacle.x + obstacle.w / 2,
      obstacle.y + obstacle.h / 2,
      2
    );
  }
}

function spawnFloatingText(
  x,
  y,
  text,
  color
) {
  particles.push({
    floating: true,
    text,
    x,
    y,
    life: 1.25,
    maxLife: 1.25,
    color
  });
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.life -= dt;

    if (p.floating) {
      p.y -= 20 * dt;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 80 * dt;
    }

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i];

    d.life -= dt;

    d.x += d.vx * dt;
    d.y += d.vy * dt;

    d.vx *= 0.97;
    d.vy *= 0.97;

    d.size += dt * 7;

    if (d.life <= 0) {
      dust.splice(i, 1);
    }
  }

  for (let i = impacts.length - 1; i >= 0; i--) {
    const impact = impacts[i];

    impact.life -= dt;
    impact.radius +=
      (impact.maxRadius - impact.radius) *
      dt * 8;

    if (impact.life <= 0) {
      impacts.splice(i, 1);
    }
  }
}

/* =========================================================
   SCORE POPUP
========================================================= */

function updateScorePopup(dt) {
  if (game.scorePopupTimer > 0) {
    game.scorePopupTimer -= dt;

    if (game.scorePopupTimer <= 0) {
      ui.scoreReason.textContent = "";
    }
  }
}

/* =========================================================
   COMMS TIMER
========================================================= */

function updateCommsTimer(dt) {
  if (game.commsTimer > 0) {
    game.commsTimer -= dt;

    if (game.commsTimer <= 0) {
      game.commsTimer = 0;
    }
  }
}

/* =========================================================
   CAMERA
========================================================= */

function updateCamera(dt) {
  const targetX =
    player.x -
    viewW / 2;

  const targetY =
    player.y -
    viewH / 2;

  const maxX =
    Math.max(
      0,
      world.width - viewW
    );

  const maxY =
    Math.max(
      0,
      world.height - viewH
    );

  const desiredX =
    clamp(
      targetX,
      0,
      maxX
    );

  const desiredY =
    clamp(
      targetY,
      0,
      maxY
    );

  camera.x = lerp(
    camera.x,
    desiredX,
    1 - Math.pow(0.001, dt)
  );

  camera.y = lerp(
    camera.y,
    desiredY,
    1 - Math.pow(0.001, dt)
  );

  camera.shakeX = 0;
  camera.shakeY = 0;

  if (earthquakeSystem.active) {
    const power =
      earthquakeSystem.intensity *
      9;

    camera.shakeX =
      (Math.random() - 0.5) *
      power;

    camera.shakeY =
      (Math.random() - 0.5) *
      power;
  }
}

/* =========================================================
   DRAWING — WORLD
========================================================= */

function worldToScreen(x, y) {
  return {
    x:
      x -
      camera.x +
      camera.shakeX,

    y:
      y -
      camera.y +
      camera.shakeY
  };
}

function drawWorld() {
  ctx.save();

  ctx.fillStyle = "#0c1219";
  ctx.fillRect(
    0,
    0,
    viewW,
    viewH
  );

  drawFloor();
  drawGrid();
  drawRoomLabels();

  for (const obstacle of obstacles) {
    drawObstacle(obstacle);
  }

  drawDangerZones();
  drawDebrisHazards();
  drawSurvivors();
  drawExit();
  drawParticles();
  drawDust();
  drawImpacts();
  drawPlayer();
  drawLighting();

  ctx.restore();
}

function drawFloor() {
  const startX =
    Math.floor(camera.x / 80) * 80 - 80;

  const startY =
    Math.floor(camera.y / 80) * 80 - 80;

  for (
    let x = startX;
    x < camera.x + viewW + 80;
    x += 80
  ) {
    for (
      let y = startY;
      y < camera.y + viewH + 80;
      y += 80
    ) {
      const p =
        worldToScreen(x, y);

      ctx.fillStyle =
        ((x / 80 + y / 80) % 2 === 0)
          ? "#0e151d"
          : "#0c131a";

      ctx.fillRect(
        p.x,
        p.y,
        80,
        80
      );
    }
  }
}

function drawGrid() {
  ctx.save();

  ctx.strokeStyle =
    "rgba(120,145,160,0.055)";

  ctx.lineWidth = 1;

  const grid = 40;

  const startX =
    Math.floor(camera.x / grid) * grid;

  const startY =
    Math.floor(camera.y / grid) * grid;

  for (
    let x = startX;
    x < camera.x + viewW + grid;
    x += grid
  ) {
    const p =
      worldToScreen(x, 0);

    ctx.beginPath();
    ctx.moveTo(p.x, 0);
    ctx.lineTo(p.x, viewH);
    ctx.stroke();
  }

  for (
    let y = startY;
    y < camera.y + viewH + grid;
    y += grid
  ) {
    const p =
      worldToScreen(0, y);

    ctx.beginPath();
    ctx.moveTo(0, p.y);
    ctx.lineTo(viewW, p.y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRoomLabels() {
  if (game.level !== 2) {
    return;
  }

  const labels = [
    [410, 315, "DAMAGED HALLWAY"],
    [455, 330, "COLLAPSED ROOM"],
    [780, 330, "STAIR AREA"],
    [1090, 315, "BROKEN OFFICE"],
    [1490, 270, "STORAGE"],
    [1370, 545, "PARTIALLY BLOCKED CORRIDOR"],
    [1765, 735, "EMERGENCY EXIT"]
  ];

  ctx.save();

  for (const [x, y, label] of labels) {
    const p =
      worldToScreen(x, y);

    ctx.fillStyle =
      "rgba(255, 255, 255, 0.24)";

    ctx.font =
      "800 9px Arial";

    ctx.letterSpacing = "1px";

    ctx.fillText(
      label,
      p.x,
      p.y
    );
  }

  ctx.restore();
}

function drawObstacle(obstacle) {
  const p =
    worldToScreen(
      obstacle.x,
      obstacle.y
    );

  let fill = obstacle.color;

  if (obstacle.type === "wall") {
    fill = obstacle.damaged
      ? "#242d35"
      : "#303943";
  }

  if (obstacle.type === "debris") {
    fill = "#4a3d32";
  }

  if (obstacle.type === "concrete") {
    fill = "#55524d";
  }

  if (obstacle.type === "furniture") {
    fill = "#42372e";
  }

  if (obstacle.type === "desk") {
    fill = "#3a332e";
  }

  if (obstacle.type === "storage") {
    fill = "#39413f";
  }

  if (obstacle.type === "stair") {
    fill = "#333c43";
  }

  if (obstacle.type === "exit") {
    return;
  }

  ctx.save();

  if (
    obstacle.moveState === "moving"
  ) {
    ctx.shadowColor =
      "rgba(255, 170, 80, 0.55)";

    ctx.shadowBlur = 18;
  }

  ctx.fillStyle = fill;
  ctx.fillRect(
    p.x,
    p.y,
    obstacle.w,
    obstacle.h
  );

  ctx.strokeStyle =
    obstacle.moveState === "moving"
      ? "rgba(255, 171, 80, 0.9)"
      : "rgba(150, 165, 175, 0.17)";

  ctx.lineWidth = 1.5;

  ctx.strokeRect(
    p.x + 0.5,
    p.y + 0.5,
    obstacle.w - 1,
    obstacle.h - 1
  );

  if (obstacle.damaged) {
    drawCracks(
      p.x,
      p.y,
      obstacle.w,
      obstacle.h
    );
  }

  if (
    obstacle.type === "debris" ||
    obstacle.type === "concrete" ||
    obstacle.type === "furniture"
  ) {
    drawDebrisDetails(
      p.x,
      p.y,
      obstacle.w,
      obstacle.h
    );
  }

  if (
    obstacle.type === "stair"
  ) {
    drawStairs(
      p.x,
      p.y,
      obstacle.w,
      obstacle.h
    );
  }

  ctx.restore();
}

function drawCracks(
  x,
  y,
  w,
  h
) {
  ctx.save();

  ctx.strokeStyle =
    "rgba(180, 188, 190, 0.28)";

  ctx.lineWidth = 1;

  const maxX =
    x + w;

  const maxY =
    y + h;

  ctx.beginPath();

  ctx.moveTo(
    x + w * 0.2,
    y
  );

  ctx.lineTo(
    x + w * 0.35,
    y + h * 0.4
  );

  ctx.lineTo(
    x + w * 0.28,
    y + h * 0.8
  );

  ctx.stroke();

  if (w > 60) {
    ctx.beginPath();

    ctx.moveTo(
      x + w * 0.7,
      y
    );

    ctx.lineTo(
      x + w * 0.58,
      y + h * 0.5
    );

    ctx.lineTo(
      maxX - w * 0.15,
      maxY
    );

    ctx.stroke();
  }

  ctx.restore();
}

function drawDebrisDetails(
  x,
  y,
  w,
  h
) {
  ctx.save();

  ctx.strokeStyle =
    "rgba(210, 184, 145, 0.22)";

  ctx.lineWidth = 1;

  for (
    let i = 0;
    i < 3;
    i++
  ) {
    const px =
      x + 5 + i * Math.max(7, w / 4);

    const py =
      y + 6 + (i % 2) * Math.max(5, h / 3);

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(
      px + 9,
      py + 4
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawStairs(
  x,
  y,
  w,
  h
) {
  ctx.save();

  ctx.strokeStyle =
    "rgba(190, 200, 205, 0.25)";

  for (
    let yy = y + 8;
    yy < y + h;
    yy += 16
  ) {
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(
      x + w,
      yy
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawDangerZones() {
  if (game.level !== 2) {
    return;
  }

  const zones = [
    {
      x: 450,
      y: 320,
      w: 330,
      h: 290
    },
    {
      x: 1080,
      y: 310,
      w: 230,
      h: 210
    }
  ];

  ctx.save();

  for (const zone of zones) {
    const p =
      worldToScreen(
        zone.x,
        zone.y
      );

    ctx.fillStyle =
      "rgba(255, 110, 50, 0.025)";

    ctx.fillRect(
      p.x,
      p.y,
      zone.w,
      zone.h
    );

    ctx.strokeStyle =
      "rgba(255, 130, 50, 0.08)";

    ctx.setLineDash([
      7,
      7
    ]);

    ctx.strokeRect(
      p.x,
      p.y,
      zone.w,
      zone.h
    );
  }

  ctx.restore();
}

/* =========================================================
   DRAW DEBRIS
========================================================= */

function drawDebrisHazards() {
  for (const debris of debrisHazards) {
    if (
      debris.state === "done"
    ) {
      continue;
    }

    const x =
      debris.x;

    const y =
      debris.state === "falling"
        ? debris.currentY
        : debris.state === "impact" ||
          debris.state === "recovery"
          ? debris.groundY
          : debris.y;

    const p =
      worldToScreen(
        x,
        y
      );

    const centerX =
      p.x + debris.w / 2;

    const centerY =
      p.y + debris.h / 2;

    ctx.save();

    if (
      debris.state === "warning"
    ) {
      const pulse =
        0.55 +
        Math.sin(
          performance.now() / 90
        ) *
        0.25;

      ctx.strokeStyle =
        `rgba(255, 77, 77, ${pulse})`;

      ctx.lineWidth = 2;

      ctx.beginPath();

      ctx.arc(
        centerX,
        worldToScreen(
          debris.x,
          debris.groundY
        ).y +
          debris.h / 2,
        debris.radius,
        0,
        Math.PI * 2
      );

      ctx.stroke();

      ctx.beginPath();

      ctx.moveTo(
        centerX,
        p.y - 18
      );

      ctx.lineTo(
        centerX - 7,
        p.y - 5
      );

      ctx.lineTo(
        centerX + 7,
        p.y - 5
      );

      ctx.closePath();

      ctx.fillStyle =
        "rgba(255, 77, 77, 0.8)";

      ctx.fill();

      ctx.fillStyle =
        "#101318";

      ctx.font =
        "900 8px Arial";

      ctx.textAlign = "center";

      ctx.fillText(
        "!",
        centerX,
        p.y - 8
      );
    }

    if (
      debris.state === "falling"
    ) {
      ctx.translate(
        centerX,
        centerY
      );

      ctx.rotate(
        debris.rotation
      );

      ctx.fillStyle =
        getDebrisColor(
          debris.type
        );

      ctx.fillRect(
        -debris.w / 2,
        -debris.h / 2,
        debris.w,
        debris.h
      );

      ctx.strokeStyle =
        "rgba(220, 220, 210, 0.25)";

      ctx.strokeRect(
        -debris.w / 2,
        -debris.h / 2,
        debris.w,
        debris.h
      );
    }

    if (
      debris.state === "impact" ||
      debris.state === "recovery"
    ) {
      ctx.fillStyle =
        getDebrisColor(
          debris.type
        );

      ctx.fillRect(
        p.x,
        p.y,
        debris.w,
        debris.h
      );

      if (
        debris.state === "impact"
      ) {
        ctx.strokeStyle =
          "rgba(255, 188, 100, 0.8)";

        ctx.lineWidth = 2;

        ctx.strokeRect(
          p.x - 2,
          p.y - 2,
          debris.w + 4,
          debris.h + 4
        );
      }
    }

    ctx.restore();
  }
}

function getDebrisColor(type) {
  switch (type) {
    case "small rubble":
      return "#6b6257";

    case "ceiling piece":
      return "#77736a";

    case "broken furniture":
      return "#5a4434";

    case "large concrete fragment":
      return "#66645f";

    default:
      return "#5d5b56";
  }
}

/* =========================================================
   DRAW SURVIVORS
========================================================= */

function drawSurvivors() {
  for (const survivor of survivors) {
    if (survivor.rescued) {
      continue;
    }

    const p =
      worldToScreen(
        survivor.x,
        survivor.y
      );

    const pulse =
      0.55 +
      Math.sin(
        performance.now() / 250
      ) *
      0.25;

    if (!survivor.detected) {
      ctx.save();

      ctx.strokeStyle =
        "rgba(89, 214, 255, 0.08)";

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        14,
        0,
        Math.PI * 2
      );

      ctx.stroke();

      ctx.restore();

      continue;
    }

    ctx.save();

    ctx.strokeStyle =
      `rgba(89, 214, 255, ${pulse})`;

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y,
      25,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.fillStyle =
      "#59d6ff";

    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y - 7,
      6,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.fillRect(
      p.x - 5,
      p.y,
      10,
      13
    );

    ctx.fillStyle =
      "#e8eef2";

    ctx.font =
      "800 8px Arial";

    ctx.textAlign =
      "center";

    ctx.fillText(
      survivor.id,
      p.x,
      p.y - 32
    );

    if (
      nearestRescuableSurvivor() === survivor
    ) {
      ctx.fillStyle =
        "#ffb15c";

      ctx.font =
        "900 9px Arial";

      ctx.fillText(
        "HOLD E",
        p.x,
        p.y + 30
      );

      if (
        rescueState.survivor === survivor
      ) {
        const progress =
          clamp(
            rescueState.progress /
            rescueState.duration,
            0,
            1
          );

        ctx.strokeStyle =
          "rgba(255,255,255,0.18)";

        ctx.lineWidth = 4;

        ctx.beginPath();

        ctx.arc(
          p.x,
          p.y,
          32,
          0,
          Math.PI * 2
        );

        ctx.stroke();

        ctx.strokeStyle =
          "#54d98b";

        ctx.beginPath();

        ctx.arc(
          p.x,
          p.y,
          32,
          -Math.PI / 2,
          -Math.PI / 2 +
            Math.PI * 2 * progress
        );

        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

/* =========================================================
   EXIT
========================================================= */

function drawExit() {
  const exit =
    obstacles.find(
      (o) => o.type === "exit"
    );

  if (!exit) {
    return;
  }

  const p =
    worldToScreen(
      exit.x,
      exit.y
    );

  const pulse =
    0.5 +
    Math.sin(
      performance.now() / 250
    ) *
    0.25;

  ctx.save();

  ctx.fillStyle =
    "rgba(84, 217, 139, 0.08)";

  ctx.fillRect(
    p.x,
    p.y,
    exit.w,
    exit.h
  );

  ctx.strokeStyle =
    `rgba(84, 217, 139, ${pulse})`;

  ctx.lineWidth = 2;

  ctx.strokeRect(
    p.x,
    p.y,
    exit.w,
    exit.h
  );

  ctx.fillStyle =
    "#54d98b";

  ctx.font =
    "900 9px Arial";

  ctx.textAlign =
    "center";

  ctx.fillText(
    "EMERGENCY EXIT",
    p.x + exit.w / 2,
    p.y - 10
  );

  ctx.restore();
}

/* =========================================================
   DRAW PLAYER
========================================================= */

function drawPlayer() {
  const p =
    worldToScreen(
      player.x,
      player.y
    );

  const bob =
    player.moving
      ? Math.sin(
          player.walkTime
        ) * 1.5
      : Math.sin(
          performance.now() / 700
        ) * 0.6;

  ctx.save();

  /* Interaction glow */
  ctx.fillStyle =
    "rgba(255, 150, 61, 0.045)";

  ctx.beginPath();

  ctx.arc(
    p.x,
    p.y,
    player.interactionRadius,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Shadow */
  ctx.fillStyle =
    "rgba(0, 0, 0, 0.45)";

  ctx.beginPath();

  ctx.ellipse(
    p.x,
    p.y + 15,
    12,
    5,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.translate(
    p.x,
    p.y + bob
  );

  if (
    player.facing === "left"
  ) {
    ctx.scale(-1, 1);
  }

  /* Legs */
  ctx.fillStyle =
    "#171d22";

  ctx.fillRect(
    -8,
    8,
    6,
    13
  );

  ctx.fillRect(
    2,
    8,
    6,
    13
  );

  /* Boots */
  ctx.fillStyle =
    "#0d1012";

  ctx.fillRect(
    -9,
    19,
    8,
    4
  );

  ctx.fillRect(
    1,
    19,
    8,
    4
  );

  /* Torso */
  ctx.fillStyle =
    "#20272c";

  ctx.fillRect(
    -10,
    -8,
    20,
    18
  );

  /* Emergency vest */
  ctx.fillStyle =
    "#d47c28";

  ctx.fillRect(
    -8,
    -8,
    16,
    16
  );

  /* Reflective strips */
  ctx.fillStyle =
    "#d9e1e3";

  ctx.fillRect(
    -8,
    -3,
    16,
    2
  );

  /* Arms */
  ctx.fillStyle =
    "#262d32";

  ctx.fillRect(
    -14,
    -5,
    5,
    13
  );

  ctx.fillRect(
    9,
    -5,
    5,
    13
  );

  /* Head */
  ctx.fillStyle =
    "#b98665";

  ctx.beginPath();

  ctx.arc(
    0,
    -15,
    7,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* Helmet */
  ctx.fillStyle =
    "#e08a32";

  ctx.beginPath();

  ctx.arc(
    0,
    -18,
    8,
    Math.PI,
    0
  );

  ctx.fill();

  /* Visor */
  ctx.fillStyle =
    "rgba(24, 32, 38, 0.85)";

  ctx.fillRect(
    -6,
    -19,
    12,
    3
  );

  /* Radio */
  ctx.fillStyle =
    "#151b20";

  ctx.fillRect(
    8,
    -2,
    5,
    7
  );

  /* Radio antenna */
  ctx.strokeStyle =
    "#7c8a94";

  ctx.lineWidth = 1;

  ctx.beginPath();

  ctx.moveTo(
    10,
    -2
  );

  ctx.lineTo(
    11,
    -8
  );

  ctx.stroke();

  /* Flashlight */
  ctx.fillStyle =
    "#9aa5aa";

  ctx.fillRect(
    12,
    5,
    4,
    7
  );

  ctx.restore();
}

/* =========================================================
   LIGHTING
========================================================= */

function drawLighting() {
  const p =
    worldToScreen(
      player.x,
      player.y
    );

  const gradient =
    ctx.createRadialGradient(
      p.x,
      p.y,
      30,
      p.x,
      p.y,
      210
    );

  gradient.addColorStop(
    0,
    "rgba(255, 205, 140, 0.075)"
  );

  gradient.addColorStop(
    1,
    "rgba(255, 205, 140, 0)"
  );

  ctx.fillStyle =
    gradient;

  ctx.beginPath();

  ctx.arc(
    p.x,
    p.y,
    210,
    0,
    Math.PI * 2
  );

  ctx.fill();

  if (
    player.facing === "right" ||
    player.facing === "left"
  ) {
    const direction =
      player.facing === "right"
        ? 1
        : -1;

    ctx.save();

    ctx.beginPath();

    ctx.moveTo(
      p.x,
      p.y
    );

    ctx.lineTo(
      p.x +
        direction * 160,
      p.y - 75
    );

    ctx.lineTo(
      p.x +
        direction * 160,
      p.y + 75
    );

    ctx.closePath();

    const beam =
      ctx.createLinearGradient(
        p.x,
        p.y,
        p.x +
          direction * 160,
        p.y
      );

    beam.addColorStop(
      0,
      "rgba(255, 222, 170, 0.035)"
    );

    beam.addColorStop(
      1,
      "rgba(255, 222, 170, 0)"
    );

    ctx.fillStyle =
      beam;

    ctx.fill();

    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    const screen =
      worldToScreen(
        p.x,
        p.y
      );

    const alpha =
      clamp(
        p.life /
          p.maxLife,
        0,
        1
      );

    ctx.save();

    if (p.floating) {
      ctx.globalAlpha =
        alpha;

      ctx.fillStyle =
        p.color;

      ctx.font =
        "900 9px Arial";

      ctx.textAlign =
        "center";

      ctx.fillText(
        p.text,
        screen.x,
        screen.y
      );
    } else {
      ctx.globalAlpha =
        alpha;

      ctx.fillStyle =
        p.color;

      ctx.beginPath();

      ctx.arc(
        screen.x,
        screen.y,
        p.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    ctx.restore();
  }
}

function drawDust() {
  for (const d of dust) {
    const p =
      worldToScreen(
        d.x,
        d.y
      );

    const alpha =
      clamp(
        d.life /
          d.maxLife,
        0,
        1
      );

    ctx.save();

    ctx.globalAlpha =
      alpha * 0.35;

    ctx.fillStyle =
      "#c2b9a6";

    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y,
      d.size,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
  }
}

function drawImpacts() {
  for (const impact of impacts) {
    const p =
      worldToScreen(
        impact.x,
        impact.y
      );

    const alpha =
      clamp(
        impact.life /
          0.5,
        0,
        1
      );

    ctx.save();

    ctx.globalAlpha =
      alpha;

    ctx.strokeStyle =
      "#e2c08b";

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y,
      impact.radius,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.restore();
  }
}

/* =========================================================
   HUD
========================================================= */

function updateHUD() {
  ui.levelDisplay.textContent =
    `LEVEL ${game.level}`;

  ui.missionStatus.textContent =
    missionStatusLabel();

  ui.stabilityText.textContent =
    `${Math.round(game.stability)}%`;

  ui.stabilityBar.style.width =
    `${game.stability}%`;

  if (game.stability > 60) {
    ui.stabilityBar.style.background =
      "var(--green)";
  } else if (game.stability > 30) {
    ui.stabilityBar.style.background =
      "var(--yellow)";
  } else {
    ui.stabilityBar.style.background =
      "var(--red)";
  }

  ui.foundCount.textContent =
    game.foundCount;

  ui.rescuedCount.textContent =
    game.rescuedCount;

  ui.remainingCount.textContent =
    Math.max(
      0,
      survivors.length -
        game.rescuedCount
    );

  updateSurvivorList();

  resetScoreDisplay();

  if (
    game.scorePopupTimer <= 0
  ) {
    ui.scoreReason.textContent =
      "";
  }

  if (
    game.missionState === "active"
  ) {
    ui.objectiveText.textContent =
      game.currentObjective;
  }
}

function updateSurvivorList() {
  ui.survivorList.innerHTML = "";

  for (const survivor of survivors) {
    const row =
      document.createElement("div");

    row.className =
      "survivor-row";

    if (survivor.rescued) {
      row.classList.add("rescued");
    }

    const state =
      survivor.rescued
        ? "RESCUED"
        : survivor.detected
          ? "DETECTED"
          : "SEARCHING";

    row.innerHTML = `
      <span class="id">${survivor.id}</span>
      <span class="state">${state}</span>
    `;

    ui.survivorList.appendChild(
      row
    );
  }
}

function missionStatusLabel() {
  switch (game.missionState) {
    case "ready":
      return "STANDBY";

    case "active":
      return game.level === 2
        ? "CRITICAL RESPONSE"
        : "ACTIVE";

    case "complete":
      return "COMPLETE";

    case "lost":
      return "FAILED";

    default:
      return "STANDBY";
  }
}

/* =========================================================
   MISSION FLOW
========================================================= */

function startLevel(level, resetRunScore = false) {
  game.level = level;

  if (resetRunScore) {
    game.score = 0;
  }

  game.missionState = "active";
  game.paused = false;

  game.stability = 100;

  game.foundCount = 0;
  game.rescuedCount = 0;

  game.remainingTime =
    LEVEL_CONFIG[level].timer;

  game.warningLevel = "";

  game.combo = 0;
  game.lastRescueTime = 0;

  rescueState = {
    survivor: null,
    progress: 0,
    duration: 2
  };

  ui.timerDisplay.classList.remove(
    "warning",
    "critical"
  );

  hideOverlay(
    ui.titleScreen
  );

  hideOverlay(
    ui.transitionScreen
  );

  hideOverlay(
    ui.missionCompleteScreen
  );

  hideOverlay(
    ui.lossScreen
  );

  ui.pauseBadge.classList.add(
    "hidden"
  );

  if (level === 1) {
    buildLevel1();

    setObjective(
      "Enter the building and locate all survivors."
    );

    setComms(
      "BUILDING INSTABILITY: LOW"
    );
  } else {
    buildLevel2();

    setObjective(
      "Search the critical zone and locate all survivors."
    );

    setComms(
      "CRITICAL ZONE ACTIVE — MULTIPLE STRUCTURAL THREATS"
    );
  }

  game.missionStartTime =
    performance.now();

  game.lastFrameTime =
    performance.now();

  updateHUD();
}

function completeLevel1() {
  game.level1Score =
    game.score;

  game.archivedLevel1Result = {
    score: game.score,
    survivors: game.rescuedCount,
    time: game.remainingTime
  };

  showTransition();
}

function showTransition() {
  game.missionState =
    "complete";

  hideOverlay(
    ui.titleScreen
  );

  showOverlay(
    ui.transitionScreen
  );

  ui.footerState.textContent =
    "LEVEL 1 COMPLETE";

  setWarning("");

  setComms(
    "NEW EMERGENCY ALERT"
  );

  setTimeout(() => {
    if (
      !ui.transitionScreen.classList.contains("hidden")
    ) {
      setComms(
        "CRITICAL BUILDING COLLAPSE REPORTED"
      );
    }
  }, 900);

  setTimeout(() => {
    if (
      !ui.transitionScreen.classList.contains("hidden")
    ) {
      setComms(
        "RESCUE TEAM REQUIRED"
      );
    }
  }, 1800);
}

function finishMission(success, reason = "") {
  if (
    game.missionState !== "active"
  ) {
    return;
  }

  game.missionState =
    success
      ? "complete"
      : "lost";

  game.paused = false;

  clearWarning();

  if (success) {
    addScore(
      0,
      "MISSION COMPLETE"
    );

    if (game.level === 1) {
      completeLevel1();
      return;
    }

    showCompletionScreen();
  } else {
    showLossScreen(
      reason
    );
  }
}

function showCompletionScreen() {
  const total =
    survivors.length;

  const rescued =
    game.rescuedCount;

  const efficiency =
    total > 0
      ? Math.round(
          rescued / total * 100
        )
      : 0;

  const timeBonus =
    Math.max(
      0,
      Math.round(
        game.remainingTime * 10
      )
    );

  if (timeBonus > 0) {
    addScore(
      timeBonus,
      "TIME EFFICIENCY BONUS"
    );
  }

  const finalScore =
    game.score;

  let grade = "C";

  if (
    efficiency === 100 &&
    game.remainingTime >= 30
  ) {
    grade = "S";
  } else if (
    efficiency === 100 &&
    game.remainingTime >= 15
  ) {
    grade = "A";
  } else if (
    efficiency >= 66
  ) {
    grade = "B";
  }

  ui.resultTitle.textContent =
    game.level === 2
      ? "CRITICAL ZONE COMPLETE"
      : "MISSION COMPLETE";

  ui.resultSurvivors.textContent =
    `${rescued} / ${total}`;

  ui.resultScore.textContent =
    finalScore;

  ui.resultTime.textContent =
    formatTime(
      game.remainingTime
    );

  ui.resultEfficiency.textContent =
    `${efficiency}%`;

  ui.resultGrade.textContent =
    grade;

  ui.nextLevelBtn.textContent =
    game.level === 1
      ? "CONTINUE"
      : "RESTART RUN";

  showOverlay(
    ui.missionCompleteScreen
  );

  ui.footerState.textContent =
    "MISSION COMPLETE";
}

function showLossScreen(reason) {
  ui.lossTitle.textContent =
    reason ||
    "MISSION FAILED";

  ui.lossMessage.textContent =
    reason === "TIME EXPIRED"
      ? "The rescue window has closed."
      : "Officer stability has reached a critical level.";

  ui.lossSurvivors.textContent =
    `${game.rescuedCount} / ${survivors.length}`;

  ui.lossScore.textContent =
    game.score;

  showOverlay(
    ui.lossScreen
  );

  ui.footerState.textContent =
    "MISSION FAILED";
}

/* =========================================================
   PAUSE
========================================================= */

function togglePause() {
  if (
    game.missionState !== "active"
  ) {
    return;
  }

  game.paused =
    !game.paused;

  if (game.paused) {
    ui.pauseBadge.classList.remove(
      "hidden"
    );

    ui.footerState.textContent =
      "PAUSED";
  } else {
    ui.pauseBadge.classList.add(
      "hidden"
    );

    game.lastFrameTime =
      performance.now();

    ui.footerState.textContent =
      "SYSTEM ACTIVE";
  }
}

/* =========================================================
   BUTTONS
========================================================= */

ui.startBtn.addEventListener(
  "click",
  () => {
    startLevel(
      1,
      true
    );
  }
);

ui.beginLevel2Btn.addEventListener(
  "click",
  () => {
    startLevel(
      2,
      false
    );
  }
);

ui.replayLevel1Btn.addEventListener(
  "click",
  () => {
    startLevel(
      1,
      true
    );
  }
);

ui.replayResultBtn.addEventListener(
  "click",
  () => {
    startLevel(
      game.level,
      game.level === 1
    );
  }
);

ui.nextLevelBtn.addEventListener(
  "click",
  () => {
    if (
      game.level === 1
    ) {
      hideOverlay(
        ui.missionCompleteScreen
      );

      showTransition();
    } else {
      startLevel(
        1,
        true
      );
    }
  }
);

ui.restartBtn.addEventListener(
  "click",
  () => {
    startLevel(
      1,
      true
    );
  }
);

ui.lossRestartBtn.addEventListener(
  "click",
  () => {
    startLevel(
      1,
      true
    );
  }
);

/* =========================================================
   GAME UPDATE
========================================================= */

function update(dt) {
  if (
    game.missionState === "active" &&
    !game.paused
  ) {
    updateTimer();

    if (
      game.missionState !== "active"
    ) {
      return;
    }

    updatePlayer(dt);
    detectSurvivors();
    updateRescue(dt);

    updateEarthquake(dt);
    updateStructuralShifts(dt);
    updateDebris(dt);

    recoverStability(dt);

    updateParticles(dt);
    updateScorePopup(dt);
    updateCommsTimer(dt);

    checkExit();

    updateCamera(dt);
  }

  updateHUD();
}

/* =========================================================
   RENDER
========================================================= */

function render() {
  drawWorld();
}

/* =========================================================
   MAIN LOOP
========================================================= */

function frame(timestamp) {
  const rawDt =
    (timestamp -
      lastTimestamp) /
    1000;

  lastTimestamp =
    timestamp;

  const dt =
    clamp(
      rawDt,
      0,
      0.033
    );

  update(dt);
  render();

  requestAnimationFrame(
    frame
  );
}

/* =========================================================
   INITIALIZATION
========================================================= */

resizeCanvas();

buildLevel1();

game.missionState =
  "ready";

ui.timerDisplay.textContent =
  formatTime(
    LEVEL_CONFIG[1].timer
  );

updateHUD();

requestAnimationFrame(
  frame
);
"use strict";

/* =========================================================
   QUAKE RESCUE
   PHASE 16 → 19
   Dynamic structures + debris + advanced hazards
   + flashlight visibility + moving smoke
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = (id) => document.getElementById(id);

/* ---------------------------------------------------------
   DOM
--------------------------------------------------------- */

const ui = {
  level: $("levelValue"),
  status: $("missionStatus"),
  timer: $("timer"),
  score: $("scoreValue"),
  stabilityText: $("stabilityText"),
  stabilityBar: $("stabilityBar"),
  visibilityText: $("visibilityText"),
  visibilityBar: $("visibilityBar"),
  flashlightState: $("flashlightState"),
  found: $("foundValue"),
  rescued: $("rescuedValue"),
  remaining: $("remainingValue"),
  objective: $("objectiveText"),
  comms: $("commsText"),
  officerState: $("officerState"),
  warningBanner: $("warningBanner"),
  warningText: $("warningText"),
  rescuePrompt: $("rescuePrompt"),
  rescueProgress: $("rescueProgress"),
  startOverlay: $("startOverlay"),
  transitionOverlay: $("transitionOverlay"),
  resultOverlay: $("resultOverlay"),
  resultKicker: $("resultKicker"),
  resultTitle: $("resultTitle"),
  resultSurvivors: $("resultSurvivors"),
  resultScore: $("resultScore"),
  resultTime: $("resultTime"),
  resultGrade: $("resultGrade"),
  resultMessage: $("resultMessage")
};

const startButton = $("startButton");
const beginLevel2Button = $("beginLevel2Button");
const replayLevel1Button = $("replayLevel1Button");
const continueButton = $("continueButton");
const restartButton = $("restartButton");

/* ---------------------------------------------------------
   CONFIG
--------------------------------------------------------- */

const LEVEL_CONFIG = {
  1: {
    name: "THE FIRST RESPONSE",
    timer: 72,
    width: 1450,
    height: 900,
    survivors: 3
  },

  2: {
    name: "CRITICAL ZONE",
    timer: 72,
    width: 1900,
    height: 1180,
    survivors: 3
  }
};

const DPR = Math.min(window.devicePixelRatio || 1, 2);

let viewport = {
  width: 0,
  height: 0
};

/* ---------------------------------------------------------
   STATE
--------------------------------------------------------- */

let level = 1;
let missionState = "ready";

let score = 0;
let levelScore = 0;

let missionStartTime = 0;
let remainingTime = LEVEL_CONFIG[1].timer;

let stability = 100;
let visibility = 100;

let flashlightOn = true;

let lastTime = performance.now();
let elapsedTotal = 0;

let camera = {
  x: 0,
  y: 0,
  shake: 0
};

let keys = Object.create(null);

let currentObjective = "STANDBY FOR MISSION";
let commsQueue = [];
let scorePopups = [];
let particles = [];

let level1Result = null;

let rescueState = {
  survivor: null,
  progress: 0,
  duration: 2000
};

let hazardWarning = {
  text: "",
  until: 0
};

/* ---------------------------------------------------------
   WORLD
--------------------------------------------------------- */

const world = {
  width: LEVEL_CONFIG[1].width,
  height: LEVEL_CONFIG[1].height
};

let walls = [];
let obstacles = [];
let survivors = [];
let debris = [];
let hazards = [];
let smokeZones = [];
let dynamicStructures = [];

let floorMarks = [];
let emergencyLights = [];

/* ---------------------------------------------------------
   PLAYER
--------------------------------------------------------- */

const player = {
  x: 100,
  y: 450,
  width: 24,
  height: 24,
  speed: 230,
  vx: 0,
  vy: 0,
  facing: "right",
  moving: false,
  walkTime: 0,
  bob: 0
};

/* =========================================================
   UTILITIES
========================================================= */

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function circleRectCollision(cx, cy, radius, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);

  const dx = cx - closestX;
  const dy = cy - closestY;

  return dx * dx + dy * dy <= radius * radius;
}

function formatTime(seconds) {
  seconds = Math.max(0, seconds);
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);

  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/* =========================================================
   INPUT
========================================================= */

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys[key] = true;

  if (
    [
      "w",
      "a",
      "s",
      "d",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "e",
      "f",
      " "
    ].includes(key)
  ) {
    event.preventDefault();
  }

  if (key === "f" && missionState === "active") {
    flashlightOn = !flashlightOn;
    ui.flashlightState.textContent = flashlightOn ? "ON" : "OFF";
    addComms(flashlightOn ? "FLASHLIGHT ACTIVE" : "FLASHLIGHT OFF");
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

/* =========================================================
   CANVAS RESIZE
========================================================= */

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();

  viewport.width = rect.width;
  viewport.height = rect.height;

  canvas.width = Math.floor(rect.width * DPR);
  canvas.height = Math.floor(rect.height * DPR);

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* =========================================================
   UI
========================================================= */

function setObjective(text) {
  currentObjective = text;
  ui.objective.textContent = text;
}

function addComms(text) {
  commsQueue.unshift({
    text,
    time: performance.now()
  });

  if (commsQueue.length > 4) {
    commsQueue.length = 4;
  }

  ui.comms.textContent = text;
}

function showWarning(text, duration = 1500) {
  hazardWarning.text = text;
  hazardWarning.until = performance.now() + duration;

  ui.warningText.textContent = text;
  ui.warningBanner.classList.remove("hidden");
}

function updateWarningUI(now) {
  if (hazardWarning.until > now) {
    ui.warningBanner.classList.remove("hidden");
  } else {
    ui.warningBanner.classList.add("hidden");
  }
}

function updateHUD() {
  ui.level.textContent = level;
  ui.status.textContent =
    missionState === "active"
      ? "ACTIVE"
      : missionState === "lost"
        ? "TIME EXPIRED"
        : missionState === "complete"
          ? "MISSION COMPLETE"
          : "STANDBY";

  ui.timer.textContent = formatTime(remainingTime);
  ui.score.textContent = Math.floor(score).toLocaleString();

  ui.stabilityText.textContent = `${Math.round(stability)}%`;
  ui.stabilityBar.style.width = `${stability}%`;

  ui.visibilityText.textContent = `${Math.round(visibility)}%`;
  ui.visibilityBar.style.width = `${visibility}%`;

  ui.flashlightState.textContent = flashlightOn ? "ON" : "OFF";

  const found = survivors.filter((s) => s.detected).length;
  const rescued = survivors.filter((s) => s.rescued).length;
  const remaining = survivors.filter((s) => !s.rescued).length;

  ui.found.textContent = `${found} / ${survivors.length}`;
  ui.rescued.textContent = `${rescued} / ${survivors.length}`;
  ui.remaining.textContent = remaining;

  ui.officerState.textContent =
    stability < 30
      ? "CRITICAL"
      : stability < 60
        ? "UNSTABLE"
        : rescueState.survivor
          ? "RESCUING"
          : "READY";

  ui.officerState.style.color =
    stability < 30
      ? "#ff4d4d"
      : stability < 60
        ? "#ffb347"
        : "#66e09a";
}

/* =========================================================
   SCORE
========================================================= */

function addScore(amount, reason, x = player.x, y = player.y) {
  score += amount;
  levelScore += amount;

  scorePopups.push({
    x,
    y,
    amount,
    reason,
    life: 1
  });
}

/* =========================================================
   PARTICLES
========================================================= */

function spawnDust(x, y, amount = 8) {
  for (let i = 0; i < amount; i++) {
    particles.push({
      type: "dust",
      x,
      y,
      vx: rand(-45, 45),
      vy: rand(-65, -10),
      radius: rand(2, 5),
      life: rand(0.5, 1.2),
      maxLife: 1.2
    });
  }
}

function spawnSparkParticles(x, y, amount = 5) {
  for (let i = 0; i < amount; i++) {
    particles.push({
      type: "spark",
      x,
      y,
      vx: rand(-60, 60),
      vy: rand(-70, 30),
      radius: rand(1, 2.5),
      life: rand(0.15, 0.4),
      maxLife: 0.4
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.life -= dt;

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.type === "dust") {
      p.vy += 35 * dt;
      p.vx *= 0.98;
    } else {
      p.vy += 130 * dt;
    }

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawParticles() {
  for (const p of particles) {
    const alpha = clamp(p.life / p.maxLife, 0, 1);

    ctx.save();

    if (p.type === "dust") {
      ctx.fillStyle = `rgba(180,170,150,${alpha * 0.35})`;
    } else {
      ctx.fillStyle = `rgba(255,220,100,${alpha})`;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#ffb347";
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

/* =========================================================
   LEVEL CREATION
========================================================= */

function resetWorld(levelNumber) {
  level = levelNumber;

  const config = LEVEL_CONFIG[level];

  world.width = config.width;
  world.height = config.height;

  walls = [];
  obstacles = [];
  survivors = [];
  debris = [];
  hazards = [];
  smokeZones = [];
  dynamicStructures = [];
  floorMarks = [];
  emergencyLights = [];
  particles = [];

  rescueState = {
    survivor: null,
    progress: 0,
    duration: 2000
  };

  stability = 100;
  visibility = 100;
  flashlightOn = true;

  remainingTime = config.timer;

  createFloorMarks();
  createEmergencyLights();

  if (level === 1) {
    buildLevel1();
  } else {
    buildLevel2();
  }

  player.x = level === 1 ? 100 : 125;
  player.y = level === 1 ? 450 : 550;

  camera.x = player.x;
  camera.y = player.y;

  updateHUD();
}

function addWall(x, y, w, h, label = "") {
  walls.push({
    x,
    y,
    w,
    h,
    label
  });
}

function addObstacle(x, y, w, h, type = "debris") {
  obstacles.push({
    x,
    y,
    w,
    h,
    type
  });
}

function addDynamicStructure(config) {
  dynamicStructures.push({
    ...config,
    baseX: config.x,
    baseY: config.y,
    currentX: config.x,
    currentY: config.y,
    phase: "stable",
    timer: 0,
    shiftCount: 0,
    open: false,
    collision: true
  });
}

function addSurvivor(id, x, y, cover = null) {
  survivors.push({
    id,
    x,
    y,
    radius: 19,
    detected: false,
    rescued: false,
    cover,
    pulse: rand(0, Math.PI * 2)
  });
}

function createFloorMarks() {
  for (let i = 0; i < 60; i++) {
    floorMarks.push({
      x: rand(40, world.width - 40),
      y: rand(40, world.height - 40),
      size: rand(8, 35),
      rotation: rand(0, Math.PI)
    });
  }
}

function createEmergencyLights() {
  for (let i = 0; i < 14; i++) {
    emergencyLights.push({
      x: 100 + i * ((world.width - 200) / 13),
      y: 60,
      phase: rand(0, 6)
    });
  }
}

/* ---------------------------------------------------------
   LEVEL 1
--------------------------------------------------------- */

function buildLevel1() {
  addWall(0, 0, world.width, 25);
  addWall(0, world.height - 25, world.width, 25);
  addWall(0, 0, 25, world.height);
  addWall(world.width - 25, 0, 25, world.height);

  addWall(300, 25, 25, 250);
  addWall(300, 400, 25, 475);

  addWall(600, 25, 25, 180);
  addWall(600, 350, 25, 300);

  addWall(900, 25, 25, 280);
  addWall(900, 470, 25, 405);

  addWall(1120, 25, 25, 200);
  addWall(1120, 360, 25, 515);

  addWall(325, 270, 275, 25);
  addWall(625, 650, 275, 25);
  addWall(925, 300, 195, 25);

  addObstacle(180, 210, 70, 45, "desk");
  addObstacle(420, 130, 80, 45, "desk");
  addObstacle(740, 450, 90, 50, "cabinet");
  addObstacle(1010, 140, 65, 45, "desk");
  addObstacle(1180, 570, 110, 55, "storage");

  addSurvivor("S-01", 480, 500, "desk");
  addSurvivor("S-02", 760, 190, "debris");
  addSurvivor("S-03", 1030, 520, "cabinet");

  addDynamicStructure({
    x: 520,
    y: 295,
    w: 80,
    h: 55,
    type: "wall",
    shiftX: 0,
    shiftY: 35
  });

  addDynamicStructure({
    x: 875,
    y: 650,
    w: 50,
    h: 70,
    type: "debris",
    shiftX: 45,
    shiftY: 0
  });

  setObjective("LOCATE 3 SURVIVORS");
}

/* ---------------------------------------------------------
   LEVEL 2
--------------------------------------------------------- */

function buildLevel2() {
  /*
    Larger building with multiple routes:
    LEFT  -> damaged hallway
    CENTER -> collapsed room
    UPPER -> broken office
    LOWER -> storage
    RIGHT -> emergency exit
  */

  addWall(0, 0, world.width, 28);
  addWall(0, world.height - 28, world.width, 28);
  addWall(0, 0, 28, world.height);
  addWall(world.width - 28, 0, 28, world.height);

  // Main vertical structure.
  addWall(360, 28, 28, 390);
  addWall(360, 590, 28, 562);

  addWall(760, 28, 28, 240);
  addWall(760, 455, 28, 260);

  addWall(1120, 28, 28, 360);
  addWall(1120, 610, 28, 542);

  addWall(1510, 28, 28, 270);
  addWall(1510, 520, 28, 632);

  // Horizontal room divisions.
  addWall(388, 270, 372, 28);
  addWall(788, 690, 332, 28);
  addWall(1148, 380, 362, 28);
  addWall(1540, 300, 332, 28);

  // Broken gaps represented by dynamic structures.
  addDynamicStructure({
    x: 760,
    y: 270,
    w: 28,
    h: 185,
    type: "wall",
    shiftX: 0,
    shiftY: -90
  });

  addDynamicStructure({
    x: 1120,
    y: 388,
    w: 170,
    h: 28,
    type: "wall",
    shiftX: 130,
    shiftY: 0
  });

  addDynamicStructure({
    x: 1510,
    y: 300,
    w: 140,
    h: 28,
    type: "wall",
    shiftX: 0,
    shiftY: 55
  });

  // Damaged rooms / furniture.
  addObstacle(120, 150, 120, 65, "broken-desk");
  addObstacle(450, 110, 110, 55, "cabinet");
  addObstacle(450, 350, 145, 70, "collapsed furniture");

  addObstacle(820, 120, 120, 60, "office-desk");
  addObstacle(965, 180, 70, 90, "cabinet");

  addObstacle(825, 820, 150, 70, "storage-rack");
  addObstacle(990, 900, 110, 55, "boxes");

  addObstacle(1190, 150, 120, 60, "desk");
  addObstacle(1320, 215, 90, 55, "cabinet");

  addObstacle(1590, 130, 130, 65, "broken-office");
  addObstacle(1760, 450, 70, 110, "storage");

  // Larger collapsed sections.
  addObstacle(520, 470, 170, 70, "large rubble");
  addObstacle(1280, 500, 180, 75, "large rubble");

  // Survivors.
  addSurvivor("S-21", 210, 520, "collapsed room");
  addSurvivor("S-22", 930, 520, "broken office");
  addSurvivor("S-23", 1640, 760, "storage");

  // Phase 17 debris.
  addDebris("small", 430, 180, 18, 18);
  addDebris("small", 840, 300, 20, 18);
  addDebris("ceiling", 1010, 350, 55, 25);
  addDebris("furniture", 1260, 820, 60, 38);
  addDebris("large", 1460, 730, 90, 70);

  // Phase 18 hazards.
  addHazard({
    type: "electrical",
    x: 680,
    y: 115,
    w: 45,
    h: 55,
    damage: 8,
    interval: 1.4
  });

  addHazard({
    type: "electrical",
    x: 1360,
    y: 110,
    w: 45,
    h: 55,
    damage: 10,
    interval: 1.1
  });

  addHazard({
    type: "fire",
    x: 470,
    y: 740,
    w: 100,
    h: 80,
    damage: 4,
    interval: 0.8
  });

  addHazard({
    type: "fire",
    x: 1290,
    y: 880,
    w: 110,
    h: 70,
    damage: 5,
    interval: 0.7
  });

  addHazard({
    type: "unstable-floor",
    x: 805,
    y: 720,
    w: 250,
    h: 210,
    damage: 0
  });

  addHazard({
    type: "unstable-floor",
    x: 1555,
    y: 345,
    w: 290,
    h: 190,
    damage: 0
  });

  // Smoke zones.
  addSmokeZone(400, 40, 300, 210, 0.75);
  addSmokeZone(1170, 420, 320, 240, 0.9);
  addSmokeZone(1500, 650, 350, 300, 0.7);

  // More cracks.
  for (let i = 0; i < 35; i++) {
    floorMarks.push({
      x: rand(50, world.width - 50),
      y: rand(50, world.height - 50),
      size: rand(15, 55),
      rotation: rand(0, Math.PI)
    });
  }

  setObjective("SEARCH THE CRITICAL ZONE");
}

/* =========================================================
   DEBRIS
========================================================= */

function addDebris(type, x, y, w, h) {
  const config = {
    small: {
      warning: 0.8,
      fall: 0.35,
      damage: 5
    },

    ceiling: {
      warning: 1.1,
      fall: 0.5,
      damage: 10
    },

    furniture: {
      warning: 1.2,
      fall: 0.65,
      damage: 14
    },

    large: {
      warning: 1.6,
      fall: 0.9,
      damage: 25
    }
  }[type];

  debris.push({
    id: `${type}-${debris.length}`,
    type,
    x,
    y,
    baseY: y,
    w,
    h,
    state: "idle",
    timer: rand(2, 6),
    warningTime: config.warning,
    fallTime: config.fall,
    damage: config.damage,
    impact: 0,
    hit: false,
    rotation: rand(-0.2, 0.2),
    currentRotation: 0
  });
}

function updateDebris(dt) {
  for (const d of debris) {
    if (d.state === "idle") {
      d.timer -= dt;

      if (d.timer <= 0) {
        d.state = "warning";
        d.timer = d.warningTime;

        showWarning(
          d.type === "large"
            ? "LARGE STRUCTURAL DEBRIS DETECTED"
            : "FALLING DEBRIS DETECTED",
          900
        );
      }
    } else if (d.state === "warning") {
      d.timer -= dt;

      if (d.timer <= 0) {
        d.state = "falling";
        d.timer = d.fallTime;
        d.y = d.baseY - 90;
      }
    } else if (d.state === "falling") {
      d.timer -= dt;

      const progress = 1 - d.timer / d.fallTime;

      d.y = lerp(d.baseY - 90, d.baseY, progress);
      d.currentRotation = d.rotation * progress;

      if (d.timer <= 0) {
        d.state = "impact";
        d.timer = 0.35;

        spawnDust(d.x + d.w / 2, d.y + d.h / 2, d.type === "large" ? 20 : 8);

        d.impact = 1;

        if (
          circleRectCollision(
            player.x,
            player.y,
            15,
            {
              x: d.x - 10,
              y: d.y - 10,
              w: d.w + 20,
              h: d.h + 20
            }
          )
        ) {
          damageStability(d.damage);

          addComms(
            d.type === "large"
              ? "HEAVY IMPACT — STABILITY DAMAGED"
              : "DEBRIS IMPACT DETECTED"
          );
        }
      }
    } else if (d.state === "impact") {
      d.timer -= dt;
      d.impact = clamp(d.timer / 0.35, 0, 1);

      if (d.timer <= 0) {
        d.state = "recovery";
        d.timer = 2.5;
      }
    } else if (d.state === "recovery") {
      d.timer -= dt;

      if (d.timer <= 0) {
        d.state = "idle";
        d.timer = rand(4, 8);
        d.y = d.baseY;
        d.hit = false;
      }
    }
  }
}

function drawDebris() {
  for (const d of debris) {
    ctx.save();

    const cx = d.x + d.w / 2;
    const cy = d.y + d.h / 2;

    ctx.translate(cx, cy);
    ctx.rotate(d.currentRotation);

    if (d.state === "warning") {
      ctx.strokeStyle = "rgba(255,80,60,0.8)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);

      ctx.strokeRect(
        -d.w / 2 - 7,
        -d.h / 2 - 7,
        d.w + 14,
        d.h + 14
      );

      ctx.setLineDash([]);
    }

    ctx.fillStyle =
      d.type === "large"
        ? "#55514d"
        : d.type === "ceiling"
          ? "#7b7771"
          : d.type === "furniture"
            ? "#55483b"
            : "#6b6259";

    ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.strokeRect(-d.w / 2, -d.h / 2, d.w, d.h);

    if (d.type === "ceiling") {
      ctx.strokeStyle = "rgba(220,220,210,0.25)";
      ctx.beginPath();
      ctx.moveTo(-d.w / 3, -d.h / 2);
      ctx.lineTo(d.w / 5, d.h / 2);
      ctx.stroke();
    }

    if (d.type === "furniture") {
      ctx.strokeStyle = "#3e352c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-d.w / 3, -d.h / 2);
      ctx.lineTo(-d.w / 3, d.h / 2);
      ctx.moveTo(d.w / 3, -d.h / 2);
      ctx.lineTo(d.w / 3, d.h / 2);
      ctx.stroke();
    }

    ctx.restore();

    if (d.state === "impact") {
      ctx.save();
      ctx.globalAlpha = d.impact * 0.5;
      ctx.strokeStyle = "#d4c3a5";
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.arc(
        d.x + d.w / 2,
        d.y + d.h / 2,
        (1 - d.impact) * 45 + 8,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      ctx.restore();
    }
  }
}

/* =========================================================
   HAZARD MANAGER
========================================================= */

const HazardManager = {
  update(dt) {
    for (const hazard of hazards) {
      hazard.time += dt;

      if (hazard.type === "electrical") {
        hazard.active =
          Math.sin(hazard.time * Math.PI * 2 / hazard.interval) > 0.55;

        if (hazard.active && Math.random() < dt * 5) {
          spawnSparkParticles(
            hazard.x + hazard.w / 2,
            hazard.y + hazard.h / 2,
            3
          );
        }
      }

      if (hazard.type === "fire") {
        hazard.active = true;
      }

      if (hazard.type === "unstable-floor") {
        hazard.active =
          Math.sin(hazard.time * 2.5) > -0.4;
      }

      hazard.currentDamageTimer =
        Math.max(0, hazard.currentDamageTimer - dt);

      if (
        hazard.active &&
        hazard.currentDamageTimer <= 0 &&
        circleRectCollision(
          player.x,
          player.y,
          12,
          hazard
        )
      ) {
        if (hazard.type === "electrical") {
          damageStability(hazard.damage);
          hazard.currentDamageTimer = 0.9;
          addComms("ELECTRICAL ARC — MOVE AWAY");
        }

        if (hazard.type === "fire") {
          damageStability(hazard.damage);
          hazard.currentDamageTimer = 0.7;
          addComms("FIRE HAZARD — MOVE AWAY");
        }
      }
    }
  },

  draw() {
    for (const hazard of hazards) {
      drawHazard(hazard);
    }
  }
};

function addHazard(config) {
  hazards.push({
    ...config,
    time: rand(0, 5),
    active: false,
    currentDamageTimer: 0
  });
}

function drawHazard(h) {
  ctx.save();

  if (h.type === "electrical") {
    ctx.fillStyle = "#202a2e";
    ctx.fillRect(h.x, h.y, h.w, h.h);

    ctx.strokeStyle = "rgba(100,217,255,0.7)";
    ctx.strokeRect(h.x, h.y, h.w, h.h);

    ctx.fillStyle = h.active ? "#ffd85a" : "#67747a";

    ctx.fillRect(
      h.x + 8,
      h.y + 8,
      h.w - 16,
      h.h - 16
    );

    if (h.active) {
      ctx.strokeStyle = "#fff0a0";
      ctx.shadowBlur = 18;
      ctx.shadowColor = "#ffd85a";

      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(h.x + 8, h.y + 12 + i * 12);
        ctx.lineTo(
          h.x + 18 + Math.random() * 8,
          h.y + 5 + i * 15
        );
        ctx.lineTo(
          h.x + 28,
          h.y + 22 + i * 9
        );
        ctx.stroke();
      }
    }

    ctx.restore();
    return;
  }

  if (h.type === "fire") {
    const pulse = 1 + Math.sin(h.time * 5) * 0.08;

    ctx.fillStyle = "rgba(255,80,20,0.13)";
    ctx.fillRect(h.x, h.y, h.w, h.h);

    ctx.strokeStyle = "rgba(255,100,30,0.7)";
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(h.x, h.y, h.w, h.h);
    ctx.setLineDash([]);

    for (let i = 0; i < 6; i++) {
      const fx = h.x + 12 + i * ((h.w - 24) / 5);
      const fy = h.y + h.h - 15;

      ctx.fillStyle = i % 2 ? "#ff8c2a" : "#ff4d25";
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(
        fx - 8,
        fy - 20 * pulse,
        fx,
        fy - 35 * pulse
      );
      ctx.quadraticCurveTo(
        fx + 9,
        fy - 18 * pulse,
        fx,
        fy
      );
      ctx.fill();
    }

    ctx.fillStyle = "#ffd56a";
    ctx.font = "bold 8px Arial";
    ctx.fillText("FIRE", h.x + 8, h.y + 13);

    ctx.restore();
    return;
  }

  if (h.type === "unstable-floor") {
    ctx.fillStyle = "rgba(255,170,50,0.07)";
    ctx.fillRect(h.x, h.y, h.w, h.h);

    ctx.strokeStyle = "rgba(255,159,67,0.45)";
    ctx.setLineDash([9, 7]);
    ctx.strokeRect(h.x, h.y, h.w, h.h);
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(255,180,100,0.3)";
    for (let x = h.x + 20; x < h.x + h.w; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, h.y + 15);
      ctx.lineTo(x + 20, h.y + 45);
      ctx.lineTo(x - 5, h.y + 80);
      ctx.stroke();
    }

    ctx.fillStyle = "#b98b55";
    ctx.font = "bold 8px Arial";
    ctx.fillText("UNSTABLE FLOOR", h.x + 10, h.y + 15);

    ctx.restore();
  }
}

/* =========================================================
   SMOKE
========================================================= */

function addSmokeZone(x, y, w, h, density) {
  smokeZones.push({
    x,
    y,
    w,
    h,
    density,
    particles: [],
    phase: rand(0, 10)
  });

  for (let i = 0; i < 22; i++) {
    smokeZones[smokeZones.length - 1].particles.push({
      x: rand(0, w),
      y: rand(0, h),
      r: rand(15, 42),
      drift: rand(3, 12)
    });
  }
}

function updateSmoke(dt) {
  let strongestSmoke = 0;

  for (const zone of smokeZones) {
    zone.phase += dt;

    for (const p of zone.particles) {
      p.x += Math.sin(zone.phase + p.y * 0.01) * p.drift * dt;
      p.y -= p.drift * 0.3 * dt;

      if (p.y < -p.r) {
        p.y = zone.h + p.r;
      }

      if (p.x < -p.r) p.x = zone.w + p.r;
      if (p.x > zone.w + p.r) p.x = -p.r;
    }

    if (
      player.x > zone.x &&
      player.x < zone.x + zone.w &&
      player.y > zone.y &&
      player.y < zone.y + zone.h
    ) {
      strongestSmoke = Math.max(strongestSmoke, zone.density);
    }
  }

  const targetVisibility = flashlightOn
    ? 100 - strongestSmoke * 38
    : 48 - strongestSmoke * 22;

  visibility = lerp(
    visibility,
    clamp(targetVisibility, 20, 100),
    dt * 2.2
  );

  if (strongestSmoke > 0.3 && visibility < 70) {
    addComms("VISIBILITY REDUCED");
  }
}

function drawSmoke() {
  for (const zone of smokeZones) {
    for (const p of zone.particles) {
      ctx.save();

      const alpha =
        0.025 +
        zone.density * 0.035;

      const gradient = ctx.createRadialGradient(
        zone.x + p.x,
        zone.y + p.y,
        0,
        zone.x + p.x,
        zone.y + p.y,
        p.r
      );

      gradient.addColorStop(0, `rgba(150,155,155,${alpha})`);
      gradient.addColorStop(1, "rgba(80,85,90,0)");

      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.arc(
        zone.x + p.x,
        zone.y + p.y,
        p.r,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    }
  }
}

/* =========================================================
   DYNAMIC STRUCTURES
========================================================= */

function updateDynamicStructures(dt) {
  for (const s of dynamicStructures) {
    s.timer += dt;

    /*
      Controlled deterministic sequence.
      Every structure has its own interval.
      It never closes a route immediately beside the player.
    */

    const cycle = s.type === "wall" ? 9 : 12;
    const phase = s.timer % cycle;

    if (s.phase === "stable" && phase > cycle - 1.4) {
      const nearPlayer =
        distance(
          player.x,
          player.y,
          s.currentX + s.w / 2,
          s.currentY + s.h / 2
        ) < 150;

      if (!nearPlayer) {
        s.phase = "warning";
        showWarning("STRUCTURAL SHIFT DETECTED", 1200);
        addComms("STRUCTURAL MOVEMENT DETECTED");
      }
    }

    if (s.phase === "warning") {
      const warningProgress = clamp(
        (phase - (cycle - 1.4)) / 0.8,
        0,
        1
      );

      s.currentX =
        s.baseX +
        Math.sin(warningProgress * Math.PI) * 2;

      if (warningProgress >= 1) {
        s.phase = "moving";
      }
    }

    if (s.phase === "moving") {
      const t = clamp(
        (phase - (cycle - 0.6)) / 0.6,
        0,
        1
      );

      s.currentX = lerp(
        s.baseX,
        s.baseX + s.shiftX,
        t
      );

      s.currentY = lerp(
        s.baseY,
        s.baseY + s.shiftY,
        t
      );

      if (t >= 1) {
        s.phase = "open";
        s.open = true;
        s.collision = false;
        addComms("ALTERNATE ROUTE OPEN");
      }
    }

    if (s.phase === "open" && phase > cycle - 0.15) {
      s.phase = "returning";
    }

    if (s.phase === "returning") {
      const t = clamp(
        (phase - (cycle - 0.15)) / 0.15,
        0,
        1
      );

      s.currentX = lerp(
        s.baseX + s.shiftX,
        s.baseX,
        t
      );

      s.currentY = lerp(
        s.baseY + s.shiftY,
        s.baseY,
        t
      );

      if (t >= 1) {
        s.phase = "stable";
        s.open = false;
        s.collision = true;
      }
    }
  }
}

function drawDynamicStructures() {
  for (const s of dynamicStructures) {
    ctx.save();

    const danger =
      s.phase === "warning" ||
      s.phase === "moving";

    ctx.fillStyle = s.open
      ? "rgba(70,150,100,0.12)"
      : "rgba(55,57,58,0.96)";

    ctx.fillRect(
      s.currentX,
      s.currentY,
      s.w,
      s.h
    );

    if (!s.open) {
      ctx.strokeStyle = danger
        ? "rgba(255,100,70,0.9)"
        : "rgba(170,175,175,0.22)";

      ctx.lineWidth = danger ? 2 : 1;

      ctx.strokeRect(
        s.currentX,
        s.currentY,
        s.w,
        s.h
      );
    }

    if (danger) {
      ctx.strokeStyle = "rgba(255,90,70,0.65)";
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(
        s.currentX - 7,
        s.currentY - 7,
        s.w + 14,
        s.h + 14
      );
      ctx.setLineDash([]);
    }

    if (s.open) {
      ctx.strokeStyle = "rgba(100,224,154,0.55)";
      ctx.setLineDash([8, 7]);
      ctx.strokeRect(
        s.currentX,
        s.currentY,
        s.w,
        s.h
      );
      ctx.setLineDash([]);
    }

    ctx.restore();
  }
}

/* =========================================================
   COLLISION
========================================================= */

function getSolidRects() {
  const result = [];

  for (const wall of walls) {
    result.push(wall);
  }

  for (const obstacle of obstacles) {
    result.push(obstacle);
  }

  for (const structure of dynamicStructures) {
    if (structure.collision) {
      result.push({
        x: structure.currentX,
        y: structure.currentY,
        w: structure.w,
        h: structure.h
      });
    }
  }

  for (const d of debris) {
    if (
      d.state === "recovery" ||
      d.state === "impact"
    ) {
      result.push({
        x: d.x,
        y: d.y,
        w: d.w,
        h: d.h
      });
    }
  }

  return result;
}

function resolvePlayerMovement(dx, dy) {
  const rects = getSolidRects();

  const nextX = {
    x: player.x + dx,
    y: player.y,
    w: player.width,
    h: player.height
  };

  let blockedX = false;

  for (const r of rects) {
    if (rectsOverlap(nextX, r)) {
      blockedX = true;
      break;
    }
  }

  if (!blockedX) {
    player.x += dx;
  } else if (Math.abs(dx) > 2) {
    addComms("PATH BLOCKED");
  }

  const nextY = {
    x: player.x,
    y: player.y + dy,
    w: player.width,
    h: player.height
  };

  let blockedY = false;

  for (const r of rects) {
    if (rectsOverlap(nextY, r)) {
      blockedY = true;
      break;
    }
  }

  if (!blockedY) {
    player.y += dy;
  } else if (Math.abs(dy) > 2) {
    addComms("PATH BLOCKED");
  }

  player.x = clamp(
    player.x,
    35,
    world.width - player.width - 35
  );

  player.y = clamp(
    player.y,
    35,
    world.height - player.height - 35
  );
}

/* =========================================================
   PLAYER
========================================================= */

function updatePlayer(dt) {
  let dx = 0;
  let dy = 0;

  if (keys.w || keys.arrowup) dy -= 1;
  if (keys.s || keys.arrowdown) dy += 1;
  if (keys.a || keys.arrowleft) dx -= 1;
  if (keys.d || keys.arrowright) dx += 1;

  const moving = dx !== 0 || dy !== 0;

  player.moving = moving;

  if (moving) {
    const magnitude = Math.hypot(dx, dy);

    dx /= magnitude;
    dy /= magnitude;

    let speed = player.speed;

    if (isPlayerOnUnstableFloor()) {
      speed *= 0.55;
    }

    player.vx = dx * speed;
    player.vy = dy * speed;

    if (Math.abs(dx) > Math.abs(dy)) {
      player.facing = dx > 0 ? "right" : "left";
    } else {
      player.facing = dy > 0 ? "down" : "up";
    }

    player.walkTime += dt * 10;

    resolvePlayerMovement(
      player.vx * dt,
      player.vy * dt
    );
  } else {
    player.vx = 0;
    player.vy = 0;
  }

  player.bob =
    player.moving
      ? Math.sin(player.walkTime) * 1.5
      : 0;
}

function isPlayerOnUnstableFloor() {
  return hazards.some(
    (h) =>
      h.type === "unstable-floor" &&
      circleRectCollision(player.x, player.y, 10, h)
  );
}

function damageStability(amount) {
  stability = clamp(stability - amount, 0, 100);

  if (stability <= 0) {
    stability = 1;
    addComms("OFFICER STABILITY CRITICAL");
  }
}

/* =========================================================
   FLASHLIGHT / VISIBILITY
========================================================= */

function isPointInsideFlashlight(x, y) {
  if (!flashlightOn) return false;

  const dx = x - player.x;
  const dy = y - player.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 300) {
    return false;
  }

  if (dist < 80) {
    return true;
  }

  let angle = Math.atan2(dy, dx);

  let facingAngle =
    player.facing === "right"
      ? 0
      : player.facing === "down"
        ? Math.PI / 2
        : player.facing === "left"
          ? Math.PI
          : -Math.PI / 2;

  let difference = Math.atan2(
    Math.sin(angle - facingAngle),
    Math.cos(angle - facingAngle)
  );

  return Math.abs(difference) < Math.PI * 0.38;
}

function drawFlashlight() {
  if (!flashlightOn) return;

  ctx.save();

  const angle =
    player.facing === "right"
      ? 0
      : player.facing === "down"
        ? Math.PI / 2
        : player.facing === "left"
          ? Math.PI
          : -Math.PI / 2;

  const length = 330;
  const spread = Math.PI * 0.38;

  const gradient = ctx.createRadialGradient(
    player.x,
    player.y,
    20,
    player.x,
    player.y,
    length
  );

  gradient.addColorStop(
    0,
    "rgba(255,235,180,0.10)"
  );

  gradient.addColorStop(
    0.65,
    "rgba(255,220,150,0.045)"
  );

  gradient.addColorStop(
    1,
    "rgba(255,220,150,0)"
  );

  ctx.fillStyle = gradient;

  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.arc(
    player.x,
    player.y,
    length,
    angle - spread,
    angle + spread
  );
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/* =========================================================
   SURVIVORS
========================================================= */

function updateSurvivors() {
  for (const survivor of survivors) {
    if (survivor.rescued) continue;

    const d = distance(
      player.x,
      player.y,
      survivor.x,
      survivor.y
    );

    const visible =
      d < 350 &&
      (
        flashlightOn
          ? isPointInsideFlashlight(
              survivor.x,
              survivor.y
            )
          : d < 90
      );

    if (!survivor.detected && visible) {
      survivor.detected = true;

      addScore(
        50,
        "SURVIVOR DISCOVERED",
        survivor.x,
        survivor.y
      );

      addComms(
        `SURVIVOR DETECTED — ${survivor.id}`
      );
    }

    if (
      survivor.detected &&
      !survivor.rescued &&
      d < 48
    ) {
      ui.rescuePrompt.classList.remove("hidden");
      rescueState.survivor = survivor;

      if (keys.e) {
        rescueState.progress +=
          (1000 / rescueState.duration) *
          1000 *
          (1 / 60);
      }

      rescueState.progress = clamp(
        rescueState.progress,
        0,
        100
      );

      ui.rescueProgress.style.width =
        `${rescueState.progress}%`;

      if (rescueState.progress >= 100) {
        rescueSurvivor(survivor);
      }

      return;
    }
  }

  if (!rescueState.survivor) {
    ui.rescuePrompt.classList.add("hidden");
    ui.rescueProgress.style.width = "0%";
  }
}

function rescueSurvivor(survivor) {
  survivor.rescued = true;

  rescueState.survivor = null;
  rescueState.progress = 0;

  ui.rescuePrompt.classList.add("hidden");

  addScore(
    500,
    "SURVIVOR RESCUED",
    survivor.x,
    survivor.y
  );

  addComms(
    `SURVIVOR RESCUED — ${survivor.id}`
  );

  spawnDust(
    survivor.x,
    survivor.y,
    12
  );

  const rescued = survivors.filter(
    (s) => s.rescued
  ).length;

  if (rescued === survivors.length) {
    setObjective("ALL SURVIVORS LOCATED — REACH EMERGENCY EXIT");
  }
}

function drawSurvivors() {
  for (const s of survivors) {
    if (s.rescued) {
      drawRescuedMarker(s);
      continue;
    }

    const visible = isPointInsideFlashlight(
      s.x,
      s.y
    );

    if (!s.detected && !visible) {
      continue;
    }

    const pulse =
      Math.sin(
        elapsedTotal * 4 + s.pulse
      ) * 3;

    ctx.save();

    ctx.globalAlpha =
      s.detected ? 1 : 0.35;

    ctx.strokeStyle =
      s.detected
        ? "#66e09a"
        : "#8b9da5";

    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(
      s.x,
      s.y,
      25 + pulse,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    ctx.fillStyle = "#d7a27a";

    ctx.beginPath();
    ctx.arc(
      s.x,
      s.y - 11,
      6,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = "#365b55";
    ctx.fillRect(
      s.x - 8,
      s.y - 4,
      16,
      19
    );

    ctx.strokeStyle = "#d5d9d9";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(s.x - 8, s.y + 2);
    ctx.lineTo(s.x - 16, s.y + 9);

    ctx.moveTo(s.x + 8, s.y + 2);
    ctx.lineTo(s.x + 16, s.y + 9);

    ctx.stroke();

    ctx.fillStyle = "#66e09a";
    ctx.font = "bold 8px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      s.id,
      s.x,
      s.y + 37
    );

    ctx.restore();
  }
}

function drawRescuedMarker(s) {
  ctx.save();

  ctx.strokeStyle = "rgba(102,224,154,0.25)";
  ctx.beginPath();
  ctx.arc(
    s.x,
    s.y,
    18,
    0,
    Math.PI * 2
  );
  ctx.stroke();

  ctx.fillStyle = "#66e09a";
  ctx.font = "bold 9px Arial";
  ctx.textAlign = "center";
  ctx.fillText(
    "RESCUED",
    s.x,
    s.y + 28
  );

  ctx.restore();
}

/* =========================================================
   EARTHQUAKE
========================================================= */

const earthquakeSystem = {
  active: false,
  elapsed: 0,
  duration: 0.9,
  nextAt: 6,
  intensity: 0.32
};

function updateEarthquake(dt) {
  if (missionState !== "active") {
    return;
  }

  earthquakeSystem.nextAt -= dt;

  if (!earthquakeSystem.active &&
      earthquakeSystem.nextAt <= 0) {

    earthquakeSystem.active = true;
    earthquakeSystem.elapsed = 0;

    showWarning(
      "AFTERSHOCK DETECTED",
      1000
    );

    addComms("AFTERSHOCK DETECTED");

    camera.shake =
      5 *
      earthquakeSystem.intensity;

    spawnDust(
      player.x,
      player.y,
      8
    );
  }

  if (earthquakeSystem.active) {
    earthquakeSystem.elapsed += dt;

    camera.shake =
      Math.sin(
        earthquakeSystem.elapsed * 45
      ) *
      5 *
      earthquakeSystem.intensity;

    if (
      earthquakeSystem.elapsed >=
      earthquakeSystem.duration
    ) {
      earthquakeSystem.active = false;

      earthquakeSystem.nextAt =
        rand(7, 12);

      camera.shake = 0;
    }
  }
}

/* =========================================================
   CAMERA
========================================================= */

function updateCamera(dt) {
  const targetX = player.x;
  const targetY = player.y;

  camera.x = lerp(
    camera.x,
    targetX,
    dt * 5
  );

  camera.y = lerp(
    camera.y,
    targetY,
    dt * 5
  );
}

function beginCamera() {
  const halfW = viewport.width / 2;
  const halfH = viewport.height / 2;

  let x = camera.x - halfW;
  let y = camera.y - halfH;

  x = clamp(
    x,
    0,
    world.width - viewport.width
  );

  y = clamp(
    y,
    0,
    world.height - viewport.height
  );

  ctx.translate(
    -x + camera.shake,
    -y + camera.shake
  );
}

/* =========================================================
   WORLD DRAWING
========================================================= */

function drawBackground() {
  ctx.fillStyle = "#11171b";
  ctx.fillRect(
    0,
    0,
    world.width,
    world.height
  );

  // Tile floor.
  const tile = 45;

  for (
    let x = 0;
    x < world.width;
    x += tile
  ) {
    for (
      let y = 0;
      y < world.height;
      y += tile
    ) {
      ctx.strokeStyle =
        "rgba(160,165,160,0.035)";

      ctx.strokeRect(
        x,
        y,
        tile,
        tile
      );
    }
  }

  // Cracks.
  ctx.strokeStyle =
    "rgba(205,190,170,0.13)";

  ctx.lineWidth = 1;

  for (const mark of floorMarks) {
    ctx.save();

    ctx.translate(
      mark.x,
      mark.y
    );

    ctx.rotate(
      mark.rotation
    );

    ctx.beginPath();

    ctx.moveTo(
      -mark.size,
      0
    );

    ctx.lineTo(
      -mark.size * 0.25,
      -4
    );

    ctx.lineTo(
      0,
      5
    );

    ctx.lineTo(
      mark.size * 0.55,
      -5
    );

    ctx.lineTo(
      mark.size,
      2
    );

    ctx.stroke();

    ctx.restore();
  }

  // Room labels.
  drawRoomLabel(
    95,
    70,
    level === 1
      ? "ENTRANCE"
      : "DAMAGED HALLWAY"
  );

  if (level === 2) {
    drawRoomLabel(
      430,
      70,
      "BROKEN OFFICE"
    );

    drawRoomLabel(
      430,
      320,
      "COLLAPSED ROOM"
    );

    drawRoomLabel(
      820,
      750,
      "STORAGE"
    );

    drawRoomLabel(
      1190,
      70,
      "STAIR AREA"
    );

    drawRoomLabel(
      1570,
      70,
      "EMERGENCY EXIT"
    );
  }
}

function drawRoomLabel(x, y, text) {
  ctx.save();

  ctx.fillStyle =
    "rgba(255,255,255,0.16)";

  ctx.font =
    "bold 9px Arial";

  ctx.letterSpacing = "2px";

  ctx.fillText(
    text,
    x,
    y
  );

  ctx.restore();
}

function drawWalls() {
  for (const wall of walls) {
    ctx.fillStyle = "#242b2e";
    ctx.fillRect(
      wall.x,
      wall.y,
      wall.w,
      wall.h
    );

    ctx.strokeStyle =
      "rgba(210,215,215,0.16)";

    ctx.strokeRect(
      wall.x,
      wall.y,
      wall.w,
      wall.h
    );

    if (wall.w > 100) {
      ctx.fillStyle =
        "rgba(255,255,255,0.04)";

      for (
        let x = wall.x + 15;
        x < wall.x + wall.w;
        x += 35
      ) {
        ctx.fillRect(
          x,
          wall.y + 4,
          2,
          wall.h - 8
        );
      }
    }
  }
}

function drawObstacles() {
  for (const o of obstacles) {
    ctx.save();

    if (
      o.type.includes("rubble") ||
      o.type.includes("collapsed")
    ) {
      ctx.fillStyle = "#514d49";

      for (let i = 0; i < 6; i++) {
        const x =
          o.x + rand(0, o.w);

        const y =
          o.y + rand(0, o.h);

        const size =
          rand(10, 25);

        ctx.fillRect(
          x,
          y,
          size,
          size * 0.7
        );
      }
    } else {
      ctx.fillStyle =
        o.type.includes("desk")
          ? "#433b34"
          : "#3d4241";

      ctx.fillRect(
        o.x,
        o.y,
        o.w,
        o.h
      );

      ctx.strokeStyle =
        "rgba(255,255,255,0.1)";

      ctx.strokeRect(
        o.x,
        o.y,
        o.w,
        o.h
      );
    }

    ctx.restore();
  }
}

function drawEmergencyExit() {
  const exitX =
    level === 1
      ? world.width - 90
      : world.width - 105;

  const exitY =
    level === 1
      ? world.height - 110
      : world.height - 140;

  ctx.save();

  ctx.fillStyle =
    "rgba(70,200,130,0.08)";

  ctx.fillRect(
    exitX - 35,
    exitY - 45,
    70,
    90
  );

  ctx.strokeStyle =
    "#66e09a";

  ctx.lineWidth = 2;

  ctx.strokeRect(
    exitX - 25,
    exitY - 38,
    50,
    76
  );

  ctx.fillStyle =
    "#66e09a";

  ctx.font =
    "bold 9px Arial";

  ctx.textAlign = "center";

  ctx.fillText(
    "EXIT",
    exitX,
    exitY - 49
  );

  ctx.fillRect(
    exitX + 13,
    exitY - 3,
    5,
    5
  );

  ctx.restore();
}

function isAtExit() {
  const exitX =
    level === 1
      ? world.width - 90
      : world.width - 105;

  const exitY =
    level === 1
      ? world.height - 110
      : world.height - 140;

  return (
    distance(
      player.x,
      player.y,
      exitX,
      exitY
    ) < 55
  );
}

/* =========================================================
   PLAYER DRAW
========================================================= */

function drawPlayer() {
  ctx.save();

  const bob = player.bob;

  // Shadow.
  ctx.fillStyle =
    "rgba(0,0,0,0.4)";

  ctx.beginPath();

  ctx.ellipse(
    player.x,
    player.y + 14,
    17,
    6,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.translate(
    player.x,
    player.y + bob
  );

  // Legs.
  ctx.strokeStyle = "#171b1c";
  ctx.lineWidth = 5;

  ctx.beginPath();

  ctx.moveTo(-5, 8);
  ctx.lineTo(-6, 18);

  ctx.moveTo(5, 8);
  ctx.lineTo(6, 18);

  ctx.stroke();

  // Body.
  ctx.fillStyle = "#273d39";

  ctx.fillRect(
    -10,
    -8,
    20,
    19
  );

  // Reflective strips.
  ctx.fillStyle = "#e2b34e";

  ctx.fillRect(
    -10,
    -3,
    20,
    3
  );

  ctx.fillRect(
    -10,
    5,
    20,
    2
  );

  // Arms.
  ctx.strokeStyle = "#d39a72";
  ctx.lineWidth = 4;

  ctx.beginPath();

  ctx.moveTo(-9, -3);
  ctx.lineTo(-16, 6);

  ctx.moveTo(9, -3);
  ctx.lineTo(16, 6);

  ctx.stroke();

  // Head.
  ctx.fillStyle = "#c88e68";

  ctx.beginPath();

  ctx.arc(
    0,
    -15,
    7,
    0,
    Math.PI * 2
  );

  ctx.fill();

  // Helmet.
  ctx.fillStyle = "#d09b42";

  ctx.beginPath();

  ctx.arc(
    0,
    -17,
    9,
    Math.PI,
    Math.PI * 2
  );

  ctx.fill();

  ctx.fillRect(
    -10,
    -17,
    20,
    3
  );

  // Radio.
  ctx.fillStyle = "#1b2324";

  ctx.fillRect(
    10,
    -4,
    5,
    8
  );

  // Flashlight.
  if (flashlightOn) {
    ctx.fillStyle = "#f4e6b4";

    if (player.facing === "right") {
      ctx.fillRect(14, 4, 8, 4);
    } else if (player.facing === "left") {
      ctx.fillRect(-22, 4, 8, 4);
    } else if (player.facing === "down") {
      ctx.fillRect(4, 13, 4, 8);
    } else {
      ctx.fillRect(4, -24, 4, 8);
    }
  }

  ctx.restore();
}

/* =========================================================
   VISIBILITY DARKNESS
========================================================= */

function drawVisibilityOverlay() {
  const alpha =
    flashlightOn
      ? 0.58 + (100 - visibility) * 0.002
      : 0.7 + (100 - visibility) * 0.002;

  ctx.save();

  /*
    Dark world overlay.
    A radial gradient around the officer leaves the
    flashlight region readable while the HUD remains
    outside the canvas.
  */

  ctx.fillStyle =
    `rgba(0,4,8,${clamp(alpha, 0.5, 0.8)})`;

  ctx.fillRect(
    0,
    0,
    world.width,
    world.height
  );

  if (flashlightOn) {
    const angle =
      player.facing === "right"
        ? 0
        : player.facing === "down"
          ? Math.PI / 2
          : player.facing === "left"
            ? Math.PI
            : -Math.PI / 2;

    const gradient =
      ctx.createRadialGradient(
        player.x,
        player.y,
        20,
        player.x,
        player.y,
        310
      );

    gradient.addColorStop(
      0,
      "rgba(255,255,220,0.18)"
    );

    gradient.addColorStop(
      0.35,
      "rgba(255,245,205,0.10)"
    );

    gradient.addColorStop(
      1,
      "rgba(255,245,205,0)"
    );

    ctx.globalCompositeOperation =
      "destination-out";

    ctx.fillStyle = gradient;

    ctx.beginPath();

    ctx.moveTo(
      player.x,
      player.y
    );

    ctx.arc(
      player.x,
      player.y,
      310,
      angle - Math.PI * 0.38,
      angle + Math.PI * 0.38
    );

    ctx.closePath();

    ctx.fill();

    ctx.globalCompositeOperation =
      "source-over";

    /*
      Restore a subtle warm flashlight cone.
    */
    ctx.save();

    ctx.fillStyle = gradient;

    ctx.beginPath();

    ctx.moveTo(
      player.x,
      player.y
    );

    ctx.arc(
      player.x,
      player.y,
      310,
      angle - Math.PI * 0.38,
      angle + Math.PI * 0.38
    );

    ctx.closePath();

    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

/* =========================================================
   SCORE POPUPS
========================================================= */

function updateScorePopups(dt) {
  for (let i = scorePopups.length - 1; i >= 0; i--) {
    const p = scorePopups[i];

    p.life -= dt;
    p.y -= 20 * dt;

    if (p.life <= 0) {
      scorePopups.splice(i, 1);
    }
  }
}

function drawScorePopups() {
  for (const p of scorePopups) {
    ctx.save();

    ctx.globalAlpha =
      clamp(p.life, 0, 1);

    ctx.fillStyle =
      "#ffd08a";

    ctx.font =
      "bold 12px Arial";

    ctx.textAlign =
      "center";

    ctx.fillText(
      `+${p.amount}`,
      p.x,
      p.y
    );

    ctx.font =
      "8px Arial";

    ctx.fillStyle =
      "#a9b5ba";

    ctx.fillText(
      p.reason,
      p.x,
      p.y + 12
    );

    ctx.restore();
  }
}

/* =========================================================
   MISSION FLOW
========================================================= */

function startMission(levelNumber = 1) {
  resetWorld(levelNumber);

  score = 0;
  levelScore = 0;

  missionStartTime =
    performance.now();

  remainingTime =
    LEVEL_CONFIG[level].timer;

  missionState = "active";

  elapsedTotal = 0;

  earthquakeSystem.active = false;
  earthquakeSystem.elapsed = 0;
  earthquakeSystem.nextAt =
    level === 1 ? 7 : 5;

  ui.startOverlay.classList.add("hidden");
  ui.transitionOverlay.classList.add("hidden");
  ui.resultOverlay.classList.add("hidden");

  addComms(
    level === 1
      ? "EMERGENCY COMMUNICATIONS ONLINE"
      : "CRITICAL ZONE RESPONSE ACTIVE"
  );

  setObjective(
    level === 1
      ? "LOCATE 3 SURVIVORS"
      : "SEARCH THE CRITICAL ZONE"
  );
}

function finishLevel1() {
  missionState = "complete";

  const rescued =
    survivors.filter(
      (s) => s.rescued
    ).length;

  const efficiency =
    remainingTime /
    LEVEL_CONFIG[1].timer;

  let grade =
    rescued === 3 && efficiency > 0.5
      ? "S"
      : rescued === 3 && efficiency > 0.3
        ? "A"
        : rescued >= 2
          ? "B"
          : "C";

  addScore(
    1000,
    "SAFE EVACUATION"
  );

  level1Result = {
    score,
    rescued,
    remainingTime,
    grade
  };

  showResult(
    "MISSION COMPLETE",
    "MISSION 01 COMPLETE",
    `${rescued} / ${survivors.length}`,
    score,
    remainingTime,
    grade,
    "All required survivors were evacuated. Emergency command is issuing a new alert."
  );

  ui.continueButton.textContent =
    "CONTINUE TO LEVEL 2";
}

function finishLevel2() {
  missionState = "complete";

  const rescued =
    survivors.filter(
      (s) => s.rescued
    ).length;

  if (rescued === survivors.length) {
    addScore(
      1000,
      "SAFE EVACUATION"
    );
  }

  const efficiency =
    remainingTime /
    LEVEL_CONFIG[2].timer;

  const grade =
    rescued === 3 && efficiency > 0.45
      ? "S"
      : rescued === 3 && efficiency > 0.25
        ? "A"
        : rescued >= 2
          ? "B"
          : "C";

  showResult(
    "CRITICAL ZONE COMPLETE",
    "LEVEL 2 COMPLETE",
    `${rescued} / ${survivors.length}`,
    score,
    remainingTime,
    grade,
    "Critical Zone response successful. The rescue team has secured the evacuation route."
  );

  ui.continueButton.textContent =
    "RESTART RUN";
}

function loseMission() {
  missionState = "lost";

  addComms("MISSION ABORTED — TIME EXPIRED");

  showResult(
    "TIME EXPIRED",
    "MISSION FAILED",
    `${survivors.filter((s) => s.rescued).length} / ${survivors.length}`,
    score,
    0,
    "C",
    "The emergency response window has expired."
  );

  ui.continueButton.textContent =
    "RETRY LEVEL";
}

function showResult(
  kicker,
  title,
  survivorsText,
  finalScore,
  time,
  grade,
  message
) {
  ui.resultKicker.textContent =
    kicker;

  ui.resultTitle.textContent =
    title;

  ui.resultSurvivors.textContent =
    survivorsText;

  ui.resultScore.textContent =
    Math.floor(finalScore).toLocaleString();

  ui.resultTime.textContent =
    formatTime(time);

  ui.resultGrade.textContent =
    grade;

  ui.resultMessage.textContent =
    message;

  ui.resultOverlay.classList.remove("hidden");
}

/* =========================================================
   LEVEL 2 TRANSITION
========================================================= */

function showLevel2Transition() {
  ui.resultOverlay.classList.add("hidden");
  ui.transitionOverlay.classList.remove("hidden");
  missionState = "transition";
}

function beginLevel2() {
  /*
    Preserve Level 1 score.
    Level 2 timer and survivors are completely reset.
  */
  const preservedScore =
    level1Result
      ? level1Result.score
      : score;

  resetWorld(2);

  score = preservedScore;
  levelScore = 0;

  remainingTime =
    LEVEL_CONFIG[2].timer;

  missionStartTime =
    performance.now();

  missionState = "active";

  earthquakeSystem.nextAt = 4;

  ui.transitionOverlay.classList.add("hidden");

  addComms(
    "LEVEL 2 — CRITICAL ZONE ACTIVE"
  );

  setObjective(
    "LOCATE 3 SURVIVORS — USE AVAILABLE ROUTES"
  );
}

function replayLevel1() {
  level1Result = null;
  startMission(1);
}

/* =========================================================
   UPDATE MISSION
========================================================= */

function updateMissionTimer() {
  if (missionState !== "active") {
    return;
  }

  const elapsed =
    (performance.now() -
      missionStartTime) /
    1000;

  remainingTime =
    Math.max(
      0,
      LEVEL_CONFIG[level].timer -
        elapsed
    );

  if (
    remainingTime <= 30 &&
    remainingTime > 15
  ) {
    ui.status.textContent =
      "WARNING";
  }

  if (
    remainingTime <= 15 &&
    remainingTime > 5
  ) {
    ui.status.textContent =
      "URGENT";
  }

  if (remainingTime <= 5) {
    ui.status.textContent =
      "CRITICAL";
  }

  if (remainingTime <= 0) {
    loseMission();
  }
}

function checkMissionCompletion() {
  if (missionState !== "active") {
    return;
  }

  const allRescued =
    survivors.length > 0 &&
    survivors.every(
      (s) => s.rescued
    );

  if (
    allRescued &&
    isAtExit()
  ) {
    if (level === 1) {
      finishLevel1();
    } else {
      finishLevel2();
    }
  }
}

/* =========================================================
   MAIN UPDATE
========================================================= */

function update(dt) {
  elapsedTotal += dt;

  updateWarningUI(
    performance.now()
  );

  if (missionState !== "active") {
    updateParticles(dt);
    return;
  }

  updateMissionTimer();

  if (missionState !== "active") {
    return;
  }

  updatePlayer(dt);

  updateEarthquake(dt);

  updateDynamicStructures(dt);

  updateDebris(dt);

  HazardManager.update(dt);

  updateSmoke(dt);

  updateSurvivors();

  updateCamera(dt);

  updateParticles(dt);

  updateScorePopups(dt);

  updateHUD();

  checkMissionCompletion();
}

/* =========================================================
   DRAW
========================================================= */

function draw() {
  ctx.clearRect(
    0,
    0,
    viewport.width,
    viewport.height
  );

  ctx.save();

  beginCamera();

  drawBackground();

  drawWalls();

  drawObstacles();

  drawDynamicStructures();

  HazardManager.draw();

  drawDebris();

  drawEmergencyExit();

  drawSurvivors();

  drawPlayer();

  drawParticles();

  drawFlashlight();

  drawSmoke();

  drawVisibilityOverlay();

  drawScorePopups();

  ctx.restore();
}

/* =========================================================
   LOOP
========================================================= */

function gameLoop(now) {
  const dt = clamp(
    (now - lastTime) / 1000,
    0,
    0.033
  );

  lastTime = now;

  update(dt);
  draw();

  requestAnimationFrame(
    gameLoop
  );
}

/* =========================================================
   BUTTON EVENTS
========================================================= */

startButton.addEventListener(
  "click",
  () => {
    startMission(1);
  }
);

beginLevel2Button.addEventListener(
  "click",
  () => {
    beginLevel2();
  }
);

replayLevel1Button.addEventListener(
  "click",
  () => {
    replayLevel1();
  }
);

continueButton.addEventListener(
  "click",
  () => {
    if (
      level === 1 &&
      level1Result
    ) {
      showLevel2Transition();
    } else {
      startMission(level);
    }
  }
);

restartButton.addEventListener(
  "click",
  () => {
    startMission(1);
  }
);

/* =========================================================
   INITIALIZE
========================================================= */

resetWorld(1);
updateHUD();

requestAnimationFrame(
  gameLoop
);
"use strict";

/* =========================================================
   QUAKE RESCUE — PHASE 20 + PHASE 21
   Complete standalone Level 2 implementation.
   No external libraries or assets.
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
    timer: document.getElementById("timer"),
    score: document.getElementById("score"),
    level: document.getElementById("levelValue"),
    missionStatus: document.getElementById("missionStatus"),
    statusLight: document.getElementById("statusLight"),

    stabilityText: document.getElementById("stabilityText"),
    stabilityBar: document.getElementById("stabilityBar"),
    playerStatus: document.getElementById("playerStatus"),

    flashlightState: document.getElementById("flashlightState"),
    visibilityValue: document.getElementById("visibilityValue"),

    rescuedCount: document.getElementById("rescuedCount"),
    survivorList: document.getElementById("survivorList"),

    alertBanner: document.getElementById("alertBanner"),
    objectiveText: document.getElementById("objectiveText"),
    interactionPrompt: document.getElementById("interactionPrompt"),
    mechanismPrompt: document.getElementById("mechanismPrompt"),

    rescueProgress: document.getElementById("rescueProgress"),
    rescueName: document.getElementById("rescueName"),
    rescueProgressBar: document.getElementById("rescueProgressBar"),

    commsText: document.getElementById("commsText"),

    startOverlay: document.getElementById("startOverlay"),
    transitionOverlay: document.getElementById("transitionOverlay"),
    transitionTitle: document.getElementById("transitionTitle"),
    transitionSubtitle: document.getElementById("transitionSubtitle"),

    lossOverlay: document.getElementById("lossOverlay"),
    lossTitle: document.getElementById("lossTitle"),
    lossMessage: document.getElementById("lossMessage"),

    successOverlay: document.getElementById("successOverlay"),
    finalScore: document.getElementById("finalScore"),
    finalTime: document.getElementById("finalTime"),
    finalGrade: document.getElementById("finalGrade")
};

const keys = {};
const DPR_LIMIT = 2;

window.addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;

    if (
        ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "e", "f"]
            .includes(e.key.toLowerCase())
    ) {
        e.preventDefault();
    }

    if (
        e.key.toLowerCase() === "f" &&
        !e.repeat &&
        game.state === "active"
    ) {
        player.flashlight = !player.flashlight;
        updateHUD();
    }
});

window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

const game = {
    state: "ready",
    width: 0,
    height: 0,

    world: {
        width: 1900,
        height: 1200
    },

    camera: {
        x: 0,
        y: 0,
        shakeX: 0,
        shakeY: 0
    },

    score: 0,
    level1Score: 0,

    missionStartTime: 0,
    remainingTime: 72,

    stability: 100,

    rescueCount: 0,
    detectedCount: 0,

    combo: 0,
    lastRescueTime: 0,

    elapsed: 0,

    dust: [],
    sparks: [],
    particles: [],

    commsTimer: 0,
    alertTimer: 0,

    visibility: {
        smokeDensity: 0,
        effectiveRange: 350
    }
};


/* =========================================================
   PLAYER
========================================================= */

const player = {
    x: 170,
    y: 580,

    width: 26,
    height: 34,

    speed: 205,

    vx: 0,
    vy: 0,

    facing: "right",
    walkTime: 0,
    moving: false,

    flashlight: true
};


/* =========================================================
   WORLD STRUCTURE
========================================================= */

const walls = [
    // Outer boundary
    { x: 0, y: 0, w: 1900, h: 35, type: "wall" },
    { x: 0, y: 1165, w: 1900, h: 35, type: "wall" },
    { x: 0, y: 0, w: 35, h: 1200, type: "wall" },
    { x: 1865, y: 0, w: 35, h: 1200, type: "wall" },

    // Main horizontal structures
    { x: 35, y: 250, w: 470, h: 28, type: "wall" },
    { x: 620, y: 250, w: 410, h: 28, type: "wall" },
    { x: 1120, y: 250, w: 745, h: 28, type: "wall" },

    { x: 35, y: 820, w: 430, h: 28, type: "wall" },
    { x: 580, y: 820, w: 490, h: 28, type: "wall" },
    { x: 1190, y: 820, w: 675, h: 28, type: "wall" },

    // Vertical structures
    { x: 505, y: 35, w: 28, h: 215, type: "wall" },
    { x: 505, y: 400, w: 28, h: 420, type: "wall" },

    { x: 1030, y: 35, w: 28, h: 215, type: "wall" },
    { x: 1030, y: 315, w: 28, h: 505, type: "wall" },

    { x: 1180, y: 35, w: 28, h: 180, type: "wall" },
    { x: 1180, y: 355, w: 28, h: 465, type: "wall" },

    { x: 1450, y: 35, w: 28, h: 190, type: "wall" },
    { x: 1450, y: 360, w: 28, h: 460, type: "wall" },

    // Central damaged-room walls
    { x: 690, y: 420, w: 300, h: 24, type: "wall" },
    { x: 690, y: 650, w: 300, h: 24, type: "wall" },

    // Broken office
    { x: 1330, y: 430, w: 300, h: 24, type: "wall" },
    { x: 1330, y: 680, w: 300, h: 24, type: "wall" }
];


/* =========================================================
   FURNITURE / OBSTACLES
========================================================= */

const furniture = [
    { x: 120, y: 365, w: 95, h: 48, type: "desk" },
    { x: 265, y: 430, w: 70, h: 55, type: "cabinet" },

    { x: 735, y: 480, w: 85, h: 50, type: "desk" },
    { x: 855, y: 555, w: 70, h: 45, type: "cabinet" },

    { x: 1270, y: 370, w: 85, h: 45, type: "desk" },
    { x: 1530, y: 505, w: 75, h: 60, type: "cabinet" },

    { x: 1360, y: 730, w: 90, h: 38, type: "desk" }
];


/* =========================================================
   SHIFTING STRUCTURES — PHASE 16
========================================================= */

const shiftingStructures = [
    {
        id: "SHIFT-A",
        x: 560,
        y: 320,
        w: 42,
        h: 180,
        phase: "idle",
        progress: 0,
        startAt: 13,
        duration: 2.5,
        offsetX: 0,
        offsetY: 0,
        targetX: 75,
        targetY: 0
    },

    {
        id: "SHIFT-B",
        x: 1085,
        y: 700,
        w: 70,
        h: 38,
        phase: "idle",
        progress: 0,
        startAt: 31,
        duration: 3,
        offsetX: 0,
        offsetY: 0,
        targetX: -75,
        targetY: 0
    },

    {
        id: "SHIFT-C",
        x: 1650,
        y: 300,
        w: 130,
        h: 35,
        phase: "idle",
        progress: 0,
        startAt: 49,
        duration: 2.8,
        offsetX: 0,
        offsetY: 0,
        targetX: 0,
        targetY: 70
    }
];


/* =========================================================
   SURVIVORS — PHASE 21
========================================================= */

const survivors = [
    {
        id: "S-01",
        name: "MAYA",
        x: 335,
        y: 600,
        radius: 20,

        condition: "NORMAL RESCUE",

        type: "normal",

        detected: false,
        rescued: false,

        rescueDuration: 2000,

        visualColor: "#64dfff"
    },

    {
        id: "S-02",
        name: "ARUN",
        x: 650,
        y: 565,
        radius: 20,

        condition: "APPROACH FROM EAST",

        type: "directional",

        requiredDirection: "right",

        detected: false,
        rescued: false,

        rescueDuration: 2300,

        visualColor: "#ffc266"
    },

    {
        id: "S-03",
        name: "NILA",
        x: 830,
        y: 560,
        radius: 20,

        condition: "SMOKE-FILLED ROOM",

        type: "smoke",

        detected: false,
        rescued: false,

        rescueDuration: 2500,

        visualColor: "#d19cff"
    },

    {
        id: "S-04",
        name: "ROHAN",
        x: 1390,
        y: 560,
        radius: 20,

        condition: "ACTIVATE EMERGENCY MECHANISM",

        type: "mechanism",

        mechanismRequired: true,
        mechanismActive: false,

        detected: false,
        rescued: false,

        rescueDuration: 2800,

        visualColor: "#54e58a"
    },

    {
        id: "S-05",
        name: "DEV",
        x: 1700,
        y: 1030,
        radius: 20,

        condition: "HIGH INSTABILITY • LONG RESCUE",

        type: "unstable",

        detected: false,
        rescued: false,

        rescueDuration: 4200,

        visualColor: "#ff6254"
    }
];


/* =========================================================
   SMOKE ZONES
========================================================= */

const smokeZones = [
    {
        x: 720,
        y: 440,
        w: 250,
        h: 205,
        density: 0.65,
        drift: 0
    },

    {
        x: 1260,
        y: 430,
        w: 350,
        h: 240,
        density: 0.25,
        drift: 0
    }
];


/* =========================================================
   FIRE ZONES
========================================================= */

const fireZones = [
    {
        x: 155,
        y: 700,
        r: 35
    },

    {
        x: 1480,
        y: 350,
        r: 32
    }
];


/* =========================================================
   UNSTABLE FLOOR ZONES
========================================================= */

const unstableFloors = [
    {
        x: 1500,
        y: 900,
        w: 260,
        h: 180
    },

    {
        x: 600,
        y: 900,
        w: 300,
        h: 130
    }
];


/* =========================================================
   EMERGENCY MECHANISM
========================================================= */

const emergencyMechanism = {
    x: 1260,
    y: 740,
    r: 25,

    active: false,
    progress: 0,
    duration: 1600
};


/* =========================================================
   CONTROLLED AFTERSHOCK MANAGER — PHASE 20
========================================================= */

class AftershockManager {

    constructor() {

        this.events = [
            {
                id: "AS-01",
                start: 8,
                warning: 2.5,
                quake: 1.8,
                recovery: 2.2,
                intensity: 0.32
            },

            {
                id: "AS-02",
                start: 22,
                warning: 2.8,
                quake: 2.1,
                recovery: 2.5,
                intensity: 0.46
            },

            {
                id: "AS-03",
                start: 37,
                warning: 3.0,
                quake: 2.4,
                recovery: 2.8,
                intensity: 0.60
            },

            {
                id: "AS-04",
                start: 53,
                warning: 3.2,
                quake: 2.8,
                recovery: 3.0,
                intensity: 0.76
            },

            {
                id: "AS-05",
                start: 65,
                warning: 3.4,
                quake: 3.0,
                recovery: 3.2,
                intensity: 0.90
            }
        ];

        this.index = 0;
        this.phase = "idle";
        this.timer = 0;

        this.current = null;

        this.totalIntensity = 0;
        this.completed = 0;
    }

    update(dt) {

        if (this.index >= this.events.length) {
            return;
        }

        const event = this.events[this.index];

        if (game.elapsed < event.start) {
            return;
        }

        if (this.phase === "idle") {

            this.current = event;
            this.phase = "warning";
            this.timer = 0;

            showAlert(
                "MAJOR AFTERSHOCK INCOMING",
                "warning"
            );

            setComms(
                "MAJOR AFTERSHOCK INCOMING"
            );

            return;
        }

        this.timer += dt;

        if (this.phase === "warning") {

            if (this.timer >= event.warning) {

                this.phase = "quake";
                this.timer = 0;

                showAlert(
                    "AFTERSHOCK — TAKE COVER",
                    "danger"
                );

                setComms(
                    "STRUCTURAL MOVEMENT DETECTED"
                );
            }

            return;
        }

        if (this.phase === "quake") {

            this.applyEarthquakeEffects(dt, event);

            if (this.timer >= event.quake) {

                this.phase = "recovery";
                this.timer = 0;

                showAlert(
                    "AFTERSHOCK SUBSIDING",
                    "warning"
                );

                setComms(
                    "AFTERSHOCK SUBSIDING"
                );
            }

            return;
        }

        if (this.phase === "recovery") {

            this.applyRecovery(dt, event);

            if (this.timer >= event.recovery) {

                this.completed++;

                this.totalIntensity += event.intensity;

                this.index++;

                this.phase = "idle";
                this.timer = 0;
                this.current = null;

                setComms(
                    "STRUCTURAL STABILITY: " +
                    Math.max(
                        15,
                        Math.round(100 - this.totalIntensity * 17)
                    ) +
                    "%"
                );
            }
        }
    }

    applyEarthquakeEffects(dt, event) {

        const intensity = event.intensity;

        const shake = 3 + intensity * 12;

        game.camera.shakeX =
            (Math.random() - 0.5) * shake;

        game.camera.shakeY =
            (Math.random() - 0.5) * shake;

        game.stability -= dt * intensity * 1.6;

        if (game.stability < 1) {
            game.stability = 1;
        }

        /*
         * Controlled debris movement.
         * These movements are small and deterministic.
         */
        for (let i = 0; i < furniture.length; i++) {

            const item = furniture[i];

            const influence =
                Math.sin(
                    game.elapsed * 9 + i * 1.7
                ) *
                intensity *
                1.8;

            item.shakeX = influence;
            item.shakeY =
                Math.cos(
                    game.elapsed * 8 + i
                ) *
                intensity;
        }

        /*
         * Structural movement.
         */
        for (const structure of shiftingStructures) {

            const wobble =
                Math.sin(
                    game.elapsed * 11 +
                    structure.x
                ) *
                intensity *
                2.5;

            structure.offsetX = wobble;
            structure.offsetY = wobble * 0.4;
        }

        spawnDust(
            player.x +
            (Math.random() - 0.5) * 500,

            player.y +
            (Math.random() - 0.5) * 400,

            1 + Math.floor(intensity * 3)
        );

        if (Math.random() < 0.18) {
            spawnDust(
                player.x,
                player.y,
                2
            );
        }
    }

    applyRecovery(dt, event) {

        const fade =
            Math.max(
                0,
                1 - this.timer / event.recovery
            );

        game.camera.shakeX *= fade;
        game.camera.shakeY *= fade;

        for (const item of furniture) {

            item.shakeX *= fade;
            item.shakeY *= fade;
        }

        for (const structure of shiftingStructures) {

            structure.offsetX *= fade;
            structure.offsetY *= fade;
        }
    }

    getIntensity() {

        if (!this.current) {
            return 0;
        }

        if (this.phase === "warning") {
            return this.current.intensity * 0.25;
        }

        if (this.phase === "quake") {
            return this.current.intensity;
        }

        return this.current.intensity * 0.35;
    }
}


/* =========================================================
   HAZARD MANAGER — PHASE 18
========================================================= */

class HazardManager {

    constructor() {

        this.electricPanels = [
            {
                x: 440,
                y: 305,
                w: 55,
                h: 70
            },

            {
                x: 1160,
                y: 300,
                w: 55,
                h: 70
            }
        ];

        this.ceilingSections = [
            {
                x: 760,
                y: 315,
                w: 150,
                h: 42
            },

            {
                x: 1510,
                y: 285,
                w: 170,
                h: 42
            }
        ];

        this.sparks = [];
        this.debris = [];

        this.generateDebris();
    }

    generateDebris() {

        this.debris = [
            {
                x: 400,
                y: 330,
                w: 55,
                h: 28,
                type: "small",
                damage: 4
            },

            {
                x: 975,
                y: 330,
                w: 70,
                h: 36,
                type: "medium",
                damage: 7
            },

            {
                x: 1080,
                y: 880,
                w: 100,
                h: 55,
                type: "large",
                damage: 12
            },

            {
                x: 1630,
                y: 840,
                w: 125,
                h: 60,
                type: "large",
                damage: 14
            }
        ];
    }

    update(dt) {

        /*
         * Electrical sparks.
         */
        for (const panel of this.electricPanels) {

            if (
                Math.random() <
                dt * 1.2
            ) {
                this.sparks.push({
                    x:
                        panel.x +
                        Math.random() *
                        panel.w,

                    y:
                        panel.y +
                        Math.random() *
                        panel.h,

                    life: 0.18 +
                        Math.random() * 0.25
                });
            }
        }

        for (let i = this.sparks.length - 1; i >= 0; i--) {

            this.sparks[i].life -= dt;

            if (this.sparks[i].life <= 0) {
                this.sparks.splice(i, 1);
            }
        }

        /*
         * Smoke movement.
         */
        for (const zone of smokeZones) {

            zone.drift += dt * 0.3;

            zone.offsetX =
                Math.sin(zone.drift) * 8;

            zone.offsetY =
                Math.cos(zone.drift * 0.7) * 5;
        }

        /*
         * Player hazard effects.
         */
        this.applyPlayerHazards(dt);
    }

    applyPlayerHazards(dt) {

        const p = getPlayerRect();

        /*
         * Fire.
         */
        for (const fire of fireZones) {

            const d =
                Math.hypot(
                    player.x - fire.x,
                    player.y - fire.y
                );

            if (d < fire.r + 12) {

                game.stability -=
                    dt * 4.5;

                setComms(
                    "FIRE HAZARD — MOVE AWAY"
                );
            }
        }

        /*
         * Unstable floors slow the player.
         * Movement speed itself is adjusted in player update.
         */
        /*
         * Electrical panels create temporary danger zones.
         */
        for (const panel of this.electricPanels) {

            const expanded = {
                x: panel.x - 10,
                y: panel.y - 10,
                w: panel.w + 20,
                h: panel.h + 20
            };

            if (rectCircleOverlap(expanded, player)) {

                game.stability -=
                    dt * 2.2;
            }
        }

        /*
         * Debris damages stability but does not kill instantly.
         */
        for (const d of this.debris) {

            const shifted = {
                x: d.x,
                y: d.y,
                w: d.w,
                h: d.h
            };

            if (
                circleRectCollision(
                    player,
                    shifted
                )
            ) {

                game.stability -=
                    dt * d.damage * 0.55;
            }
        }
    }

    getSmokeDensityAt(x, y) {

        let density = 0;

        for (const zone of smokeZones) {

            const zx =
                zone.x +
                (zone.offsetX || 0);

            const zy =
                zone.y +
                (zone.offsetY || 0);

            if (
                x >= zx &&
                x <= zx + zone.w &&
                y >= zy &&
                y <= zy + zone.h
            ) {
                density =
                    Math.max(
                        density,
                        zone.density
                    );
            }
        }

        return density;
    }

    isInUnstableFloor(x, y) {

        for (const zone of unstableFloors) {

            if (
                x >= zone.x &&
                x <= zone.x + zone.w &&
                y >= zone.y &&
                y <= zone.y + zone.h
            ) {
                return true;
            }
        }

        return false;
    }

    draw(ctx) {

        /*
         * Fire zones.
         */
        for (const fire of fireZones) {

            const pulse =
                1 +
                Math.sin(game.elapsed * 8) *
                0.08;

            ctx.save();

            ctx.fillStyle =
                "rgba(255,80,30,0.16)";

            ctx.beginPath();

            ctx.arc(
                fire.x,
                fire.y,
                fire.r * 1.35 * pulse,
                0,
                Math.PI * 2
            );

            ctx.fill();

            ctx.strokeStyle =
                "rgba(255,100,40,0.75)";

            ctx.setLineDash([6, 5]);

            ctx.beginPath();

            ctx.arc(
                fire.x,
                fire.y,
                fire.r,
                0,
                Math.PI * 2
            );

            ctx.stroke();

            ctx.setLineDash([]);

            for (let i = 0; i < 4; i++) {

                const fx =
                    fire.x +
                    Math.sin(
                        game.elapsed * 5 + i
                    ) *
                    fire.r *
                    0.4;

                const fy =
                    fire.y -
                    10 -
                    ((game.elapsed * 35 + i * 14) %
                        30);

                ctx.fillStyle =
                    "rgba(255,170,50,0.7)";

                ctx.beginPath();

                ctx.arc(
                    fx,
                    fy,
                    3,
                    0,
                    Math.PI * 2
                );

                ctx.fill();
            }

            ctx.restore();
        }

        /*
         * Smoke.
         */
        for (const zone of smokeZones) {

            const ox =
                zone.offsetX || 0;

            const oy =
                zone.offsetY || 0;

            ctx.save();

            ctx.fillStyle =
                `rgba(135,145,150,${0.16 +
                zone.density * 0.18})`;

            ctx.fillRect(
                zone.x + ox,
                zone.y + oy,
                zone.w,
                zone.h
            );

            for (let i = 0; i < 14; i++) {

                const sx =
                    zone.x +
                    ((i * 47 +
                        game.elapsed * 8) %
                        zone.w);

                const sy =
                    zone.y +
                    ((i * 31 +
                        Math.sin(game.elapsed + i) * 15) %
                        zone.h);

                ctx.fillStyle =
                    `rgba(190,195,198,${0.025 +
                    zone.density * 0.03})`;

                ctx.beginPath();

                ctx.arc(
                    sx,
                    sy,
                    25 + (i % 4) * 7,
                    0,
                    Math.PI * 2
                );

                ctx.fill();
            }

            ctx.strokeStyle =
                "rgba(190,200,205,0.35)";

            ctx.setLineDash([8, 8]);

            ctx.strokeRect(
                zone.x + ox,
                zone.y + oy,
                zone.w,
                zone.h
            );

            ctx.setLineDash([]);

            ctx.fillStyle =
                "rgba(220,225,228,0.6)";

            ctx.font =
                "700 8px Segoe UI";

            ctx.fillText(
                "SMOKE ZONE",
                zone.x + ox + 8,
                zone.y + oy + 15
            );

            ctx.restore();
        }

        /*
         * Unstable floors.
         */
        for (const zone of unstableFloors) {

            ctx.save();

            ctx.fillStyle =
                "rgba(255,80,55,0.055)";

            ctx.fillRect(
                zone.x,
                zone.y,
                zone.w,
                zone.h
            );

            ctx.strokeStyle =
                "rgba(255,95,65,0.42)";

            ctx.setLineDash([9, 8]);

            ctx.strokeRect(
                zone.x,
                zone.y,
                zone.w,
                zone.h
            );

            ctx.setLineDash([]);

            ctx.fillStyle =
                "rgba(255,110,80,0.65)";

            ctx.font =
                "700 8px Segoe UI";

            ctx.fillText(
                "UNSTABLE FLOOR",
                zone.x + 10,
                zone.y + 16
            );

            ctx.restore();
        }

        /*
         * Electrical panels.
         */
        for (const panel of this.electricPanels) {

            ctx.save();

            ctx.fillStyle =
                "#171d21";

            ctx.fillRect(
                panel.x,
                panel.y,
                panel.w,
                panel.h
            );

            ctx.strokeStyle =
                "rgba(255,90,70,0.8)";

            ctx.strokeRect(
                panel.x,
                panel.y,
                panel.w,
                panel.h
            );

            ctx.fillStyle =
                "#ff6254";

            ctx.font =
                "900 7px Segoe UI";

            ctx.fillText(
                "⚡ LIVE PANEL",
                panel.x + 5,
                panel.y + 13
            );

            for (let i = 0; i < 3; i++) {

                ctx.fillStyle =
                    i % 2 === 0
                        ? "#ff6254"
                        : "#ffc266";

                ctx.fillRect(
                    panel.x + 8,
                    panel.y + 22 + i * 13,
                    12,
                    4
                );
            }

            ctx.restore();
        }

        /*
         * Ceiling sections.
         */
        for (const c of this.ceilingSections) {

            ctx.save();

            ctx.fillStyle =
                "rgba(65,70,73,0.9)";

            ctx.fillRect(
                c.x,
                c.y,
                c.w,
                c.h
            );

            ctx.strokeStyle =
                "rgba(255,110,75,0.65)";

            ctx.setLineDash([7, 5]);

            ctx.strokeRect(
                c.x,
                c.y,
                c.w,
                c.h
            );

            ctx.setLineDash([]);

            ctx.fillStyle =
                "rgba(255,120,80,0.65)";

            ctx.font =
                "700 8px Segoe UI";

            ctx.fillText(
                "CEILING DAMAGE",
                c.x + 8,
                c.y + 16
            );

            ctx.restore();
        }

        /*
         * Debris.
         */
        for (const d of this.debris) {

            ctx.save();

            const pulse =
                Math.sin(game.elapsed * 4 + d.x) *
                0.05 +
                0.95;

            ctx.fillStyle =
                d.type === "large"
                    ? "#44484b"
                    : d.type === "medium"
                        ? "#555a5d"
                        : "#686d70";

            ctx.fillRect(
                d.x,
                d.y,
                d.w * pulse,
                d.h * pulse
            );

            ctx.strokeStyle =
                d.type === "large"
                    ? "rgba(255,80,55,0.65)"
                    : "rgba(255,166,66,0.4)";

            ctx.setLineDash([5, 5]);

            ctx.strokeRect(
                d.x - 4,
                d.y - 4,
                d.w + 8,
                d.h + 8
            );

            ctx.setLineDash([]);

            ctx.restore();
        }

        /*
         * Sparks.
         */
        for (const s of this.sparks) {

            ctx.save();

            ctx.strokeStyle =
                `rgba(255,225,130,${Math.min(
                    1,
                    s.life * 5
                )})`;

            ctx.lineWidth = 2;

            ctx.beginPath();

            ctx.moveTo(s.x, s.y);

            ctx.lineTo(
                s.x +
                (Math.random() - 0.5) * 18,

                s.y +
                (Math.random() - 0.5) * 25
            );

            ctx.stroke();

            ctx.restore();
        }
    }
}


/* =========================================================
   CONSTRUCT MANAGERS
========================================================= */

const aftershocks = new AftershockManager();
const hazards = new HazardManager();


/* =========================================================
   RESIZE
========================================================= */

function resizeCanvas() {

    const rect =
        canvas.getBoundingClientRect();

    const dpr =
        Math.min(
            window.devicePixelRatio || 1,
            DPR_LIMIT
        );

    canvas.width =
        Math.floor(rect.width * dpr);

    canvas.height =
        Math.floor(rect.height * dpr);

    game.width = rect.width;
    game.height = rect.height;

    ctx.setTransform(
        dpr,
        0,
        0,
        dpr,
        0,
        0
    );
}

window.addEventListener(
    "resize",
    resizeCanvas
);

resizeCanvas();


/* =========================================================
   START / RESTART
========================================================= */

document.getElementById("startButton")
    .addEventListener("click", startMission);

document.getElementById("restartButton")
    .addEventListener("click", restartMission);

document.getElementById("successRestart")
    .addEventListener("click", restartMission);

function startMission() {

    resetMission();

    game.state = "active";

    ui.startOverlay.classList.add("hidden");

    missionStartTime =
        performance.now();

    game.missionStartTime =
        performance.now();

    setComms(
        "CRITICAL ZONE ACTIVE — FIVE SURVIVORS"
    );

    showAlert(
        "BEGIN LEVEL 2",
        "warning"
    );

    updateHUD();
}

function restartMission() {

    ui.lossOverlay.classList.add("hidden");
    ui.successOverlay.classList.add("hidden");

    resetMission();

    game.state = "active";

    game.missionStartTime =
        performance.now();

    showAlert(
        "LEVEL 2 RESTARTED",
        "warning"
    );

    setComms(
        "SEARCH AND RESCUE RESTARTED"
    );
}

function resetMission() {

    game.score = 0;
    game.remainingTime = 72;
    game.stability = 100;

    game.rescueCount = 0;
    game.detectedCount = 0;

    game.combo = 0;
    game.lastRescueTime = 0;

    game.elapsed = 0;

    player.x = 170;
    player.y = 580;

    player.facing = "right";
    player.flashlight = true;

    aftershocks.index = 0;
    aftershocks.phase = "idle";
    aftershocks.timer = 0;
    aftershocks.current = null;
    aftershocks.completed = 0;
    aftershocks.totalIntensity = 0;

    for (const s of survivors) {

        s.detected = false;
        s.rescued = false;

        if (
            s.type === "mechanism"
        ) {
            s.mechanismActive = false;
        }
    }

    emergencyMechanism.active = false;
    emergencyMechanism.progress = 0;

    for (const structure of shiftingStructures) {

        structure.phase = "idle";
        structure.progress = 0;
        structure.offsetX = 0;
        structure.offsetY = 0;
    }

    for (const furnitureItem of furniture) {

        furnitureItem.shakeX = 0;
        furnitureItem.shakeY = 0;
    }

    game.dust.length = 0;
    game.sparks.length = 0;
    game.particles.length = 0;

    ui.rescueProgress.style.display = "none";

    hideInteractionPrompt();
}


/* =========================================================
   MAIN LOOP
========================================================= */

let lastFrame =
    performance.now();

function loop(now) {

    let dt =
        Math.min(
            0.033,
            (now - lastFrame) / 1000
        );

    lastFrame = now;

    if (game.state === "active") {

        game.elapsed =
            (performance.now() -
                game.missionStartTime) /
            1000;

        game.remainingTime =
            Math.max(
                0,
                72 - game.elapsed
            );

        if (game.remainingTime <= 0) {

            failMission(
                "TIME EXPIRED",
                "The rescue window has closed."
            );

        } else {

            update(dt);
        }
    }

    draw();

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);


/* =========================================================
   UPDATE
========================================================= */

function update(dt) {

    updatePlayer(dt);

    hazards.update(dt);

    aftershocks.update(dt);

    updateShiftingStructures(dt);

    updateSurvivors(dt);

    updateEmergencyMechanism(dt);

    updateRescueInteraction(dt);

    updateDust(dt);

    updateParticles(dt);

    updateVisibility();

    updateCamera();

    updateComms(dt);

    updateHUD();

    checkMissionCompletion();
}


/* =========================================================
   PLAYER
========================================================= */

function updatePlayer(dt) {

    let dx = 0;
    let dy = 0;

    if (
        keys["w"] ||
        keys["arrowup"]
    ) {
        dy -= 1;
    }

    if (
        keys["s"] ||
        keys["arrowdown"]
    ) {
        dy += 1;
    }

    if (
        keys["a"] ||
        keys["arrowleft"]
    ) {
        dx -= 1;
    }

    if (
        keys["d"] ||
        keys["arrowright"]
    ) {
        dx += 1;
    }

    const moving =
        dx !== 0 ||
        dy !== 0;

    player.moving = moving;

    if (moving) {

        const length =
            Math.hypot(dx, dy);

        dx /= length;
        dy /= length;

        player.vx = dx;
        player.vy = dy;

        if (Math.abs(dx) >
            Math.abs(dy)) {

            player.facing =
                dx > 0
                    ? "right"
                    : "left";

        } else {

            player.facing =
                dy > 0
                    ? "down"
                    : "up";
        }

        let speed =
            player.speed;

        /*
         * Unstable floor slows movement.
         */
        if (
            hazards.isInUnstableFloor(
                player.x,
                player.y
            )
        ) {
            speed *= 0.58;
        }

        /*
         * Smoke also slightly reduces movement.
         */
        const smoke =
            hazards.getSmokeDensityAt(
                player.x,
                player.y
            );

        speed *=
            1 -
            smoke * 0.12;

        const moveX =
            dx * speed * dt;

        const moveY =
            dy * speed * dt;

        movePlayerWithCollision(
            moveX,
            moveY
        );

        player.walkTime +=
            dt * 8;
    } else {

        player.vx = 0;
        player.vy = 0;
    }
}


/* =========================================================
   PLAYER COLLISION
========================================================= */

function movePlayerWithCollision(dx, dy) {

    const epsilon = 0.1;

    player.x += dx;

    if (
        isPlayerColliding()
    ) {

        player.x -= dx;

        if (dx > 0) {

            player.x =
                getNearestWallLeft();

        } else if (dx < 0) {

            player.x =
                getNearestWallRight();
        }
    }

    player.y += dy;

    if (
        isPlayerColliding()
    ) {

        player.y -= dy;
    }

    player.x =
        clamp(
            player.x,
            55,
            game.world.width - 55
        );

    player.y =
        clamp(
            player.y,
            55,
            game.world.height - 55
        );

    player.x += epsilon * 0;
}

function getPlayerRect() {

    return {
        x:
            player.x -
            player.width / 2,

        y:
            player.y -
            player.height / 2,

        w:
            player.width,

        h:
            player.height
    };
}

function isPlayerColliding() {

    const p =
        getPlayerRect();

    for (const wall of getAllCollisionRects()) {

        if (
            rectsOverlap(
                p,
                wall
            )
        ) {
            return true;
        }
    }

    return false;
}

function getNearestWallLeft() {

    const p =
        getPlayerRect();

    let result =
        player.x;

    for (const wall of getAllCollisionRects()) {

        if (
            p.y + p.h > wall.y &&
            p.y < wall.y + wall.h
        ) {

            if (
                p.x + p.w > wall.x &&
                p.x < wall.x
            ) {

                result =
                    Math.min(
                        result,
                        wall.x -
                        player.width / 2 -
                        0.5
                    );
            }
        }
    }

    return result;
}

function getNearestWallRight() {

    const p =
        getPlayerRect();

    let result =
        player.x;

    for (const wall of getAllCollisionRects()) {

        if (
            p.y + p.h > wall.y &&
            p.y < wall.y + wall.h
        ) {

            if (
                p.x < wall.x + wall.w &&
                p.x + p.w > wall.x + wall.w
            ) {

                result =
                    Math.max(
                        result,
                        wall.x +
                        wall.w +
                        player.width / 2 +
                        0.5
                    );
            }
        }
    }

    return result;
}

function getAllCollisionRects() {

    const result = [];

    for (const wall of walls) {
        result.push(wall);
    }

    for (const item of furniture) {

        result.push({
            x: item.x +
                (item.shakeX || 0),

            y: item.y +
                (item.shakeY || 0),

            w: item.w,
            h: item.h
        });
    }

    for (const d of hazards.debris) {

        result.push({
            x: d.x,
            y: d.y,
            w: d.w,
            h: d.h
        });
    }

    for (const s of shiftingStructures) {

        result.push({
            x:
                s.x +
                s.offsetX,

            y:
                s.y +
                s.offsetY,

            w: s.w,
            h: s.h
        });
    }

    return result;
}


/* =========================================================
   SHIFTING STRUCTURES
========================================================= */

function updateShiftingStructures(dt) {

    for (const s of shiftingStructures) {

        if (
            s.phase === "idle" &&
            game.elapsed >= s.startAt
        ) {

            s.phase = "warning";
            s.progress = 0;

            showAlert(
                "STRUCTURAL SHIFT DETECTED",
                "warning"
            );

            setComms(
                "ALTERNATE ROUTE OPENING"
            );
        }

        if (
            s.phase === "warning"
        ) {

            s.progress +=
                dt / 1.2;

            const shake =
                Math.sin(
                    game.elapsed * 35
                ) *
                2;

            s.offsetX =
                shake;

            if (
                s.progress >= 1
            ) {

                s.phase = "moving";
                s.progress = 0;
            }
        }

        else if (
            s.phase === "moving"
        ) {

            s.progress +=
                dt / s.duration;

            const t =
                smoothStep(
                    Math.min(
                        1,
                        s.progress
                    )
                );

            s.offsetX =
                s.targetX * t;

            s.offsetY =
                s.targetY * t;

            if (
                s.progress >= 1
            ) {

                s.phase = "done";
                s.progress = 1;
            }
        }
    }
}


/* =========================================================
   SURVIVOR UPDATE
========================================================= */

function updateSurvivors(dt) {

    for (const s of survivors) {

        if (
            s.rescued
        ) {
            continue;
        }

        const distance =
            Math.hypot(
                player.x - s.x,
                player.y - s.y
            );

        const smoke =
            hazards.getSmokeDensityAt(
                s.x,
                s.y
            );

        const detectionRange =
            player.flashlight
                ? game.visibility.effectiveRange
                : 120;

        /*
         * Smoke makes detection harder.
         */
        const adjustedRange =
            detectionRange *
            (1 -
                smoke *
                0.48);

        if (
            !s.detected &&
            distance <
            adjustedRange
        ) {

            s.detected = true;

            game.detectedCount++;

            addScore(
                50,
                "SURVIVOR DETECTED"
            );

            showAlert(
                `${s.id} — ${s.name} DETECTED`,
                "warning"
            );

            setComms(
                `${s.id} ${s.name}: SIGNAL ACQUIRED`
            );
        }
    }
}


/* =========================================================
   EMERGENCY MECHANISM
========================================================= */

function updateEmergencyMechanism(dt) {

    const distance =
        Math.hypot(
            player.x -
                emergencyMechanism.x,

            player.y -
                emergencyMechanism.y
        );

    const near =
        distance <
        70;

    const s =
        survivors.find(
            item =>
                item.type === "mechanism"
        );

    if (
        s &&
        s.rescued
    ) {
        return;
    }

    if (
        near &&
        !emergencyMechanism.active
    ) {

        ui.mechanismPrompt.style.display =
            "block";

        ui.mechanismPrompt.innerHTML =
            `<span class="key">HOLD E</span>
             ACTIVATE EMERGENCY RELEASE`;

        if (
            isKeyHeld("e")
        ) {

            emergencyMechanism.progress +=
                dt * 1000;

            if (
                emergencyMechanism.progress >=
                emergencyMechanism.duration
            ) {

                emergencyMechanism.active =
                    true;

                emergencyMechanism.progress =
                    emergencyMechanism.duration;

                s.mechanismActive =
                    true;

                addScore(
                    150,
                    "EMERGENCY MECHANISM ACTIVATED"
                );

                showAlert(
                    "EMERGENCY RELEASE ACTIVE",
                    "warning"
                );

                setComms(
                    "ACCESS ROUTE UNLOCKED"
                );
            }
        }
    } else {

        ui.mechanismPrompt.style.display =
            "none";

        if (
            !isKeyHeld("e")
        ) {
            emergencyMechanism.progress = 0;
        }
    }
}


/* =========================================================
   RESCUE INTERACTION
========================================================= */

const rescueState = {
    survivor: null,
    progress: 0
};

function updateRescueInteraction(dt) {

    if (
        emergencyMechanism.progress <
            emergencyMechanism.duration &&
        ui.rescueProgress.style.display ===
            "block"
    ) {
        return;
    }

    let nearest =
        null;

    let nearestDistance =
        Infinity;

    for (const s of survivors) {

        if (s.rescued) {
            continue;
        }

        const distance =
            Math.hypot(
                player.x - s.x,
                player.y - s.y
            );

        if (
            distance <
            68 &&
            distance <
            nearestDistance
        ) {

            nearest = s;
            nearestDistance =
                distance;
        }
    }

    /*
     * No survivor nearby.
     */
    if (!nearest) {

        if (
            rescueState.survivor
        ) {

            cancelRescue();
        }

        if (
            ui.mechanismPrompt.style.display !==
            "block"
        ) {
            hideInteractionPrompt();
        }

        return;
    }

    /*
     * Survivor 2 requires an approach
     * from the east/right side.
     */
    if (
        nearest.type ===
        "directional"
    ) {

        const fromEast =
            player.x >
            nearest.x + 8;

        if (!fromEast) {

            showInteractionPrompt(
                "APPROACH FROM THE EAST SIDE"
            );

            if (
                rescueState.survivor
            ) {
                cancelRescue();
            }

            return;
        }
    }

    /*
     * Survivor 4 requires mechanism.
     */
    if (
        nearest.type ===
        "mechanism" &&
        !nearest.mechanismActive
    ) {

        showInteractionPrompt(
            "EMERGENCY MECHANISM REQUIRED"
        );

        return;
    }

    showInteractionPrompt(
        `<span class="key">HOLD E</span>
         RESCUE ${nearest.id} — ${nearest.name}`
    );

    if (
        isKeyHeld("e")
    ) {

        if (
            rescueState.survivor !==
            nearest
        ) {

            rescueState.survivor =
                nearest;

            rescueState.progress =
                0;

            ui.rescueProgress.style.display =
                "block";

            ui.rescueName.textContent =
                `${nearest.id} — ${nearest.name}`;
        }

        rescueState.progress +=
            dt * 1000;

        const ratio =
            Math.min(
                1,
                rescueState.progress /
                nearest.rescueDuration
            );

        ui.rescueProgressBar.style.width =
            `${ratio * 100}%`;

        if (
            ratio >= 1
        ) {

            completeRescue(
                nearest
            );
        }
    } else {

        if (
            rescueState.survivor ===
            nearest
        ) {

            cancelRescue();
        }
    }
}

function completeRescue(s) {

    s.rescued = true;

    s.detected = true;

    game.rescueCount++;

    const elapsedSinceLast =
        game.elapsed -
        game.lastRescueTime;

    if (
        game.lastRescueTime > 0 &&
        elapsedSinceLast < 10
    ) {

        game.combo++;
    } else {

        game.combo = 1;
    }

    game.lastRescueTime =
        game.elapsed;

    const baseScore =
        500;

    const difficultyBonus =
        getRescueDifficultyBonus(s);

    const comboBonus =
        Math.min(
            300,
            (game.combo - 1) * 75
        );

    addScore(
        baseScore +
        difficultyBonus +
        comboBonus,
        `${s.id} RESCUED`
    );

    showAlert(
        `${s.id} — ${s.name} RESCUED`,
        "warning"
    );

    setComms(
        `${s.id} ${s.name} EVACUATION SIGNAL ACTIVE`
    );

    spawnRescueCelebration(
        s.x,
        s.y
    );

    rescueState.survivor =
        null;

    rescueState.progress =
        0;

    ui.rescueProgress.style.display =
        "none";

    hideInteractionPrompt();
}

function getRescueDifficultyBonus(s) {

    switch (s.type) {

        case "normal":
            return 0;

        case "directional":
            return 100;

        case "smoke":
            return 150;

        case "mechanism":
            return 200;

        case "unstable":
            return 350;

        default:
            return 0;
    }
}

function cancelRescue() {

    rescueState.survivor =
        null;

    rescueState.progress =
        0;

    ui.rescueProgress.style.display =
        "none";
}

function showInteractionPrompt(text) {

    ui.interactionPrompt.style.display =
        "block";

    ui.interactionPrompt.innerHTML =
        text;
}

function hideInteractionPrompt() {

    ui.interactionPrompt.style.display =
        "none";
}


/* =========================================================
   VISIBILITY / SMOKE
========================================================= */

function updateVisibility() {

    const smoke =
        hazards.getSmokeDensityAt(
            player.x,
            player.y
        );

    game.visibility.smokeDensity =
        smoke;

    let range =
        player.flashlight
            ? 350
            : 145;

    range *=
        1 -
        smoke * 0.52;

    game.visibility.effectiveRange =
        Math.max(
            95,
            range
        );

    if (
        smoke > 0.35
    ) {

        ui.visibilityValue.textContent =
            "REDUCED";

        ui.visibilityValue.style.color =
            "#ff6254";

    } else if (
        !player.flashlight
    ) {

        ui.visibilityValue.textContent =
            "LOW";

        ui.visibilityValue.style.color =
            "#ffc266";

    } else {

        ui.visibilityValue.textContent =
            "CLEAR";

        ui.visibilityValue.style.color =
            "#54e58a";
    }
}


/* =========================================================
   CAMERA
========================================================= */

function updateCamera() {

    const targetX =
        player.x -
        game.width / 2;

    const targetY =
        player.y -
        game.height / 2;

    game.camera.x =
        lerp(
            game.camera.x,
            targetX,
            0.08
        );

    game.camera.y =
        lerp(
            game.camera.y,
            targetY,
            0.08
        );

    game.camera.x =
        clamp(
            game.camera.x,
            0,
            Math.max(
                0,
                game.world.width -
                game.width
            )
        );

    game.camera.y =
        clamp(
            game.camera.y,
            0,
            Math.max(
                0,
                game.world.height -
                game.height
            )
        );
}


/* =========================================================
   DUST
========================================================= */

function spawnDust(x, y, count) {

    for (let i = 0; i < count; i++) {

        game.dust.push({
            x:
                x +
                (Math.random() - 0.5) *
                80,

            y:
                y +
                (Math.random() - 0.5) *
                60,

            vx:
                (Math.random() - 0.5) *
                15,

            vy:
                -5 -
                Math.random() * 15,

            life:
                0.6 +
                Math.random() *
                0.9,

            radius:
                2 +
                Math.random() * 5
        });
    }
}

function updateDust(dt) {

    for (
        let i =
            game.dust.length - 1;
        i >= 0;
        i--
    ) {

        const d =
            game.dust[i];

        d.life -= dt;

        d.x += d.vx * dt;
        d.y += d.vy * dt;

        d.vy += 4 * dt;

        if (
            d.life <= 0
        ) {

            game.dust.splice(
                i,
                1
            );
        }
    }

    if (
        aftershocks.phase ===
        "quake" &&
        Math.random() <
            0.25
    ) {

        spawnDust(
            player.x +
            (Math.random() - 0.5) *
            450,

            player.y +
            (Math.random() - 0.5) *
            350,

            1
        );
    }
}


/* =========================================================
   PARTICLES
========================================================= */

function updateParticles(dt) {

    for (
        let i =
            game.particles.length - 1;
        i >= 0;
        i--
    ) {

        const p =
            game.particles[i];

        p.life -= dt;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.vy +=
            40 * dt;

        if (
            p.life <= 0
        ) {

            game.particles.splice(
                i,
                1
            );
        }
    }
}

function spawnRescueCelebration(x, y) {

    for (let i = 0; i < 16; i++) {

        const angle =
            Math.random() *
            Math.PI *
            2;

        const speed =
            25 +
            Math.random() *
            50;

        game.particles.push({

            x,
            y,

            vx:
                Math.cos(angle) *
                speed,

            vy:
                Math.sin(angle) *
                speed,

            life:
                0.6 +
                Math.random() *
                0.5,

            radius:
                2 +
                Math.random() *
                3
        });
    }
}


/* =========================================================
   COMMS
========================================================= */

function setComms(text) {

    ui.commsText.textContent =
        text;

    game.commsTimer =
        3;
}

function updateComms(dt) {

    if (
        game.commsTimer > 0
    ) {

        game.commsTimer -=
            dt;
    }
}


/* =========================================================
   ALERTS
========================================================= */

function showAlert(
    text,
    type = "warning"
) {

    ui.alertBanner.textContent =
        text;

    ui.alertBanner.className =
        `show ${type}`;

    clearTimeout(
        game.alertTimeout
    );

    game.alertTimeout =
        setTimeout(() => {

            ui.alertBanner.className =
                "";

        }, 2300);
}


/* =========================================================
   SCORING
========================================================= */

function addScore(amount, reason) {

    game.score +=
        Math.max(
            0,
            Math.round(amount)
        );

    ui.score.textContent =
        game.score
        .toLocaleString();

    if (reason) {
        setComms(reason);
    }
}


/* =========================================================
   MISSION COMPLETION
========================================================= */

function checkMissionCompletion() {

    if (
        game.rescueCount >=
        survivors.length &&
        game.state === "active"
    ) {

        const evacuationBonus =
            Math.round(
                game.remainingTime *
                15
            );

        addScore(
            1000 +
            evacuationBonus,
            "ALL SURVIVORS EVACUATED"
        );

        completeMission();
    }
}

function completeMission() {

    game.state =
        "complete";

    ui.missionStatus.textContent =
        "COMPLETE";

    ui.statusLight.style.background =
        "#54e58a";

    ui.statusLight.style.boxShadow =
        "0 0 12px #54e58a";

    ui.finalScore.textContent =
        game.score.toLocaleString();

    ui.finalTime.textContent =
        game.remainingTime.toFixed(1) +
        "s";

    ui.finalGrade.textContent =
        calculateGrade();

    ui.successOverlay.classList.remove(
        "hidden"
    );
}

function calculateGrade() {

    if (
        game.score >= 5000 &&
        game.remainingTime > 20
    ) {
        return "S";
    }

    if (
        game.score >= 3500
    ) {
        return "A";
    }

    if (
        game.score >= 2200
    ) {
        return "B";
    }

    return "C";
}


/* =========================================================
   LOSS
========================================================= */

function failMission(
    title,
    message
) {

    if (
        game.state !==
        "active"
    ) {
        return;
    }

    game.state =
        "lost";

    ui.lossTitle.textContent =
        title;

    ui.lossMessage.textContent =
        message;

    ui.lossOverlay.classList.remove(
        "hidden"
    );

    ui.missionStatus.textContent =
        "FAILED";

    ui.statusLight.style.background =
        "#ff4b3e";

    ui.statusLight.style.boxShadow =
        "0 0 12px #ff4b3e";
}


/* =========================================================
   HUD
========================================================= */

function updateHUD() {

    ui.timer.textContent =
        game.remainingTime.toFixed(1);

    ui.score.textContent =
        game.score.toLocaleString();

    ui.rescuedCount.textContent =
        game.rescueCount;

    ui.stabilityText.textContent =
        Math.round(
            game.stability
        ) + "%";

    ui.stabilityBar.style.width =
        `${Math.max(
            0,
            game.stability
        )}%`;

    if (
        game.stability > 60
    ) {

        ui.stabilityBar.style.background =
            "#54e58a";

    } else if (
        game.stability > 30
    ) {

        ui.stabilityBar.style.background =
            "#ffc266";

    } else {

        ui.stabilityBar.style.background =
            "#ff4b3e";
    }

    ui.playerStatus.textContent =
        player.moving
            ? "MOVING"
            : "STANDING";

    ui.flashlightState.textContent =
        player.flashlight
            ? "ON"
            : "OFF";

    ui.objectiveText.textContent =
        getObjectiveText();

    updateSurvivorPanel();

    /*
     * Countdown warnings.
     */
    if (
        game.remainingTime <= 5
    ) {

        ui.timer.style.color =
            "#ff4b3e";

    } else if (
        game.remainingTime <= 15
    ) {

        ui.timer.style.color =
            "#ffc266";

    } else {

        ui.timer.style.color =
            "#ffc266";
    }
}

function getObjectiveText() {

    if (
        game.rescueCount === 0
    ) {
        return "Locate the five survivors.";
    }

    if (
        game.rescueCount <
        survivors.length
    ) {

        return `Rescue remaining survivors — ${survivors.length - game.rescueCount} remaining.`;
    }

    return "Reach the emergency exit.";
}

function updateSurvivorPanel() {

    ui.survivorList.innerHTML =
        "";

    for (
        const s of survivors
    ) {

        const row =
            document.createElement(
                "div"
            );

        row.className =
            "survivor-row";

        if (
            s.detected &&
            !s.rescued
        ) {
            row.classList.add(
                "active"
            );
        }

        if (
            s.rescued
        ) {
            row.classList.add(
                "rescued"
            );
        }

        row.innerHTML = `
            <div class="survivor-top">
                <span class="survivor-id">
                    ${s.id}
                </span>

                <span class="survivor-name">
                    ${s.name}
                </span>
            </div>

            <div class="survivor-condition">
                ${s.condition}
            </div>

            <div class="survivor-status">
                ${
                    s.rescued
                        ? "RESCUED"
                        : s.detected
                            ? "SIGNAL DETECTED"
                            : "SEARCHING"
                }
            </div>
        `;

        ui.survivorList.appendChild(
            row
        );
    }
}


/* =========================================================
   DRAW
========================================================= */

function draw() {

    ctx.clearRect(
        0,
        0,
        game.width,
        game.height
    );

    ctx.save();

    ctx.translate(
        -game.camera.x +
            game.camera.shakeX,

        -game.camera.y +
            game.camera.shakeY
    );

    drawBackground();

    drawWorld();

    drawHazardWarnings();

    hazards.draw(ctx);

    drawEmergencyMechanism();

    drawSurvivors();

    drawPlayer();

    drawParticles();

    drawDust();

    drawFlashlightOverlay();

    ctx.restore();

    drawVignette();

    drawAftershockEffects();
}


/* =========================================================
   WORLD
========================================================= */

function drawBackground() {

    ctx.fillStyle =
        "#12191d";

    ctx.fillRect(
        0,
        0,
        game.world.width,
        game.world.height
    );

    /*
     * Floor grid.
     */
    ctx.strokeStyle =
        "rgba(150,160,165,0.035)";

    ctx.lineWidth = 1;

    for (
        let x = 35;
        x < game.world.width;
        x += 40
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            35
        );

        ctx.lineTo(
            x,
            game.world.height - 35
        );

        ctx.stroke();
    }

    for (
        let y = 35;
        y < game.world.height;
        y += 40
    ) {

        ctx.beginPath();

        ctx.moveTo(
            35,
            y
        );

        ctx.lineTo(
            game.world.width - 35,
            y
        );

        ctx.stroke();
    }
}

function drawWorld() {

    /*
     * Room floor tones.
     */
    drawRoom(
        55,
        55,
        430,
        170,
        "DAMAGED HALLWAY"
    );

    drawRoom(
        540,
        55,
        470,
        170,
        "STORAGE"
    );

    drawRoom(
        1230,
        55,
        190,
        170,
        "STAIR AREA"
    );

    drawRoom(
        1500,
        55,
        340,
        170,
        "EMERGENCY ACCESS"
    );

    drawRoom(
        55,
        300,
        430,
        490,
        "SEARCH AREA A"
    );

    drawRoom(
        540,
        300,
        470,
        490,
        "COLLAPSED ROOM"
    );

    drawRoom(
        1230,
        300,
        600,
        490,
        "BROKEN OFFICE"
    );

    drawRoom(
        55,
        860,
        490,
        275,
        "DAMAGED CORRIDOR"
    );

    drawRoom(
        580,
        860,
        500,
        275,
        "STRUCTURAL ZONE"
    );

    drawRoom(
        1210,
        860,
        620,
        275,
        "EMERGENCY EXIT"
    );

    /*
     * Walls.
     */
    for (
        const wall of walls
    ) {

        ctx.fillStyle =
            "#293238";

        ctx.fillRect(
            wall.x,
            wall.y,
            wall.w,
            wall.h
        );

        ctx.strokeStyle =
            "rgba(255,170,90,0.16)";

        ctx.strokeRect(
            wall.x,
            wall.y,
            wall.w,
            wall.h
        );
    }

    /*
     * Furniture.
     */
    for (
        const item of furniture
    ) {

        drawFurniture(
            item
        );
    }

    /*
     * Warning tape.
     */
    drawWarningTape(
        510,
        260,
        115,
        12
    );

    drawWarningTape(
        1020,
        825,
        130,
        12
    );

    /*
     * Cracks.
     */
    drawCracks();

    /*
     * Room labels.
     */
    drawTextLabel(
        "CRITICAL ZONE",
        80,
        90,
        "#ff9f43",
        12
    );

    drawTextLabel(
        "MULTIPLE RESCUE ROUTES",
        80,
        108,
        "#89969d",
        8
    );

    /*
     * Emergency exit.
     */
    drawExit();
}

function drawRoom(
    x,
    y,
    w,
    h,
    label
) {

    ctx.fillStyle =
        "rgba(25,32,36,0.45)";

    ctx.fillRect(
        x,
        y,
        w,
        h
    );

    ctx.strokeStyle =
        "rgba(130,140,145,0.08)";

    ctx.strokeRect(
        x,
        y,
        w,
        h
    );

    ctx.fillStyle =
        "rgba(180,190,195,0.35)";

    ctx.font =
        "700 8px Segoe UI";

    ctx.fillText(
        label,
        x + 12,
        y + 20
    );
}

function drawFurniture(item) {

    const x =
        item.x +
        (item.shakeX || 0);

    const y =
        item.y +
        (item.shakeY || 0);

    ctx.save();

    if (
        item.type ===
        "desk"
    ) {

        ctx.fillStyle =
            "#394146";

        ctx.fillRect(
            x,
            y,
            item.w,
            item.h
        );

        ctx.fillStyle =
            "#4a5358";

        ctx.fillRect(
            x,
            y,
            item.w,
            9
        );

        ctx.fillStyle =
            "#1d2428";

        ctx.fillRect(
            x + 8,
            y + 10,
            8,
            item.h - 14
        );

    } else {

        ctx.fillStyle =
            "#424b50";

        ctx.fillRect(
            x,
            y,
            item.w,
            item.h
        );

        ctx.strokeStyle =
            "#252c30";

        ctx.strokeRect(
            x + 5,
            y + 5,
            item.w - 10,
            item.h - 10
        );
    }

    ctx.restore();
}

function drawWarningTape(
    x,
    y,
    w,
    h
) {

    ctx.save();

    ctx.fillStyle =
        "rgba(255,190,70,0.12)";

    ctx.fillRect(
        x,
        y,
        w,
        h
    );

    ctx.strokeStyle =
        "rgba(255,180,65,0.55)";

    ctx.setLineDash(
        [8, 6]
    );

    ctx.strokeRect(
        x,
        y,
        w,
        h
    );

    ctx.setLineDash([]);

    ctx.restore();
}

function drawCracks() {

    const cracks = [
        [370, 300, 410, 340],
        [850, 680, 900, 720],
        [1500, 690, 1550, 740],
        [720, 870, 680, 920],
        [1600, 920, 1650, 880]
    ];

    ctx.save();

    ctx.strokeStyle =
        "rgba(210,215,218,0.22)";

    ctx.lineWidth = 2;

    for (
        const crack of cracks
    ) {

        ctx.beginPath();

        ctx.moveTo(
            crack[0],
            crack[1]
        );

        ctx.lineTo(
            crack[2],
            crack[3]
        );

        ctx.lineTo(
            crack[2] + 18,
            crack[3] - 13
        );

        ctx.stroke();
    }

    ctx.restore();
}

function drawExit() {

    const x = 1780;
    const y = 1000;

    ctx.save();

    ctx.strokeStyle =
        "#54e58a";

    ctx.shadowBlur = 20;
    ctx.shadowColor =
        "#54e58a";

    ctx.strokeRect(
        x,
        y,
        50,
        90
    );

    ctx.shadowBlur = 0;

    ctx.fillStyle =
        "rgba(84,229,138,0.12)";

    ctx.fillRect(
        x,
        y,
        50,
        90
    );

    ctx.fillStyle =
        "#54e58a";

    ctx.font =
        "900 8px Segoe UI";

    ctx.fillText(
        "EXIT",
        x + 12,
        y + 48
    );

    ctx.restore();
}


/* =========================================================
   HAZARD WARNINGS
========================================================= */

function drawHazardWarnings() {

    ctx.save();

    /*
     * Aftershock warning.
     */
    if (
        aftershocks.phase ===
        "warning"
    ) {

        const pulse =
            1 +
            Math.sin(
                game.elapsed * 10
            ) *
            0.1;

        ctx.strokeStyle =
            "rgba(255,75,55,0.8)";

        ctx.lineWidth = 2;

        ctx.setLineDash(
            [10, 8]
        );

        ctx.strokeRect(
            50,
            45,
            game.world.width - 100,
            game.world.height - 90
        );

        ctx.setLineDash([]);

        ctx.fillStyle =
            `rgba(255,75,55,${0.025 * pulse})`;

        ctx.fillRect(
            50,
            45,
            game.world.width - 100,
            game.world.height - 90
        );
    }

    /*
     * Ceiling warning markers.
     */
    for (
        const c of hazards.ceilingSections
    ) {

        ctx.fillStyle =
            "rgba(255,90,60,0.65)";

        ctx.font =
            "900 8px Segoe UI";

        ctx.fillText(
            "WARNING",
            c.x,
            c.y - 7
        );
    }

    /*
     * Electrical warning.
     */
    for (
        const p of hazards.electricPanels
    ) {

        ctx.fillStyle =
            "rgba(255,90,70,0.8)";

        ctx.beginPath();

        ctx.arc(
            p.x + p.w / 2,
            p.y - 8,
            4 +
            Math.sin(
                game.elapsed * 8
            ),
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.restore();
}


/* =========================================================
   EMERGENCY MECHANISM DRAWING
========================================================= */

function drawEmergencyMechanism() {

    const x =
        emergencyMechanism.x;

    const y =
        emergencyMechanism.y;

    ctx.save();

    const active =
        emergencyMechanism.active;

    ctx.fillStyle =
        active
            ? "rgba(84,229,138,0.18)"
            : "rgba(255,166,66,0.13)";

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        35,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.strokeStyle =
        active
            ? "#54e58a"
            : "#ffc266";

    ctx.setLineDash(
        [5, 4]
    );

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        29,
        0,
        Math.PI * 2
    );

    ctx.stroke();

    ctx.setLineDash([]);

    ctx.fillStyle =
        active
            ? "#54e58a"
            : "#ffc266";

    ctx.font =
        "900 7px Segoe UI";

    ctx.textAlign =
        "center";

    ctx.fillText(
        active
            ? "ACTIVE"
            : "EMERGENCY",
        x,
        y + 3
    );

    ctx.restore();
}


/* =========================================================
   SURVIVORS DRAWING
========================================================= */

function drawSurvivors() {

    for (
        const s of survivors
    ) {

        if (
            s.rescued
        ) {
            drawRescuedMarker(s);
            continue;
        }

        /*
         * Visibility check.
         */
        const distance =
            Math.hypot(
                player.x - s.x,
                player.y - s.y
            );

        const visible =
            distance <
            game.visibility.effectiveRange;

        /*
         * Detected survivor:
         * strong marker.
         */
        if (
            s.detected
        ) {

            drawSurvivorMarker(
                s,
                visible
            );

        } else {

            /*
             * Survivor is hidden.
             * Only subtle indication if close.
             */
            if (
                visible &&
                distance < 160
            ) {

                ctx.save();

                ctx.strokeStyle =
                    `${s.visualColor}`;

                ctx.globalAlpha =
                    0.35;

                ctx.setLineDash(
                    [4, 7]
                );

                ctx.beginPath();

                ctx.arc(
                    s.x,
                    s.y,
                    23,
                    0,
                    Math.PI * 2
                );

                ctx.stroke();

                ctx.setLineDash([]);

                ctx.restore();
            }
        }

        /*
         * Survivor body.
         */
        if (
            visible ||
            s.detected
        ) {

            drawSurvivorBody(
                s
            );
        }
    }
}

function drawSurvivorBody(s) {

    ctx.save();

    ctx.fillStyle =
        "#d5b18e";

    ctx.beginPath();

    ctx.arc(
        s.x,
        s.y - 10,
        7,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle =
        s.visualColor;

    ctx.fillRect(
        s.x - 8,
        s.y - 3,
        16,
        20
    );

    ctx.fillStyle =
        "#22282d";

    ctx.fillRect(
        s.x - 8,
        s.y + 17,
        6,
        8
    );

    ctx.fillRect(
        s.x + 2,
        s.y + 17,
        6,
        8
    );

    ctx.restore();
}

function drawSurvivorMarker(
    s,
    visible
) {

    ctx.save();

    const pulse =
        1 +
        Math.sin(
            game.elapsed * 6
        ) *
        0.15;

    ctx.globalAlpha =
        visible
            ? 1
            : 0.35;

    ctx.strokeStyle =
        s.visualColor;

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
        s.x,
        s.y,
        28 * pulse,
        0,
        Math.PI * 2
    );

    ctx.stroke();

    ctx.fillStyle =
        s.visualColor;

    ctx.font =
        "900 8px Segoe UI";

    ctx.textAlign =
        "center";

    ctx.fillText(
        s.id,
        s.x,
        s.y - 34
    );

    ctx.restore();
}

function drawRescuedMarker(s) {

    ctx.save();

    ctx.strokeStyle =
        "rgba(84,229,138,0.5)";

    ctx.beginPath();

    ctx.arc(
        s.x,
        s.y,
        25,
        0,
        Math.PI * 2
    );

    ctx.stroke();

    ctx.fillStyle =
        "#54e58a";

    ctx.font =
        "900 7px Segoe UI";

    ctx.textAlign =
        "center";

    ctx.fillText(
        "RESCUED",
        s.x,
        s.y - 31
    );

    ctx.restore();
}


/* =========================================================
   PLAYER DRAWING
========================================================= */

function drawPlayer() {

    const x =
        player.x;

    const y =
        player.y;

    ctx.save();

    /*
     * Shadow.
     */
    ctx.fillStyle =
        "rgba(0,0,0,0.45)";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y + 17,
        16,
        7,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    /*
     * Walking animation.
     */
    const bob =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 1.8
            : Math.sin(
                game.elapsed * 2
            ) * 0.6;

    /*
     * Legs.
     */
    ctx.strokeStyle =
        "#151a1d";

    ctx.lineWidth = 5;

    const legOffset =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 4
            : 0;

    ctx.beginPath();

    ctx.moveTo(
        x - 5,
        y + 10 + bob
    );

    ctx.lineTo(
        x - 7 + legOffset,
        y + 23
    );

    ctx.stroke();

    ctx.beginPath();

    ctx.moveTo(
        x + 5,
        y + 10 + bob
    );

    ctx.lineTo(
        x + 7 - legOffset,
        y + 23
    );

    ctx.stroke();

    /*
     * Body.
     */
    ctx.fillStyle =
        "#ff9f43";

    ctx.fillRect(
        x - 10,
        y - 9 + bob,
        20,
        22
    );

    /*
     * Reflective strips.
     */
    ctx.fillStyle =
        "#e8edf0";

    ctx.fillRect(
        x - 10,
        y - 1 + bob,
        20,
        3
    );

    ctx.fillRect(
        x - 10,
        y + 7 + bob,
        20,
        2
    );

    /*
     * Head.
     */
    ctx.fillStyle =
        "#d6a47e";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 16 + bob,
        8,
        0,
        Math.PI * 2
    );

    ctx.fill();

    /*
     * Helmet.
     */
    ctx.fillStyle =
        "#d6dce0";

    ctx.beginPath();

    ctx.arc(
        x,
        y - 19 + bob,
        9,
        Math.PI,
        Math.PI * 2
    );

    ctx.fill();

    /*
     * Helmet visor.
     */
    ctx.fillStyle =
        "rgba(30,45,50,0.9)";

    ctx.fillRect(
        x - 7,
        y - 20 + bob,
        14,
        4
    );

    /*
     * Arms.
     */
    ctx.strokeStyle =
        "#d6a47e";

    ctx.lineWidth = 4;

    ctx.beginPath();

    ctx.moveTo(
        x - 9,
        y - 3 + bob
    );

    ctx.lineTo(
        x - 17,
        y + 5 + bob
    );

    ctx.stroke();

    ctx.beginPath();

    ctx.moveTo(
        x + 9,
        y - 3 + bob
    );

    ctx.lineTo(
        x + 17,
        y + 4 + bob
    );

    ctx.stroke();

    /*
     * Radio.
     */
    ctx.fillStyle =
        "#242c31";

    ctx.fillRect(
        x + 8,
        y - 6 + bob,
        5,
        8
    );

    /*
     * Flashlight.
     */
    let flashlightX = 0;
    let flashlightY = 0;

    if (
        player.facing === "right"
    ) {
        flashlightX = 19;
    }

    if (
        player.facing === "left"
    ) {
        flashlightX = -19;
    }

    if (
        player.facing === "up"
    ) {
        flashlightY = -19;
    }

    if (
        player.facing === "down"
    ) {
        flashlightY = 19;
    }

    ctx.fillStyle =
        "#cfd8dc";

    ctx.beginPath();

    ctx.arc(
        x + flashlightX,
        y + flashlightY,
        3,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
}


/* =========================================================
   FLASHLIGHT / VISIBILITY OVERLAY
========================================================= */

function drawFlashlightOverlay() {

    /*
     * Canvas is darkened outside the flashlight.
     * HUD is HTML and therefore remains fully readable.
     */
    ctx.save();

    const smoke =
        game.visibility.smokeDensity;

    const outsideDarkness =
        player.flashlight
            ? 0.57 +
                smoke * 0.12
            : 0.78 +
                smoke * 0.08;

    ctx.fillStyle =
        `rgba(2,5,8,${Math.min(
            0.88,
            outsideDarkness
        )})`;

    ctx.fillRect(
        game.camera.x,
        game.camera.y,
        game.width,
        game.height
    );

    /*
     * Light source.
     */
    const radius =
        game.visibility.effectiveRange;

    const gradient =
        ctx.createRadialGradient(
            player.x,
            player.y,
            20,
            player.x,
            player.y,
            radius
        );

    gradient.addColorStop(
        0,
        "rgba(255,245,205,0.45)"
    );

    gradient.addColorStop(
        0.35,
        "rgba(255,245,205,0.20)"
    );

    gradient.addColorStop(
        0.72,
        "rgba(255,245,205,0.06)"
    );

    gradient.addColorStop(
        1,
        "rgba(255,245,205,0)"
    );

    ctx.globalCompositeOperation =
        "screen";

    ctx.fillStyle =
        gradient;

    ctx.beginPath();

    ctx.arc(
        player.x,
        player.y,
        radius,
        0,
        Math.PI * 2
    );

    ctx.fill();

    /*
     * Directional beam.
     */
    if (
        player.flashlight
    ) {

        ctx.globalAlpha =
            0.12;

        ctx.fillStyle =
            "#fff0bd";

        ctx.beginPath();

        if (
            player.facing === "right"
        ) {

            ctx.moveTo(
                player.x,
                player.y
            );

            ctx.lineTo(
                player.x + radius,
                player.y - radius * 0.35
            );

            ctx.lineTo(
                player.x + radius,
                player.y + radius * 0.35
            );

        } else if (
            player.facing === "left"
        ) {

            ctx.moveTo(
                player.x,
                player.y
            );

            ctx.lineTo(
                player.x - radius,
                player.y - radius * 0.35
            );

            ctx.lineTo(
                player.x - radius,
                player.y + radius * 0.35
            );

        } else if (
            player.facing === "up"
        ) {

            ctx.moveTo(
                player.x,
                player.y
            );

            ctx.lineTo(
                player.x - radius * 0.35,
                player.y - radius
            );

            ctx.lineTo(
                player.x + radius * 0.35,
                player.y - radius
            );

        } else {

            ctx.moveTo(
                player.x,
                player.y
            );

            ctx.lineTo(
                player.x - radius * 0.35,
                player.y + radius
            );

            ctx.lineTo(
                player.x + radius * 0.35,
                player.y + radius
            );
        }

        ctx.closePath();

        ctx.fill();
    }

    ctx.restore();
}


/* =========================================================
   PARTICLES / DUST DRAWING
========================================================= */

function drawParticles() {

    ctx.save();

    for (
        const p of game.particles
    ) {

        ctx.globalAlpha =
            Math.max(
                0,
                p.life
            );

        ctx.fillStyle =
            "#54e58a";

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.restore();
}

function drawDust() {

    ctx.save();

    for (
        const d of game.dust
    ) {

        ctx.globalAlpha =
            Math.max(
                0,
                Math.min(
                    0.35,
                    d.life
                )
            );

        ctx.fillStyle =
            "#b7b0a2";

        ctx.beginPath();

        ctx.arc(
            d.x,
            d.y,
            d.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.restore();
}


/* =========================================================
   AFTERSHOCK SCREEN EFFECTS
========================================================= */

function drawAftershockEffects() {

    if (
        aftershocks.phase !==
        "quake"
    ) {
        return;
    }

    const intensity =
        aftershocks.getIntensity();

    const flicker =
        0.02 +
        Math.abs(
            Math.sin(
                game.elapsed * 18
            )
        ) *
        intensity *
        0.08;

    ctx.save();

    ctx.fillStyle =
        `rgba(255,70,45,${flicker})`;

    ctx.fillRect(
        0,
        0,
        game.width,
        game.height
    );

    ctx.restore();
}


/* =========================================================
   VIGNETTE
========================================================= */

function drawVignette() {

    const gradient =
        ctx.createRadialGradient(
            game.width / 2,
            game.height / 2,
            game.height * 0.2,

            game.width / 2,
            game.height / 2,
            game.height * 0.75
        );

    gradient.addColorStop(
        0,
        "rgba(0,0,0,0)"
    );

    gradient.addColorStop(
        1,
        "rgba(0,0,0,0.42)"
    );

    ctx.save();

    ctx.fillStyle =
        gradient;

    ctx.fillRect(
        0,
        0,
        game.width,
        game.height
    );

    ctx.restore();
}


/* =========================================================
   HELPERS
========================================================= */

function isKeyHeld(key) {

    return !!keys[key];
}

function clamp(
    value,
    min,
    max
) {

    return Math.max(
        min,
        Math.min(
            max,
            value
        )
    );
}

function lerp(
    a,
    b,
    t
) {

    return a +
        (b - a) *
        t;
}

function smoothStep(t) {

    return t * t *
        (3 - 2 * t);
}

function rectsOverlap(
    a,
    b
) {

    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function rectCircleOverlap(
    rect,
    circle
) {

    const closestX =
        clamp(
            circle.x,
            rect.x,
            rect.x +
                rect.w
        );

    const closestY =
        clamp(
            circle.y,
            rect.y,
            rect.y +
                rect.h
        );

    const dx =
        circle.x -
        closestX;

    const dy =
        circle.y -
        closestY;

    return (
        dx * dx +
        dy * dy
    ) <
        20 * 20;
}

function circleRectCollision(
    circle,
    rect
) {

    const closestX =
        clamp(
            circle.x,
            rect.x,
            rect.x +
                rect.w
        );

    const closestY =
        clamp(
            circle.y,
            rect.y,
            rect.y +
                rect.h
        );

    const dx =
        circle.x -
        closestX;

    const dy =
        circle.y -
        closestY;

    const radius =
        Math.max(
            circle.width,
            circle.height
        ) /
        2;

    return (
        dx * dx +
        dy * dy
    ) <
        radius *
        radius;
}

function drawTextLabel(
    text,
    x,
    y,
    color,
    size
) {

    ctx.save();

    ctx.fillStyle =
        color;

    ctx.font =
        `800 ${size}px Segoe UI`;

    ctx.fillText(
        text,
        x,
        y
    );

    ctx.restore();
}
"use strict";

/* =========================================================
   QUAKE RESCUE — 72 SECONDS
   PHASE 22 + PHASE 23
   Complete integrated game
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let DPR = Math.min(window.devicePixelRatio || 1, 2);

function resizeCanvas() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(window.innerWidth * DPR);
    canvas.height = Math.floor(window.innerHeight * DPR);

    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* =========================================================
   DOM
========================================================= */

const hud = document.getElementById("hud");

const timerEl = document.getElementById("timer");
const scoreEl = document.getElementById("score");
const stabilityText = document.getElementById("stabilityText");
const stabilityBar = document.getElementById("stabilityBar");

const foundCountEl = document.getElementById("foundCount");
const rescuedCountEl = document.getElementById("rescuedCount");
const remainingCountEl = document.getElementById("remainingCount");

const missionNameEl = document.getElementById("missionName");
const levelTextEl = document.getElementById("levelText");
const playerStatusEl = document.getElementById("playerStatus");

const objectiveTextEl = document.getElementById("objectiveText");
const commsTextEl = document.getElementById("commsText");

const warningBanner = document.getElementById("warningBanner");
const warningText = document.getElementById("warningText");

const interactionPrompt = document.getElementById("interactionPrompt");
const visibilityWarning = document.getElementById("visibilityWarning");

const survivorMissionList =
    document.getElementById("survivorMissionList");

const screens = {
    menu: document.getElementById("mainMenu"),
    levelSelect: document.getElementById("levelSelectScreen"),
    howTo: document.getElementById("howToScreen"),
    pause: document.getElementById("pauseScreen"),
    confirm: document.getElementById("confirmScreen"),
    transition: document.getElementById("transitionScreen"),
    outcome: document.getElementById("outcomeScreen")
};

/* =========================================================
   CONSTANTS
========================================================= */

const WORLD = {
    width: 1700,
    height: 1050
};

const LEVEL_CONFIG = {
    1: {
        name: "THE FIRST RESPONSE",
        survivors: 3,
        time: 72,
        objective: "RESCUE ALL SURVIVORS AND REACH THE EMERGENCY EXIT"
    },

    2: {
        name: "CRITICAL ZONE",
        survivors: 5,
        time: 72,
        objective: "RESCUE ALL 5 SURVIVORS AND REACH THE EVACUATION ZONE"
    }
};

const keys = Object.create(null);

window.addEventListener("keydown", (e) => {

    if (
        [
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            " ",
            "Tab"
        ].includes(e.key)
    ) {
        e.preventDefault();
    }

    keys[e.key.toLowerCase()] = true;

    if (e.key === "Escape") {
        togglePause();
    }
});

window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
});

/* =========================================================
   GAME STATE
========================================================= */

let currentLevel = 1;

let gameState = "menu";
/*
menu
transition
playing
paused
confirm
outcome
*/

let missionStartTime = 0;
let remainingTime = 72;

let score = 0;
let level1Score = 0;

let stability = 100;

let foundCount = 0;
let rescuedCount = 0;

let hazardsAvoided = 0;

let missionPaused = false;

let transitionTimer = 0;
let transitionCallback = null;

let lastFrame = performance.now();

let commsTimer = 0;
let commsMessage = "";

let shakeAmount = 0;
let screenFlash = 0;

let rescueState = {
    survivor: null,
    progress: 0,
    duration: 2000
};

/* =========================================================
   INPUT / BUTTONS
========================================================= */

document
    .getElementById("startMissionBtn")
    .addEventListener("click", () => {
        startSelectedLevel(1);
    });

document
    .getElementById("levelSelectBtn")
    .addEventListener("click", () => {
        showScreen("levelSelect");
    });

document
    .getElementById("howToPlayBtn")
    .addEventListener("click", () => {
        showScreen("howTo");
    });

document
    .getElementById("levelBackBtn")
    .addEventListener("click", () => {
        showScreen("menu");
    });

document
    .getElementById("howBackBtn")
    .addEventListener("click", () => {
        showScreen("menu");
    });

document.querySelectorAll(".level-card").forEach((card) => {

    card.addEventListener("click", () => {

        const level = Number(card.dataset.level);

        document
            .querySelectorAll(".level-card")
            .forEach((c) => c.classList.remove("selected"));

        card.classList.add("selected");

        startSelectedLevel(level);
    });
});

document
    .getElementById("resumeBtn")
    .addEventListener("click", () => {
        resumeGame();
    });

document
    .getElementById("restartBtn")
    .addEventListener("click", () => {
        showScreen("confirm");
        gameState = "confirm";
    });

document
    .getElementById("cancelRestartBtn")
    .addEventListener("click", () => {
        showScreen("pause");
        gameState = "paused";
    });

document
    .getElementById("confirmRestartBtn")
    .addEventListener("click", () => {
        hideAllScreens();
        startSelectedLevel(currentLevel);
    });

document
    .getElementById("pauseMenuBtn")
    .addEventListener("click", () => {

        if (currentLevel === 1) {
            level1Score = score;
        }

        gameState = "menu";
        hideHud();
        showScreen("menu");
    });

document
    .getElementById("retryBtn")
    .addEventListener("click", () => {
        hideAllScreens();
        startSelectedLevel(currentLevel);
    });

document
    .getElementById("returnMenuBtn")
    .addEventListener("click", () => {
        gameState = "menu";
        hideHud();
        showScreen("menu");
    });

/* =========================================================
   SCREEN SYSTEM
========================================================= */

function hideAllScreens() {

    Object.values(screens).forEach((screen) => {
        screen.classList.remove("active");
    });
}

function showScreen(name) {

    hideAllScreens();

    screens[name].classList.add("active");
}

function hideHud() {
    hud.classList.add("hidden");
}

function showHud() {
    hud.classList.remove("hidden");
}

function togglePause() {

    if (
        gameState !== "playing" &&
        gameState !== "paused"
    ) {
        return;
    }

    if (gameState === "playing") {
        pauseGame();
    } else {
        resumeGame();
    }
}

function pauseGame() {

    missionPaused = true;
    gameState = "paused";

    document.getElementById("pauseMissionName").textContent =
        LEVEL_CONFIG[currentLevel].name;

    document.getElementById("pauseTime").textContent =
        Math.ceil(remainingTime);

    showScreen("pause");

    playerStatusEl.textContent = "PAUSED";
}

function resumeGame() {

    missionPaused = false;
    gameState = "playing";

    hideAllScreens();

    playerStatusEl.textContent = "ACTIVE";
}

/* =========================================================
   START LEVEL
========================================================= */

function startSelectedLevel(level) {

    currentLevel = level;

    hideAllScreens();

    if (level === 1) {
        startLevelOne();
    } else {
        startLevelTwo();
    }
}

function startLevelOne() {

    resetMissionState();

    score = 0;

    initializeWorld(1);

    showHud();

    startTransition(
        "MISSION 01",
        "THE FIRST RESPONSE",
        "INITIAL EMERGENCY RESPONSE",
        1100,
        () => {
            beginMission();
        }
    );
}

function startLevelTwo() {

    resetMissionState();

    initializeWorld(2);

    /*
       Level 2 preserves Level 1 score.
    */
    score = level1Score;

    showHud();

    startTransition(
        "NEW EMERGENCY ALERT",
        "CRITICAL ZONE",
        "CRITICAL BUILDING COLLAPSE REPORTED",
        1500,
        () => {
            beginMission();
        }
    );
}

function beginMission() {

    gameState = "playing";
    missionPaused = false;

    missionStartTime = performance.now();
    remainingTime = LEVEL_CONFIG[currentLevel].time;

    playerStatusEl.textContent = "ACTIVE";

    updateComms(
        currentLevel === 1
            ? "BUILDING INSTABILITY: LOW"
            : "BUILDING INSTABILITY: HIGH"
    );
}

/* =========================================================
   TRANSITIONS
========================================================= */

function startTransition(
    small,
    title,
    text,
    duration,
    callback
) {
    gameState = "transition";

    document.getElementById("transitionSmall").textContent =
        small;

    document.getElementById("transitionTitle").textContent =
        title;

    document.getElementById("transitionText").textContent =
        text;

    document.getElementById("transitionProgress").style.width =
        "0%";

    showScreen("transition");

    transitionTimer = 0;
    transitionCallback = callback;

    transitionDuration = duration;
}

let transitionDuration = 1000;

function updateTransition(dt) {

    transitionTimer += dt * 1000;

    const progress =
        Math.min(
            1,
            transitionTimer / transitionDuration
        );

    document.getElementById(
        "transitionProgress"
    ).style.width =
        `${progress * 100}%`;

    if (progress >= 1) {

        const cb = transitionCallback;

        transitionCallback = null;

        if (cb) {
            cb();
        }
    }
}

/* =========================================================
   RESET
========================================================= */

function resetMissionState() {

    remainingTime = LEVEL_CONFIG[currentLevel].time;

    stability = 100;

    foundCount = 0;
    rescuedCount = 0;

    hazardsAvoided = 0;

    rescueState = {
        survivor: null,
        progress: 0,
        duration: 2000
    };

    missionPaused = false;

    shakeAmount = 0;
    screenFlash = 0;

    commsTimer = 0;
    commsMessage = "";

    hazardManager.reset();
    aftershockManager.reset();
    structuralManager.reset();
}

/* =========================================================
   PLAYER
========================================================= */

const player = {
    x: 145,
    y: 520,

    width: 28,
    height: 28,

    speed: 205,

    vx: 0,
    vy: 0,

    facing: "right",

    walkTime: 0,
    moving: false,

    flashlightRange: 330,

    damageCooldown: 0
};

/* =========================================================
   LEVEL GEOMETRY
========================================================= */

let walls = [];
let furniture = [];
let debrisObjects = [];
let exitZone = null;

function rect(x, y, w, h, type = "wall") {
    return {
        x,
        y,
        w,
        h,
        type
    };
}

function initializeWorld(level) {

    walls = [];
    furniture = [];
    debrisObjects = [];

    if (level === 1) {

        player.x = 150;
        player.y = 525;

        walls = [
            rect(0, 0, WORLD.width, 28),
            rect(0, WORLD.height - 28, WORLD.width, 28),
            rect(0, 0, 28, WORLD.height),
            rect(WORLD.width - 28, 0, 28, WORLD.height),

            rect(300, 28, 24, 330),
            rect(300, 490, 24, 530),

            rect(620, 28, 24, 430),
            rect(620, 590, 24, 430),

            rect(920, 28, 24, 340),
            rect(920, 500, 24, 520),

            rect(1230, 28, 24, 430),
            rect(1230, 590, 24, 430),

            rect(28, 350, 272, 24),
            rect(324, 350, 296, 24),

            rect(644, 450, 276, 24),
            rect(944, 450, 286, 24),

            rect(1254, 600, 260, 24),
            rect(1514, 600, 158, 24)
        ];

        furniture = [
            rect(115, 180, 80, 40, "desk"),
            rect(420, 180, 90, 45, "desk"),
            rect(725, 180, 80, 45, "desk"),
            rect(1010, 180, 95, 45, "desk"),

            rect(410, 720, 110, 35, "cabinet"),
            rect(730, 700, 95, 35, "cabinet"),
            rect(1030, 720, 105, 35, "cabinet")
        ];

        debrisObjects = [
            {
                x: 255,
                y: 430,
                w: 55,
                h: 42,
                type: "small"
            },
            {
                x: 710,
                y: 510,
                w: 70,
                h: 50,
                type: "furniture"
            },
            {
                x: 1130,
                y: 480,
                w: 85,
                h: 55,
                type: "concrete"
            }
        ];

        exitZone = {
            x: 1550,
            y: 790,
            w: 95,
            h: 130
        };

        createLevelOneSurvivors();

    } else {

        player.x = 150;
        player.y = 850;

        walls = [
            rect(0, 0, WORLD.width, 28),
            rect(0, WORLD.height - 28, WORLD.width, 28),
            rect(0, 0, 28, WORLD.height),
            rect(WORLD.width - 28, 0, 28, WORLD.height),

            /* Main hallway */
            rect(28, 220, 420, 28),
            rect(530, 220, 440, 28),
            rect(1060, 220, 612, 28),

            rect(28, 790, 450, 28),
            rect(560, 790, 500, 28),
            rect(1130, 790, 542, 28),

            /* Rooms */
            rect(450, 28, 28, 360),
            rect(450, 480, 28, 310),

            rect(980, 28, 28, 320),
            rect(980, 450, 28, 340),

            rect(1080, 250, 28, 250),
            rect(1080, 590, 28, 200),

            rect(1380, 28, 28, 260),
            rect(1380, 390, 28, 400),

            /* Partial collapsed walls */
            rect(660, 350, 180, 28),
            rect(660, 350, 28, 180),

            rect(1170, 480, 120, 26),
            rect(1290, 480, 26, 170)
        ];

        furniture = [
            rect(110, 120, 110, 45, "desk"),
            rect(570, 110, 100, 40, "desk"),
            rect(1170, 120, 100, 45, "desk"),

            rect(250, 570, 110, 45, "cabinet"),
            rect(560, 600, 90, 40, "cabinet"),
            rect(1460, 560, 100, 45, "cabinet")
        ];

        debrisObjects = [
            {
                x: 380,
                y: 430,
                w: 80,
                h: 60,
                type: "large"
            },
            {
                x: 520,
                y: 430,
                w: 65,
                h: 45,
                type: "small"
            },
            {
                x: 850,
                y: 550,
                w: 95,
                h: 65,
                type: "concrete"
            },
            {
                x: 1130,
                y: 300,
                w: 85,
                h: 65,
                type: "ceiling"
            },
            {
                x: 1420,
                y: 690,
                w: 105,
                h: 70,
                type: "large"
            }
        ];

        exitZone = {
            x: 1535,
            y: 340,
            w: 110,
            h: 115
        };

        createLevelTwoSurvivors();
    }
}

/* =========================================================
   SURVIVORS
========================================================= */

let survivors = [];

function createLevelOneSurvivors() {

    survivors = [
        {
            id: "S-01",
            name: "ANITA",
            x: 190,
            y: 270,
            radius: 17,

            detected: false,
            rescued: false,

            condition: "normal",
            hidden: true,

            approach: null,
            mechanism: null,

            rescueDuration: 2000
        },

        {
            id: "S-02",
            name: "RAHUL",
            x: 535,
            y: 720,
            radius: 17,

            detected: false,
            rescued: false,

            condition: "normal",
            hidden: true,

            approach: null,
            mechanism: null,

            rescueDuration: 2000
        },

        {
            id: "S-03",
            name: "MAYA",
            x: 1090,
            y: 300,
            radius: 17,

            detected: false,
            rescued: false,

            condition: "normal",
            hidden: true,

            approach: null,
            mechanism: null,

            rescueDuration: 2000
        }
    ];
}

function createLevelTwoSurvivors() {

    survivors = [

        /* S-01 NORMAL */
        {
            id: "S-01",
            name: "ANITA",
            x: 185,
            y: 150,
            radius: 18,

            detected: false,
            rescued: false,

            condition: "normal",
            hidden: false,

            approach: null,
            mechanism: null,

            rescueDuration: 2000
        },

        /* S-02 BEHIND DEBRIS */
        {
            id: "S-02",
            name: "RAHUL",
            x: 580,
            y: 465,
            radius: 18,

            detected: false,
            rescued: false,

            condition: "direction",
            hidden: true,

            /*
               Player must approach from the left.
            */
            approach: "left",

            mechanism: null,

            rescueDuration: 2200
        },

        /* S-03 SMOKE */
        {
            id: "S-03",
            name: "MAYA",
            x: 1200,
            y: 360,
            radius: 18,

            detected: false,
            rescued: false,

            condition: "smoke",
            hidden: true,

            approach: null,
            mechanism: null,

            rescueDuration: 2300
        },

        /* S-04 MECHANISM */
        {
            id: "S-04",
            name: "ARJUN",
            x: 1470,
            y: 700,
            radius: 18,

            detected: false,
            rescued: false,

            condition: "mechanism",
            hidden: true,

            approach: null,

            mechanism: {
                x: 1370,
                y: 700,
                active: false
            },

            rescueDuration: 2400
        },

        /* S-05 UNSTABLE */
        {
            id: "S-05",
            name: "PRIYA",
            x: 820,
            y: 690,
            radius: 18,

            detected: false,
            rescued: false,

            condition: "unstable",
            hidden: true,

            approach: null,
            mechanism: null,

            rescueDuration: 3600
        }
    ];
}

/* =========================================================
   HAZARD MANAGER
========================================================= */

class HazardManager {

    constructor() {

        this.hazards = [];
        this.particles = [];

        this.reset();
    }

    reset() {

        this.hazards = [];
        this.particles = [];

        if (currentLevel === 1) {
            this.createLevelOneHazards();
        } else {
            this.createLevelTwoHazards();
        }
    }

    createLevelOneHazards() {

        this.hazards = [
            {
                type: "unstableFloor",
                x: 340,
                y: 400,
                w: 180,
                h: 100,
                damage: 0.0,
                slow: 0.78,
                warning: true
            },

            {
                type: "fire",
                x: 700,
                y: 620,
                w: 95,
                h: 75,
                damage: 5,
                slow: 1,
                warning: true
            },

            {
                type: "smoke",
                x: 1030,
                y: 300,
                w: 180,
                h: 120,
                density: 0.35,
                warning: true
            },

            {
                type: "sparks",
                x: 1160,
                y: 720,
                w: 80,
                h: 70,
                damage: 4,
                period: 2.2,
                phase: 0
            }
        ];
    }

    createLevelTwoHazards() {

        this.hazards = [

            {
                type: "unstableFloor",
                x: 300,
                y: 300,
                w: 210,
                h: 120,
                slow: 0.68,
                damage: 0.8,
                warning: true
            },

            {
                type: "unstableFloor",
                x: 720,
                y: 610,
                w: 180,
                h: 125,
                slow: 0.58,
                damage: 1.2,
                warning: true
            },

            {
                type: "unstableFloor",
                x: 1160,
                y: 590,
                w: 190,
                h: 130,
                slow: 0.65,
                damage: 1.0,
                warning: true
            },

            {
                type: "fire",
                x: 330,
                y: 600,
                w: 100,
                h: 85,
                damage: 4,
                warning: true
            },

            {
                type: "fire",
                x: 1320,
                y: 300,
                w: 100,
                h: 75,
                damage: 5,
                warning: true
            },

            {
                type: "smoke",
                x: 1110,
                y: 280,
                w: 250,
                h: 180,
                density: 0.58,
                warning: true
            },

            {
                type: "smoke",
                x: 690,
                y: 500,
                w: 230,
                h: 160,
                density: 0.35,
                warning: true
            },

            {
                type: "sparks",
                x: 420,
                y: 280,
                w: 85,
                h: 90,
                damage: 3,
                period: 2.4,
                phase: 0
            },

            {
                type: "sparks",
                x: 1430,
                y: 500,
                w: 85,
                h: 90,
                damage: 4,
                period: 1.8,
                phase: 0.5
            },

            {
                type: "panel",
                x: 1340,
                y: 650,
                w: 55,
                h: 75,
                warning: true
            }
        ];
    }

    update(dt) {

        for (const h of this.hazards) {

            if (h.type === "sparks") {

                h.phase += dt;

                const cycle =
                    h.phase %
                    (h.period || 2);

                h.active =
                    cycle < 0.45;
            }

            if (h.type === "smoke") {

                h.drift =
                    (h.drift || 0) +
                    dt * 0.2;
            }
        }

        this.updateParticles(dt);
    }

    updateParticles(dt) {

        for (const p of this.particles) {

            p.x += p.vx * dt;
            p.y += p.vy * dt;

            p.life -= dt;

            p.vy += 15 * dt;
        }

        this.particles =
            this.particles.filter(
                p => p.life > 0
            );
    }

    getSmokeDensityAt(x, y) {

        let density = 0;

        for (const h of this.hazards) {

            if (
                h.type === "smoke" &&
                pointInRect(x, y, h)
            ) {
                density =
                    Math.max(
                        density,
                        h.density
                    );
            }
        }

        return density;
    }

    getMovementMultiplier(x, y) {

        let multiplier = 1;

        for (const h of this.hazards) {

            if (
                h.type === "unstableFloor" &&
                pointInRect(x, y, h)
            ) {
                multiplier =
                    Math.min(
                        multiplier,
                        h.slow
                    );
            }
        }

        return multiplier;
    }

    applyPlayerEffects(dt) {

        if (player.damageCooldown > 0) {
            player.damageCooldown -= dt;
        }

        for (const h of this.hazards) {

            if (
                h.type === "fire" &&
                circleRectCollision(
                    player,
                    h
                )
            ) {

                damagePlayer(
                    h.damage * dt
                );
            }

            if (
                h.type === "sparks" &&
                h.active &&
                circleRectCollision(
                    player,
                    h
                )
            ) {

                damagePlayer(
                    h.damage * dt
                );
            }

            if (
                h.type === "unstableFloor" &&
                circleRectCollision(
                    player,
                    h
                )
            ) {

                damagePlayer(
                    h.damage * dt
                );
            }
        }
    }

    damageDebris(amount) {

        damagePlayer(amount);
    }

    drawWorldHazards(ctx) {

        for (const h of this.hazards) {

            if (h.type === "unstableFloor") {
                drawUnstableFloor(ctx, h);
            }

            if (h.type === "fire") {
                drawFireZone(ctx, h);
            }

            if (h.type === "smoke") {
                drawSmokeZone(ctx, h);
            }

            if (h.type === "sparks") {
                drawSparkZone(ctx, h);
            }

            if (h.type === "panel") {
                drawElectricalPanel(ctx, h);
            }
        }

        this.drawParticles(ctx);
    }

    drawParticles(ctx) {

        for (const p of this.particles) {

            ctx.globalAlpha =
                Math.max(
                    0,
                    Math.min(
                        1,
                        p.life
                    )
                );

            ctx.fillStyle = "#d4b39a";

            ctx.beginPath();
            ctx.arc(
                p.x,
                p.y,
                p.size,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }

        ctx.globalAlpha = 1;
    }

    getHazardsNearPlayer() {

        return this.hazards.filter(h => {

            const cx =
                h.x + h.w / 2;

            const cy =
                h.y + h.h / 2;

            return distance(
                player.x,
                player.y,
                cx,
                cy
            ) < 100;
        });
    }
}

const hazardManager = new HazardManager();

/* =========================================================
   AFTERSHOCK MANAGER
========================================================= */

class AftershockManager {

    constructor() {
        this.reset();
    }

    reset() {

        this.events = [];

        this.current = null;

        this.eventIndex = 0;

        this.missionTime = 0;

        this.buildSchedule();
    }

    buildSchedule() {

        if (currentLevel === 1) {

            this.events = [
                {
                    start: 10,
                    warning: 3.0,
                    quake: 1.0,
                    recovery: 3.5,
                    intensity: 0.20
                },

                {
                    start: 31,
                    warning: 3.0,
                    quake: 1.2,
                    recovery: 4.0,
                    intensity: 0.28
                },

                {
                    start: 53,
                    warning: 3.5,
                    quake: 1.5,
                    recovery: 4.5,
                    intensity: 0.36
                }
            ];

        } else {

            /*
             * Controlled Level 2 schedule.
             *
             * Events do not depend on randomness.
             * Their timing increases pressure gradually.
             */
            this.events = [

                {
                    start: 8,
                    warning: 3.5,
                    quake: 1.2,
                    recovery: 4.0,
                    intensity: 0.32
                },

                {
                    start: 22,
                    warning: 3.5,
                    quake: 1.5,
                    recovery: 4.5,
                    intensity: 0.42
                },

                {
                    start: 37,
                    warning: 4.0,
                    quake: 1.8,
                    recovery: 5.0,
                    intensity: 0.54
                },

                {
                    start: 52,
                    warning: 4.0,
                    quake: 2.0,
                    recovery: 5.5,
                    intensity: 0.66
                },

                {
                    start: 64,
                    warning: 4.0,
                    quake: 2.3,
                    recovery: 6.0,
                    intensity: 0.78
                }
            ];
        }
    }

    update(dt) {

        if (gameState !== "playing") {
            return;
        }

        this.missionTime += dt;

        if (!this.current) {

            const next =
                this.events[this.eventIndex];

            if (
                next &&
                this.missionTime >= next.start
            ) {

                this.current = {
                    ...next,
                    elapsed: 0,
                    phase: "warning"
                };

                updateComms(
                    "MAJOR AFTERSHOCK INCOMING"
                );

                showWarning(
                    "MAJOR AFTERSHOCK INCOMING"
                );
            }
        }

        if (!this.current) {
            return;
        }

        const e = this.current;

        e.elapsed += dt;

        if (
            e.phase === "warning"
        ) {

            shakeAmount =
                Math.max(
                    shakeAmount,
                    e.intensity * 1.5
                );

            if (
                e.elapsed >= e.warning
            ) {

                e.phase = "quake";
                e.elapsed = 0;

                updateComms(
                    "STRUCTURAL MOVEMENT DETECTED"
                );

                showWarning(
                    "AFTERSHOCK — HOLD POSITION"
                );
            }
        }

        else if (
            e.phase === "quake"
        ) {

            const progress =
                Math.min(
                    1,
                    e.elapsed / e.quake
                );

            const pulse =
                Math.sin(
                    progress *
                    Math.PI *
                    8
                );

            shakeAmount =
                e.intensity *
                (7 + Math.abs(pulse) * 5);

            screenFlash =
                Math.max(
                    screenFlash,
                    e.intensity * 0.13
                );

            structuralManager.applyAftershock(
                e.intensity,
                progress
            );

            hazardManager.spawnDust(
                player.x,
                player.y,
                Math.ceil(
                    e.intensity * 5
                )
            );

            if (
                e.elapsed >= e.quake
            ) {

                e.phase = "recovery";
                e.elapsed = 0;

                updateComms(
                    "AFTERSHOCK SUBSIDING"
                );

                showWarning(
                    "STRUCTURAL RECOVERY IN PROGRESS"
                );
            }
        }

        else if (
            e.phase === "recovery"
        ) {

            shakeAmount *=
                Math.max(
                    0,
                    1 - dt * 2
                );

            if (
                e.elapsed >= e.recovery
            ) {

                shakeAmount = 0;

                this.current = null;

                this.eventIndex++;

                updateComms(
                    this.eventIndex <
                    this.events.length
                        ? "BUILDING INSTABILITY RISING"
                        : "FINAL STRUCTURAL STATUS: CRITICAL"
                );

                hideWarning();
            }
        }
    }

    getIntensity() {

        if (!this.current) {
            return 0;
        }

        return this.current.intensity;
    }
}

const aftershockManager =
    new AftershockManager();

/* =========================================================
   STRUCTURAL MOVEMENT
========================================================= */

class StructuralManager {

    constructor() {
        this.reset();
    }

    reset() {

        this.sections = [];

        if (currentLevel === 2) {

            this.sections = [
                {
                    baseX: 515,
                    baseY: 390,
                    x: 515,
                    y: 390,
                    w: 115,
                    h: 28,
                    phase: 0
                },

                {
                    baseX: 935,
                    baseY: 420,
                    x: 935,
                    y: 420,
                    w: 120,
                    h: 28,
                    phase: 1
                },

                {
                    baseX: 1340,
                    baseY: 470,
                    x: 1340,
                    y: 470,
                    w: 110,
                    h: 26,
                    phase: 2
                }
            ];
        }
    }

    applyAftershock(intensity, progress) {

        for (const s of this.sections) {

            const offset =
                Math.sin(
                    progress *
                    Math.PI *
                    5 +
                    s.phase
                ) *
                intensity *
                8;

            s.x =
                s.baseX + offset;

            s.y =
                s.baseY +
                Math.cos(
                    progress *
                    Math.PI *
                    4 +
                    s.phase
                ) *
                intensity *
                3;
        }
    }

    updateRecovery() {

        for (const s of this.sections) {

            s.x +=
                (s.baseX - s.x) *
                0.04;

            s.y +=
                (s.baseY - s.y) *
                0.04;
        }
    }

    draw(ctx) {

        for (const s of this.sections) {

            ctx.save();

            ctx.fillStyle =
                "rgba(104,110,109,0.95)";

            ctx.fillRect(
                s.x,
                s.y,
                s.w,
                s.h
            );

            ctx.strokeStyle =
                "rgba(255,130,70,0.35)";

            ctx.strokeRect(
                s.x,
                s.y,
                s.w,
                s.h
            );

            ctx.restore();
        }
    }

    getRects() {

        return this.sections;
    }
}

const structuralManager =
    new StructuralManager();

/* =========================================================
   AFTERSHOCK DUST
========================================================= */

HazardManager.prototype.spawnDust =
    function (x, y, amount) {

        for (let i = 0; i < amount; i++) {

            const angle =
                Math.random() *
                Math.PI *
                2;

            const speed =
                20 +
                Math.random() *
                35;

            this.particles.push({
                x,
                y,
                vx:
                    Math.cos(angle) *
                    speed,

                vy:
                    Math.sin(angle) *
                    speed,

                size:
                    2 +
                    Math.random() *
                    4,

                life:
                    0.8 +
                    Math.random() *
                    0.7
            });
        }
    };

/* =========================================================
   COLLISION
========================================================= */

function circleRectCollision(circle, r) {

    const cx = circle.x;
    const cy = circle.y;

    const closestX =
        Math.max(
            r.x,
            Math.min(
                cx,
                r.x + r.w
            )
        );

    const closestY =
        Math.max(
            r.y,
            Math.min(
                cy,
                r.y + r.h
            )
        );

    const dx =
        cx - closestX;

    const dy =
        cy - closestY;

    return (
        dx * dx +
        dy * dy
    ) <
    (circle.width / 2) *
    (circle.width / 2);
}

function pointInRect(x, y, r) {

    return (
        x >= r.x &&
        x <= r.x + r.w &&
        y >= r.y &&
        y <= r.y + r.h
    );
}

function getCollisionRects() {

    return [
        ...walls,
        ...furniture,
        ...debrisObjects,
        ...structuralManager.getRects()
    ];
}

function movePlayer(dx, dy) {

    const multiplier =
        hazardManager.getMovementMultiplier(
            player.x,
            player.y
        );

    const speed =
        player.speed *
        multiplier;

    dx *= speed;
    dy *= speed;

    let nextX =
        player.x + dx;

    let nextY =
        player.y + dy;

    if (!collidesAt(nextX, player.y)) {
        player.x = nextX;
    }

    if (!collidesAt(player.x, nextY)) {
        player.y = nextY;
    }

    player.x =
        Math.max(
            45,
            Math.min(
                WORLD.width - 45,
                player.x
            )
        );

    player.y =
        Math.max(
            45,
            Math.min(
                WORLD.height - 45,
                player.y
            )
        );
}

function collidesAt(x, y) {

    const test = {
        x,
        y,
        width: player.width,
        height: player.height
    };

    for (const r of getCollisionRects()) {

        if (
            circleRectCollision(
                test,
                r
            )
        ) {
            return true;
        }
    }

    return false;
}

/* =========================================================
   PLAYER UPDATE
========================================================= */

function updatePlayer(dt) {

    let dx = 0;
    let dy = 0;

    if (
        keys["w"] ||
        keys["arrowup"]
    ) {
        dy -= 1;
    }

    if (
        keys["s"] ||
        keys["arrowdown"]
    ) {
        dy += 1;
    }

    if (
        keys["a"] ||
        keys["arrowleft"]
    ) {
        dx -= 1;
        player.facing = "left";
    }

    if (
        keys["d"] ||
        keys["arrowright"]
    ) {
        dx += 1;
        player.facing = "right";
    }

    const length =
        Math.hypot(dx, dy);

    player.moving =
        length > 0;

    if (length > 0) {

        dx /= length;
        dy /= length;

        if (Math.abs(dx) > 0.1) {
            player.facing =
                dx > 0
                    ? "right"
                    : "left";
        }

        movePlayer(dx, dy);

        player.walkTime += dt * 9;
    } else {

        player.walkTime += dt * 2;
    }

    hazardManager.applyPlayerEffects(dt);

    updateRescueInteraction(dt);

    if (player.damageCooldown > 0) {
        playerStatusEl.textContent =
            "INJURED";
    } else {
        playerStatusEl.textContent =
            "ACTIVE";
    }
}

/* =========================================================
   DAMAGE
========================================================= */

function damagePlayer(amount) {

    if (
        player.damageCooldown > 0
    ) {
        return;
    }

    stability =
        Math.max(
            0,
            stability - amount
        );

    player.damageCooldown =
        0.25;

    screenFlash =
        Math.max(
            screenFlash,
            0.10
        );

    if (stability <= 0) {

        finishMission(
            false,
            "RESCUE OFFICER STABILITY REACHED ZERO"
        );
    }
}

/* =========================================================
   RESCUE SYSTEM
========================================================= */

function getNearbySurvivor() {

    let best = null;
    let bestDistance = Infinity;

    for (const s of survivors) {

        if (s.rescued) {
            continue;
        }

        const d =
            distance(
                player.x,
                player.y,
                s.x,
                s.y
            );

        if (
            d < 48 &&
            d < bestDistance
        ) {

            best = s;
            bestDistance = d;
        }
    }

    return best;
}

function updateRescueInteraction(dt) {

    const nearby =
        getNearbySurvivor();

    if (!nearby) {

        interactionPrompt.classList.add(
            "hidden"
        );

        rescueState.survivor = null;
        rescueState.progress = 0;

        return;
    }

    if (!nearby.detected) {

        return;
    }

    const condition =
        checkRescueCondition(
            nearby
        );

    if (!condition.allowed) {

        interactionPrompt.classList.remove(
            "hidden"
        );

        interactionPrompt.innerHTML =
            `<span style="color:#ff9c7e">${condition.message}</span>`;

        rescueState.survivor = null;
        rescueState.progress = 0;

        return;
    }

    interactionPrompt.classList.remove(
        "hidden"
    );

    interactionPrompt.innerHTML =
        `HOLD <kbd>E</kbd> TO RESCUE`;

    if (
        keys["e"]
    ) {

        if (
            rescueState.survivor !== nearby
        ) {

            rescueState.survivor =
                nearby;

            rescueState.progress = 0;
        }

        rescueState.progress +=
            dt * 1000;

        const pct =
            rescueState.progress /
            nearby.rescueDuration;

        interactionPrompt.innerHTML =
            `RESCUING ${nearby.id} — ${Math.floor(
                Math.min(1, pct) * 100
            )}%`;

        if (
            rescueState.progress >=
            nearby.rescueDuration
        ) {

            completeRescue(
                nearby
            );
        }

    } else {

        rescueState.survivor = null;
        rescueState.progress = 0;
    }
}

function checkRescueCondition(s) {

    if (s.condition === "normal") {

        return {
            allowed: true
        };
    }

    if (s.condition === "direction") {

        /*
         * Specific approach direction:
         * player must be on the left side.
         */
        if (
            player.x <
            s.x - 10
        ) {

            return {
                allowed: true
            };
        }

        return {
            allowed: false,
            message:
                "APPROACH FROM THE LEFT SIDE"
        };
    }

    if (s.condition === "smoke") {

        const smoke =
            hazardManager.getSmokeDensityAt(
                s.x,
                s.y
            );

        if (
            smoke > 0
        ) {

            if (
                distance(
                    player.x,
                    player.y,
                    s.x,
                    s.y
                ) < 70
            ) {

                return {
                    allowed: true
                };
            }

            return {
                allowed: false,
                message:
                    "ENTER THE SMOKE AREA TO REACH SURVIVOR"
            };
        }

        return {
            allowed: true
        };
    }

    if (s.condition === "mechanism") {

        if (
            s.mechanism.active
        ) {

            return {
                allowed: true
            };
        }

        return {
            allowed: false,
            message:
                "ACTIVATE THE EMERGENCY MECHANISM FIRST"
        };
    }

    if (s.condition === "unstable") {

        return {
            allowed: true
        };
    }

    return {
        allowed: true
    };
}

function completeRescue(s) {

    if (s.rescued) {
        return;
    }

    s.rescued = true;
    s.detected = true;

    rescuedCount++;

    let rescuePoints = 500;

    /*
     * Difficulty bonuses.
     */
    if (s.condition === "unstable") {
        rescuePoints += 300;
    }

    if (s.condition === "mechanism") {
        rescuePoints += 200;
    }

    if (s.condition === "direction") {
        rescuePoints += 150;
    }

    if (s.condition === "smoke") {
        rescuePoints += 150;
    }

    addScore(
        rescuePoints,
        `RESCUE ${s.id}`
    );

    hazardsAvoided += 1;

    rescueState.survivor = null;
    rescueState.progress = 0;

    updateComms(
        `${s.id} — SURVIVOR RESCUED`
    );

    showWarning(
        `SURVIVOR RESCUED — ${s.id}`
    );

    if (
        rescuedCount >=
        survivors.length
    ) {

        objectiveTextEl.textContent =
            "ALL SURVIVORS RESCUED — REACH THE EVACUATION ZONE";
    }
}

/* =========================================================
   MECHANISM INTERACTION
========================================================= */

function updateMechanism() {

    if (currentLevel !== 2) {
        return;
    }

    for (const s of survivors) {

        if (
            s.condition !== "mechanism" ||
            !s.mechanism ||
            s.rescued
        ) {
            continue;
        }

        const m =
            s.mechanism;

        const d =
            distance(
                player.x,
                player.y,
                m.x,
                m.y
            );

        if (
            !m.active &&
            d < 55
        ) {

            if (
                keys["e"]
            ) {

                m.active = true;

                addScore(
                    100,
                    "EMERGENCY MECHANISM ACTIVATED"
                );

                updateComms(
                    "EMERGENCY MECHANISM ONLINE"
                );

                showWarning(
                    "ACCESS ROUTE UNLOCKED"
                );
            }
        }
    }
}

/* =========================================================
   SCORE
========================================================= */

function addScore(points, label) {

    score += points;

    score =
        Math.max(
            0,
            Math.floor(score)
        );

    scoreEl.textContent =
        String(score)
            .padStart(6, "0");

    if (label) {
        updateComms(
            `${label} +${points}`
        );
    }
}

/* =========================================================
   COMMS
========================================================= */

function updateComms(message) {

    commsMessage = message;
    commsTextEl.textContent = message;
    commsTimer = 3;
}

function updateCommsTimer(dt) {

    if (commsTimer > 0) {

        commsTimer -= dt;

        if (commsTimer <= 0) {

            commsTextEl.textContent =
                currentLevel === 1
                    ? "BUILDING INSTABILITY: LOW"
                    : "BUILDING INSTABILITY: CRITICAL";
        }
    }
}

/* =========================================================
   WARNING
========================================================= */

let warningTimer = 0;

function showWarning(text) {

    warningText.textContent = text;

    warningBanner.classList.remove(
        "hidden"
    );

    warningTimer = 2.2;
}

function hideWarning() {

    warningBanner.classList.add(
        "hidden"
    );
}

function updateWarning(dt) {

    if (warningTimer > 0) {

        warningTimer -= dt;

        if (warningTimer <= 0) {
            hideWarning();
        }
    }
}

/* =========================================================
   TIMER
========================================================= */

function updateTimer() {

    const elapsed =
        (performance.now() -
            missionStartTime) /
        1000;

    remainingTime =
        Math.max(
            0,
            LEVEL_CONFIG[currentLevel].time -
                elapsed
        );

    timerEl.textContent =
        Math.ceil(
            remainingTime
        );

    if (
        remainingTime <= 30 &&
        remainingTime > 15
    ) {

        timerEl.style.color =
            "#ffd35c";

    } else if (
        remainingTime <= 15
    ) {

        timerEl.style.color =
            "#ff5b45";

    } else {

        timerEl.style.color =
            "#ffb35c";
    }

    if (
        remainingTime <= 0
    ) {

        finishMission(
            false,
            "TIME EXPIRED"
        );
    }
}

/* =========================================================
   SURVIVOR DETECTION
========================================================= */

function updateSurvivorDetection() {

    foundCount = 0;

    const smoke =
        hazardManager.getSmokeDensityAt(
            player.x,
            player.y
        );

    for (const s of survivors) {

        if (s.rescued) {
            continue;
        }

        let detectionRange =
            currentLevel === 1
                ? 230
                : 200;

        /*
         * Flashlight is essential in Level 2.
         */
        if (
            currentLevel === 2
        ) {

            detectionRange =
                player.flashlightRange;

            if (
                smoke > 0.2
            ) {
                detectionRange *=
                    0.58;
            }
        }

        const d =
            distance(
                player.x,
                player.y,
                s.x,
                s.y
            );

        if (
            d <= detectionRange
        ) {

            if (
                !s.detected
            ) {

                s.detected = true;

                addScore(
                    50,
                    `SURVIVOR DETECTED — ${s.id}`
                );

                showWarning(
                    `SURVIVOR DETECTED — ${s.id}`
                );
            }
        }

        if (s.detected) {
            foundCount++;
        }
    }
}

/* =========================================================
   UPDATE HUD
========================================================= */

function updateHUD() {

    foundCountEl.textContent =
        foundCount;

    rescuedCountEl.textContent =
        rescuedCount;

    remainingCountEl.textContent =
        Math.max(
            0,
            survivors.length -
                rescuedCount
        );

    stabilityText.textContent =
        `${Math.round(stability)}%`;

    stabilityBar.style.width =
        `${stability}%`;

    if (
        stability > 60
    ) {

        stabilityBar.style.background =
            "#64e39a";

    } else if (
        stability > 30
    ) {

        stabilityBar.style.background =
            "#ffd35c";

    } else {

        stabilityBar.style.background =
            "#ff493d";
    }

    updateSurvivorList();

    const smoke =
        hazardManager.getSmokeDensityAt(
            player.x,
            player.y
        );

    if (
        smoke > 0.25
    ) {

        visibilityWarning.classList.remove(
            "hidden"
        );

    } else {

        visibilityWarning.classList.add(
            "hidden"
        );
    }
}

function updateSurvivorList() {

    survivorMissionList.innerHTML = "";

    for (const s of survivors) {

        const div =
            document.createElement(
                "div"
            );

        div.className =
            "survivor-item";

        if (s.rescued) {
            div.classList.add(
                "rescued"
            );
        } else if (
            s.detected
        ) {
            div.classList.add(
                "found"
            );
        }

        if (
            s.condition === "unstable" &&
            !s.rescued
        ) {
            div.classList.add(
                "danger"
            );
        }

        let conditionText = "";

        if (s.rescued) {
            conditionText =
                "RESCUED";
        } else if (!s.detected) {
            conditionText =
                "UNKNOWN";
        } else {

            switch (
                s.condition
            ) {

                case "normal":
                    conditionText =
                        "READY";
                    break;

                case "direction":
                    conditionText =
                        "DEBRIS";
                    break;

                case "smoke":
                    conditionText =
                        "SMOKE";
                    break;

                case "mechanism":
                    conditionText =
                        s.mechanism.active
                            ? "ACCESS OPEN"
                            : "MECHANISM";
                    break;

                case "unstable":
                    conditionText =
                        "CRITICAL";
                    break;
            }
        }

        div.innerHTML = `
            <span class="sid">${s.id}</span>
            <span>${s.name}</span>
            <span>${conditionText}</span>
        `;

        survivorMissionList.appendChild(
            div
        );
    }
}

/* =========================================================
   EVACUATION
========================================================= */

function checkEvacuation() {

    if (
        !exitZone
    ) {
        return;
    }

    if (
        circleRectCollision(
            player,
            exitZone
        )
    ) {

        if (
            rescuedCount >=
            survivors.length
        ) {

            const timeBonus =
                Math.floor(
                    remainingTime *
                    20
                );

            addScore(
                1000 +
                    timeBonus,
                "SAFE EVACUATION"
            );

            finishMission(
                true,
                "ALL SURVIVORS EVACUATED SUCCESSFULLY"
            );

        } else {

            objectiveTextEl.textContent =
                `RESCUE ${
                    survivors.length -
                    rescuedCount
                } MORE SURVIVOR(S)`;
        }
    }
}

/* =========================================================
   MISSION OUTCOME
========================================================= */

function finishMission(
    won,
    reason
) {

    if (
        gameState === "outcome"
    ) {
        return;
    }

    gameState = "outcome";
    missionPaused = true;

    hideAllScreens();

    if (
        currentLevel === 1
    ) {
        level1Score = score;
    }

    const rescuedRatio =
        survivors.length > 0
            ? rescuedCount /
              survivors.length
            : 0;

    const efficiency =
        Math.round(
            rescuedRatio *
                100
        );

    let grade = "C";

    if (won) {

        if (
            efficiency >= 100 &&
            remainingTime >= 25 &&
            stability >= 75
        ) {
            grade = "S";

        } else if (
            efficiency >= 100 &&
            remainingTime >= 15
        ) {
            grade = "A";

        } else if (
            efficiency >= 80
        ) {
            grade = "B";

        } else {
            grade = "C";
        }

    } else {

        if (
            rescuedRatio >= 0.8
        ) {
            grade = "C";
        } else if (
            rescuedRatio >= 0.5
        ) {
            grade = "D";
        } else {
            grade = "F";
        }
    }

    document.getElementById(
        "outcomeStatus"
    ).textContent =
        won
            ? "MISSION ACCOMPLISHED"
            : "MISSION FAILED";

    document
        .getElementById(
            "outcomeStatus"
        )
        .classList.toggle(
            "failed",
            !won
        );

    document.getElementById(
        "outcomeTitle"
    ).textContent =
        won
            ? "EVACUATION COMPLETE"
            : "RESCUE OPERATION TERMINATED";

    document.getElementById(
        "outcomeReason"
    ).textContent =
        reason;

    document.getElementById(
        "outcomeRescued"
    ).textContent =
        `${rescuedCount} / ${survivors.length}`;

    document.getElementById(
        "outcomeScore"
    ).textContent =
        score.toLocaleString();

    document.getElementById(
        "outcomeTime"
    ).textContent =
        won
            ? `${Math.ceil(
                remainingTime
            )}s`
            : `${Math.floor(
                LEVEL_CONFIG[currentLevel].time -
                remainingTime
            )}s`;

    document.getElementById(
        "outcomeHazards"
    ).textContent =
        hazardsAvoided;

    document.getElementById(
        "outcomeEfficiency"
    ).textContent =
        `${efficiency}%`;

    document.getElementById(
        "outcomeGrade"
    ).textContent =
        grade;

    showScreen("outcome");
}

/* =========================================================
   DRAWING
========================================================= */

let camera = {
    x: 0,
    y: 0
};

function updateCamera() {

    const targetX =
        player.x -
        window.innerWidth /
            2;

    const targetY =
        player.y -
        window.innerHeight /
            2;

    camera.x +=
        (
            targetX -
            camera.x
        ) *
        0.08;

    camera.y +=
        (
            targetY -
            camera.y
        ) *
        0.08;

    camera.x =
        Math.max(
            0,
            Math.min(
                WORLD.width -
                    window.innerWidth,
                camera.x
            )
        );

    camera.y =
        Math.max(
            0,
            Math.min(
                WORLD.height -
                    window.innerHeight,
                camera.y
            )
        );
}

function drawGame() {

    const w =
        window.innerWidth;

    const h =
        window.innerHeight;

    ctx.clearRect(
        0,
        0,
        w,
        h
    );

    let sx = 0;
    let sy = 0;

    if (
        shakeAmount > 0
    ) {

        sx =
            (
                Math.random() -
                0.5
            ) *
            shakeAmount;

        sy =
            (
                Math.random() -
                0.5
            ) *
            shakeAmount;
    }

    ctx.save();

    ctx.translate(
        -camera.x + sx,
        -camera.y + sy
    );

    drawWorldBackground();

    drawWalls();

    drawFurniture();

    drawDebris();

    structuralManager.draw(ctx);

    hazardManager.drawWorldHazards(ctx);

    drawSurvivors();

    drawExit();

    drawPlayer();

    drawMechanisms();

    ctx.restore();

    drawVisibilityOverlay();

    drawScreenFlash();

    drawVignette();
}

/* =========================================================
   WORLD BACKGROUND
========================================================= */

function drawWorldBackground() {

    ctx.fillStyle =
        "#101719";

    ctx.fillRect(
        0,
        0,
        WORLD.width,
        WORLD.height
    );

    /*
     * Floor tiles.
     */
    ctx.strokeStyle =
        "rgba(255,255,255,0.025)";

    ctx.lineWidth = 1;

    const grid = 40;

    for (
        let x = 0;
        x < WORLD.width;
        x += grid
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            0
        );

        ctx.lineTo(
            x,
            WORLD.height
        );

        ctx.stroke();
    }

    for (
        let y = 0;
        y < WORLD.height;
        y += grid
    ) {

        ctx.beginPath();

        ctx.moveTo(
            0,
            y
        );

        ctx.lineTo(
            WORLD.width,
            y
        );

        ctx.stroke();
    }

    /*
     * Damaged floor patches.
     */
    for (
        let i = 0;
        i < 18;
        i++
    ) {

        const x =
            70 +
            ((i * 241) %
                1450);

        const y =
            70 +
            ((i * 173) %
                800);

        ctx.fillStyle =
            "rgba(80,70,60,0.08)";

        ctx.fillRect(
            x,
            y,
            60 + (i % 3) * 20,
            30 + (i % 4) * 15
        );
    }
}

/* =========================================================
   WALLS
========================================================= */

function drawWalls() {

    for (const r of walls) {

        ctx.fillStyle =
            "#293136";

        ctx.fillRect(
            r.x,
            r.y,
            r.w,
            r.h
        );

        ctx.strokeStyle =
            "rgba(255,140,70,0.17)";

        ctx.strokeRect(
            r.x,
            r.y,
            r.w,
            r.h
        );
    }

    /*
     * Wall cracks.
     */
    ctx.strokeStyle =
        "rgba(150,150,140,0.22)";

    ctx.lineWidth = 2;

    const cracks = [
        [350, 70, 390, 120],
        [700, 250, 740, 300],
        [1110, 90, 1150, 145],
        [1500, 230, 1550, 280],
        [350, 850, 410, 900],
        [1200, 850, 1250, 900]
    ];

    for (const c of cracks) {

        ctx.beginPath();

        ctx.moveTo(
            c[0],
            c[1]
        );

        ctx.lineTo(
            c[2],
            c[3]
        );

        ctx.stroke();
    }
}

/* =========================================================
   FURNITURE
========================================================= */

function drawFurniture() {

    for (const f of furniture) {

        if (
            f.type === "desk"
        ) {

            ctx.fillStyle =
                "#353b3c";

            ctx.fillRect(
                f.x,
                f.y,
                f.w,
                f.h
            );

            ctx.fillStyle =
                "#22282a";

            ctx.fillRect(
                f.x + 7,
                f.y + f.h,
                8,
                20
            );

            ctx.fillRect(
                f.x +
                    f.w -
                    15,
                f.y + f.h,
                8,
                20
            );

        } else {

            ctx.fillStyle =
                "#404646";

            ctx.fillRect(
                f.x,
                f.y,
                f.w,
                f.h
            );

            ctx.strokeStyle =
                "rgba(255,255,255,0.08)";

            ctx.strokeRect(
                f.x,
                f.y,
                f.w,
                f.h
            );
        }
    }
}

/* =========================================================
   DEBRIS
========================================================= */

function drawDebris() {

    for (const d of debrisObjects) {

        let color =
            "#5d5b55";

        if (
            d.type === "small"
        ) {
            color =
                "#777169";
        }

        if (
            d.type === "large"
        ) {
            color =
                "#4b4a46";
        }

        if (
            d.type === "ceiling"
        ) {
            color =
                "#69665e";
        }

        ctx.fillStyle =
            color;

        ctx.fillRect(
            d.x,
            d.y,
            d.w,
            d.h
        );

        ctx.strokeStyle =
            "rgba(255,140,80,0.22)";

        ctx.strokeRect(
            d.x,
            d.y,
            d.w,
            d.h
        );

        /*
         * Debris highlight.
         */
        ctx.strokeStyle =
            "rgba(255,255,255,0.08)";

        ctx.beginPath();

        ctx.moveTo(
            d.x + 5,
            d.y + 7
        );

        ctx.lineTo(
            d.x + d.w - 5,
            d.y + d.h - 8
        );

        ctx.stroke();
    }
}

/* =========================================================
   EXIT
========================================================= */

function drawExit() {

    if (!exitZone) {
        return;
    }

    const active =
        rescuedCount >=
        survivors.length;

    ctx.save();

    ctx.fillStyle =
        active
            ? "rgba(70,230,150,0.13)"
            : "rgba(255,100,50,0.08)";

    ctx.fillRect(
        exitZone.x,
        exitZone.y,
        exitZone.w,
        exitZone.h
    );

    ctx.strokeStyle =
        active
            ? "#64e39a"
            : "#8a5142";

    ctx.lineWidth = 3;

    ctx.strokeRect(
        exitZone.x,
        exitZone.y,
        exitZone.w,
        exitZone.h
    );

    ctx.fillStyle =
        active
            ? "#64e39a"
            : "#9a6a5c";

    ctx.font =
        "900 10px Segoe UI";

    ctx.textAlign =
        "center";

    ctx.fillText(
        active
            ? "EVACUATION"
            : "EXIT",
        exitZone.x +
            exitZone.w / 2,
        exitZone.y +
            exitZone.h / 2
    );

    ctx.restore();
}

/* =========================================================
   SURVIVORS DRAW
========================================================= */

function drawSurvivors() {

    for (const s of survivors) {

        if (s.rescued) {
            continue;
        }

        /*
         * Survivors outside detection range
         * are hidden in darkness.
         */
        if (
            currentLevel === 2 &&
            !s.detected
        ) {

            continue;
        }

        const pulse =
            1 +
            Math.sin(
                performance.now() /
                180
            ) *
            0.15;

        ctx.save();

        ctx.translate(
            s.x,
            s.y
        );

        ctx.scale(
            pulse,
            pulse
        );

        /*
         * Rescue marker.
         */
        ctx.beginPath();

        ctx.arc(
            0,
            0,
            27,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle =
            s.condition === "unstable"
                ? "rgba(255,75,55,0.75)"
                : "rgba(255,170,70,0.75)";

        ctx.lineWidth = 2;

        ctx.stroke();

        /*
         * Person.
         */
        ctx.fillStyle =
            "#d6a17e";

        ctx.beginPath();

        ctx.arc(
            0,
            -8,
            7,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.fillStyle =
            s.condition === "unstable"
                ? "#8c3c35"
                : "#4f7b88";

        ctx.fillRect(
            -9,
            0,
            18,
            15
        );

        /*
         * Condition icon.
         */
        ctx.fillStyle =
            "#ffffff";

        ctx.font =
            "900 8px Segoe UI";

        ctx.textAlign =
            "center";

        let icon =
            "!";

        if (
            s.condition === "normal"
        ) {
            icon = "+";
        }

        if (
            s.condition === "direction"
        ) {
            icon = "←";
        }

        if (
            s.condition === "smoke"
        ) {
            icon = "S";
        }

        if (
            s.condition === "mechanism"
        ) {
            icon = "M";
        }

        if (
            s.condition === "unstable"
        ) {
            icon = "!";
        }

        ctx.fillText(
            icon,
            0,
            5
        );

        ctx.restore();

        /*
         * ID label.
         */
        ctx.save();

        ctx.fillStyle =
            "rgba(3,7,9,0.88)";

        const label =
            `${s.id}  ${s.name}`;

        ctx.font =
            "900 9px Segoe UI";

        const width =
            ctx.measureText(
                label
            ).width + 12;

        ctx.fillRect(
            s.x -
                width / 2,
            s.y - 47,
            width,
            15
        );

        ctx.fillStyle =
            "#f1b86e";

        ctx.textAlign =
            "center";

        ctx.fillText(
            label,
            s.x,
            s.y - 36
        );

        ctx.restore();
    }
}

/* =========================================================
   MECHANISM DRAW
========================================================= */

function drawMechanisms() {

    for (const s of survivors) {

        if (
            !s.mechanism ||
            s.rescued
        ) {
            continue;
        }

        const m =
            s.mechanism;

        ctx.save();

        ctx.translate(
            m.x,
            m.y
        );

        ctx.fillStyle =
            m.active
                ? "#244c42"
                : "#3e3028";

        ctx.fillRect(
            -17,
            -23,
            34,
            46
        );

        ctx.strokeStyle =
            m.active
                ? "#64e39a"
                : "#ff9c50";

        ctx.lineWidth = 2;

        ctx.strokeRect(
            -17,
            -23,
            34,
            46
        );

        ctx.fillStyle =
            m.active
                ? "#64e39a"
                : "#ff684d";

        ctx.beginPath();

        ctx.arc(
            0,
            -6,
            5,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.fillStyle =
            "#aab7ba";

        ctx.font =
            "900 7px Segoe UI";

        ctx.textAlign =
            "center";

        ctx.fillText(
            m.active
                ? "ONLINE"
                : "EMERGENCY",
            0,
            12
        );

        ctx.restore();
    }
}

/* =========================================================
   PLAYER DRAW
========================================================= */

function drawPlayer() {

    const bob =
        player.moving
            ? Math.sin(
                player.walkTime
            ) * 2
            : Math.sin(
                player.walkTime * 0.5
            ) * 0.8;

    ctx.save();

    ctx.translate(
        player.x,
        player.y + bob
    );

    /*
     * Shadow.
     */
    ctx.fillStyle =
        "rgba(0,0,0,0.45)";

    ctx.beginPath();

    ctx.ellipse(
        0,
        14,
        17,
        7,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    /*
     * Boots.
     */
    ctx.fillStyle =
        "#151a1c";

    ctx.fillRect(
        -9,
        10,
        7,
        9
    );

    ctx.fillRect(
        2,
        10,
        7,
        9
    );

    /*
     * Legs.
     */
    ctx.fillStyle =
        "#263238";

    ctx.fillRect(
        -8,
        2,
        7,
        12
    );

    ctx.fillRect(
        2,
        2,
        7,
        12
    );

    /*
     * Body.
     */
    ctx.fillStyle =
        "#d88638";

    ctx.fillRect(
        -12,
        -15,
        24,
        21
    );

    /*
     * Reflective strips.
     */
    ctx.fillStyle =
        "#f1dca2";

    ctx.fillRect(
        -12,
        -5,
        24,
        3
    );

    /*
     * Arms.
     */
    ctx.fillStyle =
        "#c97838";

    ctx.fillRect(
        -17,
        -12,
        6,
        18
    );

    ctx.fillRect(
        11,
        -12,
        6,
        18
    );

    /*
     * Head.
     */
    ctx.fillStyle =
        "#b97850";

    ctx.beginPath();

    ctx.arc(
        0,
        -23,
        8,
        0,
        Math.PI * 2
    );

    ctx.fill();

    /*
     * Helmet.
     */
    ctx.fillStyle =
        "#e48b36";

    ctx.beginPath();

    ctx.arc(
        0,
        -25,
        9,
        Math.PI,
        Math.PI * 2
    );

    ctx.fill();

    /*
     * Helmet visor.
     */
    ctx.fillStyle =
        "#243b43";

    ctx.fillRect(
        -7,
        -25,
        14,
        4
    );

    /*
     * Radio.
     */
    ctx.fillStyle =
        "#222d31";

    ctx.fillRect(
        10,
        -10,
        5,
        8
    );

    /*
     * Flashlight.
     */
    ctx.save();

    if (
        player.facing === "right"
    ) {

        ctx.translate(
            18,
            -8
        );

        ctx.rotate(
            0.05
        );

    } else {

        ctx.translate(
            -18,
            -8
        );

        ctx.rotate(
            Math.PI -
                0.05
        );
    }

    ctx.fillStyle =
        "#c6d1d3";

    ctx.fillRect(
        -3,
        -2,
        14,
        4
    );

    ctx.fillStyle =
        "#fff1a3";

    ctx.beginPath();

    ctx.arc(
        12,
        0,
        3,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();

    ctx.restore();
}

/* =========================================================
   VISIBILITY
========================================================= */

function drawVisibilityOverlay() {

    if (
        gameState !== "playing" &&
        gameState !== "paused"
    ) {
        return;
    }

    const w =
        window.innerWidth;

    const h =
        window.innerHeight;

    const smoke =
        hazardManager.getSmokeDensityAt(
            player.x,
            player.y
        );

    /*
     * Level 1 remains relatively visible.
     * Level 2 uses stronger flashlight darkness.
     */
    let darkness =
        currentLevel === 2
            ? 0.62
            : 0.15;

    darkness +=
        smoke * 0.18;

    darkness =
        Math.min(
            0.78,
            darkness
        );

    ctx.save();

    /*
     * Dark environment.
     */
    ctx.fillStyle =
        `rgba(1,4,7,${darkness})`;

    ctx.fillRect(
        0,
        0,
        w,
        h
    );

    /*
     * Flashlight.
     */
    const px =
        player.x -
        camera.x;

    const py =
        player.y -
        camera.y;

    const range =
        player.flashlightRange;

    const gradient =
        ctx.createRadialGradient(
            px,
            py,
            30,
            px,
            py,
            range
        );

    gradient.addColorStop(
        0,
        "rgba(255,245,190,0.38)"
    );

    gradient.addColorStop(
        0.35,
        "rgba(255,240,180,0.18)"
    );

    gradient.addColorStop(
        0.75,
        "rgba(255,235,180,0.06)"
    );

    gradient.addColorStop(
        1,
        "rgba(255,235,180,0)"
    );

    /*
     * Screen-space flashlight circle.
     */
    ctx.globalCompositeOperation =
        "lighter";

    ctx.fillStyle =
        gradient;

    ctx.beginPath();

    ctx.arc(
        px,
        py,
        range,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.globalCompositeOperation =
        "source-over";

    /*
     * Soft smoke layer.
     */
    if (
        smoke > 0
    ) {

        ctx.fillStyle =
            `rgba(155,150,140,${
                0.05 +
                smoke * 0.10
            })`;

        ctx.fillRect(
            0,
            0,
            w,
            h
        );
    }

    ctx.restore();
}

/* =========================================================
   SCREEN EFFECTS
========================================================= */

function drawScreenFlash() {

    if (
        screenFlash <= 0
    ) {
        return;
    }

    ctx.fillStyle =
        `rgba(255,190,120,${screenFlash})`;

    ctx.fillRect(
        0,
        0,
        window.innerWidth,
        window.innerHeight
    );

    screenFlash *= 0.90;
}

function drawVignette() {

    const w =
        window.innerWidth;

    const h =
        window.innerHeight;

    const gradient =
        ctx.createRadialGradient(
            w / 2,
            h / 2,
            Math.min(
                w,
                h
            ) * 0.25,

            w / 2,
            h / 2,
            Math.max(
                w,
                h
            ) * 0.72
        );

    gradient.addColorStop(
        0,
        "rgba(0,0,0,0)"
    );

    gradient.addColorStop(
        1,
        "rgba(0,0,0,0.45)"
    );

    ctx.fillStyle =
        gradient;

    ctx.fillRect(
        0,
        0,
        w,
        h
    );
}

/* =========================================================
   HAZARD DRAWING
========================================================= */

function drawUnstableFloor(
    ctx,
    h
) {

    ctx.save();

    ctx.fillStyle =
        "rgba(160,100,65,0.13)";

    ctx.fillRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    ctx.strokeStyle =
        "rgba(255,170,80,0.55)";

    ctx.setLineDash([
        8,
        7
    ]);

    ctx.strokeRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    ctx.setLineDash([]);

    ctx.fillStyle =
        "rgba(255,180,90,0.65)";

    ctx.font =
        "900 8px Segoe UI";

    ctx.textAlign =
        "center";

    ctx.fillText(
        "UNSTABLE FLOOR",
        h.x + h.w / 2,
        h.y + h.h / 2
    );

    ctx.restore();
}

function drawFireZone(
    ctx,
    h
) {

    ctx.save();

    ctx.fillStyle =
        "rgba(255,70,25,0.16)";

    ctx.fillRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    ctx.strokeStyle =
        "rgba(255,90,40,0.8)";

    ctx.strokeRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    const time =
        performance.now() /
        180;

    for (
        let i = 0;
        i < 5;
        i++
    ) {

        const x =
            h.x +
            h.w *
                (0.15 +
                i * 0.17);

        const y =
            h.y +
            h.h *
                0.75;

        const flame =
            10 +
            Math.sin(
                time +
                i
            ) *
            5;

        ctx.fillStyle =
            "#ff9b35";

        ctx.beginPath();

        ctx.moveTo(
            x,
            y
        );

        ctx.quadraticCurveTo(
            x - 8,
            y - flame,
            x,
            y - flame - 4
        );

        ctx.quadraticCurveTo(
            x + 9,
            y - flame,
            x,
            y
        );

        ctx.fill();
    }

    ctx.restore();
}

function drawSmokeZone(
    ctx,
    h
) {

    ctx.save();

    const drift =
        h.drift ||
        0;

    const gradient =
        ctx.createRadialGradient(
            h.x +
                h.w / 2 +
                Math.sin(drift) *
                12,

            h.y +
                h.h / 2,

            10,

            h.x +
                h.w / 2,

            h.y +
                h.h / 2,

            Math.max(
                h.w,
                h.h
            ) / 1.5
        );

    gradient.addColorStop(
        0,
        `rgba(185,185,180,${
            0.25 *
            h.density
        })`
    );

    gradient.addColorStop(
        1,
        "rgba(130,130,125,0)"
    );

    ctx.fillStyle =
        gradient;

    ctx.fillRect(
        h.x - 20,
        h.y - 20,
        h.w + 40,
        h.h + 40
    );

    ctx.strokeStyle =
        "rgba(180,180,170,0.2)";

    ctx.setLineDash([
        5,
        8
    ]);

    ctx.strokeRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    ctx.setLineDash([]);

    ctx.restore();
}

function drawSparkZone(
    ctx,
    h
) {

    ctx.save();

    ctx.fillStyle =
        "rgba(80,170,210,0.08)";

    ctx.fillRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    ctx.strokeStyle =
        "rgba(70,200,255,0.45)";

    ctx.strokeRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    if (
        h.active
    ) {

        for (
            let i = 0;
            i < 5;
            i++
        ) {

            const x =
                h.x +
                Math.random() *
                h.w;

            const y =
                h.y +
                Math.random() *
                h.h;

            ctx.strokeStyle =
                "#8feaff";

            ctx.lineWidth = 2;

            ctx.beginPath();

            ctx.moveTo(
                x,
                y
            );

            ctx.lineTo(
                x + 7,
                y - 10
            );

            ctx.lineTo(
                x + 3,
                y - 16
            );

            ctx.stroke();
        }
    }

    ctx.restore();
}

function drawElectricalPanel(
    ctx,
    h
) {

    ctx.save();

    ctx.fillStyle =
        "#30383b";

    ctx.fillRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    ctx.strokeStyle =
        "#ff8055";

    ctx.strokeRect(
        h.x,
        h.y,
        h.w,
        h.h
    );

    ctx.fillStyle =
        "#e75b42";

    ctx.beginPath();

    ctx.arc(
        h.x +
            h.w / 2,
        h.y + 13,
        4,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle =
        "#ffbc65";

    ctx.font =
        "900 7px Segoe UI";

    ctx.textAlign =
        "center";

    ctx.fillText(
        "POWER",
        h.x +
            h.w / 2,
        h.y + 31
    );

    ctx.fillText(
        "FAULT",
        h.x +
            h.w / 2,
        h.y + 42
    );

    ctx.restore();
}

/* =========================================================
   UTILITIES
========================================================= */

function distance(
    x1,
    y1,
    x2,
    y2
) {

    return Math.hypot(
        x2 - x1,
        y2 - y1
    );
}

/* =========================================================
   UPDATE LOOP
========================================================= */

function update(dt) {

    if (
        gameState === "transition"
    ) {

        updateTransition(dt);
        return;
    }

    if (
        gameState !== "playing"
    ) {

        return;
    }

    updateTimer();

    if (
        gameState !== "playing"
    ) {
        return;
    }

    updatePlayer(dt);

    updateMechanism();

    updateSurvivorDetection();

    hazardManager.update(dt);

    aftershockManager.update(dt);

    structuralManager.updateRecovery();

    updateCamera();

    updateCommsTimer(dt);

    updateWarning(dt);

    updateHUD();

    checkEvacuation();

    if (
        screenFlash > 0
    ) {
        screenFlash *=
            Math.pow(
                0.90,
                dt * 60
            );
    }

    shakeAmount *=
        Math.pow(
            0.93,
            dt * 60
        );
}

/* =========================================================
   MAIN LOOP
========================================================= */

function gameLoop(now) {

    const rawDt =
        (now -
            lastFrame) /
        1000;

    const dt =
        Math.min(
            rawDt,
            0.033
        );

    lastFrame =
        now;

    update(dt);

    if (
        gameState === "playing" ||
        gameState === "paused"
    ) {

        drawGame();
    }

    requestAnimationFrame(
        gameLoop
    );
}

/* =========================================================
   INITIAL STATE
========================================================= */

showScreen("menu");

hideHud();

requestAnimationFrame(
    gameLoop
);
"use strict";

/* =========================================================
   QUAKE RESCUE — PHASE 24
   Complete visual/gameplay polish pass
========================================================= */

/* =========================================================
   DOM
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d", { alpha: false });

const menuScreen = document.getElementById("menuScreen");
const levelScreen = document.getElementById("levelScreen");
const howtoScreen = document.getElementById("howtoScreen");
const gameScreen = document.getElementById("gameScreen");
const pauseScreen = document.getElementById("pauseScreen");
const outcomeScreen = document.getElementById("outcomeScreen");

const timerEl = document.getElementById("timer");
const stabilityBar = document.getElementById("stabilityBar");
const stabilityText = document.getElementById("stabilityText");

const foundCountEl = document.getElementById("foundCount");
const rescuedCountEl = document.getElementById("rescuedCount");
const remainingCountEl = document.getElementById("remainingCount");
const scoreEl = document.getElementById("score");

const objectiveText = document.getElementById("objectiveText");
const commsText = document.getElementById("commsText");
const hazardState = document.getElementById("hazardState");
const missionStatus = document.getElementById("missionStatus");
const hudLevel = document.getElementById("hudLevel");

const interactionPrompt = document.getElementById("interactionPrompt");
const eventBanner = document.getElementById("eventBanner");
const scorePopupLayer = document.getElementById("scorePopupLayer");

const confirmModal = document.getElementById("confirmModal");
const confirmRestart = document.getElementById("confirmRestart");
const cancelRestart = document.getElementById("cancelRestart");

const outcomeBox = document.getElementById("outcomeBox");
const outcomeTitle = document.getElementById("outcomeTitle");
const outcomeReason = document.getElementById("outcomeReason");

const resultRescued = document.getElementById("resultRescued");
const resultScore = document.getElementById("resultScore");
const resultTime = document.getElementById("resultTime");
const resultHazards = document.getElementById("resultHazards");
const resultEfficiency = document.getElementById("resultEfficiency");
const resultGrade = document.getElementById("resultGrade");
const retryBtn = document.getElementById("retryBtn");

const toast = document.getElementById("toast");

const screens = [
  menuScreen,
  levelScreen,
  howtoScreen,
  gameScreen,
  pauseScreen,
  outcomeScreen
];

/* =========================================================
   CONSTANTS
========================================================= */

const GAME_W = 1440;
const GAME_H = 900;
const WORLD_W = 2200;
const WORLD_H = 1450;
const MISSION_TIME = 72;

const LEVEL_DATA = {
  1: {
    name: "THE FIRST RESPONSE",
    survivors: 3,
    objective: "RESCUE 3 SURVIVORS AND REACH THE EMERGENCY EXIT",
    environment: "LOW HAZARD"
  },
  2: {
    name: "CRITICAL ZONE",
    survivors: 5,
    objective: "RESCUE ALL 5 SURVIVORS AND REACH THE EVACUATION ZONE",
    environment: "CRITICAL"
  }
};

/* =========================================================
   GAME STATE
========================================================= */

let gameState = "MENU";
let currentLevel = 1;

let lastTime = performance.now();
let deltaTime = 0;

let missionTime = MISSION_TIME;
let missionElapsed = 0;

let score = 0;
let level1Score = 0;

let stability = 100;
let hazardsAvoided = 0;

let detectedCount = 0;
let rescuedCount = 0;

let missionStarted = false;
let missionEnded = false;

let shakeTime = 0;
let shakeStrength = 0;

let dustAmount = 0;
let globalVisibility = 1;

let bannerTimer = 0;
let bannerText = "";
let bannerDanger = false;

let toastTimer = 0;

let currentNearbySurvivor = null;

let rescueState = {
  survivor: null,
  progress: 0,
  duration: 2000
};

let keys = new Set();

let camera = {
  x: 0,
  y: 0
};

/* =========================================================
   PLAYER
========================================================= */

const player = {
  x: 360,
  y: 650,
  width: 30,
  height: 30,
  speed: 260,
  vx: 0,
  vy: 0,
  facing: "down",
  walkTime: 0,
  moving: false
};

/* =========================================================
   PARTICLES
========================================================= */

const particles = [];
const MAX_PARTICLES = 240;

function addParticle(p) {
  if (particles.length >= MAX_PARTICLES) {
    particles.shift();
  }

  particles.push({
    x: p.x,
    y: p.y,
    vx: p.vx || 0,
    vy: p.vy || 0,
    life: p.life || 1,
    maxLife: p.life || 1,
    size: p.size || 2,
    alpha: p.alpha ?? 1,
    gravity: p.gravity || 0,
    drag: p.drag || 0,
    type: p.type || "dust",
    rotation: p.rotation || 0,
    rotationSpeed: p.rotationSpeed || 0
  });
}

function spawnDust(x, y, count = 1, spread = 30) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * spread;

    addParticle({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.6 + Math.random() * 0.9,
      size: 1.5 + Math.random() * 4,
      alpha: 0.12 + Math.random() * 0.22,
      type: "dust",
      drag: 0.94
    });
  }
}

function spawnImpact(x, y, strength = 1) {
  const count = Math.min(24, Math.round(10 * strength));

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 100 * strength;

    addParticle({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.55,
      size: 1 + Math.random() * 3,
      alpha: 0.4 + Math.random() * 0.4,
      gravity: 30,
      type: "debris"
    });
  }

  spawnDust(x, y, 15, 45 * strength);
}

/* =========================================================
   WORLD
========================================================= */

const walls = [];
const debris = [];
const furniture = [];
const cracks = [];
const warningZones = [];
const fireZones = [];
const smokeZones = [];
const unstableFloors = [];
const electricPanels = [];
const exitZone = {
  x: 1980,
  y: 1180,
  width: 130,
  height: 110
};

function rect(x, y, w, h) {
  return { x, y, width: w, height: h };
}

function buildLevel(level) {
  walls.length = 0;
  debris.length = 0;
  furniture.length = 0;
  cracks.length = 0;
  warningZones.length = 0;
  fireZones.length = 0;
  smokeZones.length = 0;
  unstableFloors.length = 0;
  electricPanels.length = 0;

  /* Outer shell */
  walls.push(
    rect(160, 180, 1880, 38),
    rect(160, 1270, 1880, 38),
    rect(160, 180, 38, 1128),
    rect(2002, 180, 38, 1128)
  );

  /* Main internal structure */
  walls.push(
    rect(620, 218, 32, 310),
    rect(620, 650, 32, 350),
    rect(1050, 218, 32, 270),
    rect(1050, 610, 32, 310),
    rect(1450, 218, 32, 280),
    rect(1450, 580, 32, 340),
    rect(1720, 920, 282, 32),
    rect(1180, 920, 32, 350),
    rect(720, 920, 32, 350)
  );

  /* Level 1 has fewer blockages */
  if (level === 1) {
    walls.push(
      rect(198, 520, 210, 30),
      rect(420, 520, 150, 30),
      rect(800, 520, 180, 30),
      rect(1120, 520, 210, 30)
    );

    debris.push(
      { x: 470, y: 330, width: 80, height: 55, type: "rubble", damage: 4 },
      { x: 830, y: 710, width: 90, height: 45, type: "furniture", damage: 5 },
      { x: 1320, y: 330, width: 65, height: 65, type: "concrete", damage: 8 }
    );

    furniture.push(
      rect(270, 350, 90, 42),
      rect(880, 350, 100, 45),
      rect(1140, 710, 110, 45),
      rect(1540, 350, 100, 50)
    );

    cracks.push(
      { x: 520, y: 700, w: 120, h: 60 },
      { x: 1260, y: 820, w: 160, h: 65 },
      { x: 1650, y: 600, w: 110, h: 60 }
    );

    warningZones.push(
      { x: 450, y: 280, w: 170, h: 120, label: "STRUCTURAL MOVEMENT" },
      { x: 1250, y: 300, w: 180, h: 120, label: "FALLING DEBRIS" }
    );
  } else {
    /* Level 2 advanced hazards */
    walls.push(
      rect(198, 470, 250, 34),
      rect(520, 470, 170, 34),
      rect(780, 470, 220, 34),
      rect(1120, 470, 160, 34),
      rect(1340, 470, 260, 34),
      rect(1700, 470, 302, 34),

      rect(420, 920, 230, 34),
      rect(780, 920, 190, 34),
      rect(1060, 920, 210, 34),
      rect(1360, 920, 260, 34)
    );

    debris.push(
      { x: 310, y: 300, width: 95, height: 60, type: "concrete", damage: 8 },
      { x: 570, y: 690, width: 130, height: 70, type: "ceiling", damage: 12 },
      { x: 880, y: 310, width: 90, height: 60, type: "rubble", damage: 6 },
      { x: 1180, y: 670, width: 120, height: 75, type: "concrete", damage: 12 },
      { x: 1510, y: 300, width: 105, height: 70, type: "ceiling", damage: 12 },
      { x: 1680, y: 690, width: 125, height: 65, type: "rubble", damage: 7 },
      { x: 900, y: 1080, width: 110, height: 60, type: "furniture", damage: 5 }
    );

    furniture.push(
      rect(280, 670, 100, 42),
      rect(820, 350, 120, 45),
      rect(1120, 340, 100, 42),
      rect(1500, 690, 110, 45),
      rect(1750, 330, 110, 48)
    );

    cracks.push(
      { x: 350, y: 400, w: 160, h: 80 },
      { x: 700, y: 620, w: 180, h: 80 },
      { x: 1080, y: 790, w: 190, h: 80 },
      { x: 1500, y: 550, w: 190, h: 80 },
      { x: 1730, y: 1040, w: 180, h: 75 }
    );

    smokeZones.push(
      { x: 780, y: 250, w: 250, h: 220, strength: 0.35 },
      { x: 1260, y: 520, w: 260, h: 230, strength: 0.42 },
      { x: 1530, y: 970, w: 300, h: 220, strength: 0.28 }
    );

    fireZones.push(
      { x: 1100, y: 280, w: 85, h: 80 },
      { x: 1630, y: 560, w: 80, h: 100 }
    );

    unstableFloors.push(
      { x: 500, y: 1000, w: 220, h: 180, strength: 0.35 },
      { x: 1300, y: 980, w: 260, h: 210, strength: 0.5 },
      { x: 1730, y: 510, w: 220, h: 250, strength: 0.42 }
    );

    electricPanels.push(
      { x: 670, y: 270, w: 38, h: 55, active: true },
      { x: 1450, y: 1040, w: 38, h: 55, active: true },
      { x: 1850, y: 800, w: 38, h: 55, active: true }
    );

    warningZones.push(
      { x: 280, y: 270, w: 150, h: 130, label: "CEILING INSTABILITY" },
      { x: 560, y: 620, w: 170, h: 150, label: "STRUCTURAL SHIFT" },
      { x: 1080, y: 250, w: 170, h: 130, label: "ELECTRICAL HAZARD" },
      { x: 1530, y: 520, w: 170, h: 150, label: "FIRE HAZARD" }
    );
  }

  /* Exit */
  walls.push(rect(2040, 1070, 1, 1));

  /* Safe path corridors remain open. */
}

/* =========================================================
   SURVIVORS
========================================================= */

let survivors = [];

function buildSurvivors(level) {
  if (level === 1) {
    survivors = [
      {
        id: "S-01",
        name: "ARJUN",
        x: 330,
        y: 330,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "normal",
        rescueDuration: 2000,
        hint: "SEARCH AREA A"
      },
      {
        id: "S-02",
        name: "MEERA",
        x: 910,
        y: 780,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "debris",
        rescueDuration: 2300,
        hint: "ACCESS BLOCKED"
      },
      {
        id: "S-03",
        name: "RAVI",
        x: 1530,
        y: 700,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "normal",
        rescueDuration: 2000,
        hint: "SURVIVOR SIGNAL"
      }
    ];
  } else {
    survivors = [
      {
        id: "S-01",
        name: "ARJUN",
        x: 340,
        y: 340,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "normal",
        rescueDuration: 2000,
        hint: "SIGNAL DETECTED"
      },
      {
        id: "S-02",
        name: "MEERA",
        x: 630,
        y: 810,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "debris",
        rescueDuration: 2300,
        hint: "ACCESS BLOCKED"
      },
      {
        id: "S-03",
        name: "RAVI",
        x: 920,
        y: 350,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "smoke",
        rescueDuration: 2500,
        hint: "VISIBILITY LOW"
      },
      {
        id: "S-04",
        name: "NISHA",
        x: 1430,
        y: 740,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "mechanism",
        rescueDuration: 2400,
        hint: "EMERGENCY MECHANISM REQUIRED"
      },
      {
        id: "S-05",
        name: "KABIR",
        x: 1830,
        y: 1060,
        radius: 17,
        detected: false,
        rescued: false,
        hidden: true,
        condition: "unstable",
        rescueDuration: 3500,
        hint: "STRUCTURE UNSTABLE"
      }
    ];
  }
}

/* =========================================================
   HAZARD MANAGER
========================================================= */

const HazardManager = {
  hazards: [],
  debrisCooldowns: new Map(),
  totalHazardsTriggered: 0,

  init(level) {
    this.hazards = [];

    for (const zone of fireZones) {
      this.hazards.push({
        type: "fire",
        x: zone.x,
        y: zone.y,
        width: zone.w,
        height: zone.h,
        damageTimer: 0
      });
    }

    for (const zone of smokeZones) {
      this.hazards.push({
        type: "smoke",
        x: zone.x,
        y: zone.y,
        width: zone.w,
        height: zone.h,
        strength: zone.strength
      });
    }

    for (const zone of unstableFloors) {
      this.hazards.push({
        type: "unstable",
        x: zone.x,
        y: zone.y,
        width: zone.w,
        height: zone.h,
        strength: zone.strength
      });
    }

    for (const panel of electricPanels) {
      this.hazards.push({
        type: "electric",
        x: panel.x,
        y: panel.y,
        width: panel.w,
        height: panel.h,
        damageTimer: 0,
        sparkTimer: Math.random()
      });
    }
  },

  update(dt) {
    globalVisibility = 1;

    for (const hazard of this.hazards) {
      if (hazard.type === "smoke") {
        if (circleRectCollision(player.x, player.y, 18, hazard)) {
          globalVisibility = Math.min(
            globalVisibility,
            1 - hazard.strength * 0.7
          );
        }
      }

      if (hazard.type === "unstable") {
        if (circleRectCollision(player.x, player.y, 16, hazard)) {
          player.speed = 165;
        }
      }

      if (hazard.type === "fire") {
        hazard.damageTimer -= dt;

        if (
          hazard.damageTimer <= 0 &&
          circleRectCollision(player.x, player.y, 18, hazard)
        ) {
          reduceStability(3);
          hazard.damageTimer = 0.9;
          hazardsAvoided = Math.max(0, hazardsAvoided - 1);
          spawnImpact(player.x, player.y, 0.35);
        }
      }

      if (hazard.type === "electric") {
        hazard.sparkTimer += dt;

        if (hazard.sparkTimer > 0.55 + Math.random() * 0.8) {
          hazard.sparkTimer = 0;
          spawnElectricSpark(hazard);
        }

        if (
          circleRectCollision(player.x, player.y, 20, hazard) &&
          hazard.damageTimer <= 0
        ) {
          reduceStability(2);
          hazard.damageTimer = 1.1;
        }

        hazard.damageTimer = Math.max(0, hazard.damageTimer - dt);
      }
    }

    /* Dynamic falling debris */
    for (const d of debris) {
      if (!d.active) {
        d.active = true;
      }

      if (d.cooldown && d.cooldown > 0) {
        d.cooldown -= dt;
      }

      if (
        circleRectCollision(player.x, player.y, 17, d) &&
        (!d.cooldown || d.cooldown <= 0)
      ) {
        reduceStability(d.damage || 4);
        d.cooldown = 1.4;
        hazardsAvoided = Math.max(0, hazardsAvoided - 1);
        spawnImpact(d.x + d.width / 2, d.y + d.height / 2, 0.8);
        triggerShake(0.25, Math.min(8, d.damage || 4));
        playDebrisImpact();
      }
    }

    if (globalVisibility < 0.9) {
      showBannerOnce("VISIBILITY REDUCED", false, 0.8);
    }
  },

  draw(ctx) {
    for (const hazard of this.hazards) {
      if (!isVisibleToPlayer(hazard.x, hazard.y, hazard.width, hazard.height)) {
        continue;
      }

      if (hazard.type === "fire") {
        drawFireHazard(hazard);
      } else if (hazard.type === "smoke") {
        drawSmokeHazard(hazard);
      } else if (hazard.type === "unstable") {
        drawUnstableFloor(hazard);
      } else if (hazard.type === "electric") {
        drawElectricalPanel(hazard);
      }
    }
  }
};

/* =========================================================
   AUDIO SYSTEM — WEB AUDIO ONLY
========================================================= */

const AudioSystem = {
  ctx: null,
  master: null,
  enabled: true,
  lastFootstep: 0,

  init() {
    if (this.ctx) return;

    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) {
        this.enabled = false;
        return;
      }

      this.ctx = new AudioContextClass();

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.06;
      this.master.connect(this.ctx.destination);
    } catch (error) {
      this.enabled = false;
    }
  },

  resume() {
    if (!this.ctx) {
      this.init();
    }

    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  },

  tone(freq, duration, type = "sine", volume = 0.15, startDelay = 0) {
    if (!this.enabled || !this.ctx || !this.master) return;

    try {
      const now = this.ctx.currentTime + startDelay;

      const oscillator = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + duration
      );

      oscillator.connect(gain);
      gain.connect(this.master);

      oscillator.start(now);
      oscillator.stop(now + duration + 0.03);
    } catch (_) {
      /* Audio should never break gameplay. */
    }
  },

  button() {
    this.resume();
    this.tone(650, 0.055, "square", 0.07);
    this.tone(900, 0.045, "sine", 0.045, 0.035);
  },

  warning() {
    this.resume();
    this.tone(720, 0.09, "square", 0.08);
    this.tone(540, 0.09, "square", 0.06, 0.12);
  },

  rescue() {
    this.resume();
    this.tone(520, 0.12, "sine", 0.08);
    this.tone(780, 0.16, "sine", 0.09, 0.13);
    this.tone(1040, 0.22, "sine", 0.07, 0.28);
  },

  footstep() {
    if (!this.enabled) return;

    const now = performance.now();

    if (now - this.lastFootstep < 190) return;

    this.lastFootstep = now;

    this.resume();
    this.tone(95, 0.045, "triangle", 0.035);
  },

  debrisImpact() {
    this.resume();
    this.tone(72, 0.16, "sawtooth", 0.08);
    this.tone(46, 0.25, "triangle", 0.05, 0.05);
  },

  earthquake() {
    this.resume();
    this.tone(42, 0.6, "sawtooth", 0.045);
    this.tone(57, 0.45, "triangle", 0.035, 0.1);
  }
};

/* =========================================================
   INPUT
========================================================= */

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (
    ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)
  ) {
    event.preventDefault();
  }

  if (key === "escape") {
    handleEscape();
    return;
  }

  if (key === "e") {
    keys.add("e");
    return;
  }

  keys.add(key);
});

window.addEventListener("keyup", event => {
  keys.delete(event.key.toLowerCase());
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && gameState === "PLAYING") {
    pauseGame();
  }
});

/* =========================================================
   UI EVENT HANDLERS
========================================================= */

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");

  if (!button) return;

  AudioSystem.button();

  const action = button.dataset.action;

  switch (action) {
    case "start":
      startLevel(1);
      break;

    case "levels":
      showScreen(levelScreen);
      break;

    case "howto":
      showScreen(howtoScreen);
      break;

    case "menu":
      returnToMenu();
      break;

    case "resume":
      resumeGame();
      break;

    case "restart":
      openRestartConfirmation();
      break;

    case "retry":
      startLevel(currentLevel);
      break;
  }
});

document.querySelectorAll(".level-card").forEach(card => {
  card.addEventListener("click", () => {
    AudioSystem.button();
    startLevel(Number(card.dataset.level));
  });
});

confirmRestart.addEventListener("click", () => {
  AudioSystem.button();
  closeRestartConfirmation();
  startLevel(currentLevel);
});

cancelRestart.addEventListener("click", () => {
  AudioSystem.button();
  closeRestartConfirmation();
});

/* =========================================================
   SCREEN MANAGEMENT
========================================================= */

function showScreen(screen) {
  screens.forEach(item => item.classList.remove("active"));
  screen.classList.add("active");
}

function returnToMenu() {
  closeRestartConfirmation();

  missionStarted = false;
  missionEnded = false;
  gameState = "MENU";

  showScreen(menuScreen);
}

function handleEscape() {
  if (confirmModal.classList.contains("active")) {
    closeRestartConfirmation();
    return;
  }

  if (gameState === "PLAYING") {
    pauseGame();
  } else if (gameState === "PAUSED") {
    resumeGame();
  } else if (
    gameState === "LEVEL_SELECT" ||
    gameState === "HOWTO"
  ) {
    returnToMenu();
  }
}

/* =========================================================
   MISSION START
========================================================= */

function startLevel(level) {
  AudioSystem.resume();

  currentLevel = level;
  gameState = "PLAYING";
  missionStarted = true;
  missionEnded = false;

  missionTime = MISSION_TIME;
  missionElapsed = 0;

  score = level === 1 ? 0 : level1Score;
  stability = 100;
  hazardsAvoided = 0;

  detectedCount = 0;
  rescuedCount = 0;

  shakeTime = 0;
  shakeStrength = 0;

  particles.length = 0;

  player.x = 360;
  player.y = 650;
  player.vx = 0;
  player.vy = 0;
  player.facing = "down";

  buildLevel(currentLevel);
  buildSurvivors(currentLevel);
  HazardManager.init(currentLevel);

  resetAftershockSystem();

  hudLevel.textContent =
    `LEVEL ${currentLevel} — ${LEVEL_DATA[currentLevel].name}`;

  objectiveText.textContent = LEVEL_DATA[currentLevel].objective;

  commsText.textContent =
    currentLevel === 1
      ? "FIELD TEAM ENTERING STRUCTURE..."
      : "CRITICAL ZONE CONFIRMED. ALL UNITS PROCEED WITH EXTREME CAUTION.";

  missionStatus.innerHTML =
    '<span class="status-dot"></span> MISSION ACTIVE';

  interactionPrompt.classList.remove("visible");

  updateHUD();

  showScreen(gameScreen);

  triggerShake(0.15, 1.5);

  showBanner(
    currentLevel === 1
      ? "BEGIN LEVEL 1"
      : "BEGIN LEVEL 2",
    false,
    1.5
  );
}

/* =========================================================
   PAUSE
========================================================= */

function pauseGame() {
  if (gameState !== "PLAYING") return;

  gameState = "PAUSED";
  showScreen(pauseScreen);

  keys.clear();
  interactionPrompt.classList.remove("visible");

  commsText.textContent = "SIMULATION PAUSED — FIELD SYSTEMS FROZEN";
}

function resumeGame() {
  if (gameState !== "PAUSED") return;

  gameState = "PLAYING";
  showScreen(gameScreen);

  lastTime = performance.now();

  commsText.textContent =
    currentLevel === 1
      ? "FIELD TEAM ACTIVE — CONTINUE SEARCH"
      : "CRITICAL ZONE ACTIVE — PROCEED WITH CAUTION";
}

/* =========================================================
   RESTART MODAL
========================================================= */

function openRestartConfirmation() {
  if (gameState !== "PLAYING" && gameState !== "PAUSED") return;

  confirmModal.classList.add("active");
}

function closeRestartConfirmation() {
  confirmModal.classList.remove("active");
}

/* =========================================================
   TIMER
========================================================= */

function updateMissionTimer(dt) {
  missionElapsed += dt;
  missionTime = Math.max(0, MISSION_TIME - missionElapsed);

  if (missionTime <= 0) {
    missionTime = 0;
    loseMission("TIME EXPIRED");
  }
}

/* =========================================================
   MOVEMENT
========================================================= */

function updatePlayer(dt) {
  let dx = 0;
  let dy = 0;

  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;

  const length = Math.hypot(dx, dy);

  if (length > 0) {
    dx /= length;
    dy /= length;

    player.moving = true;
    player.vx = dx;
    player.vy = dy;

    if (Math.abs(dx) > Math.abs(dy)) {
      player.facing = dx > 0 ? "right" : "left";
    } else {
      player.facing = dy > 0 ? "down" : "up";
    }

    player.walkTime += dt * 8;

    if (Math.random() < dt * 4) {
      AudioSystem.footstep();
    }
  } else {
    player.moving = false;
    player.vx *= 0.8;
    player.vy *= 0.8;
  }

  let speed = player.speed;

  for (const hazard of HazardManager.hazards) {
    if (
      hazard.type === "unstable" &&
      circleRectCollision(player.x, player.y, 15, hazard)
    ) {
      speed = 165;
      break;
    }
  }

  const moveX = dx * speed * dt;
  const moveY = dy * speed * dt;

  movePlayerWithCollision(moveX, moveY);

  player.x = clamp(player.x, 215, WORLD_W - 215);
  player.y = clamp(player.y, 235, WORLD_H - 210);
}

function movePlayerWithCollision(dx, dy) {
  const radius = 15;

  let nextX = player.x + dx;

  if (!collidesAt(nextX, player.y, radius)) {
    player.x = nextX;
  } else {
    player.vx = 0;
  }

  let nextY = player.y + dy;

  if (!collidesAt(player.x, nextY, radius)) {
    player.y = nextY;
  } else {
    player.vy = 0;
  }
}

function collidesAt(x, y, radius) {
  for (const wall of walls) {
    if (circleRectCollision(x, y, radius, wall)) {
      return true;
    }
  }

  for (const item of furniture) {
    if (circleRectCollision(x, y, radius, item)) {
      return true;
    }
  }

  for (const item of debris) {
    if (circleRectCollision(x, y, radius, item)) {
      return true;
    }
  }

  return false;
}

/* =========================================================
   SURVIVOR DETECTION
========================================================= */

function updateSurvivors() {
  currentNearbySurvivor = null;

  for (const survivor of survivors) {
    if (survivor.rescued) continue;

    const distance = Math.hypot(
      survivor.x - player.x,
      survivor.y - player.y
    );

    let detectionRadius = 265 * globalVisibility;

    if (survivor.condition === "smoke") {
      detectionRadius *= 0.55;
    }

    if (!survivor.detected && distance < detectionRadius) {
      survivor.detected = true;
      detectedCount++;

      score += 50;
      addScorePopup(
        survivor.x,
        survivor.y,
        "+50 DETECTED"
      );

      showBanner(`SURVIVOR DETECTED — ${survivor.id}`, false, 1.1);

      commsText.textContent =
        `${survivor.id} ${survivor.name}: SIGNAL CONFIRMED.`;

      playWarning();
    }

    if (survivor.detected && distance < 58) {
      if (canRescueSurvivor(survivor)) {
        currentNearbySurvivor = survivor;
      }
    }
  }

  if (currentNearbySurvivor) {
    interactionPrompt.classList.add("visible");
  } else {
    interactionPrompt.classList.remove("visible");

    if (rescueState.survivor) {
      cancelRescue();
    }
  }
}

function canRescueSurvivor(survivor) {
  if (survivor.condition === "mechanism") {
    const mechanismDistance = Math.hypot(
      player.x - 1340,
      player.y - 740
    );

    if (mechanismDistance > 90) {
      commsText.textContent =
        "NISHA: EMERGENCY RELEASE MECHANISM REQUIRED.";
      return false;
    }
  }

  if (survivor.condition === "debris") {
    if (
      Math.hypot(
        player.x - survivor.x,
        player.y - survivor.y
      ) > 38
    ) {
      return false;
    }
  }

  return true;
}

/* =========================================================
   RESCUE
========================================================= */

function updateRescue(dt) {
  if (!currentNearbySurvivor || !keys.has("e")) {
    if (rescueState.survivor) {
      cancelRescue();
    }
    return;
  }

  const survivor = currentNearbySurvivor;

  if (!rescueState.survivor) {
    rescueState.survivor = survivor;
    rescueState.progress = 0;
    rescueState.duration = survivor.rescueDuration;

    interactionPrompt.innerHTML =
      '<span class="key">E</span><span>RESCUING...</span>';
  }

  if (rescueState.survivor !== survivor) {
    cancelRescue();
    return;
  }

  const distance = Math.hypot(
    survivor.x - player.x,
    survivor.y - player.y
  );

  if (distance > 65) {
    cancelRescue();
    return;
  }

  rescueState.progress += dt * 1000;

  drawRescueProgress();

  if (rescueState.progress >= rescueState.duration) {
    completeRescue(survivor);
  }
}

function drawRescueProgress() {
  const progress =
    clamp(
      rescueState.progress / rescueState.duration,
      0,
      1
    ) * 100;

  interactionPrompt.innerHTML = `
    <span class="key">E</span>
    <span>RESCUING ${Math.round(progress)}%</span>
  `;
}

function cancelRescue() {
  rescueState.survivor = null;
  rescueState.progress = 0;
  interactionPrompt.innerHTML =
    '<span class="key">E</span><span>HOLD TO RESCUE</span>';
}

function completeRescue(survivor) {
  survivor.rescued = true;

  rescuedCount++;

  const speedBonus = Math.max(
    0,
    Math.round(250 * (1 - missionElapsed / MISSION_TIME))
  );

  const baseReward = 500;
  const comboBonus = rescuedCount > 1 ? rescuedCount * 50 : 0;

  const reward =
    baseReward +
    speedBonus +
    comboBonus;

  score += reward;

  addScorePopup(
    survivor.x,
    survivor.y,
    `+${reward}`
  );

  spawnImpact(survivor.x, survivor.y, 0.35);

  AudioSystem.rescue();

  showBanner(
    `SURVIVOR RESCUED — ${survivor.id}`,
    false,
    1.4
  );

  commsText.textContent =
    `${survivor.id} ${survivor.name}: RESCUE COMPLETE.`;

  rescueState.survivor = null;
  rescueState.progress = 0;

  interactionPrompt.innerHTML =
    '<span class="key">E</span><span>HOLD TO RESCUE</span>';

  interactionPrompt.classList.remove("visible");

  updateHUD();

  if (rescuedCount >= survivors.length) {
    objectiveText.textContent =
      "ALL SURVIVORS RESCUED — REACH THE EVACUATION ZONE";
  }
}

/* =========================================================
   EVACUATION
========================================================= */

function checkEvacuation() {
  if (rescuedCount < survivors.length) return;

  if (
    circleRectCollision(
      player.x,
      player.y,
      18,
      exitZone
    )
  ) {
    score += 1000;
    addScorePopup(
      player.x,
      player.y,
      "+1000 SAFE EVACUATION"
    );

    winMission();
  }
}

/* =========================================================
   STABILITY
========================================================= */

function reduceStability(amount) {
  if (missionEnded) return;

  stability = clamp(
    stability - amount,
    0,
    100
  );

  triggerShake(
    0.12 + amount * 0.01,
    Math.min(10, amount)
  );

  if (stability <= 0) {
    stability = 0;
    loseMission("PLAYER STABILITY DEPLETED");
  }

  updateHUD();
}

/* =========================================================
   AFTERSHOCK SYSTEM
========================================================= */

const aftershockSystem = {
  schedule: [],
  index: 0,
  state: "idle",
  timer: 0,
  duration: 0,
  intensity: 0
};

function resetAftershockSystem() {
  aftershockSystem.schedule =
    currentLevel === 1
      ? [14, 34, 53]
      : [11, 23, 37, 51, 62];

  aftershockSystem.index = 0;
  aftershockSystem.state = "idle";
  aftershockSystem.timer = 0;
  aftershockSystem.duration = 0;
  aftershockSystem.intensity = 0;
}

function updateAftershocks(dt) {
  if (
    aftershockSystem.state === "idle" &&
    aftershockSystem.index <
      aftershockSystem.schedule.length &&
    missionElapsed >=
      aftershockSystem.schedule[aftershockSystem.index]
  ) {
    beginAftershock();
  }

  if (aftershockSystem.state === "warning") {
    aftershockSystem.timer -= dt;

    if (aftershockSystem.timer <= 0) {
      aftershockSystem.state = "active";
      aftershockSystem.timer = aftershockSystem.duration;

      showBanner(
        "MAJOR AFTERSHOCK",
        true,
        1.2
      );

      AudioSystem.earthquake();
    }
  } else if (aftershockSystem.state === "active") {
    aftershockSystem.timer -= dt;

    triggerShake(
      0.04,
      aftershockSystem.intensity
    );

    dustAmount +=
      aftershockSystem.intensity * dt * 0.45;

    if (Math.random() < dt * aftershockSystem.intensity * 12) {
      spawnDust(
        player.x + (Math.random() - 0.5) * 200,
        player.y + (Math.random() - 0.5) * 200,
        2,
        40
      );
    }

    if (aftershockSystem.timer <= 0) {
      aftershockSystem.state = "recovery";
      aftershockSystem.timer = 1.4;
      showBanner("STRUCTURE STABILIZING", false, 1);
    }
  } else if (aftershockSystem.state === "recovery") {
    aftershockSystem.timer -= dt;

    if (aftershockSystem.timer <= 0) {
      aftershockSystem.state = "idle";
      aftershockSystem.index++;
    }
  }
}

function beginAftershock() {
  const index = aftershockSystem.index;

  aftershockSystem.state = "warning";
  aftershockSystem.timer = currentLevel === 1 ? 1.7 : 1.45;
  aftershockSystem.duration =
    currentLevel === 1
      ? 1.1
      : 1.2 + index * 0.12;

  aftershockSystem.intensity =
    currentLevel === 1
      ? 2.5 + index * 0.5
      : 3.5 + index * 0.75;

  showBanner(
    "MAJOR AFTERSHOCK INCOMING",
    true,
    1.5
  );

  playWarning();
}

/* =========================================================
   CAMERA / SHAKE
========================================================= */

function triggerShake(duration, strength) {
  shakeTime = Math.max(shakeTime, duration);
  shakeStrength = Math.max(shakeStrength, strength);
}

function updateCamera(dt) {
  const targetX =
    player.x - GAME_W / 2;

  const targetY =
    player.y - GAME_H / 2;

  camera.x = lerp(
    camera.x,
    clamp(targetX, 0, WORLD_W - GAME_W),
    1 - Math.pow(0.0001, dt)
  );

  camera.y = lerp(
    camera.y,
    clamp(targetY, 0, WORLD_H - GAME_H),
    1 - Math.pow(0.0001, dt)
  );

  shakeTime = Math.max(
    0,
    shakeTime - dt
  );

  if (shakeTime <= 0) {
    shakeStrength = 0;
  }
}

/* =========================================================
   PARTICLE UPDATE
========================================================= */

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.life -= dt;

    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }

    p.vx *= Math.pow(p.drag || 1, dt * 60);
    p.vy *= Math.pow(p.drag || 1, dt * 60);

    p.vy += p.gravity * dt;

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.rotation += p.rotationSpeed * dt;
  }
}

/* =========================================================
   MAIN UPDATE
========================================================= */

function update(dt) {
  if (gameState !== "PLAYING") {
    return;
  }

  dt = Math.min(dt, 0.033);

  updateMissionTimer(dt);

  if (missionEnded) {
    return;
  }

  updateAftershocks(dt);
  updatePlayer(dt);
  HazardManager.update(dt);
  updateSurvivors();
  updateRescue(dt);
  checkEvacuation();

  updateParticles(dt);
  updateCamera(dt);

  updateTransientUI(dt);
  updateHUD();
}

/* =========================================================
   RENDER
========================================================= */

function render() {
  resizeCanvas();

  ctx.clearRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  const scaleX = canvas.width / GAME_W;
  const scaleY = canvas.height / GAME_H;

  ctx.save();

  ctx.scale(scaleX, scaleY);

  const shakeX =
    shakeStrength > 0
      ? (Math.random() - 0.5) * shakeStrength * 2
      : 0;

  const shakeY =
    shakeStrength > 0
      ? (Math.random() - 0.5) * shakeStrength * 2
      : 0;

  ctx.translate(
    -camera.x + shakeX,
    -camera.y + shakeY
  );

  drawWorld();

  ctx.restore();
}

function drawWorld() {
  /* Background */
  ctx.fillStyle = "#090e13";
  ctx.fillRect(
    0,
    0,
    WORLD_W,
    WORLD_H
  );

  drawFloor();
  drawCracks();
  drawWalls();
  drawFurniture();
  drawDebris();
  HazardManager.draw(ctx);
  drawWarningZones();
  drawExit();
  drawSurvivors();
  drawPlayer();
  drawParticles();

  drawLighting();
}

/* =========================================================
   FLOOR
========================================================= */

function drawFloor() {
  ctx.fillStyle = "#121a21";
  ctx.fillRect(
    160,
    180,
    WORLD_W - 320,
    WORLD_H - 360
  );

  /* Tile grid */
  ctx.strokeStyle = "rgba(255,255,255,.025)";
  ctx.lineWidth = 1;

  const tile = 48;

  for (let x = 200; x < WORLD_W - 200; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, 220);
    ctx.lineTo(x, WORLD_H - 230);
    ctx.stroke();
  }

  for (let y = 220; y < WORLD_H - 230; y += tile) {
    ctx.beginPath();
    ctx.moveTo(200, y);
    ctx.lineTo(WORLD_W - 200, y);
    ctx.stroke();
  }

  /* Room illumination */
  const gradients = [
    [390, 340, 260, 0.07],
    [850, 340, 260, 0.055],
    [1250, 680, 280, 0.045],
    [1650, 760, 300, 0.04]
  ];

  for (const [x, y, radius, alpha] of gradients) {
    const g = ctx.createRadialGradient(
      x,
      y,
      0,
      x,
      y,
      radius
    );

    g.addColorStop(
      0,
      `rgba(255,150,70,${alpha})`
    );

    g.addColorStop(
      1,
      "rgba(255,150,70,0)"
    );

    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.arc(
      x,
      y,
      radius,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  /* Room labels */
  ctx.fillStyle = "rgba(160,175,188,.18)";
  ctx.font = "700 12px Segoe UI";

  const labels = [
    [250, 250, "ROOM A"],
    [700, 250, "ROOM B"],
    [1120, 250, "ROOM C"],
    [1530, 250, "STORAGE"],
    [350, 980, "DAMAGED HALL"],
    [1260, 980, "CRITICAL ZONE"]
  ];

  for (const [x, y, label] of labels) {
    ctx.fillText(label, x, y);
  }
}

/* =========================================================
   WALLS
========================================================= */

function drawWalls() {
  for (const wall of walls) {
    const gradient = ctx.createLinearGradient(
      wall.x,
      wall.y,
      wall.x + wall.width,
      wall.y + wall.height
    );

    gradient.addColorStop(0, "#252f37");
    gradient.addColorStop(1, "#11191f");

    ctx.fillStyle = gradient;
    ctx.fillRect(
      wall.x,
      wall.y,
      wall.width,
      wall.height
    );

    ctx.strokeStyle = "rgba(255,255,255,.08)";
    ctx.strokeRect(
      wall.x,
      wall.y,
      wall.width,
      wall.height
    );

    /* Edge highlight */
    ctx.strokeStyle = "rgba(255,165,90,.05)";
    ctx.beginPath();
    ctx.moveTo(wall.x, wall.y);
    ctx.lineTo(
      wall.x + wall.width,
      wall.y
    );
    ctx.stroke();
  }
}

/* =========================================================
   CRACKS
========================================================= */

function drawCracks() {
  for (const crack of cracks) {
    ctx.save();

    ctx.translate(
      crack.x,
      crack.y
    );

    ctx.strokeStyle = "rgba(5,7,9,.72)";
    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(0, 20);

    ctx.lineTo(20, 35);
    ctx.lineTo(42, 12);
    ctx.lineTo(62, 30);
    ctx.lineTo(90, 5);
    ctx.lineTo(120, 28);

    ctx.stroke();

    ctx.strokeStyle =
      "rgba(150,160,168,.08)";

    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(12, 30);
    ctx.lineTo(32, 46);
    ctx.lineTo(52, 23);
    ctx.stroke();

    ctx.restore();
  }
}

/* =========================================================
   FURNITURE
========================================================= */

function drawFurniture() {
  for (const item of furniture) {
    ctx.save();

    ctx.fillStyle = "#1b252c";
    ctx.shadowColor = "rgba(0,0,0,.45)";
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 8;

    roundRect(
      item.x,
      item.y,
      item.width,
      item.height,
      4
    );

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.strokeStyle =
      "rgba(255,255,255,.07)";

    ctx.stroke();

    ctx.fillStyle =
      "rgba(255,255,255,.04)";

    ctx.fillRect(
      item.x + 5,
      item.y + 5,
      item.width - 10,
      4
    );

    ctx.restore();
  }
}

/* =========================================================
   DEBRIS
========================================================= */

function drawDebris() {
  for (const d of debris) {
    ctx.save();

    ctx.translate(
      d.x + d.width / 2,
      d.y + d.height / 2
    );

    ctx.rotate(
      Math.sin(
        d.x * 0.01 +
        d.y * 0.02
      ) * 0.08
    );

    ctx.shadowColor =
      "rgba(0,0,0,.55)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 7;

    const gradient =
      ctx.createLinearGradient(
        -d.width / 2,
        -d.height / 2,
        d.width / 2,
        d.height / 2
      );

    gradient.addColorStop(
      0,
      "#4a4c4a"
    );

    gradient.addColorStop(
      1,
      "#242827"
    );

    ctx.fillStyle = gradient;

    roundRect(
      -d.width / 2,
      -d.height / 2,
      d.width,
      d.height,
      4
    );

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.strokeStyle =
      "rgba(255,255,255,.08)";

    ctx.stroke();

    /* debris chips */
    ctx.fillStyle =
      "rgba(8,10,10,.7)";

    for (let i = 0; i < 3; i++) {
      const px =
        -d.width / 2 +
        Math.random() * d.width;

      const py =
        -d.height / 2 +
        Math.random() * d.height;

      ctx.fillRect(
        px,
        py,
        3 + Math.random() * 5,
        2 + Math.random() * 4
      );
    }

    ctx.restore();
  }
}

/* =========================================================
   WARNING ZONES
========================================================= */

function drawWarningZones() {
  for (const zone of warningZones) {
    if (
      !isVisibleToPlayer(
        zone.x,
        zone.y,
        zone.w,
        zone.h
      )
    ) {
      continue;
    }

    const pulse =
      0.5 +
      Math.sin(
        performance.now() * 0.004 +
        zone.x
      ) * 0.25;

    ctx.save();

    ctx.strokeStyle =
      `rgba(255,154,61,${0.12 + pulse * 0.1})`;

    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 1.5;

    ctx.strokeRect(
      zone.x,
      zone.y,
      zone.w,
      zone.h
    );

    ctx.setLineDash([]);

    ctx.fillStyle =
      `rgba(255,120,30,${0.025 + pulse * 0.015})`;

    ctx.fillRect(
      zone.x,
      zone.y,
      zone.w,
      zone.h
    );

    ctx.fillStyle =
      "rgba(255,170,95,.48)";

    ctx.font = "800 8px Segoe UI";
    ctx.fillText(
      "⚠ " + zone.label,
      zone.x + 8,
      zone.y + 14
    );

    ctx.restore();
  }
}

/* =========================================================
   EXIT
========================================================= */

function drawExit() {
  const active = rescuedCount >= survivors.length;

  ctx.save();

  const pulse =
    0.6 +
    Math.sin(
      performance.now() * 0.004
    ) * 0.2;

  ctx.fillStyle = active
    ? `rgba(100,227,154,${0.08 + pulse * 0.05})`
    : "rgba(120,130,140,.035)";

  ctx.fillRect(
    exitZone.x,
    exitZone.y,
    exitZone.width,
    exitZone.height
  );

  ctx.strokeStyle = active
    ? `rgba(100,227,154,${0.35 + pulse * 0.2})`
    : "rgba(120,130,140,.15)";

  ctx.lineWidth = 2;
  ctx.strokeRect(
    exitZone.x,
    exitZone.y,
    exitZone.width,
    exitZone.height
  );

  ctx.fillStyle = active
    ? "#8be8af"
    : "#68727a";

  ctx.font = "900 9px Segoe UI";

  ctx.textAlign = "center";

  ctx.fillText(
    active
      ? "EVACUATION ZONE"
      : "LOCKED — RESCUE REQUIRED",
    exitZone.x + exitZone.width / 2,
    exitZone.y + exitZone.height / 2
  );

  ctx.textAlign = "left";

  ctx.restore();
}

/* =========================================================
   SURVIVORS
========================================================= */

function drawSurvivors() {
  for (const survivor of survivors) {
    if (survivor.rescued) {
      continue;
    }

    if (!survivor.detected) {
      continue;
    }

    const visible =
      isPointVisible(
        survivor.x,
        survivor.y
      );

    if (!visible) {
      continue;
    }

    const pulse =
      1 +
      Math.sin(
        performance.now() * 0.006
      ) * 0.12;

    ctx.save();

    /* Marker ring */
    ctx.strokeStyle =
      currentNearbySurvivor === survivor
        ? "rgba(100,227,154,.95)"
        : "rgba(255,154,61,.65)";

    ctx.lineWidth =
      currentNearbySurvivor === survivor
        ? 3
        : 2;

    ctx.beginPath();

    ctx.arc(
      survivor.x,
      survivor.y,
      (25 + Math.sin(
        performance.now() * 0.004
      ) * 3) * pulse,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    /* survivor body */
    ctx.fillStyle =
      currentNearbySurvivor === survivor
        ? "#74e7a1"
        : "#ffb467";

    ctx.shadowColor =
      currentNearbySurvivor === survivor
        ? "rgba(100,227,154,.7)"
        : "rgba(255,154,61,.5)";

    ctx.shadowBlur = 18;

    ctx.beginPath();

    ctx.arc(
      survivor.x,
      survivor.y - 6,
      7,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.beginPath();

    ctx.roundRect(
      survivor.x - 7,
      survivor.y + 1,
      14,
      16,
      4
    );

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#d8dde1";
    ctx.font = "900 8px Segoe UI";

    ctx.fillText(
      `${survivor.id} ${survivor.name}`,
      survivor.x + 15,
      survivor.y - 7
    );

    ctx.fillStyle =
      "rgba(150,165,178,.75)";

    ctx.font = "700 7px Segoe UI";

    ctx.fillText(
      survivor.condition === "normal"
        ? "READY FOR RESCUE"
        : survivor.hint,
      survivor.x + 15,
      survivor.y + 5
    );

    ctx.restore();
  }
}

/* =========================================================
   PLAYER
========================================================= */

function drawPlayer() {
  const bob =
    player.moving
      ? Math.sin(player.walkTime * 2) * 1.4
      : Math.sin(
          performance.now() * 0.002
        ) * 0.4;

  ctx.save();

  /* shadow */
  ctx.fillStyle =
    "rgba(0,0,0,.45)";

  ctx.beginPath();

  ctx.ellipse(
    player.x,
    player.y + 14,
    17,
    7,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.translate(
    player.x,
    player.y + bob
  );

  /* flashlight */
  drawFlashlightBeam();

  /* legs */
  ctx.fillStyle = "#1a2025";

  const legOffset =
    player.moving
      ? Math.sin(player.walkTime) * 2.5
      : 0;

  roundRect(
    -9,
    6 + legOffset,
    7,
    14,
    3
  );

  ctx.fill();

  roundRect(
    2,
    6 - legOffset,
    7,
    14,
    3
  );

  ctx.fill();

  /* boots */
  ctx.fillStyle = "#090c0e";

  ctx.fillRect(
    -11,
    17 + legOffset,
    9,
    5
  );

  ctx.fillRect(
    2,
    17 - legOffset,
    9,
    5
  );

  /* torso */
  const torsoGradient =
    ctx.createLinearGradient(
      -13,
      -8,
      13,
      13
    );

  torsoGradient.addColorStop(
    0,
    "#f29b3f"
  );

  torsoGradient.addColorStop(
    1,
    "#b86226"
  );

  ctx.fillStyle =
    torsoGradient;

  roundRect(
    -13,
    -10,
    26,
    21,
    5
  );

  ctx.fill();

  /* reflective strips */
  ctx.fillStyle =
    "rgba(255,245,205,.72)";

  ctx.fillRect(
    -13,
    -1,
    26,
    2
  );

  ctx.fillRect(
    -13,
    5,
    26,
    2
  );

  /* arms */
  ctx.fillStyle =
    "#d18d63";

  roundRect(
    -18,
    -7,
    6,
    17,
    3
  );

  ctx.fill();

  roundRect(
    12,
    -7,
    6,
    17,
    3
  );

  ctx.fill();

  /* head */
  ctx.fillStyle =
    "#b87550";

  ctx.beginPath();

  ctx.arc(
    0,
    -17,
    8,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* helmet */
  ctx.fillStyle =
    "#e3e7e8";

  ctx.beginPath();

  ctx.arc(
    0,
    -20,
    10,
    Math.PI,
    0
  );

  ctx.fill();

  ctx.fillStyle =
    "#222c33";

  ctx.fillRect(
    -10,
    -20,
    20,
    3
  );

  /* radio */
  ctx.fillStyle =
    "#202a31";

  roundRect(
    9,
    -5,
    5,
    8,
    2
  );

  ctx.fill();

  /* utility belt */
  ctx.fillStyle =
    "#1b252a";

  ctx.fillRect(
    -13,
    8,
    26,
    3
  );

  ctx.restore();
}

/* =========================================================
   FLASHLIGHT
========================================================= */

function drawFlashlightBeam() {
  let angle = 0;

  if (player.facing === "right") {
    angle = 0;
  } else if (player.facing === "left") {
    angle = Math.PI;
  } else if (player.facing === "up") {
    angle = -Math.PI / 2;
  } else {
    angle = Math.PI / 2;
  }

  const range = 350 * globalVisibility;
  const spread = 0.55;

  ctx.save();

  ctx.rotate(angle);

  const gradient =
    ctx.createRadialGradient(
      12,
      0,
      0,
      range,
      0,
      range
    );

  gradient.addColorStop(
    0,
    "rgba(255,239,190,.13)"
  );

  gradient.addColorStop(
    0.55,
    "rgba(255,222,160,.045)"
  );

  gradient.addColorStop(
    1,
    "rgba(255,210,140,0)"
  );

  ctx.fillStyle =
    gradient;

  ctx.beginPath();

  ctx.moveTo(9, 0);

  ctx.arc(
    9,
    0,
    range,
    -spread,
    spread
  );

  ctx.closePath();

  ctx.fill();

  ctx.restore();
}

/* =========================================================
   LIGHTING
========================================================= */

function drawLighting() {
  /* World darkness */
  const darkness =
    clamp(
      0.46 +
      (1 - globalVisibility) * 0.16,
      0.35,
      0.62
    );

  ctx.save();

  ctx.fillStyle =
    `rgba(0,3,6,${darkness})`;

  ctx.fillRect(
    camera.x - 30,
    camera.y - 30,
    GAME_W + 60,
    GAME_H + 60
  );

  /* Player flashlight hole */
  let facingAngle = 0;

  if (player.facing === "right") {
    facingAngle = 0;
  } else if (player.facing === "left") {
    facingAngle = Math.PI;
  } else if (player.facing === "up") {
    facingAngle = -Math.PI / 2;
  } else {
    facingAngle = Math.PI / 2;
  }

  const flashlightRadius =
    230 * globalVisibility;

  const gradient =
    ctx.createRadialGradient(
      player.x,
      player.y,
      25,
      player.x,
      player.y,
      flashlightRadius
    );

  gradient.addColorStop(
    0,
    "rgba(0,0,0,0)"
  );

  gradient.addColorStop(
    0.55,
    "rgba(0,0,0,.10)"
  );

  gradient.addColorStop(
    1,
    "rgba(0,0,0,.55)"
  );

  ctx.globalCompositeOperation =
    "destination-out";

  ctx.fillStyle =
    gradient;

  ctx.beginPath();

  ctx.arc(
    player.x,
    player.y,
    flashlightRadius,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.globalCompositeOperation =
    "source-over";

  /* subtle cone */
  const coneGradient =
    ctx.createRadialGradient(
      player.x,
      player.y,
      0,
      player.x,
      player.y,
      360
    );

  coneGradient.addColorStop(
    0,
    "rgba(255,225,160,.03)"
  );

  coneGradient.addColorStop(
    1,
    "rgba(255,225,160,0)"
  );

  ctx.fillStyle =
    coneGradient;

  ctx.beginPath();

  ctx.moveTo(
    player.x,
    player.y
  );

  ctx.arc(
    player.x,
    player.y,
    360,
    facingAngle - 0.55,
    facingAngle + 0.55
  );

  ctx.closePath();

  ctx.fill();

  /* Emergency red/orange ceiling light */
  drawEmergencyLight(
    450,
    225
  );

  drawEmergencyLight(
    1250,
    225
  );

  drawEmergencyLight(
    1830,
    225
  );

  ctx.restore();
}

function drawEmergencyLight(x, y) {
  const pulse =
    0.5 +
    Math.sin(
      performance.now() * 0.006 +
      x
    ) * 0.5;

  const radius =
    115 + pulse * 25;

  const gradient =
    ctx.createRadialGradient(
      x,
      y,
      0,
      x,
      y,
      radius
    );

  gradient.addColorStop(
    0,
    `rgba(255,55,35,${0.08 + pulse * 0.04})`
  );

  gradient.addColorStop(
    1,
    "rgba(255,55,35,0)"
  );

  ctx.fillStyle =
    gradient;

  ctx.beginPath();

  ctx.arc(
    x,
    y,
    radius,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.fillStyle =
    `rgba(255,55,35,${0.35 + pulse * 0.25})`;

  ctx.fillRect(
    x - 4,
    y - 3,
    8,
    6
  );
}

/* =========================================================
   PARTICLE RENDERING
========================================================= */

function drawParticles() {
  for (const p of particles) {
    const alpha =
      (p.life / p.maxLife) *
      p.alpha;

    ctx.save();

    ctx.globalAlpha =
      alpha;

    if (p.type === "dust") {
      ctx.fillStyle = "#aaa99b";

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        p.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    } else {
      ctx.fillStyle = "#77726a";

      ctx.translate(
        p.x,
        p.y
      );

      ctx.rotate(
        p.rotation
      );

      ctx.fillRect(
        -p.size,
        -p.size,
        p.size * 2,
        p.size * 2
      );
    }

    ctx.restore();
  }
}

/* =========================================================
   ADVANCED HAZARD DRAWING
========================================================= */

function drawFireHazard(hazard) {
  const pulse =
    0.7 +
    Math.sin(
      performance.now() * 0.008
    ) * 0.3;

  ctx.save();

  ctx.fillStyle =
    `rgba(255,70,25,${0.06 + pulse * 0.04})`;

  ctx.fillRect(
    hazard.x,
    hazard.y,
    hazard.width,
    hazard.height
  );

  ctx.strokeStyle =
    `rgba(255,92,40,${0.3 + pulse * 0.25})`;

  ctx.setLineDash([6, 6]);

  ctx.strokeRect(
    hazard.x,
    hazard.y,
    hazard.width,
    hazard.height
  );

  ctx.setLineDash([]);

  for (let i = 0; i < 3; i++) {
    const fx =
      hazard.x +
      hazard.width * (0.25 + i * 0.25);

    const fy =
      hazard.y +
      hazard.height * 0.65;

    const flameHeight =
      20 + pulse * 12;

    ctx.fillStyle =
      `rgba(255,${110 + i * 30},50,.45)`;

    ctx.beginPath();

    ctx.moveTo(
      fx - 8,
      fy
    );

    ctx.quadraticCurveTo(
      fx - 5,
      fy - flameHeight,
      fx,
      fy - flameHeight * 0.7
    );

    ctx.quadraticCurveTo(
      fx + 5,
      fy - flameHeight,
      fx + 8,
      fy
    );

    ctx.closePath();

    ctx.fill();
  }

  ctx.fillStyle =
    "rgba(255,150,95,.6)";

  ctx.font =
    "900 7px Segoe UI";

  ctx.fillText(
    "FIRE HAZARD",
    hazard.x + 7,
    hazard.y + 12
  );

  ctx.restore();
}

function drawSmokeHazard(hazard) {
  ctx.save();

  const gradient =
    ctx.createRadialGradient(
      hazard.x + hazard.width / 2,
      hazard.y + hazard.height / 2,
      10,
      hazard.x + hazard.width / 2,
      hazard.y + hazard.height / 2,
      Math.max(
        hazard.width,
        hazard.height
      ) * 0.65
    );

  gradient.addColorStop(
    0,
    "rgba(125,130,130,.18)"
  );

  gradient.addColorStop(
    1,
    "rgba(80,85,88,0)"
  );

  ctx.fillStyle =
    gradient;

  ctx.fillRect(
    hazard.x,
    hazard.y,
    hazard.width,
    hazard.height
  );

  for (let i = 0; i < 5; i++) {
    const x =
      hazard.x +
      ((performance.now() * 0.012 +
        i * 53) %
        hazard.width);

    const y =
      hazard.y +
      hazard.height * (
        0.25 +
        0.15 * Math.sin(
          performance.now() * 0.001 +
          i
        )
      );

    ctx.fillStyle =
      "rgba(145,145,140,.035)";

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      25 + i * 5,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.restore();
}

function drawUnstableFloor(hazard) {
  ctx.save();

  ctx.fillStyle =
    "rgba(255,145,45,.035)";

  ctx.fillRect(
    hazard.x,
    hazard.y,
    hazard.width,
    hazard.height
  );

  ctx.strokeStyle =
    "rgba(255,154,61,.24)";

  ctx.setLineDash([4, 8]);

  ctx.strokeRect(
    hazard.x,
    hazard.y,
    hazard.width,
    hazard.height
  );

  ctx.setLineDash([]);

  ctx.fillStyle =
    "rgba(255,170,95,.35)";

  ctx.font =
    "900 7px Segoe UI";

  ctx.fillText(
    "UNSTABLE FLOOR",
    hazard.x + 7,
    hazard.y + 12
  );

  ctx.restore();
}

function drawElectricalPanel(hazard) {
  ctx.save();

  ctx.fillStyle =
    "#182126";

  roundRect(
    hazard.x,
    hazard.y,
    hazard.width,
    hazard.height,
    4
  );

  ctx.fill();

  ctx.strokeStyle =
    "rgba(255,79,69,.4)";

  ctx.stroke();

  ctx.fillStyle =
    "#a9b0b4";

  ctx.fillRect(
    hazard.x + 7,
    hazard.y + 8,
    hazard.width - 14,
    3
  );

  ctx.fillRect(
    hazard.x + 7,
    hazard.y + 17,
    hazard.width - 14,
    3
  );

  ctx.fillRect(
    hazard.x + 7,
    hazard.y + 26,
    hazard.width - 14,
    3
  );

  ctx.restore();
}

function spawnElectricSpark(hazard) {
  const x =
    hazard.x +
    Math.random() * hazard.width;

  const y =
    hazard.y +
    Math.random() * hazard.height;

  for (let i = 0; i < 5; i++) {
    addParticle({
      x,
      y,
      vx: (Math.random() - 0.5) * 90,
      vy: (Math.random() - 0.5) * 90,
      life: 0.12 + Math.random() * 0.15,
      size: 1 + Math.random() * 2,
      alpha: 0.9,
      type: "debris"
    });
  }
}

/* =========================================================
   VISIBILITY
========================================================= */

function isPointVisible(x, y) {
  const distance =
    Math.hypot(
      x - player.x,
      y - player.y
    );

  return (
    distance <
    410 * globalVisibility
  );
}

function isVisibleToPlayer(
  x,
  y,
  width,
  height
) {
  return (
    isPointVisible(
      x + width / 2,
      y + height / 2
    )
  );
}

/* =========================================================
   UI
========================================================= */

function updateHUD() {
  timerEl.textContent =
    missionTime.toFixed(1);

  timerEl.classList.toggle(
    "warning",
    missionTime <= 30 &&
      missionTime > 10
  );

  timerEl.classList.toggle(
    "danger",
    missionTime <= 10
  );

  stabilityBar.style.width =
    `${stability}%`;

  stabilityText.textContent =
    `${Math.round(stability)}%`;

  if (stability > 60) {
    stabilityBar.style.background =
      "var(--green)";
  } else if (stability > 30) {
    stabilityBar.style.background =
      "var(--orange)";
  } else {
    stabilityBar.style.background =
      "var(--red)";
  }

  foundCountEl.textContent =
    detectedCount;

  rescuedCountEl.textContent =
    rescuedCount;

  remainingCountEl.textContent =
    Math.max(
      0,
      survivors.length - rescuedCount
    );

  scoreEl.textContent =
    String(Math.max(0, Math.round(score)))
      .padStart(6, "0");

  if (stability <= 30) {
    hazardState.className =
      "hazard-state danger";

    hazardState.innerHTML =
      '<span class="state-dot"></span> STABILITY CRITICAL';
  } else if (stability <= 60) {
    hazardState.className =
      "hazard-state warning";

    hazardState.innerHTML =
      '<span class="state-dot"></span> STRUCTURE BECOMING UNSTABLE';
  } else {
    hazardState.className =
      "hazard-state";

    hazardState.innerHTML =
      '<span class="state-dot"></span> STRUCTURAL INSTABILITY: LOW';
  }
}

function updateTransientUI(dt) {
  if (bannerTimer > 0) {
    bannerTimer -= dt;

    if (bannerTimer <= 0) {
      eventBanner.classList.remove(
        "visible"
      );
    }
  }

  if (toastTimer > 0) {
    toastTimer -= dt;

    if (toastTimer <= 0) {
      toast.classList.remove("show");
    }
  }
}

function showBanner(text, danger = false, duration = 1.5) {
  bannerText = text;
  bannerDanger = danger;
  bannerTimer = duration;

  eventBanner.textContent =
    bannerText;

  eventBanner.classList.toggle(
    "danger",
    bannerDanger
  );

  eventBanner.classList.add(
    "visible"
  );
}

function showBannerOnce(text, danger, duration) {
  if (bannerTimer <= 0) {
    showBanner(
      text,
      danger,
      duration
    );
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = 2;
}

function addScorePopup(x, y, text) {
  const popup =
    document.createElement("div");

  popup.className =
    "score-popup";

  popup.textContent =
    text;

  const screenX =
    ((x - camera.x) / GAME_W) *
    window.innerWidth;

  const screenY =
    ((y - camera.y) / GAME_H) *
    window.innerHeight;

  popup.style.left =
    `${screenX}px`;

  popup.style.top =
    `${screenY}px`;

  scorePopupLayer.appendChild(
    popup
  );

  setTimeout(() => {
    popup.remove();
  }, 950);
}

/* =========================================================
   OUTCOME
========================================================= */

function winMission() {
  if (missionEnded) return;

  missionEnded = true;
  gameState = "WIN";

  if (currentLevel === 1) {
    level1Score = score;

    try {
      localStorage.setItem(
        "quakeRescueLevel2Unlocked",
        "true"
      );
    } catch (_) {}
  }

  const efficiency =
    Math.round(
      (rescuedCount /
        survivors.length) *
        (missionTime / MISSION_TIME) *
        100
    );

  const grade =
    calculateGrade(
      efficiency,
      stability,
      hazardsAvoided,
      missionTime
    );

  resultRescued.textContent =
    `${rescuedCount}/${survivors.length}`;

  resultScore.textContent =
    Math.round(score)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  resultTime.textContent =
    `${missionTime.toFixed(1)}s`;

  resultHazards.textContent =
    hazardsAvoided;

  resultEfficiency.textContent =
    `${clamp(efficiency, 0, 100)}%`;

  resultGrade.textContent =
    grade;

  outcomeTitle.textContent =
    "MISSION ACCOMPLISHED";

  outcomeReason.textContent =
    "All required survivors recovered. Evacuation successful.";

  outcomeBox.classList.remove(
    "failed"
  );

  retryBtn.textContent =
    "RETRY MISSION";

  playRescueSuccess();

  showScreen(outcomeScreen);
}

function loseMission(reason) {
  if (missionEnded) return;

  missionEnded = true;
  gameState = "LOSE";

  resultRescued.textContent =
    `${rescuedCount}/${survivors.length}`;

  resultScore.textContent =
    Math.round(score)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  resultTime.textContent =
    `${missionElapsed.toFixed(1)}s`;

  resultHazards.textContent =
    hazardsAvoided;

  const efficiency =
    Math.round(
      (rescuedCount /
        survivors.length) *
        100
    );

  resultEfficiency.textContent =
    `${efficiency}%`;

  resultGrade.textContent =
    "—";

  outcomeTitle.textContent =
    "MISSION FAILED";

  outcomeReason.textContent =
    reason;

  outcomeBox.classList.add(
    "failed"
  );

  retryBtn.textContent =
    "RETRY MISSION";

  showBanner(
    reason,
    true,
    1
  );

  showScreen(outcomeScreen);
}

function calculateGrade(
  efficiency,
  stabilityValue,
  avoided,
  time
) {
  let points = 0;

  points += efficiency * 0.45;
  points += stabilityValue * 0.3;
  points += Math.min(20, avoided * 2);
  points += Math.min(
    10,
    time / 7.2
  );

  if (points >= 90) return "S";
  if (points >= 78) return "A";
  if (points >= 62) return "B";
  return "C";
}

function playRescueSuccess() {
  AudioSystem.rescue();

  setTimeout(() => {
    AudioSystem.tone(
      880,
      0.16,
      "sine",
      0.06
    );
  }, 100);
}

/* =========================================================
   HELPERS
========================================================= */

function clamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function circleRectCollision(
  cx,
  cy,
  radius,
  rect
) {
  const closestX =
    clamp(
      cx,
      rect.x,
      rect.x + rect.width
    );

  const closestY =
    clamp(
      cy,
      rect.y,
      rect.y + rect.height
    );

  const dx =
    cx - closestX;

  const dy =
    cy - closestY;

  return (
    dx * dx +
    dy * dy <
    radius * radius
  );
}

function roundRect(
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

  ctx.beginPath();

  ctx.moveTo(
    x + r,
    y
  );

  ctx.arcTo(
    x + width,
    y,
    x + width,
    y + height,
    r
  );

  ctx.arcTo(
    x + width,
    y + height,
    x,
    y + height,
    r
  );

  ctx.arcTo(
    x,
    y + height,
    x,
    y,
    r
  );

  ctx.arcTo(
    x,
    y,
    x + width,
    y,
    r
  );

  ctx.closePath();
}

function playWarning() {
  AudioSystem.warning();
}

function resizeCanvas() {
  const rect =
    canvas.getBoundingClientRect();

  const dpr =
    Math.min(
      window.devicePixelRatio || 1,
      1.75
    );

  const targetWidth =
    Math.max(
      1,
      Math.round(
        rect.width * dpr
      )
    );

  const targetHeight =
    Math.max(
      1,
      Math.round(
        rect.height * dpr
      )
    );

  if (
    canvas.width !== targetWidth ||
    canvas.height !== targetHeight
  ) {
    canvas.width =
      targetWidth;

    canvas.height =
      targetHeight;
  }
}

/* =========================================================
   MAIN LOOP
========================================================= */

function gameLoop(now) {
  deltaTime =
    Math.min(
      (now - lastTime) / 1000,
      0.033
    );

  lastTime = now;

  update(deltaTime);
  render();

  requestAnimationFrame(
    gameLoop
  );
}

/* =========================================================
   INITIALIZATION
========================================================= */

function initialize() {
  resizeCanvas();

  showScreen(menuScreen);

  gameState = "MENU";

  buildLevel(1);
  buildSurvivors(1);
  HazardManager.init(1);

  updateHUD();

  window.addEventListener(
    "resize",
    resizeCanvas
  );

  requestAnimationFrame(
    gameLoop
  );
}

initialize();
"use strict";

/* =========================================================
   QUAKE RESCUE — 72 SECONDS
   FINAL MASTER BUILD — PHASE 25
   Vanilla JS / Canvas / Web Audio
========================================================= */

(() => {

    /* =====================================================
       DOM
    ===================================================== */

    const $ = (id) => document.getElementById(id);

    const canvas = $("gameCanvas");
    const ctx = canvas.getContext("2d", { alpha: false });

    if (!ctx) {
        throw new Error("Canvas 2D context could not be created.");
    }

    const screens = {
        menu: $("menuScreen"),
        levels: $("levelScreen"),
        howto: $("howtoScreen"),
        game: $("gameScreen"),
        pause: $("pauseScreen"),
        confirm: $("confirmScreen"),
        result: $("resultScreen"),
        transition: $("transitionScreen")
    };

    const ui = {
        timer: $("timer"),
        score: $("scoreValue"),
        level: $("hudLevel"),
        status: $("statusText"),
        stability: $("stabilityValue"),
        stabilityBar: $("stabilityBar"),
        found: $("foundCount"),
        rescued: $("rescuedCount"),
        remaining: $("remainingCount"),
        objective: $("objectiveText"),
        emergency: $("emergencyText"),
        emergencyBanner: $("emergencyBanner"),
        toast: $("gameToast"),
        prompt: $("interactionPrompt"),
        promptText: $("promptText"),
        rescueProgress: $("rescueProgress"),

        resultTitle: $("resultTitle"),
        resultReason: $("resultReason"),
        resultRescued: $("resultRescued"),
        resultScore: $("resultScore"),
        resultTime: $("resultTime"),
        resultHazards: $("resultHazards"),
        resultEfficiency: $("resultEfficiency"),
        resultGrade: $("resultGrade")
    };

    /* =====================================================
       CONSTANTS
    ===================================================== */

    const TAU = Math.PI * 2;

    const VIEW = {
        w: 1280,
        h: 720
    };

    const WORLD = {
        w: 1500,
        h: 900
    };

    const GAME_DURATION = 72;

    const COLORS = {
        floor: "#252d32",
        floor2: "#20272c",
        wall: "#4d5559",
        wallEdge: "#687175",
        debris: "#5d5147",
        orange: "#ff9f43",
        red: "#ff5050",
        yellow: "#ffd166",
        green: "#55d68b",
        cyan: "#69d7ee",
        smoke: "rgba(175,185,188,0.25)"
    };

    const LEVELS = {
        1: {
            name: "THE FIRST RESPONSE",
            survivors: 3,
            objective: "RESCUE 3 SURVIVORS → EVACUATE",
            hazardLevel: "LOW",
            earthquakeInterval: [9, 15]
        },

        2: {
            name: "CRITICAL ZONE",
            survivors: 5,
            objective: "RESCUE 5 SURVIVORS → EVACUATE",
            hazardLevel: "HIGH",
            earthquakeInterval: [6, 10]
        }
    };

    /* =====================================================
       GAME STATE
    ===================================================== */

    const game = {
        state: "MENU",
        level: 1,

        time: GAME_DURATION,
        score: 0,
        levelStartScore: 0,

        stability: 100,

        found: 0,
        rescued: 0,

        hazardsAvoided: 0,
        hazardContacts: 0,

        rescueAttempts: 0,
        successfulRescues: 0,

        rescueCombo: 0,
        bestCombo: 0,

        elapsed: 0,

        shake: 0,
        flash: 0,

        transitionTimer: 0,
        transitionNextLevel: false,

        unlockedLevel2:
            localStorage.getItem("quakeRescueLevel2Unlocked") === "true",

        lastTime: 0
    };

    /* =====================================================
       INPUT
    ===================================================== */

    const keys = Object.create(null);

    window.addEventListener("keydown", (e) => {
        const key = e.key.toLowerCase();

        if (
            key === " " ||
            key === "arrowup" ||
            key === "arrowdown" ||
            key === "arrowleft" ||
            key === "arrowright"
        ) {
            e.preventDefault();
        }

        keys[key] = true;

        if (key === "escape") {
            handlePauseKey();
        }

        if (key === "e") {
            audio.unlock();
        }
    });

    window.addEventListener("keyup", (e) => {
        keys[e.key.toLowerCase()] = false;
    });

    function keyDown(k) {
        return !!keys[k];
    }

    /* =====================================================
       AUDIO
    ===================================================== */

    const audio = {
        ctx: null,
        master: null,
        enabled: true,

        unlock() {
            if (this.ctx) {
                if (this.ctx.state === "suspended") {
                    this.ctx.resume();
                }
                return;
            }

            try {
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
                this.master = this.ctx.createGain();
                this.master.gain.value = 0.08;
                this.master.connect(this.ctx.destination);
            } catch (err) {
                this.enabled = false;
            }
        },

        tone(freq, duration, type = "sine", volume = 0.08) {
            if (!this.enabled) return;

            this.unlock();

            if (!this.ctx || !this.master) return;

            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(
                Math.max(0.001, volume),
                now + 0.01
            );
            gain.gain.exponentialRampToValueAtTime(
                0.0001,
                now + duration
            );

            osc.connect(gain);
            gain.connect(this.master);

            osc.start(now);
            osc.stop(now + duration + 0.03);
        },

        button() {
            this.tone(480, 0.06, "square", 0.04);
        },

        warning() {
            this.tone(620, 0.08, "square", 0.05);

            setTimeout(() => {
                this.tone(390, 0.1, "square", 0.045);
            }, 85);
        },

        rescue() {
            this.tone(520, 0.1, "sine", 0.06);

            setTimeout(() => {
                this.tone(760, 0.14, "sine", 0.06);
            }, 100);

            setTimeout(() => {
                this.tone(980, 0.18, "sine", 0.05);
            }, 210);
        },

        impact() {
            this.tone(90, 0.12, "sawtooth", 0.08);
        },

        step() {
            this.tone(110, 0.025, "triangle", 0.015);
        },

        rumble() {
            this.tone(48, 0.35, "sawtooth", 0.035);
        }
    };

    /* =====================================================
       UTILITY
    ===================================================== */

    function clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function dist(ax, ay, bx, by) {
        return Math.hypot(ax - bx, ay - by);
    }

    function formatScore(n) {
        return Math.max(0, Math.floor(n))
            .toString()
            .padStart(6, "0");
    }

    function rectsOverlap(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    function circleRectCollision(cx, cy, radius, r) {
        const closestX = clamp(cx, r.x, r.x + r.w);
        const closestY = clamp(cy, r.y, r.y + r.h);

        const dx = cx - closestX;
        const dy = cy - closestY;

        return dx * dx + dy * dy <= radius * radius;
    }

    function playerRect() {
        return {
            x: player.x - player.w / 2,
            y: player.y - player.h / 2,
            w: player.w,
            h: player.h
        };
    }

    /* =====================================================
       WORLD DATA
    ===================================================== */

    const walls = [];
    const furniture = [];
    const debris = [];
    const cracks = [];
    const exitZone = {
        x: 1370,
        y: 735,
        w: 80,
        h: 100
    };

    function resetWorld(level) {
        walls.length = 0;
        furniture.length = 0;
        debris.length = 0;
        cracks.length = 0;

        createBaseWalls();
        createBuilding(level);
        createFurniture(level);
        createDebris(level);
        createCracks(level);
    }

    function addWall(x, y, w, h, type = "wall") {
        walls.push({
            x,
            y,
            w,
            h,
            type,
            originalX: x,
            originalY: y
        });
    }

    function createBaseWalls() {
        addWall(0, 0, WORLD.w, 28);
        addWall(0, WORLD.h - 28, WORLD.w, 28);
        addWall(0, 0, 28, WORLD.h);
        addWall(WORLD.w - 28, 0, 28, WORLD.h);

        addWall(430, 28, 24, 210);
        addWall(430, 370, 24, 200);

        addWall(770, 28, 24, 200);
        addWall(770, 360, 24, 250);

        addWall(1080, 28, 24, 180);
        addWall(1080, 330, 24, 220);

        addWall(430, 238, 150, 24);
        addWall(660, 238, 110, 24);

        addWall(794, 228, 140, 24);
        addWall(1010, 228, 70, 24);

        addWall(430, 570, 160, 24);
        addWall(690, 570, 104, 24);

        addWall(794, 550, 140, 24);
        addWall(1010, 550, 70, 24);
    }

    function createBuilding(level) {
        if (level === 2) {
            addWall(240, 430, 170, 24);
            addWall(520, 430, 150, 24);
            addWall(880, 430, 200, 24);

            addWall(1110, 300, 24, 90);
            addWall(1110, 570, 24, 110);

            addWall(1210, 430, 160, 24);

            addWall(620, 670, 24, 100);
            addWall(920, 670, 24, 110);
        }
    }

    function createFurniture(level) {
        const items = [
            { x: 125, y: 145, w: 120, h: 45, type: "desk" },
            { x: 205, y: 330, w: 80, h: 45, type: "cabinet" },
            { x: 550, y: 125, w: 100, h: 40, type: "desk" },
            { x: 900, y: 120, w: 110, h: 45, type: "desk" },
            { x: 1160, y: 160, w: 90, h: 50, type: "cabinet" },
            { x: 545, y: 650, w: 95, h: 44, type: "desk" },
            { x: 1010, y: 665, w: 100, h: 45, type: "desk" }
        ];

        if (level === 2) {
            items.push(
                { x: 300, y: 490, w: 85, h: 50, type: "cabinet" },
                { x: 1160, y: 470, w: 90, h: 45, type: "desk" },
                { x: 735, y: 690, w: 100, h: 45, type: "desk" }
            );
        }

        for (const item of items) {
            furniture.push({
                ...item,
                solid: true
            });
        }
    }

    function createDebris(level) {
        const count = level === 1 ? 13 : 25;

        for (let i = 0; i < count; i++) {
            let x;
            let y;

            do {
                x = rand(80, WORLD.w - 100);
                y = rand(70, WORLD.h - 70);
            } while (
                x > 1340 &&
                y > 680
            );

            const size = rand(15, level === 2 ? 42 : 32);

            debris.push({
                x,
                y,
                w: size,
                h: size * rand(0.55, 1),
                rot: rand(-0.5, 0.5),
                vx: 0,
                vy: 0,
                falling: false,
                active: true,
                damage: level === 2 ? 8 : 5,
                warning: 0,
                impact: 0
            });
        }
    }

    function createCracks(level) {
        const count = level === 1 ? 8 : 17;

        for (let i = 0; i < count; i++) {
            cracks.push({
                x: rand(70, WORLD.w - 120),
                y: rand(70, WORLD.h - 100),
                len: rand(18, 50),
                angle: rand(0, TAU),
                width: rand(1, 2.5)
            });
        }
    }

    /* =====================================================
       PLAYER
    ===================================================== */

    const player = {
        x: 100,
        y: 100,

        w: 23,
        h: 27,

        speed: 215,

        vx: 0,
        vy: 0,

        facing: "down",
        walkTime: 0,
        moving: false,

        interactionRadius: 45,

        stepTimer: 0
    };

    function resetPlayer() {
        player.x = 100;
        player.y = 100;

        if (game.level === 2) {
            player.x = 90;
            player.y = 760;
        }

        player.vx = 0;
        player.vy = 0;
        player.facing = "down";
        player.walkTime = 0;
        player.moving = false;
        player.stepTimer = 0;
    }

    /* =====================================================
       SURVIVORS
    ===================================================== */

    let survivors = [];

    function createSurvivors(level) {
        if (level === 1) {
            survivors = [
                {
                    id: "S-01",
                    name: "ARJUN",
                    x: 320,
                    y: 145,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "normal",
                    rescueTime: 2,
                    hint: "SURVIVOR DETECTED"
                },

                {
                    id: "S-02",
                    name: "MEERA",
                    x: 610,
                    y: 475,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "debris",
                    rescueTime: 2.4,
                    hint: "DEBRIS BLOCKING ACCESS"
                },

                {
                    id: "S-03",
                    name: "RAVI",
                    x: 1040,
                    y: 670,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "unstable",
                    rescueTime: 2.8,
                    hint: "STRUCTURE UNSTABLE"
                }
            ];
        } else {
            survivors = [
                {
                    id: "S-01",
                    name: "ARJUN",
                    x: 335,
                    y: 145,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "normal",
                    rescueTime: 2,
                    hint: "SURVIVOR DETECTED"
                },

                {
                    id: "S-02",
                    name: "MEERA",
                    x: 615,
                    y: 490,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "debris",
                    rescueTime: 2.5,
                    hint: "CLEAR DEBRIS ACCESS"
                },

                {
                    id: "S-03",
                    name: "RAVI",
                    x: 950,
                    y: 150,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "smoke",
                    rescueTime: 2.4,
                    hint: "VISIBILITY REDUCED"
                },

                {
                    id: "S-04",
                    name: "NISHA",
                    x: 1180,
                    y: 620,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "mechanism",
                    rescueTime: 2.8,
                    hint: "EMERGENCY MECHANISM REQUIRED"
                },

                {
                    id: "S-05",
                    name: "KABIR",
                    x: 700,
                    y: 770,
                    radius: 18,
                    detected: false,
                    rescued: false,
                    condition: "unstable",
                    rescueTime: 3.5,
                    hint: "CRITICAL STRUCTURAL ZONE"
                }
            ];
        }
    }

    /* =====================================================
       RESCUE STATE
    ===================================================== */

    const rescueState = {
        survivor: null,
        progress: 0,
        active: false
    };

    function resetRescue() {
        rescueState.survivor = null;
        rescueState.progress = 0;
        rescueState.active = false;

        ui.prompt.style.display = "none";
        ui.rescueProgress.style.width = "0%";
    }

    /* =====================================================
       HAZARD MANAGER
    ===================================================== */

    const HazardManager = {
        hazards: [],
        smoke: [],
        sparks: [],
        fire: [],
        unstable: [],

        reset(level) {
            this.hazards.length = 0;
            this.smoke.length = 0;
            this.sparks.length = 0;
            this.fire.length = 0;
            this.unstable.length = 0;

            if (level === 2) {
                this.createLevel2Hazards();
            } else {
                this.createLevel1Hazards();
            }
        },

        createLevel1Hazards() {
            this.hazards.push(
                {
                    type: "debris",
                    x: 470,
                    y: 300,
                    w: 48,
                    h: 35,
                    damage: 3,
                    cooldown: 0
                },

                {
                    type: "debris",
                    x: 800,
                    y: 620,
                    w: 42,
                    h: 30,
                    damage: 3,
                    cooldown: 0
                }
            );
        },

        createLevel2Hazards() {
            this.hazards.push(
                {
                    type: "electrical",
                    x: 1145,
                    y: 235,
                    w: 45,
                    h: 50,
                    damage: 5,
                    cooldown: 0
                },

                {
                    type: "electrical",
                    x: 475,
                    y: 610,
                    w: 48,
                    h: 48,
                    damage: 5,
                    cooldown: 0
                }
            );

            this.fire.push(
                {
                    x: 1120,
                    y: 365,
                    r: 34,
                    damage: 4,
                    cooldown: 0
                },

                {
                    x: 830,
                    y: 660,
                    r: 28,
                    damage: 4,
                    cooldown: 0
                }
            );

            this.unstable.push(
                {
                    x: 350,
                    y: 690,
                    w: 180,
                    h: 90
                },

                {
                    x: 1135,
                    y: 540,
                    w: 170,
                    h: 100
                },

                {
                    x: 570,
                    y: 300,
                    w: 130,
                    h: 80
                }
            );

            for (let i = 0; i < 5; i++) {
                this.smoke.push({
                    x: rand(250, 1250),
                    y: rand(130, 760),
                    r: rand(70, 120),
                    phase: rand(0, TAU)
                });
            }
        },

        update(dt) {
            for (const h of this.hazards) {
                h.cooldown = Math.max(0, h.cooldown - dt);
            }

            for (const f of this.fire) {
                f.cooldown = Math.max(0, f.cooldown - dt);
            }

            for (const s of this.smoke) {
                s.phase += dt * 0.25;
            }

            for (const d of debris) {
                if (d.warning > 0) {
                    d.warning -= dt;

                    if (d.warning <= 0 && d.falling) {
                        d.falling = false;
                        d.impact = 0.25;
                        game.shake = Math.max(game.shake, d.w * 0.18);
                        audio.impact();
                        damagePlayer(d.damage);
                        createDust(d.x, d.y, 14);
                    }
                }

                if (d.impact > 0) {
                    d.impact -= dt;
                }
            }

            this.checkPlayerHazards();
        },

        checkPlayerHazards() {
            const px = player.x;
            const py = player.y;

            for (const h of this.hazards) {
                if (
                    h.cooldown <= 0 &&
                    circleRectCollision(px, py, 13, h)
                ) {
                    damagePlayer(h.damage);
                    h.cooldown = 1.1;
                }
            }

            for (const f of this.fire) {
                const d = dist(px, py, f.x, f.y);

                if (d < f.r && f.cooldown <= 0) {
                    damagePlayer(f.damage);
                    f.cooldown = 1;
                }
            }

            for (const u of this.unstable) {
                if (
                    px > u.x &&
                    px < u.x + u.w &&
                    py > u.y &&
                    py < u.y + u.h
                ) {
                    player.speed = lerp(player.speed, 125, 0.15);
                }
            }
        },

        smokeVisibilityPenalty() {
            if (game.level !== 2) return 0;

            let penalty = 0;

            for (const s of this.smoke) {
                const d = dist(player.x, player.y, s.x, s.y);

                if (d < s.r) {
                    penalty = Math.max(
                        penalty,
                        0.45 * (1 - d / s.r)
                    );
                }
            }

            return penalty;
        },

        draw() {
            for (const h of this.hazards) {
                drawElectricalPanel(h);
            }

            for (const f of this.fire) {
                drawFire(f);
            }

            for (const u of this.unstable) {
                drawUnstableFloor(u);
            }

            for (const s of this.smoke) {
                drawSmoke(s);
            }
        }
    };

    function drawElectricalPanel(h) {
        ctx.save();

        ctx.fillStyle = "#1c2529";
        ctx.strokeStyle = "rgba(255,70,50,0.7)";
        ctx.lineWidth = 2;

        ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.strokeRect(h.x, h.y, h.w, h.h);

        ctx.fillStyle = "#10161a";
        ctx.fillRect(h.x + 6, h.y + 7, h.w - 12, h.h - 14);

        const pulse = 0.5 + Math.sin(game.elapsed * 8) * 0.5;

        ctx.fillStyle = `rgba(255,70,50,${0.45 + pulse * 0.5})`;

        for (let i = 0; i < 3; i++) {
            ctx.fillRect(
                h.x + 12,
                h.y + 13 + i * 9,
                6,
                5
            );
        }

        ctx.fillStyle = "#f0b04d";
        ctx.font = "bold 8px Arial";
        ctx.fillText("HIGH VOLT", h.x - 2, h.y - 6);

        ctx.restore();
    }

    function drawFire(f) {
        ctx.save();

        const pulse = Math.sin(game.elapsed * 9 + f.x) * 3;

        ctx.fillStyle = "rgba(255,80,30,0.12)";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 12 + pulse, 0, TAU);
        ctx.fill();

        for (let i = 0; i < 5; i++) {
            const a = game.elapsed * 2 + i * 1.2;

            const x = f.x + Math.cos(a) * (f.r * 0.35);
            const y = f.y + Math.sin(a * 1.7) * (f.r * 0.3);

            ctx.fillStyle = i % 2
                ? "rgba(255,120,35,0.7)"
                : "rgba(255,210,80,0.65)";

            ctx.beginPath();
            ctx.arc(
                x,
                y,
                4 + Math.sin(a * 3) * 2,
                0,
                TAU
            );
            ctx.fill();
        }

        ctx.strokeStyle = "rgba(255,90,40,0.7)";
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, TAU);
        ctx.stroke();

        ctx.restore();
    }

    function drawUnstableFloor(u) {
        ctx.save();

        ctx.fillStyle = "rgba(255,100,50,0.06)";
        ctx.fillRect(u.x, u.y, u.w, u.h);

        ctx.strokeStyle = "rgba(255,130,65,0.42)";
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(u.x, u.y, u.w, u.h);

        ctx.fillStyle = "#b37a54";
        ctx.font = "bold 7px Arial";
        ctx.fillText(
            "UNSTABLE FLOOR",
            u.x + 8,
            u.y + 14
        );

        ctx.restore();
    }

    function drawSmoke(s) {
        ctx.save();

        const driftX = Math.sin(s.phase) * 15;
        const driftY = Math.cos(s.phase * 0.8) * 8;

        const g = ctx.createRadialGradient(
            s.x + driftX,
            s.y + driftY,
            5,
            s.x + driftX,
            s.y + driftY,
            s.r
        );

        g.addColorStop(0, "rgba(175,185,190,0.18)");
        g.addColorStop(1, "rgba(80,90,95,0)");

        ctx.fillStyle = g;

        ctx.beginPath();
        ctx.arc(
            s.x + driftX,
            s.y + driftY,
            s.r,
            0,
            TAU
        );

        ctx.fill();

        ctx.restore();
    }

    /* =====================================================
       PARTICLES
    ===================================================== */

    const particles = [];

    function createParticle(x, y, options = {}) {
        if (particles.length > 420) return;

        particles.push({
            x,
            y,
            vx: options.vx ?? rand(-30, 30),
            vy: options.vy ?? rand(-30, 30),
            life: options.life ?? 0.8,
            maxLife: options.life ?? 0.8,
            size: options.size ?? rand(1, 3),
            gravity: options.gravity ?? 0,
            type: options.type ?? "dust",
            alpha: options.alpha ?? 0.5
        });
    }

    function createDust(x, y, count = 10) {
        for (let i = 0; i < count; i++) {
            createParticle(x, y, {
                vx: rand(-55, 55),
                vy: rand(-55, 55),
                life: rand(0.35, 0.9),
                size: rand(1, 4),
                alpha: 0.4,
                type: "dust"
            });
        }
    }

    function createSpark(x, y) {
        for (let i = 0; i < 3; i++) {
            createParticle(x, y, {
                vx: rand(-80, 80),
                vy: rand(-80, 80),
                life: 0.2,
                size: 2,
                alpha: 0.9,
                type: "spark"
            });
        }
    }

    function updateParticles(dt) {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];

            p.life -= dt;

            if (p.life <= 0) {
                particles.splice(i, 1);
                continue;
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;

            p.vy += p.gravity * dt;

            p.vx *= Math.pow(0.15, dt);
            p.vy *= Math.pow(0.15, dt);
        }
    }

    function drawParticles() {
        for (const p of particles) {
            const alpha = (p.life / p.maxLife) * p.alpha;

            ctx.globalAlpha = alpha;

            if (p.type === "spark") {
                ctx.fillStyle = "#ffd27a";
            } else {
                ctx.fillStyle = "#b8aaa0";
            }

            ctx.fillRect(
                p.x,
                p.y,
                p.size,
                p.size
            );
        }

        ctx.globalAlpha = 1;
    }

    /* =====================================================
       EARTHQUAKE SYSTEM
    ===================================================== */

    const earthquake = {
        active: false,
        phase: "idle",
        timer: 0,
        duration: 0,
        intensity: 0,
        nextAt: 11,
        warningTimer: 0,

        reset(level) {
            this.active = false;
            this.phase = "idle";
            this.timer = 0;
            this.duration = 0;
            this.intensity = 0;
            this.nextAt = rand(
                LEVELS[level].earthquakeInterval[0],
                LEVELS[level].earthquakeInterval[1]
            );
            this.warningTimer = 0;
        },

        update(dt) {
            if (game.level === 1) {
                this.updateLevel1(dt);
            } else {
                this.updateLevel2(dt);
            }
        },

        updateLevel1(dt) {
            if (this.phase === "idle") {
                this.nextAt -= dt;

                if (this.nextAt <= 0) {
                    this.start(
                        rand(0.25, 0.35),
                        0.9
                    );
                }
            } else {
                this.tick(dt);
            }
        },

        updateLevel2(dt) {
            if (this.phase === "idle") {
                this.nextAt -= dt;

                if (this.nextAt <= 0) {
                    const progress = 1 - game.time / GAME_DURATION;

                    this.start(
                        lerp(0.35, 0.7, progress),
                        rand(1.0, 1.5)
                    );
                }
            } else {
                this.tick(dt);
            }
        },

        start(intensity, duration) {
            this.phase = "warning";
            this.active = true;
            this.timer = 0;
            this.duration = duration;
            this.intensity = intensity;
            this.warningTimer = 0.8;

            showToast(
                intensity > 0.5
                    ? "MAJOR AFTERSHOCK INCOMING"
                    : "AFTERSHOCK DETECTED"
            );

            setEmergency(
                intensity > 0.5
                    ? "MAJOR AFTERSHOCK INCOMING"
                    : "AFTERSHOCK DETECTED",
                true
            );

            audio.warning();
        },

        tick(dt) {
            this.timer += dt;

            if (this.phase === "warning") {
                this.warningTimer -= dt;

                if (this.warningTimer <= 0) {
                    this.phase = "active";
                    this.timer = 0;
                    audio.rumble();
                }

                return;
            }

            if (this.phase === "active") {
                game.shake = Math.max(
                    game.shake,
                    this.intensity * 9
                );

                if (Math.random() < 0.25) {
                    createDust(
                        player.x + rand(-25, 25),
                        player.y + rand(-25, 25),
                        1
                    );
                }

                if (Math.random() < 0.06) {
                    moveDebrisFromEarthquake();
                }

                if (this.timer >= this.duration) {
                    this.phase = "recovery";
                    this.timer = 0;

                    setEmergency(
                        game.level === 2
                            ? "STRUCTURAL INSTABILITY: ELEVATED"
                            : "BUILDING INSTABILITY: LOW",
                        false
                    );
                }

                return;
            }

            if (this.phase === "recovery") {
                this.timer += dt;

                if (this.timer > 0.7) {
                    this.phase = "idle";
                    this.active = false;

                    const interval =
                        LEVELS[game.level].earthquakeInterval;

                    this.nextAt = rand(
                        interval[0],
                        interval[1]
                    );
                }
            }
        }
    };

    function moveDebrisFromEarthquake() {
        if (debris.length === 0) return;

        const d = debris[
            Math.floor(Math.random() * debris.length)
        ];

        if (d.warning > 0) return;

        d.warning = 0.35;
        d.falling = true;

        createParticle(
            d.x + d.w / 2,
            d.y + d.h / 2,
            {
                life: 0.25,
                size: 4,
                alpha: 0.8,
                type: "spark"
            }
        );
    }

    /* =====================================================
       CAMERA / VISUAL
    ===================================================== */

    const camera = {
        x: 0,
        y: 0
    };

    function updateCamera() {
        camera.x = clamp(
            player.x - VIEW.w / 2,
            0,
            WORLD.w - VIEW.w
        );

        camera.y = clamp(
            player.y - VIEW.h / 2,
            0,
            WORLD.h - VIEW.h
        );
    }

    /* =====================================================
       COLLISION
    ===================================================== */

    function getSolidRects() {
        return walls.concat(furniture);
    }

    function resolveAxisMovement(dx, dy) {
        player.x += dx;

        let p = playerRect();

        for (const rect of getSolidRects()) {
            if (rectsOverlap(p, rect)) {
                if (dx > 0) {
                    player.x = rect.x - player.w / 2 - 0.1;
                } else if (dx < 0) {
                    player.x = rect.x + rect.w + player.w / 2 + 0.1;
                }

                p = playerRect();
            }
        }

        player.y += dy;

        p = playerRect();

        for (const rect of getSolidRects()) {
            if (rectsOverlap(p, rect)) {
                if (dy > 0) {
                    player.y = rect.y - player.h / 2 - 0.1;
                } else if (dy < 0) {
                    player.y = rect.y + rect.h + player.h / 2 + 0.1;
                }

                p = playerRect();
            }
        }

        player.x = clamp(
            player.x,
            player.w / 2 + 30,
            WORLD.w - player.w / 2 - 30
        );

        player.y = clamp(
            player.y,
            player.h / 2 + 30,
            WORLD.h - player.h / 2 - 30
        );
    }

    function isCircleBlocked(x, y, radius) {
        for (const rect of getSolidRects()) {
            if (circleRectCollision(x, y, radius, rect)) {
                return true;
            }
        }

        return false;
    }

    /* =====================================================
       PLAYER MOVEMENT
    ===================================================== */

    function updatePlayer(dt) {
        let dx = 0;
        let dy = 0;

        if (keyDown("w") || keyDown("arrowup")) {
            dy -= 1;
        }

        if (keyDown("s") || keyDown("arrowdown")) {
            dy += 1;
        }

        if (keyDown("a") || keyDown("arrowleft")) {
            dx -= 1;
        }

        if (keyDown("d") || keyDown("arrowright")) {
            dx += 1;
        }

        const moving = dx !== 0 || dy !== 0;

        player.moving = moving;

        if (moving) {
            const len = Math.hypot(dx, dy);

            dx /= len;
            dy /= len;

            if (Math.abs(dx) > Math.abs(dy)) {
                player.facing = dx > 0 ? "right" : "left";
            } else {
                player.facing = dy > 0 ? "down" : "up";
            }
        }

        let currentSpeed = player.speed;

        for (const u of HazardManager.unstable) {
            if (
                player.x > u.x &&
                player.x < u.x + u.w &&
                player.y > u.y &&
                player.y < u.y + u.h
            ) {
                currentSpeed = 125;
                break;
            }
        }

        const moveX = dx * currentSpeed * dt;
        const moveY = dy * currentSpeed * dt;

        resolveAxisMovement(moveX, moveY);

        if (moving) {
            player.walkTime += dt * 8;

            player.stepTimer -= dt;

            if (player.stepTimer <= 0) {
                player.stepTimer = 0.28;
                audio.step();
            }
        } else {
            player.walkTime += dt * 2;
        }
    }

    /* =====================================================
       DAMAGE / STABILITY
    ===================================================== */

    function damagePlayer(amount) {
        if (
            game.state !== "PLAYING" ||
            amount <= 0
        ) {
            return;
        }

        game.stability = clamp(
            game.stability - amount,
            0,
            100
        );

        game.hazardContacts++;

        game.shake = Math.max(
            game.shake,
            amount * 0.8
        );

        ui.stabilityBar.style.width =
            `${game.stability}%`;

        if (game.stability <= 0) {
            loseMission("PLAYER STABILITY DEPLETED");
        }
    }

    /* =====================================================
       SURVIVOR DETECTION
    ===================================================== */

    function getVisibilityFactor() {
        const smokePenalty =
            HazardManager.smokeVisibilityPenalty();

        return clamp(
            1 - smokePenalty,
            0.4,
            1
        );
    }

    function updateSurvivors() {
        for (const s of survivors) {
            if (s.rescued || s.detected) continue;

            const d = dist(
                player.x,
                player.y,
                s.x,
                s.y
            );

            const detectionRadius =
                185 * getVisibilityFactor();

            if (d <= detectionRadius) {
                s.detected = true;
                game.found++;

                addScore(50);

                showToast(
                    `${s.id} ${s.name} — ${s.hint}`
                );

                createDust(s.x, s.y, 8);

                audio.warning();
            }
        }
    }

    /* =====================================================
       SURVIVOR CONDITIONS
    ===================================================== */

    function canRescue(s) {
        if (!s || s.rescued) {
            return false;
        }

        const d = dist(
            player.x,
            player.y,
            s.x,
            s.y
        );

        if (d > player.interactionRadius + s.radius) {
            return false;
        }

        if (s.condition === "debris") {
            const blocked = debris.some(
                d =>
                    d.active &&
                    dist(
                        d.x + d.w / 2,
                        d.y + d.h / 2,
                        s.x,
                        s.y
                    ) < 48
            );

            if (blocked) {
                return false;
            }
        }

        if (
            s.condition === "mechanism" &&
            game.level === 2
        ) {
            if (!s.mechanismActivated) {
                return false;
            }
        }

        return true;
    }

    function findNearbySurvivor() {
        let best = null;
        let bestDistance = Infinity;

        for (const s of survivors) {
            if (!s.detected || s.rescued) continue;

            const d = dist(
                player.x,
                player.y,
                s.x,
                s.y
            );

            if (
                d <= player.interactionRadius + s.radius &&
                d < bestDistance
            ) {
                best = s;
                bestDistance = d;
            }
        }

        return best;
    }

    function updateInteraction(dt) {
        const s = findNearbySurvivor();

        if (!s) {
            resetRescue();
            return;
        }

        if (!canRescue(s)) {
            resetRescue();

            ui.prompt.style.display = "block";
            ui.promptText.textContent =
                getConditionPrompt(s);

            ui.promptKey.style.display = "none";

            return;
        }

        ui.prompt.style.display = "block";
        ui.promptKey.style.display = "inline-grid";

        ui.promptText.textContent =
            "HOLD TO RESCUE";

        if (keyDown("e")) {
            if (!rescueState.active) {
                rescueState.active = true;
                rescueState.survivor = s;
                rescueState.progress = 0;

                game.rescueAttempts++;
            }

            if (
                rescueState.survivor !== s
            ) {
                rescueState.progress = 0;
                rescueState.survivor = s;
            }

            rescueState.progress +=
                dt / s.rescueTime;

            ui.rescueProgress.style.width =
                `${clamp(
                    rescueState.progress * 100,
                    0,
                    100
                )}%`;

            if (rescueState.progress >= 1) {
                rescueSurvivor(s);
            }
        } else {
            rescueState.progress = 0;

            ui.rescueProgress.style.width =
                "0%";
        }
    }

    function getConditionPrompt(s) {
        if (s.condition === "debris") {
            return "CLEAR DEBRIS FIRST";
        }

        if (s.condition === "mechanism") {
            return "ACTIVATE EMERGENCY MECHANISM";
        }

        if (s.condition === "smoke") {
            return "ENTER SMOKE ZONE";
        }

        if (s.condition === "unstable") {
            return "HOLD E IN UNSTABLE ZONE";
        }

        return "HOLD TO RESCUE";
    }

    function rescueSurvivor(s) {
        s.rescued = true;

        game.rescued++;
        game.successfulRescues++;

        game.rescueCombo++;
        game.bestCombo =
            Math.max(
                game.bestCombo,
                game.rescueCombo
            );

        const fastBonus =
            Math.round(
                clamp(
                    game.time / GAME_DURATION,
                    0,
                    1
                ) * 250
            );

        const comboBonus =
            Math.max(
                0,
                (game.rescueCombo - 1) * 75
            );

        addScore(
            500 +
            fastBonus +
            comboBonus
        );

        showToast(
            `SURVIVOR RESCUED — ${s.id} ${s.name}`
        );

        audio.rescue();

        createDust(
            s.x,
            s.y,
            22
        );

        game.shake = Math.max(
            game.shake,
            2
        );

        rescueState.active = false;
        rescueState.progress = 0;
        rescueState.survivor = null;

        ui.prompt.style.display = "none";

        updateObjective();

        if (
            game.rescued ===
            survivors.length
        ) {
            showToast(
                "ALL SURVIVORS ACCOUNTED FOR — EVACUATE"
            );

            setEmergency(
                "ALL SURVIVORS RESCUED — EVACUATE",
                true
            );
        }
    }

    /* =====================================================
       MECHANISM
    ===================================================== */

    function updateMechanism() {
        if (game.level !== 2) return;

        const mechanism = {
            x: 1110,
            y: 300,
            w: 50,
            h: 50
        };

        if (
            player.x > mechanism.x - 45 &&
            player.x < mechanism.x + mechanism.w + 45 &&
            player.y > mechanism.y - 45 &&
            player.y < mechanism.y + mechanism.h + 45
        ) {
            for (const s of survivors) {
                if (s.condition === "mechanism") {
                    if (!s.mechanismActivated) {
                        ui.prompt.style.display = "block";
                        ui.promptKey.style.display = "inline-grid";
                        ui.promptText.textContent =
                            "PRESS E — ACTIVATE";

                        if (keyDown("e")) {
                            s.mechanismActivated = true;

                            showToast(
                                "EMERGENCY ACCESS SYSTEM ACTIVATED"
                            );

                            addScore(100);
                            audio.button();

                            updateObjective();
                        }
                    }
                }
            }
        }
    }

    /* =====================================================
       EXIT
    ===================================================== */

    function isAtExit() {
        return (
            player.x > exitZone.x &&
            player.x < exitZone.x + exitZone.w &&
            player.y > exitZone.y &&
            player.y < exitZone.y + exitZone.h
        );
    }

    function updateExit() {
        if (!isAtExit()) return;

        if (game.rescued < survivors.length) {
            ui.objective.textContent =
                `RESCUE REMAINING SURVIVORS: ${survivors.length - game.rescued}`;

            return;
        }

        if (
            game.state === "PLAYING"
        ) {
            completeMission();
        }
    }

    /* =====================================================
       SCORING
    ===================================================== */

    function addScore(amount) {
        game.score = Math.max(
            0,
            game.score + amount
        );
    }

    /* =====================================================
       OBJECTIVES
    ===================================================== */

    function updateObjective() {
        if (game.rescued < survivors.length) {
            ui.objective.textContent =
                `RESCUE SURVIVORS — ${game.rescued}/${survivors.length}`;

            return;
        }

        ui.objective.textContent =
            "REACH EMERGENCY EVACUATION ZONE";
    }

    /* =====================================================
       TOAST / STATUS
    ===================================================== */

    let toastTimer = 0;

    function showToast(message) {
        ui.toast.textContent = message;
        ui.toast.classList.add("show");

        toastTimer = 2.1;
    }

    function updateToast(dt) {
        if (toastTimer > 0) {
            toastTimer -= dt;

            if (toastTimer <= 0) {
                ui.toast.classList.remove("show");
            }
        }
    }

    function setEmergency(message, warning) {
        ui.emergency.textContent = message;

        ui.emergencyBanner.classList.toggle(
            "warning",
            warning
        );
    }

    /* =====================================================
       TIMER
    ===================================================== */

    function updateTimer(dt) {
        game.time -= dt;
        game.time = Math.max(
            0,
            game.time
        );

        ui.timer.textContent =
            game.time.toFixed(1);

        if (game.time <= 20) {
            ui.timer.classList.add("timerDanger");

            if (Math.floor(game.time) % 5 === 0) {
                setEmergency(
                    `TIME CRITICAL — ${Math.ceil(game.time)} SECONDS REMAINING`,
                    true
                );
            }
        } else {
            ui.timer.classList.remove("timerDanger");
        }

        if (
            game.time <= 30 &&
            game.time > 29.8
        ) {
            showToast("30 SECONDS REMAINING");
            audio.warning();
        }

        if (
            game.time <= 15 &&
            game.time > 14.8
        ) {
            showToast("15 SECONDS — EVACUATE NOW");
            audio.warning();
        }

        if (
            game.time <= 5 &&
            game.time > 4.8
        ) {
            showToast("FINAL 5 SECONDS");
            audio.warning();
        }

        if (game.time <= 0) {
            loseMission("TIME EXPIRED");
        }
    }

    /* =====================================================
       GAME RESET
    ===================================================== */

    function resetMission(level, preserveScore = false) {
        game.level = level;
        game.state = "PLAYING";

        game.time = GAME_DURATION;

        if (!preserveScore) {
            game.score = 0;
        }

        game.levelStartScore = game.score;

        game.stability = 100;

        game.found = 0;
        game.rescued = 0;

        game.hazardsAvoided = 0;
        game.hazardContacts = 0;

        game.rescueAttempts = 0;
        game.successfulRescues = 0;

        game.rescueCombo = 0;
        game.bestCombo = 0;

        game.elapsed = 0;

        game.shake = 0;
        game.flash = 0;

        resetPlayer();
        resetWorld(level);
        createSurvivors(level);

        HazardManager.reset(level);
        earthquake.reset(level);

        resetRescue();

        updateHUD();
        updateObjective();

        setEmergency(
            level === 1
                ? "BUILDING INSTABILITY: LOW"
                : "STRUCTURAL INSTABILITY: ELEVATED",
            false
        );

        showScreen("game");

        audio.unlock();
        audio.button();

        game.lastTime = performance.now();
    }

    /* =====================================================
       HUD
    ===================================================== */

    function updateHUD() {
        ui.level.textContent =
            `LEVEL ${String(game.level).padStart(2, "0")}`;

        ui.score.textContent =
            formatScore(game.score);

        ui.stability.textContent =
            `${Math.round(game.stability)}%`;

        ui.stabilityBar.style.width =
            `${game.stability}%`;

        ui.found.textContent =
            game.found;

        ui.rescued.textContent =
            game.rescued;

        ui.remaining.textContent =
            survivors.length - game.rescued;

        ui.timer.textContent =
            game.time.toFixed(1);

        ui.status.textContent =
            game.state === "PLAYING"
                ? "MISSION ACTIVE"
                : game.state;
    }

    /* =====================================================
       MENU / SCREEN CONTROL
    ===================================================== */

    function hideAllScreens() {
        Object.values(screens).forEach(screen => {
            screen.classList.remove("active");
        });
    }

    function showScreen(name) {
        hideAllScreens();

        if (screens[name]) {
            screens[name].classList.add("active");
        }
    }

    function handlePauseKey() {
        if (
            game.state === "PLAYING"
        ) {
            pauseGame();
        } else if (
            game.state === "PAUSED"
        ) {
            resumeGame();
        }
    }

    function pauseGame() {
        if (game.state !== "PLAYING") {
            return;
        }

        game.state = "PAUSED";

        ui.status.textContent =
            "PAUSED";

        screens.pause.classList.add("active");
        audio.button();
    }

    function resumeGame() {
        if (game.state !== "PAUSED") {
            return;
        }

        game.state = "PLAYING";

        screens.pause.classList.remove("active");

        game.lastTime =
            performance.now();

        audio.button();
    }

    /* =====================================================
       LEVEL TRANSITION
    ===================================================== */

    function startLevelTransition() {
        game.state = "TRANSITION";

        screens.transition.classList.add("active");

        $("transitionEyebrow").textContent =
            "NEW EMERGENCY ALERT";

        $("transitionTitle").textContent =
            "CRITICAL BUILDING COLLAPSE";

        $("transitionMessage").textContent =
            "RESCUE TEAM REQUIRED";

        game.transitionTimer = 3.2;

        audio.warning();
    }

    function updateTransition(dt) {
        game.transitionTimer -= dt;

        if (game.transitionTimer <= 0) {
            screens.transition.classList.remove("active");

            resetMission(2, true);
        }
    }

    /* =====================================================
       MISSION RESULTS
    ===================================================== */

    function calculateEfficiency() {
        if (game.rescueAttempts === 0) {
            return 100;
        }

        return clamp(
            Math.round(
                (game.successfulRescues /
                    game.rescueAttempts) *
                    100
            ),
            0,
            100
        );
    }

    function calculateGrade(win) {
        if (!win) {
            if (
                game.rescued >= survivors.length - 1 &&
                game.stability >= 40
            ) {
                return "C";
            }

            return "D";
        }

        const efficiency =
            calculateEfficiency();

        const timeRatio =
            game.time / GAME_DURATION;

        const score =
            game.score;

        if (
            efficiency >= 90 &&
            timeRatio >= 0.35 &&
            score >= 2200 &&
            game.stability >= 70
        ) {
            return "S";
        }

        if (
            efficiency >= 80 &&
            timeRatio >= 0.22 &&
            score >= 1500 &&
            game.stability >= 50
        ) {
            return "A";
        }

        if (
            efficiency >= 65 &&
            score >= 900 &&
            game.stability >= 35
        ) {
            return "B";
        }

        return "C";
    }

    function showResult(win, reason) {
        game.state =
            win ? "WIN" : "LOSE";

        screens.result.classList.add("active");

        if (win) {
            $("resultEyebrow").textContent =
                "MISSION COMPLETE";

            ui.resultTitle.textContent =
                "MISSION ACCOMPLISHED";

            ui.resultReason.textContent =
                game.level === 1
                    ? "All required survivors recovered. Evacuation route secured."
                    : "All survivors recovered and the emergency zone has been evacuated.";

        } else {
            $("resultEyebrow").textContent =
                "MISSION TERMINATED";

            ui.resultTitle.textContent =
                "MISSION FAILED";

            ui.resultReason.textContent =
                reason;
        }

        ui.resultRescued.textContent =
            `${game.rescued} / ${survivors.length}`;

        ui.resultScore.textContent =
            formatScore(game.score);

        ui.resultTime.textContent =
            `${game.time.toFixed(1)} SEC`;

        ui.resultHazards.textContent =
            String(
                Math.max(
                    0,
                    game.hazardsAvoided
                )
            );

        ui.resultEfficiency.textContent =
            `${calculateEfficiency()}%`;

        ui.resultGrade.textContent =
            calculateGrade(win);

        audio[win ? "rescue" : "warning"]();
    }

    function completeMission() {
        if (
            game.level === 1
        ) {
            addScore(1000);

            game.hazardsAvoided =
                Math.max(
                    0,
                    10 - game.hazardContacts
                );

            game.unlockedLevel2 = true;

            localStorage.setItem(
                "quakeRescueLevel2Unlocked",
                "true"
            );

            showResult(true, "");

            return;
        }

        addScore(1000);

        game.hazardsAvoided =
            Math.max(
                0,
                20 - game.hazardContacts
            );

        showResult(true, "");
    }

    function loseMission(reason) {
        if (
            game.state !== "PLAYING"
        ) {
            return;
        }

        game.time =
            Math.max(
                0,
                game.time
            );

        showResult(false, reason);
    }

    /* =====================================================
       DRAW WORLD
    ===================================================== */

    function drawWorld() {
        ctx.fillStyle =
            COLORS.floor;

        ctx.fillRect(
            0,
            0,
            WORLD.w,
            WORLD.h
        );

        drawFloorPattern();
        drawCracks();
        drawExit();
        drawWalls();
        drawFurniture();
        drawDebris();
        HazardManager.draw();
        drawSurvivors();
        drawMechanism();
        drawPlayer();
        drawParticles();
    }

    function drawFloorPattern() {
        ctx.save();

        ctx.fillStyle =
            "rgba(255,255,255,0.015)";

        const size = 48;

        for (
            let x = 30;
            x < WORLD.w - 30;
            x += size
        ) {
            for (
                let y = 30;
                y < WORLD.h - 30;
                y += size
            ) {
                ctx.fillRect(
                    x,
                    y,
                    size - 1,
                    size - 1
                );
            }
        }

        ctx.restore();
    }

    function drawCracks() {
        ctx.save();

        ctx.strokeStyle =
            "rgba(0,0,0,0.45)";

        for (const c of cracks) {
            ctx.lineWidth =
                c.width;

            ctx.beginPath();

            const x2 =
                c.x +
                Math.cos(c.angle) *
                    c.len;

            const y2 =
                c.y +
                Math.sin(c.angle) *
                    c.len;

            ctx.moveTo(
                c.x,
                c.y
            );

            ctx.lineTo(
                x2,
                y2
            );

            ctx.stroke();

            ctx.beginPath();

            ctx.moveTo(
                c.x + c.len * 0.35,
                c.y + c.len * 0.15
            );

            ctx.lineTo(
                x2 + rand(-5, 5),
                y2 + rand(-5, 5)
            );

            ctx.stroke();
        }

        ctx.restore();
    }

    function drawWalls() {
        ctx.save();

        for (const w of walls) {
            ctx.fillStyle =
                COLORS.wall;

            ctx.fillRect(
                w.x,
                w.y,
                w.w,
                w.h
            );

            ctx.fillStyle =
                "rgba(0,0,0,0.22)";

            ctx.fillRect(
                w.x,
                w.y + w.h - 5,
                w.w,
                5
            );

            ctx.strokeStyle =
                COLORS.wallEdge;

            ctx.lineWidth = 1;

            ctx.strokeRect(
                w.x + 0.5,
                w.y + 0.5,
                w.w - 1,
                w.h - 1
            );
        }

        ctx.restore();
    }

    function drawFurniture() {
        ctx.save();

        for (const f of furniture) {
            ctx.fillStyle =
                f.type === "desk"
                    ? "#3c4448"
                    : "#353d41";

            ctx.fillRect(
                f.x,
                f.y,
                f.w,
                f.h
            );

            ctx.fillStyle =
                "rgba(255,255,255,0.05)";

            ctx.fillRect(
                f.x + 5,
                f.y + 5,
                f.w - 10,
                4
            );

            ctx.strokeStyle =
                "rgba(0,0,0,0.45)";

            ctx.strokeRect(
                f.x,
                f.y,
                f.w,
                f.h
            );

            ctx.fillStyle =
                "#252b2f";

            ctx.fillRect(
                f.x + 8,
                f.y + f.h,
                7,
                7
            );

            ctx.fillRect(
                f.x + f.w - 15,
                f.y + f.h,
                7,
                7
            );
        }

        ctx.restore();
    }

    function drawDebris() {
        ctx.save();

        for (const d of debris) {
            if (!d.active) continue;

            ctx.save();

            ctx.translate(
                d.x + d.w / 2,
                d.y + d.h / 2
            );

            ctx.rotate(d.rot);

            if (d.falling) {
                const pulse =
                    0.5 +
                    Math.sin(
                        game.elapsed * 25
                    ) *
                        0.5;

                ctx.strokeStyle =
                    `rgba(255,70,50,${pulse})`;

                ctx.lineWidth = 3;

                ctx.strokeRect(
                    -d.w / 2 - 5,
                    -d.h / 2 - 5,
                    d.w + 10,
                    d.h + 10
                );
            }

            ctx.fillStyle =
                d.falling
                    ? "#8d6752"
                    : COLORS.debris;

            ctx.fillRect(
                -d.w / 2,
                -d.h / 2,
                d.w,
                d.h
            );

            ctx.fillStyle =
                "rgba(255,255,255,0.08)";

            ctx.fillRect(
                -d.w / 2 + 3,
                -d.h / 2 + 3,
                d.w * 0.45,
                3
            );

            ctx.restore();

            if (d.warning > 0) {
                ctx.save();

                ctx.strokeStyle =
                    "rgba(255,80,60,0.75)";

                ctx.setLineDash([
                    5,
                    4
                ]);

                ctx.strokeRect(
                    d.x - 8,
                    d.y - 8,
                    d.w + 16,
                    d.h + 16
                );

                ctx.fillStyle =
                    "#ff6a5d";

                ctx.font =
                    "bold 8px Arial";

                ctx.fillText(
                    "FALLING",
                    d.x,
                    d.y - 12
                );

                ctx.restore();
            }
        }

        ctx.restore();
    }

    function drawExit() {
        ctx.save();

        const pulse =
            0.5 +
            Math.sin(game.elapsed * 5) *
                0.5;

        ctx.fillStyle =
            `rgba(85,214,139,${0.06 + pulse * 0.04})`;

        ctx.fillRect(
            exitZone.x,
            exitZone.y,
            exitZone.w,
            exitZone.h
        );

        ctx.strokeStyle =
            `rgba(85,214,139,${0.5 + pulse * 0.3})`;

        ctx.lineWidth = 2;

        ctx.strokeRect(
            exitZone.x,
            exitZone.y,
            exitZone.w,
            exitZone.h
        );

        ctx.fillStyle =
            "#55d68b";

        ctx.font =
            "bold 10px Arial";

        ctx.textAlign = "center";

        ctx.fillText(
            "EVAC",
            exitZone.x +
                exitZone.w / 2,
            exitZone.y +
                35
        );

        ctx.font =
            "bold 7px Arial";

        ctx.fillText(
            "ZONE",
            exitZone.x +
                exitZone.w / 2,
            exitZone.y +
                48
        );

        ctx.beginPath();

        ctx.moveTo(
            exitZone.x + 18,
            exitZone.y + 65
        );

        ctx.lineTo(
            exitZone.x + 62,
            exitZone.y + 65
        );

        ctx.stroke();

        ctx.restore();
    }

    /* =====================================================
       SURVIVOR DRAW
    ===================================================== */

    function drawSurvivors() {
        for (const s of survivors) {
            if (s.rescued) {
                drawRescuedMarker(s);
                continue;
            }

            if (!s.detected) {
                continue;
            }

            const pulse =
                0.5 +
                Math.sin(
                    game.elapsed * 5 +
                    s.x
                ) *
                    0.5;

            ctx.save();

            ctx.strokeStyle =
                `rgba(255,159,67,${0.45 + pulse * 0.4})`;

            ctx.lineWidth = 2;

            ctx.beginPath();

            ctx.arc(
                s.x,
                s.y,
                26 + pulse * 5,
                0,
                TAU
            );

            ctx.stroke();

            ctx.fillStyle =
                "#dce8ea";

            ctx.beginPath();

            ctx.arc(
                s.x,
                s.y - 8,
                6,
                0,
                TAU
            );

            ctx.fill();

            ctx.fillStyle =
                "#477f88";

            ctx.fillRect(
                s.x - 7,
                s.y,
                14,
                14
            );

            ctx.fillStyle =
                "#ffb55e";

            ctx.fillRect(
                s.x - 9,
                s.y + 4,
                4,
                10
            );

            ctx.fillRect(
                s.x + 5,
                s.y + 4,
                4,
                10
            );

            ctx.fillStyle =
                "#ff9f43";

            ctx.font =
                "bold 8px Arial";

            ctx.textAlign =
                "center";

            ctx.fillText(
                `${s.id} ${s.name}`,
                s.x,
                s.y - 34
            );

            ctx.restore();
        }
    }

    function drawRescuedMarker(s) {
        ctx.save();

        ctx.strokeStyle =
            "rgba(85,214,139,0.65)";

        ctx.beginPath();

        ctx.arc(
            s.x,
            s.y,
            13,
            0,
            TAU
        );

        ctx.stroke();

        ctx.fillStyle =
            "#55d68b";

        ctx.font =
            "bold 8px Arial";

        ctx.textAlign =
            "center";

        ctx.fillText(
            "✓",
            s.x,
            s.y + 3
        );

        ctx.restore();
    }

    /* =====================================================
       MECHANISM DRAW
    ===================================================== */

    function drawMechanism() {
        if (game.level !== 2) return;

        const x = 1110;
        const y = 300;

        ctx.save();

        const active =
            survivors.some(
                s =>
                    s.condition === "mechanism" &&
                    s.mechanismActivated
            );

        ctx.fillStyle =
            active
                ? "#31583f"
                : "#313c40";

        ctx.fillRect(
            x,
            y,
            50,
            50
        );

        ctx.strokeStyle =
            active
                ? "#55d68b"
                : "#ff9f43";

        ctx.strokeRect(
            x,
            y,
            50,
            50
        );

        ctx.fillStyle =
            active
                ? "#55d68b"
                : "#ff9f43";

        ctx.font =
            "bold 7px Arial";

        ctx.textAlign =
            "center";

        ctx.fillText(
            active
                ? "ONLINE"
                : "ACCESS",
            x + 25,
            y + 29
        );

        ctx.restore();
    }

    /* =====================================================
       PLAYER DRAW
    ===================================================== */

    function drawPlayer() {
        const bob =
            player.moving
                ? Math.sin(
                    player.walkTime * 2
                ) * 1.8
                : Math.sin(
                    game.elapsed * 2
                ) * 0.6;

        ctx.save();

        ctx.translate(
            player.x,
            player.y + bob
        );

        const shadowScale =
            player.moving
                ? 1
                : 1.05;

        ctx.fillStyle =
            "rgba(0,0,0,0.45)";

        ctx.beginPath();

        ctx.ellipse(
            0,
            13,
            13 * shadowScale,
            5,
            0,
            0,
            TAU
        );

        ctx.fill();

        drawFlashlight();

        ctx.fillStyle =
            "#24292b";

        ctx.fillRect(
            -9,
            7,
            7,
            12
        );

        ctx.fillRect(
            2,
            7,
            7,
            12
        );

        ctx.fillStyle =
            "#121619";

        ctx.fillRect(
            -10,
            18,
            8,
            4
        );

        ctx.fillRect(
            2,
            18,
            8,
            4
        );

        ctx.fillStyle =
            "#d56f3e";

        ctx.fillRect(
            -10,
            -4,
            20,
            16
        );

        ctx.fillStyle =
            "#ffb34f";

        ctx.fillRect(
            -9,
            0,
            18,
            2
        );

        ctx.fillStyle =
            "#cbd4d5";

        ctx.fillRect(
            -9,
            -12,
            18,
            9
        );

        ctx.fillStyle =
            "#3e4649";

        ctx.beginPath();

        ctx.arc(
            0,
            -13,
            8,
            0,
            TAU
        );

        ctx.fill();

        ctx.fillStyle =
            "#101619";

        ctx.fillRect(
            -7,
            -15,
            14,
            4
        );

        ctx.fillStyle =
            "#dbe5e6";

        ctx.fillRect(
            -6,
            -14,
            12,
            2
        );

        ctx.fillStyle =
            "#3a4549";

        ctx.fillRect(
            10,
            -2,
            5,
            10
        );

        ctx.strokeStyle =
            "rgba(255,255,255,0.3)";

        ctx.strokeRect(
            -10,
            -4,
            20,
            16
        );

        ctx.restore();
    }

    function drawFlashlight() {
        let angle = 0;

        if (player.facing === "right") {
            angle = 0;
        } else if (player.facing === "left") {
            angle = Math.PI;
        } else if (player.facing === "up") {
            angle = -Math.PI / 2;
        } else {
            angle = Math.PI / 2;
        }

        ctx.save();

        ctx.globalAlpha = 0.12;

        ctx.fillStyle =
            "#fff2ca";

        ctx.beginPath();

        ctx.moveTo(
            0,
            -8
        );

        ctx.arc(
            0,
            -8,
            280,
            angle - 0.38,
            angle + 0.38
        );

        ctx.closePath();

        ctx.fill();

        ctx.restore();
    }

    /* =====================================================
       LIGHTING
    ===================================================== */

    function drawLighting() {
        ctx.save();

        const visibility =
            getVisibilityFactor();

        ctx.fillStyle =
            `rgba(2,5,8,${0.55 + (1 - visibility) * 0.2})`;

        ctx.fillRect(
            camera.x,
            camera.y,
            VIEW.w,
            VIEW.h
        );

        const px =
            player.x -
            camera.x;

        const py =
            player.y -
            camera.y;

        const gradient =
            ctx.createRadialGradient(
                px,
                py,
                20,
                px,
                py,
                310
            );

        gradient.addColorStop(
            0,
            "rgba(255,230,170,0.13)"
        );

        gradient.addColorStop(
            0.55,
            "rgba(255,210,150,0.045)"
        );

        gradient.addColorStop(
            1,
            "rgba(0,0,0,0)"
        );

        ctx.fillStyle =
            gradient;

        ctx.fillRect(
            camera.x,
            camera.y,
            VIEW.w,
            VIEW.h
        );

        ctx.restore();
    }

    /* =====================================================
       WORLD RENDER
    ===================================================== */

    function render() {
        resizeCanvasIfNeeded();

        ctx.setTransform(
            canvas.width / VIEW.w,
            0,
            0,
            canvas.height / VIEW.h,
            0,
            0
        );

        ctx.fillStyle =
            "#080d12";

        ctx.fillRect(
            0,
            0,
            VIEW.w,
            VIEW.h
        );

        let shakeX = 0;
        let shakeY = 0;

        if (game.shake > 0) {
            shakeX =
                rand(
                    -game.shake,
                    game.shake
                );

            shakeY =
                rand(
                    -game.shake,
                    game.shake
                );
        }

        ctx.save();

        ctx.translate(
            -camera.x +
                shakeX,
            -camera.y +
                shakeY
        );

        drawWorld();

        ctx.restore();

        drawLighting();

        drawScreenEffects();

        game.shake =
            Math.max(
                0,
                game.shake * 0.91
            );
    }

    function drawScreenEffects() {
        if (earthquake.phase === "active") {
            const alpha =
                0.03 +
                earthquake.intensity *
                    0.06;

            ctx.fillStyle =
                `rgba(255,100,60,${alpha})`;

            ctx.fillRect(
                0,
                0,
                VIEW.w,
                VIEW.h
            );
        }

        if (game.flash > 0) {
            ctx.fillStyle =
                `rgba(255,255,255,${game.flash})`;

            ctx.fillRect(
                0,
                0,
                VIEW.w,
                VIEW.h
            );

            game.flash *= 0.82;
        }
    }

    /* =====================================================
       CANVAS RESIZE
    ===================================================== */

    let lastCanvasW = 0;
    let lastCanvasH = 0;

    function resizeCanvasIfNeeded() {
        const rect =
            canvas.getBoundingClientRect();

        const dpr =
            Math.min(
                window.devicePixelRatio || 1,
                2
            );

        const w =
            Math.max(
                1,
                Math.floor(
                    rect.width * dpr
                )
            );

        const h =
            Math.max(
                1,
                Math.floor(
                    rect.height * dpr
                )
            );

        if (
            w !== lastCanvasW ||
            h !== lastCanvasH
        ) {
            canvas.width = w;
            canvas.height = h;

            lastCanvasW = w;
            lastCanvasH = h;
        }
    }

    window.addEventListener(
        "resize",
        resizeCanvasIfNeeded
    );

    /* =====================================================
       GAME UPDATE
    ===================================================== */

    function update(dt) {
        if (game.state === "PLAYING") {
            game.elapsed += dt;

            updateTimer(dt);
            updatePlayer(dt);
            updateCamera();

            HazardManager.update(dt);
            earthquake.update(dt);

            updateSurvivors();
            updateMechanism();
            updateInteraction(dt);
            updateExit();

            updateParticles(dt);
            updateToast(dt);

            updateHUD();

            return;
        }

        if (game.state === "TRANSITION") {
            updateTransition(dt);
            updateParticles(dt);
            return;
        }

        if (
            game.state === "MENU" ||
            game.state === "LEVELS" ||
            game.state === "HOWTO"
        ) {
            return;
        }

        if (
            game.state === "PAUSED" ||
            game.state === "WIN" ||
            game.state === "LOSE"
        ) {
            return;
        }
    }

    /* =====================================================
       MAIN LOOP
    ===================================================== */

    function loop(now) {
        let dt =
            (now - game.lastTime) /
            1000;

        game.lastTime =
            now;

        dt = clamp(
            dt,
            0,
            0.05
        );

        update(dt);

        if (
            game.state === "PLAYING" ||
            game.state === "PAUSED" ||
            game.state === "TRANSITION"
        ) {
            render();
        }

        requestAnimationFrame(loop);
    }

    /* =====================================================
       BUTTON EVENTS
    ===================================================== */

    $("playBtn").addEventListener(
        "click",
        () => {
            audio.unlock();
            audio.button();

            resetMission(
                1,
                false
            );
        }
    );

    $("levelSelectBtn").addEventListener(
        "click",
        () => {
            audio.unlock();
            audio.button();

            game.state = "LEVELS";
            showScreen("levels");
        }
    );

    $("howToBtn").addEventListener(
        "click",
        () => {
            audio.unlock();
            audio.button();

            game.state = "HOWTO";
            showScreen("howto");
        }
    );

    $("level1Btn").addEventListener(
        "click",
        () => {
            audio.unlock();
            audio.button();

            resetMission(
                1,
                false
            );
        }
    );

    $("level2Btn").addEventListener(
        "click",
        () => {
            audio.unlock();
            audio.button();

            resetMission(
                2,
                false
            );
        }
    );

    document
        .querySelectorAll("[data-back]")
        .forEach(btn => {
            btn.addEventListener(
                "click",
                () => {
                    audio.button();

                    game.state = "MENU";

                    showScreen("menu");
                }
            );
        });

    $("resumeBtn").addEventListener(
        "click",
        () => {
            resumeGame();
        }
    );

    $("restartBtn").addEventListener(
        "click",
        () => {
            audio.button();

            screens.confirm.classList.add(
                "active"
            );
        }
    );

    $("cancelRestartBtn").addEventListener(
        "click",
        () => {
            screens.confirm.classList.remove(
                "active"
            );

            audio.button();
        }
    );

    $("confirmRestartBtn").addEventListener(
        "click",
        () => {
            screens.confirm.classList.remove(
                "active"
            );

            const level =
                game.level;

            const preserve =
                level === 2 &&
                game.levelStartScore > 0;

            resetMission(
                level,
                preserve
            );

            audio.button();
        }
    );

    $("pauseMenuBtn").addEventListener(
        "click",
        () => {
            screens.pause.classList.remove(
                "active"
            );

            game.state = "MENU";

            showScreen("menu");

            audio.button();
        }
    );

    $("resultRetryBtn").addEventListener(
        "click",
        () => {
            screens.result.classList.remove(
                "active"
            );

            resetMission(
                game.level,
                game.level === 2
            );

            audio.button();
        }
    );

    $("resultMenuBtn").addEventListener(
        "click",
        () => {
            screens.result.classList.remove(
                "active"
            );

            game.state = "MENU";

            showScreen("menu");

            audio.button();
        }
    );

    /* =====================================================
       SAFETY / VISIBILITY
    ===================================================== */

    document.addEventListener(
        "visibilitychange",
        () => {
            if (
                document.hidden &&
                game.state === "PLAYING"
            ) {
                pauseGame();
            }
        }
    );

    window.addEventListener(
        "blur",
        () => {
            if (
                game.state === "PLAYING"
            ) {
                pauseGame();
            }
        }
    );

    /* =====================================================
       STARTUP
    ===================================================== */

    function init() {
        game.state = "MENU";

        showScreen("menu");

        resetWorld(1);
        createSurvivors(1);

        resizeCanvasIfNeeded();

        game.lastTime =
            performance.now();

        requestAnimationFrame(loop);
    }

    init();

})();