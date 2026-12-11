let productList = [];

const STATUS_CLASS_MAP = {
  待處理: "status-pending",
  報價中: "status-quoting",
  已回覆: "status-replied",
  已結案: "status-closed",
};

function renderStatusBadge(status) {
  const cls = STATUS_CLASS_MAP[status] || "status-closed";
  return `<span class="status-badge ${cls}">${escapeHtml(status)}</span>`;
}

async function loadProductOptions() {
  const select = document.getElementById("product-select");
  try {
    const res = await fetch(`${API_BASE}/api/products?active_only=true`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    productList = await res.json();

    if (!productList.length) {
      select.innerHTML = '<option value="">目前無上架產品</option>';
      return;
    }

    select.innerHTML = productList
      .map(
        (p) =>
          `<option value="${escapeHtml(p.id)}">${escapeHtml(p.id)} - ${escapeHtml(p.name)} (NT$ ${Number(p.price).toLocaleString()})</option>`
      )
      .join("");

    const params = new URLSearchParams(window.location.search);
    const preselected = params.get("product");
    if (preselected && productList.some((p) => p.id === preselected)) {
      select.value = preselected;
    }

    updateEstimate();
  } catch (err) {
    select.innerHTML = '<option value="">載入產品失敗</option>';
    showToast(`載入產品選項失敗：${err.message}`, "error");
  }
}

function updateEstimate() {
  const select = document.getElementById("product-select");
  const qtyInput = document.getElementById("quantity");
  const selected = productList.find((p) => p.id === select.value);
  if (!selected) return;

  const unitPrice = Number(selected.price);
  const parsedQty = parseInt(qtyInput.value, 10);
  const qty = Number.isFinite(parsedQty) && parsedQty >= 1 ? parsedQty : 1;
  const subtotal = unitPrice * qty;

  const shippingFee = 150;
  const total = subtotal + shippingFee;

  document.getElementById("unit-price").textContent = `NT$ ${unitPrice.toLocaleString()}`;
  document.getElementById("estimated-total").textContent = `NT$ ${total.toLocaleString()}`;
  document.getElementById("estimated-total").dataset.rawTotal = String(total);
}

async function loadInquiries() {
  const tbody = document.getElementById("inquiry-tbody");
  try {
    const res = await fetch(`${API_BASE}/api/inquiries`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="muted">目前沒有詢價紀錄。</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map(
        (r) => `
        <tr>
          <td>#${escapeHtml(r.id)}</td>
          <td>${escapeHtml(r.customer_name)}<br /><span class="muted">${escapeHtml(r.company)}</span></td>
          <td>${escapeHtml(r.product_name)} (${escapeHtml(r.product_id)})</td>
          <td>${escapeHtml(r.quantity)}</td>
          <td>NT$ ${Number(r.estimated_total).toLocaleString()}</td>
          <td>${renderStatusBadge(r.status)}</td>
          <td>${r.admin_reply ? escapeHtml(r.admin_reply) : '<span class="muted">尚未回覆</span>'}</td>
          <td>${escapeHtml(r.created_at)}</td>
        </tr>
      `
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="color:#b91c1c;">載入詢價紀錄失敗：${escapeHtml(err.message)}</td></tr>`;
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  const msg = document.getElementById("form-message");
  const qtyInput = document.getElementById("quantity");
  const parsedQty = parseInt(qtyInput.value, 10);

  if (!Number.isFinite(parsedQty) || parsedQty < 1) {
    qtyInput.value = "1";
    updateEstimate();
    showToast("採購數量至少需為 1", "error");
    return;
  }

  updateEstimate();
  msg.style.color = "var(--text-muted)";
  msg.textContent = "送出中...";

  const rawTotal = document.getElementById("estimated-total").dataset.rawTotal || "0";

  const payload = {
    customer_name: document.getElementById("customer-name").value.trim(),
    company: document.getElementById("company").value.trim(),
    email: document.getElementById("email").value.trim(),
    product_id: document.getElementById("product-select").value,
    quantity: parsedQty,
    estimated_total: Number(rawTotal),
    notes: document.getElementById("notes").value.trim(),
  };

  try {
    const res = await fetch(`${API_BASE}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      msg.style.color = "#b91c1c";
      msg.textContent = `送出失敗：${err.detail || res.status}`;
      return;
    }
    msg.style.color = "#15803d";
    msg.textContent = "詢價單已成功送出，我們將盡快與您聯繫！";
    showToast("詢價單已成功送出", "success");
    document.getElementById("inquiry-form").reset();
    document.getElementById("quantity").value = "2";
    updateEstimate();
    loadInquiries();
  } catch (err) {
    msg.style.color = "#b91c1c";
    msg.textContent = `送出失敗：${err.message}`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProductOptions();
  loadInquiries();

  document.getElementById("product-select").addEventListener("change", updateEstimate);
  document.getElementById("quantity").addEventListener("input", updateEstimate);
  document.getElementById("inquiry-form").addEventListener("submit", handleSubmit);
});
