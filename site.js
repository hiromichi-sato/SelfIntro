const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const english = document.documentElement.lang === "en";
const labels = {
  play: english ? "Play video" : "映像を再生",
  pause: english ? "Pause video" : "映像を一時停止",
  startSlideshow: english ? "Start slideshow" : "自動送りを開始",
  pauseSlideshow: english ? "Pause slideshow" : "自動送りを停止",
};

const previews = new Map();

function playPreview(video) {
  if (video.dataset.src && !video.hasAttribute("src")) {
    video.src = video.dataset.src;
  }
  video.play().catch(() => {
    // The visitor can use the play button if autoplay is blocked.
  });
}

function updatePreview(video, state) {
  if (!state.visible || reducedMotion.matches) {
    video.pause();
  } else if (state.autoPlay && video.paused && !video.error) {
    playPreview(video);
  }
}

const previewObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const state = previews.get(entry.target);
    state.visible = entry.intersectionRatio >= 0.35;
    updatePreview(entry.target, state);
  }
}, { threshold: 0.35 });

for (const button of document.querySelectorAll("[data-video-control]")) {
  const video = document.getElementById(button.getAttribute("aria-controls"));
  const state = { visible: false, autoPlay: true };
  previews.set(video, state);
  video.addEventListener("playing", () => {
    video.classList.add("is-playing");
    button.textContent = labels.pause;
  });
  video.addEventListener("pause", () => {
    button.textContent = labels.play;
  });
  video.addEventListener("error", () => {
    video.classList.remove("is-playing");
    button.hidden = true;
  });
  button.addEventListener("click", () => {
    state.autoPlay = video.paused;
    if (state.autoPlay) {
      playPreview(video);
    } else {
      video.pause();
    }
  });
  video.controls = false;
  button.hidden = false;
  previewObserver.observe(video);
}

reducedMotion.addEventListener("change", () => {
  for (const [video, state] of previews) {
    updatePreview(video, state);
  }
});

const shipGallery = document.querySelector("#ship-gallery");
if (shipGallery && shipGallery.children.length > 1) {
  const controls = document.querySelector(".carousel-controls");
  const rotation = controls.querySelector("[data-rotate]");
  let rotating = !reducedMotion.matches;
  let inView = false;

  function setRotation(enabled) {
    rotating = enabled;
    rotation.textContent = enabled ? labels.pauseSlideshow : labels.startSlideshow;
  }

  function stepPhoto(direction) {
    const [first, second] = shipGallery.children;
    const step = second.offsetLeft - first.offsetLeft;
    const end = shipGallery.scrollWidth - shipGallery.clientWidth;
    const position = shipGallery.scrollLeft;
    let next = position + direction * step;
    if (direction > 0 && position >= end - 2) next = 0;
    if (direction < 0 && position <= 2) next = end;

    shipGallery.scrollTo({
      left: next,
      behavior: reducedMotion.matches || Math.abs(next - position) > step * 1.5 ? "instant" : "smooth",
    });
  }

  controls.addEventListener("click", (event) => {
    const step = event.target.closest("[data-step]");
    if (step) {
      setRotation(false);
      stepPhoto(Number(step.dataset.step));
    }
  });
  rotation.addEventListener("click", () => setRotation(!rotating));
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) setRotation(false);
  });
  shipGallery.addEventListener("pointerdown", () => setRotation(false));
  shipGallery.addEventListener("focusin", () => setRotation(false));
  const galleryObserver = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.5;
  }, { threshold: 0.5 });
  galleryObserver.observe(shipGallery);

  controls.hidden = false;
  setRotation(rotating);
  setInterval(() => {
    if (rotating && inView && !document.hidden && !shipGallery.matches(":hover")) {
      stepPhoto(1);
    }
  }, 4800);
}
