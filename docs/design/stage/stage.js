// The stage prototype: four moments of one page, in Russian and English.
// It shows the design and its transitions. It holds no anatomy facts: the facts are marked samples,
// and the numbers of the session are samples too.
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
      searchPh: "Найти мышцу из 242",
      searchPhShort: "Найти мышцу",
      searchNone: "Ничего не нашлось. Проверьте написание или смените область.",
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
      "stageNoShape@arm": "Левое плечо и рука. У этой мышцы пока нет 3D-формы.",
      arriveH1a: "Сегодня",
      arriveH1b: "18 мышц",
      arriveLeadStrong: "14 на повторение и 4 новые.",
      arriveLead: "Около 20 минут. Сначала вспоминаете, потом смотрите.",
      pairRegion: "Новые из области",
      pairRegionV: "Верхняя конечность",
      pairLearned: "Выучено",
      pairLearnedV: "38 из 242",
      start: "Начать занятие",
      openAtlas: "Открыть атлас",
      sampleNumbers: "Числа на этом экране — образец.",
      emptyH1a: "На сегодня",
      emptyH1b: "всё",
      emptyStrong: "Повторять сегодня нечего.",
      emptyLead: "Завтра вернутся 9 мышц. Новые можно посмотреть в атласе.",
      wholeBody: "Всё тело",
      otherTag: "EN",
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
      noShapePin: "Нет 3D-формы",
      progress: "Вопрос 7 из 18",
      progressLabel: "Вопрос 7 из 18",
      endSession: "Закончить",
      questionH1: "Назовите подсвеченную мышцу",
      answerLabel: "Ваш ответ",
      answerHint: "На русском, латыни или английском.",
      answerHintKeys: "Клавиши 1–4 покажут мышцу с другой стороны.",
      answer: "Ответить",
      dontKnow: "Не помню",
      capRight: "Правильный ответ",
      capYours: "Ваш ответ",
      capHidden: "двуглавая убрана",
      verdictWrong: "Не то.",
      verdictRight: "Верно.",
      verdictSkip: "Запомним.",
      youSaid: "Вы ответили:",
      youNamed: "Вы назвали",
      tellApart: "Как отличить",
      tellApartV: "Здесь будет: чем эти две мышцы отличаются. Образец.",
      next: "Дальше",
      openInAtlas: "Открыть в атласе",
      againWrong: "Спросим ещё раз через 10 минут.",
      againRight: "Вернётся через 3 дня.",
      aiNote: "Содержание проверил ИИ, а не врач.",
      report: "Сообщить об ошибке",
      credit: "Модель: Z-Anatomy / BodyParts3D, CC BY-SA 4.0, с изменениями",
      stageBody: "Тело человека, мышцы. Вид: {view}.",
      stageLit: "Тело человека. Вид: {view}. Подсвечена {name}.",
      stageAsk:
        "Тело человека. Вид: {view}. Подсвечена мышца, которую нужно назвать.",
      stageCompare:
        "Две руки рядом. Вид: {view}. На первой подсвечена {name}: это правильный ответ. На второй {other}: это ваш ответ.",
      stageNoShape: "Тело человека. У этой мышцы пока нет 3D-формы.",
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
      searchPh: "Find one of 242 muscles",
      searchPhShort: "Find a muscle",
      searchNone: "Nothing found. Check the spelling or change the region.",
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
        "The left shoulder and arm. This muscle has no 3D shape yet.",
      arriveH1a: "Today",
      arriveH1b: "18 muscles",
      arriveLeadStrong: "14 to review and 4 new.",
      arriveLead: "About 20 minutes. You recall first, then you look.",
      pairRegion: "New ones from",
      pairRegionV: "Upper limb",
      pairLearned: "Learned",
      pairLearnedV: "38 of 242",
      start: "Start the session",
      openAtlas: "Open the atlas",
      sampleNumbers: "The numbers on this screen are samples.",
      emptyH1a: "Done",
      emptyH1b: "for today",
      emptyStrong: "Nothing is due today.",
      emptyLead: "9 muscles come back tomorrow. New ones are in the atlas.",
      wholeBody: "Whole body",
      otherTag: "RU",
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
      noShapePin: "No 3D shape",
      progress: "Question 7 of 18",
      progressLabel: "Question 7 of 18",
      endSession: "End",
      questionH1: "Name the highlighted muscle",
      answerLabel: "Your answer",
      answerHint: "In Russian, Latin or English.",
      answerHintKeys: "Keys 1–4 show the muscle from another side.",
      answer: "Answer",
      dontKnow: "I don't remember",
      capRight: "Correct answer",
      capYours: "Your answer",
      capHidden: "biceps removed",
      verdictWrong: "Not this one.",
      verdictRight: "Correct.",
      verdictSkip: "Let's learn it.",
      youSaid: "You answered:",
      youNamed: "You named",
      tellApart: "How to tell them apart",
      tellApartV: "To come: how these two muscles differ. A sample.",
      next: "Next",
      openInAtlas: "Open in the atlas",
      againWrong: "We will ask again in 10 minutes.",
      againRight: "It comes back in 3 days.",
      aiNote: "Checked by AI, not by a medical professional.",
      report: "Report an error",
      credit: "Model: Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed",
      stageBody: "A human body, muscles. View: {view}.",
      stageLit: "A human body. View: {view}. Lit: {name}.",
      stageAsk: "A human body. View: {view}. The muscle to name is lit.",
      stageCompare:
        "Two arms side by side. View: {view}. On the first, {name} is lit: the correct answer. On the second, {other}: your answer.",
      stageNoShape: "A human body. This muscle has no 3D shape yet.",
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

  // Names: page language, Latin, other language. "long" is the longest name a learner meets.
  const NAMES = {
    biceps: {
      ru: "Двуглавая мышца плеча",
      la: "musculus biceps brachii",
      en: "Biceps brachii",
      pin: "m. biceps brachii",
      region: "upper",
    },
    brach: {
      ru: "Плечевая мышца",
      la: "musculus brachialis",
      en: "Brachialis",
      pin: "m. brachialis",
      region: "upper",
    },
    long: {
      ru: "Мышца, поднимающая верхнюю губу и крыло носа",
      la: "musculus levator labii superioris alaeque nasi",
      en: "Levator labii superioris alaeque nasi",
      pin: "m. levator labii superioris alaeque nasi",
      region: "head",
    },
  };
  // Answers the prototype accepts for the lit muscle, and the one mix-up it can show.
  const RIGHT = [
    "двуглавая мышца плеча",
    "двуглавая плеча",
    "бицепс",
    "biceps brachii",
    "biceps",
    "musculus biceps brachii",
  ];
  const MIXUP = [
    "плечевая мышца",
    "плечевая",
    "brachialis",
    "musculus brachialis",
  ];

  // The pictures, and where things are in them: written by make-images.mjs from the render data.
  const P = window.STAGE_PICTURES;
  const VIEW_KEYS = ["front", "left", "back", "right"]; // the order of a turn
  const VIEW_NUMBER = ["front", "back", "left", "right"]; // keys 1 to 4
  const FILL = 0.4; // the lit muscle fills this share of the free height
  const FRAME = 0.9923; // height of the camera frame as a share of the free height (stage.css --hf)

  const params = new URLSearchParams(location.search);
  const S = {
    m: ["arrive", "explore", "question", "feedback"].includes(params.get("m"))
      ? params.get("m")
      : "arrive",
    lang: params.get("lang") === "en" ? "en" : "ru",
    state: params.get("state") || "",
    long: params.has("long"),
    view: VIEW_KEYS.includes(params.get("view")) ? params.get("view") : "front",
    scope: params.get("scope") === "arm" ? "arm" : "body",
    result: ["right", "skip"].includes(params.get("result"))
      ? params.get("result")
      : "wrong",
    said: params.get("said") || "",
    bright: params.has("bright"),
  };

  const t = (k) => T[S.lang][k + "@" + S.scope] ?? T[S.lang][k] ?? k;
  const other = () => (S.lang === "ru" ? "en" : "ru");
  const lit = () => (S.long ? NAMES.long : NAMES.biceps);

  function text() {
    root.lang = S.lang;
    document.title = t("title");
    for (const el of $$("[data-t]")) el.textContent = t(el.dataset.t);
    for (const el of $$("[data-t-aria]"))
      el.setAttribute("aria-label", t(el.dataset.tAria));
    // under 1440 px the search field is short, and so is its placeholder
    const narrow = matchMedia("(max-width: 1439.98px)").matches;
    $("#q").placeholder = t(narrow ? "searchPhShort" : "searchPh");
    for (const b of $$(".lang button"))
      b.setAttribute("aria-pressed", String(b.dataset.lang === S.lang));

    const who = { biceps: lit(), brach: NAMES.brach };
    for (const el of $$("[data-name]")) {
      const [id, kind] = el.dataset.name.split(".");
      const n = who[id];
      el.textContent =
        kind === "la" ? n.la : kind === "page" ? n[S.lang] : n[other()];
      if (kind === "other") el.lang = other();
      if (kind === "page" && el.classList.contains("name")) {
        const len = el.textContent.length;
        el.dataset.len = len > 36 ? "l" : len > 24 ? "m" : "s";
      }
    }
    $(".pin-explore .latin").textContent = lit().pin;
    $(".pin-right .latin").textContent = lit().pin;
    $(".pin-yours .latin").textContent = NAMES.brach.pin;

    // the verdict
    const word = {
      wrong: "verdictWrong",
      right: "verdictRight",
      skip: "verdictSkip",
    }[S.result];
    $("#verdict-word").textContent = t(word);
    $("#verdict-said").firstChild.textContent = `${t("youSaid")} `;
    $("#said").textContent = S.said || NAMES.brach[S.lang].toLowerCase();
    $("#again").textContent = t(
      S.result === "right" ? "againRight" : "againWrong",
    );
    stage();
  }

  function stage() {
    const view = t(
      `view${S.view[0].toUpperCase()}${S.view.slice(1)}`,
    ).toLowerCase();
    const name = lit()[S.lang].toLowerCase();
    let label = t("stageBody");
    if (S.state === "noshape") label = t("stageNoShape");
    else if (S.m === "explore" || (S.m === "feedback" && S.result !== "wrong"))
      label = t("stageLit");
    else if (S.m === "question") label = t("stageAsk");
    else if (S.m === "feedback") label = t("stageCompare");
    $("#picture").setAttribute(
      "aria-label",
      label
        .replace("{view}", view)
        .replace("{name}", name)
        .replace("{other}", NAMES.brach[S.lang].toLowerCase()),
    );

    const v = P[S.scope].views[S.view];
    const zoomed = S.m !== "arrive";
    const note = $("#stage-note");
    note.textContent = "";
    root.removeAttribute("data-hidden-here");
    $("#views-note").textContent = "";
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
    } else if (zoomed && v.hidden && S.state !== "noshape") {
      // said beside the view controls, which are the way out
      root.setAttribute("data-hidden-here", v.hidden);
      $("#views-note").textContent = t(
        v.hidden === "fully" ? "hiddenHere" : "hardlyHere",
      );
    }
  }

  function place(img, pic) {
    img.hidden = !pic;
    if (!pic) return;
    if (img.getAttribute("src") !== pic.src) img.src = pic.src;
    const pc = pic.box.map((n) => n * 100 + "%");
    Object.assign(img.style, {
      left: pc[0],
      top: pc[1],
      width: pc[2],
      height: pc[3],
    });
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

    // a muscle that hardly shows from this side keeps the scale of the front view
    const size = v.hidden ? scope.views.front.size : v.size;
    const vars = {
      "--mx": v.mid[0],
      "--my": v.mid[1],
      "--pinx": v.pin[0],
      "--piny": v.pin[1],
      "--zoom": FILL / (FRAME * size[1]),
      "--cx": two.namedMid[0],
      "--cy": two.namedMid[1],
      "--floor": P.frame.floor,
    };
    if (v.region) {
      // one region: the camera holds its middle, and it fills 90% of the free height
      const [l, top, w, h] = v.region;
      Object.assign(vars, {
        "--rest-x": l + w / 2,
        "--rest-y": top + h / 2,
        "--rest-s": 0.9 / (FRAME * h),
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
    for (const [k, n] of Object.entries(vars))
      root.style.setProperty(k, String(Math.round(n * 1e4) / 1e4));

    for (const r of $$(".views-set input")) r.checked = r.value === S.view;
  }

  function paint() {
    root.dataset.m = S.m;
    root.dataset.view = S.view;
    root.dataset.scope = S.scope;
    root.dataset.result = S.result;
    if (S.state) root.dataset.state = S.state;
    else delete root.dataset.state;
    if (S.bright) root.dataset.bright = "1";
    else delete root.dataset.bright;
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

    const q = new URLSearchParams();
    if (S.m !== "arrive") q.set("m", S.m);
    if (S.lang !== "ru") q.set("lang", S.lang);
    if (S.state) q.set("state", S.state);
    if (S.long) q.set("long", "1");
    if (S.view !== "front") q.set("view", S.view);
    if (S.scope !== "body") q.set("scope", S.scope);
    if (S.m === "feedback" && S.result !== "wrong") q.set("result", S.result);
    if (S.m === "feedback" && S.said) q.set("said", S.said);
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
    if (matchMedia("(max-width: 959.98px)").matches) scrollTo({ top: 0 });
  }

  function go(m) {
    const change = {
      m,
      state: S.state === "empty" || m !== S.m ? "" : S.state,
    };
    if (m === "question") {
      $("#answer").value = "";
      change.said = "";
    }
    if (m === "arrive") change.view = "front";
    set(change, true);
  }

  function answer(raw) {
    const clean = raw
      .trim()
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/\s+/g, " ")
      .replace(/^m\. ?/, "musculus ")
      .replace(/ muscle$/, "");
    if (!clean) return set({ m: "feedback", result: "skip", said: "" }, true);
    if (RIGHT.includes(clean))
      return set({ m: "feedback", result: "right", said: raw.trim() }, true);
    // Any other answer is shown as the one mix-up the prototype has pictures for.
    set(
      {
        m: "feedback",
        result: "wrong",
        said: MIXUP.includes(clean) ? raw.trim() : raw.trim(),
      },
      true,
    );
  }

  // ---------- events ----------

  document.addEventListener("click", (e) => {
    const goEl = e.target.closest("[data-go]");
    if (goEl) {
      e.preventDefault();
      return go(goEl.dataset.go);
    }
    const langEl = e.target.closest("[data-lang]");
    if (langEl) return set({ lang: langEl.dataset.lang });
    if (e.target.closest("#reset")) return set({ view: "front" });
    if (e.target.closest("#bright")) return set({ bright: !S.bright });
    if (e.target.closest('[data-answer="skip"]')) return answer("");
    const step = e.target.closest("[data-step]");
    if (step) return set({ long: !S.long, state: "" }, true);
    if (e.target.closest('a[href^="#"]')) e.preventDefault();
  });

  $("#answer-form").addEventListener("submit", (e) => {
    e.preventDefault();
    answer($("#answer").value);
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
      if (k === "t" || k === "е") return go("question");
      // N and P, not the arrows: those already move inside the view buttons and the search list
      if (k === "n" || k === "т" || k === "p" || k === "з")
        return set({ long: !S.long, state: "" }, true);
    }
    if (S.m === "feedback" && e.key === "Enter" && !el.closest("button, a")) {
      e.preventDefault(); // or the same key press would send the empty answer line
      return go("question");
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
  const list = $("#q-list");
  let active = -1;

  function closeList() {
    list.hidden = true;
    q.setAttribute("aria-expanded", "false");
    q.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function search() {
    const term = q.value.trim().toLowerCase().replace(/ё/g, "е");
    const region = $("#region").value;
    list.textContent = "";
    if (!term) return closeList();
    const found = Object.entries(NAMES).filter(
      ([, n]) =>
        (region === "all" || n.region === region) &&
        [n.ru, n.la, n.en].some((x) =>
          x.toLowerCase().replace(/ё/g, "е").includes(term),
        ),
    );
    for (const [id, n] of found) {
      const li = document.createElement("div");
      li.id = `q-${id}`;
      li.setAttribute("role", "option");
      li.dataset.id = id;
      const a = document.createElement("span");
      a.textContent = n[S.lang];
      const b = document.createElement("em");
      b.className = "latin";
      b.lang = "la";
      b.textContent = n.la;
      li.append(a, b);
      list.append(li);
    }
    if (!found.length) {
      const li = document.createElement("div");
      li.className = "none";
      li.setAttribute("role", "option");
      li.setAttribute("aria-disabled", "true");
      li.textContent = t("searchNone");
      list.append(li);
    }
    list.hidden = false;
    q.setAttribute("aria-expanded", "true");
    active = -1;
  }

  function pick(id) {
    q.value = "";
    closeList();
    set({ m: "explore", long: id === "long", state: "" }, true);
  }

  q.addEventListener("input", search);
  $("#region").addEventListener("change", search);
  q.addEventListener("keydown", (e) => {
    const items = $$("[data-id]", list);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!items.length) return;
      e.preventDefault();
      active =
        (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
        items.length;
      for (const [i, item] of items.entries())
        item.setAttribute("aria-selected", String(i === active));
      q.setAttribute("aria-activedescendant", items[active].id);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const li = items[Math.max(active, 0)];
      if (li) pick(li.dataset.id);
    }
  });
  list.addEventListener("mousedown", (e) => {
    const li = e.target.closest("[data-id]");
    if (li) {
      e.preventDefault();
      pick(li.dataset.id);
    }
  });
  q.addEventListener("blur", () => setTimeout(closeList, 120));

  matchMedia("(max-width: 1439.98px)").addEventListener("change", text);
  // a note about the model stands above the view controls, whatever their height
  new ResizeObserver(([entry]) =>
    root.style.setProperty(
      "--views-h",
      `${Math.round(entry.borderBoxSize[0].blockSize)}px`,
    ),
  ).observe($("#views"));
  paint();
})();
