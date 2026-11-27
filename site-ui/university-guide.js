import { buildXmuOffers, buildHitOffers, curated, names, schoolCities, cityLabels } from "./university-offers.js";
import { buildRegionalOffers } from "./university-regional-offers.js";

const form = document.querySelector("[data-guide-form]");
const modes = [...document.querySelectorAll("[data-guide-mode]")];
const results = document.querySelector("[data-guide-results]");
const status = document.querySelector("[data-guide-status]");
const paginator = document.querySelector("[data-guide-pager]");
const cityPicker = form.elements.city;
const toefl = form.elements.toefl;
const scale = form.elements.toeflScale;
const pageSize = 16;
const labels = {
  language: "Языковой курс", bachelor: "Бакалавриат", master: "Магистратура",
  college: "Колледж", school: "Школа · 9–11 классы",
  en: "Английский", zh: "Китайский", both: "Английский и китайский по направлениям", math: "математика", physics: "физика", chemistry: "химия",
  chineseStem: "китайский для STEM", chineseHumanities: "китайский для гуманитарных направлений",
};
const subjectKeys = ["math", "physics", "chemistry", "chineseStem", "chineseHumanities"];
const scopes = {
  programs: "В подборке только программы для иностранцев, подтверждённые первоисточниками. Рядом указаны язык и год набора.",
  institutions: "Выбери город, чтобы найти вузы и колледжи с международным приёмом. Раскрой карточку, чтобы перейти на официальный сайт или посмотреть собранные программы.",
  schools: "Школы с подтверждёнными старшими классами для детей иностранных граждан. Возраст, наличие мест и условия зачисления проверь в школе.",
};
const escape = value => String(value ?? "").replace(/[&<>"']/g, token =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[token]));
const normalize = value => String(value).normalize("NFKC").toLowerCase().replace(/ё/g, "е");
const byName = new Intl.Collator("ru", { sensitivity: "base" });
const lookup = new Map();
const byInstitution = new Map();
let cities = {};
let all = [];
const params = new URLSearchParams(location.search);
const requestedMode = params.get("view");
let mode = Object.hasOwn(scopes, requestedMode) ? requestedMode : "institutions";
let page = 0;
let ready = false;

function readFilters() {
  const fields = new FormData(form);
  const score = key => fields.get(key) === "" || fields.get(key) === null ? null : Number(fields.get(key));
  return {
    city: fields.get("city"), query: normalize(fields.get("query")).trim().split(/\s+/).filter(Boolean),
    institutionType: fields.get("institutionType"), level: fields.get("level"), language: fields.get("language"), below: fields.has("below"),
    ielts: score("ielts"), toefl: score("toefl"), scale: fields.get("toeflScale"), sat: score("sat"),
    csca: Object.fromEntries(subjectKeys.map(key => [key, score(key)])),
  };
}

function checkScores(program, filters) {
  const compared = filters.sat !== null || filters.ielts !== null || filters.toefl !== null ||
    Object.values(filters.csca).some(value => value !== null);
  if (!compared) return { below: false, notes: [], state: "" };
  const rule = program.rules;
  const notes = [];
  let matched = 0;
  let below = false;
  const english = [];
  if (filters.ielts !== null && rule.english?.ielts !== undefined) {
    english.push({ name: "IELTS", value: filters.ielts, minimum: rule.english.ielts });
  }
  const toeflMinimum = rule.english?.["toefl" + filters.scale];
  if (filters.toefl !== null && toeflMinimum !== undefined) {
    english.push({ name: "TOEFL iBT", value: filters.toefl, minimum: toeflMinimum });
  }
  if (english.length) {
    const accepted = english.find(test => test.value >= test.minimum);
    if (accepted) {
      matched++;
      notes.push(accepted.name + " соответствует опубликованному минимуму " + accepted.minimum + ".");
    } else {
      const unassessedToefl = filters.toefl !== null && toeflMinimum === undefined;
      below = !unassessedToefl;
      notes.push("Проверенные баллы ниже минимума (" + english.map(test => test.name + " " + test.minimum).join(" или ") + ").");
    }
  }
  if (filters.toefl !== null && toeflMinimum === undefined && rule.english) {
    notes.push("В объявлении нет порога для выбранной шкалы TOEFL.");
  }
  if (filters.sat !== null && rule.sat !== undefined) {
    if (filters.sat >= rule.sat) {
      matched++;
      notes.push("SAT соответствует опубликованному минимуму " + rule.sat + ".");
    } else {
      below = true;
      notes.push("SAT ниже минимума " + rule.sat + " для маршрута SAT.");
    }
    if (rule.extra) notes.push(rule.extra);
  } else if (filters.sat !== null && rule.satReference) {
    notes.push("SAT рассматривают дополнительно; опубликованного минимального балла нет.");
  }
  if (rule.csca) {
    const missing = rule.csca.filter(key => filters.csca[key] === null);
    if (missing.length) notes.push("Нужны результаты CSCA: " + missing.map(key => labels[key]).join(", ") + ".");
    notes.push("По CSCA вуз требует результаты; числовой порог по карточке не опубликован.");
  }
  if (!notes.length) notes.push("Для введённых экзаменов нет опубликованного числового порога в этой карточке.");
  const state = below ? "below" : matched ? "matched" : "review";
  return { below, notes, state };
}

function paragraph(title, value) {
  return "<div><dt>" + escape(title) + "</dt><dd>" + escape(value) + "</dd></div>";
}

function programCard(program, state, withinInstitution = false) {
  const headings = { matched: "Часть требований по баллам совпадает", review: "Уточни условия приёма", below: "Ниже опубликованного порога" };
  const institution = lookup.get(program.institution);
  const meta = [labels[program.level], labels[program.language] ?? "Язык уточняется", program.year ? "Набор " + program.year : "Год уточняется"];
  const sourceLinks = program.sources.map((url, index) =>
    '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' +
    (index === 0 ? "Официальная программа и правила" : "Дополнительный источник " + index) + " ↗</a>").join("");
  const career = program.career ? paragraph("Возможный старт", program.career[0]) + paragraph("Куда можно вырасти", program.career[1]) : "";
  return '<details class="guide-result"><summary><span class="guide-result-copy"><span class="guide-meta">' + escape(meta.join(" · ")) +
    '</span><strong>' + escape(program.title) + '</strong>' +
    (withinInstitution ? "" : "<span>" + escape(institution.name + " · " + cityName(program.city)) + "</span>") +
    (state?.state ? '<span class="guide-match" data-state="' + state.state + '">' + headings[state.state] + "</span>" : "") +
    '</span></summary><div class="guide-result-body"><dl>' +
    paragraph("Факультет или подразделение", program.faculty) +
    (program.department && program.department !== program.faculty ? paragraph("Кафедра", program.department) : "") +
    (program.campus ? paragraph("Кампус", program.campus) : "") +
    paragraph("Срок учёбы", program.duration) + paragraph("Стоимость", program.tuition) +
    paragraph("Поступление", program.requirements) + paragraph("Стипендии и гранты", program.scholarships) + career +
    "</dl>" + (program.specialties ? '<div class="guide-match-notes"><strong>Специальности в каталоге</strong><ul>' +
      program.specialties.map(title => "<li>" + escape(title) + "</li>").join("") + "</ul></div>" : "") +
    (state?.notes.length ? '<ul class="guide-match-notes">' +
      state.notes.map(note => "<li>" + escape(note) + "</li>").join("") + "</ul>" : "") +
    '<div class="guide-official">' + sourceLinks + "</div></div></details>";
}

function cityName(code) {
  return cityLabels[code] ?? cities[code]?.[0] ?? code;
}

function textMatches(program, words) {
  const institute = lookup.get(program.institution);
  const text = normalize([institute.name, institute.chinese, institute.pinyin, institute.alias, cityName(program.city),
    cities[program.city]?.[1], program.title, program.faculty, program.department, program.code, ...(program.specialties ?? [])].filter(Boolean).join(" "));
  return words.every(word => text.includes(word));
}

function institutionCard(institute, programs) {
  const languages = [...new Set(programs.map(program => labels[program.language]).filter(Boolean))].join(", ");
  const places = [...new Set([institute.city, ...programs.map(program => program.city)].map(cityName))].join(", ");
  const type = institute.type === "college" ? "Колледж" : "Вуз";
  const link = (url, label) => url ? '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + label + " ↗</a>" : "";
  const evidence = link(institute.admissions, "Международный приём") + link(institute.source, "Официальное подтверждение");
  const description = programs.length ? [languages, "Карточек программ: " + programs.length].filter(Boolean).join(" · ") :
    "Подтверждён международный приём";
  return '<details class="guide-result guide-institution"><summary><span class="guide-result-copy"><span class="guide-meta">' +
    escape(places + " · " + type) + '</span><strong>' + escape(institute.name) + '</strong><span>' + escape(description) +
    '</span></span></summary><div class="guide-result-body">' +
    (evidence ? '<div class="guide-official guide-institution-sources">' + evidence + "</div>" : "") +
    programs.map(program => programCard(program, null, true)).join("") + "</div></details>";
}

function findInstitutions(filters) {
  const entries = [];
  for (const [id, institution] of lookup) {
    if (institution.type === "school" || (filters.institutionType && filters.institutionType !== institution.type)) continue;
    const stored = byInstitution.get(id) ?? [];
    if (filters.city && filters.city !== institution.city && !stored.some(program => program.city === filters.city)) continue;
    const programs = stored.filter(program => (!filters.city || program.city === filters.city) && textMatches(program, filters.query));
    const identity = normalize([institution.name, institution.chinese, institution.pinyin, institution.alias, cityName(institution.city),
      cities[institution.city]?.[1]].filter(Boolean).join(" "));
    if (filters.query.every(word => identity.includes(word)) || programs.length) entries.push({ institution, programs });
  }
  return entries.sort((a, b) => byName.compare(cityName(a.institution.city), cityName(b.institution.city)) ||
    byName.compare(a.institution.name, b.institution.name));
}

function render() {
  if (!ready) return;
  const filters = readFilters();
  let entries;
  if (mode === "institutions") {
    entries = findInstitutions(filters);
  } else {
    const eligible = all.filter(program =>
      (mode === "schools" ? program.level === "school" : program.level !== "school") &&
      (!filters.city || filters.city === program.city) &&
      (mode !== "programs" || ((!filters.level || program.level === filters.level) && (!filters.language || program.language === filters.language || program.language === "both"))) &&
      textMatches(program, filters.query));
    const rank = { matched: 0, review: 1, "": 1, below: 2 };
    entries = eligible.map(program => ({ program, state: mode === "programs" ? checkScores(program, filters) : null }))
      .filter(entry => filters.below || !entry.state?.below)
      .sort((first, second) => rank[first.state?.state ?? ""] - rank[second.state?.state ?? ""]);
  }
  const totalPages = Math.ceil(entries.length / pageSize);
  page = Math.min(page, Math.max(0, totalPages - 1));
  const visible = entries.slice(page * pageSize, (page + 1) * pageSize);
  results.innerHTML = entries.length ? visible.map(entry => mode === "institutions" ? institutionCard(entry.institution, entry.programs) :
    programCard(entry.program, entry.state)).join("") :
    '<p class="guide-empty">По этим условиям в проверенной подборке сейчас нет вариантов. Попробуй другой город, язык или формат.</p>';
  status.textContent = (mode === "institutions" ? "Заведений: " : mode === "schools" ? "Школ: " : "Вариантов: ") + entries.length;
  paginator.hidden = totalPages < 2;
  paginator.querySelector("[data-guide-page-status]").textContent = (page + 1) + " / " + totalPages;
  paginator.querySelector('[data-guide-page="-1"]').disabled = page === 0;
  paginator.querySelector('[data-guide-page="1"]').disabled = page >= totalPages - 1;
}

function updateCities() {
  const previous = cityPicker.value;
  const venues = all.filter(offer => (offer.level === "school") === (mode === "schools")).map(offer => offer.city);
  if (mode === "institutions") {
    for (const place of lookup.values()) if (place.type !== "school") venues.push(place.city);
  }
  const values = [...new Set(venues)];
  values.sort((a, b) => byName.compare(cityName(a), cityName(b)));
  cityPicker.replaceChildren(new Option("Все города", ""), ...values.map(value => new Option(cityName(value), value)));
  if (values.includes(previous)) cityPicker.value = previous;
}

function updateScale() {
  const revised = scale.value === "6";
  toefl.min = revised ? "1" : "0";
  toefl.max = revised ? "6" : "120";
  toefl.step = revised ? "0.5" : "1";
}

function updateMode() {
  for (const item of modes) item.setAttribute("aria-pressed", String(item.dataset.guideMode === mode));
  for (const panel of document.querySelectorAll("[data-guide-panel]")) {
    panel.hidden = panel.dataset.guidePanel !== mode;
    for (const input of panel.querySelectorAll("input, select")) input.disabled = panel.hidden;
  }
  document.querySelector("[data-guide-scope]").textContent = scopes[mode];
  page = 0;
  updateCities();
}
for (const button of modes) {
  button.addEventListener("click", () => {
    mode = button.dataset.guideMode;
    updateMode();
    render();
  });
}
scale.addEventListener("change", updateScale);
form.addEventListener("submit", event => {
  event.preventDefault();
  page = 0;
  render();
  document.querySelector("#guide-results").focus();
});
form.addEventListener("reset", () => requestAnimationFrame(() => {
  page = 0;
  updateScale();
  render();
}));
paginator.addEventListener("click", event => {
  const button = event.target.closest("[data-guide-page]");
  if (!button) return;
  page += Number(button.dataset.guidePage);
  render();
  document.querySelector("#guide-results").focus();
});

async function getData(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error("Cannot load " + path);
  return response.json();
}

try {
  const [register, xmu, hit] = await Promise.all([
    getData("/site-data/guide-places.json"),
    getData("/site-data/guide-xmu-programs.json"),
    getData("/site-data/guide-hit-programs.json"),
  ]);
  cities = register.cities;
  const offers = [...curated, ...buildXmuOffers(xmu), ...buildHitOffers(hit), ...buildRegionalOffers(register.institutions)];
  for (const entry of register.institutions) lookup.set(entry.id, entry);
  for (const [id, city] of Object.entries(schoolCities)) lookup.set(id, { name: names[id], city, type: "school" });
  all = offers.map(program => ({ ...program, city: program.city ?? lookup.get(program.institution).city }));
  for (const program of all) {
    if (!byInstitution.has(program.institution)) byInstitution.set(program.institution, []);
    byInstitution.get(program.institution).push(program);
  }
  const schools = all.filter(program => program.level === "school").length;
  const institutions = lookup.size - schools;
  const locationCount = new Set([...Array.from(lookup.values()).filter(entry => entry.type !== "school").map(entry => entry.city),
    ...all.filter(program => program.level !== "school").map(program => program.city)]).size;
  document.querySelector("[data-guide-count]").textContent =
    institutions + " вузов и колледжей · " + locationCount + " городов и округов · " + (all.length - schools) + " карточек программ";
  ready = true;
  updateMode();
  const initialCity = params.get("city");
  if (Array.from(cityPicker.options).some(option => option.value === initialCity)) cityPicker.value = initialCity;
  updateScale();
  render();
} catch (error) {
  console.error(error);
  document.querySelector("[data-guide-count]").textContent = "Каталог не загрузился. Обнови страницу.";
}
