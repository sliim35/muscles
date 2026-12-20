// Reference placement of pin labels. A label stays inside the stage and clear of the controls
// and of the other labels. The product needs the same rule, run again whenever the camera moves.
//
// For each pin, in this order:
//   1. the whole label on the side that points away from the middle of the figure
//      (or on the side named in data-side);
//   2. the whole label on the other side;
//   3. the same two sides with the short leader;
//   4. the mark alone. If one pin on a stage comes to this, every pin on that stage does,
//      so two answers are never labelled in two different ways.
// On a phone the labels start at step 4: the names sit in the panel under the stage.
// The file is wrapped in a function so that its names stay out of the other scripts.
(() => {
  const GAP = 8; // between a label and the stage edge, a control or another pin's dot
  const BETWEEN = 4; // between two labels
  const phone = matchMedia("(max-width: 44.99rem)");

  const shown = (el) => el.getClientRects().length > 0;
  const box = (el) => el.getBoundingClientRect();
  const inside = (r, s) =>
    r.left >= s.left + GAP &&
    r.right <= s.right - GAP &&
    r.top >= s.top + GAP &&
    r.bottom <= s.bottom - GAP;
  const apart = (a, b, gap) =>
    a.right + gap <= b.left ||
    b.right + gap <= a.left ||
    a.bottom + gap <= b.top ||
    b.bottom + gap <= a.top;

  function set(pin, side, mode) {
    pin.classList.toggle("pin--left", side === "left");
    pin.classList.toggle("pin--short", mode === "short");
    pin.classList.toggle("pin--mark", mode === "mark");
  }

  function arrange(stage, pins, modes) {
    const frame = box(stage);
    const middle = box(stage.querySelector(".figure"));
    const centre = middle.left + middle.width / 2;
    const taken = [
      ...stage.querySelectorAll(
        ".stage__top > *, .stage__bottom > *, .stage__flag, .proto-tag",
      ),
    ]
      .filter(shown)
      .map(box);
    const dots = pins.map((pin) => box(pin.querySelector(".pin__dot")));
    const labels = [];

    for (const [i, pin] of pins.entries()) {
      const label = pin.querySelector(".pin__label");
      const outward =
        dots[i].left + dots[i].width / 2 < centre ? "left" : "right";
      const first = pin.dataset.side || outward;
      const sides = [first, first === "left" ? "right" : "left"];
      const others = dots.filter((_, j) => j !== i);
      const fits = () => {
        if (!label || !shown(label)) return true;
        const r = box(label);
        return (
          inside(r, frame) &&
          [...taken, ...others].every((t) => apart(r, t, GAP)) &&
          labels.every((t) => apart(r, t, BETWEEN))
        );
      };
      const found = modes
        .flatMap((mode) => sides.map((side) => [side, mode]))
        .some(([side, mode]) => {
          set(pin, side, mode);
          return fits();
        });
      if (!found) return false;
      if (label && shown(label)) labels.push(box(label));
    }
    return true;
  }

  function place() {
    for (const stage of document.querySelectorAll(".stage")) {
      const pins = [...stage.querySelectorAll(".pin:not(.pin--tag)")].filter(
        (pin) => shown(pin.querySelector(".pin__dot")),
      );
      if (pins.length === 0) continue;
      const whole = !phone.matches && arrange(stage, pins, ["long", "short"]);
      if (!whole && !arrange(stage, pins, ["mark"])) {
        for (const pin of pins) set(pin, "right", "mark");
      }
      stage.dataset.pins = whole ? "names" : "marks";
    }
  }

  let queued = 0;
  const later = () => {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(place);
  };

  place();
  addEventListener("resize", later);
  document.fonts?.ready.then(place);
})();
