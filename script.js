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
