const config = window.SITE_CONFIG;
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

const menuList = document.querySelector("#menu-list");
const filterBar = document.querySelector("#menu-filters");
const menuToggle = document.querySelector("#menu-toggle");
const sidebar = document.querySelector("#sidebar");
const sidebarOverlay = document.querySelector("#sidebar-overlay");

function renderFilters() {
  const categories = ["Semua", ...new Set(config.menu.map((item) => item.category))];
  filterBar.innerHTML = categories.map((category, index) => `
    <button class="filter-button${index === 0 ? " is-active" : ""}" type="button" data-category="${category}">${category}</button>
  `).join("");
}

function renderMenu(category = "Semua") {
  const items = category === "Semua" ? config.menu : config.menu.filter((item) => item.category === category);
  menuList.innerHTML = items.map((item) => `
    <article class="menu-row">
      <div>
        <div class="menu-name-line">
          <h3>${item.name}</h3>
          ${item.badge ? `<span class="badge">${item.badge}</span>` : ""}
        </div>
        <p>${item.description}</p>
      </div>
      <strong class="menu-price">${rupiah.format(item.price)}</strong>
    </article>
  `).join("");
}

filterBar.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  document.querySelectorAll(".filter-button").forEach((item) => item.classList.remove("is-active"));
  button.classList.add("is-active");
  renderMenu(button.dataset.category);
});

function setSidebar(open) {
  sidebar.classList.toggle("is-open", open);
  sidebarOverlay.classList.toggle("is-visible", open);
  document.body.classList.toggle("no-scroll", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.textContent = open ? "Tutup" : "Menu";
}

menuToggle.addEventListener("click", () => {
  setSidebar(!sidebar.classList.contains("is-open"));
});

sidebarOverlay.addEventListener("click", () => setSidebar(false));

sidebar.addEventListener("click", (event) => {
  if (event.target.closest("a")) setSidebar(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setSidebar(false);
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-revealed");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".section, .photo-grid, .trust-bar").forEach((element) => {
  element.classList.add("reveal");
  revealObserver.observe(element);
});

const navLinks = [...document.querySelectorAll(".main-nav a, .mobile-bottom-nav a")];
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
    });
  });
}, { rootMargin: "-35% 0px -55% 0px" });

document.querySelectorAll("main section[id]").forEach((section) => sectionObserver.observe(section));

document.querySelectorAll("[data-whatsapp-link]").forEach((link) => {
  const message = encodeURIComponent(`Halo ${config.businessName}, saya ingin bertanya tentang lokasi, jam buka, dan menu.`);
  link.href = `https://wa.me/${config.whatsappNumber}?text=${message}`;
});

renderFilters();
renderMenu();
