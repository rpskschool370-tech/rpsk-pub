// ====== Shared dashboard helpers ======

function requireAuth(expectedRole) {
  const token = localStorage.getItem("rpsk_token");
  const userRaw = localStorage.getItem("rpsk_user");
  if (!token || !userRaw) {
    window.location.href = expectedRole + "-login.html";
    return null;
  }
  let user;
  try { user = JSON.parse(userRaw); } catch (e) { user = null; }
  if (!user || user.role !== expectedRole) {
    window.location.href = expectedRole + "-login.html";
    return null;
  }
  return user;
}

async function doLogout() {
  try { await API.logout(); } catch (e) { /* ignore */ }
  localStorage.removeItem("rpsk_token");
  localStorage.removeItem("rpsk_user");
  window.location.href = "new.html";
}

function showToast(message, isError) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = "toast show" + (isError ? " error" : "");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { toast.className = "toast"; }, 3000);
}

function initSidebar() {
  document.querySelectorAll(".sidebar nav button[data-panel]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sidebar nav button").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.panel).classList.add("active");
    });
  });
}

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
