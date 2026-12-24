/* Cinematic black-hole backdrop.
   The scene is a GPU-composited photo with a CSS-animated astronaut emerging
   from the event horizon. JS only drives a tiny pointer parallax (two CSS
   variables, eased in rAF) on desktop so nothing blocks the main thread. */
(function initBlackHoleScene() {
  const root = document.documentElement;
  const frame = document.getElementById("bhFrame");
  const photo = document.querySelector(".bh-photo-img");
  if (!frame) return;

  // If the backdrop photo cannot load, fall back to the original CSS star sky.
  if (photo) {
    photo.addEventListener("error", () => root.classList.remove("bh-photo"), { once: true });
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reduceMotion || !finePointer) return;

  const MAX_X = 10;
  const MAX_Y = 7;
  let targetX = 0, targetY = 0, curX = 0, curY = 0;
  let rafId = 0;

  function step() {
    rafId = 0;
    curX += (targetX - curX) * 0.12;
    curY += (targetY - curY) * 0.12;
    frame.style.setProperty("--px", curX.toFixed(2) + "px");
    frame.style.setProperty("--py", curY.toFixed(2) + "px");
    if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
      rafId = requestAnimationFrame(step);
    }
  }

  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(step);
  }

  window.addEventListener("pointermove", event => {
    const nx = (event.clientX / window.innerWidth) * 2 - 1;
    const ny = (event.clientY / window.innerHeight) * 2 - 1;
    targetX = -nx * MAX_X;
    targetY = -ny * MAX_Y;
    schedule();
  }, { passive: true });

  function reset() {
    targetX = 0;
    targetY = 0;
    schedule();
  }

  document.addEventListener("mouseleave", reset);
  window.addEventListener("blur", reset);
})();
