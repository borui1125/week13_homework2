function checkAdminNotice() {
  const notice = document.getElementById("admin-auth-notice");
  if (!notice) return;

  const user = getCurrentUser();
  if (!user) {
    notice.hidden = false;
    notice.textContent = "提醒：您尚未登入，建議於右上角使用管理員帳號（例如 jack / aero123 或 merry / aero123）登入後再進行後台操作。";
  } else if (user.role !== "admin") {
    notice.hidden = false;
    notice.textContent = `提醒：目前登入帳號「${user.display_name}」為一般客戶權限，建議切換為管理員帳號再進行後台異動。`;
  } else {
    notice.hidden = true;
    notice.textContent = "";
  }
}

async function loadAdminProducts() {
  const tbody = document.getElementById("admin-products-tbody");
  try {
    const res = await fetch(`${API_BASE}/api/products`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const products = await res.json();

    tbody.innerHTML = products
      .map(
        (p) => `
        <tr>
          <td><code>${escapeHtml(p.id)}</code></td>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td><span class="category-pill">${escapeHtml(p.category)}</span></td>
          <td>${p.is_active ? '<span class="badge-on">上架中</span>' : '<span class="badge-off">已下架</span>'}</td>
          <td>
            <input type="number" id="price-${escapeHtml(p.id)}" value="${escapeHtml(p.price)}" min="0" step="1" style="width:110px;" aria-label="${escapeHtml(p.name)} 定價" />
          </td>
          <td>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" data-save-price="${escapeHtml(p.id)}">更新定價</button>
              <button type="button" class="btn btn-secondary btn-sm" data-toggle-active="${escapeHtml(p.id)}" data-next-active="${!p.is_active}">
                ${p.is_active ? "設為下架" : "重新上架"}
              </button>
            </div>
          </td>
        </tr>
      `
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:#b91c1c;">載入商品失敗：${escapeHtml(err.message)}</td></tr>`;
  }
}

async function savePrice(productId) {
  const input = document.getElementById(`price-${productId}`);
  const raw = input ? input.value.trim() : "";
  const price = Number(raw);

  if (raw === "" || !Number.isInteger(price) || price < 0) {
    showToast("請輸入大於或等於 0 的整數定價", "error");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ price }),
    });
    if (res.ok) {
      showToast(`已更新 ${productId} 定價為 NT$ ${price.toLocaleString()}`, "success");
      loadAdminProducts();
    } else {
      showToast("更新定價失敗", "error");
    }
  } catch (err) {
    showToast(`更新定價失敗：${err.message}`, "error");
  }
}

async function toggleActive(productId, nextActive) {
  try {
    const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: nextActive }),
    });
    if (res.ok) {
      showToast(`已將 ${productId} 狀態改為：${nextActive ? "上架中" : "已下架"}`, "success");
      loadAdminProducts();
    } else {
      showToast("切換上下架失敗", "error");
    }
  } catch (err) {
    showToast(`切換上下架失敗：${err.message}`, "error");
  }
}

async function loadAdminInquiries() {
  const tbody = document.getElementById("admin-inquiries-tbody");
  try {
    const res = await fetch(`${API_BASE}/api/inquiries`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted">目前沒有詢價單。</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map(
        (r) => `
        <tr>
          <td>#${escapeHtml(r.id)}</td>
          <td>
            <strong>${escapeHtml(r.customer_name)}</strong><br />
            <span class="muted">${escapeHtml(r.company)}</span><br />
            <span class="muted">${escapeHtml(r.email)}</span>
          </td>
          <td>${escapeHtml(r.product_name)}<br /><span class="muted">數量：${escapeHtml(r.quantity)}</span></td>
          <td>NT$ ${Number(r.estimated_total).toLocaleString()}</td>
          <td>
            <select id="status-${escapeHtml(r.id)}" aria-label="詢價單 #${escapeHtml(r.id)} 狀態">
              <option value="待處理" ${r.status === "待處理" ? "selected" : ""}>待處理</option>
              <option value="報價中" ${r.status === "報價中" ? "selected" : ""}>報價中</option>
              <option value="已回覆" ${r.status === "已回覆" ? "selected" : ""}>已回覆</option>
              <option value="已結案" ${r.status === "已結案" ? "selected" : ""}>已結案</option>
            </select>
          </td>
          <td>
            <textarea id="reply-${escapeHtml(r.id)}" rows="2" style="width:220px;" placeholder="輸入業務回覆...">${escapeHtml(r.admin_reply || "")}</textarea>
          </td>
          <td>
            <button type="button" class="btn btn-primary btn-sm" data-save-inquiry="${escapeHtml(r.id)}">儲存回覆</button>
          </td>
        </tr>
      `
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:#b91c1c;">載入詢價單失敗：${escapeHtml(err.message)}</td></tr>`;
  }
}

async function saveInquiryReply(inquiryId) {
  const status = document.getElementById(`status-${inquiryId}`).value;
  const admin_reply = document.getElementById(`reply-${inquiryId}`).value.trim();

  try {
    const res = await fetch(`${API_BASE}/api/inquiries/${encodeURIComponent(inquiryId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, admin_reply }),
    });
    if (res.ok) {
      showToast(`已更新詢價單 #${inquiryId}`, "success");
      loadAdminInquiries();
    } else {
      showToast("更新詢價單失敗", "error");
    }
  } catch (err) {
    showToast(`更新詢價單失敗：${err.message}`, "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  checkAdminNotice();
  loadAdminProducts();
  loadAdminInquiries();

  document.getElementById("admin-products-tbody").addEventListener("click", (e) => {
    const saveBtn = e.target.closest("[data-save-price]");
    if (saveBtn) {
      savePrice(saveBtn.dataset.savePrice);
      return;
    }
    const toggleBtn = e.target.closest("[data-toggle-active]");
    if (toggleBtn) {
      toggleActive(toggleBtn.dataset.toggleActive, toggleBtn.dataset.nextActive === "true");
    }
  });

  document.getElementById("admin-inquiries-tbody").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-save-inquiry]");
    if (btn) {
      saveInquiryReply(Number(btn.dataset.saveInquiry));
    }
  });
});
