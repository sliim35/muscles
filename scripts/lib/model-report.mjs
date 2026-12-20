// Compares plain facts about the Z-Anatomy meshes with the 242 muscle records.
// No Blender is needed here: scripts/extract-model-facts.py makes the facts.
// The rules are written down in docs/specs/5-model-report.md and must not be changed to fit a number.

export const RULES = {
  // Tolerance for "which side is it on" and for "is it on the midline": 2 mm, the slice interval of
  // the MRI scans that Z-Anatomy's body started from.
  sideToleranceM: 0.002,
  // A mesh with a bounding box smaller than this in every direction counts as empty.
  degenerateSizeM: 0.001,
  // A closed mesh is undersized when its volume is below this share of the published mean.
  undersizedShare: 0.5,
};

const NOT_MUSCLE_SUFFIX = new Set(["g", "j"]);

// "Sartorius muscle.l" -> base "Sartorius muscle", side "l". ".g" and ".j" are Z-Anatomy's group and
// leader-line helper objects. A name without a suffix has side null.
export function parseMeshName(name) {
  const m = /^(.*)\.([lrgj])$/.exec(name);
  if (!m) return { base: name, side: null, helper: false };
  return { base: m[1], side: m[2], helper: NOT_MUSCLE_SUFFIX.has(m[2]) };
}

// "Piriformis muscle.e1l" -> base "Piriformis muscle", kind "e" (insertion), index "1", side "l".
export function parseAreaName(name) {
  const m = /^(.*)\.([oe])(\d*)([lr])$/.exec(name);
  if (!m) return null;
  return {
    base: m[1],
    kind: m[2],
    index: m[3],
    side: m[4],
    group: `${m[1]}.${m[2]}${m[3]}`,
  };
}

// Left is +X (see "reference" in the facts). Returns "left", "right" or "midline".
export function sideOfX(x, midline = 0, tolerance = RULES.sideToleranceM) {
  const d = x - midline;
  if (Math.abs(d) <= tolerance) return "midline";
  return d > 0 ? "left" : "right";
}

const centreX = (e) => (e.boundsMin[0] + e.boundsMax[0]) / 2;

export function parseFacts(text) {
  const rows = text
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  const header = rows.find((r) => r.type === "header");
  const others = rows.find((r) => r.type === "others");
  if (!header || !others)
    throw new Error("facts file lacks its header or the list of other meshes");
  return {
    header,
    meshes: rows.filter((r) => r.type === "mesh"),
    others: others.names,
  };
}

const SKIP_WORDS = new Set([
  "muscle",
  "muscles",
  "musculus",
  "musculi",
  "of",
  "the",
  "and",
  "part",
  "head",
]);
const stem = (w) => w.slice(0, 6);
function tokens(name) {
  return new Set(
    name
      .toLowerCase()
      .replace(/[^a-z ]/g, " ")
      .split(/\s+/)
      .filter((w) => w && !SKIP_WORDS.has(w))
      .map(stem),
  );
}

// Names in the model that look like the muscle name. A proposal for a reviewer, never a match.
export function nearestNames(name, catalog, count = 3) {
  const a = tokens(name);
  if (!a.size) return [];
  const scored = [];
  for (const candidate of catalog) {
    const b = tokens(candidate);
    let shared = 0;
    for (const t of a) if (b.has(t)) shared++;
    if (!shared) continue;
    const score = shared / (a.size + b.size - shared);
    if (score >= 0.34) scored.push({ candidate, score });
  }
  scored.sort(
    (x, y) => y.score - x.score || (x.candidate < y.candidate ? -1 : 1),
  );
  return scored.slice(0, count).map((s) => s.candidate);
}

const CATEGORIES = [
  ["variant left out of the 242 (TA2 prints it in brackets)", /^\(/],
  [
    "fascia, aponeurosis, septum, tract",
    /fascia|aponeurosis|septum|tract$|^linea alba/i,
  ],
  ["bursa", /bursa/i],
  ["tendon sheath", /sheath/i],
  [
    "tendon, ligament, retinaculum, tendinous ring, tarsal plate, trochlea",
    /retinaculum|ligament|tendon|tendinous|arch$|tarsus|trochlea/i,
  ],
];
export function categoryOf(base) {
  for (const [label, re] of CATEGORIES) if (re.test(base)) return label;
  return "other (needs a person's decision)";
}

// Index of the muscle system: base name -> { l, r, u } meshes (u = no side suffix).
export function indexMuscleMeshes(meshes) {
  const index = new Map();
  for (const m of meshes) {
    if (!m.collection.startsWith("4:")) continue;
    const p = parseMeshName(m.name);
    if (p.helper) continue;
    if (!index.has(p.base)) index.set(p.base, {});
    index.get(p.base)[p.side ?? "u"] = m;
  }
  return index;
}

function meshSummary(m) {
  const e = m.evaluated;
  const p = parseMeshName(m.name);
  return {
    name: m.name,
    base: p.base,
    side: p.side,
    verts: e.verts,
    closed: e.closed,
    volumeCm3: e.volumeCm3,
  };
}

const empty = (e) =>
  !e.faces ||
  !e.verts ||
  [0, 1, 2].every(
    (i) => e.boundsMax[i] - e.boundsMin[i] < RULES.degenerateSizeM,
  );

// Judges the meshes claimed for one muscle. Returns { reasons, warnings, meshes, sizes }.
export function judgeMeshes(
  bases,
  index,
  { midline = 0, published = null } = {},
) {
  const reasons = [];
  const warnings = [];
  const meshes = [];
  const volume = { l: 0, r: 0 };
  const unmeasurable = { l: [], r: [] };
  for (const base of bases) {
    const slot = index.get(base);
    const present = ["l", "r", "u"].filter((s) => slot[s]);
    for (const s of present) {
      const m = slot[s];
      const e = m.evaluated;
      meshes.push(meshSummary(m));
      if (empty(e)) {
        reasons.push(`${m.name} is empty or has no size`);
        continue;
      }
      const where = sideOfX(centreX(e), midline);
      if (s === "l" && where === "right")
        reasons.push(`${m.name} lies on the right side`);
      if (s === "r" && where === "left")
        reasons.push(`${m.name} lies on the left side`);
      if (!e.closed)
        warnings.push(
          `${m.name} is not a closed shape, so its volume is not reliable`,
        );
      else if (e.volumeCm3 < 0)
        warnings.push(`${m.name} has its faces turned inside out`);
      if (s === "l" || s === "r") {
        if (e.closed && e.volumeCm3 > 0) volume[s] += e.volumeCm3;
        else unmeasurable[s].push(m.name);
      }
    }
    if (!present.length) reasons.push(`${base} has no mesh`);
    // A mesh without a side in its name stands in for a side only when it lies clearly on that side.
    const covered = new Set([slot.l && "l", slot.r && "r"].filter(Boolean));
    if (slot.u) {
      const e = slot.u.evaluated;
      const straddles =
        e.verts &&
        e.boundsMin[0] < midline - RULES.sideToleranceM &&
        e.boundsMax[0] > midline + RULES.sideToleranceM;
      if (!straddles) {
        const where = sideOfX(centreX(e), midline);
        reasons.push(
          `${slot.u.name} has no side in its name but lies on the ${where} side (a muscle mesh must say its side)`,
        );
        if (where === "left") covered.add("l");
        if (where === "right") covered.add("r");
      } else {
        covered.add("l").add("r");
      }
    }
    for (const [side, label] of [
      ["l", "left"],
      ["r", "right"],
    ]) {
      if (present.length && !covered.has(side))
        reasons.push(`${base} has no mesh for the ${label} side`);
    }
  }
  const sizes = [];
  if (published) {
    for (const s of ["l", "r"]) {
      const ref = published[s === "l" ? "left" : "right"];
      if (unmeasurable[s].length) {
        sizes.push({
          side: s,
          publishedCm3: ref,
          status: "not measurable",
          why: `open or inside-out: ${unmeasurable[s].join(", ")}`,
        });
        continue;
      }
      const share = volume[s] / ref;
      const undersized = share < RULES.undersizedShare;
      sizes.push({
        side: s,
        publishedCm3: ref,
        modelCm3: Math.round(volume[s] * 1000) / 1000,
        share: Math.round(share * 1000) / 1000,
        status: undersized ? "undersized" : "ok",
      });
      if (undersized)
        reasons.push(
          `${s === "l" ? "left" : "right"} volume ${volume[s].toFixed(1)} cm3 is ${(share * 100).toFixed(0)}% of the published mean ${ref} cm3 (rule: below ${RULES.undersizedShare * 100}%)`,
        );
    }
  }
  return { reasons, warnings, meshes, sizes };
}

const PLAIN = (name) =>
  name
    .toLowerCase()
    .replace(/\bmuscles?\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Checks that mapping.json is complete and honest. Returns a list of problems.
export function mappingProblems(records, index, mapping, catalogNames) {
  const problems = [];
  const ids = new Set(records.map((r) => r.id));
  for (const id of Object.keys(mapping.entries)) {
    if (!ids.has(id))
      problems.push(`mapping entry ${id} is not a muscle record`);
  }
  const claimed = new Map();
  const claim = (base, id) => {
    if (claimed.has(base))
      problems.push(
        `mesh "${base}" is claimed by ${claimed.get(base)} and ${id}`,
      );
    claimed.set(base, id);
  };
  for (const r of records) {
    const entry = mapping.entries[r.id];
    const exact = index.has(r.names.en.text);
    if (exact) {
      if (entry)
        problems.push(
          `${r.id} has an exact mesh name, so it must not have a mapping entry`,
        );
      claim(r.names.en.text, r.id);
      continue;
    }
    if (!entry) {
      problems.push(
        `${r.id} (${r.names.en.text}) has no exact mesh name and no reviewed mapping entry`,
      );
      continue;
    }
    if (!entry.reason || typeof entry.judgement !== "boolean")
      problems.push(`${r.id}: an entry needs a reason and a judgement flag`);
    if (entry.match === "parts") {
      if (!entry.meshes?.length)
        problems.push(`${r.id}: parts entry without meshes`);
      for (const base of entry.meshes ?? []) {
        if (!index.has(base))
          problems.push(`${r.id}: mesh "${base}" is not in the muscle system`);
        else claim(base, r.id);
        if (
          !entry.judgement &&
          !base.toLowerCase().includes(PLAIN(r.names.en.text))
        )
          problems.push(
            `${r.id}: "${base}" does not contain the muscle's name, so it is a judgement`,
          );
      }
    } else if (entry.match === "none") {
      if (entry.meshes?.length)
        problems.push(`${r.id}: a "none" entry cannot list meshes`);
      for (const c of entry.candidates ?? []) {
        if (!catalogNames.has(c))
          problems.push(
            `${r.id}: candidate "${c}" is not a mesh name in the model`,
          );
      }
    } else {
      problems.push(`${r.id}: unknown match kind "${entry.match}"`);
    }
  }
  return { problems, claimed };
}

export function judgeMuscles(records, facts, mapping, published, expected) {
  const index = indexMuscleMeshes(facts.meshes);
  const catalog = new Map();
  for (const m of facts.meshes)
    if (!parseMeshName(m.name).helper) catalog.set(m.name, m.collection);
  for (const [c, names] of Object.entries(facts.others))
    for (const n of names) if (!parseMeshName(n).helper) catalog.set(n, c);
  const catalogNames = new Set(
    [...catalog.keys()].map((n) => parseMeshName(n).base),
  );
  const { problems, claimed } = mappingProblems(
    records,
    index,
    mapping,
    catalogNames,
  );
  if (problems.length)
    throw new Error(
      `The mesh mapping has problems:\n- ${problems.join("\n- ")}`,
    );
  const publishedById = new Map((published.items ?? []).map((p) => [p.id, p]));
  const allBases = [
    ...new Set([...catalog.keys()].map((n) => parseMeshName(n).base)),
  ].sort();
  const muscles = records.map((r) => {
    const entry = mapping.entries[r.id];
    const exact = index.has(r.names.en.text);
    const match = exact ? "exact" : entry.match;
    const bases = exact ? [r.names.en.text] : (entry.meshes ?? []);
    const out = {
      id: r.id,
      region: r.region,
      en: r.names.en.text,
      la: r.names.la.text,
      match,
      judgement: exact ? false : entry.judgement,
      note: exact ? "" : entry.reason,
    };
    if (!bases.length) {
      return {
        ...out,
        status: "missing",
        reasons: [],
        warnings: [],
        meshes: [],
        sizes: [],
        nearest: nearestNames(r.names.en.text, allBases),
        candidates: entry.candidates ?? [],
      };
    }
    const j = judgeMeshes(bases, index, {
      midline: facts.header.reference.midlineX,
      published: publishedById.get(r.id),
    });
    const reasons = [...j.reasons];
    if (entry?.incomplete) reasons.push(`incomplete: ${entry.incomplete}`);
    return {
      ...out,
      status: reasons.length ? "wrong" : "present",
      reasons,
      warnings: j.warnings,
      meshes: j.meshes,
      sizes: j.sizes,
    };
  });
  const unclaimed = [];
  for (const [base] of index)
    if (!claimed.has(base))
      unclaimed.push({
        base,
        category: categoryOf(base),
        sides: ["l", "r", "u"].filter((s) => index.get(base)[s]).join(""),
      });
  unclaimed.sort((a, b) => (a.base < b.base ? -1 : 1));
  const other = unclaimed.filter((u) => u.category.startsWith("other"));
  const noted = new Set(Object.keys(mapping.unclaimedNotes ?? {}));
  const unreviewed = other.filter((u) => !noted.has(u.base));
  if (unreviewed.length)
    throw new Error(
      `Meshes in the muscle system that no muscle claims and nobody has looked at:\n- ${unreviewed.map((u) => u.base).join("\n- ")}`,
    );
  for (const u of unclaimed) u.note = mapping.unclaimedNotes?.[u.base] ?? "";
  return { muscles, unclaimed, index, expected };
}

// The attachment areas ("2: Muscular insertions") that lie on the other side of the body from their name.
export function checkAttachmentSides(facts) {
  const midline = facts.header.reference.midlineX;
  const wrong = [];
  const nearMidline = [];
  let checked = 0;
  const byGroup = new Map();
  const unparsed = [];
  const boxes = new Map();
  for (const m of facts.meshes) {
    if (!m.collection.startsWith("2:")) continue;
    const p = parseAreaName(m.name);
    if (!p) {
      unparsed.push(m.name);
      continue;
    }
    const e = m.evaluated;
    if (!e.verts) continue;
    checked++;
    boxes.set(m.name, e);
    const x = centreX(e);
    const where = sideOfX(x, midline);
    const row = {
      name: m.name,
      group: p.group,
      named: p.side === "l" ? "left" : "right",
      xCm: Math.round((x - midline) * 1000) / 10,
      where,
    };
    if (!byGroup.has(p.group)) byGroup.set(p.group, {});
    byGroup.get(p.group)[p.side] = row;
    if (where === "midline") nearMidline.push(row);
    else if (where !== row.named) wrong.push(row);
  }
  const wrongNames = new Set(wrong.map((w) => w.name));
  const swappedPairs = [];
  const single = [];
  for (const [group, sides] of [...byGroup].sort((a, b) =>
    a[0] < b[0] ? -1 : 1,
  )) {
    const { l, r } = sides;
    if (l && r && wrongNames.has(l.name) && wrongNames.has(r.name)) {
      swappedPairs.push({ group, left: l, right: r });
      continue;
    }
    for (const [row, partner] of [
      [l, r],
      [r, l],
    ]) {
      if (!row || !wrongNames.has(row.name)) continue;
      single.push({
        ...row,
        partner: partner ? "its partner is on its own side" : "no partner",
      });
    }
  }
  wrong.sort((a, b) => (a.name < b.name ? -1 : 1));
  nearMidline.sort((a, b) => (a.name < b.name ? -1 : 1));
  const wholeBoxWrong = wrong.filter((w) => {
    const e = boxes.get(w.name);
    return w.named === "left"
      ? e.boundsMax[0] < midline
      : e.boundsMin[0] > midline;
  }).length;
  return {
    checked,
    unparsed,
    wrong,
    wholeBoxWrong,
    swappedPairs,
    single,
    nearMidline,
  };
}

// Counts of status and match kinds, overall and per region.
export function totals(muscles, regionOrder) {
  const by = (list) => ({
    present: list.filter((m) => m.status === "present").length,
    missing: list.filter((m) => m.status === "missing").length,
    wrong: list.filter((m) => m.status === "wrong").length,
  });
  const regions = {};
  for (const region of regionOrder)
    regions[region] = {
      total: muscles.filter((m) => m.region === region).length,
      ...by(muscles.filter((m) => m.region === region)),
    };
  return {
    total: muscles.length,
    ...by(muscles),
    match: {
      exact: muscles.filter((m) => m.match === "exact").length,
      parts: muscles.filter((m) => m.match === "parts").length,
      none: muscles.filter((m) => m.match === "none").length,
    },
    regions,
  };
}

const sameSet = (a, b) =>
  a.length === b.length && a.every((x) => b.includes(x));
const sorted = (list) => [...list].sort();

// The comparison of what the research expected with what the model contains.
export function compareWithResearch({
  judged,
  totals: t,
  attachments,
  facts,
  research,
}) {
  const rows = [];
  const add = (item, expected, measured, verdict, evidence) =>
    rows.push({ item, expected, measured, verdict, evidence });
  const verdict = (ok) => (ok ? "confirmed" : "corrected");
  const counts = facts.header.counts;
  const muscleMeshes = facts.meshes.filter((m) =>
    m.collection.startsWith("4:"),
  );
  const skin = muscleMeshes.filter((m) =>
    m.modifiers.some((x) => x.startsWith("SKIN")),
  ).length;
  const exp = research.collections;
  const c4 = counts["4: Muscular system"];
  const c2 = counts["2: Muscular insertions"];
  add(
    "Mesh objects in 4: Muscular system",
    exp["4: Muscular system"].meshObjects,
    c4.meshObjects,
    verdict(c4.meshObjects === exp["4: Muscular system"].meshObjects),
    "counted from the file",
  );
  add(
    "... of them without modifiers",
    exp["4: Muscular system"].withoutModifiers,
    c4.withoutModifiers,
    verdict(c4.withoutModifiers === exp["4: Muscular system"].withoutModifiers),
    "counted from the file",
  );
  add(
    "... of them with a Skin modifier",
    exp["4: Muscular system"].skinModifier,
    skin,
    verdict(skin === exp["4: Muscular system"].skinModifier),
    "counted from the file",
  );
  add(
    "Mesh objects in 2: Muscular insertions",
    exp["2: Muscular insertions"].meshObjects,
    c2.meshObjects,
    verdict(c2.meshObjects === exp["2: Muscular insertions"].meshObjects),
    "counted from the file",
  );
  add(
    "Muscles with a mesh of exactly their name",
    research.exactNames,
    t.match.exact,
    verdict(t.match.exact === research.exactNames),
    "exact English name of the record equals a mesh name (.l, .r or no suffix); .g and .j helper objects do not count",
  );
  add(
    "Muscles present only as parts",
    research.partsOnly,
    t.match.parts,
    verdict(t.match.parts === research.partsOnly),
    "reviewed mapping entries of kind 'parts'",
  );
  const none = judged.filter((m) => m.match === "none").map((m) => m.id);
  const expectedNone = research.noMesh.ids;
  const lost = sorted(none.filter((i) => !expectedNone.includes(i)));
  const found = sorted(expectedNone.filter((i) => !none.includes(i)));
  add(
    "Muscles with no mesh",
    research.noMesh.count,
    none.length,
    verdict(sameSet(none, expectedNone)),
    sameSet(none, expectedNone)
      ? `the same 39 ids as research 05 section 3.3`
      : `not in the research list: ${lost.join(", ") || "none"}; in the research list but found: ${found.join(", ") || "none"}`,
  );
  const under = research.undersized.ids.map((id) =>
    judged.find((m) => m.id === id),
  );
  const underOk = under.every(
    (m) => m.sizes.length && m.sizes.every((z) => z.status === "undersized"),
  );
  const modelSum = (m) => {
    const l = m.sizes.find((z) => z.side === "l");
    return l?.modelCm3;
  };
  add(
    "Undersized chewing muscles",
    3,
    under.filter(
      (m) => m.sizes.length && m.sizes.every((z) => z.status === "undersized"),
    ).length,
    verdict(underOk),
    under
      .map(
        (m) =>
          `${m.en}: ${modelSum(m)} cm3 per side (research said ${research.undersized.modelVolumeCm3PerSide[m.id]})`,
      )
      .join("; "),
  );
  const names = attachments.wrong.map((w) => w.name);
  const expectedNames = research.wrongSideAreas.names;
  const extra = sorted(names.filter((n) => !expectedNames.includes(n)));
  const missed = sorted(expectedNames.filter((n) => !names.includes(n)));
  add(
    "Attachment areas on the wrong side",
    research.wrongSideAreas.count,
    names.length,
    verdict(sameSet(names, expectedNames)),
    sameSet(names, expectedNames)
      ? "the same 52 names as issue 20"
      : `found here but not in issue 20: ${extra.join(", ") || "none"}; in issue 20 but not found here: ${missed.join(", ") || "none"}`,
  );
  add(
    "... of them in swapped left/right pairs",
    research.wrongSideAreas.swappedPairs,
    attachments.swappedPairs.length,
    verdict(
      attachments.swappedPairs.length === research.wrongSideAreas.swappedPairs,
    ),
    "pairs where both areas lie on the other side",
  );
  add(
    "... of them named left, on the right, with no right-side partner",
    research.wrongSideAreas.leftNamedOnRightWithoutPartner,
    attachments.single.length,
    verdict(
      attachments.single.length ===
        research.wrongSideAreas.leftNamedOnRightWithoutPartner,
    ),
    "wrong areas that are not part of a swapped pair",
  );
  return rows;
}

export function modifierCounts(facts) {
  const out = {};
  for (const m of facts.meshes) {
    const key = `${m.collection.split(":")[0]}: ${m.modifiers.length ? m.modifiers.map((x) => x.split(":")[0]).join("+") : "none"}`;
    out[key] = (out[key] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(out).sort());
}

export function buildReport({
  records,
  regionOrder,
  facts,
  mapping,
  published,
  research,
}) {
  const { muscles, unclaimed } = judgeMuscles(
    records,
    facts,
    mapping,
    published,
  );
  const t = totals(muscles, regionOrder);
  const attachments = checkAttachmentSides(facts);
  const comparison = compareWithResearch({
    judged: muscles,
    totals: t,
    attachments,
    facts,
    research,
  });
  const measured = muscles.filter((m) =>
    m.sizes.some((z) => z.status !== "not measurable"),
  );
  return {
    schema: 1,
    model: {
      source: facts.header.source,
      scene: facts.header.scene,
      counts: facts.header.counts,
      modifiers: modifierCounts(facts),
      reference: facts.header.reference,
    },
    rules: {
      ...RULES,
      publishedSource: published.source,
      publishedRule: published.rule,
    },
    totals: t,
    comparison,
    muscles,
    sizeChecked: measured.map((m) => m.id),
    attachments,
    unclaimed,
  };
}
