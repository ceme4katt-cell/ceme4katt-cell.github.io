/* Синотека — аналитика посещений и учёт источника перехода.
   1) Впишите номера счётчиков ниже (Яндекс Метрика и/или Google Analytics 4).
   2) Источник перехода (соцсеть / поисковик / прямой заход) определяется автоматически,
      сохраняется в браузере посетителя и подставляется в скрытое поле traffic_source
      всех форм сайта, чтобы в заявке было видно, откуда пришёл клиент. */
(() => {
  "use strict";

  const YM_ID = 0;          // ← номер счётчика Яндекс Метрики (например 12345678)
  const GA_ID = "";         // ← идентификатор потока GA4 (например "G-XXXXXXXXXX")

  const SOCIAL = [
    ["t.me", "telegram"], ["telegram.me", "telegram"], ["telegram.org", "telegram"],
    ["wa.me", "whatsapp"], ["whatsapp.com", "whatsapp"],
    ["vk.com", "vkontakte"], ["vk.me", "vkontakte"], ["ok.ru", "odnoklassniki"],
    ["instagram.com", "instagram"], ["facebook.com", "facebook"], ["fb.me", "facebook"],
    ["youtube.com", "youtube"], ["youtu.be", "youtube"],
    ["dzen.ru", "dzen"], ["max.ru", "max"],
    ["rutube.ru", "rutube"], ["tiktok.com", "tiktok"]
  ];
  const SEARCH = [
    ["google.", "google"], ["yandex.", "yandex"], ["ya.ru", "yandex"],
    ["bing.com", "bing"], ["duckduckgo.com", "duckduckgo"],
    ["mail.ru", "mail.ru"], ["rambler.ru", "rambler"], ["yahoo.com", "yahoo"]
  ];

  function classify(url) {
    if (!url) return { type: "direct", name: "прямой заход" };
    let host = "";
    try { host = new URL(url).hostname.toLowerCase(); } catch { return { type: "other", name: "другой сайт" }; }
    if (location.hostname && host === location.hostname) return null;
    for (const [suffix, name] of SOCIAL) if (host.endsWith(suffix)) return { type: "social", name };
    for (const [suffix, name] of SEARCH) if (host.endsWith(suffix)) return { type: "search", name };
    return { type: "referral", name: host };
  }

  const KEY = "sinoteka-v5:traffic-source";
  function store(source) {
    try {
      const prev = JSON.parse(localStorage.getItem(KEY) || "null");
      const record = {
        type: source.type, name: source.name,
        first: prev && prev.first ? prev.first : source.name,
        last: source.name,
        url: document.referrer || "",
        at: new Date().toISOString()
      };
      localStorage.setItem(KEY, JSON.stringify(record));
      return record;
    } catch { return null; }
  }

  const found = classify(document.referrer);
  const record = found ? store(found) : (() => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } })();

  const api = {
    source() {
      if (!record) return "прямой заход";
      return record.type + " / " + record.last;
    },
    record: record || { type: "direct", name: "прямой заход" },
    reachGoal(name, params) {
      if (window.ym && YM_ID) { try { window.ym(YM_ID, "reachGoal", name, params); } catch {} }
      if (window.gtag && GA_ID) { try { window.gtag("event", name, params); } catch {} }
    }
  };
  window.SinotekaAnalytics = api;

  // Подставляем источник в скрытое поле каждой формы на странице.
  function inject() {
    for (const form of document.querySelectorAll("form")) {
      if (form.querySelector('input[name="traffic_source"]')) continue;
      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = "traffic_source";
      hidden.value = api.source();
      form.append(hidden);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inject);
  else inject();

  // Отправляем визит на CRM-сервер сайта; если сервера нет (статический хостинг),
  // копия сохраняется в localStorage и попадает в CRM на устройстве менеджера.
  const VISIT_LOCAL_KEY = "sinoteka-local-visits";
  const saveLocalVisit = () => {
    try {
      const list = JSON.parse(localStorage.getItem(VISIT_LOCAL_KEY) || "[]");
      list.push({
        at: new Date().toISOString(),
        type: api.record.type || "direct",
        name: api.record.name || "прямой заход",
        page: location.pathname,
        referrer: document.referrer || ""
      });
      localStorage.setItem(VISIT_LOCAL_KEY, JSON.stringify(list.slice(-500)));
    } catch {}
  };
  try {
    fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: api.record.type || "direct",
        name: api.record.name || "прямой заход",
        page: location.pathname,
        referrer: document.referrer || ""
      }),
      keepalive: true
    }).then(r => { if (!r.ok) saveLocalVisit(); }).catch(saveLocalVisit);
  } catch { saveLocalVisit(); }

  // Уведомление об использовании cookie (ст. 9 152-ФЗ, Приказ Роскомнадзора № 178).
  // Не блокирует сайт: посетитель видит плашку и подтверждает ознакомление.
  const COOKIE_KEY = "sinoteka-v5:cookie-ok";
  function cookieBanner() {
    let agreed = false;
    try { agreed = localStorage.getItem(COOKIE_KEY) === "1"; } catch {}
    if (agreed) return;
    const bar = document.createElement("div");
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Уведомление об использовании cookie");
    bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:640px;margin:0 auto;background:#173c35;color:#f5efdc;border:1px solid #2c5a4f;border-radius:10px;padding:14px 16px;font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35);display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;";
    const text = document.createElement("span");
    text.style.cssText = "flex:1 1 260px;";
    text.innerHTML = "Мы используем cookie и счётчики аналитики для работы сайта и улучшения сервиса. Продолжая пользоваться сайтом, вы соглашаетесь с <a href='/privacy/' style='color:#f4d38e;'>политикой конфиденциальности</a>.";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Принять";
    btn.style.cssText = "flex:0 0 auto;min-height:40px;padding:8px 20px;border:0;border-radius:7px;background:#f5d486;color:#173c35;font:600 15px/1 system-ui,sans-serif;cursor:pointer;";
    btn.addEventListener("click", () => {
      try { localStorage.setItem(COOKIE_KEY, "1"); } catch {}
      bar.remove();
    });
    bar.append(text, btn);
    document.body.append(bar);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", cookieBanner);
  else cookieBanner();

  // Яндекс Метрика
  if (YM_ID) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = +new Date();
    const script = document.createElement("script");
    script.src = "https://mc.yandex.ru/metrika/tag.js";
    script.async = true;
    document.head.append(script);
    const noscript = document.createElement("noscript");
    const img = document.createElement("img");
    img.src = "https://mc.yandex.ru/watch/" + YM_ID;
    img.style.position = "absolute";
    img.style.left = "-9999px";
    noscript.append(img);
    document.body.append(noscript);
  }

  // Google Analytics 4
  if (GA_ID) {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    document.head.append(script);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
  }
})();
