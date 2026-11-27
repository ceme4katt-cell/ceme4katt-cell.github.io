const walk = document.querySelector(".walk");
const screen = walk.querySelector(".walk-screen");
const opening = walk.querySelector(".walk-opening");
const film = walk.querySelector(".walk-film");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const sourceFrameCount = Number(film.dataset.frameCount);
const campusPacing = film.dataset.pacing === "campus";
const frameFiles = Number.isInteger(sourceFrameCount) && sourceFrameCount > 1
  ? Array.from({ length: sourceFrameCount }, (_, index) => index)
  : [];
if (campusPacing) frameFiles.splice(57, 3); // Three frames dissolve the crowd into view mid-step.
const frameCount = frameFiles.length;
const buffer = new Map();
const lookahead = 16;
const lookbehind = 5;
const clamp = (number, min, max) => Math.min(max, Math.max(min, number));
const context = frameCount > 1 ? film.getContext("2d", { alpha: false }) : null;
let queuedRender = 0;
let requestedFrame = -1;
let displayedFrame = -1;
let direction = 1;

function scheduleRender() {
  if (!queuedRender) queuedRender = requestAnimationFrame(render);
}

function prepareFrame(index) {
  if (buffer.has(index)) return;

  const image = new Image();
  const frame = { image, ready: false };
  buffer.set(index, frame);
  image.src = `${film.dataset.sequence}/${String(frameFiles[index]).padStart(4, "0")}.webp`;
  image.decode().then(() => {
    if (buffer.get(index) !== frame) return;
    frame.ready = true;
    scheduleRender();
  }).catch(() => {
    if (buffer.get(index) === frame) buffer.delete(index);
  });
}

function bufferAround(index) {
  const start = Math.max(0, index - (direction > 0 ? lookbehind : lookahead));
  const end = Math.min(frameCount - 1, index + (direction > 0 ? lookahead : lookbehind));

  for (const [cachedIndex, frame] of buffer) {
    if (cachedIndex >= start && cachedIndex <= end) continue;
    buffer.delete(cachedIndex);
    if (!frame.ready) frame.image.removeAttribute("src");
  }

  for (let distance = 0; distance <= lookahead; distance++) {
    const ahead = index + distance * direction;
    const behind = index - distance * direction;
    if (ahead >= start && ahead <= end) prepareFrame(ahead);
    if (behind >= start && behind <= end) prepareFrame(behind);
  }
}

function frameAt(progress) {
  if (!campusPacing) return Math.round(progress * (frameCount - 1));

  // Give the camera's faster move toward the doors more scroll distance.
  const approachStart = .43;
  const approachEnd = .69;
  const first = 80;
  const last = 110;
  if (progress < approachStart) return Math.round(first * progress / approachStart);
  if (progress < approachEnd) {
    const approach = (progress - approachStart) / (approachEnd - approachStart);
    return Math.round(first + (last - first) * approach);
  }
  const entrance = (progress - approachEnd) / (1 - approachEnd);
  return Math.round(last + (frameCount - 1 - last) * entrance);
}

function render() {
  queuedRender = 0;
  if (!walk.classList.contains("is-scrollable")) return;

  const scrollSpan = walk.offsetHeight - screen.offsetHeight;
  const progress = scrollSpan > 0 ? clamp(-walk.getBoundingClientRect().top / scrollSpan, 0, 1) : 0;
  const index = frameAt(progress);

  if (index !== requestedFrame) {
    direction = index > requestedFrame ? 1 : -1;
    requestedFrame = index;
    bufferAround(index);
  }

  // A late frame can leave the current image on screen, but must never step back.
  const minimum = Math.min(index, displayedFrame);
  const maximum = Math.max(index, displayedFrame);
  for (let candidate = index; candidate >= minimum && candidate <= maximum; candidate -= direction) {
    const frame = buffer.get(candidate);
    if (candidate === displayedFrame || !frame?.ready) continue;
    context.drawImage(frame.image, 0, 0, film.width, film.height);
    displayedFrame = candidate;
    film.classList.add("is-visible");
    break;
  }

  const openingOpacity = clamp(1 - progress / 0.16, 0, 1);
  walk.style.setProperty("--progress", progress);
  if (campusPacing) {
    // The student moves toward the left door as the camera closes in.
    const pan = clamp((progress - .40) / .34, 0, 1);
    walk.style.setProperty("--walk-focus", `${66 - 27 * pan * pan * (3 - 2 * pan)}%`);
  }
  opening.style.setProperty("--opening-opacity", openingOpacity);
  opening.classList.toggle("is-hidden", openingOpacity === 0);
}

function applyMotionPreference() {
  const enabled = Boolean(context) && !motionPreference.matches;
  walk.classList.toggle("is-scrollable", enabled);
  if (enabled) {
    scheduleRender();
    return;
  }

  buffer.clear();
  requestedFrame = -1;
  displayedFrame = -1;
  film.classList.remove("is-visible");
  opening.classList.remove("is-hidden");
  walk.style.removeProperty("--progress");
  walk.style.removeProperty("--walk-focus");
  opening.style.removeProperty("--opening-opacity");
}

addEventListener("scroll", scheduleRender, { passive: true });
addEventListener("resize", scheduleRender);
motionPreference.addEventListener("change", applyMotionPreference);
applyMotionPreference();
