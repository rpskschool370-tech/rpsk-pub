// Shared by login pages and all dashboard pages.
// Backend = Google Apps Script Web App (reads/writes a Google Sheet).
//
// IMPORTANT: paste your deployed Apps Script Web App URL below.
// You get this URL after Deploy -> New deployment -> Web app in the
// Apps Script editor. See README.md for the full setup steps.

const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxHdXR4XO5NOpHD298f3Fr3_qwoPsHLqpTZXZASaKEIjHJt-Vxt3lWiZhxHZJ3vAjZ6/exec";

const API = {
  async call(action, payload = {}) {
    if (APPS_SCRIPT_URL.indexOf("PASTE_YOUR") === 0) {
      throw new Error("Pehle api.js mein APPS_SCRIPT_URL set karein (README.md dekhein)");
    }
    const token = localStorage.getItem("rpsk_token");
    // Content-Type intentionally left as the fetch default (text/plain) —
    // Apps Script's CORS handling doesn't like a manual application/json
    // header on cross-origin requests, so we avoid it and just JSON.stringify
    // the body; doPost() on the Apps Script side parses it fine either way.
    const res = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ action, token, ...payload }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
  },

  login(username, password, role) {
    return this.call("login", { username, password, role });
  },
  logout() {
    return this.call("logout");
  },
  me() {
    return this.call("me");
  },
  changePassword(oldPassword, newPassword) {
    return this.call("changePassword", { oldPassword, newPassword });
  },
  addUser(payload) {
    return this.call("addUser", payload);
  },
  listUsers(role) {
    return this.call("listUsers", { role });
  },
  deleteUser(id) {
    return this.call("deleteUser", { id });
  },
  listStudents() {
    return this.call("listStudents");
  },
  addMarks(payload) {
    return this.call("addMarks", payload);
  },
  getMarks(studentId) {
    return this.call("getMarks", { studentId });
  },
  deleteMarks(id) {
    return this.call("deleteMarks", { id });
  },
  getNotices() {
    return this.call("listNotices");
  },
  listNotices() {
    return this.call("listNotices");
  },
  addNotice(title, message) {
    return this.call("addNotice", { title, message });
  },
  deleteNotice(id) {
    return this.call("deleteNotice", { id });
  },
  submitAdmission(payload) {
    return this.call("submitAdmission", payload);
  },
  listAdmissions() {
    return this.call("listAdmissions");
  },
  approveAdmission(id) {
    return this.call("approveAdmission", { id });
  },
  rejectAdmission(id) {
    return this.call("rejectAdmission", { id });
  },
};

async function requireLogin(expectedRole) {
  const loginPage = (expectedRole || "admin") + "-login.html";
  const token = localStorage.getItem("rpsk_token");
  if (!token) {
    window.location.href = loginPage;
    return null;
  }
  try {
    const { user } = await API.me();
    if (expectedRole && user.role !== expectedRole) {
      window.location.href = loginPage;
      return null;
    }
    localStorage.setItem("rpsk_user", JSON.stringify(user));
    return user;
  } catch (e) {
    window.location.href = loginPage;
    return null;
  }
}

function logout() {
  const userJson = localStorage.getItem("rpsk_user");
  const role = userJson ? JSON.parse(userJson).role : "admin";
  API.logout().finally(() => {
    localStorage.removeItem("rpsk_token");
    localStorage.removeItem("rpsk_user");
    window.location.href = role + "-login.html";
  });
}

function toast(msg, isError) {
  const el = document.getElementById("toast");
  if (!el) return alert(msg);
  el.textContent = msg;
  el.className = "toast show" + (isError ? " error" : "");
  setTimeout(() => (el.className = "toast"), 2800);
}

// ---------- Remember Me (sirf username save hota hai) ----------

function saveRememberedLogin(role, username) {
  localStorage.setItem("rpsk_remember_" + role, JSON.stringify({ username }));
}

function clearRememberedLogin(role) {
  localStorage.removeItem("rpsk_remember_" + role);
}

function loadRememberedLogin(role) {
  try {
    const saved = JSON.parse(localStorage.getItem("rpsk_remember_" + role));
    return saved ? { username: saved.username, password: "" } : null;
  } catch (e) {
    return null;
  }
}

// Pehle se browser mein save password hata dein
["admin", "teacher", "student"].forEach((role) => {
  const saved = loadRememberedLogin(role);
  if (saved) saveRememberedLogin(role, saved.username);
});