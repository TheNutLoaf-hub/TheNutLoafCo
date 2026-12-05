"use strict";

const menu = document.querySelector("#products");
const filters = [...document.querySelectorAll("[data-filter]")];
const products = new Map([...menu.children].map((card) => [
  card.dataset.product,
  { name: card.querySelector("h3").textContent, price: Number(card.dataset.price) },
]));
const basketButton = document.querySelector(".basket-toggle");
const basketCount = document.querySelector(".basket-count");
const basket = document.querySelector("#basket");
const items = basket.querySelector(".basket-items");
const emptyBasket = basket.querySelector(".empty-basket");
const basketSummary = basket.querySelector(".basket-summary");
const subtotal = basket.querySelector(".basket-total strong");
const orderButton = basket.querySelector(".order-button");
const copyStatus = basket.querySelector(".copy-status");
const copyText = basket.querySelector(".basket-copy-text");
const announcement = document.querySelector("#announcement");
const whatsappUrl = orderButton.href;
const storageKey = "nut-loaf-basket";
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function loadBasket() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    return new Map([...products.keys()].flatMap((id) => {
      const quantity = stored?.[id];
      return Number.isSafeInteger(quantity) && quantity > 0 ? [[id, quantity]] : [];
    }));
  } catch {
    return new Map();
  }
}

const quantities = loadBasket();

function quantityButton(id, name, direction) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "quantity-button";
  button.dataset.item = id;
  button.dataset.direction = direction;
  button.textContent = direction === "increase" ? "+" : "−";
  button.setAttribute("aria-label", direction === "increase" ? `Add one ${name}` : `Remove one ${name}`);
  return button;
}

function basketRow(id, quantity) {
  const { name, price } = products.get(id);
  const row = document.createElement("li");
  row.className = "basket-row";

  const details = document.createElement("div");
  const title = document.createElement("p");
  const cost = document.createElement("small");
  title.textContent = name;
  cost.textContent = money.format(price * quantity);
  details.append(title, cost);

  const controls = document.createElement("div");
  controls.className = "quantity-control";
  const count = document.createElement("span");
  count.textContent = quantity;
  controls.append(quantityButton(id, name, "decrease"), count, quantityButton(id, name, "increase"));
  row.append(details, controls);
  return row;
}

function renderBasket() {
  let count = 0;
  let total = 0;
  const rows = [];
  for (const [id, quantity] of quantities) {
    count += quantity;
    total += products.get(id).price * quantity;
    rows.push(basketRow(id, quantity));
  }
  basketCount.textContent = count;
  basketButton.setAttribute("aria-label", `Basket, ${count} ${count === 1 ? "item" : "items"}`);
  items.replaceChildren(...rows);
  emptyBasket.hidden = count > 0;
  basketSummary.hidden = count === 0;
  subtotal.textContent = money.format(total);
  const message = `Hi The Nut Loaf Co.! I’d like to place an order.

${basketText()}

Could you confirm availability and pickup or delivery options?`;
  orderButton.href = `${whatsappUrl}?text=${encodeURIComponent(message)}`;
  copyStatus.textContent = "";
  copyText.hidden = true;
}

function changeQuantity(id, delta) {
  const quantity = (quantities.get(id) ?? 0) + delta;
  if (quantity > 0) quantities.set(id, quantity);
  else quantities.delete(id);

  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(quantities)));
  } catch {
    // The basket still works when storage is unavailable.
  }
  renderBasket();
  announcement.textContent = `${products.get(id).name}: ${quantity} in basket.`;
}

for (const filter of filters) {
  filter.addEventListener("click", () => {
    const category = filter.dataset.filter;
    for (const button of filters) button.setAttribute("aria-pressed", String(button === filter));
    for (const card of menu.children) card.hidden = category !== "all" && card.dataset.category !== category;
    const visibleCount = [...menu.children].filter((card) => !card.hidden).length;
    announcement.textContent = `${visibleCount} menu ${visibleCount === 1 ? "item" : "items"} shown.`;
  });
}

menu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (button) changeQuantity(button.dataset.add, 1);
});

basketButton.addEventListener("click", () => basket.showModal());
basket.querySelector(".close-button").addEventListener("click", () => basket.close());
basket.addEventListener("click", (event) => {
  if (event.target === basket) basket.close();
});

items.addEventListener("click", (event) => {
  const button = event.target.closest("[data-item]");
  if (!button) return;

  const { item, direction } = button.dataset;
  changeQuantity(item, direction === "increase" ? 1 : -1);
  const replacement = [...items.querySelectorAll("[data-item]")]
    .find((control) => control.dataset.item === item && control.dataset.direction === direction);
  (replacement ?? items.querySelector("button") ?? basket.querySelector(".close-button")).focus();
});

function basketText() {
  const lines = [...quantities].map(([id, quantity]) => {
    const { name, price } = products.get(id);
    return `${quantity} × ${name} — ${money.format(price * quantity)}`;
  });
  return [...lines, `Subtotal: ${subtotal.textContent}`].join("\n");
}

basket.querySelector(".copy-button").addEventListener("click", async () => {
  const summary = `The Nut Loaf Co.\n${basketText()}`;

  try {
    await navigator.clipboard.writeText(summary);
    copyStatus.textContent = "Basket copied.";
  } catch {
    copyText.value = summary;
    copyText.hidden = false;
    copyText.select();
    copyStatus.textContent = "You can copy the selected basket summary.";
  }
});

renderBasket();

function setupHeroScroll() {
  const sequence = document.querySelector(".hero-sequence");
  const hero = sequence.querySelector(".hero");
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  let frame = 0;

  function update() {
    frame = 0;
    const fits = motion.matches && hero.offsetHeight + 24 <= document.documentElement.clientHeight;
    sequence.classList.toggle("hero-sequence--animated", fits);
    if (!fits) return;

    const sequenceBounds = sequence.getBoundingClientRect();
    const heroBounds = hero.getBoundingClientRect();
    const travel = sequenceBounds.height - heroBounds.height;
    const distance = heroBounds.top - sequenceBounds.top;
    const progress = Math.max(0, Math.min(1, distance / travel));
    const ease = 1 - (1 - progress) ** 2;

    hero.style.setProperty("--hero-progress", progress.toFixed(3));
    hero.style.setProperty("--hero-motion", ease.toFixed(3));
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  motion.addEventListener("change", scheduleUpdate);
  new ResizeObserver(scheduleUpdate).observe(hero);
  update();
}

setupHeroScroll();
