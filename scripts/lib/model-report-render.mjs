// Turns the report object into the Markdown page docs/model-report/report.md.
const cell = (s) =>
  String(s ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\n/g, " ");
const table = (head, rows) =>
  [
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
  ].join("\n");
const code = (s) => `\`${s}\``;
const cm = (x) => (x * 100).toFixed(1);

function meshList(m) {
  const byBase = new Map();
  for (const x of m.meshes) {
    if (!byBase.has(x.base)) byBase.set(x.base, []);
    byBase.get(x.base).push(x.side ?? "no side");
  }
  return [...byBase]
    .map(([base, sides]) => `${code(base)} (${sides.sort().join(" ")})`)
    .join("; ");
}

export function renderMarkdown(r) {
  const t = r.totals;
  const ref = r.model.reference;
  const out = [];
  const w = (...lines) => out.push(...lines);

  w("# Model report: which muscles the Z-Anatomy file really contains", "");
  w(
    "Made by `pnpm model:report`. Do not edit it. The method and the rules are in [`docs/specs/5-model-report.md`](../specs/5-model-report.md).",
    "",
  );
  w(
    `Model: ${r.model.source.file} from the pinned Z-Anatomy archive, read with ${r.model.source.readWith}. SHA-256 of the extracted file: ${code(r.model.source.sha256)}. Muscles are counted on one side, as in the 242-muscle list.`,
    "",
  );

  w("## Totals", "");
  w(
    table(
      ["Status", "Muscles", "Meaning"],
      [
        [
          "present",
          t.present,
          "a mesh, or all the named parts of the muscle, on both sides, passing every rule",
        ],
        [
          "missing",
          t.missing,
          "no mesh with the muscle's name in any collection",
        ],
        ["wrong", t.wrong, "a mesh exists but breaks a rule (see below)"],
        ["total", t.total, ""],
      ],
    ),
    "",
  );
  w(
    table(
      ["How it was matched", "Muscles"],
      [
        ["exact English name", t.match.exact],
        ["only as named parts (reviewed mapping)", t.match.parts],
        ["no mesh (reviewed mapping)", t.match.none],
      ],
    ),
    "",
  );
  w(
    table(
      ["Region", "Total", "Present", "Missing", "Wrong"],
      Object.entries(t.regions).map(([k, v]) => [
        k,
        v.total,
        v.present,
        v.missing,
        v.wrong,
      ]),
    ),
    "",
  );

  w("## The research numbers, tested", "");
  w(
    "The research took its numbers from name lists and a converted file. Each row tests one of them against the `.blend` file.",
    "",
  );
  w(
    table(
      ["What", "Research said", "Measured here", "Verdict", "Evidence"],
      r.comparison.map((c) => [
        c.item,
        c.expected,
        c.measured,
        c.verdict,
        c.evidence,
      ]),
    ),
    "",
  );

  const wrong = r.muscles.filter((m) => m.status === "wrong");
  w(`## Wrong (${wrong.length})`, "");
  w(
    table(
      ["ID", "Muscle", "Why", "Meshes"],
      wrong.map((m) => [m.id, m.en, m.reasons.join("; "), meshList(m)]),
    ),
    "",
  );

  w("### Size check", "");
  const src = r.rules.publishedSource;
  w(
    `Rule: ${r.rules.publishedRule} Source: ${src.authors}, ${src.journal}, doi ${src.doi}, PMID ${src.pmid}. ${src.what}`,
    "",
  );
  const sized = r.muscles.filter((m) => m.sizes.length);
  w(
    table(
      [
        "Muscle",
        "Side",
        "Model (cm3)",
        "Published mean (cm3)",
        "Share",
        "Verdict",
      ],
      sized.flatMap((m) =>
        m.sizes.map((z) => [
          m.en,
          z.side === "l" ? "left" : "right",
          z.modelCm3 ?? "n/a",
          z.publishedCm3,
          z.share === undefined ? "n/a" : `${Math.round(z.share * 100)}%`,
          z.status,
        ]),
      ),
    ),
    "",
  );
  w(
    `Only ${r.sizeChecked.length} of the ${t.total} muscles have a published value in this report, so the other ${t.total - r.sizeChecked.length} were not checked for size.`,
    "",
  );

  const missing = r.muscles.filter((m) => m.status === "missing");
  w(`## Missing (${missing.length})`, "");
  w(
    "Nearest names are computed by a script from every mesh name in the file, as a prompt for a reviewer. An organ named under 'Merged into?' might contain the muscle: the facts cannot show it, and a muscle merged into an organ cannot be shown or picked alone.",
    "",
  );
  w(
    table(
      [
        "ID",
        "Muscle",
        "Region",
        "Nearest mesh names",
        "Merged into?",
        "Judgement",
      ],
      missing.map((m) => [
        m.id,
        m.en,
        m.region,
        m.nearest.map(code).join(", ") || "none",
        m.candidates.map(code).join(", ") || "-",
        m.judgement ? "yes" : "no",
      ]),
    ),
    "",
  );

  const parts = r.muscles.filter((m) => m.match === "parts");
  w(`## Present only as parts (${parts.length})`, "");
  w(
    table(
      ["ID", "Muscle", "Status", "Parts (sides)", "Judgement"],
      parts.map((m) => [
        m.id,
        m.en,
        m.status,
        meshList(m),
        m.judgement ? "yes" : "no",
      ]),
    ),
    "",
  );

  const judg = r.muscles.filter((m) => m.judgement);
  w(`## Matches that were judgement (${judg.length})`, "");
  w(
    "Every other match is an exact name, or a part whose name contains the muscle's name. The reason for each is recorded in `docs/model-report/mapping.json`.",
    "",
  );
  w(
    table(
      ["ID", "Muscle", "Match", "Reason"],
      judg.map((m) => [m.id, m.en, m.match, m.note]),
    ),
    "",
  );

  const a = r.attachments;
  const tol = r.rules.sideToleranceM * 1000;
  w("## Attachment areas on the wrong side", "");
  w(
    `Side convention: the body's left is +X. It was read from the file, not assumed. In ${ref.skeletonLeftXGreaterThanRight} of ${ref.skeletonPairs} paired bones the \`.l\` bone lies at larger X than its \`.r\` partner. The organs agree (X in cm from the midline): left lung ${cm(ref.organs["Left lung.j"])}, right lung ${cm(ref.organs["Right lung.j"])}, spleen ${cm(ref.organs.Spleen)}, stomach ${cm(ref.organs.Stomach)}, left ventricle ${cm(ref.organs["Left ventricle"])}, gallbladder ${cm(ref.organs.Gallbladder)}, appendix ${cm(ref.organs["Vermiform appendix"])}. The midline is at X = ${ref.midlineX} m (median of the bone pairs' midpoints, spread ${ref.midlineXSpread.join(" to ")} m).`,
    "",
  );
  w(
    `Rule: an area is on the wrong side when the centre of its bounding box (modifiers applied) is more than ${tol} mm on the other side of the midline from the side in its name. Areas within ${tol} mm of the midline are not judged and are listed separately.`,
    "",
  );
  w(
    table(
      ["Measure", "Count"],
      [
        ["areas checked", a.checked],
        ["areas on the wrong side", a.wrong.length],
        [
          "... in swapped left/right pairs (both areas wrong)",
          `${a.swappedPairs.length} pairs, ${a.swappedPairs.length * 2} areas`,
        ],
        [
          "... on the wrong side with a partner on its own side, or none",
          a.single.length,
        ],
        [
          "... of all wrong areas, whole bounding box on the wrong side",
          a.wholeBoxWrong,
        ],
        ["too near the midline to judge", a.nearMidline.length],
        ["names that do not look like an area name", a.unparsed.length],
      ],
    ),
    "",
  );
  w("All areas on the wrong side:", "");
  w(
    table(
      ["Area", "Named", "X from midline (cm)", "Lies on"],
      a.wrong.map((x) => [x.name, x.named, x.xCm, x.where]),
    ),
    "",
  );
  w("Areas too near the midline to judge:", "");
  w(
    table(
      ["Area", "Named", "X from midline (cm)"],
      a.nearMidline.map((x) => [x.name, x.named, x.xCm]),
    ),
    "",
  );

  w("## Meshes in the muscle system that no muscle claims", "");
  w(
    "These meshes of `4: Muscular system` belong to none of the 242 muscles. They are listed so that a missing muscle can be checked against them.",
    "",
  );
  const cats = [...new Set(r.unclaimed.map((u) => u.category))].sort();
  for (const c of cats) {
    const rows = r.unclaimed.filter((u) => u.category === c);
    w(`### ${c} (${rows.length})`, "");
    w(
      rows
        .map(
          (u) => `- ${code(u.base)} (${u.sides})${u.note ? `: ${u.note}` : ""}`,
        )
        .join("\n"),
      "",
    );
  }

  const warned = r.muscles.filter((m) => m.warnings.length);
  w(
    `## Warnings: shapes whose volume cannot be trusted (${warned.length} muscles)`,
    "",
  );
  w(
    "Not counted as wrong. A shape that is not closed has no reliable volume, and a closed shape with a negative volume has its faces turned inside out.",
    "",
  );
  w(
    table(
      ["ID", "Muscle", "Warnings"],
      warned.map((m) => [m.id, m.en, m.warnings.join("; ")]),
    ),
    "",
  );

  const s = r.model.scene;
  w("## Model facts", "");
  w(
    `Units: ${s.unitSystem}, scale length ${s.scaleLength}, so one Blender unit is one metre. The skeleton spans Z ${s.skeletonZRangeM.join(" to ")} m, which is a 1.7 m adult. Volumes are in cm3 (m3 times 1,000,000). The file has ${s.objects} objects, ${s.libraries} linked libraries and ${s.textBlocks} text blocks (none was run).`,
    "",
  );
  w(
    table(
      ["Collection number and modifiers", "Meshes"],
      Object.entries(r.model.modifiers)
        .filter(([k]) => /^(2|4):/.test(k))
        .map(([k, v]) => [k, v]),
    ),
    "",
  );

  w("## What was not checked", "");
  w(
    [
      `- Size: only the ${r.sizeChecked.length} muscles with a published value were checked. The others have no size check.`,
      "- Parts: for muscles present as parts, we did not check that every anatomical part is there, except the oblique arytenoid.",
      "- Shape: nothing here says that a mesh with the right name has the right shape or place. No mesh was looked at.",
      "- Muscles merged into an organ mesh (tongue, soft palate, uvula, pharynx, penis) cannot be seen from names. They count as missing.",
      "- A mesh could hold more than one muscle as separate islands of faces. Islands were not counted.",
      "- Left and right meshes are exact mirror images in volume, so a left/right size comparison would show nothing.",
      "- The wrong-side rule was applied to muscle meshes and attachment areas only. Joints and other collections were not checked.",
    ].join("\n"),
    "",
  );

  w("## All 242 muscles", "");
  w(
    table(
      ["ID", "Muscle", "Region", "Status", "Match", "Meshes (sides)"],
      r.muscles.map((m) => [
        m.id,
        m.en,
        m.region,
        m.status,
        m.match,
        meshList(m) || "-",
      ]),
    ),
    "",
  );
  return `${out.join("\n")}\n`;
}
