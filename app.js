const STORAGE_KEY = "sevasetu-json-db-v2";
const SESSION_KEY = "sevasetu-current-user-v2";

const state = {
  data: null,
  user: null,
  view: "dashboard",
  search: "",
  status: "All",
  category: "All"
};

const fallbackDatabase = {
  appName: "SevaSetu",
  updatedAt: "2026-05-22T00:00:00.000Z",
  categories: ["Plumber", "Gas Leak", "Sanitation", "Carpenter", "Electrician", "Cleaning"],
  users: [
    { id: "USR-101", role: "resident", name: "Neha Gupta", phone: "9876501234", password: "1234", address: "A-204, Green Heights" },
    { id: "USR-102", role: "resident", name: "Amit Tiwari", phone: "9876512345", password: "1234", address: "C-701, Green Heights" },
    { id: "USR-201", role: "helper", helperId: "HLP-101", name: "Ramesh Kumar", phone: "9811122233", password: "1234" },
    { id: "USR-202", role: "helper", helperId: "HLP-102", name: "Imran Ali", phone: "9822233344", password: "1234" }
  ],
  helpers: [
    { id: "HLP-101", name: "Ramesh Kumar", phone: "9811122233", area: "Green Heights Gate 2", distanceKm: 0.8, rating: 4.8, available: true, skills: ["Plumber", "Sanitation"] },
    { id: "HLP-102", name: "Imran Ali", phone: "9822233344", area: "Market Road", distanceKm: 1.1, rating: 4.7, available: true, skills: ["Gas Leak", "Plumber"] },
    { id: "HLP-103", name: "Sanjay Verma", phone: "9833344455", area: "Sector 9", distanceKm: 1.6, rating: 4.5, available: false, skills: ["Carpenter", "Electrician"] },
    { id: "HLP-104", name: "Pooja Singh", phone: "9844455566", area: "Lake View Colony", distanceKm: 0.6, rating: 4.9, available: true, skills: ["Cleaning", "Sanitation"] },
    { id: "HLP-105", name: "Arvind Patel", phone: "9855566677", area: "Main Chowk", distanceKm: 1.3, rating: 4.6, available: true, skills: ["Electrician", "Carpenter"] }
  ],
  requests: [
    { id: "REQ-240501", userId: "USR-101", resident: "Neha Gupta", phone: "9876501234", address: "A-204, Green Heights", category: "Plumber", priority: "High", requestedDate: "2026-05-22", preferredTime: "10:30", description: "Kitchen sink pipe is leaking continuously.", status: "Accepted", helperId: "HLP-101", createdAt: "2026-05-21T08:20:00.000Z" },
    { id: "REQ-240502", userId: "USR-102", resident: "Amit Tiwari", phone: "9876512345", address: "C-701, Green Heights", category: "Gas Leak", priority: "Emergency", requestedDate: "2026-05-22", preferredTime: "09:00", description: "Gas smell near cylinder regulator, immediate help required.", status: "Pending", helperId: null, createdAt: "2026-05-21T09:05:00.000Z" },
    { id: "REQ-240503", userId: "USR-101", resident: "Neha Gupta", phone: "9876501234", address: "A-204, Green Heights", category: "Cleaning", priority: "Normal", requestedDate: "2026-05-20", preferredTime: "16:00", description: "Staircase cleaning needed after renovation dust.", status: "Completed", helperId: "HLP-104", createdAt: "2026-05-20T11:30:00.000Z" }
  ]
};

const serviceIcons = {
  Plumber: "Pipe",
  "Gas Leak": "Gas",
  Sanitation: "Clean",
  Carpenter: "Wood",
  Electrician: "Power",
  Cleaning: "Mop"
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

document.addEventListener("DOMContentLoaded", init);

async function init() {
  state.data = await loadDatabase();
  migrateDatabase();
  state.user = getStoredUser();
  bindEvents();
  syncAuthState();
}

async function loadDatabase() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);

  let seedData = fallbackDatabase;
  try {
    const response = await fetch("data/database.json");
    if (response.ok) seedData = await response.json();
  } catch (error) {
    console.info("Using built-in JSON database fallback.", error);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seedData));
  return seedData;
}

function migrateDatabase() {
  state.data.users = state.data.users || fallbackDatabase.users;
  state.data.requests = state.data.requests.map((request) => ({
    ...request,
    userId: request.userId || findUserByPhone(request.phone)?.id || "USR-101",
    requestedDate: request.requestedDate || request.createdAt.slice(0, 10)
  }));
  saveDatabase();
}

function saveDatabase() {
  state.data.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function getStoredUser() {
  const saved = localStorage.getItem(SESSION_KEY);
  if (!saved) return null;
  const session = JSON.parse(saved);
  return state.data.users.find((user) => user.id === session.id) || null;
}

function bindEvents() {
  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => showView(tab.dataset.view));
  });

  $$("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.jump));
  });

  $$(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchAuthTab(tab.dataset.authTab));
  });

  $("#registerRole").addEventListener("change", updateRegisterRole);
  $("#loginForm").addEventListener("submit", handleLogin);
  $("#registerForm").addEventListener("submit", handleRegister);
  $("#logoutBtn").addEventListener("click", logout);
  $("#bookingForm").addEventListener("submit", handleBooking);
  $("#searchInput").addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    renderRequests();
  });
  $("#statusFilter").addEventListener("change", (event) => {
    state.status = event.target.value;
    renderRequests();
  });
  $("#categoryFilter").addEventListener("change", (event) => {
    state.category = event.target.value;
    renderRequests();
  });
  $("#resetBtn").addEventListener("click", resetDemo);
  $("#exportBtn").addEventListener("click", exportJson);
}

function switchAuthTab(tabName) {
  $$(".auth-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.authTab === tabName));
  $$(".auth-form").forEach((form) => form.classList.toggle("active", form.id === `${tabName}Form`));
}

function updateRegisterRole() {
  const isHelper = $("#registerRole").value === "helper";
  $$(".helper-only").forEach((item) => item.classList.toggle("hidden", !isHelper));
}

function handleLogin(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const phone = formData.get("phone").trim();
  const password = formData.get("password");
  const user = state.data.users.find((item) => item.phone === phone && item.password === password);

  if (!user) {
    toast("Invalid phone number or password.");
    return;
  }

  state.user = user;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id }));
  event.target.reset();
  syncAuthState();
  toast(`Welcome, ${user.name}.`);
}

function handleRegister(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const phone = formData.get("phone").trim();

  if (findUserByPhone(phone)) {
    toast("This phone number is already registered.");
    return;
  }

  const role = formData.get("role");
  const name = formData.get("name").trim();
  const area = formData.get("area").trim();
  const user = {
    id: `USR-${Date.now().toString().slice(-6)}`,
    role,
    name,
    phone,
    password: formData.get("password")
  };

  if (role === "resident") {
    user.address = area;
  } else {
    const helper = {
      id: `HLP-${Date.now().toString().slice(-6)}`,
      name,
      phone,
      area,
      distanceKm: 1,
      rating: 4.4,
      available: true,
      skills: [formData.get("skill")]
    };
    state.data.helpers.push(helper);
    user.helperId = helper.id;
  }

  state.data.users.push(user);
  saveDatabase();
  state.user = user;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id }));
  event.target.reset();
  updateRegisterRole();
  syncAuthState();
  toast("Account created successfully.");
}

function logout() {
  state.user = null;
  localStorage.removeItem(SESSION_KEY);
  syncAuthState();
}

function syncAuthState() {
  const isLoggedIn = Boolean(state.user);
  $("#authScreen").classList.toggle("hidden", isLoggedIn);
  $$(".app-shell").forEach((item) => item.classList.toggle("hidden", !isLoggedIn));

  if (!isLoggedIn) return;

  $("#userChip").textContent = `${state.user.name} (${state.user.role})`;
  $$("[data-role-nav]").forEach((item) => {
    item.classList.toggle("hidden", item.dataset.roleNav !== state.user.role);
  });
  fillResidentForm();
  state.view = state.user.role === "helper" && state.view === "book" ? "jobs" : state.view;
  showView(state.view);
  renderAll();
}

function showView(view) {
  if (state.user?.role === "helper" && view === "book") view = "jobs";
  state.view = view;
  $$(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.view === view));
  $$(".view").forEach((section) => section.classList.toggle("active", section.id === view));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function fillResidentForm() {
  const form = $("#bookingForm");
  form.elements.date.value = todayInputValue();
  if (state.user.role !== "resident") return;
  form.elements.resident.value = state.user.name;
  form.elements.phone.value = state.user.phone;
  form.elements.address.value = state.user.address || "";
}

function handleBooking(event) {
  event.preventDefault();
  if (state.user.role !== "resident") {
    toast("Only residents can book a service.");
    return;
  }

  const formData = new FormData(event.target);
  const category = formData.get("category");
  const helper = findBestHelper(category);
  const now = new Date();

  const request = {
    id: `REQ-${Date.now().toString().slice(-6)}`,
    userId: state.user.id,
    resident: formData.get("resident").trim(),
    phone: formData.get("phone").trim(),
    address: formData.get("address").trim(),
    category,
    priority: formData.get("priority"),
    requestedDate: formData.get("date"),
    preferredTime: formData.get("time"),
    description: formData.get("description").trim(),
    status: helper ? "Accepted" : "Pending",
    helperId: helper ? helper.id : null,
    createdAt: now.toISOString()
  };

  state.data.requests.unshift(request);
  saveDatabase();
  event.target.reset();
  fillResidentForm();
  renderAll();
  showView("jobs");
  toast(helper ? `${helper.name} assigned successfully.` : "Request saved. Helper assignment pending.");
}

function findBestHelper(category) {
  return state.data.helpers
    .filter((helper) => helper.available && helper.skills.includes(category))
    .sort((a, b) => b.rating - a.rating || a.distanceKm - b.distanceKm)[0];
}

function renderAll() {
  renderStats();
  renderRecentRequests();
  renderCategoryBars();
  renderRequests();
  renderHelpers();
}

function getVisibleRequests() {
  if (!state.user) return [];
  if (state.user.role === "resident") {
    return state.data.requests.filter((request) => request.userId === state.user.id || request.phone === state.user.phone);
  }

  const helper = getCurrentHelper();
  if (!helper) return [];
  return state.data.requests.filter((request) => (
    request.helperId === helper.id ||
    (request.status === "Pending" && helper.available && helper.skills.includes(request.category))
  ));
}

function renderStats() {
  const requests = getVisibleRequests();
  const active = requests.filter((request) => ["Pending", "Accepted"].includes(request.status)).length;
  const completed = requests.filter((request) => request.status === "Completed").length;
  const emergency = requests.filter((request) => request.priority === "Emergency" && request.status !== "Completed").length;
  const fourth = state.user.role === "helper"
    ? requests.filter((request) => request.status === "Pending").length
    : state.data.helpers.filter((helper) => helper.available).length;

  const stats = [
    [state.user.role === "helper" ? "Available Jobs" : "My Active Requests", active],
    ["Completed Work", completed],
    ["Emergency Cases", emergency],
    [state.user.role === "helper" ? "Open Leads" : "Available Helpers", fourth]
  ];

  $("#statsGrid").innerHTML = stats.map(([label, value]) => `
    <article class="stat">
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `).join("");
}

function renderRecentRequests() {
  const recent = getVisibleRequests().slice(0, 4);
  $("#recentCount").textContent = `${recent.length} latest`;
  $("#recentRequests").innerHTML = recent.length ? recent.map(renderRequestCard).join("") : emptyState("No requests yet.");
  bindRequestButtons();
}

function renderCategoryBars() {
  const counts = {};
  getVisibleRequests().forEach((request) => {
    counts[request.category] = (counts[request.category] || 0) + 1;
  });
  const max = Math.max(1, ...Object.values(counts));

  $("#categoryBars").innerHTML = state.data.categories.map((category) => {
    const count = counts[category] || 0;
    const width = Math.max(8, Math.round((count / max) * 100));
    return `
      <div class="category-row">
        <div><span>${category}</span><span>${count}</span></div>
        <div class="bar"><span style="width: ${width}%"></span></div>
      </div>
    `;
  }).join("");
}

function renderRequests() {
  let requests = getVisibleRequests();

  if (state.status !== "All") {
    requests = requests.filter((request) => request.status === state.status);
  }
  if (state.category !== "All") {
    requests = requests.filter((request) => request.category === state.category);
  }
  if (state.search) {
    requests = requests.filter((request) => {
      const helper = getHelper(request.helperId);
      return [request.resident, request.phone, request.address, request.category, request.description, helper?.name, request.requestedDate]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(state.search);
    });
  }

  $("#requestList").innerHTML = requests.length ? requests.map(renderRequestCard).join("") : emptyState("No matching service requests found.");
  bindRequestButtons();
}

function renderRequestCard(request) {
  const helper = getHelper(request.helperId);
  const priorityClass = request.priority.toLowerCase();
  const statusClass = request.status.toLowerCase();
  const created = formatDateTime(request.createdAt);
  const serviceDate = formatDate(request.requestedDate);
  const helperActions = state.user.role === "helper";
  const residentActions = state.user.role === "resident";
  const canAccept = helperActions && request.status === "Pending";
  const canComplete = helperActions && request.helperId === state.user.helperId && request.status === "Accepted";
  const canCancel = residentActions && request.status !== "Completed" && request.status !== "Cancelled";

  return `
    <article class="request-card">
      <div class="request-top">
        <div>
          <div class="request-title">
            <span class="badge">${serviceIcons[request.category] || "Help"}</span>
            <h3>${request.category} - ${request.resident}</h3>
          </div>
          <p>${request.description}</p>
        </div>
        <div>
          <span class="badge ${priorityClass}">${request.priority}</span>
          <span class="badge ${statusClass}">${request.status}</span>
        </div>
      </div>
      <div class="request-meta">
        <span><b>Phone:</b> ${request.phone}</span>
        <span><b>Address:</b> ${request.address}</span>
        <span><b>Date:</b> ${serviceDate}</span>
        <span><b>Time:</b> ${request.preferredTime}</span>
      </div>
      <div class="request-meta">
        <span><b>Helper:</b> ${helper ? helper.name : "Not assigned"}</span>
        <span><b>Contact:</b> ${helper ? helper.phone : "Pending"}</span>
        <span><b>Created:</b> ${created}</span>
        <span><b>Request ID:</b> ${request.id}</span>
      </div>
      <div class="request-actions">
        ${canAccept ? `<button class="mini-btn warn" data-action="accept" data-id="${request.id}">Accept Job</button>` : ""}
        ${canComplete ? `<button class="mini-btn good" data-action="complete" data-id="${request.id}">Complete Work</button>` : ""}
        ${canCancel ? `<button class="mini-btn danger" data-action="cancel" data-id="${request.id}">Cancel Request</button>` : ""}
      </div>
    </article>
  `;
}

function bindRequestButtons() {
  $$("[data-action]").forEach((button) => {
    button.addEventListener("click", () => updateRequest(button.dataset.id, button.dataset.action));
  });
}

function updateRequest(id, action) {
  const request = state.data.requests.find((item) => item.id === id);
  if (!request) return;

  if (action === "accept") {
    const helper = getCurrentHelper();
    if (!helper) return;
    request.status = "Accepted";
    request.helperId = helper.id;
    toast("Job accepted. Resident can see your contact number.");
  }

  if (action === "complete") {
    request.status = "Completed";
    toast("Work marked as completed.");
  }

  if (action === "cancel") {
    request.status = "Cancelled";
    toast("Request cancelled.");
  }

  saveDatabase();
  renderAll();
}

function renderHelpers() {
  $("#helpersGrid").innerHTML = state.data.helpers.map((helper) => `
    <article class="helper-card">
      <div class="helper-top">
        <div>
          <h3>${helper.name}</h3>
          <p>${helper.skills.join(", ")}</p>
        </div>
        <div class="helper-avatar">${helper.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</div>
      </div>
      <p><b>Phone:</b> ${helper.phone}</p>
      <p><b>Area:</b> ${helper.area} | <b>Distance:</b> ${helper.distanceKm} km</p>
      <p><b>Rating:</b> ${helper.rating}/5 | <b>Status:</b> ${helper.available ? "Available" : "Busy"}</p>
    </article>
  `).join("");
}

function getCurrentHelper() {
  return state.user?.helperId ? getHelper(state.user.helperId) : null;
}

function getHelper(id) {
  return state.data.helpers.find((helper) => helper.id === id);
}

function findUserByPhone(phone) {
  return state.data.users?.find((user) => user.phone === phone);
}

function resetDemo() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SESSION_KEY);
  location.reload();
}

function exportJson() {
  const json = JSON.stringify(state.data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sevasetu-database-export.json";
  link.click();
  URL.revokeObjectURL(url);
  toast("JSON database exported.");
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { dateStyle: "medium" });
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function todayInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function emptyState(message) {
  return `<div class="empty-state">${message}</div>`;
}

function toast(message) {
  const toastNode = $("#toastTemplate").content.firstElementChild.cloneNode(true);
  toastNode.textContent = message;
  $("#toastWrap").appendChild(toastNode);
  setTimeout(() => toastNode.remove(), 2600);
}
