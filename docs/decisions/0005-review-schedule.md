# 0005. Review schedule: a small rule of our own, with FSRS kept as the upgrade

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [research on spacing](../research/01-learning-strategies.md), [learning strategy](0001-learning-strategy.md), [spec](../specs/11-review-schedule.md)

## Decision

- **Our own interval rule, no library.** About 150 lines of TypeScript in `src/lib/schedule/`, pure functions, no dependency, no licence to carry. Intervals grow after right answers, shrink after wrong ones, and have a ceiling of 180 days.
- **We write the load control ourselves in either case.** The daily cap, the pause of new muscles, the order after a break and the forecast are not part of any scheduling library.
- **FSRS stays the upgrade path.** The saved state has a version number. Move to FSRS when real learners' answers exist, see "What would change this".

## Why a rule of our own, from what was opened

| | ts-fsrs 6.0.1 | Our rule |
| --- | --- | --- |
| Licence | MIT. Its one dependency, `@open-spaced-repetition/srs-kit` 1.0.1, is BSD-3-Clause (both `LICENSE` files in the npm tarballs) | None needed |
| Adds to the page | 60.1 kB minified, 16.7 kB gzip, for a bundle of the default scheduler with every model it imports (measured with esbuild on the two tarballs, in a scratch folder). A build with one model would be smaller; we did not measure it | 0 |
| Install scripts | None defined in its `package.json` | n/a |
| Needs training data | No. It uses default parameters. The ABC of FSRS page says they were fitted on several hundred million reviews from about 10,000 Anki users | No |
| Deterministic | Fuzzing is optional (`enableFuzz`), so it can be switched off. We did not test it, and its README does not use the word "deterministic" | Yes, tested |
| Maintenance | npm `latest` is 6.0.1. It needs Node 24 or newer. The repository has 521 commits, and its releases page was empty when opened. We did not find a release date | Ours |
| Fit to our data | Its defaults describe Anki cards in general. Nothing we opened tests them on anatomy facts, or on our four grades | Chosen by us, also untested on learners |
| Fit to our state | The default scheduler is asynchronous and works on `Date` objects. We would have to convert it to whole days and plain JSON | Plain JSON already |

Sources opened: the [ts-fsrs repository](https://github.com/open-spaced-repetition/ts-fsrs), its [npm record](https://registry.npmjs.org/ts-fsrs/latest) and the two tarballs from `npm pack`, the [ABC of FSRS](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS) and the [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark).

What the evidence says and does not say:

- Spacing matters. In the one muscle-anatomy study in our research, three spaced days beat one massed day more than twofold a week later, with equal study time ([research](../research/01-learning-strategies.md), section "Retrieval practice and spacing"). A pooled review of spaced repetition in medical education found SMD 0.78 (95% CI 0.56 to 0.99). That supports a spaced schedule. It does not say which one.
- The srs-benchmark ranks FSRS versions against others on 10,000 Anki users. FSRS-6 has log loss 0.3460, and FSRS-7 with default parameters 0.3620. Its tables do not include SM-2, so they do not show how much better FSRS is than a plain rule like ours. The ABC page claims about 20 to 30% fewer reviews than SM-2 for the same retention and says the figure comes from very old simulations.
- So FSRS probably predicts forgetting better than our rule on Anki-style data. For the first version that gain is unproven for us and costs a dependency, an adapter and about 17 kB. Before real answers exist, we cannot tune FSRS or check our rule, so we take the smaller thing.

The growth factor (2.2), the share kept after a mistake (0.4) and the first intervals are our choices, not taken from a source. They are plain constants in one file.

## Decisions

### Grades

`right`, `nearly`, `wrong`, `unknown` (the "I don't know" button). A learner who says "I don't know" did not guess, so the item restarts at one day. A wrong answer shows a partly held memory, so the interval is cut to 40% and not to one day. `nearly` is not a lapse and grows the interval by 20%, so spelling slips do not punish a learner who knows the fact. Issue 12 decides when an answer is `nearly`.

### Same session

A missed item returns once, in the error correction phase of decision 0001, at most 12 items (2 minutes at 10 seconds). A right answer there changes nothing, because the item was just shown. A second miss makes it due tomorrow with interval 1. Items beyond 12 are already due tomorrow or later, so nothing is lost.

### Time, days, bad input

- The caller passes the time and the offset from UTC. A day begins at 04:00 local time. The state keeps whole day numbers only, so changing time zone moves a day by at most one.
- An invalid time, offset, day, grade or item ID throws `RangeError` and changes nothing. A damaged saved state is refused by `parseState`.
- If the clock goes back, a review is dated no earlier than the item's last review, so intervals stay at least one day. An item may then look not yet due until the real date catches up.
- Longest interval: 180 days, so every item is asked at least twice a year and the 180-day simulation covers one cycle. This is our choice. A learner who sits an exam in a year may want it shorter, and issue 15 can let them.
- A late right answer grows from the days passed, at most twice the interval, so one very late answer does not push an item out for a year.

### After a break of a week, a month or an exam period

Nothing is reset or deleted. Each day shows at most 48 due items, the most forgotten first. New muscles stay paused until at most 24 items are due. After a very long break the pile takes about `pile / 48` days to clear. The session builder reports the backlog count so a later screen can tell the learner how long that is.

## The numbers, and where they come from

All are in `src/lib/schedule/constants.ts`. The session plan is from decision 0001: 8 minutes of due reviews, 6 minutes of new muscles, 2 minutes of error correction. The two times per item are our estimates and have not been measured.

| Constant | Value | Calculation |
| --- | --- | --- |
| `REVIEW_CAP` | 48 | 8 min = 480 s, at 10 s per review |
| `NEW_CAP` | 18 | 6 min = 360 s, at 20 s per new item (one more look, with feedback). 18 items is three muscles of six facts |
| `CORRECTION_CAP` | 12 | 2 min = 120 s, at 10 s |
| `NEW_PAUSE_ABOVE` | 24 | Half of `REVIEW_CAP`. New items start only when at most half a day of reviews is due, so tomorrow is not already full. In the daily 90% run the largest pile was 114 at 48, 83 at 24 and 67 at 12 but only 810 of 1,440 items were introduced in 180 days (1,062 at 24) |
| `MAX_INTERVAL_DAYS` | 180 | See above |
| `GROWTH` | 2.2 | Intervals after right answers from a new item: 2, 4, 9, 20, 44, 97, 180 days |
| `LAPSE_KEEP` | 0.4 | A 40-day item returns after 16 days |
| `NEARLY_GROWTH` | 1.2 | |
| `FIRST_RIGHT_DAYS`, `AFTER_SHORT_DAYS` | 2, 3 | Our choice: the first right answer returns after two days, a wrong or partial one after one |
| `LATE_LIMIT` | 2 | |
| `FORECAST_DAYS` | 7 | |

A full day, with a pile, is 48 reviews + 18 new + 12 corrections = 78 items, which is the 16 minutes of work in the plan (the 3-minute spotter stations of issue 14 and the 1-minute forecast are not counted).

## Simulation

`node src/lib/schedule/simulate.ts` runs 240 muscles with 6 facts each (1,440 items) for 180 days with fixed random numbers (seed 7). The learner answers right with a fixed chance whatever the interval, and 20% of misses are "I don't know". That is not a memory model: it shows the load the rule produces under a steady error rate. The week away is days 60 to 66, the month away days 60 to 89.

| Pattern | Correct | Peak reviews in a day | Median reviews (days studied) | Peak items of all kinds | Largest pile due | Days after the break until the pile fits one day | Days until new items resume | Items introduced in 180 days |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Every day | 70% | 48 | 31 | 60 | 67 | 0 | 0 | 558 |
| Every day | 90% | 48 | 32 | 60 | 83 | 0 | 0 | 1,062 |
| Week away | 70% | 48 | 31 | 60 | 149 | 5 | 6 | 576 |
| Week away | 90% | 48 | 33 | 57 | 164 | 4 | 5 | 1,026 |
| Month away | 70% | 48 | 32.5 | 60 | 282 | 8 | 10 | 558 |
| Month away | 90% | 48 | 29 | 56 | 378 | 10 | 10 | 954 |

The peak never passes 48, however large the pile. The pile on return is large because the learner has also been introducing new items before the break. After a month away at 90% correct, new items return after 10 days.

## Consequences the owner should know

- **Full coverage takes more than 180 days.** At the 8-minute cap and 90% correct, the simulated learner meets about 1,060 of 1,440 items in six months, and at 70% about 560. The cap, not the learner's wish, sets the pace. Raising `REVIEW_CAP` or lengthening the session is a product decision.
- **The simulation is not evidence about learners.** A flat chance of a right answer ignores forgetting. The first real check is the retention of our learners, which needs the export of issue 15.
- **Stale items are asked in order of how late they are for their interval,** not in order of muscle, so a day after a break may mix regions.

## What would change this

Move to FSRS through ts-fsrs, or another proven library, if exported answers from real learners show that items answered right after our interval are forgotten more often than about one in five, or if the daily load stays at the cap while learners report that they are not progressing. The state `version` field exists for that migration. Check the licence and size again at that time, because ts-fsrs 6 was a recent release when opened.
