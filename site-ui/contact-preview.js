(() => {
  const application = document.querySelector("details#application");
  const service = new URLSearchParams(location.search).get("service");
  if (application) {
    const expandFromLink = () => { if (location.hash === "#application") application.open = true; };
    if (service) application.open = true;
    expandFromLink();
    addEventListener("hashchange", expandFromLink);
    document.querySelector('a.contact-jump')?.addEventListener("click", () => { application.open = true; });
  }
  if (location.hostname === "sinoteka.ru" || location.hostname === "www.sinoteka.ru") return;

  for (const form of document.querySelectorAll("form[data-contact-form]")) {
    const specialty = form.querySelector("[data-service-select]");
    if (service && specialty && Array.from(specialty.options).some(option => option.value === service)) {
      specialty.value = service;
    }
    form.removeAttribute("data-contact-form");
    const submit = form.querySelector('[type="submit"]');
    if (!submit) continue;
    submit.textContent = "Подготовить сообщение";

    const note = document.createElement("p");
    note.className = "form-preview-note";
    note.append("Подготовьте сообщение для мессенджера или ");
    const original = document.createElement("a");
    original.href = "https://sinoteka.ru/contacts/";
    original.textContent = "откройте защищённую форму на Синотеке";
    note.append(original, ".");
    form.prepend(note);

    const actions = document.createElement("div");
    actions.className = "form-carryout";
    actions.hidden = true;
    const whatsapp = document.createElement("a");
    whatsapp.className = "site-button";
    whatsapp.textContent = "Открыть WhatsApp";
    const telegram = document.createElement("a");
    telegram.className = "site-button outline";
    telegram.href = "https://t.me/EXPERTSINOTEKA";
    telegram.textContent = "Открыть Telegram";
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "site-button outline";
    copy.textContent = "Скопировать сообщение";
    const message = document.createElement("textarea");
    message.readOnly = true;
    message.hidden = true;
    message.setAttribute("aria-label", "Подготовленное сообщение");
    actions.append(whatsapp, telegram, copy);
    form.append(actions, message);

    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fields = new FormData(form);
      const entry = (name, label) => fields.get(name) ? label + " " + String(fields.get(name)).trim() : "";
      const service = form.querySelector('[name="service"]')?.selectedOptions[0];
      const text = [
        "Здравствуйте! Хочу обсудить учёбу в Китае.",
        entry("name", "Меня зовут"), entry("contact", "Мой контакт"),
        entry("role", "Моя ситуация"), entry("program", "Интересует"),
        service?.value ? "Нужная помощь: " + service.textContent.trim() : "",
        entry("message", "Задача"),
        (window.SinotekaAnalytics && window.SinotekaAnalytics.source()) ? "Источник: " + window.SinotekaAnalytics.source() : "",
      ].filter(Boolean).join("\n");
      message.value = text;
      whatsapp.href = "https://wa.me/79993484461?text=" + encodeURIComponent(text);
      // Тихо сохраняем заявку в CRM сайта, если сервер её принимает.
      try {
        fetch("/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: fields.get("name") || "",
            contact: fields.get("contact") || "",
            role: fields.get("role") || "",
            program: fields.get("program") || "",
            service: service?.textContent.trim() || "",
            message: fields.get("message") || "",
            consent: true,
            traffic_source: (window.SinotekaAnalytics && window.SinotekaAnalytics.source()) || "",
            page: location.pathname
          })
        }).catch(() => {});
      } catch {}
      actions.hidden = false;
      message.hidden = false;
      whatsapp.focus();
    });
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(message.value);
        copy.textContent = "Сообщение скопировано";
      } catch {
        message.focus();
        message.select();
      }
    });
  }
})();
