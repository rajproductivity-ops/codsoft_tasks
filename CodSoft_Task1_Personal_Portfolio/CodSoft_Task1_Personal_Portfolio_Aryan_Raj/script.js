// Mobile navigation, active section links, contact validation and footer year.
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
});

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

const sections = document.querySelectorAll("main section[id]");
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      document.querySelectorAll(".nav-link").forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    }
  });
}, { rootMargin: "-35% 0px -55% 0px" });
sections.forEach((section) => sectionObserver.observe(section));

document.getElementById("year").textContent = new Date().getFullYear();

const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.getElementById("name");
  const email = document.getElementById("email");
  const message = document.getElementById("message");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (name.value.trim().length < 2) {
    formStatus.textContent = "Please enter a name with at least 2 characters.";
    name.focus();
    return;
  }
  if (!emailPattern.test(email.value.trim())) {
    formStatus.textContent = "Please enter a valid email address.";
    email.focus();
    return;
  }
  if (message.value.trim().length < 10) {
    formStatus.textContent = "Please enter a message of at least 10 characters.";
    message.focus();
    return;
  }

  // Frontend-only demo: open the visitor's email app; no message is stored or sent by a server.
  const recipient = "abc@example.com"; // Replace with your real email address.
  const subject = encodeURIComponent(`Portfolio enquiry from ${name.value.trim()}`);
  const body = encodeURIComponent(`${message.value.trim()}\n\nFrom: ${name.value.trim()} (${email.value.trim()})`);
  formStatus.textContent = "Your email app will open with the message prepared.";
  window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
});
