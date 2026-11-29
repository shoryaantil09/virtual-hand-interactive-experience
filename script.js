import {
    HandLandmarker,
    FaceLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/+esm";


/* =========================
   DOM ELEMENTS
   ========================= */

const video =
    document.getElementById("video");

const canvas =
    document.getElementById("canvas");

const status =
    document.getElementById("status");

const gestureText =
    document.getElementById("gesture");

const trackingText =
    document.getElementById("tracking");

const pipe =
    document.getElementById("pipe");

const heldEffect =
    document.getElementById("held-effect");

const particles =
    document.getElementById("particles");

const smoke =
    document.getElementById("smoke");

const ctx =
    canvas.getContext("2d");


/* =========================
   HOSE ELEMENTS
   (the hose is drawn as a
   live SVG curve, anchored
   on the hookah at one end
   and following the pipe at
   the other — every frame,
   in every state)
   ========================= */

const cameraContainer =
    document.querySelector(".camera-container");

const hoseConnection =
    document.getElementById("hookah-hose-connection");

const hoseShadowPath =
    document.getElementById("hose-shadow");

const hoseMainPath =
    document.getElementById("hose-main");

const hoseHighlightPath =
    document.getElementById("hose-highlight");


/* =========================
   TRACKERS
   ========================= */

let handLandmarker;
let faceLandmarker;

let lastTimestamp = 0;


/* =========================
   PIPE STATE
   ========================= */

let pipeHeld = false;


/* =========================
   MOUTH STATE
   ========================= */

let wasMouthOpen = false;


/* =========================
   PIPE HOME POSITION
   ========================= */

const pipeHome = {

    left: "25%",

    bottom: "30%"
};


/* =========================
   START
   ========================= */

async function start() {

    try {

        status.textContent =
            "Loading MediaPipe...";


        const vision = await import(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/+esm"
        );


        const {
            HandLandmarker,
            FaceLandmarker,
            FilesetResolver
        } = vision;


        status.textContent =
            "Loading hand + face tracker...";


        const fileset =
            await FilesetResolver.forVisionTasks(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm"
            );


        /* =========================
           HAND LANDMARKER
           ========================= */

        handLandmarker =
            await HandLandmarker.createFromOptions(
                fileset,
                {

                    baseOptions: {

                        modelAssetPath:
                            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
                    },

                    runningMode: "VIDEO",

                    numHands: 1
                }
            );


        /* =========================
           FACE LANDMARKER
           ========================= */

        faceLandmarker =
            await FaceLandmarker.createFromOptions(
                fileset,
                {

                    baseOptions: {

                        modelAssetPath:
                            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
                    },

                    runningMode: "VIDEO",

                    numFaces: 1
                }
            );


        /* =========================
           CAMERA
           ========================= */

        status.textContent =
            "Starting camera...";


        const stream =
            await navigator.mediaDevices.getUserMedia({

                video: true,

                audio: false
            });


        video.srcObject =
            stream;


        await video.play();


        status.textContent =
            "Camera + hand + face tracking ready ✓";


        startTracking();

    }

    catch (error) {

        console.error(
            "PROJECT ERROR:",
            error
        );


        status.textContent =
            "Error: " +
            error.message;
    }
}


/* =========================
   START TRACKING
   ========================= */

function startTracking() {

    requestAnimationFrame(
        trackFrame
    );
}


/* =========================
   MAIN FRAME LOOP
   ========================= */

function trackFrame(timestamp) {

    requestAnimationFrame(
        trackFrame
    );


    updateHoseCurve();


    if (!handLandmarker) return;

    if (!faceLandmarker) return;

    if (video.readyState < 2) return;


    if (
        video.videoWidth === 0 ||
        video.videoHeight === 0
    ) {

        return;
    }


    /* =========================
       CANVAS SIZE
       ========================= */

    if (
        canvas.width !==
        video.videoWidth ||

        canvas.height !==
        video.videoHeight
    ) {

        canvas.width =
            video.videoWidth;

        canvas.height =
            video.videoHeight;
    }


    if (
        timestamp <=
        lastTimestamp
    ) {

        return;
    }


    lastTimestamp =
        timestamp;


    /* =========================
       HAND DETECTION
       ========================= */

    const handResults =
        handLandmarker.detectForVideo(
            video,
            timestamp
        );


    /* =========================
       FACE DETECTION
       ========================= */

    const faceResults =
        faceLandmarker.detectForVideo(
            video,
            timestamp
        );


    /* =========================
       CLEAR HAND CANVAS
       ========================= */

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    /* =========================
       MOUTH POSITION
       ========================= */

    let mouthPosition =
        null;


    let mouthOpen =
        false;


    if (
        faceResults.faceLandmarks &&
        faceResults.faceLandmarks.length > 0
    ) {

        const face =
            faceResults.faceLandmarks[0];


        /*
         * Upper lip
         */

        const mouth =
            face[13];


        mouthPosition = {

            x:
                (1 - mouth.x) *
                canvas.clientWidth,

            y:
                mouth.y *
                canvas.clientHeight
        };


        /*
         * Check whether mouth
         * is open.
         */

        mouthOpen =
            isMouthOpen(face);
    }


    /* =========================
       HAND FOUND
       ========================= */

    if (
        handResults.landmarks &&
        handResults.landmarks.length > 0
    ) {

        trackingText.textContent =
            "Hand detected ✓";


        const landmarks =
            handResults.landmarks[0];


        drawHand(
            landmarks
        );


        const gesture =
            detectGesture(
                landmarks
            );


        gestureText.textContent =
            gesture;


        handlePipe(

            landmarks,

            gesture,

            mouthPosition,

            mouthOpen
        );

    }

    else {

        trackingText.textContent =
            "Searching...";


        gestureText.textContent =
            "Waiting...";
    }
}


/* =========================
   DRAW HAND
   ========================= */

function drawHand(
    landmarks
) {

    /*
     * The skeleton overlay (landmark
     * dots + connector lines) is
     * intentionally not drawn, to keep
     * the camera view clean.
     *
     * `landmarks` is still passed in
     * because gesture detection and
     * pipe/mouth tracking downstream
     * read directly from it — nothing
     * about the tracking pipeline
     * depends on this function drawing
     * anything to the canvas.
     */

    void landmarks;
}


/* =========================
   GESTURE DETECTION
   ========================= */

function detectGesture(
    landmarks
) {

    const thumbTip =
        landmarks[4];


    const indexTip =
        landmarks[8];


    const pinchDistance =
        Math.sqrt(

            Math.pow(
                thumbTip.x -
                indexTip.x,
                2
            )

            +

            Math.pow(
                thumbTip.y -
                indexTip.y,
                2
            )
        );


    if (
        pinchDistance < 0.05
    ) {

        return "PINCH";
    }


    function isFingerExtended(
        tip,
        pip
    ) {

        const wrist =
            landmarks[0];


        const tipDistance =
            Math.sqrt(

                Math.pow(
                    landmarks[tip].x -
                    wrist.x,
                    2
                )

                +

                Math.pow(
                    landmarks[tip].y -
                    wrist.y,
                    2
                )
            );


        const pipDistance =
            Math.sqrt(

                Math.pow(
                    landmarks[pip].x -
                    wrist.x,
                    2
                )

                +

                Math.pow(
                    landmarks[pip].y -
                    wrist.y,
                    2
                )
            );


        return (
            tipDistance >
            pipDistance * 1.15
        );
    }


    const indexExtended =
        isFingerExtended(
            8,
            6
        );


    const middleExtended =
        isFingerExtended(
            12,
            10
        );


    const ringExtended =
        isFingerExtended(
            16,
            14
        );


    const pinkyExtended =
        isFingerExtended(
            20,
            18
        );


    const extendedCount =

        Number(indexExtended) +

        Number(middleExtended) +

        Number(ringExtended) +

        Number(pinkyExtended);


    if (
        indexExtended &&
        !middleExtended &&
        !ringExtended &&
        !pinkyExtended
    ) {

        return "POINT";
    }


    if (
        extendedCount >= 3
    ) {

        return "OPEN";
    }


    if (
        extendedCount === 0
    ) {

        return "FIST";
    }


    return "OTHER";
}


/* =========================
   MOUTH OPEN DETECTION
   ========================= */

function isMouthOpen(
    face
) {

    const upperLip =
        face[13];


    const lowerLip =
        face[14];


    const mouthHeight =
        Math.sqrt(

            Math.pow(
                upperLip.x -
                lowerLip.x,
                2
            )

            +

            Math.pow(
                upperLip.y -
                lowerLip.y,
                2
            )
        );


    /*
     * Lower value = easier
     * to trigger.
     */

    return (
        mouthHeight > 0.025
    );
}


/* =========================
   HOSE CURVE (every frame)
   ========================= */

function updateHoseCurve() {

    if (
        !hoseConnection ||
        !pipe ||
        !cameraContainer
    ) {

        return;
    }


    const containerRect =
        cameraContainer.getBoundingClientRect();


    /*
     * Container isn't laid out
     * yet — skip this frame.
     */

    if (containerRect.width === 0) return;


    const anchorRect =
        hoseConnection.getBoundingClientRect();


    const pipeRect =
        pipe.getBoundingClientRect();


    /*
     * Fixed end: always the
     * hookah's own connection
     * point, in container-
     * relative pixels.
     */

    const ax =
        anchorRect.left +
        anchorRect.width / 2 -
        containerRect.left;

    const ay =
        anchorRect.top +
        anchorRect.height / 2 -
        containerRect.top;


    /*
     * Moving end: wherever the
     * pipe currently IS on
     * screen right now — this
     * is read live, so it's
     * correct whether the pipe
     * is idle, being held, or
     * mid-way through its
     * "return home" transition.
     */

    const mx =
        pipeRect.left +
        pipeRect.width * 0.08 -
        containerRect.left;

    const my =
        pipeRect.top +
        pipeRect.height / 2 -
        containerRect.top;


    const dx = mx - ax;
    const dy = my - ay;

    const distance =
        Math.sqrt(
            dx * dx +
            dy * dy
        );


    /*
     * Natural droop: the more
     * slack there is, the more
     * the hose sags downward
     * between its two ends,
     * capped so it never looks
     * exaggerated.
     */

    const sag =
        Math.min(
            distance * 0.22,
            70
        );


    const c1x = ax + dx * 0.3;
    const c1y = ay + dy * 0.15 + sag * 0.7;

    const c2x = ax + dx * 0.68;
    const c2y = my - sag * 0.2;


    const d =
        `M ${ax.toFixed(1)} ${ay.toFixed(1)} ` +
        `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ` +
        `${c2x.toFixed(1)} ${c2y.toFixed(1)}, ` +
        `${mx.toFixed(1)} ${my.toFixed(1)}`;


    hoseShadowPath.setAttribute("d", d);
    hoseMainPath.setAttribute("d", d);
    hoseHighlightPath.setAttribute("d", d);
}


/* =========================
   PIPE CONTROL
   ========================= */

function handlePipe(

    landmarks,

    gesture,

    mouthPosition,

    mouthOpen

) {

    const handX =

        (1 - landmarks[9].x) *
        canvas.clientWidth;


    const handY =

        landmarks[9].y *
        canvas.clientHeight;


    /* =========================
       GRAB PIPE
       ========================= */

    if (
        gesture === "FIST"
    ) {

        pipeHeld =
            true;


        /*
         * Disable return
         * animation while holding.
         */

        pipe.style.transition =
            "none";


        pipe.style.left =
            (handX + 20) +
            "px";


        pipe.style.top =
            (handY + 10) +
            "px";


        pipe.style.bottom =
            "auto";


        /* =========================
           PIPE ANGLE
           ========================= */

        const wrist =
            landmarks[0];


        const middle =
            landmarks[9];


        const dx =
            middle.x -
            wrist.x;


        const dy =
            middle.y -
            wrist.y;


        const angle =
            Math.atan2(
                dy,
                dx
            ) *
            (180 / Math.PI);


        pipe.style.transform =
            `translate(-50%, -50%)
             rotate(${angle - 90}deg)`;


        /* =========================
           HELD EFFECT
           ========================= */

        heldEffect.style.left =
            handX + "px";


        heldEffect.style.top =
            handY + "px";


        heldEffect.style.opacity =
            "1";


        heldEffect.style.transform =
            "translate(-50%, -50%) scale(1)";


        /* =========================
           HAND PARTICLES
           ========================= */

        particles.style.opacity =
            "1";


        createParticles(
            handX,
            handY
        );


        /* =========================
           MOUTH → SMOKE
           ========================= */

        if (
            mouthPosition &&
            mouthOpen &&
            !wasMouthOpen
        ) {

            createDenseSmoke(

                mouthPosition.x,

                mouthPosition.y
            );
        }


        /*
         * Remember mouth state.
         */

        wasMouthOpen =
            mouthOpen;
    }


    /* =========================
       RELEASE PIPE
       ========================= */

    else if (

        gesture === "OPEN" &&

        pipeHeld

    ) {

        pipeHeld =
            false;


        /*
         * Reset mouth state so
         * the next mouth opening
         * can trigger smoke.
         */

        wasMouthOpen =
            false;


        /* =========================
           HIDE HELD EFFECT
           ========================= */

        heldEffect.style.opacity =
            "0";


        particles.style.opacity =
            "0";


        particles.innerHTML =
            "";


        /* =========================
           RETURN PIPE
           ========================= */

        pipe.style.transition =

            "left 0.65s ease-out, " +

            "top 0.65s ease-out, " +

            "bottom 0.65s ease-out, " +

            "transform 0.65s ease-out";


        pipe.style.left =
            pipeHome.left;


        pipe.style.top =
            "auto";


        pipe.style.bottom =
            pipeHome.bottom;


        pipe.style.transform =
            "translate(0, 0) " +
            "rotate(0deg)";


        setTimeout(() => {

            if (!pipeHeld) {

                pipe.style.transition =

                    "left 0.12s linear, " +

                    "top 0.12s linear, " +

                    "bottom 0.65s ease-out, " +

                    "transform 0.65s ease-out";
            }

        }, 700);
    }


    /*
     * If the hand is doing something
     * other than FIST, keep the
     * mouth state updated.
     */

    else {

        wasMouthOpen =
            mouthOpen;
    }
}


/* =========================
   HAND PARTICLES
   ========================= */

function createParticles(
    x,
    y
) {

    particles.innerHTML =
        "";


    for (
        let i = 0;
        i < 12;
        i++
    ) {

        const particle =
            document.createElement(
                "div"
            );


        particle.className =
            "particle";


        particle.style.left =

            (
                x +
                (Math.random() - 0.5) *
                60
            ) + "px";


        particle.style.top =

            (
                y +
                (Math.random() - 0.5) *
                40
            ) + "px";


        particle.style.animationDelay =

            (
                Math.random() *
                1.5
            ) + "s";


        particles.appendChild(
            particle
        );
    }
}


/* =========================
   DENSE NATURAL SMOKE
   ========================= */

function createDenseSmoke(
    x,
    y
) {

    const smokeCount =
        350;


    for (
        let i = 0;
        i < smokeCount;
        i++
    ) {

        const particle =
            document.createElement(
                "div"
            );


        particle.className =
            "smoke-particle";


        /* =========================
           START POSITION
           ========================= */

        const spread =
            50 +
            Math.random() * 80;


        particle.style.left =

            (
                x +
                (Math.random() - 0.5) *
                spread
            ) + "px";


        particle.style.top =

            (
                y +
                (Math.random() - 0.5) *
                spread
            ) + "px";


        /* =========================
           RANDOM SIZE
           ========================= */

        const size =

            14 +
            Math.random() * 28;


        particle.style.width =
            size + "px";


        particle.style.height =
            size + "px";


        /* =========================
           SIDEWAYS DRIFT
           ========================= */

        particle.style.setProperty(

            "--drift-x",

            (
                (Math.random() - 0.5) *
                200
            ) + "px"
        );


        /* =========================
           RANDOM DURATION
           ========================= */

        particle.style.setProperty(

            "--duration",

            (
                2.2 +
                Math.random() * 1.8
            ) + "s"
        );


        /* =========================
           RANDOM DELAY
           ========================= */

        particle.style.setProperty(

            "--delay",

            (
                Math.random() *
                0.35
            ) + "s"
        );


        smoke.appendChild(
            particle
        );


        setTimeout(() => {

            particle.remove();

        }, 4500);
    }
}


/* =========================
   START PROJECT
   ========================= */

start();