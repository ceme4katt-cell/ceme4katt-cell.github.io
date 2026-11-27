const nuaa = "4132010287";
const xmu = "4135010384";
const sjtu = "4131010248";
const pku = "4111010001";
const blcu = "4111010032";
const szpu = "4144011113";
const zju = "4133010335";
const hit = "4123010213";
const zjiet = "4133012864";
export const names = {
  [nuaa]: "Нанкинский университет аэронавтики и астронавтики (NUAA)",
  [xmu]: "Сямыньский университет (XMU)",
  [sjtu]: "Шанхайский университет Цзяотун (SJTU)",
  [pku]: "Пекинский университет (PKU)",
  [blcu]: "Пекинский университет языка и культуры (BLCU)",
  [szpu]: "Шэньчжэньский политехнический университет (SZPU)",
  [zju]: "Чжэцзянский университет (ZJU)",
  [hit]: "Харбинский политехнический институт (HIT)",
  [zjiet]: "Чжэцзянский колледж экономики и торговли (ZJIET)",
  "school-wab": "Western Academy of Beijing",
  "school-isb": "International School of Beijing",
  "school-sas": "Shanghai American School",
};
const money = value => new Intl.NumberFormat("ru-RU").format(value);
export const annual = value => money(value) + " CNY / год";
export const offer = (institution, level, language, year, title, faculty, duration, tuition, requirements, scholarships, sources, career, rules = {}) =>
  ({ institution, level, language, year, title, faculty, duration, tuition, requirements, scholarships, sources, career, rules });
const nuaaBrochure = "https://ciee.nuaa.edu.cn/_t1029/2025/1121/c16499a388281/page.htm";
const nuaaScholarships = "https://ciee.nuaa.edu.cn/academics/scholarships-fees";
const nuaaFunding = "В наборе 2026: CSC Type A, гранты провинции Цзянсу и города Нанкин, NUAA Fly-High. Для Fly-High заявлено покрытие обучения на один учебный год. У каждого конкурса свои сроки и правила.";
const engineering = ["младший инженер-конструктор или инженер по испытаниям", "ведущий инженер, руководитель конструкторской группы"];
const trade = ["координатор экспорта или младший аналитик закупок", "менеджер по международным продажам, руководитель направления ВЭД"];
const languageTrack = ["после курса — подготовка к HSK и поступлению или использование китайского в текущей профессии", "дальнейший путь зависит от профильного образования и уровня языка"];
const tech = ["младший разработчик или инженер данных", "ведущий разработчик, архитектор систем"];
const aerospace = ["инженер по расчётам или исследователь в инженерной группе", "ведущий инженер, технический руководитель проекта"];
const sjtuSource = "https://en.sjtu.edu.cn/study-sjtu/prospective/degree-programs/278";
const blcuGuide = "https://admission.blcu.edu.cn/_upload/article/files/39/74/e89e82e5490687d93679a0c4b3c4/206c8a45-4a29-45e6-9870-cfd697dd5c60.pdf";
const blcuEntry = "https://admission.blcu.edu.cn/en/39/list.htm";
const schoolBeijing = "https://english.beijing.gov.cn/livinginbeijing/educationforchildren/202204/t20220425_2690381.html";
const schoolRules = "https://english.beijing.gov.cn/livinginbeijing/educationforchildren/primaryandsecondaryeducation/202204/t20220425_2690360.html";
const schoolOptions = "Уточни соответствие возраста классу, наличие мест, языковую оценку и документы об опеке у школы.";
const zjuGuide = "https://iczu.zju.edu.cn/admissionsen/2026/1110/c95498a3225495/page.htm";
const zjuEnglish = "https://iczu.zju.edu.cn/_upload/article/files/0f/d6/b10d4dee4017b5f2898acb548c3a/291c6d13-dfab-41be-9d98-116e62a17387.pdf";
const zjuChinese = "https://iczu.zju.edu.cn/_upload/article/files/0f/d6/b10d4dee4017b5f2898acb548c3a/efde9e8e-391f-4dff-a11c-5a9e0a2661c6.pdf";
const medicine = ["после диплома — стажёр или ординатор при выполнении местных требований", "врач-специалист после необходимого обучения и получения права на практику"];
const zjietBrochure = "https://gjjyxy.zjiet.edu.cn/_upload/article/files/78/73/156780b74a6ca02ca4e9087bb89f/8d4f8934-7408-4750-8f59-aa170d409c4c.pdf";

export const schoolCities = { "school-wab": "北京市", "school-isb": "北京市", "school-sas": "上海市" };
export const cityLabels = {
  漳州市: "Чжанчжоу", 义乌市: "Иу", 海宁市: "Хайнин", 常州市: "Чанчжоу",
  南通市: "Наньтун", 镇江市: "Чжэньцзян", 淄博市: "Цзыбо", 德阳市: "Дэян",
  广元市: "Гуанъюань", 江门市: "Цзянмэнь", 湛江市: "Чжаньцзян", 汕头市: "Шаньтоу",
};
export const curated = [
  offer(nuaa, "bachelor", "en", 2026, "Машиностроение", "Mechanical Engineering",
    "4 года", annual(23900), "Аттестат, IELTS Academic 6.0 или TOEFL iBT 80, либо признанное вузом подтверждение. CSCA — математика и физика; пороги не указаны.", nuaaFunding,
    [nuaaBrochure, "https://ciee.nuaa.edu.cn/programs/bachelors-in-mechanical-engineering"], engineering,
    { english: { ielts: 6, toefl120: 80 }, csca: ["math", "physics"] }),
  offer(nuaa, "bachelor", "en", 2026, "Международный бизнес и торговля", "College of Economics and Management",
    "4 года", annual(22900), "Аттестат, IELTS Academic 6.0 или TOEFL iBT 80, либо признанное вузом подтверждение. CSCA — математика; проходной балл не указан.", nuaaFunding,
    [nuaaBrochure, "https://ciee.nuaa.edu.cn/programs/undergraduate/bachelors-in-international-business-trade"], trade,
    { english: { ielts: 6, toefl120: 80 }, csca: ["math"] }),
  ...[
    ["Авиационная инженерия", "Aeronautical Engineering", aerospace],
    ["Искусственный интеллект", "Computer Science and Technology", tech],
    ["Электротехника и электроника", "Electrical Engineering and Automation",
      ["младший инженер-электронщик или инженер по автоматизации", "ведущий инженер по электронике или руководитель разработки"]],
    ["Гражданское строительство", "Civil Engineering",
      ["младший инженер-проектировщик или инженер строительного участка", "ведущий проектировщик или руководитель строительного проекта"]],
  ].map(([title, faculty, career]) => offer(nuaa, "bachelor", "en", 2026, title, faculty, "4 года", annual(23900),
    "Аттестат, IELTS Academic 6.0 или TOEFL iBT 80, либо признанное вузом подтверждение. CSCA на английском — математика и физика.",
    nuaaFunding, [nuaaBrochure, "https://cie.nuaa.edu.cn/_t1804/16496/list.psp"], career,
    { english: { ielts: 6, toefl120: 80 }, csca: ["math", "physics"] })),
  offer(nuaa, "master", "en", 2027, "Авиационно-космическая наука и техника", "Aerospace Science and Technology",
    "2,5 года", annual(33600), "Для магистратуры требуется предыдущее высшее образование. Официальная страница приводит языковые пороги предыдущего набора; условия нового набора нужно подтвердить отдельно.", "Варианты CSC и университетского финансирования описаны на странице стипендий. Доступность зависит от набора.",
    ["https://ciee.nuaa.edu.cn/programs/masters-in-aerospace-science-and-technology", nuaaScholarships], aerospace),
  offer(nuaa, "language", "en", 2027, "Курс китайского языка", "College of International Education",
    "Семестр или учебный год", annual(16800), "Вуз принимает начинающих. На странице курса указано, что результаты CSCA, HSK и экзаменов по английскому не нужны; требования к возрасту уточни у вуза.", "Для этого курса страница программы не указывает доступных стипендий.",
    ["https://ciee.nuaa.edu.cn/programs/chinese-language-program"], languageTrack),
  offer(xmu, "language", "zh", null, "Долгосрочный курс китайского языка", "Overseas Education College",
    "Более 6 месяцев", annual(26000), "Требования к конкретной группе, сроки и документы уточни в Overseas Education College.", "International Chinese Language Teachers Scholarship — отдельный конкурс с собственными требованиями к языку и срокам.",
    ["https://admissions.xmu.edu.cn/Admissions/Costs.htm", "https://admissions.xmu.edu.cn/info/1061/4020.htm"], languageTrack),
  ...[
    ["Машиностроение", engineering],
    ["Электротехника и компьютерная инженерия", tech],
    ["Наука о данных и технологии больших данных", tech],
    ["Информатика и вычислительные технологии", tech],
  ].map(([title, career]) => offer(sjtu, "bachelor", "en", 2027, title, "Global College · Engineering Cluster",
    "Срок уточни по учебному плану", "Смотри тарифы программы по ссылке", "IELTS 6.0; TOEFL iBT 90 по шкале 0–120 или 4.5 по шкале 1–6 по дате теста. CSCA с математикой обязателен. SAT/ACT можно подать на предварительное рассмотрение; CSCA всё равно понадобится. Опубликованные баллы зачисленных — статистика, не минимум.",
    "На странице набора перечислены конкурсные стипендии SJTU и Шанхая; уточни подходящую категорию.",
    [sjtuSource], career, { english: { ielts: 6, toefl120: 90, toefl6: 4.5 }, csca: ["math"], satReference: true })),
  offer(pku, "bachelor", "zh", 2026, "Бакалавриат без письменного экзамена", "Направление выбирается по списку факультетов набора",
    "Зависит от специальности", "Стоимость по факультету указана в объявлении", "Для маршрута SAT нужен суммарный балл от 1400 и три разных экзамена AP от 4 доступного уровня. Другие маршруты и требования к китайскому смотри в правилах набора. Балл SAT сам по себе заявку не подтверждает.",
    "Стипендии для иностранных студентов перечислены в объявлении; доступность зависит от направления и конкурса.",
    ["https://www.isd.pku.edu.cn/en/detail.php?id=816", "https://isd.pku.edu.cn/en/detail.php?id=813"], null, { sat: 1400, extra: "Проверь отдельное условие: три экзамена AP от 4." }),
  offer(blcu, "language", null, 2026, "Практический китайский", "Программы без получения степени",
    "1 семестр", "13 600 CNY / семестр", "Учебный формат, даты и правила подачи приведены в официальном списке курсов. Язык объяснений уточни у вуза.", "Отдельный грант в описании этого курса не указан.",
    ["https://admission.blcu.edu.cn/_upload/article/files/0e/5a/e449283243e7b875623ae49a3f27/880e2b7c-31a0-4b95-9ed2-e22eed119375.pdf"], languageTrack),
  ...[
    ["Финансы и цифровые финансовые технологии", "Школа бизнеса", 39000, "en", ["младший финансовый аналитик", "руководитель финансовой аналитики"]],
    ["Международная экономика и торговля", "Школа бизнеса", 39000, "en", trade],
    ["Цифровая экономика", "Школа бизнеса", 39000, "en", ["младший аналитик данных или рынка", "руководитель аналитического направления"]],
    ["Искусственный интеллект", "Школа информационных наук", 25800, "zh", tech],
    ["Компьютерные науки и технологии", "Школа информационных наук", 25800, "zh", tech],
  ].map(([title, faculty, tuition, language, career]) => offer(blcu, "bachelor", language, 2027, title, faculty, "Срок уточни по учебному плану", annual(tuition),
    "Для иностранных абитуриентов требуется результат CSCA. Предметы и требования к языку проверь в таблице соответствующей специальности.", "Доступность стипендии и правила конкурса уточни у приёмной комиссии.",
    [blcuGuide, blcuEntry], career, { csca: [] })),
  offer(szpu, "college", null, null, "Программы профессионального образования", "School of International Exchange and Cooperation",
    "3–5 лет до выполнения требований программы", "12 000–20 000 CNY / год по общему разделу приёма", "Университет публикует требования к документам и HSK 4. Тариф, специальность и язык преподавания уточни по объявлению конкретного набора.",
    "Доступность финансирования проверяй по объявлению специальности.", ["https://english.szpu.edu.cn/Admission/Diploma_Programs.htm", "https://english.szpu.edu.cn/Admission.htm"], null),
  offer(szpu, "language", null, null, "Практический курс китайского", "School of International Exchange and Cooperation",
    "18 недель за семестр", "7 000 CNY / семестр", "Иностранное гражданство, возраст от 18 лет, среднее образование; вступительный экзамен не указан.", "Грант на этот курс в опубликованных условиях не указан.",
    ["https://english.szpu.edu.cn/Admission/Chinese_Language_Courses1/Regular_Chinese_courses_program.htm"], languageTrack),
  {
    ...offer(zjiet, "college", "both", 2025, "Профессиональные дипломные программы", "Zhejiang Institute of Economics and Trade", "3 года", "10 000–12 000 CNY / год",
      "Для китайскоязычных направлений в объявлении указан HSK 3, для англоязычных — подтверждение английского; числовой порог IELTS/TOEFL не приведён. Язык каждой специальности уточни у приёмной комиссии.",
      "Колледж и провинция Чжэцзян объявляют отдельные конкурсы стипендий для иностранных студентов.",
      [zjietBrochure, "https://english.zjiet.edu.cn/2819/list.htm"], null),
    specialties: ["Электронная торговля", "Большие данные и финансы", "Международная экономика и торговля",
      "Трансграничная электронная торговля", "Маркетинг", "Логистика", "Организация выставок", "Коммуникации и планирование",
      "Технологии автомобилей на новых источниках энергии", "Садоводство", "Управление сельскохозяйственными кооперативами"],
  },
  offer(zjiet, "language", null, 2025, "Курс китайского языка", "School of International Education",
    "Семестр или учебный год по объявлению", annual(6000), "Для начального курса не требуется знание китайского; в объявлении указан базовый английский.",
    "Условия финансирования языкового курса уточни в международном отделе.",
    [zjietBrochure, "https://english.zjiet.edu.cn/2024/0426/c2813a56997/page.htm"], languageTrack),
  ...[
    ["Клиническая медицина (MBBS)", "Медицинский факультет", "6 лет", 68000, medicine],
    ["Биомедицинская инженерия", "International School of Medicine", "4 года", 42800,
      ["младший инженер медицинского оборудования", "ведущий инженер или руководитель разработки медицинских устройств"]],
  ].map(([title, faculty, duration, tuition, career]) => ({
    ...offer(zju, "bachelor", "en", 2027, title, faculty, duration, annual(tuition),
      "IELTS Academic 6.0, каждый раздел от 5.0, или TOEFL iBT 75, каждый раздел от 15. Принимаются и другие подтверждения языка. В школе — от 70% по математике, физике, химии и биологии. CSCA на английском: математика и химия.",
      "Для этого направления есть конкурсная стипендия первокурсников. Условия и подача — в правилах набора.",
      [zjuEnglish, zjuGuide], career, { english: { ielts: 6, toefl120: 75 }, csca: ["math", "chemistry"] }),
    city: "义乌市", campus: "International School of Medicine",
  })),
  {
    ...offer(zju, "bachelor", "en", 2027, "Глобальные коммуникации и управление", "International Business School", "4 года", annual(65000),
      "IELTS 6.5, TOEFL 80 или Duolingo 120. Для CSCA требуется математика на английском.", "Вуз публикует отдельную стипендию направления.",
      [zjuEnglish, zjuGuide], ["ассистент проекта или специалист по коммуникациям", "руководитель международных проектов или коммуникаций"],
      { english: { ielts: 6.5, toefl120: 80 }, csca: ["math"] }),
    city: "海宁市", campus: "Haining International Campus",
  },
  ...[
    ["Прикладная механика", "School of Aeronautics and Astronautics", engineering, false],
    ["Проектирование летательных аппаратов", "School of Aeronautics and Astronautics", aerospace, false],
    ["Компьютерные науки и технологии", "College of Computer Science and Technology", tech, true],
    ["Программная инженерия", "College of Computer Science and Technology", tech, true],
  ].map(([title, faculty, career, english]) => offer(zju, "bachelor", "zh", 2027, title, faculty, "4 года", annual(24800),
    "HSK 5 от 180, CSCA: STEM-китайский, математика и физика." + (english ? " Неносителям английского дополнительно нужен TOEFL от 80 или IELTS от 6.5." : ""),
    "Для китайскоязычных программ возможны государственная и провинциальная стипендии. Подача на конкурс отдельная.",
    [zjuChinese, zjuGuide], career, { csca: ["chineseStem", "math", "physics"], ...(english ? { english: { ielts: 6.5, toefl120: 80 } } : {}) })),
  offer("school-wab", "school", "en", null, "Старшая школа · 9–11 классы", "Chaoyang, Пекин", "По классу поступления", "Уточни по расписанию платежей на нужный год", schoolOptions,
    "Конкретные условия финансовой поддержки уточни у школы.", [schoolBeijing, schoolRules, "https://learn.wab.edu/HSCC/home"], null),
  offer("school-isb", "school", "en", null, "Старшая школа · 9–11 классы", "Shunyi, Пекин", "По классу поступления", "Уточни по расписанию платежей на нужный год", schoolOptions,
    "Конкретные условия финансовой поддержки уточни у школы.", [schoolBeijing, schoolRules], null),
  offer("school-sas", "school", "en", 2026, "Старшая школа · 9–11 классы", "Кампусы Puxi и Pudong, Шанхай", "По классу поступления", "311 000 CNY / год за учёбу в 2026/27; взносы отдельно", schoolOptions,
    "Уточни возможные льготы у школы.", ["https://www.saschina.org/admissions/tuition-fees", "https://www.saschina.org/admissions/application-process"], null),
];

const careers = [
  [/comput|software|data science|artificial intelligence/i, tech],
  [/mechanic|aerospace|automation|materials science/i, engineering],
  [/econom|financ|account|audit/i, ["младший экономист, финансовый аналитик или ассистент аудитора", "ведущий аналитик или руководитель финансовой команды"]],
  [/management|business|trade/i, trade],
  [/design|digital media art/i, ["младший дизайнер", "ведущий дизайнер или руководитель дизайн-команды"]],
  [/journal|communication|advertis/i, ["ассистент редакции, специалист по контенту или коммуникациям", "редактор или руководитель коммуникаций"]],
  [/clinical medicine|stomatolog/i, ["стажёр или ординатор после выполнения требований к лицензии", "врач-специалист после необходимой подготовки и аттестации"]],
  [/law/i, ["ассистент юриста, сотрудник комплаенса", "специалист по правовому сопровождению; регулируемые роли зависят от местной квалификации"]],
  [/language|linguis|translation|literature/i, ["ассистент преподавателя, редактора или переводчика в зависимости от профиля", "ведущий специалист по языковым проектам или преподаватель при нужной квалификации"]],
  [/biology|chemistry|physical|ecology|environment/i, ["лаборант или младший научный сотрудник", "руководитель исследовательской группы после дальнейшей подготовки"]],
];
const xmuBachelor = "https://admissions.xmu.edu.cn/info/1061/4620.htm";
const xmuMaster = "https://admissions.xmu.edu.cn/info/1020/1787.htm";
const xmuFunding = "Конкурс на стипендии Китая, провинции Фуцзянь и Сямыньского университета проводится отдельно. Смотри сроки и условия каждого конкурса.";
const xmuScholarshipSource = "https://admissions.xmu.edu.cn/info/1043/1836.htm";

export function buildXmuOffers(catalog) {
  return catalog.flatMap(({ track, url, rows }) => {
    const [level, language] = track.split("-");
    const bachelor = level === "bachelor";
    const english = language === "en";
    return rows.map(([campus, faculty, department, code, title, years]) => {
      const guide = bachelor ? xmuBachelor : xmuMaster;
      let tuition = bachelor ? "24 000–26 000 CNY / год по категории программы" : "26 000–30 000 CNY / год по категории программы";
      if (english) tuition = bachelor ? annual(title.includes("MBBS") ? 38000 : 90000) : "39 000–45 000 CNY / год по категории программы";
      if (level === "master" && code === "045300") tuition = annual(30000);
      if (level === "master" && english && code === "135700" && campus === "Zhangzhou Campus") tuition = annual(120000);
      if (level === "master" && code === "135400" && /Film and Television/i.test(title)) tuition = "Китайско-зарубежный проект: 172 000 CNY / год; проверь, относится ли тариф к выбранной траектории";
      const rules = english ? { english: { ielts: 6, toefl120: 80 } } : {};
      if (bachelor) rules.csca = ["math"];
      const languageRequirement = english ? "Английский: IELTS Academic 6.0 или TOEFL iBT 80 по опубликованной шкале; возможны официальные исключения." :
        "Минимум HSK зависит от области. Сверь требования конкретного факультета и программы.";
      const requirements = (bachelor ? "Нужен школьный аттестат. Для бакалавриата сверяй набор предметов CSCA в правилах специальности. " :
        "Нужен диплом бакалавра или подтверждение ожидаемого выпуска. ") + languageRequirement;
      const career = careers.find(([pattern]) => pattern.test(title))?.[1] ?? null;
      const result = offer(xmu, level, language, 2027, title, faculty, years + (years === "2" || years === "3" || years === "4" ? " года" : " лет"),
        tuition, requirements, xmuFunding, [url, guide, xmuScholarshipSource], career, rules);
      return { ...result, campus, department, code, city: campus === "Zhangzhou Campus" ? "漳州市" : "厦门市" };
    });
  });
}

export function buildHitOffers({ source, rows }) {
  const subjects = {
    "chinese for stem": "chineseStem", "chinese for humanities": "chineseHumanities",
    mathematics: "math", physics: "physics", chemistry: "chemistry",
  };
  const intake = "https://studyathit.hit.edu.cn/18337/list.htm";
  return rows.map(([faculty, title, instruction, years, exam]) => {
    const english = instruction === "English";
    const csca = exam.toLowerCase().split(/[,，]/).map(subject => subjects[subject.trim()]).filter(Boolean);
    const language = english ? "IELTS 6.0, каждый раздел от 5.5, или TOEFL iBT от 80. Англоязычная группа открывается при наборе от 20 студентов." :
      "Действующий HSK 4 от 210.";
    const career = careers.find(([pattern]) => pattern.test(title))?.[1] ?? null;
    return offer(hit, "bachelor", english ? "en" : "zh", 2027, title, faculty, years + (years === 4 ? " года" : " лет"),
      annual(english ? 26000 : 20000), "Аттестат, CSCA (" + exam + "), отбор и интервью. " + language,
      "Государственная стипендия Type A или конкурс HIT International Students Scholarship с покрытием от 20% до 100% стоимости обучения.",
      [intake, source], career, { csca, ...(english ? { english: { ielts: 6, toefl120: 80 } } : {}) });
  });
}
