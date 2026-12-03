(function () {
  "use strict";

  const products = window.MONSTER_PRODUCTS;
  const cartKey = "monster-demo-cart-v1";
  const productGrid = document.querySelector("#product-grid");
  const bestGrid = document.querySelector("#best-grid");
  const cartDrawer = document.querySelector(".cart-drawer");
  const scrim = document.querySelector(".drawer-scrim");
  const quickModal = document.querySelector(".quick-view-modal");
  let activeFilter = "all";
  let searchTerm = "";
  let selectedProductId = null;
  let toastTimer;
  let bestPage = 0;
  let cart = readCart();

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(cartKey) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter((item) => products.some((product) => product.id === item.id)
        && Number.isInteger(item.quantity) && item.quantity > 0
        && ["S", "M", "L", "XL", "XXL"].includes(item.size));
    } catch (error) {
      console.warn("Could not read the demo cart from localStorage.", error);
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch (error) {
      console.error("Could not save the demo cart to localStorage.", error);
      showToast("Cart could not be saved in this browser.");
    }
  }

  function money(value) {
    return new Intl.NumberFormat("en-IN").format(value);
  }

  function productCard(product) {
    const badge = product.label ? `<span class="product-badge">${product.label}</span>` : "";
    return `<article class="product-card" data-product-id="${product.id}">
      <div class="product-image-wrap">
        <img class="product-image" src="${product.image}" alt="${product.name}" loading="lazy">
        ${badge}
        <button class="quick-button" type="button" data-quick-view="${product.id}" aria-label="Quick view ${product.name}">QUICK VIEW +</button>
      </div>
      <div class="product-info"><div><h3 class="product-title">${product.name}</h3><p class="product-category">${categoryName(product.category)} · DEMO ITEM</p></div><span class="product-price">₹${money(product.price)}</span></div>
      <button class="add-button" type="button" data-quick-view="${product.id}"><span>CHOOSE SIZE &amp; ADD</span><span aria-hidden="true">+</span></button>
    </article>`;
  }

  function categoryName(category) {
    return { tees: "T-Shirts", hoodies: "Hoodies", accessories: "Accessories", women: "Women", men: "Men" }[category] || category;
  }

  function matchingProducts() {
    return products.filter((product) => {
      const categoryMatches = activeFilter === "all" || product.category === activeFilter || product.audience === activeFilter;
      const searchMatches = `${product.name} ${product.category} ${product.audience}`.toLowerCase().includes(searchTerm);
      return categoryMatches && searchMatches;
    });
  }

  function renderProducts() {
    const visibleProducts = matchingProducts();
    productGrid.innerHTML = visibleProducts.map(productCard).join("");
    document.querySelector(".no-results").hidden = visibleProducts.length > 0;
  }

  function renderBestSellers() {
    const bestsellers = products.filter((product) => product.bestseller);
    const rotated = bestsellers.slice(bestPage).concat(bestsellers.slice(0, bestPage));
    bestGrid.innerHTML = rotated.slice(0, 2).map(productCard).join("");
  }

  function renderCart() {
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    document.querySelector(".cart-count").textContent = count;
    document.querySelector(".drawer-count").textContent = `(${count})`;
    const cartItems = document.querySelector(".cart-items");
    const emptyState = document.querySelector(".cart-empty");
    const summary = document.querySelector(".cart-summary");
    emptyState.classList.toggle("is-visible", cart.length === 0);
    summary.hidden = cart.length === 0;
    cartItems.innerHTML = cart.map((item) => {
      const product = products.find((entry) => entry.id === item.id);
      return `<article class="cart-line">
        <img src="${product.image}" alt="" loading="lazy">
        <div class="cart-line-info"><h3>${product.name}</h3><p>Size: ${item.size} · ₹${money(product.price)}</p>
          <div class="quantity-control" aria-label="Quantity for ${product.name}">
            <button type="button" data-cart-change="-1" data-id="${item.id}" data-size="${item.size}" aria-label="Decrease quantity">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-cart-change="1" data-id="${item.id}" data-size="${item.size}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="cart-line-end"><span>₹${money(product.price * item.quantity)}</span><button class="remove-item" type="button" data-remove="${item.id}" data-size="${item.size}">Remove</button></div>
      </article>`;
    }).join("");
    const subtotal = cart.reduce((total, item) => {
      const product = products.find((entry) => entry.id === item.id);
      return total + product.price * item.quantity;
    }, 0);
    document.querySelector(".subtotal").textContent = money(subtotal);
  }

  function showToast(message) {
    const toast = document.querySelector(".toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2300);
  }

  function addToCart(productId, size, quantity) {
    const product = products.find((entry) => entry.id === productId);
    if (!product || !["S", "M", "L", "XL", "XXL"].includes(size) || !Number.isInteger(quantity) || quantity < 1) return;
    const existing = cart.find((item) => item.id === productId && item.size === size);
    if (existing) existing.quantity += quantity;
    else cart.push({ id: productId, size, quantity });
    saveCart();
    renderCart();
    showToast(`${product.name} added to your demo bag.`);
  }

  function openCart() {
    cartDrawer.classList.add("is-open");
    cartDrawer.setAttribute("aria-hidden", "false");
    scrim.hidden = false;
    document.body.classList.add("no-scroll");
    document.querySelector(".drawer-close").focus();
  }

  function closeCart() {
    cartDrawer.classList.remove("is-open");
    cartDrawer.setAttribute("aria-hidden", "true");
    scrim.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  function openQuickView(productId) {
    const product = products.find((entry) => entry.id === productId);
    if (!product) return;
    selectedProductId = productId;
    document.querySelector(".quick-view-content").innerHTML = `
      <img src="${product.image}" alt="${product.name}">
      <div class="quick-details">
        <p class="eyebrow">${product.label || "MONSTER / DEMO"} · ${categoryName(product.category).toUpperCase()}</p>
        <h2 id="quick-title">${product.name}</h2><p class="quick-price">₹${money(product.price)}</p>
        <p class="quick-description">${product.description} Sample concept item only; this is not available to purchase.</p>
        <span class="size-label">SELECT SIZE</span>
        <div class="size-options" role="group" aria-label="Select product size">${["S", "M", "L", "XL", "XXL"].map((size, index) => `<button class="size-option${index === 1 ? " is-selected" : ""}" type="button" data-size-option="${size}" aria-pressed="${index === 1}">${size}</button>`).join("")}</div>
        <div class="quick-quantity"><label for="quick-quantity">QUANTITY</label><input id="quick-quantity" type="number" min="1" max="20" value="1"></div>
        <button class="button button-dark quick-add" type="button">ADD TO DEMO BAG</button>
        <button class="whatsapp-order" type="button"><span aria-hidden="true">◉</span> ASK ABOUT THIS ITEM ON WHATSAPP</button>
        <p class="quick-demo-note">WhatsApp uses a replaceable placeholder phone number. No message is sent until you confirm it in WhatsApp.</p>
      </div>`;
    quickModal.showModal();
  }

  document.addEventListener("click", (event) => {
    const quickButton = event.target.closest("[data-quick-view]");
    if (quickButton) {
      openQuickView(quickButton.dataset.quickView);
      return;
    }
    const filterButton = event.target.closest("[data-filter]");
    if (filterButton) {
      activeFilter = filterButton.dataset.filter;
      document.querySelectorAll(".filter-chip").forEach((button) => {
        const selected = button === filterButton;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      renderProducts();
      return;
    }
    const categoryLink = event.target.closest("[data-category]");
    if (categoryLink) {
      activeFilter = categoryLink.dataset.category;
      document.querySelectorAll(".filter-chip").forEach((button) => {
        const selected = button.dataset.filter === activeFilter;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      renderProducts();
    }
    const filterLink = event.target.closest("[data-filter-link]");
    if (filterLink) {
      activeFilter = filterLink.dataset.filterLink;
      document.querySelectorAll(".filter-chip").forEach((button) => {
        const selected = button.dataset.filter === activeFilter;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      renderProducts();
      document.querySelector(".primary-nav").classList.remove("is-open");
      document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
    }
    if (event.target.closest(".primary-nav a")) {
      document.querySelector(".primary-nav").classList.remove("is-open");
      document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
    }
    if (event.target.closest(".bag-button")) openCart();
    if (event.target.closest(".drawer-close") || event.target === scrim) closeCart();
    if (event.target.closest(".continue-shopping")) closeCart();
    if (event.target.closest(".checkout-demo")) {
      document.querySelector(".checkout-feedback").textContent = "Demo only — no order or payment has been created.";
    }
    const change = event.target.closest("[data-cart-change]");
    if (change) {
      const item = cart.find((entry) => entry.id === change.dataset.id && entry.size === change.dataset.size);
      if (!item) return;
      item.quantity += Number(change.dataset.cartChange);
      if (item.quantity < 1) cart = cart.filter((entry) => entry !== item);
      saveCart();
      renderCart();
    }
    const remove = event.target.closest("[data-remove]");
    if (remove) {
      cart = cart.filter((item) => !(item.id === remove.dataset.remove && item.size === remove.dataset.size));
      saveCart();
      renderCart();
    }
    const sizeOption = event.target.closest("[data-size-option]");
    if (sizeOption) {
      document.querySelectorAll(".size-option").forEach((button) => {
        const selected = button === sizeOption;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }
    if (event.target.closest(".quick-add")) {
      const size = document.querySelector(".size-option.is-selected");
      const quantity = Number(document.querySelector("#quick-quantity").value);
      if (!size) {
        showToast("Choose a size first.");
        return;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        showToast("Choose a quantity between 1 and 20.");
        return;
      }
      addToCart(selectedProductId, size.dataset.sizeOption, quantity);
      quickModal.close();
    }
    if (event.target.closest(".modal-close")) quickModal.close();
    if (event.target.closest(".whatsapp-order")) {
      const product = products.find((entry) => entry.id === selectedProductId);
      const size = document.querySelector(".size-option.is-selected");
      const quantity = Number(document.querySelector("#quick-quantity").value);
      if (!size) {
        showToast("Choose a size first.");
        return;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        showToast("Choose a quantity between 1 and 20.");
        return;
      }
      const message = `Hi! I'm interested in this demo item: ${product.name} | Size: ${size.dataset.sizeOption} | Quantity: ${quantity} | Price: ₹${money(product.price)} each (₹${money(product.price * quantity)} total).`;
      window.open(`https://wa.me/910000000000?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    }
    if (event.target.closest(".search-toggle")) {
      const panel = document.querySelector(".search-panel");
      panel.hidden = !panel.hidden;
      if (!panel.hidden) document.querySelector("#product-search").focus();
    }
    if (event.target.closest(".search-close")) {
      document.querySelector(".search-panel").hidden = true;
      document.querySelector("#product-search").value = "";
      searchTerm = "";
      renderProducts();
    }
    if (event.target.closest(".menu-toggle")) {
      const nav = document.querySelector(".primary-nav");
      const isOpen = nav.classList.toggle("is-open");
      event.target.closest(".menu-toggle").setAttribute("aria-expanded", String(isOpen));
    }
    if (event.target.closest(".best-next") || event.target.closest(".best-prev")) {
      const total = products.filter((product) => product.bestseller).length;
      bestPage = (bestPage + (event.target.closest(".best-next") ? 1 : total - 1)) % total;
      renderBestSellers();
    }
  });

  document.querySelector("#product-search").addEventListener("input", (event) => {
    searchTerm = event.target.value.trim().toLowerCase();
    renderProducts();
  });
  quickModal.addEventListener("click", (event) => {
    if (event.target === quickModal) quickModal.close();
  });
  quickModal.addEventListener("close", () => { selectedProductId = null; });
  document.querySelector(".newsletter-form").addEventListener("submit", (event) => {
    event.preventDefault();
    document.querySelector(".newsletter-feedback").textContent = "Thanks for trying the demo — no email was saved or sent.";
    event.currentTarget.reset();
  });
  document.querySelector(".best-prev").setAttribute("aria-label", "Previous best sellers");
  document.querySelector(".best-next").setAttribute("aria-label", "Next best sellers");
  document.querySelectorAll(".filter-chip").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === "all")));
  document.querySelector("#current-year").textContent = new Date().getFullYear();

  renderProducts();
  renderBestSellers();
  renderCart();

  if ("IntersectionObserver" in window) {
    document.body.classList.add("reveal-ready");
    const observer = new IntersectionObserver((entries, revealObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".section-heading, .category-card, .story-copy, .instagram-grid a").forEach((element) => {
      element.classList.add("reveal");
      observer.observe(element);
    });
  }
})();
