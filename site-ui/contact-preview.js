(() => {
  const application = document.querySelector("details#application");
  if (application) {
    const expandFromLink = () => { if (location.hash === "#application") application.open = true; };
    expandFromLink();
    addEventListener("hashchange", expandFromLink);
    document.querySelector('a.contact-jump')?.addEventListener("click", () => { application.open = true; });
  }

  for (const form of document.querySelectorAll("form[data-contact-form]")) {
    form.removeAttribute("data-contact-form");
    const status = form.querySelector(".form-message");
    const submit = form.querySelector('[type="submit"]');
    if (!submit) continue;

    const show = (text, isError) => {
      if (!status) return;
      status.textContent = text;
      status.style.color = isError ? "#9c2b2b" : "#1d5c3f";
      status.style.fontWeight = "650";
    };

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fields = new FormData(form);
      // Honeypot: поле скрыто от людей. Если заполнено — имитируем успех,
      // но ничего никуда не отправляем (это бот).
      if (String(fields.get("website") || "").trim()) {
        show("Заявка отправлена. Мы свяжемся с вами в ближайшее время.", false);
        form.reset();
        return;
      }
      const label = submit.textContent;
      submit.disabled = true;
      submit.textContent = "Отправляем…";
      try {
        const response = await fetch("/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: fields.get("name") || "",
            contact: fields.get("contact") || "",
            message: fields.get("message") || "",
            consent: true,
            traffic_source: (window.SinotekaAnalytics && window.SinotekaAnalytics.source()) || "",
            page: location.pathname
          })
        });
        if (!response.ok) throw new Error("bad status");
        show("Заявка отправлена. Мы свяжемся с вами в ближайшее время.", false);
        form.reset();
      } catch {
        // Серверной части нет (статический хостинг): сохраняем заявку в браузере —
        // менеджер увидит её в CRM на устройстве, с которого заполняли форму.
        try {
          const lead = {
            id: "L-" + Math.random().toString(36).slice(2, 12),
            at: new Date().toISOString(),
            name: fields.get("name") || "",
            contact: fields.get("contact") || "",
            message: fields.get("message") || "",
            consent: true,
            traffic_source: (window.SinotekaAnalytics && window.SinotekaAnalytics.source()) || "",
            page: location.pathname,
            local: true
          };
          const list = JSON.parse(localStorage.getItem("sinoteka-local-leads") || "[]");
          list.push(lead);
          localStorage.setItem("sinoteka-local-leads", JSON.stringify(list.slice(-200)));
        } catch {}
        show("Заявка сохранена на устройстве. Чтобы мы получили её сразу, продублируйте в Telegram: t.me/EXPERTSINOTEKA.", true);
      } finally {
        submit.disabled = false;
        submit.textContent = label;
      }
    });
  }
})();
