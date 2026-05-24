const config = window.STORE_CONFIG;
const rupiah = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const qs = new URLSearchParams(location.search);
const REGION_API = "https://emsifa.github.io/api-wilayah-indonesia/api";
let products = [];
let fallbackRegions = [];
let selectedProduct = null;

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Gagal memuat ${path}`);
  return response.json();
}

function localProducts() {
  const saved = localStorage.getItem("urbanfleece_products");
  return saved ? JSON.parse(saved) : null;
}

async function initData() {
  const [baseProducts, regionData] = await Promise.all([
    loadJson("data/products.json").catch(() => loadJson("../data/products.json")),
    loadJson("data/regions.json").catch(() => loadJson("../data/regions.json"))
  ]);
  const saved = localProducts();
  const validSaved = Array.isArray(saved) && saved[0]?.sizesPricing;
  products = validSaved ? saved : baseProducts;
  if (!validSaved) {
    localStorage.setItem("urbanfleece_products", JSON.stringify(baseProducts));
    products = baseProducts;
  }
  fallbackRegions = regionData;
}

function productCard(product) {
  const imageUrl = product.images?.[0] || product.image;
  return `
    <article class="product-card">
      <a class="product-photo" href="product.html?id=${product.id}">
        <img src="${imageUrl}" alt="${product.name}">
      </a>
      <div class="product-body">
        <div class="product-meta">
          <span class="badge">${product.badge || product.category}</span>
          <span class="price">${rupiah(product.price)}</span>
        </div>
        <div>
          <h3>${product.name}</h3>
          <p class="muted">${product.description}</p>
        </div>
        <button class="btn order-btn" data-id="${product.id}">Pesan</button>
      </div>
    </article>
  `;
}

function renderProducts(list = products, target = "#productGrid") {
  const grid = document.querySelector(target);
  if (!grid) return;
  grid.innerHTML = list.map(productCard).join("");
}

function setupCatalogFilters() {
  const search = document.querySelector("#searchInput");
  const category = document.querySelector("#categoryFilter");
  if (!search || !category) return;
  const categories = [...new Set(products.map((item) => item.category))];
  category.innerHTML = `<option value="">Semua model</option>${categories.map((item) => `<option>${item}</option>`).join("")}`;
  const apply = () => {
    const term = search.value.toLowerCase();
    const cat = category.value;
    renderProducts(products.filter((item) => {
      const matchTerm = `${item.name} ${item.description} ${item.colors.join(" ")}`.toLowerCase().includes(term);
      return matchTerm && (!cat || item.category === cat);
    }));
  };
  search.addEventListener("input", apply);
  category.addEventListener("change", apply);
}

function renderDetail() {
  const host = document.querySelector("#productDetail");
  if (!host) return;
  const product = products.find((item) => item.id === qs.get("id")) || products[0];
  document.title = `${product.name} - ${config.storeName}`;
  const imageSources = product.images?.length ? product.images : [product.image];
  const slides = imageSources.map((src, index) => `
      <div class="carousel-slide${index === 0 ? " active" : ""}">
        <img src="${src}" alt="${product.name} ${index + 1}">
      </div>
    `).join("");
  const thumbs = imageSources.map((src, index) => `
      <button class="carousel-thumb${index === 0 ? " active" : ""}" type="button" data-index="${index}">
        <img src="${src}" alt="Thumbnail ${index + 1}">
      </button>
    `).join("");

  const sizes = Object.keys(product.sizesPricing || {});
  const sizeTable = product.sizeDetails ? `
    <h3>Tabel Ukuran</h3>
    <div class="size-table-wrapper">
      <table class="size-table">
        <thead>
          <tr>
            <th>INT</th>
            <th>Panjang Atasan (cm)</th>
            <th>Lingkar Dada (cm)</th>
            <th>Berat badan model (kg)</th>
          </tr>
        </thead>
        <tbody>
          ${product.sizeDetails.map(detail => `
            <tr>
              <td><strong>${detail.size}</strong></td>
              <td>${detail.panjang}</td>
              <td>${detail.lingkar}</td>
              <td>${detail.berat}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  ` : "";

  host.innerHTML = `
    <div class="detail-slider">
      <div class="slider-window">
        ${slides}
      </div>
      <div class="carousel-controls">
        <button class="carousel-btn carousel-prev" type="button" aria-label="Gambar sebelumnya">‹</button>
        <button class="carousel-btn carousel-next" type="button" aria-label="Gambar berikutnya">›</button>
      </div>
      <div class="carousel-thumbs">${thumbs}</div>
    </div>
    <section class="panel">
      <span class="badge">${product.badge}</span>
      <h1>${product.name}</h1>
      <h2 id="priceDisplay">${rupiah(product.price)}</h2>
      <p class="muted">${product.description}</p>
      <h3>Warna</h3>
      <div class="swatches" id="colorOptions">${product.colors.map((item) => `<button class="chip" type="button" data-color="${item}">${item}</button>`).join("")}</div>
      <h3>Ukuran</h3>
      <div class="swatches" id="sizeOptions">${sizes.map((size) => `<button class="chip" type="button" data-size="${size}">${size}</button>`).join("")}</div>
      ${sizeTable}
      <p class="muted">Stok estimasi: ${product.stock} pcs</p>
      <button class="btn order-btn" data-id="${product.id}">Pesan via WhatsApp</button>
    </section>
  `;

  const slideEls = [...host.querySelectorAll(".carousel-slide")];
  const thumbBtns = [...host.querySelectorAll(".carousel-thumb")];
  const sizeChips = [...host.querySelectorAll("#sizeOptions .chip")];
  const colorChips = [...host.querySelectorAll("#colorOptions .chip")];
  const priceDisplay = host.querySelector("#priceDisplay");
  let activeIndex = 0;
  let selectedSize = product.selectedSize || sizes[0];
  let selectedColor = product.selectedColor || product.colors[0];

  const setActive = (index) => {
    activeIndex = (index + slideEls.length) % slideEls.length;
    slideEls.forEach((slide, idx) => slide.classList.toggle("active", idx === activeIndex));
    thumbBtns.forEach((thumb, idx) => thumb.classList.toggle("active", idx === activeIndex));
  };

  const updateColor = (color) => {
    selectedColor = color;
    product.selectedColor = color;
    colorChips.forEach((chip) => chip.classList.toggle("active", chip.dataset.color === color));
  };

  const updatePrice = (size) => {
    selectedSize = size;
    product.selectedSize = size;
    const pricing = product.sizesPricing[size];
    if (pricing && priceDisplay) {
      priceDisplay.textContent = `${rupiah(pricing.price1)} - ${rupiah(pricing.price2)}`;
    }
    sizeChips.forEach((chip) => chip.classList.toggle("active", chip.dataset.size === size));
  };

  host.querySelector(".carousel-prev").addEventListener("click", () => setActive(activeIndex - 1));
  host.querySelector(".carousel-next").addEventListener("click", () => setActive(activeIndex + 1));
  thumbBtns.forEach((btn) => btn.addEventListener("click", () => setActive(Number(btn.dataset.index))));
  sizeChips.forEach((chip) => {
    chip.addEventListener("click", () => updatePrice(chip.dataset.size));
    chip.addEventListener("keypress", (e) => { if (e.key === "Enter") updatePrice(chip.dataset.size); });
  });
  colorChips.forEach((chip) => {
    chip.addEventListener("click", () => updateColor(chip.dataset.color));
    chip.addEventListener("keypress", (e) => { if (e.key === "Enter") updateColor(chip.dataset.color); });
  });

  updatePrice(selectedSize);
  updateColor(selectedColor);
}

function optionLabel(value) {
  return value.name || value;
}

function optionId(value) {
  return value.id || value.name || value;
}

function fillSelect(select, values, placeholder) {
  select.innerHTML = `<option value="">${placeholder}</option>${values.map((value) => {
    const label = optionLabel(value);
    return `<option value="${label}" data-id="${optionId(value)}">${label}</option>`;
  }).join("")}`;
  select.disabled = values.length === 0;
}

function selectedId(select) {
  return select.selectedOptions[0]?.dataset.id || select.value;
}

function fallbackChildren(level, parentNames) {
  if (level === "provinces") return fallbackRegions;
  const province = fallbackRegions.find((item) => item.name === parentNames.province);
  if (level === "regencies") return province?.regencies || [];
  const regency = province?.regencies.find((item) => item.name === parentNames.regency);
  if (level === "districts") return regency?.districts || [];
  const district = regency?.districts.find((item) => item.name === parentNames.district);
  return district?.villages || [];
}

async function loadRegionOptions(level, parentId, parentNames = {}) {
  const paths = {
    provinces: "provinces.json",
    regencies: `regencies/${parentId}.json`,
    districts: `districts/${parentId}.json`,
    villages: `villages/${parentId}.json`
  };
  try {
    return await loadJson(`${REGION_API}/${paths[level]}`);
  } catch (error) {
    return fallbackChildren(level, parentNames);
  }
}

async function setupRegionDropdowns() {
  const province = document.querySelector("#province");
  const regency = document.querySelector("#regency");
  const district = document.querySelector("#district");
  const village = document.querySelector("#village");
  if (!province) return;
  fillSelect(province, [], "Memuat provinsi...");
  fillSelect(regency, [], "Pilih kabupaten/kota");
  fillSelect(district, [], "Pilih kecamatan");
  fillSelect(village, [], "Pilih desa/kelurahan");
  fillSelect(province, await loadRegionOptions("provinces"), "Pilih provinsi");
  province.addEventListener("change", async () => {
    fillSelect(regency, [], "Memuat kabupaten/kota...");
    fillSelect(district, [], "Pilih kecamatan");
    fillSelect(village, [], "Pilih desa/kelurahan");
    const options = province.value ? await loadRegionOptions("regencies", selectedId(province), { province: province.value }) : [];
    fillSelect(regency, options, "Pilih kabupaten/kota");
  });
  regency.addEventListener("change", async () => {
    fillSelect(district, [], "Memuat kecamatan...");
    fillSelect(village, [], "Pilih desa/kelurahan");
    const options = regency.value ? await loadRegionOptions("districts", selectedId(regency), { province: province.value, regency: regency.value }) : [];
    fillSelect(district, options, "Pilih kecamatan");
  });
  district.addEventListener("change", async () => {
    fillSelect(village, [], "Memuat desa/kelurahan...");
    const options = district.value ? await loadRegionOptions("villages", selectedId(district), { province: province.value, regency: regency.value, district: district.value }) : [];
    fillSelect(village, options, "Pilih desa/kelurahan");
  });
}

function openOrder(productId) {
  selectedProduct = products.find((item) => item.id === productId);
  if (!selectedProduct) return;
  document.querySelector("#modalProduct").textContent = `${selectedProduct.name}`;
  const sizes = selectedProduct.sizesPricing ? Object.keys(selectedProduct.sizesPricing) : selectedProduct.sizes || [];
  const sizeSelect = document.querySelector("#size");
  const colorSelect = document.querySelector("#color");
  fillSelect(sizeSelect, sizes, "Pilih ukuran");
  fillSelect(colorSelect, selectedProduct.colors, "Pilih warna");
  if (selectedProduct.selectedSize) sizeSelect.value = selectedProduct.selectedSize;
  if (selectedProduct.selectedColor) colorSelect.value = selectedProduct.selectedColor;
  document.querySelector("#qty").value = 1;
  document.querySelector("#orderModal").classList.add("open");
}

function closeOrder() {
  document.querySelector("#orderModal")?.classList.remove("open");
}

function saveOrder(order) {
  const orders = JSON.parse(localStorage.getItem("urbanfleece_orders") || "[]");
  orders.unshift(order);
  localStorage.setItem("urbanfleece_orders", JSON.stringify(orders));
}

function setupOrderModal() {
  const modal = document.querySelector("#orderModal");
  const form = document.querySelector("#orderForm");
  if (!modal || !form) return;
  setupRegionDropdowns();
  document.addEventListener("click", (event) => {
    const orderButton = event.target.closest(".order-btn");
    if (orderButton) openOrder(orderButton.dataset.id);
    if (event.target.matches("[data-close]")) closeOrder();
  });
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeOrder();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    let basePrice = selectedProduct.price;
    if (selectedProduct.sizesPricing && data.size && selectedProduct.sizesPricing[data.size]) {
      basePrice = selectedProduct.sizesPricing[data.size].price1;
    }
    const total = basePrice * Number(data.qty || 1);
    const order = {
      id: `UF-${Date.now()}`,
      date: new Date().toISOString(),
      status: "proses",
      product: selectedProduct.name,
      price: basePrice,
      total,
      ...data
    };
    saveOrder(order);
    const text = [
      `Halo ${config.storeName}, saya mau pesan:`,
      `Produk: ${order.product}`,
      `Ukuran/Warna: ${order.size} / ${order.color}`,
      `Jumlah: ${order.qty}`,
      `Total estimasi: ${rupiah(total)}`,
      `Nama: ${order.name}`,
      `HP: ${order.phone}`,
      `Alamat: ${order.address}, ${order.village}, ${order.district}, ${order.regency}, ${order.province}`,
      `Pembayaran: ${order.payment}`,
      order.note ? `Catatan: ${order.note}` : ""
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank");
    closeOrder();
    form.reset();
  });
}

function mountShared() {
  document.querySelectorAll("[data-store-name]").forEach((node) => { node.textContent = config.storeName; });
  document.querySelectorAll("[data-wa-link]").forEach((node) => { node.href = `https://wa.me/${config.whatsappNumber}`; });
  const year = document.querySelector("#year");
  if (year) year.textContent = new Date().getFullYear();
}

document.addEventListener("DOMContentLoaded", async () => {
  mountShared();
  await initData();
  renderProducts(products.slice(0, 4), "#featuredGrid");
  renderProducts();
  setupCatalogFilters();
  renderDetail();
  setupOrderModal();
});
