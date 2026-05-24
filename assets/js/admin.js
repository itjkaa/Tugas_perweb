if (sessionStorage.getItem("urbanfleece_admin") !== "true") location.href = "login.html";

const money = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value || 0);
let products = [];
let orders = JSON.parse(localStorage.getItem("urbanfleece_orders") || "[]");

async function loadProducts() {
  const saved = localStorage.getItem("urbanfleece_products");
  if (saved) {
    products = JSON.parse(saved);
  } else {
    products = await fetch("../data/products.json").then((response) => response.json());
    saveProducts();
  }
}

function saveProducts() {
  localStorage.setItem("urbanfleece_products", JSON.stringify(products));
}

function saveOrders() {
  localStorage.setItem("urbanfleece_orders", JSON.stringify(orders));
}

function renderStats() {
  document.querySelector("#statOrders").textContent = orders.length;
  document.querySelector("#statProducts").textContent = products.length;
  document.querySelector("#statRevenue").textContent = money(orders.reduce((sum, order) => sum + Number(order.total || 0), 0));
}

function renderProducts() {
  document.querySelector("#productTable").innerHTML = `
    <table>
      <thead><tr><th>Produk</th><th>Harga</th><th>Varian</th><th>Stok</th><th>Aksi</th></tr></thead>
      <tbody>${products.map((item) => `
        <tr>
          <td><strong>${item.name}</strong><br><span class="muted">${item.category}</span></td>
          <td>${money(item.price)}</td>
          <td>${item.colors.join(", ")}<br>${item.sizes.join(", ")}</td>
          <td>${item.stock}</td>
          <td><button class="btn secondary edit-product" data-id="${item.id}">Edit</button> <button class="btn red delete-product" data-id="${item.id}">Hapus</button></td>
        </tr>`).join("")}</tbody>
    </table>
  `;
}

function renderOrders() {
  document.querySelector("#orderTable").innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Pelanggan</th><th>Pesanan</th><th>Alamat</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${orders.map((item) => `
        <tr>
          <td>${item.id}<br><span class="muted">${new Date(item.date).toLocaleString("id-ID")}</span></td>
          <td><strong>${item.name}</strong><br>${item.phone}</td>
          <td>${item.product}<br>${item.size}/${item.color} x ${item.qty}</td>
          <td>${item.village}, ${item.district}, ${item.regency}</td>
          <td>${money(item.total)}</td>
          <td><select class="status-select" data-id="${item.id}"><option ${item.status === "proses" ? "selected" : ""}>proses</option><option ${item.status === "selesai" ? "selected" : ""}>selesai</option></select></td>
        </tr>`).join("") || `<tr><td colspan="6">Belum ada pesanan.</td></tr>`}</tbody>
    </table>
  `;
}

function resetForm() {
  document.querySelector("#productForm").reset();
  document.querySelector("#productForm [name=id]").value = "";
}

function download(filename, text) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows) {
  const headers = ["id", "date", "name", "phone", "product", "qty", "total", "payment", "status"];
  const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [headers.join(","), ...rows.map((row) => headers.map((key) => escape(row[key])).join(","))].join("\n");
}

document.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (tab) {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".admin-view").forEach((view) => { view.hidden = view.id !== tab.dataset.tab; });
  }
  const edit = event.target.closest(".edit-product");
  if (edit) {
    const product = products.find((item) => item.id === edit.dataset.id);
    const form = document.querySelector("#productForm");
    Object.entries(product).forEach(([key, value]) => {
      if (form.elements[key]) form.elements[key].value = Array.isArray(value) ? value.join(", ") : value;
    });
    scrollTo({ top: 0, behavior: "smooth" });
  }
  const del = event.target.closest(".delete-product");
  if (del && confirm("Hapus produk ini?")) {
    products = products.filter((item) => item.id !== del.dataset.id);
    saveProducts();
    renderProducts();
    renderStats();
  }
});

document.querySelector("#productForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  const product = {
    ...data,
    id: data.id || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    price: Number(data.price),
    stock: Number(data.stock),
    colors: data.colors.split(",").map((item) => item.trim()).filter(Boolean),
    sizes: data.sizes.split(",").map((item) => item.trim()).filter(Boolean)
  };
  products = products.filter((item) => item.id !== product.id);
  products.unshift(product);
  saveProducts();
  resetForm();
  renderProducts();
  renderStats();
});

document.addEventListener("change", (event) => {
  const select = event.target.closest(".status-select");
  if (!select) return;
  const order = orders.find((item) => item.id === select.dataset.id);
  order.status = select.value;
  saveOrders();
});

document.querySelector("#exportJson").addEventListener("click", () => download("urbanfleece-orders.json", JSON.stringify(orders, null, 2)));
document.querySelector("#exportCsv").addEventListener("click", () => download("urbanfleece-orders.csv", toCsv(orders)));
document.querySelector("#seedOrders").addEventListener("click", () => {
  orders.unshift({
    id: `UF-${Date.now()}`,
    date: new Date().toISOString(),
    status: "proses",
    name: "Raka Demo",
    phone: "081234567890",
    product: products[0]?.name || "Midnight Core Hoodie",
    size: "L",
    color: "Hitam",
    qty: 1,
    total: products[0]?.price || 249000,
    payment: "COD",
    village: "Dago",
    district: "Coblong",
    regency: "Kota Bandung"
  });
  saveOrders();
  renderOrders();
  renderStats();
});
document.querySelector("#logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("urbanfleece_admin");
  location.href = "login.html";
});

loadProducts().then(() => {
  renderStats();
  renderProducts();
  renderOrders();
});
