let draftItems = [];
let loadedProducts = [];

async function loadProducts() {
  const category = document.getElementById("category-select").value;
  const keyword = document.getElementById("keyword-input").value.trim();

  const params = new URLSearchParams();
  params.set("active_only", "true");
  if (category && category !== "全部") {
    params.set("category", category);
  }
  if (keyword) {
    params.set("keyword", keyword);
  }

  const grid = document.getElementById("product-grid");
  grid.innerHTML = '<p class="muted">載入中...</p>';

  try {
    const res = await fetch(`${API_BASE}/api/products?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    loadedProducts = await res.json();

    if (!loadedProducts.length) {
      grid.innerHTML = '<p class="muted">找不到符合條件的產品。</p>';
      return;
    }

    grid.innerHTML = loadedProducts
      .map(
        (p) => `
        <article class="product-card">
          <div class="product-img-wrap">
            <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" />
          </div>
          <div class="product-body">
            <div class="product-meta">
              <span class="category-pill">${escapeHtml(p.category)}</span>
              <span class="product-id">${escapeHtml(p.id)}</span>
            </div>
            <h3>${escapeHtml(p.name)}</h3>
            <p class="product-specs">${escapeHtml(p.specs)}</p>
            <div class="price-text">NT$ ${Number(p.price).toLocaleString()}</div>
            <div class="product-actions">
              <button type="button" class="btn btn-secondary" data-add-draft="${escapeHtml(p.id)}">加入暫存</button>
              <a class="btn btn-primary" href="inquiry.html?product=${encodeURIComponent(p.id)}">立即詢價</a>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  } catch (err) {
    grid.innerHTML = `<p style="color:#b91c1c;">載入產品失敗：${escapeHtml(err.message)}</p>`;
  }
}

function addToDraft(productId) {
  const product = loadedProducts.find((p) => p.id === productId);
  if (!product) return;

  draftItems.push({
    id: product.id,
    name: product.name,
    price: Number(product.price),
  });
  renderDraftList();
  showToast(`已將「${product.name}」加入暫存清單`, "success");
}

function removeFromDraft(index) {
  draftItems.splice(index, 1);
  renderDraftList();
}

function renderDraftList() {
  const ul = document.getElementById("draft-list");
  const summary = document.getElementById("draft-summary");

  if (!draftItems.length) {
    ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
    summary.hidden = true;
    summary.innerHTML = "";
    return;
  }

  ul.innerHTML = draftItems
    .map(
      (item, idx) => `
      <li class="draft-item">
        <span>#${idx + 1} [${escapeHtml(item.id)}] <strong>${escapeHtml(item.name)}</strong> — NT$ ${item.price.toLocaleString()}</span>
        <button type="button" class="btn btn-danger-outline btn-sm" data-remove-draft="${idx}">移除</button>
      </li>
    `
    )
    .join("");

  const total = draftItems.reduce((sum, item) => sum + item.price, 0);
  summary.hidden = false;
  summary.innerHTML = `
    <span>共 ${draftItems.length} 項暫存商品</span>
    <span class="estimate-total-value">參考小計：NT$ ${total.toLocaleString()}</span>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProducts();

  document.getElementById("btn-search").addEventListener("click", loadProducts);
  document.getElementById("category-select").addEventListener("change", loadProducts);
  document.getElementById("keyword-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      loadProducts();
    }
  });

  document.getElementById("product-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-draft]");
    if (btn) {
      addToDraft(btn.dataset.addDraft);
    }
  });

  document.getElementById("draft-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-draft]");
    if (btn) {
      removeFromDraft(Number(btn.dataset.removeDraft));
    }
  });

  document.getElementById("btn-clear-draft").addEventListener("click", () => {
    if (!draftItems.length) return;
    draftItems = [];
    renderDraftList();
    showToast("已清空暫存清單", "info");
  });
});
