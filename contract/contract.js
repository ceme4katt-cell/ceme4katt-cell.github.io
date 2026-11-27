/* Синотека — онлайн-подписание договора.
   Форма → три документа Word (.docx) с автозаполнением и подписью →
   скачивание на устройство + отправка копий на сервер (/api/contract). */
(() => {
  "use strict";

  const form = document.getElementById("contract-form");
  if (!form) return;

  /* ---------- Подпись ---------- */
  const pad = document.getElementById("signature-pad");
  const ctx = pad.getContext("2d");
  let drawing = false, signed = false;
  const scalePad = () => {
    const ratio = Math.max(1, Math.floor(window.devicePixelRatio || 1));
    const rect = pad.getBoundingClientRect();
    const snapshot = signed ? ctx.getImageData(0, 0, pad.width, pad.height) : null;
    pad.width = Math.max(300, rect.width * ratio);
    pad.height = 180 * ratio;
    ctx.lineWidth = 3 * ratio;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#183436";
    if (snapshot) ctx.putImageData(snapshot, 0, 0);
  };
  scalePad();
  addEventListener("resize", scalePad);
  const pos = e => {
    const r = pad.getBoundingClientRect();
    const scaleX = pad.width / r.width, scaleY = pad.height / r.height;
    const p = e.touches ? e.touches[0] : e;
    return [(p.clientX - r.left) * scaleX, (p.clientY - r.top) * scaleY];
  };
  const start = e => { drawing = true; signed = true; pad.classList.remove("is-empty"); ctx.beginPath(); ctx.moveTo(...pos(e)); e.preventDefault(); };
  const move = e => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); e.preventDefault(); };
  const stop = () => { drawing = false; };
  pad.addEventListener("pointerdown", start);
  pad.addEventListener("pointermove", move);
  addEventListener("pointerup", stop);
  document.getElementById("signature-clear").addEventListener("click", () => {
    ctx.clearRect(0, 0, pad.width, pad.height);
    signed = false;
  });
  const signaturePng = () => {
    // Обрезаем пустые поля и уменьшаем до разумного размера для вставки в документ.
    const copy = document.createElement("canvas");
    copy.width = pad.width; copy.height = pad.height;
    copy.getContext("2d").drawImage(pad, 0, 0);
    const data = copy.getContext("2d").getImageData(0, 0, copy.width, copy.height);
    let minX = copy.width, minY = copy.height, maxX = 0, maxY = 0;
    for (let y = 0; y < copy.height; y++) for (let x = 0; x < copy.width; x++) {
      if (data.data[(y * copy.width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (maxX <= minX || maxY <= minY) return null;
    const padX = 20, padY = 15;
    minX = Math.max(0, minX - padX); minY = Math.max(0, minY - padY);
    maxX = Math.min(copy.width, maxX + padX); maxY = Math.min(copy.height, maxY + padY);
    const w = maxX - minX, h = maxY - minY;
    const MAX_W = 520;
    const k = w > MAX_W ? MAX_W / w : 1;
    const out = document.createElement("canvas");
    out.width = Math.round(w * k); out.height = Math.round(h * k);
    out.getContext("2d").drawImage(copy, minX, minY, w, h, 0, 0, out.width, out.height);
    return out.toDataURL("image/png").split(",")[1];
  };

  /* ---------- Данные формы ---------- */
  const abiturientBlock = document.getElementById("abiturient-block");
  form.elements.role.addEventListener("change", () => {
    abiturientBlock.hidden = form.elements.role.value === "self";
  });
  if (!form.elements.doc_date.value) {
    form.elements.doc_date.value = new Date().toISOString().slice(0, 10);
  }

  const MONTHS = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  const ruDate = iso => {
    if (!iso) return "«___» __________ 20__ г.";
    const [y, m, d] = iso.split("-").map(Number);
    return `«${String(d).padStart(2, "0")}» ${MONTHS[m - 1]} ${y} г.`;
  };
  const shortDate = iso => {
    if (!iso) return "__.__.20__";
    const [y, m, d] = iso.split("-");
    return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
  };

  const collect = () => {
    const v = Object.fromEntries(new FormData(form));
    const services = [...form.querySelectorAll('input[name="svc"]:checked')].map(x => x.value);
    const self = v.role === "self";
    return {
      role: v.role,
      roleText: self ? "сам Абитуриент" : (v.role === "parent" ? "родитель" : "законный представитель"),
      city: (v.city || "").trim(),
      dateIso: v.doc_date,
      dateRu: ruDate(v.doc_date),
      dateShort: shortDate(v.doc_date),
      signer: {
        name: (v.signer_name || "").trim(),
        birth: v.signer_birth,
        birthRu: shortDate(v.signer_birth),
        birthLong: ruDate(v.signer_birth),
        doc: (v.signer_doc || "").trim(),
        address: (v.signer_address || "").trim(),
        phone: (v.signer_phone || "").trim(),
        email: (v.signer_email || "").trim()
      },
      abiturient: self ? null : {
        name: (v.ab_name || "").trim(),
        birth: v.ab_birth,
        birthShort: shortDate(v.ab_birth),
        doc: (v.ab_doc || "").trim()
      },
      abName: self ? (v.signer_name || "").trim() : (v.ab_name || "").trim(),
      abBirth: self ? shortDate(v.signer_birth) : shortDate(v.ab_birth),
      authority: (v.authority || "").trim(),
      services
    };
  };

  /* ---------- Тексты документов ---------- */
  const U = "____________________";
  const customerLine = d => d.abiturient
    ? `${d.signer.name}, дата рождения ${d.signer.birthRu}, документ: ${d.signer.doc}, адрес регистрации: ${d.signer.address}, телефон ${d.signer.phone}, e-mail ${d.signer.email}`
    : `${d.signer.name}, дата рождения ${d.signer.birthRu}, документ: ${d.signer.doc}, адрес регистрации: ${d.signer.address}, телефон ${d.signer.phone}, e-mail ${d.signer.email}`;
  const abLine = d => `Фамилия, имя, отчество: ${d.abName} · Дата рождения: ${d.abBirth}`;

  const agreement = d => [
    ["t", "Рамочный договор оказания услуг"],
    ["t", "по поступлению в вузы Китая"],
    ["c", `Договор № ${U}`],
    ["c", `г. ${d.city} · ${d.dateRu}`],
    ["p", `Индивидуальный предприниматель Пивоварова Анастасия Алексеевна, ИНН 366322260106, ОГРНИП 325366800077313, далее — «Исполнитель», и ${customerLine(d)}, далее — «Заказчик», заключили настоящий договор. Услуги оказываются в интересах абитуриента ${d.abName} (дата рождения ${d.abBirth}), далее — «Абитуриент». Если Абитуриент совершеннолетний и сам заключает договор, он одновременно является Заказчиком.`],
    ["h", "1. Предмет договора"],
    ["p", "1.1. Исполнитель оказывает Заказчику информационные, консультационные и организационные услуги по вопросам выбора программ и поступления Абитуриента в образовательные организации КНР. Заказчик принимает и оплачивает заказанные услуги."],
    ["p", "1.2. Этот договор устанавливает общие правила. Конкретные услуги, их объём, этапы, результат каждого этапа, сроки, стоимость и порядок оплаты стороны согласуют в отдельном Заказе по форме Приложения № 1. Стороны могут подписать несколько Заказов; каждый действует в рамках этого договора. Услуга, не названная в подписанном Заказе, в цену не входит."],
    ["p", "1.3. Возможные услуги: консультация; анализ профиля и подбор вузов или программ; план поступления; проверка комплекта документов; помощь с заполнением и подачей заявок; переписка с вузами; информационная поддержка по грантам и визовым требованиям. Конкретный состав определяет только Заказ. Обучение, подготовка по образовательной программе, оказание услуг самого вуза, оформление визы государственным органом и юридическое представительство этим договором не предусматриваются."],
    ["p", "1.4. Исполнитель отвечает за добросовестное выполнение согласованных действий. Решение о зачислении, гранте, визе, жилье и сроках ответа принимают независимые организации и органы; Исполнитель не гарантирует их положительного решения. Это не освобождает Исполнителя от ответственности за собственные ошибки и нарушение согласованного объёма или срока."],
    ["h", "2. Как выполняется Заказ"],
    ["p", "2.1. Исполнитель приступает к Заказу после его согласования сторонами, получения предусмотренной предоплаты и сведений, документов и разрешений, без которых конкретный этап выполнить нельзя. Срок такого этапа исчисляется с последнего из этих событий, если в Заказе не указан иной порядок. О недостающих материалах Исполнитель сообщает Заказчику без неоправданной задержки."],
    ["p", "2.2. Исполнитель сообщает известные ему существенные требования и сроки подачи, готовит согласованные материалы, направляет результаты по контактам из раздела 8 и по запросу информирует о ходе работы. Проверка документов означает проверку полноты и видимых несоответствий в согласованном объёме, а не удостоверение их подлинности."],
    ["p", "2.3. Заказчик своевременно сообщает достоверные сведения, предоставляет читаемые документы, выполняет требования вуза и подтверждает выбор программы, вуза, перечня и версии документов до подачи. Абитуриент самостоятельно проходит испытания и собеседования, соблюдает требования к языку, оплачивает обучение и сборы и выполняет правила пребывания, если соответствующие действия не поручены Исполнителю по Заказу."],
    ["p", "2.4. Подача заявки или оплата сбора Исполнителем производится после подтверждения Заказчиком выбранных вуза, программы, периода приёма, окончательного пакета документов и связанных расходов по электронной почте или иным согласованным письменным способом. Действия от имени Абитуриента, требующие полномочий, выполняются только при наличии надлежащей доверенности или иного разрешения."],
    ["p", "2.5. Если Заказчик не предоставил нужные материалы или подтверждения вовремя, Исполнитель письменно предупреждает о последствиях. Сроки зависящих от этого этапов переносятся на период задержки; при угрозе пропуска внешнего срока стороны письменно согласуют иной маршрут либо прекращают соответствующий Заказ с расчётом по разделу 5. Если проблема возникла у вуза, визового центра или иного третьего лица, Исполнитель сообщает о ней и предлагает возможное решение; это не меняет цену и объём без согласия Заказчика."],
    ["p", "2.6. Исполнитель вправе привлекать специалистов к отдельным действиям, сохраняя ответственность перед Заказчиком за порученные им услуги. Передача персональных данных таким лицам и иностранным вузам допускается только при наличии законного основания и соблюдении требований к защите данных."],
    ["h", "3. Стоимость и сторонние расходы"],
    ["p", "3.1. Цена услуг Исполнителя в рублях, этапные цены и график платежей указаны в Заказе. Это окончательная цена для Заказчика, включая применимые налоги. Цена подписанного Заказа не меняется в одностороннем порядке. Условия нового Заказа стороны определяют заново."],
    ["p", "3.2. Сборы вузов, экзамены, переводы, нотариат, легализация, доставка, медицинские, визовые, дорожные и иные сторонние расходы оплачиваются отдельно только тогда, когда они прямо перечислены в Заказе как расходы Заказчика. По общему правилу Заказчик платит их поставщику напрямую. Исполнитель может оплатить их за Заказчика лишь после отдельного письменного согласования получателя, суммы либо её предельного размера и порядка подтверждения фактического платежа. Невозвратность стороннего платежа определяется правилами его получателя и законом; Исполнитель передаёт доступные подтверждения."],
    ["p", "3.3. Дополнительные услуги и расходы, в том числе сверх согласованного предела, возникают только после письменного согласия Заказчика. Исполнитель выдаёт предусмотренные законом документы об оплате. При просрочке платежа Исполнитель вправе после письменного предупреждения приостановить неоплаченный этап в пределах закона, уведомив о риске пропуска сроков."],
    ["h", "4. Результат и замечания"],
    ["p", "4.1. Результат консультации — проведённая встреча и, если это включено в Заказ, её письменное резюме. Результат подбора — согласованный список или план. Результат подачи — подтверждение отправки заявки в указанный вуз; результат сопровождения — действия и отчётность по этапам Заказа. Решение вуза о зачислении не является условием приёмки надлежаще выполненных услуг, если стороны прямо не предусмотрели иной оплачиваемый этап."],
    ["p", "4.2. По окончании этапа Исполнитель направляет результат и краткий отчёт с подтверждающими материалами, при необходимости — акт. Заказчик вправе в течение 5 рабочих дней сообщить конкретные замечания; Исполнитель рассматривает их и исправляет недостатки в разумный срок либо мотивированно отвечает. Отсутствие замечаний учитывается как одно из подтверждений исполнения при наличии доказательств реально выполненных действий, но не лишает Заказчика прав при недостатках услуг, предусмотренных законом."],
    ["p", "4.3. Число консультаций, вузов, заявок, проверок и правок ограничено тем, что прямо указано в Заказе. Стороны сохраняют переписку, материалы и подтверждения отправки, необходимые для проверки выполненной работы."],
    ["h", "5. Отказ от услуг и ответственность"],
    ["p", "5.1. Заказчик вправе отказаться от договора или любого неисполненного Заказа в любое время, направив уведомление Исполнителю. Заказчик оплачивает фактически оказанные к моменту отказа услуги и фактически понесённые, документально подтверждённые расходы Исполнителя, непосредственно связанные с этим Заказом и не включённые повторно в цену оказанных услуг. Фиксированный штраф или автоматическое удержание всей предоплаты не применяется."],
    ["p", "5.2. Исполнитель в течение 10 календарных дней после получения требования предоставляет расчёт по выполненным этапам и расходам и возвращает остаток предоплаты на реквизиты, сообщённые Заказчиком, если закон не предусматривает более короткий срок. Если этап не завершён, объём его реально оказанной части подтверждается материалами и оценивается соразмерно фактическим действиям и согласованной этапной цене; спорная сумма может быть оспорена Заказчиком."],
    ["p", "5.3. Исполнитель может отказаться от дальнейшего оказания услуг в случаях и на условиях, допускаемых законом, уведомив Заказчика, передав подготовленные материалы и произведя расчёт. При собственном одностороннем отказе Исполнитель возмещает Заказчику убытки в объёме, установленном законом. Недостоверные или подложные документы, отсутствие полномочий либо просьба совершить незаконное действие не обязывают Исполнителя выполнять такое действие."],
    ["p", "5.4. При недостатках, нарушении сроков или причинении убытков по вине Исполнителя Заказчик пользуется средствами защиты, установленными законодательством о защите прав потребителей. Ответственность за решения вуза, консульства или иных третьих лиц не подменяет ответственность Исполнителя за собственные действия. Стороны не отвечают за обстоятельства непреодолимой силы в пределах закона и своевременно уведомляют друг друга о препятствиях."],
    ["h", "6. Персональные данные и конфиденциальность"],
    ["p", "6.1. Исполнитель обрабатывает данные Заказчика, необходимые для заключения и исполнения договора, в соответствии с Федеральным законом № 152-ФЗ. Данные Абитуриента обрабатываются при наличии применимого законного основания. Отдельное согласие на обработку и передачу данных Абитуриента оформляется самостоятельным документом, если оно необходимо для выбранного способа работы и подачи в вузы; совершеннолетний Абитуриент подписывает его сам, за несовершеннолетнего действует законный представитель."],
    ["p", "6.2. До направления персональных данных получателю в КНР Исполнитель обеспечивает законные основания передачи и выполнение обязательных требований к трансграничной передаче. Если передача пока невозможна, стороны выбирают другой законный способ подачи или пересматривают соответствующий этап. Фотографии, отзывы и история поступления Абитуриента не публикуются без отдельного разрешения."],
    ["p", "6.3. Стороны не раскрывают полученные друг от друга документы и непубличные сведения, кроме случаев, необходимых для согласованного исполнения договора, либо когда раскрытие предусмотрено законом. Абитуриент и Заказчик вправе получать свои документы и результаты работы."],
    ["h", "7. Переписка и споры"],
    ["p", "7.1. Значимые сообщения направляются с адресов электронной почты, указанных в разделе 8, либо передаются под подпись. Для оперативного общения стороны могут использовать указанные там телефон и мессенджер. Скан-копии подписанного договора, Заказов и дополнительных соглашений, направленные с согласованных адресов, применяются сторонами до обмена оригиналами; по запросу стороны обмениваются оригиналами. Изменение объёма и цены требует явного согласования, молчание согласием не считается."],
    ["p", "7.2. Стороны стремятся урегулировать спор перепиской; претензия может быть направлена Исполнителю по почтовому или электронному адресу из раздела 8. Это условие не устанавливает обязательный досудебный порядок там, где он не предусмотрен законом. Применяется право РФ; потребитель сохраняет право выбора суда по закону."],
    ["p", "7.3. Договор действует с момента подписания сторонами до исполнения обязательств или прекращения по закону. Подписанный Заказ является его неотъемлемой частью. При расхождении условий Заказ уточняет только объём, сроки, цену и порядок выполнения именно указанной в нём услуги; остальные условия договора сохраняются."],
    ["h", "8. Сведения о сторонах и подписи"],
    ["b", "ИСПОЛНИТЕЛЬ"],
    ["p", "ИП Пивоварова Анастасия Алексеевна"],
    ["p", "ИНН 366322260106 · ОГРНИП 325366800077313"],
    ["p", "394006, г. Воронеж, ул. Кирова, д. 28"],
    ["p", "ip.pivovarova25@mail.ru · +7 906 583-26-53"],
    ["p", "Банк ВТБ (ПАО): р/с 40802810600810087920, к/с 30101810145250000411, БИК 044525411"],
    ["p", "Подпись: __________ / А. А. Пивоварова"],
    ["gap"],
    ["b", "ЗАКАЗЧИК"],
    ["p", `ФИО / наименование: ${d.signer.name}`],
    ["p", `Дата рождения / регистрационные сведения: ${d.signer.birthRu}`],
    ["p", `Документ / реквизиты: ${d.signer.doc}`],
    ["p", `Адрес: ${d.signer.address}`],
    ["p", `Телефон: ${d.signer.phone}`],
    ["p", `E-mail: ${d.signer.email}`],
    ["p", `Статус / основание полномочий (если применимо): ${d.roleText}${d.authority ? " — " + d.authority : ""}`],
    ["sig", `Подпись: / ${d.signer.name} /`],
    ["p", `Дата: ${d.dateRu}`],
    ["p", "Документ подписан простой электронной подписью (подпись нарисована владельцем на экране устройства) и направлен сторонам по электронной почте."]
  ];

  const order = d => [
    ["t", "Заказ на услугу"],
    ["c", "Приложение № 1 к рамочному договору оказания услуг"],
    ["c", `к договору № ${U} от ${d.dateRu}`],
    ["c", `г. ${d.city} · ${d.dateRu}`],
    ["p", `Заказчик: ФИО / наименование ${d.signer.name} поручает Исполнителю оказать услуги в интересах Абитуриента: ФИО ${d.abName} (дата рождения ${d.abBirth}) на следующих согласованных условиях.`],
    ["h", "1. Тариф и объём работ"],
    ["p", `Тариф: ${U} (наименование тарифа согласуется сторонами)`],
    ["p", "Объём и состав работ:"],
    ...d.services.map((s, i) => ["p", `${i + 1}. ${s}`]),
    ["h", "2. Стоимость и порядок оплаты"],
    ["p", `Стоимость услуг по настоящему Заказу: ${U} ₽ (согласуется сторонами в письменной форме до начала работ).`],
    ["p", `Порядок и сроки оплаты: ${U}`],
    ["p", `Сторонние расходы и порядок их оплаты: ${U}`],
    ["h", "3. Подтверждение Заказа"],
    ["p", "Подписывая настоящий Заказ, стороны подтверждают согласование тарифа, объёма услуг, стоимости и порядка оплаты."],
    ["gap"],
    ["b", "ИСПОЛНИТЕЛЬ"],
    ["p", "ИП Пивоварова Анастасия Алексеевна"],
    ["p", "Подпись: __________ / А. А. Пивоварова"],
    ["p", `Дата: ${d.dateRu}`],
    ["gap"],
    ["b", "ЗАКАЗЧИК"],
    ["p", `ФИО / наименование: ${d.signer.name}`],
    ["sig", `Подпись: / ${d.signer.name} /`],
    ["p", `Дата: ${d.dateRu}`],
    ["p", "Документ подписан простой электронной подписью (подпись нарисована владельцем на экране устройства) и направлен сторонам по электронной почте."]
  ];

  const consent = d => [
    ["t", "Согласие на обработку данных абитуриента"],
    ["c", "Самостоятельный документ без передачи конкретному получателю в КНР"],
    ["c", `г. ${d.city} · ${d.dateRu}`],
    ["p", `Я, ${d.signer.name}, дата рождения ${d.signer.birthRu}, документ, удостоверяющий личность: ${d.signer.doc}, адрес регистрации: ${d.signer.address}, телефон ${d.signer.phone}, e-mail ${d.signer.email}, действую как ${d.roleText} в интересах Абитуриента:`],
    ["p", abLine(d)],
    ...(d.abiturient ? [["p", `Документ: ${d.abiturient.doc}`]] : []),
    ...(d.authority ? [["p", `Основание полномочий (если применимо): ${d.authority}`]] : []),
    ["p", `Настоящим отдельно от договора даю ИП Пивоваровой Анастасии Алексеевне (ИНН 366322260106, ОГРНИП 325366800077313, адрес: 394006, г. Воронеж, ул. Кирова, д. 28, e-mail: ip.pivovarova25@mail.ru), далее — «Оператор», согласие на обработку персональных данных Абитуриента исключительно для подготовки документов и сопровождения по договору № ${U} от ${d.dateRu}.`],
    ["h", "1. Данные и действия"],
    ["p", "1.1. Фамилия, имя, отчество, дата рождения, гражданство, контакты, сведения документа, удостоверяющего личность, сведения об образовании, успеваемости и квалификации, языковых результатах, достижениях, портфолио, мотивационные материалы и статусы заявок — только в объёме, необходимом для исполнения договора. Медицинские сведения и иные специальные категории этим согласием не охватываются."],
    ["p", "1.2. Сбор, запись, систематизация, хранение, уточнение, использование, обезличивание, блокирование, удаление и уничтожение с автоматизацией и без неё. Распространение неопределённому кругу лиц и рекламное использование не разрешаются. Передача конкретному получателю в КНР до оформления отдельного уточнённого согласия не производится."],
    ["h", "2. Срок и отзыв"],
    ["p", `2.1. Согласие действует до «___» __________ 20___ г. либо до его отзыва, если это наступит раньше. Отозвать его можно заявлением на ip.pivovarova25@mail.ru или по адресу Оператора. Отзыв не отменяет законность уже совершённых действий; дальнейшая обработка прекращается, кроме случаев, допускаемых законом.`],
    ["gap"],
    ["sig", `Подпись: / ${d.signer.name} /`],
    ["p", `Дата: ${d.dateRu}`],
    ["p", "Документ подписан простой электронной подписью (подпись нарисована владельцем на экране устройства) и направлен сторонам по электронной почте."]
  ];

  /* ---------- Сборка .docx ---------- */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = u8 => {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  };
  const u16 = v => [v & 255, (v >>> 8) & 255];
  const u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const makeZip = entries => {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
    for (const entry of entries) {
      const name = enc.encode(entry.name);
      const data = entry.data;
      const crc = crc32(data);
      const local = new Uint8Array([
        0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(DOS_DATE),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)
      ]);
      parts.push(local, name, data);
      central.push(new Uint8Array([
        0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(DOS_DATE),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0),
        ...u16(0), ...u16(0), ...u32(0), ...u32(offset)
      ]), name);
      offset += local.length + name.length + data.length;
    }
    const cd = central.reduce((acc, part) => {
      const merged = new Uint8Array(acc.length + part.length);
      merged.set(acc); merged.set(part, acc.length);
      return merged;
    }, new Uint8Array(0));
    const end = new Uint8Array([
      0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(entries.length), ...u16(entries.length),
      ...u32(cd.length), ...u32(offset), ...u16(0)
    ]);
    const total = offset + cd.length + end.length;
    const out = new Uint8Array(total);
    let at = 0;
    for (const part of [...parts, cd, end]) { out.set(part, at); at += part.length; }
    return out;
  };

  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const para = (kind, text, sigBase64) => {
    if (kind === "gap") return "<w:p/>";
    if (kind === "sig") {
      const cx = 2286000, cy = 762000;
      return `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="1" name="Подпись"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="signature.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p><w:p><w:r><w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`;
    }
    const align = kind === "t" || kind === "c" ? `<w:pPr><w:jc w:val="center"/></w:pPr>` : "";
    const bold = kind === "t" || kind === "h" || kind === "b" ? "<w:rPr><w:b/></w:rPr>" : "";
    const size = kind === "t" ? '<w:rPr><w:b/><w:sz w:val="32"/></w:rPr>' : bold;
    return `<w:p>${align}<w:r>${size}<w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`;
  };

  const buildDocx = (paragraphs, sigBase64) => {
    const body = paragraphs.map(p => para(p[0], p[1], sigBase64)).join("");
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const sigBytes = sigBase64 ? Uint8Array.from(atob(sigBase64), c => c.charCodeAt(0)) : new Uint8Array(0);
    const entries = [
      { name: "[Content_Types].xml", data: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`) },
      { name: "_rels/.rels", data: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`) },
      { name: "word/document.xml", data: new TextEncoder().encode(documentXml) }
    ];
    if (sigBase64) {
      entries.push({ name: "word/_rels/document.xml.rels", data: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/signature.png"/></Relationships>`) });
      entries.push({ name: "word/media/signature.png", data: sigBytes });
    }
    return makeZip(entries);
  };

  const download = (name, bytes) => {
    const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };

  /* ---------- Отправка ---------- */
  const statusBox = form.querySelector(".form-message");
  const resultBox = document.getElementById("doc-result");
  const statusText = document.getElementById("doc-status");
  const filesBox = document.getElementById("doc-files");

  form.addEventListener("submit", async event => {
    event.preventDefault();
    statusBox.classList.remove("error");
    if (!form.reportValidity()) { statusBox.textContent = "Проверьте выделенные поля формы."; return; }
    if (form.elements.role.value !== "self") {
      const ab = form.elements.ab_name;
      if (!ab.value.trim()) { ab.setAttribute("aria-invalid", "true"); ab.focus(); statusBox.classList.add("error"); statusBox.textContent = "Впишите данные абитуриента — подписываете не он."; return; }
      ab.removeAttribute("aria-invalid");
    }
    const sig = signaturePng();
    if (!sig) {
      pad.classList.add("is-empty");
      pad.scrollIntoView({ block: "center", behavior: "smooth" });
      statusBox.classList.add("error");
      statusBox.textContent = "Поставьте подпись в поле «Подпись».";
      return;
    }
    const d = collect();
    const slug = d.signer.name.replace(/[^a-zа-яё0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "client";
    const stamp = d.dateIso || new Date().toISOString().slice(0, 10);
    const files = [
      { name: `Dogovor-${slug}-${stamp}.docx`, kind: "Рамочный договор", bytes: buildDocx(agreement(d), sig) },
      { name: `Zakaz-${slug}-${stamp}.docx`, kind: "Заказ на услугу", bytes: buildDocx(order(d), sig) },
      { name: `Soglasie-${slug}-${stamp}.docx`, kind: "Согласие на обработку данных", bytes: buildDocx(consent(d), sig) }
    ];

    statusBox.textContent = "Готовим документы…";
    const meta = {
      signer: d.signer, abiturient: d.abiturient, role: d.roleText,
      city: d.city, date: d.dateRu, services: d.services,
      email: d.signer.email, traffic_source: (window.SinotekaAnalytics && window.SinotekaAnalytics.source()) || "",
      signed_at: new Date().toISOString()
    };
    let delivered = false;
    const toBase64 = bytes => {
      let binary = "";
      const chunk = 8192;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      return btoa(binary);
    };
    try {
      const response = await fetch("/api/contract", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          meta,
          files: files.map(f => ({ name: f.name, kind: f.kind, data: toBase64(f.bytes) }))
        })
      });
      delivered = response.ok;
    } catch { delivered = false; }

    for (const f of files) download(f.name, f.bytes);

    resultBox.hidden = false;
    filesBox.innerHTML = "";
    for (const f of files) {
      const blob = new Blob([f.bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
      const a = document.createElement("a");
      a.className = "button";
      a.href = URL.createObjectURL(blob);
      a.download = f.name;
      a.textContent = "Скачать: " + f.kind;
      filesBox.append(a);
    }
    statusText.textContent = delivered
      ? "Документы подписаны. Копии направлены нам и вам на почту, файлы также сохранены на ваше устройство."
      : "Документы подписаны и сохранены на ваше устройство. Копию можно сразу отправить нам в мессенджере — мы подтвердим получение.";
    if (!delivered) {
      const note = document.createElement("p");
      note.style.marginTop = "12px";
      const tg = document.createElement("a");
      tg.className = "button jade";
      tg.target = "_blank"; tg.rel = "noopener";
      tg.href = "https://t.me/EXPERTSINOTEKA?text=" + encodeURIComponent(`Здравствуйте! Я подписал(а) договор онлайн (${d.signer.name}, ${d.dateRu}). Отправляю подписанные документы в этом чате.`);
      tg.textContent = "Отправить копию в Telegram ↗";
      note.append(tg);
      filesBox.append(note);
    }
    statusBox.textContent = "";
    resultBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
    window.SinotekaAnalytics && window.SinotekaAnalytics.reachGoal("contract_signed", { services: d.services.length });
  });
})();
