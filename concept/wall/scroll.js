const reel = document.querySelector(".reel");
const stage = document.querySelector(".stage");
const header = document.querySelector(".top");
const intro = document.querySelector(".introduction");
const paths = document.querySelector(".paths");
const passage = document.querySelector("[data-passage]");
const next = document.querySelector("#next");
const archStop = document.querySelector("#arch");
const studyStop = document.querySelector(".study-stop");
const scene = document.querySelector(".scene");
const valley = document.querySelector(".valley");
const towerPlanes = document.querySelector(".tower-planes");
const facade = document.querySelector(".facade");
const middle = document.querySelector(".facade-middle");
const close = document.querySelector(".facade-close");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const settings = new URLSearchParams(location.search);
const useFrames = settings.get("mode") === "archive-frames";
// The camera follows the reference coordinates independently of each texture's resolution.
const facadeBounds = { left: 0, top: 0, right: 1586, bottom: 992 };
const valleyBounds = { left: 0, top: 0, right: 1536, bottom: 1024 };

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from, to, progress) => from + (to - from) * progress;
const ease = (value, from, to) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

let width = 0;
let height = 0;
let span = 0;
let reelTop = 0;
let endZoom = 1;
let progress = 0;
let queued = 0;
let player = null;
let frameProfile = "";
let frameRequest = 0;

function coverScale(bounds) {
  return Math.max(width / (bounds.right - bounds.left), height / (bounds.bottom - bounds.top));
}

function pose(bounds, zoom, focusX, focusY) {
  const scale = coverScale(bounds) * zoom;
  const x = clamp(width / 2 - focusX * scale, width - bounds.right * scale, -bounds.left * scale);
  const y = clamp(height / 2 - focusY * scale, height - bounds.bottom * scale, -bounds.top * scale);
  return [x, y, scale];
}

function place(image, [x, y, scale], left, top, width, height) {
  const scaleX = scale * width / image.naturalWidth;
  const scaleY = scale * height / image.naturalHeight;
  image.style.transform = `translate3d(${x + left * scale}px, ${y + top * scale}px, 0) scale(${scaleX}, ${scaleY})`;
}

function renderScenery() {
  if (player) {
    player.select(progress);
    return;
  }
  const distance = ease(progress, .23, .90);
  const far = pose(valleyBounds, 1 + .05 * distance, mix(765, 847, distance), mix(491, 512, distance));
  place(valley, far, 0, 0, valleyBounds.right, valleyBounds.bottom);
  towerPlanes.hidden = progress >= .84;
  if (towerPlanes.hidden) return;

  const portrait = width / height < 1;
  const approach = ease(progress, .04, .84);
  const aim = ease(progress, .02, .52);
  const nearJamb = ease(progress, .30, .48) * (1 - ease(progress, .49, .70));
  const center = mix(portrait ? 1263 : 793, 1279, aim);

  // Move all three tower textures as one surface, in the original photo's coordinates.
  const near = pose(facadeBounds, endZoom ** approach, center + nearJamb * (portrait ? 17 : 32), mix(496, 431, aim));
  place(facade, near, 0, 0, facadeBounds.right, facadeBounds.bottom);
  place(middle, near, 692, 87, 894, 558);
  place(close, near, 1189, 317, 181, 191);
}

function render() {
  renderScenery();
  const introAlpha = 1 - ease(progress, .045, .21);
  const pathsAlpha = ease(progress, .89, .99);
  stage.style.setProperty("--intro-alpha", introAlpha);
  stage.style.setProperty("--intro-shift", `${(1 - introAlpha) * -34}px`);
  stage.style.setProperty("--paths-alpha", pathsAlpha);
  stage.style.setProperty("--paths-shift", `${(1 - pathsAlpha) * 25}px`);
  intro.inert = introAlpha < .1;
  paths.inert = pathsAlpha < .6;
  paths.style.visibility = pathsAlpha === 0 ? "hidden" : "";
  const passageAlpha = passage ? ease(progress, .17, .26) * (1 - ease(progress, .82, .91)) : 0;
  if (passage) {
    passage.hidden = passageAlpha === 0;
    passage.inert = passageAlpha < .6;
    passage.style.setProperty("--passage-alpha", passageAlpha);
    passage.style.setProperty("--passage-shift", `${(1 - passageAlpha) * 12}px`);
  }
  next.hidden = progress > .85 || passageAlpha > .08;
  next.href = progress < .66 ? "#arch" : "#study";
  header.classList.toggle("is-under-arch", progress > .24 && progress < .78);
  header.classList.toggle("is-over-valley", progress >= .78);
}

function scrollProgress() {
  return span ? clamp((window.scrollY - reelTop) / span) : 0;
}

function measure() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  span = reel.offsetHeight - height;
  reelTop = reel.getBoundingClientRect().top + window.scrollY;
  endZoom = Math.max(width / 54, height / 82) / coverScale(facadeBounds);
  archStop.style.top = `${Math.round(span * .61)}px`;
}

function tick() {
  queued = 0;
  const target = scrollProgress();
  if (target === progress) return;
  progress = target;
  render();
}

function requestTick() {
  if (!queued && reel.classList.contains("moving")) queued = requestAnimationFrame(tick);
}

function syncPosition() {
  if (!reel.classList.contains("moving")) return;
  measure();
  progress = scrollProgress();
  render();
  updateFramePlayer();
}

async function updateFramePlayer() {
  if (!useFrames) return;
  const profile = width / height < 1 ? "mobile" : "desktop";
  if (frameProfile === profile) return;
  frameProfile = profile;
  const request = ++frameRequest;
  try {
    const { loadFrameSequence } = await import("./frame-sequence.js");
    const candidate = await loadFrameSequence("sequence/detail/" + profile, progress);
    if (request !== frameRequest || !reel.classList.contains("moving")) {
      candidate.dispose();
      return;
    }
    player?.dispose();
    player = candidate;
    scene.append(player.canvas);
    render();
  } catch {
    // The layered scene remains live while the frame sequence is unavailable.
  }
}

function applyMotionPreference() {
  const enabled = !reduceMotion.matches;
  reel.classList.toggle("moving", enabled);
  paths.id = enabled ? "paths" : "study";
  studyStop.id = enabled ? "study" : "study-stop";
  if (enabled) {
    syncPosition();
    return;
  }
  cancelAnimationFrame(queued);
  queued = 0;
  frameProfile = "";
  frameRequest++;
  player?.dispose();
  player = null;
  stage.removeAttribute("style");
  header.classList.remove("is-under-arch", "is-over-valley");
  intro.inert = false;
  paths.inert = false;
  paths.style.visibility = "";
  if (passage) {
    passage.hidden = true;
    passage.inert = true;
  }
}

Promise.all([valley, facade, middle, close].map(image => image.decode())).then(() => {
  applyMotionPreference();
  const view = settings.get("view");
  if (view === "arch" || view === "study") document.getElementById(view)?.scrollIntoView();
  else if (location.hash === "#arch" || location.hash === "#study") document.querySelector(location.hash)?.scrollIntoView();
  syncPosition();
  addEventListener("scroll", requestTick, { passive: true });
  addEventListener("resize", syncPosition);
  addEventListener("hashchange", syncPosition);
  reduceMotion.addEventListener("change", applyMotionPreference);
}).catch(() => {
  // The poster and study links remain usable if a scene image cannot load.
});
