/**
 * KONFIGURASI BACKEND GOOGLE APPS SCRIPT
 * Ganti URL di bawah ini dengan Web App URL hasil deploy Code.gs Anda
 */
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbx2yloT46mUSokfhtDkE5U2tv9_flkSQiUQYsAXEz7l_CLt945LXHtzifYrEK7J2JQe/exec";

// State Aplikasi
let appData = {
  employees: [],
  tasks: [],
  schedule: []
};

let timerSeconds = 155 * 60; // 02:35
let timerInterval = null;
let hiringChartInstance = null;
let compChartInstance = null;

// Inisialisasi saat halaman dimuat
document.addEventListener("DOMContentLoaded", () => {
  lucide.createIcons();
  initCharts();
  fetchDashboardData();
});

// ==========================================
// 1. SINKRONISASI DATA DENGAN GOOGLE SHEETS
// ==========================================
async function fetchDashboardData() {
  const syncIcon = document.getElementById("sync-icon");
  const syncStatus = document.getElementById("sync-status");

  if (GAS_WEB_APP_URL.includes("PASTE_URL")) {
    loadFallbackDemoData();
    showToast("Mode Demo aktif (Masukkan URL Apps Script di app.js)");
    return;
  }

  try {
    syncIcon.classList.add("animate-spin");
    syncStatus.textContent = "Syncing...";

    const response = await fetch(GAS_WEB_APP_URL);
    const result = await response.json();

    if (result.status === "success") {
      appData = result;
      renderAllViews();
      syncStatus.textContent = "Connected";
      showToast("Data berhasil dimuat dari Google Sheets");
    }
  } catch (error) {
    console.error("Fetch error:", error);
    loadFallbackDemoData();
    syncStatus.textContent = "Offline Demo";
    showToast("Gagal terhubung ke Apps Script, memuat data lokal");
  } finally {
    syncIcon.classList.remove("animate-spin");
  }
}

// Data cadangan jika URL Apps Script belum dipasang
function loadFallbackDemoData() {
  appData = {
    employees: [
      { ID: "EMP01", Name: "Lora Piterson", Role: "UX/UI Designer", Salary: 1200, Status: "Paid", Gender: "Female", PhotoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&q=80", Device: "MacBook Air M1", Email: "lora.p@crextio.io", Phone: "+62 812 3456 7890", City: "Jakarta" },
      { ID: "EMP02", Name: "Yulia Polishchuk", Role: "Head of Design", Salary: 2500, Status: "Paid", Gender: "Female", PhotoURL: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=500&q=80", Device: "MacBook Pro 14", Email: "yulia@crextio.io", Phone: "+62 813 9876 5432", City: "Bandung" },
      { ID: "EMP03", Name: "Bogdan Nikitin", Role: "Front End Dev", Salary: 3000, Status: "Absent", Gender: "Male", PhotoURL: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&q=80", Device: "ThinkPad X1", Email: "bogdan@crextio.io", Phone: "+62 811 2233 4455", City: "Surabaya" },
      { ID: "EMP04", Name: "Daria Yurchenko", Role: "Product Manager", Salary: 2200, Status: "Pending", Gender: "Female", PhotoURL: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=500&q=80", Device: "MacBook Air M2", Email: "daria@crextio.io", Phone: "+62 819 8877 6655", City: "Bali" }
    ],
    tasks: [
      { ID: "TSK01", Title: "Interview UI Candidate", DateTime: "Sep 13, 08:30", Completed: true },
      { ID: "TSK02", Title: "Team Weekly Sync", DateTime: "Sep 13, 10:30", Completed: true },
      { ID: "TSK03", Title: "Project Update Q3", DateTime: "Sep 13, 13:00", Completed: false },
      { ID: "TSK04", Title: "Discuss Design System", DateTime: "Sep 13, 14:45", Completed: false },
      { ID: "TSK05", Title: "HR Policy Review", DateTime: "Sep 13, 16:30", Completed: false }
    ]
  };
  renderAllViews();
}

// ==========================================
// 2. RENDER SEMUA KOMPONEN BENTO UI
// ==========================================
function renderAllViews() {
  renderDashboardTasks();
  renderEmployeeTable(appData.employees);
  renderSalaryEmployeeList();

  if (appData.employees.length > 0) {
    selectEmployeeProfile(appData.employees[0]);
    document.getElementById("kpi-employees").textContent = appData.employees.length;
  }
}

// Render Daftar Tugas di Kartu Hitam (Dashboard)
function renderDashboardTasks() {
  const container = document.getElementById("task-list");
  const tasks = appData.tasks || [];
  let completedCount = 0;

  container.innerHTML = tasks.map(task => {
    const isDone = task.Completed === true || task.Completed === "TRUE";
    if (isDone) completedCount++;

    return `
      <div onclick="toggleTaskStatus('${task.ID}', ${!isDone})" class="flex items-center justify-between gap-3 cursor-pointer group">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-neutral-300 group-hover:bg-white/20 transition">
            <i data-lucide="${isDone ? 'check-circle-2' : 'clock'}" class="w-4 h-4"></i>
          </div>
          <div>
            <div class="text-xs font-medium ${isDone ? 'line-through text-neutral-400' : 'text-white'}">${task.Title}</div>
            <div class="text-[10px] text-neutral-400">${task.DateTime}</div>
          </div>
        </div>
        <div class="w-5 h-5 rounded-full flex items-center justify-center ${isDone ? 'bg-[#F6D052] text-[#1E1E1E]' : 'border border-white/25'}">
          ${isDone ? '<i data-lucide="check" class="w-3 h-3 stroke-[3]"></i>' : ''}
        </div>
      </div>
    `;
  }).join("");

  const total = tasks.length || 1;
  const pct = Math.round((completedCount / total) * 100);
  document.getElementById("task-counter").textContent = `${completedCount}/${tasks.length}`;
  document.getElementById("onboarding-percent").textContent = `${pct}%`;
  lucide.createIcons();
}

// Toggle Status Tugas & Kirim ke Google Sheets
async function toggleTaskStatus(taskId, newState) {
  const task = appData.tasks.find(t => t.ID === taskId);
  if (task) task.Completed = newState;
  renderDashboardTasks();

  if (!GAS_WEB_APP_URL.includes("PASTE_URL")) {
    await postToGAS({ action: "toggleTask", id: taskId, completed: newState });
    showToast("Status tugas diperbarui di Sheets");
  }
}

// Render Tabel Karyawan (View People)
function renderEmployeeTable(list) {
  const tbody = document.getElementById("employee-table-body");
  tbody.innerHTML = list.map(emp => {
    let badgeClass = "bg-emerald-100 text-emerald-700";
    if (emp.Status === "Absent") badgeClass = "bg-slate-200 text-slate-700";
    if (emp.Status === "Pending") badgeClass = "bg-amber-100 text-amber-700";

    return `
      <tr class="hover:bg-white/60 transition">
        <td class="py-3.5 flex items-center gap-3">
          <img src="${emp.PhotoURL}" class="w-9 h-9 rounded-full object-cover" />
          <span class="font-medium">${emp.Name}</span>
        </td>
        <td class="py-3.5 text-neutral-600">${emp.Role}</td>
        <td class="py-3.5 font-semibold">$${Number(emp.Salary).toLocaleString()}</td>
        <td class="py-3.5">
          <span class="px-3 py-1 rounded-full text-xs font-medium ${badgeClass}">● ${emp.Status}</span>
        </td>
        <td class="py-3.5 text-right">
          <button onclick='inspectEmployee(${JSON.stringify(emp)})' class="text-xs px-3 py-1.5 rounded-full bg-neutral-100 hover:bg-[#F6D052] font-medium transition">
            Detail
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

function filterEmployees() {
  const q = document.getElementById("search-input").value.toLowerCase();
  const filtered = appData.employees.filter(e =>
    e.Name.toLowerCase().includes(q) || e.Role.toLowerCase().includes(q)
  );
  renderEmployeeTable(filtered);
}

// Render Daftar Kiri di Halaman Salary Detail
function renderSalaryEmployeeList() {
  const container = document.getElementById("salary-employee-list");
  container.innerHTML = appData.employees.map(emp => `
    <div onclick='selectEmployeeProfile(${JSON.stringify(emp)})' class="bento-card p-4 cursor-pointer hover:border-[#F6D052] transition">
      <div class="flex items-center gap-3 mb-3">
        <img src="${emp.PhotoURL}" class="w-10 h-10 rounded-full object-cover" />
        <div>
          <div class="text-sm font-semibold">${emp.Name}</div>
          <div class="text-[11px] text-neutral-500">${emp.Role}</div>
        </div>
      </div>
      <div class="flex gap-1 h-1.5">
        <div class="bg-[#F6D052] rounded-full flex-[3]"></div>
        <div class="bg-[#1E1E1E] rounded-full flex-[2]"></div>
        <div class="bg-neutral-200 rounded-full flex-[1]"></div>
      </div>
    </div>
  `).join("");
}

function selectEmployeeProfile(emp) {
  // Update Kartu Profil Utama di Dashboard
  document.getElementById("featured-photo").src = emp.PhotoURL;
  document.getElementById("featured-name").textContent = emp.Name;
  document.getElementById("featured-role").textContent = emp.Role;
  document.getElementById("featured-salary").textContent = `$${Number(emp.Salary).toLocaleString()}`;
  document.getElementById("featured-device").textContent = emp.Device || "MacBook Air";

  // Update Kartu Detail di Tab Salary
  document.getElementById("detail-avatar").src = emp.PhotoURL;
  document.getElementById("detail-name").textContent = emp.Name;
  document.getElementById("detail-role").textContent = emp.Role;
  document.getElementById("detail-email").textContent = emp.Email || "user@crextio.io";
  document.getElementById("detail-phone").textContent = emp.Phone || "+62 812 0000";
  document.getElementById("detail-city").textContent = emp.City || "Jakarta";
  document.getElementById("detail-hrs-pay").textContent = `264.00 hrs / $${Number(emp.Salary).toLocaleString()}`;
}

function inspectEmployee(emp) {
  selectEmployeeProfile(emp);
  switchTab("salary");
}

// ==========================================
// 3. TAMBAH KARYAWAN & UPLOAD KE GOOGLE DRIVE
// ==========================================
async function submitEmployee(e) {
  e.preventDefault();
  const btn = document.getElementById("submit-btn");
  btn.disabled = true;
  btn.textContent = "Mengunggah ke Drive & Sheets...";

  const formData = new FormData(e.target);
  const fileInput = document.getElementById("emp-photo-input");
  let fileBase64 = null, fileName = null, mimeType = null;

  if (fileInput.files.length > 0) {
    const file = fileInput.files[0];
    fileName = file.name;
    mimeType = file.type;
    fileBase64 = await toBase64(file);
  }

  const payload = {
    action: "addEmployee",
    name: formData.get("name"),
    role: formData.get("role"),
    salary: formData.get("salary"),
    status: formData.get("status"),
    device: formData.get("device"),
    fileBase64,
    fileName,
    mimeType
  };

  if (!GAS_WEB_APP_URL.includes("PASTE_URL")) {
    const res = await postToGAS(payload);
    if (res.status === "success") {
      showToast("Berhasil disimpan ke Google Sheets & Drive!");
      closeAddModal();
      e.target.reset();
      fetchDashboardData();
    }
  } else {
    // Simulasi mode lokal jika URL belum diisi
    appData.employees.unshift({
      ID: "EMP" + Date.now(),
      Name: payload.name,
      Role: payload.role,
      Salary: payload.salary,
      Status: payload.status,
      Device: payload.device,
      PhotoURL: fileBase64 || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=500"
    });
    renderAllViews();
    closeAddModal();
    e.target.reset();
    showToast("Ditambahkan (Mode Demo Lokal)");
  }

  btn.disabled = false;
  btn.textContent = "Simpan ke Sheets & Drive";
}

async function uploadDocToDrive(e) {
  const file = e.target.files[0];
  if (!file) return;

  showToast(`Mengunggah ${file.name} ke Google Drive...`);
  const base64 = await toBase64(file);

  if (!GAS_WEB_APP_URL.includes("PASTE_URL")) {
    const res = await postToGAS({
      action: "uploadDocument",
      fileBase64: base64,
      fileName: file.name,
      mimeType: file.type
    });
    if (res.status === "success") {
      const docList = document.getElementById("doc-list");
      docList.innerHTML += `
        <a href="${res.url}" target="_blank" class="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs block hover:bg-amber-100">
          <div class="font-semibold truncate">${file.name}</div>
          <div class="text-[10px] text-amber-700">Buka di Drive ↗</div>
        </a>
      `;
      showToast("Dokumen tersimpan di Google Drive!");
    }
  } else {
    showToast("Pasang URL Apps Script untuk upload file ke Drive");
  }
}

// Helper POST dengan text/plain agar bebas CORS preflight di GitHub Pages
async function postToGAS(data) {
  const response = await fetch(GAS_WEB_APP_URL, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(data)
  });
  return await response.json();
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

// ==========================================
// 4. NAVIGASI TAB, TIMER & GRAFIK CHART.JS
// ==========================================
function switchTab(tabName) {
  document.querySelectorAll(".tab-view").forEach(el => el.classList.add("hidden"));
  document.getElementById(`view-${tabName}`).classList.remove("hidden");

  document.querySelectorAll(".nav-pill").forEach(btn => {
    btn.classList.remove("active", "text-white");
    btn.classList.add("text-neutral-600");
    if (btn.dataset.tab === tabName) {
      btn.classList.add("active");
      btn.classList.remove("text-neutral-600");
    }
  });
}

function startTimer() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    timerSeconds++;
    updateTimerDisplay();
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function resetTimer() {
  pauseTimer();
  timerSeconds = 0;
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const hrs = String(Math.floor(timerSeconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((timerSeconds % 3600) / 60)).padStart(2, "0");
  document.getElementById("timer-display").textContent = `${hrs}:${mins}`;
}

function initCharts() {
  const ctxLine = document.getElementById("hiringChart").getContext("2d");
  hiringChartInstance = new Chart(ctxLine, {
    type: "line",
    data: {
      labels: ["Jan", "Feb", "Mar", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
      datasets: [
        {
          label: "Design",
          data: [150, 110, 125, 115, 145, 105, 115, 130, 160],
          borderColor: "#1E1E1E",
          borderWidth: 2,
          tension: 0.45,
          pointRadius: 0
        },
        {
          label: "Others",
          data: [110, 135, 95, 140, 100, 150, 145, 100, 120],
          borderColor: "#F6D052",
          borderWidth: 2.5,
          tension: 0.45,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { border: { display: false }, grid: { color: "rgba(0,0,0,0.04)" } }
      }
    }
  });

  const ctxDonut = document.getElementById("compositionChart").getContext("2d");
  compChartInstance = new Chart(ctxDonut, {
    type: "doughnut",
    data: {
      labels: ["Female", "Male"],
      datasets: [{
        data: [70, 30],
        backgroundColor: ["#F6D052", "#1E1E1E"],
        borderWidth: 0,
        borderRadius: 10
      }]
    },
    options: {
      cutout: "76%",
      plugins: { legend: { display: false } }
    }
  });
}

function openAddModal() {
  document.getElementById("add-modal").classList.remove("hidden");
}

function closeAddModal() {
  document.getElementById("add-modal").classList.add("hidden");
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  document.getElementById("toast-msg").textContent = msg;
  toast.classList.remove("translate-y-20", "opacity-0");
  setTimeout(() => {
    toast.classList.add("translate-y-20", "opacity-0");
  }, 3200);
}
