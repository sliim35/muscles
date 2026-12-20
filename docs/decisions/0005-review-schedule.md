# 0005. Review schedule: FSRS for the intervals, our own code for the daily load

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [research on spacing](../research/01-learning-strategies.md), [learning strategy](0001-learning-strategy.md), [spec](../specs/11-review-schedule.md)

## Decision

- **Intervals: FSRS-6 with its default parameters, through the `ts-fsrs` package, pinned at 6.0.1.** No fuzzing, no learning steps, no training. It is called with plain numbers (days), so the saved state is plain JSON.
- **Daily load: our own code around it.** The cap on reviews, the pause of new muscles, the order after a break, the fair share for the longest-waiting items, the forecast and the record of what was done today are not part of the library.
- **Target retention 90%.** See "Retention".
- **A first version of our own rule was written and rejected** (it is in the history of this branch). The review showed that its grade rules were where most defects came from: they had no source, and one rewarded a wrong guess over an honest "I don't know". FSRS replaces them with a published model, and what is left of ours is the part no library offers.

## What was opened

| | |
| --- | --- |
| Package | `ts-fsrs` 6.0.1, MIT (`LICENSE`, copyright 2026 Open Spaced Repetition). Released 22 November, per its [release page](https://github.com/open-spaced-repetition/ts-fsrs/releases/tag/v6.0.1), which shows no year |
| Dependency | `@open-spaced-repetition/srs-kit` 1.0.1, BSD-3-Clause (its `LICENSE`). Both are recorded here. A page that ships the code must also show both licence texts, which is an open item for the credits page |
| Install scripts | None in either `package.json`. `pnpm-workspace.yaml` is unchanged and still blocks them |
| Node | `>=24`, as ours |
| Training data | Not needed. The [ABC of FSRS](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS) says the default parameters were fitted on several hundred million reviews from about 10,000 Anki users, and that 70% to 97% retention targets are reasonable, with more reviews for a higher one |
| Deterministic | Yes without fuzzing, which is an optional middleware we do not add. A test runs the same answers twice and compares the saved state |
| Synchronous | `DefaultScheduler()` is asynchronous only in its set-up. We build the scheduler from `defineScheduler` and `create`, which is synchronous, and `review` is synchronous in either way. Pure functions stay pure |
| Plain JSON | The library's card with the numeric clock is `stability`, `difficulty` and a few labels. We keep the first two |
| Time | The numeric clock of the library ignores dates stored in the card, and takes the time as "days since the last review". We pass exactly that, from our own whole day numbers |
| Maintenance | A young major version. It is isolated in `src/lib/schedule/fsrs.ts`, the one file that imports it |

### Size

Measured with esbuild on the scheduler entry (our code and the library, minified, browser, tree-shaken): 40.7 kB, **13.3 kB gzip** (12.1 kB brotli). The library part is about 33 kB of that. Nothing in the site imports the scheduler yet, so the build does not contain it. Measure again with the site's own bundler when the first screen imports it. The first version's rule was 0 kB.

### What the evidence says and does not say

- Spacing matters. In the one muscle-anatomy study in our research, three spaced days beat one massed day more than twofold a week later ([research](../research/01-learning-strategies.md), "Retrieval practice and spacing"). A pooled review found SMD 0.78 (95% CI 0.56 to 0.99). That supports a spaced schedule. It does not say which.
- The [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark) scores prediction of recall on 9,999 collections from Anki users, without same-day reviews. Its fitted FSRS-6 has log loss 0.3460 and FSRS-7 with default parameters 0.3620 (lower is better). These two rows are different models and different fitting, so they are not a comparison of fitted against default for the same model. We use FSRS-6 with default parameters, which is a row the benchmark page did not show us. The benchmark's tables do not list SM-2, so they do not show a gain over a plain rule. The ABC page claims 20 to 30% fewer reviews than SM-2, and says that figure comes from very old simulations.
- All of this is Anki data. Nothing we opened tests FSRS on anatomy facts or on our grades. The first real check is the export of issue 15.
- **FSRS-7 is the library's own default,** and the one with a default-parameter row in the benchmark. We chose FSRS-6 because it works in whole days, as our state does, and FSRS-7 is built for fractional days and same-day reviews we do not schedule. Changing to FSRS-7 means changing `fsrs.ts` and one more number per item. This is open for the owner.

## Grades

| Our grade | Given to FSRS as | Why |
| --- | --- | --- |
| `right` | Good | A correct recall |
| `nearly` | Hard | [Anki](https://docs.ankiweb.net/studying.html) defines Hard as "your answer is correct, but you had doubts about it or it took a long time to recall". A right idea with a slip is that. FSRS grows the interval less than for Good, and raises the item's difficulty |
| `wrong` | Again | Anki defines Again as "your answer is incorrect or you couldn't recall the answer" |
| `unknown` | Again | The same: a failed recall. A wrong answer is no evidence of partial memory, so it must not earn a longer wait than honestly saying "I don't know". Guessing never pays |

`wrong` and `unknown` are kept apart only as two counters per item (`wrong`, `unknown`), for later analysis. They never change a date. A test checks that both give the same stability, difficulty, interval and due day.

Rules we add on top of the library:

- **A failed item comes back tomorrow,** whatever its old interval, because we use no learning steps. The library still lowers its stability, so the next success grows from the reduced memory, not from the old interval. This holds also beyond the 12 correction attempts, because it does not depend on them.
- **`right` and `nearly` always grow the interval by at least a day below the 180-day ceiling,** and `nearly` never by more than `right`. Library rounding could otherwise leave a one- or two-day item where it was. A test starts at 1 day and checks growth at every step.
- Stability is capped at 36,500 days, so a long run of right answers cannot make a later miss behave differently.

## Retention

The target is **90%**: the library default, and inside the 70% to 97% the ABC page calls reasonable. A higher number means more reviews per day, a lower one longer gaps and a lower chance to recall on exam day. The owner asked for what is still known weeks later per minute of study, and a medical student will be examined on these facts, so we did not lower it to save time. It is `DESIRED_RETENTION` in one place and can change without touching the rest. The effect of 85% or 80% on the pace was not simulated.

## Decisions

### Same session

A missed item returns once in the error correction phase of decision 0001: at most 12 attempts a day (2 minutes at 10 seconds), in the order of the first miss. A right or nearly right answer takes the item off the list. A miss puts it at the back. The item is already due tomorrow, so the phase changes no date.

### The day's limits hold for the day

The state holds a record of the schedule day: reviews done, new items met, correction attempts, and the missed items still to correct. A session is built from the limits minus that record, so reopening the app, or a session left half-finished, never gives a second helping. The record resets when the day changes. Whether new items are paused counts today's reviews in the pile, so the answer does not flip while the learner works.

### Order, and the longest wait

Of the 48 reviews a day, 12 (`fairSlots`) go to the items that have waited longest: oldest due day first, then ID. The other 36 go to the items least likely to be remembered now, by the library's forgetting curve.

Guarantee, while the learner finishes each day's reviews: an item has at most `floor(place / 12) + 1` days to wait, where `place` counts the items due before it (an earlier due day, or the same day and a smaller ID). The reason: items that become due later, and items just answered (due tomorrow or later), always sort after it, so the number ahead of it falls by at least 12 a day. It holds for any answers, also when every answer is a miss. A test uses the review's counter-example (144 one-day items and one 180-day item, all seven days late, every answer "I don't know"): the review measured the old order leaving the long item unserved until day 353 after the return (540 days after its last review), and this one serves it within 13 days. A second test checks the bound on random states with all misses, mixed answers and all right answers. With the 1,440 items of the course the worst place is 1,439, so the absolute bound is 120 days, and in the simulations no item was served more than 32 days late (month away) or 1 day late (daily use).

### Time, days, bad input

- The caller passes the time and the offset from UTC. A day begins at 04:00 local time. The state keeps whole day numbers only. Moving between time zones moves the day by a day or two at most: at one moment, offsets -720 and +840 are two schedule days apart.
- An invalid time, offset, day, grade or item ID throws `RangeError` and changes nothing, at every entry point. Item IDs follow `docs/specs/3-muscle-data.md`: `ta2-NNNN` or `added-<words>`, then `/`, then a fact ID (`origin-1`) or `name-la`, `name-ru`, `name-en`. Days are 0 to 1,000,000, counters are capped at 1,000,000 and stop there.
- `parseState` refuses unknown fields, dates that do not agree (`due` must be `last + interval`), a missed item that is not in the state or was not reviewed on the recorded day, and numbers out of range. It accepts items that no catalogue lists any more.
- If the clock goes back, the day is taken as the latest day recorded, so no interval is negative. A clock set far ahead and then used makes the app behave as if that day came, until the real date catches up. Issue 15 may offer a way to repair dates.
- Longest interval: 180 days. It is our choice, with no source. The 180-day simulation ends before the first on-time 180-day interval can expire, so it says nothing about that ceiling.

### After a break

Nothing is reset or deleted. Each day shows at most the day's cap, by the order above, and new muscles stay paused until at most 24 items are due. The days to clear a pile are at least `pile / 48`, and more because items answered wrong come back. The session builder reports the backlog so a screen can say how long it will take.

## The numbers

All are in `src/lib/schedule/constants.ts`. The plan is from decision 0001. The two times per item are our estimates, never measured.

| Constant | Value | Calculation |
| --- | --- | --- |
| `reviewCap` | 48 | 8 min = 480 s at 10 s per review |
| `newCap` | 18 | 6 min = 360 s at 20 s per new item, which is three muscles of six facts |
| `correctionCap` | 12 | 2 min = 120 s at 10 s |
| `newPauseAbove` | 24 | Half of `reviewCap`: new items start only when at most half a day of reviews is due |
| `fairSlots` | 12 | A quarter of `reviewCap` |
| `MAX_INTERVAL_DAYS` | 180 | Our choice |
| `DESIRED_RETENTION` | 0.9 | See above |

**The day is at most 60 items, not 78.** New items are paused above 24 due, so a day is one of two shapes. With a pile above 24: up to 48 reviews and 12 corrections, 60 items, about 10 minutes. With a small pile: up to 24 reviews, 18 new items and 12 corrections, 54 items, about 12 minutes. The plan's 16 minutes is never reached in one day, and the 3-minute spotter stations of issue 14 and the 1-minute forecast come on top.

The pause looks at today's pile only. The forecast shows tomorrow, and does not stop new items, so tomorrow's due items can be above the cap (the largest pile in the simulation is above 48 on most rows). The cap still holds on that day, and the extra stays in the backlog.

## Simulation

`node src/lib/schedule/simulate.ts`: 240 muscles with 6 facts (1,440 items), 180 days, seed 7. The learner answers right with a fixed chance whatever the interval (10% of right answers are "nearly", 20% of misses are "I don't know"). That is not a memory model: it shows the load under a steady error rate. Week away: days 60 to 66. Month away: days 60 to 89. "Reopens" opens the app three times a day. "Every answer a miss" is 0% correct. Columns: peak and median reviews on days studied, peak of all items in a day, the largest pile due at the start of a day, days after the break until the pile fits one day, days until new items were offered again, items met, and the most days an item was overdue when asked.

| Reviews a day | Pattern | Correct | Peak | Median | Peak items | Largest pile | Days to clear | Days to new | Items met of 1,440 | Longest overdue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 min (48) | Every day | 70% | 48 | 37 | 60 | 61 | 0 | 0 | 252 | 1 |
| 8 min | Every day | 80% | 48 | 32 | 60 | 58 | 0 | 0 | 486 | 1 |
| 8 min | Every day | 90% | 48 | 30 | 56 | 78 | 0 | 0 | 1,134 | 1 |
| 8 min | Week away | 70% | 48 | 34 | 60 | 123 | 6 | 54 | 234 | 8 |
| 8 min | Week away | 80% | 48 | 33 | 60 | 180 | 7 | 8 | 504 | 9 |
| 8 min | Week away | 90% | 48 | 31 | 58 | 255 | 9 | 11 | 1,098 | 9 |
| 8 min | Month away | 70% | 48 | 33.5 | 60 | 188 | 7 | 31 | 234 | 31 |
| 8 min | Month away | 80% | 48 | 32 | 60 | 302 | 10 | 12 | 504 | 32 |
| 8 min | Month away | 90% | 48 | 30.5 | 59 | 464 | 14 | 14 | 1,098 | 32 |
| 8 min | Reopens 3 times | 70% | 48 | 38 | 60 | 57 | 0 | 0 | 270 | 1 |
| 8 min | Reopens 3 times | 80% | 48 | 33 | 60 | 57 | 0 | 0 | 558 | 1 |
| 8 min | Reopens 3 times | 90% | 48 | 33 | 58 | 82 | 0 | 0 | 1,170 | 2 |
| 8 min | Every answer a miss | 0% | 36 | 36 | 48 | 36 | 0 | 0 | 36 | 0 |
| 12 min (72) | Every day | 70% | 65 | 48 | 77 | 65 | 0 | 0 | 360 | 0 |
| 12 min | Every day | 80% | 72 | 44.5 | 84 | 77 | 0 | 0 | 738 | 1 |
| 12 min | Every day | 90% | 72 | 36 | 82 | 84 | 0 | 0 | 1,440 | 1 |
| 15 min (90) | Every day | 70% | 78 | 55 | 90 | 78 | 0 | 0 | 414 | 0 |
| 15 min | Every day | 80% | 86 | 52.5 | 98 | 86 | 0 | 0 | 864 | 0 |
| 15 min | Every day | 90% | 82 | 40 | 91 | 82 | 0 | 0 | 1,440 | 0 |

(At 12 and 15 minutes the new-item pause is half the cap and the fair share a quarter. The plan for new items and corrections is unchanged.)

How to read it:

- **The peak never passes the day's cap,** whatever the break and however often the app is reopened. The month away leaves a pile of 188 to 464 items and it clears in 7 to 14 days.
- **Pace depends on accuracy more than on the cap.** At 8 minutes a learner who answers 70% right meets 252 of 1,440 items in 180 days (about 42 muscles), at 80% 486 (about 81), at 90% 1,134 (about 189). Errors make items return soon, which uses the day's reviews. At 12 minutes the 90% learner meets all 1,440, at 15 minutes also. At 70% and 80% the longer reviews give 360 and 738 at 12 minutes, 414 and 864 at 15.
- **A learner who misses everything stays at the 36 items of two days** and the app does not add more: new items stay paused. That is the intended protection, and also a sign the screens must say why.
- The simulated learner is not forgetting: it is correct with a fixed chance. Real learners who forget will show a different curve.

## Consequences the owner should know

- **Full coverage in six months needs high accuracy or longer reviews.** The session length is a product decision. We did not change the session plan.
- **Failed items return tomorrow, all of them.** After a bad day this fills tomorrow. The cap holds, and the order still serves the longest-waiting items first.
- **`nearly` costs a little.** It raises the item's difficulty in the model. Issue 12 should not use it for real errors.
- **Page weight:** about 13 kB gzip once a screen imports the scheduler.
- **Licences to show:** MIT for `ts-fsrs` and BSD-3-Clause for `srs-kit` must appear on the credits page when the code ships.

## What would change this

Move to FSRS-7, or to fitted parameters, if exported answers from real learners show that items answered right at the planned interval are forgotten clearly more often than the 10% the target allows, or less often (intervals are too short and reviews wasted). Fitting needs a few hundred reviews per learner, and issue 15's export is the way to get them with consent. Drop the library if it stops being maintained or its licence changes.
