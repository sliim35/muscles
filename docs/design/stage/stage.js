// The stage prototype: five moments of one page, in Russian and English.
// It shows the design and its transitions. It holds no anatomy facts: the facts are marked samples,
// and the numbers of the session are samples too. The names come from the records (names.js).
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const T = {
    ru: {
      title: "Мышцы",
      skip: "К содержанию",
      brand: "Мышцы",
      navLabel: "Разделы",
      navToday: "Сегодня",
      navAtlas: "Атлас",
      navProgress: "Прогресс",
      searchLabel: "Найти мышцу",
      searchPh: "Найти мышцу из {n}",
      searchPhShort: "Найти мышцу",
      searchNone: "Ничего не нашлось. Проверьте написание или смените область.",
      "searchNone@arm": "Ничего не нашлось. Проверьте написание.",
      noShapeTag: "нет 3D-формы",
      regionLabel: "Область",
      regionAll: "Все области",
      regionHead: "Голова и шея",
      regionTrunk: "Туловище",
      regionUpper: "Верхняя конечность",
      regionLower: "Нижняя конечность",
      langLabel: "Язык",
      viewLabel: "Вид",
      viewFront: "Спереди",
      viewBack: "Сзади",
      viewLeft: "Слева",
      viewRight: "Справа",
      bright: "Ярче",
      reset: "Сбросить вид",
      viewsHint: "Тяните, чтобы вращать. Колесо или щипок — масштаб.",
      regionPin: "Левое плечо и рука",
      scopeNote:
        "Пока готовы только плечо и рука. Остальное тело добавим позже.",
      "wholeBody@arm": "Весь регион",
      "stageBody@arm":
        "Левое плечо и рука: мышцы и кости. Пока готов только этот регион. Вид: {view}.",
      "stageLit@arm": "Левое плечо и рука. Вид: {view}. Подсвечена {name}.",
      "stageAsk@arm":
        "Левое плечо и рука. Вид: {view}. Подсвечена мышца, которую нужно назвать.",
      "stageNoShape@arm":
        "Левое плечо и рука. Вид: {view}. У выбранной мышцы пока нет 3D-формы.",
      "stageNoStill@arm":
        "Левое плечо и рука. Вид: {view}. В прототипе нет снимка выбранной мышцы.",
      arriveH1a: "Сегодня",
      arriveH1b: "18 мышц",
      arriveLeadStrong: "14 на повторение и 4 новые.",
      arriveLead: "Около 20 минут. Сначала вспоминаете, потом смотрите.",
      pairRegion: "Новые из области",
      pairRegionV: "Верхняя конечность",
      pairLearned: "Выучено",
      pairLearnedV: "38 из 242",
      "pairLearnedV@arm": "12 из 42",
      start: "Начать занятие",
      openAtlas: "Открыть атлас",
      sampleNumbers: "Числа на этом экране — образец.",
      emptyH1a: "На сегодня",
      emptyH1b: "всё",
      emptyStrong: "Повторять сегодня нечего.",
      emptyLead: "Завтра вернутся 9 мышц. Новые можно посмотреть в атласе.",
      wholeBody: "Всё тело",
      otherTag: "EN",
      alsoTag: "также",
      test: "Проверить себя",
      nextMuscle: "Следующая мышца",
      prevMuscle: "Предыдущая мышца",
      fOrigin: "Начало",
      fOriginV: "Здесь будет: где мышца начинается.",
      fInsertion: "Прикрепление",
      fInsertionV: "Здесь будет: куда она прикрепляется.",
      fAction: "Функция",
      fActionV: "Здесь будет: какие движения она выполняет.",
      fNerve: "Иннервация",
      fNerveV: "Здесь будет: какой нерв к ней идёт.",
      fBlood: "Кровоснабжение",
      fBloodV: "Здесь будет: какие артерии её питают.",
      sampleFacts:
        "Образец. Факты появятся после проверки по источникам, каждый со ссылкой.",
      noShapeText:
        "У этой мышцы пока нет 3D-формы. Её учат по тексту, и она открыто стоит в списке пробелов.",
      noStillTitle: "Снимка этой мышцы нет",
      noStillText:
        "В прототипе снята только двуглавая мышца плеча. В приложении здесь сама мышца.",
      sampleCaption: "Образец набора",
      sampleType:
        "Образец набора: самые длинные названия из записей. Карточки ни на что не указывают, вопроса здесь нет.",
      progress: "Вопрос {n} из {total}",
      progressFix: "Исправление ошибок: осталось {n}",
      endSession: "Закончить",
      questionH1: "Назовите подсвеченную мышцу",
      answerLabel: "Ваш ответ",
      answerHint: "На русском, латыни или английском.",
      answerHintKeys: "Клавиши 1–4 покажут мышцу с другой стороны.",
      answerNeed: "Напишите название или нажмите «Не помню».",
      answer: "Ответить",
      dontKnow: "Не помню",
      capRight: "Правильный ответ",
      capYours: "Ваш ответ",
      capHidden: "двуглавая убрана",
      unseenFully: "с этой стороны не видна",
      unseenHardly: "с этой стороны почти не видна",
      verdictRight: "Верно.",
      verdictNearly: "Почти.",
      verdictOther: "Не то.",
      verdictUnknown: "Такого названия мы не нашли.",
      verdictSkip: "Запомним.",
      youSaid: "Вы ответили:",
      moreNearly:
        "Это часть названия. Она есть в названиях {n} мышц, поэтому нужно полное. Оно ниже.",
      moreNearlyOne: "Это часть названия. Полное название ниже.",
      moreUnknown:
        "Ответ считается неверным. Если так мышцу называют в ваших учебниках, сообщите об ошибке.",
      youNamed: "Вы назвали",
      namedNoShape: "У неё пока нет 3D-формы.",
      namedNoStill: "В прототипе нет её снимка.",
      namedElsewhere: "Эта мышца из другой области.",
      moreSeveral:
        "Так называется не одна мышца, а {n}. Какую из них вы имели в виду, мы не знаем, поэтому не показываем ни одну.",
      tellApart: "Как отличить",
      tellApartV: "Здесь будет: чем эти две мышцы отличаются. Образец.",
      next: "Дальше",
      openInAtlas: "Открыть в атласе",
      againWrong: "Спросим ещё раз в конце занятия.",
      againOnceMore: "Спросим ещё раз в конце исправлений.",
      againFixed: "Исправлено. Мышца вернётся не раньше завтра.",
      againLater:
        "На сегодня исправления закончились: их {cap} в день. Мышца вернётся не раньше завтра.",
      endOver:
        "Без исправления остались мышцы: {n}. Они вернутся не раньше завтра.",
      againNearly: "Вернётся через 2 дня.",
      againRight: "Вернётся через 3 дня.",
      endH1a: "Занятие",
      endH1b: "окончено",
      endEarlyH1b: "прервано",
      endEarlyStrong: "Отвечено {a} из {total}.",
      endEarlyText:
        "Ответы сохранены. Осталось вопросов: {r}. Продолжить можно до конца дня.",
      tallyRight: "Верно",
      tallyNearly: "Почти",
      tallyWrong: "Не то",
      tallySkip: "Не помню",
      endMissed: "Стоит повторить",
      endComing: "Ближайшие повторения",
      week: ["Завтра", "Ср", "Чт", "Пт", "Сб", "Вс", "Пн"],
      endMainMissed: "Посмотреть ошибки",
      endMainEarly: "Продолжить занятие",
      endDone: "Готово",
      sampleEnd: "Числа и мышцы на этом экране — образец.",
      aiNote: "Содержание проверил ИИ, а не врач.",
      report: "Сообщить об ошибке",
      credit:
        "Авторы модели: Z-Anatomy / BodyParts3D, CC BY-SA 4.0, с изменениями",
      stageBody: "Тело человека, мышцы. Вид: {view}.",
      stageLit: "Тело человека. Вид: {view}. Подсвечена {name}.",
      stageAsk:
        "Тело человека. Вид: {view}. Подсвечена мышца, которую нужно назвать.",
      stageCompare:
        "Две руки рядом. Вид: {view}. На первой подсвечена {name}: это правильный ответ. На второй {other}: это ваш ответ.",
      stageNoShape:
        "Тело человека. Вид: {view}. У выбранной мышцы пока нет 3D-формы.",
      stageNoStill:
        "Тело человека. Вид: {view}. В прототипе нет снимка выбранной мышцы.",
      stageSample: "Образец набора: три карточки с названием, без мышцы.",
      hiddenHere: "С этой стороны мышца не видна.",
      hardlyHere: "С этой стороны мышца почти не видна.",
      loadingTitle: "Загружаем 3D-модель",
      loadingText: "12 из 38 МБ. Пока это снимок: вопросы уже работают.",
      errorTitle: "3D-модель не загрузилась",
      errorText: "Занятие идёт по снимкам с четырёх сторон. Проверьте сеть.",
      retry: "Повторить",
    },
    en: {
      title: "Muscles",
      skip: "Skip to content",
      brand: "Muscles",
      navLabel: "Sections",
      navToday: "Today",
      navAtlas: "Atlas",
      navProgress: "Progress",
      searchLabel: "Find a muscle",
      searchPh: "Find one of {n} muscles",
      searchPhShort: "Find a muscle",
      searchNone: "Nothing found. Check the spelling or change the region.",
      "searchNone@arm": "Nothing found. Check the spelling.",
      noShapeTag: "no 3D shape",
      regionLabel: "Region",
      regionAll: "All regions",
      regionHead: "Head and neck",
      regionTrunk: "Trunk",
      regionUpper: "Upper limb",
      regionLower: "Lower limb",
      langLabel: "Language",
      viewLabel: "View",
      viewFront: "Front",
      viewBack: "Back",
      viewLeft: "Left",
      viewRight: "Right",
      bright: "Brighter",
      reset: "Reset view",
      viewsHint: "Drag to turn. Wheel or pinch to zoom.",
      regionPin: "Left shoulder and arm",
      scopeNote:
        "Only the shoulder and arm are ready so far. The rest of the body comes later.",
      "wholeBody@arm": "Whole region",
      "stageBody@arm":
        "The left shoulder and arm: muscles and bones. Only this region is ready so far. View: {view}.",
      "stageLit@arm": "The left shoulder and arm. View: {view}. Lit: {name}.",
      "stageAsk@arm":
        "The left shoulder and arm. View: {view}. The muscle to name is lit.",
      "stageNoShape@arm":
        "The left shoulder and arm. View: {view}. The chosen muscle has no 3D shape yet.",
      "stageNoStill@arm":
        "The left shoulder and arm. View: {view}. The prototype has no picture of the chosen muscle.",
      arriveH1a: "Today",
      arriveH1b: "18 muscles",
      arriveLeadStrong: "14 to review and 4 new.",
      arriveLead: "About 20 minutes. You recall first, then you look.",
      pairRegion: "New ones from",
      pairRegionV: "Upper limb",
      pairLearned: "Learned",
      pairLearnedV: "38 of 242",
      "pairLearnedV@arm": "12 of 42",
      start: "Start the session",
      openAtlas: "Open the atlas",
      sampleNumbers: "The numbers on this screen are samples.",
      emptyH1a: "Done",
      emptyH1b: "for today",
      emptyStrong: "Nothing is due today.",
      emptyLead: "9 muscles come back tomorrow. New ones are in the atlas.",
      wholeBody: "Whole body",
      otherTag: "RU",
      alsoTag: "also",
      test: "Test yourself",
      nextMuscle: "Next muscle",
      prevMuscle: "Previous muscle",
      fOrigin: "Origin",
      fOriginV: "To come: where the muscle starts.",
      fInsertion: "Insertion",
      fInsertionV: "To come: where it attaches.",
      fAction: "Action",
      fActionV: "To come: which movements it makes.",
      fNerve: "Innervation",
      fNerveV: "To come: which nerve supplies it.",
      fBlood: "Blood supply",
      fBloodV: "To come: which arteries feed it.",
      sampleFacts:
        "A sample. Facts appear after they are checked against sources, each with its link.",
      noShapeText:
        "This muscle has no 3D shape yet. You learn it from text, and it is listed openly among the gaps.",
      noStillTitle: "No picture of this muscle",
      noStillText:
        "The prototype pictures only the biceps brachii muscle. The app shows the muscle itself here.",
      sampleCaption: "Type sample",
      sampleType:
        "A type sample: the longest names in the records. The cards point at nothing, and there is no question here.",
      progress: "Question {n} of {total}",
      progressFix: "Corrections: {n} left",
      endSession: "End",
      questionH1: "Name the highlighted muscle",
      answerLabel: "Your answer",
      answerHint: "In Russian, Latin or English.",
      answerHintKeys: "Keys 1–4 show the muscle from another side.",
      answerNeed: "Write a name, or press “I don't remember”.",
      answer: "Answer",
      dontKnow: "I don't remember",
      capRight: "Correct answer",
      capYours: "Your answer",
      capHidden: "biceps removed",
      unseenFully: "cannot be seen from this side",
      unseenHardly: "can hardly be seen from this side",
      verdictRight: "Correct.",
      verdictNearly: "Nearly.",
      verdictOther: "Not this one.",
      verdictUnknown: "We could not find this name.",
      verdictSkip: "Let's learn it.",
      youSaid: "You answered:",
      moreNearly:
        "This is part of the name. It is in the names of {n} muscles, so the full name is needed. It is below.",
      moreNearlyOne: "This is part of the name. The full name is below.",
      moreUnknown:
        "The answer counts as wrong. If your textbooks call the muscle this, report an error.",
      youNamed: "You named",
      namedNoShape: "It has no 3D shape yet.",
      namedNoStill: "The prototype has no picture of it.",
      namedElsewhere: "This muscle belongs to another region.",
      moreSeveral:
        "{n} muscles have this name. We cannot tell which one you meant, so we show none of them.",
      tellApart: "How to tell them apart",
      tellApartV: "To come: how these two muscles differ. A sample.",
      next: "Next",
      openInAtlas: "Open in the atlas",
      againWrong: "We will ask again at the end of the session.",
      againOnceMore: "We will ask once more at the end of the corrections.",
      againFixed: "Corrected. It comes back tomorrow at the earliest.",
      againLater:
        "Today's corrections are used up: there are {cap} a day. It comes back tomorrow at the earliest.",
      endOver:
        "Muscles left without a correction: {n}. They come back tomorrow at the earliest.",
      againNearly: "It comes back in 2 days.",
      againRight: "It comes back in 3 days.",
      endH1a: "Session",
      endH1b: "complete",
      endEarlyH1b: "paused",
      endEarlyStrong: "{a} of {total} answered.",
      endEarlyText:
        "Your answers are saved. Questions left: {r}. You can go on until the end of the day.",
      tallyRight: "Correct",
      tallyNearly: "Nearly",
      tallyWrong: "Wrong",
      tallySkip: "Skipped",
      endMissed: "Worth another look",
      endComing: "Coming reviews",
      week: ["Tomorrow", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"],
      endMainMissed: "Look at the misses",
      endMainEarly: "Go on with the session",
      endDone: "Done",
      sampleEnd: "The numbers and muscles on this screen are samples.",
      aiNote: "Checked by AI, not by a medical professional.",
      report: "Report an error",
      credit: "Credits: Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed",
      stageBody: "A human body, muscles. View: {view}.",
      stageLit: "A human body. View: {view}. Lit: {name}.",
      stageAsk: "A human body. View: {view}. The muscle to name is lit.",
      stageCompare:
        "Two arms side by side. View: {view}. On the first, {name} is lit: the correct answer. On the second, {other}: your answer.",
      stageNoShape:
        "A human body. View: {view}. The chosen muscle has no 3D shape yet.",
      stageNoStill:
        "A human body. View: {view}. The prototype has no picture of the chosen muscle.",
      stageSample: "A type sample: three cards with a name, and no muscle.",
      hiddenHere: "The muscle cannot be seen from this side.",
      hardlyHere: "The muscle can hardly be seen from this side.",
      loadingTitle: "Loading the 3D model",
      loadingText:
        "12 of 38 MB. This is a still for now: questions already work.",
      errorTitle: "The 3D model did not load",
      errorText:
        "The session runs on stills from four sides. Check the network.",
      retry: "Try again",
    },
  };

  // ---------- the muscles: names from the records, pictures of one ----------

  const NAMES = window.STAGE_NAMES;
  const BY = new Map(NAMES.map((m) => [m.id, m]));
  // The prototype has stills of one muscle, and of one more beside it for the comparison.
  const ASKED = "ta2-2464";
  const MIXUP = "ta2-2469";
  const TOTAL = 18; // questions in the sample session
  const CAP = 12; // correction attempts a day (docs/specs/11-review-schedule.md)
  // The sample numbers of the screen after a session. Every screen that shows them says "sample".
  const END = {
    tally: { right: 13, nearly: 2, wrong: 2, skip: 1 },
    missed: ["ta2-2464", "ta2-2469", "ta2-2468"],
    week: [9, 14, 6, 11, 4, 8, 12],
  };
  const FIXES = END.missed.length; // the misses of the sample session, asked again at its end

  // "m." keeps to the word after it: a space that does not break
  const shortLatin = (latin) =>
    latin
      .replace(/^Musculus /, "m.\u00a0")
      .replace(/^Musculi /, "mm.\u00a0")
      .replace(/^M\. /, "m.\u00a0");
  const group = (region) =>
    region === "upper-limb"
      ? "upper"
      : region === "lower-limb"
        ? "lower"
        : /^(back|thorax|abdominal-wall|pelvic-floor-perineum)$/.test(region)
          ? "trunk"
          : "head";

  // The pictures, and where things are in them: written by make-images.mjs from the render data.
  const P = window.STAGE_PICTURES;
  const VIEW_KEYS = ["front", "left", "back", "right"]; // the order of a turn
  const VIEW_NUMBER = ["front", "back", "left", "right"]; // keys 1 to 4
  const MOMENTS = ["arrive", "explore", "question", "feedback", "end"];
  const RESULTS = ["right", "nearly", "other", "unknown", "skip"];

  // The framing of the model, as docs/DESIGN.md gives it. All shares are of the stage height.
  const MUSCLE = 0.44; // the longer side of a chosen muscle
  const REST = 0.82; // the longer side of a region or the body at rest
  // under 960 px the stage is a band above the text, and the shares are of the band
  const NARROW_MUSCLE = 0.5;
  const NARROW_REST = 0.9;
  const NARROW_TWO = 0.27;
  const GAP = 12; // a card keeps this far from the text column, the controls and the window edge
  const LINE = 40; // the shortest line between a dot and its card
  const HEAD = 78;
  const FRAME = 0.9923; // height of the camera frame as a share of the free height (stage.css --hf)
  const desktop = matchMedia("(min-width: 960px)");

  const params = new URLSearchParams(location.search);
  const scope0 = params.get("scope") === "arm" ? "arm" : "body";
  const inScope = (id, scope) =>
    BY.has(id) && (scope === "body" || BY.get(id).region === "upper-limb");
  const whole = (value, least, most, otherwise) => {
    const n = Number(value);
    return value !== null && Number.isInteger(n) && n >= least && n <= most
      ? n
      : otherwise;
  };
  // The muscles that the answer named: one, or several that share the name. Without the parameter
  // it is the pictured sample. An ID that the records do not have is never replaced by another
  // muscle: the answer then counts as a name that was not found.
  const named0 = params.has("named")
    ? params.get("named").split(",").filter(Boolean)
    : [MIXUP];
  const namedKnown = named0.length > 0 && named0.every((id) => BY.has(id));
  const result0 = RESULTS.includes(params.get("result"))
    ? params.get("result")
    : "other";
  const S = {
    m: MOMENTS.includes(params.get("m")) ? params.get("m") : "arrive",
    lang: params.get("lang") === "en" ? "en" : "ru",
    state: params.get("state") || "",
    id: inScope(params.get("id"), scope0) ? params.get("id") : ASKED,
    view: VIEW_KEYS.includes(params.get("view")) ? params.get("view") : "front",
    scope: scope0,
    result: result0 === "other" && !namedKnown ? "unknown" : result0,
    named: namedKnown ? named0 : [MIXUP],
    said: params.get("said") || "",
    need: false, // the empty answer line asks for a name
    n: Math.min(TOTAL, Math.max(1, Number(params.get("n")) || 7)),
    // the corrections after the last question: how many misses are left, and how many of the
    // day's attempts are used
    fix: whole(params.get("fix"), 0, FIXES, 0),
    tries: whole(params.get("tries"), 0, CAP, 0),
    end: params.get("end") === "early" ? "early" : "done",
    answered: whole(params.get("answered"), 0, TOTAL - 1, 6), // when a session was left
    over: whole(params.get("over"), 0, FIXES, 0), // misses that got no correction today
    bright: params.has("bright"),
  };
  // the older address of the "no 3D shape" state: a muscle that the model really lacks
  if (S.state === "noshape") {
    S.state = "";
    S.m = "explore";
    S.id = "ta2-2475";
  }

  const t = (k) => T[S.lang][`${k}@${S.scope}`] ?? T[S.lang][k] ?? k;
  const fill = (text, values) =>
    text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
  const other = () => (S.lang === "ru" ? "en" : "ru");
  const list = () =>
    S.scope === "arm" ? NAMES.filter((m) => m.region === "upper-limb") : NAMES;
  /** "still": the prototype has pictures; "none": the model has no shape; "nostill": no picture here. */
  const shapeOf = (id) =>
    id === ASKED ? "still" : BY.get(id).shape === false ? "none" : "nostill";
  /** The one muscle that the answer named, or nothing when the name fits several. */
  const one = () => (S.named.length === 1 ? S.named[0] : null);
  const comparing = () =>
    S.m === "feedback" && S.result === "other" && one() === MIXUP;
  const fixing = () => S.fix > 0 && (S.m === "question" || S.m === "feedback");
  /** Where the camera is: on the whole subject, on one muscle, or on two limbs. */
  const camera = () =>
    comparing()
      ? "two"
      : S.m === "question" ||
          S.m === "feedback" ||
          (S.m === "explore" &&
            S.state !== "sample" &&
            shapeOf(S.id) === "still")
        ? "muscle"
        : "rest";

  // ---------- a sample of the answer check ----------
  // The real checker is src/lib/answers. This one knows the names in the records and no typos, so
  // that every kind of feedback can be reached by typing.

  const GENERIC = new Set(
    "musculus musculi m mm muscle muscles мышца мышцы".split(" "),
  );
  const wordsOf = (text) =>
    text
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/[^\p{L}\p{N}-]+/gu, " ")
      .trim()
      .split(" ")
      .filter((w) => w && !GENERIC.has(w));
  const FORMS = NAMES.map((m) => ({
    id: m.id,
    forms: [m.ru, m.la, m.en, ...(m.also ?? [])].map(wordsOf),
  }));

  function judge(raw) {
    const typed = wordsOf(raw);
    const key = typed.join(" ");
    const exact = FORMS.filter((m) => m.forms.some((f) => f.join(" ") === key));
    if (exact.some((m) => m.id === ASKED)) return { result: "right" };
    // a name that several muscles share names all of them: none is picked
    if (exact.length) return { result: "other", named: exact.map((m) => m.id) };
    // a part of the asked name: two words or more, or one word of four letters or more
    const partOf = (m) =>
      m.forms.some((f) => typed.every((w) => f.includes(w)));
    const asked = FORMS.find((m) => m.id === ASKED);
    if (
      typed.length &&
      (typed.length > 1 || [...typed[0]].length >= 4) &&
      partOf(asked)
    ) {
      const fits = FORMS.filter(partOf).length;
      if (fits <= 4) return { result: "nearly", fits };
    }
    return { result: "unknown" };
  }

  /** The words that the muscles of a shared name have in common, in the page language if any. */
  function sharedName(ids) {
    const sets = ids.map((id) =>
      FORMS.find((m) => m.id === id).forms.map((f) => f.join(" ")),
    );
    const all = sets[0].filter((f) => sets.every((set) => set.includes(f)));
    const cyrillic = (f) => /[а-я]/.test(f);
    return all.find((f) => cyrillic(f) === (S.lang === "ru")) ?? all[0] ?? "";
  }

  // ---------- text ----------

  /** A title never breaks a word: its size follows its longest word, down to what the column holds. */
  function fit(h1) {
    h1.style.fontSize = "";
    if (!h1.clientWidth) return;
    const style = getComputedStyle(h1);
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${style.font};letter-spacing:${style.letterSpacing}`;
    document.body.append(probe);
    let widest = 0;
    for (const word of h1.textContent.split(/\s+|(?<=-)/)) {
      probe.textContent = word;
      widest = Math.max(widest, probe.getBoundingClientRect().width);
    }
    probe.remove();
    const room = h1.clientWidth * 0.98;
    if (widest > room)
      h1.style.fontSize = `${Math.floor(((Number.parseFloat(style.fontSize) * room) / widest) * 10) / 10}px`;
  }

  function text() {
    root.lang = S.lang;
    document.title = t("title");
    for (const el of $$("[data-t]")) el.textContent = t(el.dataset.t);
    for (const el of $$("[data-t-aria]"))
      el.setAttribute("aria-label", t(el.dataset.tAria));
    // With several regions the field also holds the region select, so under 1440 px its
    // placeholder is the short one.
    const several = S.scope === "body";
    $("#region-box").hidden = !several;
    const narrow = several && matchMedia("(max-width: 1439.98px)").matches;
    $("#q").placeholder = narrow
      ? t("searchPhShort")
      : fill(t("searchPh"), { n: list().length });
    for (const b of $$(".lang button"))
      b.setAttribute("aria-pressed", String(b.dataset.lang === S.lang));

    const who = {
      asked: BY.get(ASKED),
      named: BY.get(one()), // nothing when the name fits several muscles
      shown: BY.get(S.id),
    };
    for (const el of $$("[data-name]")) {
      const [id, kind] = el.dataset.name.split(".");
      const n = who[id];
      el.textContent = !n
        ? ""
        : kind === "la"
          ? n.la
          : kind === "short"
            ? shortLatin(n.la)
            : kind === "page"
              ? n[S.lang]
              : n[other()];
      if (kind === "other") el.lang = other();
      if (kind === "page" && el.classList.contains("name")) {
        const len = el.textContent.length;
        el.dataset.len = len > 36 ? "l" : len > 24 ? "m" : "s";
      }
    }
    // the older Latin form that Russian courses print, when it differs by more than "M."
    const also = who.shown.also ?? [];
    $("#name-also").hidden = !also.length;
    $("#also").textContent = also.join("; ");

    // the atlas: a question exists only for the muscle that has pictures
    const shape = shapeOf(S.id);
    const canTest = shape === "still";
    $("#test").hidden = !canTest;
    $("#step-next").classList.toggle("btn-solid", !canTest);
    $("#step-next").classList.toggle("btn-line", canTest);

    // the place in the session
    const label = fixing()
      ? fill(t("progressFix"), { n: S.fix })
      : fill(t("progress"), { n: S.n, total: TOTAL });
    for (const el of $$("[data-progress]")) {
      el.setAttribute("aria-label", label);
      $("[data-progress-text]", el).textContent = label;
      $(".oi i:nth-child(2)", el).style.setProperty(
        "--p",
        fixing() ? (FIXES - S.fix + 1) / (FIXES + 1) : S.n / TOTAL,
      );
    }
    $("#answer-need").textContent = S.need ? t("answerNeed") : "";

    // the verdict
    const word = `verdict${S.result[0].toUpperCase()}${S.result.slice(1)}`;
    $("#verdict-word").textContent = t(word);
    const said =
      S.said ||
      {
        nearly: S.lang === "ru" ? "двуглавая" : "biceps",
        other: who.named
          ? who.named[S.lang].toLowerCase()
          : sharedName(S.named),
        unknown: S.lang === "ru" ? "бицепс" : "the big arm muscle",
      }[S.result] ||
      "";
    $("#said").textContent = said;
    // the answer is quoted where the screen shows nothing else of it: for one other muscle the
    // row "You named" already says what was understood
    const shared = S.result === "other" && !who.named;
    $("#verdict-said").hidden =
      !said || !(["nearly", "unknown"].includes(S.result) || shared);
    let more = "";
    if (shared) more = fill(t("moreSeveral"), { n: S.named.length });
    if (S.result === "nearly") {
      const fits = judge(said).fits ?? 2;
      more = fits > 1 ? fill(t("moreNearly"), { n: fits }) : t("moreNearlyOne");
    }
    if (S.result === "unknown") more = t("moreUnknown");
    $("#verdict-more").textContent = more;
    $("#verdict-more").hidden = !more;
    const single = one();
    $("#mix-note").textContent = !single
      ? ""
      : !inScope(single, S.scope)
        ? t("namedElsewhere")
        : shapeOf(single) === "none"
          ? t("namedNoShape")
          : single !== MIXUP
            ? t("namedNoStill")
            : "";
    // When the muscle returns. "We will ask again" is said only when that is true.
    const good = S.result === "right" || S.result === "nearly";
    // The misses are asked in the order they were made, and a missed correction goes to the back:
    // this muscle gets its turn only if the attempts reach past the ones waiting before it.
    const ahead = fixing() ? S.fix : FIXES - 1;
    const room = S.tries + ahead < CAP;
    $("#again").textContent = fill(
      t(
        good
          ? fixing()
            ? "againFixed"
            : S.result === "right"
              ? "againRight"
              : "againNearly"
          : !room
            ? "againLater"
            : fixing()
              ? "againOnceMore"
              : "againWrong",
      ),
      { cap: CAP },
    );

    // the end of the session
    const early = S.end === "early";
    const answered = early ? S.answered : TOTAL;
    const wrong = early ? (answered > 0 ? 1 : 0) : END.tally.wrong;
    const nearly = early ? (answered > 2 ? 1 : 0) : END.tally.nearly;
    const skip = early ? 0 : END.tally.skip;
    const tally = {
      right: answered - wrong - nearly - skip,
      nearly,
      wrong,
      skip,
    };
    const missed = early ? (wrong ? [ASKED] : []) : END.missed;
    $("#end-h1a").textContent = t("endH1a");
    $("#end-h1b").textContent = t(early ? "endEarlyH1b" : "endH1b");
    $("#end-lead").hidden = !early;
    $("#end-strong").textContent = fill(t("endEarlyStrong"), {
      a: answered,
      total: TOTAL,
    });
    $("#end-text").textContent = fill(t("endEarlyText"), {
      r: TOTAL - answered,
    });
    for (const el of $$("[data-tally]"))
      el.textContent = tally[el.dataset.tally];
    const ul = $("#missed");
    ul.textContent = "";
    for (const id of missed.filter((x) => inScope(x, S.scope))) {
      const m = BY.get(id);
      const a = document.createElement("a");
      a.href = `?m=explore&id=${id}`;
      a.dataset.pick = id;
      const name = document.createElement("span");
      name.textContent = m[S.lang];
      const latin = document.createElement("em");
      latin.className = "latin";
      latin.lang = "la";
      latin.textContent = shortLatin(m.la);
      a.append(name, latin);
      const li = document.createElement("li");
      li.append(a);
      ul.append(li);
    }
    ul.parentElement.hidden = !ul.children.length;
    const week = $("#week");
    week.textContent = "";
    t("week").forEach((day, i) => {
      const div = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = day;
      const dd = document.createElement("dd");
      dd.textContent = END.week[i];
      div.append(dt, dd);
      week.append(div);
    });
    const over = !early && S.over > 0;
    $("#end-over").hidden = !over;
    $("#end-over").textContent = over ? fill(t("endOver"), { n: S.over }) : "";
    $("#end-main-text").textContent = early
      ? t("endMainEarly")
      : ul.children.length
        ? t("endMainMissed")
        : t("openAtlas");

    stage();
    for (const h1 of $$("h1.name")) fit(h1);
  }

  function stage() {
    const view = t(
      `view${S.view[0].toUpperCase()}${S.view.slice(1)}`,
    ).toLowerCase();
    const cam = camera();
    const shape = shapeOf(S.id);
    let label = t("stageBody");
    if (S.state === "sample") label = t("stageSample");
    else if (cam === "two") label = t("stageCompare");
    else if (S.m === "question") label = t("stageAsk");
    else if (cam === "muscle") label = t("stageLit");
    else if (S.m === "explore")
      label = t(shape === "none" ? "stageNoShape" : "stageNoStill");

    const v = P[S.scope].views[S.view];
    const two = P.limbs[S.view];
    const note = $("#stage-note");
    note.textContent = "";
    $("#views-note").textContent = "";
    root.removeAttribute("data-unseen");
    for (const side of ["right", "named"]) {
      const how = cam === "two" ? two[side].hidden : "";
      const el = $(`#unseen-${side}`);
      el.hidden = !how;
      el.textContent = how
        ? t(how === "fully" ? "unseenFully" : "unseenHardly")
        : "";
      if (how) root.setAttribute(`data-unseen-${side}`, how);
      else root.removeAttribute(`data-unseen-${side}`);
    }
    // Whether the muscle can be seen from this side, and whether the model has arrived, are two
    // things: each has its own message. What is on the screen decides the first; it is said
    // beside the view controls, which are the way out.
    if (cam === "muscle" && v.hidden) {
      root.setAttribute("data-unseen", v.hidden);
      const words = t(v.hidden === "fully" ? "hiddenHere" : "hardlyHere");
      $("#views-note").textContent = words;
      label += ` ${words}`;
    }
    if (S.state === "loading" || S.state === "error") {
      const bar =
        S.state === "loading"
          ? '<span class="oi oi-progress"><i></i><i style="--p:0.32"></i><i></i></span>'
          : "";
      note.innerHTML = `${bar}<b></b><span></span>`;
      note.children[bar ? 1 : 0].textContent = t(`${S.state}Title`);
      note.lastElementChild.textContent = t(`${S.state}Text`);
      if (S.state === "error") {
        const again = document.createElement("button");
        again.type = "button";
        again.className = "btn btn-line";
        again.textContent = t("retry");
        again.addEventListener("click", () => set({ state: "" }));
        note.append(document.createElement("br"), again);
      }
    } else if (
      S.m === "explore" &&
      S.state !== "sample" &&
      shape === "nostill"
    ) {
      note.innerHTML = "<b></b><span></span>";
      note.firstElementChild.textContent = t("noStillTitle");
      note.lastElementChild.textContent = t("noStillText");
    }
    $("#picture").setAttribute(
      "aria-label",
      fill(label, {
        view,
        name: BY.get(ASKED)[S.lang].toLowerCase(),
        other: one() ? BY.get(one())[S.lang].toLowerCase() : "",
      }),
    );
  }

  // ---------- the picture and the camera ----------

  function place(img, pic) {
    img.hidden = !pic;
    if (!pic) return;
    if (img.getAttribute("src") !== pic.src) img.src = pic.src;
    const pc = pic.box.map((n) => `${n * 100}%`);
    Object.assign(img.style, {
      left: pc[0],
      top: pc[1],
      width: pc[2],
      height: pc[3],
    });
  }

  /** The part of the stage that is free of text and controls, where the model stands. */
  function freeArea(width) {
    const pad = Math.min(112, Math.max(20, 0.053 * width));
    const padRight = Math.min(56, Math.max(20, 0.028 * width));
    const left = pad + Math.min(0.4 * width, 620);
    const right = Math.max(left + 240, width - padRight - 190 - 20);
    return { left, right };
  }

  function picture() {
    const scope = P[S.scope];
    const v = scope.views[S.view];
    const two = P.limbs[S.view];
    place($(".pic-rest"), v.rest);
    place($(".pic-lit"), v.lit);
    place($(".pic-detail"), v.detail);
    place($(".pic-refl"), S.view === "front" ? scope.reflection : null);
    place($(".pic-limb"), two.right);
    place($(".pic-other"), two.named);

    const vars = {
      "--mx": v.mid[0],
      "--my": v.mid[1],
      "--pinx": v.pin[0],
      "--piny": v.pin[1],
      "--rpx": two.right.pin[0],
      "--rpy": two.right.pin[1],
      "--npx": two.named.pin[0],
      "--npy": two.named.pin[1],
      // a comparison is framed on the asked muscle as its own limb shows it, for both limbs
      "--lx": two.right.mid[0],
      "--ly": two.right.mid[1],
      "--floor": P.frame.floor,
    };
    const stage = $("#stage");
    const placed = ["--fl", "--fr", "--bx", "--zx", "--ax", "--b2x"];
    if (desktop.matches) {
      const W = innerWidth;
      const H = innerHeight;
      const hf = (H - HEAD) * FRAME;
      const wf = (hf * 2) / 3;
      const { left, right } = freeArea(W);
      const free = right - left;
      // The whole muscle is measured in the view that shows most of it, so that the scale is the
      // same from every side, as it is for a camera that fits the muscle itself.
      const sizes = Object.values(scope.views).map((x) => x.size);
      const longer = Math.max(
        ...sizes.map((s) => Math.max(s[0] * wf, s[1] * hf)),
      );
      const wider = Math.max(...sizes.map((s) => s[0] * wf));
      const zoom = Math.min((MUSCLE * H) / longer, (0.5 * free) / wider);
      // at rest: the region or the body, by its own outline in this view
      const [l, top, w, h] = v.extent;
      const rest = Math.min(
        (REST * H) / Math.max(h * hf, w * wf),
        (0.85 * free) / (w * wf),
      );
      // two limbs side by side: smaller, and smaller again where the free area is narrow
      const share = W < 1280 ? 0.2 : W / H < 1.5 ? 0.22 : 0.27;
      const limbs = Object.values(P.limbs).map((x) => x.right.size);
      const limb = Math.max(
        ...limbs.map((s) => Math.max(s[0] * wf, s[1] * hf)),
      );
      Object.assign(vars, {
        "--zoom": zoom,
        "--zoom-two": (share * H) / limb,
        "--rest-x": l + w / 2,
        "--rest-y": top + h / 2,
        "--rest-s": rest,
        "--rest-at": 0.5,
      });
      const mid = (left + right) / 2;
      const px = {
        "--fl": left,
        "--fr": right,
        "--bx": mid,
        "--zx": mid,
        "--ax": left + free * 0.37,
        "--b2x": left + free * 0.85,
      };
      for (const k of placed)
        stage.style.setProperty(k, `${Math.round(px[k] * 10) / 10}px`);
    } else {
      // Under 960 px (a desktop zoomed to 200%): the stage is a band on top, laid out by stage.css.
      for (const k of placed) stage.style.removeProperty(k);
      // The longer side of the muscle, in the view that shows most of it, is half of the band; in
      // a comparison 27% of it. The frame is 2:3, so a width counts two thirds.
      const longest = (views) =>
        Math.max(
          ...Object.values(views).map((x) =>
            Math.max(x.size[1], (x.size[0] * 2) / 3),
          ),
        );
      vars["--zoom"] = NARROW_MUSCLE / (FRAME * longest(scope.views));
      vars["--zoom-two"] =
        NARROW_TWO /
        (FRAME *
          longest(
            Object.fromEntries(
              Object.entries(P.limbs).map(([k, x]) => [k, x.right]),
            ),
          ));
      if (v.region) {
        const [l, top, w, h] = v.region;
        Object.assign(vars, {
          "--rest-x": l + w / 2,
          "--rest-y": top + h / 2,
          "--rest-s": NARROW_REST / (FRAME * h),
          "--rest-at": 0.5,
        });
      } else {
        Object.assign(vars, {
          "--rest-x": 0.5,
          "--rest-y": P.frame.floor,
          "--rest-s": 1,
          "--rest-at": 0.94,
        });
      }
    }
    for (const [k, n] of Object.entries(vars))
      root.style.setProperty(k, String(Math.round(n * 1e4) / 1e4));

    for (const r of $$(".views-set input")) r.checked = r.value === S.view;
  }

  /**
   * The name card never lies over the view controls or the text. If it has no room on the right of
   * its dot it goes to the left, and if its row would run into the view controls it rides higher.
   */
  function settle() {
    const pin = $("#pin-explore");
    const card = $(".pin-label", pin);
    const put = (side, lift = 0, shift = 0, up = LINE) => {
      pin.dataset.side = side;
      card.style.setProperty("--lift", `${Math.round(lift)}px`);
      card.style.setProperty("--shift", `${Math.round(shift)}px`);
      pin.style.setProperty("--up", `${Math.round(up)}px`);
    };
    put("right");
    root.toggleAttribute(
      "data-scrolls",
      document.documentElement.scrollHeight > innerHeight + 1,
    );
    if (!desktop.matches || root.dataset.pin !== "card") return;
    const keep = $("#views").getBoundingClientRect();
    const column = $(".column").getBoundingClientRect().right;
    const dot = $(".pin-dot", pin).getBoundingClientRect();
    const x = dot.left + dot.width / 2;
    const y = dot.top + dot.height / 2;
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    const over = (c) =>
      c.right > keep.left - GAP &&
      c.left < keep.right + GAP &&
      c.bottom > keep.top - GAP;
    // 1. on the right of the dot, riding higher on its line if the view controls are in the way
    let c = card.getBoundingClientRect();
    if (c.right <= innerWidth - GAP) {
      if (!over(c)) return;
      const lift = keep.top - GAP - c.bottom;
      if (-lift <= h / 2 - 12) return put("right", lift);
    }
    // 2. on the left of the dot, if the text column leaves room
    put("left");
    c = card.getBoundingClientRect();
    if (c.left >= column + GAP && !over(c)) return;
    // 3. above the dot, as high as the view controls ask, and kept inside the free area
    const left = Math.min(
      Math.max(x - w / 2, column + GAP),
      innerWidth - GAP - w,
    );
    const across = left + w > keep.left - GAP && left < keep.right + GAP;
    const up = across ? Math.max(LINE, y - 5.5 - (keep.top - GAP)) : LINE;
    put("up", 0, left - (x - w / 2), up);
  }

  /**
   * The two cards of a comparison never touch, and the first keeps clear of the text column: it
   * has 24 px from the column where the stage has the room, and never less than 12 px.
   */
  function apart() {
    const caps = [$(".pin-right .pin-cap"), $(".pin-yours .pin-cap")];
    for (const c of caps) c.style.setProperty("--shift", "0px");
    if (!desktop.matches || root.dataset.pin !== "two") return;
    const [a, b] = caps.map((c) => c.getBoundingClientRect());
    const column = $(".column").getBoundingClientRect().right;
    const roomRight = Math.max(0, innerWidth - GAP - b.right);
    // the first card steps away from the column, the second gives way to the right, and what is
    // still missing the first card takes back
    let first = Math.max(0, column + 24 - a.left);
    const second = Math.min(
      Math.max(0, a.right + first + GAP - b.left),
      roomRight,
    );
    const missing = Math.max(0, a.right + first + GAP - (b.left + second));
    first = Math.max(column + GAP - a.left, first - missing);
    caps[0].style.setProperty("--shift", `${Math.round(first)}px`);
    caps[1].style.setProperty("--shift", `${Math.round(second)}px`);
  }

  function paint() {
    const cam = camera();
    const shape = shapeOf(S.id);
    const v = P[S.scope].views[S.view];
    root.dataset.m = S.m;
    root.dataset.view = S.view;
    root.dataset.scope = S.scope;
    root.dataset.result = S.result;
    root.dataset.cam = cam;
    root.dataset.end = S.end;
    root.dataset.shape = S.m === "explore" ? shape : "";
    if (comparing()) root.dataset.compare = "1";
    else delete root.dataset.compare;
    // what the answer named: one muscle, or a name that several share
    root.dataset.named =
      S.result !== "other" ? "" : S.named.length > 1 ? "several" : "one";
    root.dataset.phase = fixing() ? "fix" : "";
    if (S.state) root.dataset.state = S.state;
    else delete root.dataset.state;
    if (S.bright) root.dataset.bright = "1";
    else delete root.dataset.bright;
    // which pin is shown. A muscle that cannot be seen from this side gets none.
    root.dataset.pin =
      cam === "two"
        ? "two"
        : cam === "muscle"
          ? v.hidden === "fully"
            ? ""
            : S.m === "question"
              ? "ask"
              : "card"
          : S.scope === "arm" && S.m === "arrive" && !S.state
            ? "region"
            : "";
    $("#bright").setAttribute("aria-pressed", String(S.bright));
    for (const a of $$(".nav a")) {
      const on =
        (a.dataset.nav === "today" && S.m !== "explore") ||
        (a.dataset.nav === "atlas" && S.m === "explore");
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    picture();
    text();
    settle();
    apart();

    const q = new URLSearchParams();
    if (S.m !== "arrive") q.set("m", S.m);
    if (S.lang !== "ru") q.set("lang", S.lang);
    if (S.state) q.set("state", S.state);
    if (S.m === "explore" && S.id !== ASKED) q.set("id", S.id);
    if (S.view !== "front") q.set("view", S.view);
    if (S.scope !== "body") q.set("scope", S.scope);
    if (S.m === "feedback") {
      if (S.result !== "other") q.set("result", S.result);
      else if (S.named.join() !== MIXUP) q.set("named", S.named.join());
      if (S.said) q.set("said", S.said);
    }
    if (S.m === "question" || S.m === "feedback") {
      if (S.n !== 7) q.set("n", S.n);
      if (S.fix) q.set("fix", S.fix);
      if (S.tries) q.set("tries", S.tries);
    }
    if (S.m === "end" && S.end === "early") {
      q.set("end", "early");
      if (S.answered !== 6) q.set("answered", S.answered);
    }
    if (S.m === "end" && S.end === "done" && S.over) q.set("over", S.over);
    if (S.bright) q.set("bright", "1");
    const s = q.toString();
    history.replaceState(null, "", s ? `?${s}` : location.pathname);
  }

  function set(change, focus) {
    Object.assign(S, change);
    paint();
    if (!focus) return;
    const target =
      S.m === "question" ? $("#answer") : $(`[data-panel="${S.m}"] h1`);
    target?.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }

  function go(m) {
    const change = {
      m,
      state: S.state === "empty" || m !== S.m ? "" : S.state,
    };
    change.need = false;
    if (m === "question") {
      $("#answer").value = "";
      change.said = "";
      // Started from Today, the sample session is at its last two questions, so that two answers
      // lead to its corrections. "Test yourself" in the Atlas asks one question outside them.
      if (S.m === "arrive") Object.assign(change, { n: TOTAL - 1, tries: 0 });
      if (S.m === "arrive" || S.m === "explore") change.fix = 0;
    }
    // the atlas opens on the muscle that was asked, and "Test yourself" asks about it
    if (m === "explore" && S.m !== "explore") change.id = ASKED;
    if (m === "arrive") change.view = "front";
    set(change, true);
  }

  function answer(raw) {
    const typed = raw.trim();
    if (!wordsOf(typed).length) {
      // an empty line is not an answer: "I don't remember" has its own button
      set({ need: true });
      return $("#answer").focus();
    }
    const found = judge(typed);
    set(
      {
        m: "feedback",
        result: found.result,
        named: found.named ?? [MIXUP],
        said: typed,
        need: false,
      },
      true,
    );
  }

  /** The next question of the session, or the next correction. */
  function ask(change) {
    $("#answer").value = "";
    set({ m: "question", state: "", said: "", need: false, ...change }, true);
  }

  /** After a graded answer: the next question, then the corrections, then the end. */
  function onward() {
    if (S.fix > 0) {
      // a right or nearly right correction takes the muscle off the list, a miss puts it at the back
      const good = S.result === "right" || S.result === "nearly";
      const left = S.fix - (good ? 1 : 0);
      const tries = S.tries + 1;
      if (left > 0 && tries < CAP) return ask({ fix: left, tries });
      return finish(left, tries);
    }
    if (S.n < TOTAL) return ask({ n: S.n + 1 });
    // the last question is answered: today's misses come again while the day has attempts left
    if (S.tries < CAP) return ask({ fix: FIXES });
    finish(FIXES, S.tries);
  }

  function finish(over, tries) {
    set({ m: "end", end: "done", over, tries, fix: 0, view: "front" }, true);
  }

  /** "End": what is graded counts, and the session can go on with the next unanswered question. */
  function leave() {
    const graded = S.m === "feedback";
    if (S.fix > 0) {
      const good = graded && (S.result === "right" || S.result === "nearly");
      return finish(S.fix - (good ? 1 : 0), S.tries + (graded ? 1 : 0));
    }
    const answered = graded ? S.n : S.n - 1;
    // after the last question nothing is left to go on with: the corrections, or the end
    if (answered >= TOTAL) return onward();
    set({ m: "end", end: "early", answered, view: "front" }, true);
  }

  function step(d) {
    const all = list();
    const at = all.findIndex((m) => m.id === S.id);
    // a type sample stays one, so that every name of the records can be walked through it
    const state = S.state === "sample" ? "sample" : "";
    set({ id: all[(at + d + all.length) % all.length].id, state }, true);
  }

  // ---------- events ----------

  document.addEventListener("click", (e) => {
    if (e.target.closest(".skip")) {
      // the first stop of the keyboard: straight to the content
      e.preventDefault();
      return $("#main").focus();
    }
    const pickEl = e.target.closest("[data-pick]");
    if (pickEl) {
      e.preventDefault();
      return set({ m: "explore", id: pickEl.dataset.pick, state: "" }, true);
    }
    const goEl = e.target.closest("[data-go]");
    if (goEl) {
      e.preventDefault();
      return go(goEl.dataset.go);
    }
    const langEl = e.target.closest("[data-lang]");
    if (langEl) return set({ lang: langEl.dataset.lang });
    if (e.target.closest("#reset")) return set({ view: "front" });
    if (e.target.closest("#bright")) return set({ bright: !S.bright });
    if (e.target.closest('[data-answer="skip"]'))
      return set(
        { m: "feedback", result: "skip", said: "", need: false },
        true,
      );
    if (e.target.closest("[data-next]")) return onward();
    // a button, and not the page itself, which carries data-end too
    if (e.target.closest("button[data-end]")) return leave();
    if (e.target.closest("#end-main")) {
      if (S.end === "early") return ask({ n: S.answered + 1, fix: 0 });
      const first = $("#missed [data-pick]");
      return set(
        { m: "explore", id: first ? first.dataset.pick : ASKED, state: "" },
        true,
      );
    }
    if (e.target.closest("#end-done"))
      return set(
        { m: "arrive", state: S.end === "done" ? "empty" : "", view: "front" },
        true,
      );
    const stepEl = e.target.closest("[data-step]");
    if (stepEl) return step(stepEl.dataset.step === "next" ? 1 : -1);
    // the other links lead to screens that are not designed yet
    if (e.target.closest('a[href^="#"]')) e.preventDefault();
  });

  $("#answer-form").addEventListener("submit", (e) => {
    e.preventDefault();
    answer($("#answer").value);
  });
  $("#answer").addEventListener("input", () => {
    if (S.need) set({ need: false });
  });

  // the four views are one set of radio buttons: arrows move inside it
  $(".views-set").addEventListener("change", (e) =>
    set({ view: e.target.value }),
  );

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target;
    const radio = el.matches('input[type="radio"]');
    const typing = !radio && el.matches("input, select, textarea");
    const inAnswer = el.id === "answer";
    // names have no digits, so in the answer line the digits still switch the view
    if ((!typing || inAnswer) && /^[1-4]$/.test(e.key)) {
      e.preventDefault();
      return set({ view: VIEW_NUMBER[Number(e.key) - 1] });
    }
    if (e.key === "Escape") {
      if (el.id === "q") {
        closeList();
        return el.blur();
      }
      if (S.m === "explore") return go("arrive");
      return;
    }
    if (typing) return;
    if (e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      return turn(e.key === "ArrowLeft" ? -1 : 1);
    }
    const k = e.key.toLowerCase();
    if (e.key === "/") {
      e.preventDefault();
      return $("#q").focus();
    }
    if (k === "r" || k === "к") return set({ view: "front" });
    if (k === "l" || k === "д") return set({ bright: !S.bright });
    if (S.m === "explore") {
      if ((k === "t" || k === "е") && !$("#test").hidden) {
        // or the letter would be typed into the answer line, which gets the focus
        e.preventDefault();
        return go("question");
      }
      // N and P, not the arrows: those already move inside the view buttons and the search list
      if (k === "n" || k === "т") return step(1);
      if (k === "p" || k === "з") return step(-1);
    }
    // Enter is the solid button of the screen, unless a control has the focus and takes the key
    if (e.key === "Enter" && !el.closest("button, a, label, [role='option']")) {
      const main = $$(".panel .btn-solid").find((b) => b.offsetParent);
      if (main) {
        e.preventDefault(); // or the same key press would reach the control that gets the focus
        main.click();
      }
    }
  });

  // Dragging turns the model. The prototype has four stills, so it turns in quarter steps; the app
  // turns freely. Shift with the arrow keys does the same from the keyboard.
  const turn = (d) =>
    set({ view: VIEW_KEYS[(VIEW_KEYS.indexOf(S.view) + d + 4) % 4] });
  let drag = null;
  $("#stage").addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button, a")) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(e.clientY - drag.y) * 1.5)
      return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    turn(dx > 0 ? -1 : 1);
  });
  const drop = () => {
    drag = null;
  };
  addEventListener("pointerup", drop);
  addEventListener("pointercancel", drop);

  // ---------- the one search field ----------

  const q = $("#q");
  const results = $("#q-list");
  let active = -1;

  // A closed list holds nothing, so nothing can be chosen from it.
  function closeList() {
    results.hidden = true;
    results.textContent = "";
    q.setAttribute("aria-expanded", "false");
    q.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function search() {
    const term = wordsOf(q.value);
    const region = S.scope === "body" ? $("#region").value : "all";
    results.textContent = "";
    if (!term.length) return closeList();
    // every word typed must start a word of one of the names
    const found = list()
      .filter(
        (m) =>
          (region === "all" || group(m.region) === region) &&
          [m.ru, m.la, m.en, ...(m.also ?? [])].some((name) => {
            const parts = wordsOf(name).flatMap((w) => [w, ...w.split("-")]);
            return term.every((w) => parts.some((p) => p.startsWith(w)));
          }),
      )
      .slice(0, 6);
    for (const m of found) {
      const li = document.createElement("div");
      li.id = `q-${m.id}`;
      li.setAttribute("role", "option");
      li.dataset.id = m.id;
      const a = document.createElement("span");
      a.textContent = m[S.lang];
      const b = document.createElement("em");
      b.className = "latin";
      b.lang = "la";
      b.textContent = m.la;
      li.append(a, b);
      if (m.shape === false) {
        const none = document.createElement("span");
        none.className = "tag-none";
        none.textContent = t("noShapeTag");
        li.append(none);
      }
      results.append(li);
    }
    if (!found.length) {
      const li = document.createElement("div");
      li.className = "none";
      li.setAttribute("role", "option");
      li.setAttribute("aria-disabled", "true");
      li.textContent = t("searchNone");
      results.append(li);
    }
    results.hidden = false;
    roomForList();
    results.scrollTop = 0;
    q.setAttribute("aria-expanded", "true");
    // a new list has no active row: the old one may be gone
    q.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function pick(id) {
    q.value = "";
    closeList();
    set({ m: "explore", id, state: "" }, true);
  }

  q.addEventListener("input", search);
  q.addEventListener("focus", search);
  $("#region").addEventListener("change", search);
  q.addEventListener("keydown", (e) => {
    if (results.hidden) return;
    const items = $$("[data-id]", results);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!items.length) return;
      e.preventDefault();
      const down = e.key === "ArrowDown";
      // from the field the first step goes to the first row, or up to the last one
      active =
        active < 0
          ? down
            ? 0
            : items.length - 1
          : (active + (down ? 1 : -1) + items.length) % items.length;
      for (const [i, item] of items.entries())
        item.setAttribute("aria-selected", String(i === active));
      q.setAttribute("aria-activedescendant", items[active].id);
      // the list scrolls inside the window, and the active row stays in sight
      items[active].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      const li = items[Math.max(active, 0)];
      if (li) pick(li.dataset.id);
    }
  });
  results.addEventListener("mousedown", (e) => {
    const li = e.target.closest("[data-id]");
    if (li) {
      e.preventDefault();
      pick(li.dataset.id);
    }
  });
  // the list closes a moment after the field is left, unless the learner is back by then
  let closing = 0;
  /** The list ends 12 px above the lower edge of the window, wherever the field stands. */
  function roomForList() {
    if (results.hidden) return;
    const top = results.getBoundingClientRect().top;
    results.style.maxHeight = `${Math.max(96, Math.floor(innerHeight - top - 12))}px`;
  }
  q.addEventListener("blur", () => {
    closing = setTimeout(closeList, 120);
  });
  q.addEventListener("focus", () => clearTimeout(closing));

  matchMedia("(max-width: 1439.98px)").addEventListener("change", text);
  addEventListener("resize", () => {
    roomForList();
    picture();
    for (const h1 of $$("h1.name")) fit(h1);
    settle();
    apart();
  });
  // a note about the model stands above the view controls, whatever their height
  new ResizeObserver(([entry]) => {
    root.style.setProperty(
      "--views-h",
      `${Math.round(entry.borderBoxSize[0].blockSize)}px`,
    );
    settle();
    apart();
  }).observe($("#views"));
  paint();
  // the faces arrive after the first paint, and words are then wider or narrower
  document.fonts?.ready.then(() => {
    for (const h1 of $$("h1.name")) fit(h1);
    settle();
    apart();
  });
})();
