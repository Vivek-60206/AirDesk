const TASKS_MODULE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/vision_bundle.mjs";
const TASKS_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const GESTURE_MODEL = "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
const MAX_INFERENCE_WIDTH = 320;
const MAX_INFERENCE_HEIGHT = 240;
const MIN_INFERENCE_INTERVAL_MS = 28;

// Compact ergonomic active zone (palm center) so small hand movements reach
// every corner and the taskbar without leaving the camera frame.
const ACTIVE_AREA = {
  left: 0.26,
  right: 0.74,
  top: 0.22,
  bottom: 0.68,
};

const PINCH_START_RATIO = 0.45;
const PINCH_RELEASE_RATIO = 0.60;

class OneEuroFilter {
  constructor(minCutoff = 2.4, beta = 0.45, derivativeCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.derivativeCutoff = derivativeCutoff;
    this.prevValue = null;
    this.prevDerivative = 0;
    this.prevTime = null;
  }

  static alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  update(value, timestampSec) {
    if (this.prevValue === null || this.prevTime === null) {
      this.prevValue = value;
      this.prevTime = timestampSec;
      return value;
    }
    const dt = Math.max(timestampSec - this.prevTime, 0.001);
    const derivative = (value - this.prevValue) / dt;
    const dAlpha = OneEuroFilter.alpha(this.derivativeCutoff, dt);
    const filteredDerivative = dAlpha * derivative + (1 - dAlpha) * this.prevDerivative;
    const cutoff = this.minCutoff + this.beta * Math.abs(filteredDerivative);
    const vAlpha = OneEuroFilter.alpha(cutoff, dt);
    const filtered = vAlpha * value + (1 - vAlpha) * this.prevValue;
    this.prevValue = filtered;
    this.prevDerivative = filteredDerivative;
    this.prevTime = timestampSec;
    return filtered;
  }

  reset() {
    this.prevValue = null;
    this.prevDerivative = 0;
    this.prevTime = null;
  }
}

const video = document.querySelector("#camera-video");
const canvas = document.querySelector("#landmark-canvas");
const context = canvas.getContext("2d");
const inferenceCanvas = document.createElement("canvas");
const inferenceContext = inferenceCanvas.getContext("2d", { alpha: false });
const cameraFrame = document.querySelector("#camera-frame");
const startButton = document.querySelector("#camera-start");
const stopButton = document.querySelector("#camera-stop");
const cameraNote = document.querySelector("#camera-note");
const stateBadge = document.querySelector("#demo-state");
const stateText = document.querySelector("#demo-state-text");
const gestureName = document.querySelector("#gesture-name");
const gestureConfidence = document.querySelector("#gesture-confidence");
const clickCount = document.querySelector("#gesture-click-count");
const playground = document.querySelector("#gesture-playground");
const cursor = document.querySelector("#playground-cursor");
const cursorLabel = document.querySelector("#playground-cursor-label");
const coordinates = document.querySelector("#playground-coordinates");
const desktopWindow = document.querySelector("#desktop-window");
const desktopWindowTitle = document.querySelector("#desktop-window-title");
const desktopWindowContent = document.querySelector("#desktop-window-content");
const desktopTaskbarStatus = document.querySelector("#desktop-taskbar-status");
const desktopIcons = document.querySelector(".desktop-icons");

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const filterX = new OneEuroFilter();
const filterY = new OneEuroFilter();

let activeStream = null;
let recognizer = null;
let animationFrame = 0;
let sessionId = 0;
let lastInferenceAt = 0;
let previousVideoTime = -1;
let pinchActive = false;
let previousPinch = false;
let lockedPosition = null;
let lastCursorPos = null;
let hoveredTarget = null;
let lastVolumeGestureAt = 0;
let totalClicks = 0;
let demoVolume = 6;

function setStatus(state, message) {
  stateBadge.dataset.state = state;
  stateText.textContent = message;
}

function resetTrackingState() {
  filterX.reset();
  filterY.reset();
  pinchActive = false;
  previousPinch = false;
  lockedPosition = null;
  lastCursorPos = null;
  if (hoveredTarget) {
    hoveredTarget.classList.remove("gesture-hover");
    hoveredTarget = null;
  }
}

function drawLandmarks(handLandmarks) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!handLandmarks) return;

  context.lineWidth = Math.max(2, canvas.width / 220);
  context.strokeStyle = "rgba(203, 182, 139, .86)";
  context.fillStyle = "#f1d89f";
  for (const [start, end] of HAND_CONNECTIONS) {
    context.beginPath();
    context.moveTo(handLandmarks[start].x * canvas.width, handLandmarks[start].y * canvas.height);
    context.lineTo(handLandmarks[end].x * canvas.width, handLandmarks[end].y * canvas.height);
    context.stroke();
  }

  const radius = Math.max(2, canvas.width / 110);
  for (const point of handLandmarks) {
    context.beginPath();
    context.arc(point.x * canvas.width, point.y * canvas.height, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function getPalmAnchor(handLandmarks) {
  const palmIndices = [0, 5, 9, 13, 17];
  let sumX = 0;
  let sumY = 0;
  for (const idx of palmIndices) {
    sumX += handLandmarks[idx].x;
    sumY += handLandmarks[idx].y;
  }
  return {
    x: 1 - sumX / palmIndices.length,
    y: sumY / palmIndices.length,
  };
}

function mapActiveZone(anchor, timestampSec) {
  const rawX = (anchor.x - ACTIVE_AREA.left) / (ACTIVE_AREA.right - ACTIVE_AREA.left);
  const rawY = (anchor.y - ACTIVE_AREA.top) / (ACTIVE_AREA.bottom - ACTIVE_AREA.top);
  const clampedX = Math.max(0.01, Math.min(0.99, rawX));
  const clampedY = Math.max(0.01, Math.min(0.99, rawY));
  return {
    x: Math.max(0.01, Math.min(0.99, filterX.update(clampedX, timestampSec))),
    y: Math.max(0.01, Math.min(0.99, filterY.update(clampedY, timestampSec))),
  };
}

function detectPinch(handLandmarks) {
  const w = inferenceCanvas.width || 320;
  const h = inferenceCanvas.height || 240;
  const palmWidth = Math.hypot(
    (handLandmarks[5].x - handLandmarks[17].x) * w,
    (handLandmarks[5].y - handLandmarks[17].y) * h,
  );
  if (palmWidth <= 1) return false;
  const tipDist = Math.hypot(
    (handLandmarks[4].x - handLandmarks[8].x) * w,
    (handLandmarks[4].y - handLandmarks[8].y) * h,
  );
  const ratio = tipDist / palmWidth;
  if (!pinchActive && ratio < PINCH_START_RATIO) {
    pinchActive = true;
  } else if (pinchActive && ratio > PINCH_RELEASE_RATIO) {
    pinchActive = false;
  }
  return pinchActive;
}

function findPlaygroundTarget(x, y) {
  const bounds = playground.getBoundingClientRect();
  const screenX = bounds.left + x * bounds.width;
  const screenY = bounds.top + y * bounds.height;
  const element = document.elementFromPoint(screenX, screenY);
  const target = element?.closest("[data-gesture-target]");
  return target && playground.contains(target) ? target : null;
}

function updatePlayground(handLandmarks, pinching, nowMs) {
  let pos;
  if (pinching) {
    if (!previousPinch) {
      lockedPosition = lastCursorPos || mapActiveZone(getPalmAnchor(handLandmarks), nowMs / 1000);
    }
    pos = lockedPosition;
  } else {
    lockedPosition = null;
    pos = mapActiveZone(getPalmAnchor(handLandmarks), nowMs / 1000);
  }
  lastCursorPos = pos;

  cursor.style.left = `${pos.x * 100}%`;
  cursor.style.top = `${pos.y * 100}%`;
  cursor.classList.add("visible");
  cursor.classList.toggle("pinch", pinching);
  cursorLabel.textContent = pinching ? "PINCH" : "VIRTUAL CURSOR";
  coordinates.textContent = `X ${Math.round(pos.x * 100)} / Y ${Math.round(pos.y * 100)}`;

  const target = findPlaygroundTarget(pos.x, pos.y);
  if (hoveredTarget && hoveredTarget !== target) {
    hoveredTarget.classList.remove("gesture-hover");
  }
  if (target) {
    target.classList.add("gesture-hover");
  }
  hoveredTarget = target;

  if (pinching && !previousPinch && target) {
    target.click();
  }
  previousPinch = pinching;
}

function handleGestureShortcut(category, nowMs) {
  if (!category || category.score < 0.6) return;
  if (nowMs - lastVolumeGestureAt < 500) return;
  if (category.categoryName === "Thumb_Up") {
    lastVolumeGestureAt = nowMs;
    demoVolume = Math.min(10, demoVolume + 1);
    const level = document.querySelector("#demo-volume-level");
    if (level) level.textContent = String(demoVolume);
    desktopTaskbarStatus.textContent = `Volume ${demoVolume}/10`;
  } else if (category.categoryName === "Thumb_Down") {
    lastVolumeGestureAt = nowMs;
    demoVolume = Math.max(0, demoVolume - 1);
    const level = document.querySelector("#demo-volume-level");
    if (level) level.textContent = String(demoVolume);
    desktopTaskbarStatus.textContent = `Volume ${demoVolume}/10`;
  }
}

function renderResult(result, nowMs) {
  const hand = result.landmarks?.[0];
  if (!hand) {
    drawLandmarks(null);
    cursor.classList.remove("visible", "pinch");
    cursorLabel.textContent = "VIRTUAL CURSOR";
    coordinates.textContent = "X — / Y —";
    gestureName.textContent = "No hand";
    gestureConfidence.textContent = "—";
    resetTrackingState();
    return;
  }

  drawLandmarks(hand);
  const category = result.gestures?.[0]?.[0];
  gestureName.textContent = category?.categoryName?.replaceAll("_", " ") || "Hand detected";
  gestureConfidence.textContent = category ? `${Math.round(category.score * 100)}%` : "—";

  const pinching = detectPinch(hand);
  if (!pinching) {
    handleGestureShortcut(category, nowMs);
  }
  updatePlayground(hand, pinching, nowMs);
}

function processFrame(now) {
  if (!recognizer || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    animationFrame = requestAnimationFrame(processFrame);
    return;
  }

  if (video.currentTime !== previousVideoTime && now - lastInferenceAt >= MIN_INFERENCE_INTERVAL_MS) {
    previousVideoTime = video.currentTime;
    lastInferenceAt = now;
    try {
      inferenceContext.drawImage(video, 0, 0, inferenceCanvas.width, inferenceCanvas.height);
      renderResult(recognizer.recognizeForVideo(inferenceCanvas, Math.round(now)), now);
    } catch (error) {
      const message = `Gesture tracking stopped: ${error.message || "the camera frame could not be processed."}`;
      stopDemo();
      setStatus("error", "Tracking stopped");
      cameraNote.textContent = message;
      return;
    }
  }

  animationFrame = requestAnimationFrame(processFrame);
}

function releaseResources() {
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  if (recognizer) {
    try {
      recognizer.close();
    } catch {
      // Always release the camera even if the runtime fails during shutdown.
    } finally {
      recognizer = null;
    }
  }
  if (activeStream) {
    activeStream.getTracks().forEach((track) => track.stop());
    activeStream = null;
  }
  video.srcObject = null;
  cameraFrame.classList.remove("active");
  context.clearRect(0, 0, canvas.width, canvas.height);
  cursor.classList.remove("visible", "pinch");
  resetTrackingState();
  previousVideoTime = -1;
}

function stopDemo() {
  sessionId += 1;
  releaseResources();
  startButton.disabled = false;
  stopButton.disabled = true;
  setStatus("idle", "Camera off");
  cameraNote.textContent = "Camera off. Start again whenever you’re ready.";
  gestureName.textContent = "Waiting";
  gestureConfidence.textContent = "—";
  coordinates.textContent = "X — / Y —";
  cursorLabel.textContent = "VIRTUAL CURSOR";
}

function describeCameraError(error) {
  if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
    return "Camera permission was denied. Allow camera access in your browser settings, then try again.";
  }
  if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
    return "No camera was found. Connect a camera and try again.";
  }
  if (!window.isSecureContext) {
    return "Camera access needs HTTPS or localhost. Open the GitHub Pages site or run the local server instructions.";
  }
  return `Could not start the camera demo: ${error?.message || "check your camera and network connection."}`;
}

async function startDemo() {
  const requestId = ++sessionId;
  startButton.disabled = true;
  setStatus("loading", "Starting camera & model");
  cameraNote.textContent = "Initializing camera and loading on-device gesture model in parallel...";

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("This browser does not provide camera access. Use a current browser over HTTPS.");
    }

    const streamPromise = navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 30 },
        facingMode: { ideal: "user" },
      },
    });
    const visionPromise = import(TASKS_MODULE).then(async ({ FilesetResolver, GestureRecognizer }) => {
      const vision = await FilesetResolver.forVisionTasks(TASKS_WASM);
      return { vision, GestureRecognizer };
    });

    const stream = await streamPromise;
    if (requestId !== sessionId) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    activeStream = stream;
    video.srcObject = stream;
    await video.play();
    cameraFrame.classList.add("active");
    stopButton.disabled = false;
    setStatus("loading", "Loading gesture model");

    const { vision, GestureRecognizer } = await visionPromise;
    if (requestId !== sessionId) return;
    const recognizerOptions = {
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    };
    let task;
    let usedCpuFallback = false;
    try {
      task = await GestureRecognizer.createFromOptions(vision, {
        ...recognizerOptions,
        baseOptions: { modelAssetPath: GESTURE_MODEL, delegate: "GPU" },
      });
    } catch {
      if (requestId !== sessionId) return;
      usedCpuFallback = true;
      cameraNote.textContent = "GPU acceleration isn’t available here. Loading the model on your CPU instead.";
      task = await GestureRecognizer.createFromOptions(vision, {
        ...recognizerOptions,
        baseOptions: { modelAssetPath: GESTURE_MODEL },
      });
    }
    if (requestId !== sessionId) {
      task.close();
      return;
    }

    recognizer = task;
    const sourceWidth = video.videoWidth || MAX_INFERENCE_WIDTH;
    const sourceHeight = video.videoHeight || MAX_INFERENCE_HEIGHT;
    const scale = Math.min(
      MAX_INFERENCE_WIDTH / sourceWidth,
      MAX_INFERENCE_HEIGHT / sourceHeight,
      1,
    );
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));
    inferenceCanvas.width = width;
    inferenceCanvas.height = height;
    canvas.width = width;
    canvas.height = height;
    cameraFrame.classList.add("active");
    startButton.disabled = true;
    stopButton.disabled = false;
    setStatus("active", "Tracking on device");
    cameraNote.textContent = usedCpuFallback
      ? "Using CPU inference. Small hand movements reach the entire workspace—pinch to click."
      : "Small hand movements reach the entire workspace. Hover any app or taskbar icon and pinch to click.";
    lastInferenceAt = 0;
    animationFrame = requestAnimationFrame(processFrame);
  } catch (error) {
    if (requestId !== sessionId) return;
    releaseResources();
    startButton.disabled = false;
    stopButton.disabled = true;
    setStatus("error", "Demo unavailable");
    cameraNote.textContent = describeCameraError(error);
  }
}

function openDesktopWindow(name) {
  const panels = {
    notes: {
      title: "Notes",
      content: '<p class="desktop-window-message">Welcome to AirDesk. This note stays in the demo workspace.</p><button type="button" data-gesture-target data-desktop-action="save">Save note</button>',
    },
    files: {
      title: "Files",
      content: '<p class="desktop-window-message">This PC<br>Documents&nbsp; · &nbsp;Pictures&nbsp; · &nbsp;Welcome.txt</p><button type="button" data-gesture-target data-desktop-action="file">Open Welcome.txt</button>',
    },
    settings: {
      title: "Quick settings",
      content: `<p>Demo volume: <strong id="demo-volume-level">${demoVolume}</strong></p><div><button type="button" data-gesture-target data-desktop-action="volume-down">Volume −</button> <button type="button" data-gesture-target data-desktop-action="volume-up">Volume +</button></div>`,
    },
  };
  const panel = panels[name];
  if (!panel) return;
  desktopWindowTitle.querySelector("strong").textContent = panel.title;
  desktopWindowContent.innerHTML = panel.content;
  desktopWindow.hidden = false;
  desktopTaskbarStatus.textContent = `${panel.title} open`;
}

function handleDesktopAction(target) {
  const { desktopAction: action, window: windowName } = target.dataset;
  if (action === "open") openDesktopWindow(windowName);
  if (action === "close") {
    desktopWindow.hidden = true;
    desktopTaskbarStatus.textContent = "Ready";
  }
  if (action === "start") {
    desktopIcons.hidden = !desktopIcons.hidden;
    desktopTaskbarStatus.textContent = desktopIcons.hidden ? "Start menu closed" : "Choose an app";
  }
  if (action === "save" || action === "file") {
    const message = desktopWindowContent.querySelector(".desktop-window-message");
    if (message) message.textContent = action === "save" ? "Saved in this demo session." : "Welcome to AirDesk — a gesture-controlled desktop experience.";
    desktopTaskbarStatus.textContent = action === "save" ? "Note saved" : "Welcome.txt open";
  }
  if (action === "volume-up" || action === "volume-down") {
    demoVolume = Math.max(0, Math.min(10, demoVolume + (action === "volume-up" ? 1 : -1)));
    const level = document.querySelector("#demo-volume-level");
    if (level) level.textContent = String(demoVolume);
    desktopTaskbarStatus.textContent = `Demo volume ${demoVolume}`;
  }
}

startButton.addEventListener("click", startDemo);
stopButton.addEventListener("click", stopDemo);
playground.addEventListener("click", (event) => {
  const target = event.target.closest("[data-gesture-target]");
  if (!target || !playground.contains(target)) return;
  totalClicks += 1;
  clickCount.textContent = String(totalClicks);
  handleDesktopAction(target);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && activeStream) stopDemo();
});
window.addEventListener("pagehide", stopDemo);

if (!window.isSecureContext) {
  cameraNote.textContent = "Camera access needs HTTPS or localhost. Open the GitHub Pages site or run the local server instructions.";
}
