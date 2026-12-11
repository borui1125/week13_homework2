const API_BASE = "";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message, type = "info") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("aero_user") || "null");
  } catch {
    return null;
  }
}

function renderUserPanel() {
  const container = document.getElementById("user-panel");
  if (!container) return;

  const user = getCurrentUser();
  if (user) {
    const roleLabel = user.role === "admin" ? "管理員" : "客戶";
    container.innerHTML = `
      <span class="user-badge">
        <span class="user-dot"></span>
        <span>${escapeHtml(user.display_name)}</span>
        <span class="user-role">${escapeHtml(roleLabel)}</span>
      </span>
      <button type="button" id="btn-logout" class="btn btn-ghost-light btn-sm">登出</button>
    `;
    document.getElementById("btn-logout").addEventListener("click", () => {
      localStorage.removeItem("aero_user");
      window.location.reload();
    });
  } else {
    container.innerHTML = `
      <input type="text" id="login-user" placeholder="帳號" value="jack" aria-label="帳號" />
      <input type="password" id="login-pass" placeholder="密碼" value="aero123" aria-label="密碼" />
      <button type="button" id="btn-login" class="btn btn-light btn-sm">登入</button>
    `;

    const doLogin = async () => {
      const username = document.getElementById("login-user").value.trim();
      const password = document.getElementById("login-pass").value;
      const loginBtn = document.getElementById("btn-login");

      if (!username || !password) {
        showToast("請輸入帳號與密碼", "error");
        return;
      }

      loginBtn.disabled = true;
      loginBtn.textContent = "登入中...";

      try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          const detail = typeof errData.detail === "string" ? errData.detail : "帳號或密碼錯誤";
          showToast(`登入失敗：${detail}`, "error");
          return;
        }
        const userData = await res.json();
        localStorage.setItem("aero_user", JSON.stringify(userData));
        window.location.reload();
      } catch (err) {
        showToast(`登入連線失敗：${err.message}`, "error");
      } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "登入";
      }
    };

    document.getElementById("btn-login").addEventListener("click", doLogin);
    ["login-user", "login-pass"].forEach((id) => {
      document.getElementById(id).addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doLogin();
        }
      });
    });
  }
}
