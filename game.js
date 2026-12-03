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