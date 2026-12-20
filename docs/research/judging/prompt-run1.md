You are an independent judge. Decide which learning strategy is the most efficient for the app below. Work only from this document and your own expertise. Do not read files, run commands or browse.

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
### Retrieval practice and spacing

- Participants learned sets of skeletal muscle anatomy under five schedules, each lasting exactly 24 minutes. Free-recall scores a week later were: [A] https://europepmc.org/article/MED/27860396

| Schedule | Recall score (as reported) |
|---|---|
| Study + retrieve, three days across a week | 33.88 ± 3.48 |
| Study only, three days across a week | 24.72 ± 3.12 |
| Study + retrieve, two days | 20.72 ± 2.94 |
| Study only, two days | 15.51 ± 2.48 |
| Study + retrieve, one day | 12.86 ± 2.05 |

  Spacing mattered at least as much as retrieval: spaced reading beat massed retrieval. The study measured recall of text facts, not identification in 3D.
- A meta-analysis of spaced repetition in medical education pooled 13 studies and 21,415 learners: SMD 0.78 (95% CI 0.56–0.99). Heterogeneity and bias results were not visible in the abstract. [A] https://europepmc.org/article/MED/41601436
- A 2026 systematic review (21 studies, no pooling) found mostly positive controlled studies, but mixed observational results, most at serious risk of bias. [A] https://europepmc.org/article/MED/42866698
- **Anki specifically is less certain.** A review of 11 studies found consistent links with USMLE Step 1 scores, but mixed results for course exams. The evidence is largely observational. [A] https://europepmc.org/article/MED/42183420 In a 45-student anatomy and physiology course, exam scores did not differ significantly by Anki intensity. [F, as reported in the same review] https://pmc.ncbi.nlm.nih.gov/articles/PMC13197492/
- In residents, repeated testing with feedback beat repeated study at six months (39% vs 26%). The topics were neurological, not anatomical. [A] https://europepmc.org/article/MED/19930508
- In a 248-student gross anatomy course, frequent quiz participants scored higher on matched **innervation** questions (75.8% vs 62.3%). Groups were self-selected, so motivation may explain this. [F] https://pmc.ncbi.nlm.nih.gov/articles/PMC8368804/
- Producing an answer gives larger testing benefits than recognising one. [A] https://europepmc.org/article/MED/25150680

### Interleaving

- Meta-analysis of 59 studies: overall g = 0.42, and g = 0.67 for paintings. For **words**, blocking was better (g = −0.39). The benefit grows when categories look alike. [A] https://europepmc.org/article/MED/31556629
- No interleaving trial in anatomy was found.

### 3D versus 2D

- Meta-analysis of 36 studies: d = 0.30 for factual knowledge (95% CI 0.02–0.62) and d = 0.50 for spatial knowledge (95% CI 0.20–0.80). [A] https://europepmc.org/article/MED/25557582 *Some later papers quote these two numbers the wrong way round.*
- VR, 15 RCTs: SMD 0.53 (95% CI 0.09–0.97), I² = 87.8%. [A] https://europepmc.org/article/MED/32334594
- VR and AR, 24 RCTs: VR 0.58 (95% CI 0.22–0.95); **AR −0.02 (95% CI −0.39 to 0.34)**. [A] https://europepmc.org/article/MED/39300601
- Immersive VR and AR, 27 studies: SMD 0.40 overall, 0.52 as a **supplement**, 0.32 against textbooks and atlases. [A] https://europepmc.org/article/MED/38344900
- An earlier AR meta-analysis found no overall difference, and a disadvantage against 2D teaching (−5.7 percentage points). It pooled only five papers. [A] https://europepmc.org/article/MED/34315955
- In a neuroanatomy RCT, the immersive VR advantage was gone after four weeks. [A] https://europepmc.org/article/MED/40524142

### Spatial ability and control of the view

- **Rotation can hurt.** In a randomised trial of brain surface anatomy, programme-controlled key views scored best (57.7%) and programme-controlled multiple views worst (42.2%). Low-spatial-ability learners scored an estimated 20% lower after multiple views. Participants were psychology students. [A] https://europepmc.org/article/MED/17470079
- **Rotation can help.** In 146 medical students, self-directed viewing from several angles improved spatial learning. [A] https://europepmc.org/article/MED/11211004
- In a small lower-limb RCT (n = 58), overall scores did not differ between stereoscopic AR, a monoscopic desktop 3D model and a 2D atlas. Among low-spatial students, the desktop model scored lowest (33.4% vs 49.2% for stereo AR; the 2D group scored 46.4%). [A] https://europepmc.org/article/MED/31887792

### Stereoscopic versus monoscopic

- Meta-analysis of 13 RCTs: interactive stereo beat interactive mono (ES 0.53, 95% CI 0.26–0.80) and 2D images (ES 0.45, 95% CI 0.10–0.81). Non-interactive stereo showed no benefit. In three of the studies that measured it, low-spatial learners gained more from stereo. [F] https://pmc.ncbi.nlm.nih.gov/articles/PMC7984401/
- A later RCT (n = 66, lower limb) found **no** difference: written test 47.9% vs 49.1%, specimen test 43.0% vs 46.3%. [A] https://europepmc.org/article/MED/34894205

### Dissection, prosection and models

- Meta-analysis of 27 studies and 7,731 participants: SMD −0.03 (95% CI −0.16 to 0.10). Dissection was equivalent to prosection, digital media, models and hybrids for **short-term knowledge**. [A] https://europepmc.org/article/MED/28612403 This says nothing about professionalism, variation or manual skill.

### Drawing

- **Positive:** 416 students in Damascus were randomised. Drawing before or after dissection improved scores at 1 and 7 weeks compared with no drawing. The abstract gives no effect size. [A] https://europepmc.org/article/MED/26775609
- **Null:** tablet drawing, paper drawing and written summaries did not differ, immediately or after 4–6 weeks. Quality of execution correlated with results. [A] https://europepmc.org/article/MED/36453083
- **Null outside anatomy:** drawing did not beat passive viewing of animations, while written summaries did (d = 0.48 and 0.54). [A] https://europepmc.org/article/MED/39286556
- **Scaffolds help drawing:** tracing templates beat drawing from memory in a 60-student crossover, with a smaller gap after a week. The outcome was drawing quality, not a knowledge test. [A] https://europepmc.org/article/MED/42947185

### Body painting

- Hand anatomy, 96 students: no significant difference immediately or at one month. The painting group had 20 minutes to paint, against one hour of reading for controls, so time was not equal. [F] https://pmc.ncbi.nlm.nih.gov/articles/PMC4779329/
- Within-subject study: painting (85%) and temporary tattoos (84%) beat control regions (78%) on immediate quizzes. Tattoos took less time. [A] https://europepmc.org/article/MED/42639851
- Painting did not improve palpation accuracy in a 38-student RCT. [A] https://europepmc.org/article/MED/37930272

### Mnemonics

- The method of loci has a large effect on immediate serial recall (d = 0.88, 95% CI 0.47–1.25), but the evidence is rated low to very low quality. [A] https://europepmc.org/article/MED/40457944
- No controlled trial of mnemonics for muscle attachments or innervation was found.

### Grouping by compartment, innervation or function

- Teaching guides organise limbs by compartment because the muscles share function and nerve supply. [S] https://www.lumen.luc.edu/lumen/meded/grossanatomy/dissector/labs/ue/ax_arm/objective_arm.html
- Concept maps, which make such links explicit, gave higher post-test scores and lower cognitive load than textbook study after three days. Group sizes and effect size were not visible. [A] https://europepmc.org/article/MED/39758492
- Direct evidence for muscles: **none found**.

### Clinical cases

- Meta-analysis of 11 RCTs (n = 1,600): case-based learning beat lectures on theory scores (SMD 0.93, 95% CI 0.60–1.26). I² was above 80% and certainty was low to very low. The comparison is with lectures, not with retrieval practice. [A] https://europepmc.org/article/MED/43123652
- For four musculoskeletal conditions, integrated causal explanations led to better diagnosis than separated facts. **Adding self-explanation prompts did not help.** [A] https://europepmc.org/article/MED/28013426

### Latin and terminology

- After a course that taught Latin and Greek roots, US students knew more etymology and *said* it helped them learn anatomy. There was no control group for anatomy scores. [A] https://europepmc.org/article/MED/16617443
- In Korea (399 students), jigsaws, retrieval and cumulative quizzes improved English anatomy-term performance. The effects of each part cannot be separated. [A] https://europepmc.org/article/MED/32966702
- No trial of Latin-first against native-language-first teaching was found. **Gap.**

### Limits that apply to everything above

- Outcomes are mostly short-term knowledge tests. Few studies test identification weeks later.
- Many studies are small, single-site and compare a new method with a lecture. Novelty and extra study time are common confounders.
- No study tested a free, self-directed, trilingual web app covering all muscles.

# Strategies
## S33

**Idea:** work through one region from skin to bone, as in a dissection room.

**Loop**
1. Choose a region and a standard view.
2. Predict what lies under the current layer.
3. Remove the layer and identify each exposed muscle.
4. Trace its attachments and neighbouring nerves and vessels.
5. Rebuild the region from deep to superficial from memory.

**20-minute session:** 2 min orientation; 10 min layer-by-layer removal; 6 min rebuild from memory; 2 min recap of missed structures.

**Evidence:** 3D shows its larger pooled effect on spatial knowledge. Digital media matched dissection for short-term knowledge. Prediction and rebuilding add retrieval.

**Weaknesses**
- Exploration can become passive.
- Free rotation may disadvantage low-spatial learners.
- No built-in long-term review.
- The closest trial of a desktop 3D model found no advantage over an atlas.

**Needs from the 3D model:** clean layers, correct depth order, nerves, vessels, fascia, good mobile performance.
**Needs from content:** layer order and relations for every region.
**Build cost:** L

## S75

**Idea:** a scheduler decides what to study. The 3D model is the question and the answer.

**Loop**
1. Meet 3–5 new muscles in a short guided view.
2. Recall each one before seeing the answer: name, then origin, insertion, nerve, artery and action as separate prompts.
3. Get immediate feedback on the model.
4. The scheduler sets the next review for each *fact*, not each muscle.
5. Return when reviews are due. New material unlocks when the review load allows.

**20-minute session:** 10 min due reviews; 6 min new muscles; 3 min retry of errors; 1 min forecast of the next reviews.

**Evidence:** muscle-specific schedule study, spaced-repetition meta-analysis, and studies of producing versus recognising answers.

**Weaknesses**
- Can fragment knowledge into isolated facts.
- Review load is heavy: about 240 muscles with 6 facts each is roughly 1,400 items.
- Depends on returning often; missed days create a backlog.
- Evidence for real-world Anki use is mostly observational.

**Needs from the 3D model:** isolate, highlight, fixed camera per card, origin and insertion areas.
**Needs from content:** atomic, unambiguous facts; accepted synonyms in three languages.
**Build cost:** M

## S70

**Idea:** practise the practical exam from day one, and let mistakes choose what to study.

**Loop**
1. Run a timed circuit of tagged stations, such as "name this", "nerve supply?" or "action?".
2. Type or say the answer, with no options shown.
3. Review every miss next to its most similar muscle.
4. Repair the weak group with a short focused drill.
5. Re-run a mixed circuit with new angles and tags.

**20-minute session:** 8 min circuit (about 16 stations); 7 min error review with look-alikes; 5 min second circuit.

**Evidence:** matches real exams (74% of UK and Irish schools and about 78% of US schools use practical exams). Combines retrieval with interleaving of similar visual items.

**Weaknesses**
- Hard and discouraging for beginners; needs an entry ramp.
- Trains recognition more than explanation.
- A clean model differs from a real specimen, so transfer is unproven.
- No anatomy-specific interleaving trial was found.

**Needs from the 3D model:** pins, controlled camera angles, partial occlusion, cross-sections if possible.
**Needs from content:** a large question bank and a map of commonly confused muscles.
**Build cost:** M

## S90

**Idea:** the learner constructs each muscle instead of looking at it.

**Loop**
1. Start from bare bones.
2. Mark the origin and insertion from memory.
3. Draw or stretch the muscle between them and predict its action from the line of pull.
4. Compare with the correct overlay and receive a score for placement.
5. Redraw the group later with fewer guides.

**20-minute session:** 3 min study of the group; 12 min building 4–6 muscles; 5 min unguided redraw.

**Evidence:** one large randomised study favoured drawing, another found no difference, and quality of execution mattered. Templates improve drawing.

**Weaknesses**
- Slow for whole-body coverage.
- Awkward on phones and for users with motor impairments.
- Automatic scoring may punish correct but unusual drawings.
- Gives little for nerve and blood supply.

**Needs from the 3D model:** accurate attachment areas on bones, surface drawing, overlay comparison.
**Needs from content:** attachment maps for every muscle, which open models may lack (unverified).
**Build cost:** L

## S88

**Idea:** the Latin name is the entry point. Students learn word parts, then predict the muscle.

**Loop**
1. Learn a few word parts, such as *flexor*, *digitorum*, *profundus*.
2. Decode a new muscle name and predict its place, shape or action.
3. Find it on the model to check the prediction.
4. Match the Latin, Russian and English names.
5. Produce the name from the highlighted muscle, then complete its facts.

**20-minute session:** 4 min word parts; 8 min decode and find; 5 min three-language matching; 3 min naming without help.

**Evidence:** students value etymology, and retrieval improved terminology performance. Fits the Latin requirement seen in the Russian programme.

**Weaknesses**
- Many names say little about nerve, blood supply or exact attachments.
- Some names mislead or are only historical.
- Less relevant where Latin is not examined.
- No evidence of better anatomy results.

**Needs from the 3D model:** select, highlight, label.
**Needs from content:** word parts for every name, plus checked TA2, Russian and English equivalents.
**Build cost:** S

## S22

**Idea:** start from a patient and work back to the anatomy.

**Loop**
1. Read a short case, such as a weak movement, injury or abnormal gait.
2. Commit to the muscle, nerve or level involved.
3. Test the idea on the model by removing a muscle or nerve and watching the lost movement.
4. Read a causal explanation that links anatomy to the sign.
5. Finish with the anatomy facts and a similar but different case.

**20-minute session:** two cases of about 8 min each; 4 min recall of the muscles involved.

**Evidence:** case-based learning beat lectures in a meta-analysis, with low certainty. Integrated causal explanations helped musculoskeletal diagnosis.

**Weaknesses**
- Hard for students who do not yet know the basics.
- Many small muscles have no useful case, so whole-body coverage is uneven.
- Clinical content needs expert review and carries the greatest risk if wrong.
- Slow: few muscles per session.

**Needs from the 3D model:** movement or before-and-after poses, nerve lesions, surface landmarks.
**Needs from content:** reviewed cases in two languages with references.
**Build cost:** L

## S67

**Idea:** learn the rule for a group first, then only the exceptions.

**Loop**
1. Meet a group, such as the anterior forearm, and its shared nerve, artery and action.
2. Predict the facts for each member from the rule.
3. Mark the exceptions, such as muscles with a different or double nerve supply.
4. Complete a blank map linking muscles, nerves, vessels and movements.
5. Test the rule in reverse: "this nerve is cut; what is lost?"

**20-minute session:** 4 min group rule; 6 min predictions; 4 min exceptions; 6 min blank map and reverse questions.

**Evidence:** standard teaching practice. Indirect support from concept maps and from integrated causal teaching. No direct trial for muscles.

**Weaknesses**
- The central claim is untested.
- Works well for limbs, less well for face, back, larynx and pelvic floor.
- Rules can hide important exceptions.
- Weak on visual identification unless added.

**Needs from the 3D model:** colour by nerve, compartment or action; group selection; nerve paths are helpful.
**Needs from content:** rules and exceptions per group, with a source for disputed innervation.
**Build cost:** M
