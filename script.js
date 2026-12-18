const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-nav");

menuButton.addEventListener("click", () => {
  const isExpanded = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isExpanded));
  menuButton.querySelector(".sr-only").textContent = isExpanded ? "Open menu" : "Close menu";
  navigation.classList.toggle("is-open", !isExpanded);
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.querySelector(".sr-only").textContent = "Open menu";
    navigation.classList.remove("is-open");
  }
});

document.querySelector("#year").textContent = new Date().getFullYear();

const tourVideos = document.querySelectorAll(".tour-video-media video");
const soundtrack = document.querySelector("#tour-soundtrack");
const soundtrackStatus = document.querySelector("#tour-music-status");
const videoAudioGains = new WeakMap();
let videoAudioContext = null;
let activeTourVideo = null;
soundtrack.volume = 0.6;
soundtrack.muted = false;

function routeVideoAudioSilently(video) {
  if (videoAudioGains.has(video)) return true;

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    video.muted = true;
    soundtrackStatus.textContent = "This browser cannot mix audio; the original video sound remains muted.";
    return false;
  }

  try {
    videoAudioContext ||= new AudioContextConstructor();
    const source = videoAudioContext.createMediaElementSource(video);
    const silentGain = videoAudioContext.createGain();
    // Keep the clip's original audio silent while its native volume controls drive the soundtrack.
    silentGain.gain.value = 0;
    source.connect(silentGain);
    silentGain.connect(videoAudioContext.destination);
    videoAudioGains.set(video, silentGain);
    video.defaultMuted = false;
    video.removeAttribute("muted");
    video.volume = soundtrack.volume;
    video.muted = soundtrack.muted;
    return true;
  } catch (error) {
    video.muted = true;
    console.error("Could not silence the original tour video audio.", error);
    soundtrackStatus.textContent = "Could not route video audio; the original sound remains muted.";
    return false;
  }
}

function syncSoundtrackToVideo(video) {
  if (!videoAudioGains.has(video)) {
    if (!video.muted) video.muted = true;
    return;
  }
  soundtrack.volume = video.volume;
  soundtrack.muted = video.muted;
  tourVideos.forEach((otherVideo) => {
    if (otherVideo === video || !videoAudioGains.has(otherVideo)) return;
    otherVideo.volume = soundtrack.volume;
    otherVideo.muted = soundtrack.muted;
  });
  if (activeTourVideo === video && !video.paused) {
    soundtrackStatus.textContent = soundtrack.muted || soundtrack.volume === 0
      ? "Soundtrack muted · video continues playing"
      : `Soundtrack playing · volume ${Math.round(soundtrack.volume * 100)}%`;
  }
}

function startSoundtrackWithVideo(video) {
  if (!routeVideoAudioSilently(video)) return;

  const previousVideo = activeTourVideo;
  const isNewVideo = previousVideo !== video;
  if (previousVideo && isNewVideo && !previousVideo.paused) {
    activeTourVideo = null;
    previousVideo.pause();
  }
  activeTourVideo = video;

  if ((isNewVideo || soundtrack.paused) && Number.isFinite(soundtrack.duration) && soundtrack.duration > 0) {
    soundtrack.currentTime = video.currentTime % soundtrack.duration;
  }
  syncSoundtrackToVideo(video);
  if (videoAudioContext.state === "suspended") {
    videoAudioContext.resume().catch((error) => {
      console.error("Could not resume the resort audio context.", error);
    });
  }
  if (soundtrack.paused) {
    soundtrack.play().catch((error) => {
      console.error("Could not start the resort soundtrack with the video.", error);
      soundtrackStatus.textContent = "The soundtrack could not start; the video remains muted.";
    });
  }
}

tourVideos.forEach((video) => {
  video.muted = true;
  video.volume = soundtrack.volume;
  video.addEventListener("play", () => startSoundtrackWithVideo(video));
  video.addEventListener("pause", () => {
    if (activeTourVideo !== video) return;
    soundtrack.pause();
    soundtrackStatus.textContent = "Soundtrack paused with video";
  });
  video.addEventListener("ended", () => {
    if (activeTourVideo !== video) return;
    soundtrack.pause();
    activeTourVideo = null;
    soundtrackStatus.textContent = "Soundtrack ready · play any tour video";
  });
  video.addEventListener("seeked", () => {
    if (activeTourVideo !== video || !Number.isFinite(soundtrack.duration) || soundtrack.duration <= 0) return;
    soundtrack.currentTime = video.currentTime % soundtrack.duration;
  });
  video.addEventListener("volumechange", () => {
    if (!videoAudioGains.has(video)) {
      if (!video.muted) video.muted = true;
      return;
    }
    if (Math.abs(video.volume - soundtrack.volume) < 0.001 && video.muted === soundtrack.muted) return;
    syncSoundtrackToVideo(video);
  });
});

soundtrack.addEventListener("error", () => {
  console.error("The resort soundtrack could not be loaded.", soundtrack.error);
  soundtrackStatus.textContent = "The soundtrack could not load; the video remains muted.";
});

soundtrack.addEventListener("play", () => {
  if (activeTourVideo && !activeTourVideo.muted) {
    soundtrackStatus.textContent = `Soundtrack playing · volume ${Math.round(soundtrack.volume * 100)}%`;
  }
});

soundtrack.addEventListener("pause", () => {
  if (activeTourVideo && !activeTourVideo.paused) {
    soundtrackStatus.textContent = "Soundtrack paused · video continues playing";
  }
});

const entranceScene = document.querySelector("#top");
const entranceStage = entranceScene.querySelector(".hero-stage");
const transitionCopy = entranceScene.querySelector(".hero-transition-copy");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!reduceMotion.matches) {
  entranceStage.classList.add("is-entering");
  window.setTimeout(() => entranceStage.classList.remove("is-entering"), 1800);
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(start, end, value) {
  const progress = clamp((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
}

function updateEntranceScene() {
  const stageStyle = getComputedStyle(entranceStage);
  const stickyTop = stageStyle.position === "sticky"
    ? parseFloat(stageStyle.top) || 0
    : 0;
  const sceneTop = entranceScene.getBoundingClientRect().top + window.scrollY;
  const scrollRange = Math.max(1, entranceScene.offsetHeight - entranceStage.offsetHeight - stickyTop);
  const rawProgress = clamp((window.scrollY - (sceneTop - stickyTop)) / scrollRange);
  const progress = reduceMotion.matches ? 0 : smoothstep(0, 1, rawProgress);
  const compact = window.innerWidth <= 760;
  const startWidth = compact ? 80 : 56;
  const startHeight = compact ? 60 : 82;
  const startRotation = compact ? -9 : -12;

  entranceStage.dataset.progress = progress.toFixed(3);
  entranceStage.style.setProperty("--media-width", `${startWidth + (100 - startWidth) * progress}%`);
  entranceStage.style.setProperty("--media-height", `${startHeight + (100 - startHeight) * progress}%`);
  entranceStage.style.setProperty("--media-right", `${6 * (1 - progress)}%`);
  entranceStage.style.setProperty("--media-rotate-y", `${startRotation * (1 - progress)}deg`);
  entranceStage.style.setProperty("--media-rotate-x", `${(compact ? 2 : 4) * (1 - progress)}deg`);
  entranceStage.style.setProperty("--media-scale", `${0.96 + 0.04 * progress}`);
  entranceStage.style.setProperty("--media-radius", `${(compact ? 14 : 18) * (1 - progress)}px`);
  entranceStage.style.setProperty("--media-shadow", `${0.4 * (1 - progress)}`);
  entranceStage.style.setProperty("--hero-content-opacity", String(1 - smoothstep(0.05, 0.3, progress)));
  entranceStage.style.setProperty("--hero-content-shift", `${-34 * progress}px`);

  const copyIn = smoothstep(0.2, 0.4, progress);
  const copyOut = 1 - smoothstep(0.68, 0.88, progress);
  const copyOpacity = Math.min(copyIn, copyOut);
  entranceStage.style.setProperty("--transition-opacity", String(copyOpacity));
  entranceStage.style.setProperty("--transition-shift", `${24 * (1 - copyOpacity)}px`);
  entranceStage.style.setProperty("--caption-opacity", String(1 - smoothstep(0.8, 0.98, progress)));
  entranceStage.style.setProperty("--cue-opacity", String(1 - smoothstep(0.04, 0.18, progress)));
  transitionCopy.setAttribute("aria-hidden", String(copyOpacity < 0.5));
}

let entranceUpdatePending = false;
function scheduleEntranceUpdate() {
  if (entranceUpdatePending) return;
  entranceUpdatePending = true;
  requestAnimationFrame(() => {
    entranceUpdatePending = false;
    updateEntranceScene();
  });
}

window.addEventListener("scroll", scheduleEntranceUpdate, { passive: true });
window.addEventListener("resize", scheduleEntranceUpdate);
updateEntranceScene();

const bookingForm = document.querySelector("#booking-form");
const checkInField = document.querySelector("#check-in");
const checkOutField = document.querySelector("#check-out");
const bookingResult = document.querySelector("#booking-result");
const bookingSummary = document.querySelector("#booking-summary");
const copyRequestButton = document.querySelector("#copy-request");
const copyStatus = document.querySelector("#copy-status");

function dateInputValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function nextDay(date) {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  return dateInputValue(next);
}

checkInField.min = dateInputValue(new Date());
checkOutField.min = nextDay(new Date());
checkOutField.addEventListener("change", () => checkOutField.setCustomValidity(""));
checkInField.addEventListener("change", () => {
  checkOutField.min = checkInField.value ? nextDay(new Date(`${checkInField.value}T12:00:00`)) : nextDay(new Date());
  if (checkOutField.value && checkOutField.value <= checkInField.value) {
    checkOutField.value = "";
  }
});

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  checkOutField.setCustomValidity(
    checkInField.value && checkOutField.value && checkOutField.value <= checkInField.value
      ? "Check-out must be after check-in."
      : ""
  );
  if (!bookingForm.reportValidity()) return;

  const request = new FormData(bookingForm);
  const adults = Number(request.get("adults"));
  const children = Number(request.get("children"));
  const formatDate = (value) => new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(`${value}T12:00:00`));

  bookingSummary.textContent = [
    "Mangroove Resort — stay request",
    `Guest: ${request.get("guestName")}`,
    `Contact: ${request.get("guestContact")}`,
    `Check-in: ${formatDate(request.get("checkIn"))}`,
    `Check-out: ${formatDate(request.get("checkOut"))}`,
    `Guests: ${adults} adult${adults === 1 ? "" : "s"}; ${children} child${children === 1 ? "" : "ren"} under 10`,
    `Rooms requested: ${request.get("rooms")}`,
    `Bed preference: ${request.get("bed")}`,
    `Room preference: ${request.get("room")}`
  ].join("\n");
  copyStatus.textContent = "";
  bookingResult.hidden = false;
});

copyRequestButton.addEventListener("click", async () => {
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    copyStatus.textContent = "Copy isn't available in this browser. Select and copy the request text above.";
    return;
  }

  try {
    await navigator.clipboard.writeText(bookingSummary.textContent);
    copyStatus.textContent = "Request copied. Call 07744036427 to check availability.";
  } catch (error) {
    console.error("Could not copy the stay request.", error);
    copyStatus.textContent = "Copy failed. Select and copy the request text above.";
  }
});

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const lightbox = document.querySelector(".lightbox");
const lightboxImage = lightbox.querySelector("img");
const lightboxCaption = lightbox.querySelector("p");

document.querySelectorAll(".gallery-item").forEach((item) => {
  item.addEventListener("click", () => {
    const image = item.querySelector("img");
    lightboxImage.src = image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = item.querySelector(".gallery-label").textContent.trim();
    lightbox.showModal();
  });
});

lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});
