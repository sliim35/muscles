"""Build neutral judge packets from 01-learning-strategies.md.

Ranking language is removed, strategies get neutral codes, and each run uses a
different order. Usage: python3 build_packets.py OUTPUT_DIR
"""
import json, pathlib, random, re, sys

here = pathlib.Path(__file__).parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
src = (here.parent / "01-learning-strategies.md").read_text(encoding="utf-8")

def swap(text, old, new):
    assert text.count(old) == 1, (text.count(old), old)
    return text.replace(old, new)

# Evidence: method findings only, without the summary table or our inferences.
evidence = src[src.index("### Retrieval practice and spacing"):src.index("## 3. Candidate strategies")]
evidence = swap(evidence, "- **Most relevant study.** Participants", "- Participants")
evidence = swap(evidence, " **This is the closest match to a web 3D viewer, and it is a warning.**", "")
evidence = "\n".join(l for l in evidence.splitlines() if not l.startswith("- Design inference"))
evidence = re.sub(r" Design inference:.*", "", evidence).rstrip("-\n ")

body = src[src.index("### Strategy A."):src.index("### Side-by-side facts")]
body = swap(body, "the strongest and most direct match for facts (muscle-specific schedule study, spaced-repetition meta-analysis, production over recognition).",
            "muscle-specific schedule study, spaced-repetition meta-analysis, and studies of producing versus recognising answers.")
body = swap(body, "the highest of all seven: clean layers", "clean layers")
body = swap(body, "the lowest: select, highlight, label", "select, highlight, label")
body = swap(body, "weak on outcomes. Students value etymology", "students value etymology")
body = swap(body, "**Evidence:** mixed. One large", "**Evidence:** one large")

parts = re.split(r"(?m)^### Strategy ([A-G])\. .+\n", body)[1:]
strategies = {parts[i]: parts[i + 1].strip() for i in range(0, len(parts), 2)}
assert sorted(strategies) == list("ABCDEFG")

PROMPT = """You are an independent judge. Decide which learning strategy is the most efficient for the app below. Work only from this document and your own expertise. Do not read files, run commands or browse.

# The app
A free public web app that teaches every human skeletal muscle (about 240 one-sided entries) to medical students at university depth: attachments, innervation, blood supply, action and clinical notes. Russian and English interface, Latin terms. Desktop first; phones must work. Ordinary monoscopic browser 3D, no headset. Students study alone, without a teacher or account. Progress is stored on the device. Coding agents build it, region by region. An independent AI reviewer checks the content against cited sources; no clinician is on the team.

Known facts about the likely 3D model: 231 separately named muscles or parts; 705 attachment areas on bone, of which 52 are on the wrong side and need repair; nerves and vessels exist; some tongue, palate, middle-ear and perineal muscles have no shape; chewing muscles are too small.

# Rules
- The strategies have neutral codes and a random order. Neither carries meaning.
- Judge each strategy as written, as a whole loop. Do not credit it with features borrowed from another.
- Score the evidence for the whole loop, not for its best-known ingredient.
- Discount evidence that comes only from stereoscopic or immersive VR.
- Evidence tags: [F] full text read, [A] abstract only, [S] search summary only.
- Use the full 1 to 5 range (5 is best). Whole numbers only. For cost and risk, 5 means cheapest or safest.
- Score every strategy before you think about combinations.

# Criteria
- efficiency: how much is still known weeks later per minute of study?
- exam_transfer: does it train the identification and recall tested in spotter and oral exams?
- coverage: does it work for face, larynx, deep back and pelvic floor as well as limbs?
- accessibility: does it work without free rotation, on a phone, with a keyboard, and for low spatial ability?
- adherence: will a student finish 20 minutes alone and come back?
- language_fit: does it handle Russian, English and Latin terms naturally?
- cost: can a small team ship and maintain it?
- accuracy_risk: how little expert review does it need, and how harmless are errors?

# After scoring
1. Name the single best strategy as written.
2. Then say whether a combination would beat it. If so, name one core strategy, what to borrow from which others, and what to leave out of the first version.
3. Give the strongest argument against your own choice, and what result would change your mind.

# Evidence
{evidence}

# Strategies
{strategies}
"""

keys = {}
for run, seed in enumerate((11, 22, 33), 1):
    rng = random.Random(seed)
    order = list("ABCDEFG"); rng.shuffle(order)
    codes = [f"S{n}" for n in rng.sample(range(10, 100), 7)]
    keys[f"run{run}"] = dict(zip(codes, order))
    text = "\n\n".join(f"## {c}\n\n{strategies[o]}" for c, o in zip(codes, order))
    (out / f"prompt-run{run}.md").write_text(PROMPT.format(evidence=evidence, strategies=text), encoding="utf-8")
(out / "key.json").write_text(json.dumps(keys, indent=2) + "\n")

crit = ["efficiency", "exam_transfer", "coverage", "accessibility", "adherence", "language_fit", "cost", "accuracy_risk"]
score = {"type": "integer", "minimum": 1, "maximum": 5}
obj = lambda p: {"type": "object", "properties": p, "required": list(p), "additionalProperties": False}
S = {"type": "string"}
schema = obj({
    "scores": {"type": "array", "items": obj({"code": S, **{c: score for c in crit}, "reason": S})},
    "best_single": S, "best_single_reason": S,
    "combination_beats_single": {"type": "boolean"}, "combination_core": S,
    "combination_borrow": {"type": "array", "items": obj({"code": S, "what": S})},
    "leave_out_of_v1": {"type": "array", "items": S},
    "strongest_counterargument": S, "would_change_mind": S,
    "confidence": {"type": "string", "enum": ["low", "medium", "high"]}})
(out / "schema.json").write_text(json.dumps(schema, indent=2) + "\n")
