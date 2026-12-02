/* CRM Синотеки — статическая версия для сайта без серверной части.
   Данные: выгрузки /crm-data/*.json + локальные записи из localStorage
   (заявки, подписанные договоры и визиты, собранные на устройстве менеджера).
   Вход по ключу: сверяется SHA-256 хэш, сам ключ в коде не хранится. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const fmt = iso => {
    if (!iso) return "";
    const d = new Date(iso);
    return isNaN(d) ? iso : d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
  };
  const readLocal = key => {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
  };

  /* ---------- Доступ ---------- */
  const KEY_HASH = "aa0a4cff0bf4a13d3ca29a5b213bd0a4e5fe05e18b68f2312e1fe4f1e95c63f1";
  const stored = () => sessionStorage.getItem("sinoteka-crm-key") || "";
  const sha256 = async text => {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
  };

  function showLogin(message) {
    sessionStorage.removeItem("sinoteka-crm-key");
    $("#app").hidden = true;
    $("#login").hidden = false;
    $("#login-err").textContent = message || "";
    if (message) $("#login-key").value = "";
    $("#login-key").focus();
  }
  function showApp() {
    $("#login").hidden = true;
    $("#app").hidden = false;
    loadSummary();
  }

  $("#login-btn").addEventListener("click", async () => {
    const value = $("#login-key").value.trim();
    if (!value) return;
    const hash = await sha256(value).catch(() => "");
    if (hash !== KEY_HASH) { showLogin("Неверный ключ."); return; }
    sessionStorage.setItem("sinoteka-crm-key", value);
    showApp();
  });
  $("#login-key").addEventListener("keydown", e => { if (e.key === "Enter") $("#login-btn").click(); });
  $("#logout").addEventListener("click", () => showLogin(""));

  /* ---------- Данные ---------- */
  const fetchJson = async path => {
    try {
      const r = await fetch(path, { headers: { Accept: "application/json" } });
      if (!r.ok) return [];
      const data = await r.json();
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  };

  const getLeads = async () => {
    const exported = await fetchJson("/crm-data/leads.json");
    const local = readLocal("sinoteka-local-leads");
    return [...exported, ...local].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  };
  const getContracts = async () =>
    readLocal("sinoteka-local-contracts").sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const getVisits = async () => {
    const exported = await fetchJson("/crm-data/visits.json");
    const local = readLocal("sinoteka-local-visits");
    return [...exported, ...local].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  };

  const countBy = (list, pick) => {
    const map = new Map();
    for (const item of list) {
      const name = pick(item) || "—";
      map.set(name, (map.get(name) || 0) + 1);
    }
    return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  };

  /* ---------- Вкладки ---------- */
  let current = "summary";
  document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => {
    current = button.dataset.tab;
    document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("active", b === button));
    for (const name of ["summary", "leads", "contracts", "visits"]) {
      $("#tab-" + name).hidden = name !== current;
    }
    if (current === "summary") loadSummary();
    if (current === "leads") loadLeads();
    if (current === "contracts") loadContracts();
    if (current === "visits") loadVisits();
  }));

  /* ---------- Сводка ---------- */
  function bars(target, rows, sunFromIndex = 1) {
    const el = $(target);
    if (!rows.length) { el.innerHTML = '<div class="empty">Пока нет данных</div>'; return; }
    const max = Math.max(...rows.map(r => r.count), 1);
    el.innerHTML = rows.map((row, i) =>
      `<div class="bar-row"><span>${esc(row.name)}</span>` +
      `<span class="bar-track"><span class="bar-fill${i >= sunFromIndex ? " sun" : ""}" style="display:block;width:${Math.round(100 * row.count / max)}%"></span></span>` +
      `<strong>${row.count}</strong></div>`
    ).join("");
  }
  async function loadSummary() {
    const [leads, contracts, visits] = await Promise.all([getLeads(), getContracts(), getVisits()]);
    $("#summary-cards").innerHTML = [
      [visits.length, "визитов зафиксировано"],
      [leads.length, "заявок с форм"],
      [contracts.length, "подписанных договоров"]
    ].map(([num, lbl]) => `<div class="card"><div class="num">${num}</div><div class="lbl">${lbl}</div></div>`).join("");
    bars("#bars-type", countBy(visits, v => v.type), 1);
    bars("#bars-name", countBy(visits, v => v.name), 5);
    bars("#bars-leads", countBy(leads, l => l.traffic_source), 1);
  }

  /* ---------- Заявки ---------- */
  let leadsCache = [];
  async function loadLeads() {
    leadsCache = await getLeads();
    $("#leads-count").textContent = "Всего: " + leadsCache.length;
    const box = $("#leads-table");
    if (!leadsCache.length) { box.innerHTML = '<div class="empty">Заявок пока нет. Они появятся после отправки формы на сайте.</div>'; return; }
    box.innerHTML = `<table><thead><tr>
      <th>Дата</th><th>Имя</th><th>Контакт</th><th>Сообщение</th><th>Источник</th><th>Страница</th><th></th>
    </tr></thead><tbody>${leadsCache.map(lead => `<tr>
      <td class="muted">${fmt(lead.at)}</td>
      <td><strong>${esc(lead.name)}</strong></td>
      <td>${esc(lead.contact)}</td>
      <td>${esc(lead.message).slice(0, 300)}${(lead.message || "").length > 300 ? "…" : ""}</td>
      <td><span class="pill">${esc(lead.traffic_source)}</span></td>
      <td class="muted">${esc(lead.page)}</td>
      <td>${lead.local ? `<button class="btn danger" data-delete="${esc(lead.id)}" type="button">Удалить</button>` : '<span class="muted">выгрузка</span>'}</td>
    </tr>`).join("")}</tbody></table>`;
    box.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => {
      if (!confirm("Удалить заявку с этого устройства?")) return;
      const list = readLocal("sinoteka-local-leads").filter(l => l.id !== button.dataset.delete);
      localStorage.setItem("sinoteka-local-leads", JSON.stringify(list));
      loadLeads();
    }));
  }
  $("#leads-refresh").addEventListener("click", loadLeads);
  $("#leads-csv").addEventListener("click", () => {
    if (!leadsCache.length) return;
    const cell = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
    const rows = [["Дата", "Имя", "Контакт", "Сообщение", "Источник", "Страница"]]
      .concat(leadsCache.map(l => [l.at, l.name, l.contact, l.message, l.traffic_source, l.page]));
    const csv = "﻿" + rows.map(r => r.map(cell).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "sinoteka-zayavki.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });

  /* ---------- Договоры ---------- */
  async function loadContracts() {
    const list = await getContracts();
    $("#contracts-count").textContent = "Всего: " + list.length;
    const box = $("#contracts-table");
    if (!list.length) { box.innerHTML = '<div class="empty">Подписанных договоров на этом устройстве нет. Метаданные появляются после подписания в приложении /dogovor/.</div>'; return; }
    box.innerHTML = `<table><thead><tr>
      <th>Дата</th><th>Договор</th><th>Заказчик</th><th>Роль</th><th>Абитуриент</th><th>Услуги</th><th>Источник</th>
    </tr></thead><tbody>${list.map(item => `<tr>
      <td class="muted">${fmt(item.at)}</td>
      <td><strong>${esc(item.contract || "—")}</strong><br><span class="muted">${esc(item.city || "")}</span></td>
      <td>${esc(item.signer?.name || "")}<br><span class="muted">${esc(item.signer?.phone || "")} ${esc(item.signer?.email || "")}</span></td>
      <td>${esc(item.role || "")}</td>
      <td>${esc(item.abiturient?.name || (item.role === "сам Абитуриент" ? item.signer?.name : "—"))}</td>
      <td>${(item.services || []).map(s => `<span class="pill">${esc(s)}</span>`).join("") || "—"}</td>
      <td><span class="pill">${esc(item.traffic_source || "")}</span></td>
    </tr>`).join("")}</tbody></table>`;
  }
  $("#contracts-refresh").addEventListener("click", loadContracts);

  /* ---------- Визиты ---------- */
  async function loadVisits() {
    const list = await getVisits();
    $("#visits-count").textContent = "Показано: " + list.length;
    const box = $("#visits-table");
    if (!list.length) { box.innerHTML = '<div class="empty">Визитов пока нет.</div>'; return; }
    box.innerHTML = `<table><thead><tr><th>Время</th><th>Тип</th><th>Источник</th><th>Страница</th><th>Откуда перешёл (referrer)</th></tr></thead><tbody>` +
      list.slice(0, 300).map(v => `<tr><td class="muted">${fmt(v.at)}</td><td>${esc(v.type)}</td><td>${esc(v.name)}</td><td>${esc(v.page)}</td><td class="muted">${esc(v.referrer)}</td></tr>`).join("") +
      "</tbody></table>";
  }
  $("#visits-refresh").addEventListener("click", loadVisits);
  $("#visits-clear").addEventListener("click", () => {
    if (!confirm("Удалить локальную историю визитов на этом устройстве?")) return;
    localStorage.removeItem("sinoteka-local-visits");
    loadVisits();
  });

  /* ---------- Старт ---------- */
  (async () => {
    if (!stored()) return showLogin("");
    const hash = await sha256(stored()).catch(() => "");
    if (hash === KEY_HASH) showApp(); else showLogin("");
  })();
})();
