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
tourVideos.forEach((video) => {
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.addEventListener("volumechange", () => {
    if (!video.muted || video.volume > 0) {
      video.muted = true;
      video.volume = 0;
    }
  });
});

const soundtrack = document.querySelector("#tour-soundtrack");
const soundtrackToggle = document.querySelector("#tour-music-toggle");
const soundtrackLabel = document.querySelector("#tour-music-label");
const soundtrackStatus = document.querySelector("#tour-music-status");
let soundtrackPausedByVisitor = false;
let soundtrackStartPending = false;
soundtrack.volume = 0.6;

function updateSoundtrackControl() {
  const isPlaying = !soundtrack.paused;
  soundtrackToggle.setAttribute("aria-pressed", String(isPlaying));
  soundtrackLabel.textContent = isPlaying ? "Pause peaceful music" : "Play peaceful music";
  soundtrackStatus.textContent = isPlaying
    ? "Soft instrumental playing · video audio muted"
    : "Soundtrack off · video audio muted";
}

async function startSoundtrackFromTour() {
  if (soundtrackPausedByVisitor || !soundtrack.paused || soundtrackStartPending) return;
  soundtrackStartPending = true;
  try {
    await soundtrack.play();
  } catch (error) {
    console.error("Could not start the resort soundtrack from the tour video.", error);
    soundtrackStatus.textContent = "Tap Play peaceful music if the soundtrack does not start.";
  } finally {
    soundtrackStartPending = false;
  }
}

tourVideos.forEach((video) => {
  video.addEventListener("pointerdown", () => {
    if (video.paused) startSoundtrackFromTour();
  }, { capture: true });
  video.addEventListener("play", startSoundtrackFromTour);
});

soundtrack.addEventListener("play", updateSoundtrackControl);
soundtrack.addEventListener("pause", updateSoundtrackControl);
soundtrackToggle.addEventListener("click", async () => {
  if (!soundtrack.paused) {
    soundtrackPausedByVisitor = true;
    soundtrack.pause();
    return;
  }

  soundtrackPausedByVisitor = false;
  try {
    await soundtrack.play();
  } catch (error) {
    console.error("Could not start the resort soundtrack.", error);
    soundtrackStatus.textContent = "The soundtrack could not start. Please try again.";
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
