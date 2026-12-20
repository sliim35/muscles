// Prototype scaffolding only: reads ?lang= and ?state= so one file can show every variant.
// The product does not need this script. Without it each page shows Russian in its first state.
const params = new URLSearchParams(location.search);
const root = document.documentElement;
const lang = params.get("lang") === "en" ? "en" : "ru";
const states = (root.dataset.states || "").split(" ").filter(Boolean);
const state = states.includes(params.get("state"))
  ? params.get("state")
  : states[0];

root.lang = lang;
if (state) root.dataset.state = state;

// data-s="a b": the element is shown only in states a and b.
for (const el of document.querySelectorAll("[data-s]")) {
  el.hidden = !el.dataset.s.split(" ").includes(state);
}

// data-cls="a b=is-highlight; c=is-wrong": classes that a state puts on an element.
for (const el of document.querySelectorAll("[data-cls]")) {
  for (const rule of el.dataset.cls.split(";")) {
    const [when, cls] = rule.split("=").map((part) => part.trim());
    if (cls) el.classList.toggle(cls, when.split(" ").includes(state));
  }
}

// data-val="a=text": a field value that a state sets.
for (const el of document.querySelectorAll("[data-val]")) {
  const rules = (lang === "en" && el.dataset.valEn) || el.dataset.val;
  for (const rule of rules.split(";")) {
    const [when, value] = rule.split("=");
    if (when.trim().split(" ").includes(state)) el.value = value;
  }
}

// data-answer: the learner's own text, when the question page sent one. It is shown as typed.
const typed = (params.get("a") || "").trim();
if (typed) {
  for (const el of document.querySelectorAll("[data-answer]")) {
    el.textContent = typed;
    el.removeAttribute("lang");
  }
}

const query = (next) => {
  const q = new URLSearchParams({ lang, ...(state ? { state } : {}), ...next });
  return `?${q}`;
};

// Every link to a prototype page keeps the language, with its own state and fragment.
// Links inside the page (#list, #sources) need nothing: the address keeps its query.
for (const a of document.querySelectorAll("a[href]")) {
  const href = a.getAttribute("href");
  if (href.startsWith("#") || href.startsWith("?")) continue;
  const url = new URL(href, location.href);
  if (url.origin !== location.origin || !url.pathname.endsWith(".html"))
    continue;
  url.searchParams.set("lang", lang);
  a.href = url.href;
}

for (const field of document.querySelectorAll(
  'input[type="hidden"][name="lang"]',
)) {
  field.value = lang;
}

for (const a of document.querySelectorAll("[data-set-lang]")) {
  a.href = query({ lang: a.dataset.setLang });
  if (a.dataset.setLang === lang) a.setAttribute("aria-current", "true");
}

for (const a of document.querySelectorAll("[data-set-state]")) {
  a.href = query({ state: a.dataset.setState });
  if (a.dataset.setState === state) a.setAttribute("aria-current", "true");
}

document.title =
  document.title.split(" | ")[lang === "en" ? 1 : 0] ?? document.title;
