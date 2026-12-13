const config = window.SITE_CONFIG;
const cart = new Map();
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

const menuList = document.querySelector("#menu-list");
const filterBar = document.querySelector("#menu-filters");
const cartButton = document.querySelector("#cart-button");
const cartCount = document.querySelector("#cart-count");
const cartTotal = document.querySelector("#cart-total");
const cartDrawer = document.querySelector("#cart-drawer");
const cartItems = document.querySelector("#cart-items");
const cartGrandTotal = document.querySelector("#cart-grand-total");
const checkoutButton = document.querySelector("#checkout-button");
const paymentInputs = document.querySelectorAll('input[name="payment-method"]');
const qrisPanel = document.querySelector("#qris-panel");
const cashPanel = document.querySelector("#cash-panel");
const qrisImage = document.querySelector("#qris-image");
const qrisName = document.querySelector("#qris-name");
const cartNote = document.querySelector("#cart-note");
const menuToggle = document.querySelector("#menu-toggle");
const sidebar = document.querySelector("#sidebar");
const sidebarOverlay = document.querySelector("#sidebar-overlay");
const toast = document.querySelector("#toast");
let toastTimer;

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
      <button class="add-button" type="button" data-add="${item.id}" aria-label="Tambah ${item.name} ke pesanan">+ Tambah</button>
    </article>
  `).join("");
}

function cartSummary() {
  let count = 0;
  let total = 0;
  for (const [id, quantity] of cart.entries()) {
    const item = config.menu.find((menuItem) => menuItem.id === id);
    if (!item) continue;
    count += quantity;
    total += item.price * quantity;
  }
  return { count, total };
}

function renderCart() {
  const { count, total } = cartSummary();
  cartCount.textContent = count;
  cartTotal.textContent = rupiah.format(total);
  cartGrandTotal.textContent = rupiah.format(total);
  cartButton.classList.toggle("is-visible", count > 0);

  if (count === 0) {
    cartItems.innerHTML = `<p class="empty-cart">Pesanan masih kosong. Pilih menu favoritmu dulu.</p>`;
    checkoutButton.disabled = true;
    return;
  }

  checkoutButton.disabled = false;
  cartItems.innerHTML = [...cart.entries()].map(([id, quantity]) => {
    const item = config.menu.find((menuItem) => menuItem.id === id);
    return `
      <div class="cart-row">
        <div>
          <strong>${item.name}</strong>
          <span>${rupiah.format(item.price)} × ${quantity}</span>
        </div>
        <div class="quantity-controls" aria-label="Jumlah ${item.name}">
          <button type="button" data-decrease="${id}" aria-label="Kurangi ${item.name}">−</button>
          <span>${quantity}</span>
          <button type="button" data-increase="${id}" aria-label="Tambah ${item.name}">+</button>
        </div>
      </div>
    `;
  }).join("");
}

function openCart() {
  cartDrawer.classList.add("is-open");
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

function closeCart() {
  cartDrawer.classList.remove("is-open");
  cartDrawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

filterBar.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  document.querySelectorAll(".filter-button").forEach((item) => item.classList.remove("is-active"));
  button.classList.add("is-active");
  renderMenu(button.dataset.category);
});

document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  const increaseButton = event.target.closest("[data-increase]");
  const decreaseButton = event.target.closest("[data-decrease]");

  if (addButton) {
    const id = addButton.dataset.add;
    cart.set(id, (cart.get(id) || 0) + 1);
    addButton.textContent = "Ditambahkan ✓";
    const addedItem = config.menu.find((item) => item.id === id);
    toast.textContent = `${addedItem.name} masuk keranjang`;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1800);
    window.setTimeout(() => { addButton.textContent = "+ Tambah"; }, 900);
    renderCart();
  }

  if (increaseButton) {
    const id = increaseButton.dataset.increase;
    cart.set(id, (cart.get(id) || 0) + 1);
    renderCart();
  }

  if (decreaseButton) {
    const id = decreaseButton.dataset.decrease;
    const nextQuantity = (cart.get(id) || 0) - 1;
    if (nextQuantity <= 0) cart.delete(id);
    else cart.set(id, nextQuantity);
    renderCart();
  }
});

cartButton.addEventListener("click", openCart);
document.querySelector("#close-cart").addEventListener("click", closeCart);
cartDrawer.addEventListener("click", (event) => {
  if (event.target === cartDrawer) closeCart();
});

function selectedPayment() {
  return document.querySelector('input[name="payment-method"]:checked')?.value || "qris";
}

function renderPayment() {
  const payment = selectedPayment();
  const isQris = payment === "qris";
  qrisPanel.hidden = !isQris;
  cashPanel.hidden = isQris;
  cartNote.textContent = isQris
    ? "Pembayaran QRIS diverifikasi manual melalui chat."
    : "Bayar tunai saat pesanan diantar. Ongkir dikonfirmasi melalui chat.";
}

paymentInputs.forEach((input) => input.addEventListener("change", renderPayment));

checkoutButton.addEventListener("click", () => {
  const { total } = cartSummary();
  const lines = [...cart.entries()].map(([id, quantity]) => {
    const item = config.menu.find((menuItem) => menuItem.id === id);
    return `- ${item.name} x${quantity} = ${rupiah.format(item.price * quantity)}`;
  });
  const payment = selectedPayment();
  const paymentLabel = payment === "qris" ? "QRIS" : (config.payment?.cashLabel || "Cash saat pesanan diantar");
  const paymentNote = payment === "qris"
    ? "Saya akan mengirim bukti pembayaran QRIS di chat ini."
    : "Saya akan membayar tunai saat pesanan diantar.";
  const message = [
    `Halo ${config.businessName}, saya mau pesan:`,
    ...lines,
    "",
    `Total: ${rupiah.format(total)}`,
    `Pembayaran: ${paymentLabel}`,
    paymentNote,
    "",
    "Nama:",
    "Alamat pengantaran:",
    "Catatan:"
  ].join("\n");
  const url = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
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
  if (event.key !== "Escape") return;
  setSidebar(false);
  closeCart();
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
  const message = encodeURIComponent(`Halo ${config.businessName}, saya mau bertanya tentang menu dan jam buka.`);
  link.href = `https://wa.me/${config.whatsappNumber}?text=${message}`;
});

if (config.payment?.qrisImage) qrisImage.src = config.payment.qrisImage;
if (config.payment?.qrisName) qrisName.textContent = config.payment.qrisName;
renderFilters();
renderMenu();
renderCart();
renderPayment();
