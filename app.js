window.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("tx-form");
  const titleEl = document.getElementById("title");
  const amountEl = document.getElementById("amount");
  const categoryEl = document.getElementById("category");
  const dateEl = document.getElementById("date");
  const idEl = document.getElementById("tx-id");

  const tableBody = document.querySelector("#tx-table tbody");
  const totalEl = document.getElementById("total");
  const countEl = document.getElementById("count");
  const avgEl = document.getElementById("avg");
  const listMeta = document.getElementById("listMeta");

  const globalSearch = document.getElementById("globalSearch");
  const filterCategory = document.getElementById("filterCategory");
  const filterFrom = document.getElementById("filterFrom");
  const filterTo = document.getElementById("filterTo");
  const applyFiltersBtn = document.getElementById("applyFilters");

  const exportBtn = document.getElementById("exportBtn");
  const importBtn = document.getElementById("importBtn");
  const importFile = document.getElementById("importFile");
  const clearAllBtn = document.getElementById("clearAllBtn");

  const STORAGE_KEY = "expense_tracker_tx_v1";
  let txs = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

  let catChart = null;
  let trendChart = null;

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(txs));
  }

  function formatAmount(v) {
    return `₹${Number(v).toFixed(2)}`;
  }

  function parseDateISO(d) {
    if (!d) return null;
    const t = new Date(d);
    return isNaN(t.getTime()) ? null : t;
  }

  function getMonthKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }

  function lastNMonthsKeys(n = 6) {
    const now = new Date();
    const keys = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(getMonthKey(d));
    }
    return keys;
  }

  function getBadgeHtml(category) {
    const cls = category.replace(/\s+/g, "");
    return `<span class="badge ${cls}">${category}</span>`;
  }

  function applyFilters(data) {
    const search = (globalSearch.value || "").trim().toLowerCase();
    const cat = filterCategory.value || "";
    const from = parseDateISO(filterFrom.value);
    const to = parseDateISO(filterTo.value);

    return data.filter((t) => {
      const td = parseDateISO(t.date);
      if (from && td && td < from) return false;
      if (to && td && td > to) return false;

      if (cat && t.category !== cat) return false;

      if (search) {
        const hay = `${t.title} ${t.category} ${t.amount}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });
  }

  function renderTable(filtered = null) {
    const data = filtered || applyFilters(txs);
    tableBody.innerHTML = "";
    if (!data.length) {
      tableBody.innerHTML = `<tr><td colspan="5" class="muted" style="padding:14px">No transactions found.</td></tr>`;
      listMeta.textContent = "No transactions";
      return;
    }

    const sorted = data.slice().sort((a, b) => new Date(b.date) - new Date(a.date));

    sorted.forEach((t) => {
      const tr = document.createElement("tr");
      tr.classList.add("fade-in");
      const dateStr = t.date || "-";
      tr.innerHTML = `
        <td style="white-space:nowrap">${dateStr}</td>
        <td>${escapeHtml(t.title)}</td>
        <td>${getBadgeHtml(escapeHtml(t.category))}</td>
        <td class="col-amount">${formatAmount(t.amount)}</td>
        <td>
          <button class="small-btn edit" data-id="${t.id}">Edit</button>
          <button class="small-btn delete" data-id="${t.id}">Delete</button>
        </td>`;
      tableBody.appendChild(tr);
    });

    listMeta.textContent = `${data.length} shown`;
  }

  function renderSummary() {
    const now = new Date();
    const monthKey = getMonthKey(now);
    const monthTotal = txs
      .filter((t) => {
        const d = parseDateISO(t.date);
        return d && getMonthKey(d) === monthKey;
      })
      .reduce((s, t) => s + Number(t.amount), 0);

    const totalCount = txs.length;
    const overallTotal = txs.reduce((s, t) => s + Number(t.amount), 0);
    const avg = totalCount ? overallTotal / totalCount : 0;

    totalEl.textContent = formatAmount(monthTotal);
    countEl.textContent = totalCount;
    avgEl.textContent = formatAmount(avg);
  }

  function renderCategoryChart(filtered = null) {
    const data = (filtered || txs).reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
      return acc;
    }, {});
    const labels = Object.keys(data);
    const vals = labels.map((l) => data[l]);

    const ctx = document.getElementById("catChart").getContext("2d");
    if (catChart) catChart.destroy();
    catChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: vals,
            backgroundColor: ["#10b981", "#06b6d4", "#7c3aed", "#f59e0b", "#ef4444", "#64748b"],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom", labels: { color: "#e7f0f6" } } },
      },
    });
  }

  function renderTrendChart() {
    const months = lastNMonthsKeys(6); // last 6 months
    const sums = {};
    months.forEach((k) => (sums[k] = 0));

    txs.forEach((t) => {
      const d = parseDateISO(t.date);
      if (!d) return;
      const k = getMonthKey(d);
      if (sums[k] !== undefined) sums[k] += Number(t.amount);
    });

    const ctx = document.getElementById("trendChart").getContext("2d");
    if (trendChart) trendChart.destroy();
    trendChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: months,
        datasets: [
          {
            label: "Spent",
            data: months.map((m) => sums[m] || 0),
            tension: 0.35,
            fill: true,
            backgroundColor: "rgba(6,182,212,0.08)",
            borderColor: "#06b6d4",
            pointRadius: 4,
            pointBackgroundColor: "#06b6d4",
          },
        ],
      },
      options: {
        responsive: true,
        scales: {
          y: { ticks: { color: "#cfeff6" } },
          x: { ticks: { color: "#cfeff6" } },
        },
        plugins: { legend: { display: false } },
      },
    });
  }

  function refreshAll() {
    const filtered = applyFilters(txs);
    renderTable(filtered);
    renderSummary();
    renderCategoryChart(filtered);
    renderTrendChart();
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>\"']/g, (s) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[s]
    );
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = titleEl.value.trim();
    const amount = parseFloat(amountEl.value);
    const category = categoryEl.value;
    const date = dateEl.value || new Date().toISOString().split("T")[0];

    if (!title || isNaN(amount) || amount <= 0) {
      alert("Enter a valid title and amount (> 0).");
      return;
    }

    if (idEl.value) {
      const idx = txs.findIndex((x) => x.id === idEl.value);
      if (idx >= 0) {
        txs[idx] = { id: idEl.value, title, amount, category, date };
      }
    } else {
      txs.push({ id: Date.now().toString(), title, amount, category, date });
    }

    save();
    form.reset();
    idEl.value = "";
    titleEl.focus();
    refreshAll();
  });

  tableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.classList.contains("edit")) {
      const tx = txs.find((t) => t.id === id);
      if (!tx) return;
      idEl.value = tx.id;
      titleEl.value = tx.title;
      amountEl.value = tx.amount;
      categoryEl.value = tx.category;
      dateEl.value = tx.date;
      titleEl.focus();

      tableBody.querySelectorAll("tr").forEach((r) => (r.style.background = "transparent"));
      btn.closest("tr").style.background = "rgba(16,185,129,0.06)";
    } else if (btn.classList.contains("delete")) {
      if (confirm("Delete this transaction?")) {
        txs = txs.filter((t) => t.id !== id);
        save();
        refreshAll();
      }
    }
  });

  applyFiltersBtn.addEventListener("click", () => refreshAll());
  globalSearch.addEventListener("input", () => refreshAll());
  filterCategory.addEventListener("change", () => refreshAll());
  filterFrom.addEventListener("change", () => refreshAll());
  filterTo.addEventListener("change", () => refreshAll());

  exportBtn.addEventListener("click", () => {
    if (!txs.length) return alert("No transactions to export.");
    const rows = [["id", "title", "amount", "category", "date"], ...txs.map((t) => [t.id, t.title, t.amount, t.category, t.date || ""])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  importBtn.addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      try {
        const lines = text.split(/\r?\n/).filter(Boolean);
        const [hdr, ...rest] = lines;
        rest.forEach((line) => {
          const parts = line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((p) => p.replace(/^"|"$/g, ""));
          if (parts.length >= 5) {
            const [id, title, amount, category, date] = parts;
            const amt = parseFloat(amount || 0);
            if (!title || isNaN(amt)) return;
            txs.push({ id: id || Date.now().toString(), title, amount: amt, category: category || "Other", date: date || new Date().toISOString().split("T")[0] });
          }
        });
        save();
        importFile.value = "";
        refreshAll();
        alert("Import complete.");
      } catch (err) {
        alert("Failed to import CSV.");
      }
    };
    reader.readAsText(file, "utf-8");
  });

  clearAllBtn.addEventListener("click", () => {
    if (!confirm("Clear ALL transactions? This cannot be undone.")) return;
    txs = [];
    save();
    refreshAll();
  });

  document.getElementById("clear-btn").addEventListener("click", () => {
    form.reset();
    idEl.value = "";
    titleEl.focus();
    tableBody.querySelectorAll("tr").forEach((r) => (r.style.background = "transparent"));
  });

  globalSearch.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      titleEl.focus();
    }
  });

  refreshAll();
});
