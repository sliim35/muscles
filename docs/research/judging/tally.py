"""Decode the judge results and compute weighted totals (0-100)."""
import json, pathlib, statistics as st
d = pathlib.Path(__file__).parent
W = json.loads((d/"weights.json").read_text()); K = json.loads((d/"key.json").read_text())
N = dict(A="Spaced Recall", B="Virtual Dissection", C="Spotter Circuit", D="Compartment Logic", E="Case to Muscle", F="Build and Draw", G="Decode the Name")
R = {}
for run, key in K.items():
    r = json.loads((d/f"result-{run}.json").read_text())
    got = {s["code"]: s for s in r["scores"]}
    assert len(r["scores"]) == 7 and set(got) == set(key), f"{run}: codes do not match"
    R[run] = (r, {key[c]: s for c, s in got.items()})
for name, w in W.items():
    assert sum(w.values()) == 100
    T = {s: [sum(R[r][1][s][c]*v for c, v in w.items())/5 for r in R] for s in N}
    print(f"\n{name}\n{'strategy':<22}{'run1':>6}{'run2':>6}{'run3':>6}{'mean':>7}")
    for s, t in sorted(T.items(), key=lambda x: -st.mean(x[1])):
        print(f"{s+' '+N[s]:<22}" + "".join(f"{x:>6.0f}" for x in t) + f"{st.mean(t):>7.1f}")
print("\nmean score per criterion")
crit = list(W["main"]); print(" "*22 + "".join(f"{c[:9]:>11}" for c in crit))
for s in N: print(f"{s+' '+N[s]:<22}" + "".join(f"{st.mean(R[r][1][s][c] for r in R):>11.1f}" for c in crit))
for run, (r, _) in R.items():
    k = K[run]
    def dec(t):
        for c, o in k.items(): t = t.replace(c, f"[{o}]")
        return t
    print(f"\n=== {run}: best {dec(r['best_single'])}, confidence {r['confidence']}\nwhy: {dec(r['best_single_reason'])}\ncombination better: {r['combination_beats_single']}, core {dec(r['combination_core'])}")
    for b in r["combination_borrow"]: print(f"  borrow {dec(b['code'])}: {dec(b['what'])}")
    print("leave out of v1:", "; ".join(dec(x) for x in r["leave_out_of_v1"]))
    print("against:", dec(r["strongest_counterargument"])); print("would change mind:", dec(r["would_change_mind"]))
