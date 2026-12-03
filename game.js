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