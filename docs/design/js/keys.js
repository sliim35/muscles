// Reference keyboard routes for the prototype. Every route here is also a visible control.
// Single keys work only when the focus is not in a text field.
// The file is wrapped in a function so that its names stay out of the other scripts.
(() => {
  const root = document.documentElement;
  const state = root.dataset.state;
  const lang = root.lang === "en" ? "en" : "ru";
  const shown = (el) => el.getClientRects().length > 0;
  const typing = (el) =>
    el.matches(
      'input:not([type="radio"]), textarea, select, [contenteditable]',
    );
  const acts = (el) =>
    el.matches("a[href], button, input, select, textarea, summary, label");

  // The prototype knows the names of two muscles for each question. Nothing else is checked.
  const KNOWN = {
    model: {
      right: [
        "бицепс",
        "двуглавая мышца плеча",
        "biceps",
        "biceps brachii",
        "biceps brachii muscle",
        "musculus biceps brachii",
        "m. biceps brachii",
      ],
      partly: ["двуглавая мышца", "biceps muscle"],
      wrong: [
        "плечевая мышца",
        "brachialis",
        "brachialis muscle",
        "musculus brachialis",
        "m. brachialis",
      ],
    },
    noshape: {
      right: ["musculus styloglossus", "m. styloglossus"],
      wrong: ["musculus hyoglossus", "m. hyoglossus"],
    },
    nomodel: {
      right: ["musculus biceps brachii", "m. biceps brachii"],
      wrong: ["musculus brachialis", "m. brachialis"],
    },
  };

  // Enter in the answer field checks the answer. An empty answer stays on the page with a message.
  const form = document.querySelector("#answer-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const field = [...form.querySelectorAll('input[type="text"]')].find(
        shown,
      );
      const error = form.querySelector("#answer-error");
      const text = field.value.trim();
      if (!text) {
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", "answer-error answer-hint");
        error.hidden = false;
        field.focus();
        return;
      }
      const figure = KNOWN[state] ? state : "model";
      const plain = text.toLowerCase().replace(/\s+/g, " ");
      const verdict =
        Object.keys(KNOWN[figure]).find((key) =>
          KNOWN[figure][key].includes(plain),
        ) || "unknown";
      const next = figure === "model" ? verdict : `${figure}-${verdict}`;
      const query = new URLSearchParams({ lang, state: next, a: text });
      location.href = `${form.getAttribute("action")}?${query}`;
    });
  }

  // After "Check" the focus is on "Next", so Enter goes on and the verdict is read out first.
  const start = [...document.querySelectorAll("[data-focus]")].find(shown);
  if (start) start.focus({ preventScroll: true });

  const search = document.querySelector("#search");
  const list = document.querySelector("#list");
  const rows = () => [...document.querySelectorAll(".mrow")].filter(shown);

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const at = event.target;

    // Enter anywhere outside a control: the main action of the page.
    if (event.key === "Enter" && !acts(at)) {
      const main = [...document.querySelectorAll("[data-enter]")].find(shown);
      if (main) main.click();
      return;
    }

    if (!search) return;

    // "/" opens the muscle search. On a phone the list is a screen of its own, so it opens first.
    if (event.key === "/" && !typing(at)) {
      event.preventDefault();
      if (!shown(search)) location.hash = "list";
      search.focus();
      return;
    }

    // Escape clears the search, and on a phone a second Escape closes the list.
    if (event.key === "Escape" && list.contains(at)) {
      if (search.value) search.value = "";
      else if (location.hash === "#list") location.hash = "main";
      return;
    }

    // Up and Down walk the list. Down from the search goes to the first muscle, Up comes back.
    if (
      (event.key === "ArrowDown" || event.key === "ArrowUp") &&
      (at === search || at.matches(".mrow"))
    ) {
      const all = rows();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = all[all.indexOf(at) + step];
      if (at === search && step === -1) return;
      event.preventDefault();
      (next || (step === -1 ? search : at)).focus();
    }
  });
})();
